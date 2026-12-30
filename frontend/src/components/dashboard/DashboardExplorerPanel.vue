<script setup>
import { computed, ref, watch } from 'vue'
import {
  Bookmark,
  Eye,
  EyeOff,
  ExternalLink,
  Focus,
  Hand,
  Maximize2,
  MousePointer,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-vue-next'
import AnatomyViewer from '../viewer/AnatomyViewer.vue'
import ZAnatomyViewer from '../viewer/ZAnatomyViewer.vue'
import { AppBadge, AppButton, AppTabs } from '../ui/index.js'
import { anatomyByKey, explodedSystemFor, structuresForSex } from '../openAnatomyCatalog.js'
import { anatomyDetailFor, detailUi } from '../anatomyDetailData.js'
import { ANATOMY_SYSTEMS, getSystemMeta } from '../../constants/anatomySystems.js'
import { useAuthStore } from '../../stores/auth.js'
import { api } from '../../services/api.js'
import zObjects from '../../data/z-anatomy-object-catalog.json'

const props = defineProps({
  initialMode: { type: String, default: 'male' }, // male | female | z-anatomy
  initialSystem: { type: String, default: '' },
  initialStructure: { type: String, default: '' },
  locale: { type: String, default: 'en' },
})
const emit = defineEmits(['structure-viewed', 'update-sex'])

const auth = useAuthStore()
const mode = ref(props.initialMode || 'male')
const catalogTab = ref(props.initialMode === 'z-anatomy' ? 'z-anatomy' : 'open')
const activeRow = ref(props.initialSystem || '')
const selectedOpenKey = ref(props.initialStructure || '')
const zSystem = ref('visceral')
const selectedZName = ref('')
const selectedTa2 = ref(null)
const query = ref('')
const panMode = ref(false)
const explodeAmount = ref(0)
const hiddenStructures = ref({})
const hiddenZNames = ref({})
const ta2Records = ref([])
const ta2Total = ref(7297)
const ta2Page = ref(1)
const ta2Busy = ref(false)
const ta2Error = ref('')
const openViewer = ref(null)
const zViewer = ref(null)
let ta2Timer

const zSystems = [
  { id: 'visceral', label: 'Visceral' },
  { id: 'cardiovascular', label: 'Cardiovascular' },
  { id: 'nervous', label: 'Nervous' },
]

const modeTabs = [
  { id: 'male', label: 'Full Body · Male' },
  { id: 'female', label: 'Full Body · Female' },
  { id: 'z-anatomy', label: 'Regional · Z-Anatomy' },
]

const catalogTabs = [
  { id: 'open', label: 'Full Body' },
  { id: 'z-anatomy', label: 'Z-Anatomy' },
  { id: 'ta2', label: 'TA2' },
]

const isFullBody = computed(() => mode.value === 'male' || mode.value === 'female')
const modelSex = computed(() => (mode.value === 'female' ? 'female' : 'male'))
const modelUrl = computed(() => `/models/anatomy/anatomy-${modelSex.value}.glb`)

const systemProgress = computed(() => {
  const progress = {}
  for (const sys of ANATOMY_SYSTEMS) progress[sys.key] = explodeAmount.value
  return progress
})

const openList = computed(() => {
  const term = query.value.trim().toLowerCase()
  return structuresForSex(modelSex.value)
    .filter((item) => !activeRow.value || explodedSystemFor(item)?.key === activeRow.value)
    .filter((item) => !term || item.label.toLowerCase().includes(term) || item.category.toLowerCase().includes(term))
    .sort((a, b) => a.label.localeCompare(b.label))
})

const zList = computed(() => {
  const term = query.value.trim().toLowerCase()
  return zObjects
    .filter((item) => item.system === zSystem.value)
    .filter((item) => !term || item.blender_object_name.toLowerCase().includes(term) || item.category.toLowerCase().includes(term))
})

const selectedOpenStructure = computed(() => (selectedOpenKey.value ? anatomyByKey[selectedOpenKey.value] ?? null : null))
const selectedOpenDetail = computed(() => (selectedOpenStructure.value ? anatomyDetailFor(selectedOpenStructure.value, props.locale) : null))
const selectedOpenSystem = computed(() => (selectedOpenStructure.value ? getSystemMeta(explodedSystemFor(selectedOpenStructure.value)?.key) : null))
const selectedZModel = computed(() => (selectedZName.value ? zObjects.find((item) => item.blender_object_name === selectedZName.value) ?? null : null))
const labels = computed(() => detailUi[props.locale] ?? detailUi.en)

const isBookmarked = computed(() => {
  if (isFullBody.value && selectedOpenKey.value) return auth.hasFavorite('structure', selectedOpenKey.value)
  if (!isFullBody.value && selectedTa2.value?.ta2_id) return auth.hasFavorite('structure', `ta2:${selectedTa2.value.ta2_id}`)
  if (!isFullBody.value && selectedZName.value) return auth.hasFavorite('structure', `za:${selectedZName.value}`)
  return false
})

async function loadTa2(reset = true) {
  if (ta2Busy.value) return
  if (reset) { ta2Page.value = 1; ta2Records.value = [] }
  ta2Busy.value = true
  ta2Error.value = ''
  try {
    const term = query.value.trim()
    const endpoint = term.length >= 2 ? '/anatomy/ta2/search' : '/anatomy/ta2'
    const { data } = await api.get(endpoint, {
      params: term.length >= 2 ? { q: term } : { page: ta2Page.value, per_page: 50 },
    })
    const rows = data.data || []
    ta2Records.value = reset ? rows : [...ta2Records.value, ...rows]
    ta2Total.value = data.meta?.total ?? rows.length
  } catch {
    ta2Error.value = 'Could not reach the TA2 terminology API.'
  } finally {
    ta2Busy.value = false
  }
}

function selectOpen(key) {
  if (!key || !anatomyByKey[key]) return
  selectedOpenKey.value = key
  if (mode.value === 'z-anatomy') mode.value = 'male'
  const structure = anatomyByKey[key]
  const sysKey = explodedSystemFor(structure)?.key || ''
  emit('structure-viewed', { key, label: structure.label, systemKey: sysKey, source: 'open-anatomy' })
  setTimeout(() => openViewer.value?.focusStructure(key), 80)
}

async function selectZObject(name) {
  const obj = zObjects.find((item) => item.blender_object_name === name)
  if (!obj) return
  mode.value = 'z-anatomy'
  catalogTab.value = 'z-anatomy'
  zSystem.value = obj.system
  selectedZName.value = name
  emit('structure-viewed', {
    key: name,
    label: name.replaceAll('-', ' ').replace(/\.(l|r)$/, ' ($1)'),
    systemKey: obj.system === 'visceral' ? 'digestive' : obj.system,
    source: 'z-anatomy',
  })
  try {
    const { data } = await api.get('/anatomy/ta2/search', { params: { q: name } })
    const match = (data.data || []).find((row) => row.blender_object_name === name)
    selectedTa2.value = match?.ta2_id
      ? (await api.get(`/anatomy/ta2/${encodeURIComponent(match.ta2_id)}`)).data.data
      : { english_name: name.replaceAll('-', ' ').replace(/\.(l|r)$/, ' ($1)'), blender_object_name: name, match_status: 'terminology_only' }
  } catch {
    selectedTa2.value = { english_name: name, blender_object_name: name, match_status: 'terminology_only' }
  }
}

async function selectTa2Record(record) {
  try {
    selectedTa2.value = (await api.get(`/anatomy/ta2/${encodeURIComponent(record.ta2_id)}`)).data.data
  } catch {
    selectedTa2.value = record
  }
  emit('structure-viewed', { key: record.ta2_id, label: record.english_name, systemKey: '', source: 'ta2' })
  if (record.blender_object_name) {
    const modelObj = zObjects.find((item) => item.blender_object_name === record.blender_object_name)
    if (modelObj) {
      mode.value = 'z-anatomy'
      zSystem.value = modelObj.system
      selectedZName.value = modelObj.blender_object_name
    }
  } else {
    selectedZName.value = ''
  }
}

function toggleHideOpen(key) {
  hiddenStructures.value = { ...hiddenStructures.value, [key]: !hiddenStructures.value[key] }
}

function toggleHideZ(name) {
  hiddenZNames.value = { ...hiddenZNames.value, [name]: !hiddenZNames.value[name] }
}

function isolateOpenSystem(sysKey) {
  activeRow.value = activeRow.value === sysKey ? '' : sysKey
}

async function toggleBookmark() {
  if (isFullBody.value && selectedOpenKey.value) {
    await auth.toggleFavorite('structure', selectedOpenKey.value)
  } else if (selectedTa2.value?.ta2_id) {
    await auth.toggleFavorite('structure', `ta2:${selectedTa2.value.ta2_id}`)
  } else if (selectedZName.value) {
    await auth.toggleFavorite('structure', `za:${selectedZName.value}`)
  }
}

function setCamera(view) {
  if (isFullBody.value) openViewer.value?.setView(view)
  else zViewer.value?.setView(view)
}

function resetCamera() {
  if (isFullBody.value) openViewer.value?.resetView()
  else zViewer.value?.reset()
}

watch(() => props.initialMode, (val) => {
  if (val) mode.value = val
})
watch(() => props.initialSystem, (val) => {
  activeRow.value = val || ''
})
watch(() => props.initialStructure, (val) => {
  if (!val) return
  if (anatomyByKey[val]) selectOpen(val)
  else if (zObjects.some((item) => item.blender_object_name === val)) selectZObject(val)
})
watch(mode, (val) => {
  if (val === 'male' || val === 'female') {
    emit('update-sex', val)
    if (catalogTab.value === 'z-anatomy') catalogTab.value = 'open'
  } else {
    catalogTab.value = 'z-anatomy'
  }
})
watch(catalogTab, (val) => {
  if (val === 'ta2' && ta2Records.value.length === 0) loadTa2(true)
})
watch(query, () => {
  if (catalogTab.value !== 'ta2') return
  clearTimeout(ta2Timer)
  ta2Timer = setTimeout(() => loadTa2(true), 220)
})

defineExpose({ selectOpen, selectZObject, selectTa2Record, setMode: (m) => { mode.value = m } })
</script>

<template>
  <section class="exp-shell">
    <div class="exp-topbar">
      <AppTabs v-model="mode" :items="modeTabs" variant="pill" label="3D viewer mode" />
      <div v-if="isFullBody && activeRow" class="exp-filter-chip">
        <span>System filter: <strong>{{ getSystemMeta(activeRow)?.names[locale] || activeRow }}</strong></span>
        <button type="button" @click="activeRow = ''">Clear</button>
      </div>
      <div v-if="mode === 'z-anatomy'" class="exp-z-tabs">
        <button
          v-for="sys in zSystems"
          :key="sys.id"
          type="button"
          :class="{ 'is-active': zSystem === sys.id }"
          @click="zSystem = sys.id; selectedZName = ''"
        >
          {{ sys.label }}
        </button>
      </div>
    </div>

    <div class="exp-grid">
      <!-- Catalog Panel -->
      <aside class="exp-panel exp-catalog">
        <div class="exp-search">
          <Search :size="14" :stroke-width="2" aria-hidden="true" />
          <input v-model="query" type="search" :placeholder="catalogTab === 'ta2' ? 'Search 7,297 TA2 terms…' : 'Filter structures…'" />
        </div>
        <div class="exp-catalog__tabs">
          <AppTabs v-model="catalogTab" :items="catalogTabs" variant="underline" label="Catalog source" />
        </div>

        <div class="exp-list">
          <template v-if="catalogTab === 'open'">
            <div v-for="item in openList" :key="item.key" class="exp-row">
              <button
                type="button"
                class="exp-row__main"
                :class="{ 'is-selected': selectedOpenKey === item.key }"
                @click="selectOpen(item.key)"
              >
                <span>
                  <strong>{{ item.label }}</strong>
                  <small>{{ item.category }}</small>
                </span>
                <AppBadge variant="primary">3D</AppBadge>
              </button>
              <button
                type="button"
                class="exp-row__eye"
                :aria-label="hiddenStructures[item.key] ? `Show ${item.label}` : `Hide ${item.label}`"
                @click="toggleHideOpen(item.key)"
              >
                <EyeOff v-if="hiddenStructures[item.key]" :size="14" />
                <Eye v-else :size="14" />
              </button>
            </div>
            <p v-if="!openList.length" class="exp-empty">No matching structures in this view.</p>
          </template>

          <template v-else-if="catalogTab === 'z-anatomy'">
            <div v-for="item in zList" :key="item.blender_object_name" class="exp-row">
              <button
                type="button"
                class="exp-row__main"
                :class="{ 'is-selected': selectedZName === item.blender_object_name }"
                @click="selectZObject(item.blender_object_name)"
              >
                <span>
                  <strong>{{ item.blender_object_name }}</strong>
                  <small>{{ item.glb_model_path.split('/').at(-1) }}</small>
                </span>
                <AppBadge variant="info">Z-3D</AppBadge>
              </button>
              <button
                type="button"
                class="exp-row__eye"
                :aria-label="hiddenZNames[item.blender_object_name] ? 'Show mesh' : 'Hide mesh'"
                @click="toggleHideZ(item.blender_object_name)"
              >
                <EyeOff v-if="hiddenZNames[item.blender_object_name]" :size="14" />
                <Eye v-else :size="14" />
              </button>
            </div>
            <p v-if="!zList.length" class="exp-empty">No matching Z-Anatomy meshes.</p>
          </template>

          <template v-else>
            <p v-if="ta2Error" class="exp-empty is-error">{{ ta2Error }}</p>
            <button
              v-for="record in ta2Records"
              :key="record.ta2_id"
              type="button"
              class="exp-row__main exp-row--ta2"
              :class="{ 'is-selected': selectedTa2?.ta2_id === record.ta2_id }"
              @click="selectTa2Record(record)"
            >
              <span>
                <strong>{{ record.english_name }}</strong>
                <small>{{ record.latin_name || record.ta2_id }} · #{{ record.ta2_id }}</small>
              </span>
              <AppBadge :variant="record.blender_object_name ? 'success' : 'neutral'">
                {{ record.blender_object_name ? '3D' : 'TA2' }}
              </AppBadge>
            </button>
            <button v-if="!query.trim() && ta2Records.length < ta2Total" type="button" class="exp-more" :disabled="ta2Busy" @click="ta2Page += 1; loadTa2(false)">
              {{ ta2Busy ? 'Loading…' : `Load more (${ta2Total.toLocaleString()} total)` }}
            </button>
            <p v-if="!ta2Busy && !ta2Error && !ta2Records.length" class="exp-empty">No TA2 records found.</p>
          </template>
        </div>
      </aside>

      <!-- 3D Viewport -->
      <section class="exp-panel exp-viewport">
        <div class="exp-canvas-wrap">
          <AnatomyViewer
            v-if="isFullBody"
            ref="openViewer"
            :model-url="modelUrl"
            :sex="modelSex"
            :active-row="activeRow"
            :system-progress="systemProgress"
            :hidden-structures="hiddenStructures"
            :pan-mode="panMode"
            :selected-id="selectedOpenKey"
            @select="selectOpen"
          />
          <ZAnatomyViewer
            v-else
            ref="zViewer"
            :system="zSystem"
            :selected-name="selectedZName"
            :explode="explodeAmount"
            :hidden-names="hiddenZNames"
            @select="selectZObject"
          />
        </div>

        <footer class="exp-controls">
          <div class="exp-controls__group">
            <AppButton size="sm" variant="ghost" @click="setCamera('front')">Front</AppButton>
            <AppButton size="sm" variant="ghost" @click="setCamera('back')">Back</AppButton>
            <AppButton v-if="!isFullBody" size="sm" variant="ghost" @click="setCamera('side')">Side</AppButton>
            <AppButton v-if="!isFullBody" size="sm" variant="ghost" @click="setCamera('perspective')">3D</AppButton>
            <AppButton size="sm" variant="ghost" aria-label="Reset camera" @click="resetCamera">
              <template #icon-left><RotateCcw :size="14" /></template>
              Reset
            </AppButton>
          </div>

          <div v-if="isFullBody" class="exp-controls__group">
            <button type="button" class="exp-tool-btn" :class="{ 'is-active': !panMode }" title="Orbit mode" aria-label="Orbit mode" @click="panMode = false">
              <MousePointer :size="14" />
            </button>
            <button type="button" class="exp-tool-btn" :class="{ 'is-active': panMode }" title="Pan mode" aria-label="Pan mode" @click="panMode = true">
              <Hand :size="14" />
            </button>
            <button type="button" class="exp-tool-btn" aria-label="Zoom in" @click="openViewer?.zoom(1)"><ZoomIn :size="14" /></button>
            <button type="button" class="exp-tool-btn" aria-label="Zoom out" @click="openViewer?.zoom(-1)"><ZoomOut :size="14" /></button>
            <button type="button" class="exp-tool-btn" title="Fit all" aria-label="Fit all" @click="openViewer?.fitAll()"><Maximize2 :size="14" /></button>
          </div>

          <label class="exp-explode">
            <span>Explode</span>
            <input v-model.number="explodeAmount" type="range" min="0" max="100" />
            <output class="tabular-nums">{{ explodeAmount }}%</output>
          </label>
        </footer>
      </section>

      <!-- Detail Inspector -->
      <aside class="exp-panel exp-inspector">
        <p class="exp-eyebrow">STRUCTURE INSPECTOR</p>

        <template v-if="isFullBody && selectedOpenStructure">
          <div class="exp-inspector__head">
            <h2>{{ selectedOpenStructure.label }}</h2>
            <button type="button" class="exp-bookmark-btn" :class="{ 'is-active': isBookmarked }" aria-label="Toggle bookmark" @click="toggleBookmark">
              <Bookmark :size="16" :fill="isBookmarked ? 'currentColor' : 'none'" />
            </button>
          </div>
          <div class="exp-inspector__badges">
            <AppBadge v-if="selectedOpenSystem" dot :accent-color="selectedOpenSystem.color" :soft-bg="selectedOpenSystem.softColor">
              {{ selectedOpenSystem.names[locale] || selectedOpenSystem.names.en }}
            </AppBadge>
            <AppBadge variant="success">Verified 3D</AppBadge>
          </div>

          <div class="exp-inspector__actions">
            <AppButton size="sm" variant="outline" @click="openViewer?.focusStructure(selectedOpenKey)">
              <template #icon-left><Focus :size="14" /></template>
              Focus
            </AppButton>
            <AppButton size="sm" variant="outline" @click="isolateOpenSystem(explodedSystemFor(selectedOpenStructure)?.key || '')">
              {{ activeRow ? 'Show all' : 'Isolate system' }}
            </AppButton>
            <AppButton size="sm" variant="ghost" @click="toggleHideOpen(selectedOpenKey)">
              {{ hiddenStructures[selectedOpenKey] ? 'Show' : 'Hide' }}
            </AppButton>
          </div>

          <section v-if="selectedOpenDetail" class="exp-section">
            <h3>{{ labels.description }}</h3>
            <p>{{ selectedOpenDetail.description }}</p>
            <p class="exp-muted">{{ selectedOpenDetail.context }}</p>
          </section>

          <dl class="exp-meta">
            <dt>Catalog Key</dt><dd class="mono">{{ selectedOpenStructure.key }}</dd>
            <dt>Category</dt><dd>{{ selectedOpenStructure.category }}</dd>
            <dt>Source</dt><dd>Open Anatomy 3D (CC BY 4.0)</dd>
          </dl>

          <section v-if="selectedOpenDetail?.sources?.length" class="exp-section">
            <h3>{{ labels.source }}</h3>
            <ul class="exp-refs">
              <li v-for="refItem in selectedOpenDetail.sources.slice(0, 2)" :key="refItem.url">
                <a :href="refItem.url" target="_blank" rel="noreferrer">
                  <span>{{ refItem.title }}</span>
                  <ExternalLink :size="12" />
                </a>
              </li>
            </ul>
          </section>
        </template>

        <template v-else-if="selectedTa2 || selectedZModel">
          <div class="exp-inspector__head">
            <h2>{{ selectedTa2?.english_name || selectedZName }}</h2>
            <button type="button" class="exp-bookmark-btn" :class="{ 'is-active': isBookmarked }" aria-label="Toggle bookmark" @click="toggleBookmark">
              <Bookmark :size="16" :fill="isBookmarked ? 'currentColor' : 'none'" />
            </button>
          </div>
          <p v-if="selectedTa2?.latin_name" class="exp-latin">{{ selectedTa2.latin_name }}</p>
          <div class="exp-inspector__badges">
            <AppBadge :variant="selectedZName ? 'info' : 'neutral'">
              {{ selectedZName ? 'Verified Z-Anatomy Mesh' : 'Terminology only' }}
            </AppBadge>
          </div>

          <dl class="exp-meta">
            <dt>TA2 ID</dt><dd class="mono">{{ selectedTa2?.ta2_id || 'Unmapped' }}</dd>
            <dt>Match status</dt><dd>{{ selectedTa2?.match_status || 'unmatched' }}</dd>
            <dt>Mesh object</dt><dd class="mono">{{ selectedZName || selectedTa2?.blender_object_name || '—' }}</dd>
            <dt>GLB asset</dt><dd>{{ selectedZModel?.glb_model_path?.split('/').at(-1) || '—' }}</dd>
            <dt>License</dt><dd>Z-Anatomy (CC BY-SA 4.0)</dd>
          </dl>

          <p v-if="!selectedZName && !selectedTa2?.blender_object_name" class="exp-note">
            This TA2 terminology record is searchable, but no verified geometry is exported in the current regional GLBs.
          </p>
        </template>

        <div v-else class="exp-inspector__empty">
          <span class="exp-inspector__orb">3D</span>
          <strong>Select any structure</strong>
          <p>Click directly on the 3D anatomy model or pick an item from the catalog to inspect details, hierarchy, and references.</p>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.exp-shell {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  height: calc(100dvh - var(--navbar-height) - 32px);
  min-height: 620px;
}

.exp-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.exp-filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border: 1px solid var(--brand-primary-border);
  border-radius: var(--radius-pill);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-size: var(--text-xs);
}

.exp-filter-chip button {
  border: 0;
  background: transparent;
  color: inherit;
  font-weight: 700;
  text-decoration: underline;
}

.exp-z-tabs {
  display: flex;
  gap: 6px;
}

.exp-z-tabs button {
  height: 32px;
  padding: 0 11px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-pill);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.exp-z-tabs button.is-active {
  border-color: var(--brand-primary);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.exp-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 276px minmax(0, 1fr) 304px;
  gap: var(--space-3);
}

.exp-panel {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  overflow: hidden;
  box-shadow: var(--shadow-xs);
}

.exp-search {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: var(--space-3) var(--space-3) var(--space-2);
  padding: 0 10px;
  height: 36px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-muted);
}

.exp-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text-primary);
  font-size: var(--text-xs);
}

.exp-catalog__tabs {
  padding: 0 var(--space-3);
}

.exp-list {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-2);
}

.exp-row {
  display: flex;
  align-items: stretch;
  gap: 2px;
  border-radius: var(--radius-sm);
}

.exp-row__main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px 9px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.exp-row__main:hover {
  background: var(--bg-hover);
}

.exp-row__main.is-selected {
  background: var(--brand-primary-soft);
}

.exp-row__main span {
  display: grid;
  min-width: 0;
}

.exp-row__main strong {
  color: var(--text-primary);
  font-size: var(--text-xs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.exp-row__main small {
  color: var(--text-muted);
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.exp-row__eye {
  display: grid;
  place-items: center;
  width: 30px;
  flex: none;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
}

.exp-row__eye:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.exp-more {
  width: 100%;
  margin-top: var(--space-2);
  padding: 8px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--brand-primary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.exp-empty {
  padding: var(--space-4);
  color: var(--text-muted);
  font-size: var(--text-xs);
  text-align: center;
}

.exp-empty.is-error {
  color: var(--status-danger);
}

/* Viewport */
.exp-viewport {
  background: radial-gradient(circle at 50% 42%, var(--bg-surface), var(--bg-elevated));
}

.exp-canvas-wrap {
  position: relative;
  flex: 1;
  min-height: 420px;
}

.exp-canvas-wrap :deep(.three-host),
.exp-canvas-wrap :deep(.zanatomy-canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.exp-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding: 8px 12px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-surface);
}

.exp-controls__group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.exp-tool-btn {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
}

.exp-tool-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.exp-tool-btn.is-active {
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.exp-explode {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.exp-explode input {
  width: 96px;
  accent-color: var(--brand-primary);
}

.exp-explode output {
  min-width: 32px;
  color: var(--brand-primary);
}

/* Inspector */
.exp-inspector {
  overflow-y: auto;
  padding: var(--space-4);
  gap: var(--space-3);
}

.exp-eyebrow {
  margin: 0;
  color: var(--brand-primary);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.exp-inspector__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.exp-inspector__head h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.exp-bookmark-btn {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  flex: none;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--text-muted);
}

.exp-bookmark-btn.is-active {
  border-color: var(--brand-primary-border);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.exp-latin {
  margin: -6px 0 0;
  color: var(--text-muted);
  font-size: var(--text-xs);
  font-style: italic;
}

.exp-inspector__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.exp-inspector__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.exp-section {
  padding-top: var(--space-3);
  border-top: 1px solid var(--border-subtle);
}

.exp-section h3 {
  margin: 0 0 6px;
  color: var(--text-primary);
  font-size: var(--text-xs);
  font-weight: 700;
}

.exp-section p {
  margin: 0 0 8px;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
}

.exp-muted {
  color: var(--text-muted) !important;
}

.exp-meta {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  gap: 7px 10px;
  margin: 0;
  padding-top: var(--space-3);
  border-top: 1px solid var(--border-subtle);
  font-size: 11px;
}

.exp-meta dt {
  color: var(--text-muted);
}

.exp-meta dd {
  margin: 0;
  color: var(--text-primary);
  font-weight: 600;
  overflow-wrap: anywhere;
}

.exp-refs {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.exp-refs a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 9px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--brand-primary);
  font-size: 11px;
  text-decoration: none;
}

.exp-refs a:hover {
  border-color: var(--brand-primary-border);
  background: var(--brand-primary-soft);
}

.exp-note {
  margin: 0;
  padding: 10px;
  border-radius: var(--radius-sm);
  background: var(--status-warning-soft);
  color: var(--status-warning);
  font-size: 11px;
  line-height: 1.5;
}

.exp-inspector__empty {
  flex: 1;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 8px;
  text-align: center;
  color: var(--text-muted);
  font-size: var(--text-xs);
}

.exp-inspector__empty strong {
  color: var(--text-primary);
  font-size: var(--text-sm);
}

.exp-inspector__empty p {
  margin: 0;
  max-width: 220px;
}

.exp-inspector__orb {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-weight: 800;
}

@media (max-width: 1220px) {
  .exp-shell {
    height: auto;
  }
  .exp-grid {
    grid-template-columns: 250px minmax(0, 1fr);
  }
  .exp-inspector {
    grid-column: 1 / -1;
  }
}

@media (max-width: 820px) {
  .exp-grid {
    grid-template-columns: 1fr;
  }
  .exp-catalog {
    max-height: 300px;
  }
  .exp-canvas-wrap {
    min-height: 400px;
  }
}
</style>
