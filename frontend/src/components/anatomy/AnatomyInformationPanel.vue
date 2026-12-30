<script setup>
import { computed, ref, watch } from 'vue'
import {
  Bookmark,
  ChevronRight,
  Crosshair,
  Expand,
  Eye,
  EyeOff,
  Focus,
  Info,
  Layers,
  RotateCcw,
} from 'lucide-vue-next'
import { AppBadge, AppButton } from '../ui/index.js'
import { regionLabel } from '../../anatomy/anatomyRegions.js'
import { api } from '../../services/api.js'
import { useAuthStore } from '../../stores/auth.js'

const props = defineProps({
  manifest: { type: Object, default: null },
  selectedRecords: { type: Array, default: () => [] },
  isIsolated: Boolean,
  dimUnselected: Boolean,
  rowPlacement: { type: Object, default: null },
})

const emit = defineEmits([
  'focus',
  'select-related',
  'isolate',
  'hide',
  'dim-toggle',
  'explode-system',
  'explode-region',
  'explode-selection',
  'restore-all',
  'clear-selection',
])

const auth = useAuthStore()
const backendDetail = ref(null)
const backendLookupBusy = ref(false)
const showAllRelated = ref(false)
let lookupCounter = 0

const primary = computed(() => (props.selectedRecords.length === 1 ? props.selectedRecords[0] : null))
const isMulti = computed(() => props.selectedRecords.length > 1)

const bookmarkKey = computed(() => {
  if (!primary.value) return ''
  return `anatria:${primary.value.organ.sex}:${primary.value.organId}`
})

const isBookmarked = computed(() => (bookmarkKey.value ? auth.hasFavorite('structure', bookmarkKey.value) : false))

const dimensionsCm = computed(() => {
  if (!primary.value) return null
  const s = primary.value.originalWorldSize
  return {
    w: (s.x * 100).toFixed(1),
    h: (s.y * 100).toFixed(1),
    d: (s.z * 100).toFixed(1),
  }
})

const centerMeters = computed(() => {
  if (!primary.value) return null
  const c = primary.value.originalWorldCenter
  return {
    x: c.x.toFixed(3),
    y: c.y.toFixed(3),
    z: c.z.toFixed(3),
  }
})

const allRelatedStructures = computed(() => {
  if (!primary.value || !props.manifest) return []
  const siblings = props.manifest.byBranch.get(primary.value.branchKey) || []
  return siblings.filter((o) => o.organ_id !== primary.value.organId)
})

const relatedStructures = computed(() =>
  showAllRelated.value ? allRelatedStructures.value : allRelatedStructures.value.slice(0, 14),
)

const pairedCounterpart = computed(() => {
  if (!primary.value || !props.manifest) return null
  const id = primary.value.organId
  let pairId = ''
  if (id.endsWith('_l')) pairId = `${id.slice(0, -2)}_r`
  else if (id.endsWith('_r')) pairId = `${id.slice(0, -2)}_l`
  return pairId ? props.manifest.byOrganId.get(pairId) || null : null
})

async function fetchVerifiedBackendProse(record) {
  backendDetail.value = null
  if (!record) return
  const token = ++lookupCounter
  backendLookupBusy.value = true
  try {
    const query = record.organ.name_en.replace(/\s*\((left|right)\)\s*$/i, '').trim()
    if (query.length < 3) return
    const { data } = await api.get('/anatomy/search', { params: { q: query, locale: 'en' } })
    if (token !== lookupCounter) return
    const match = (data.data || []).find((item) => {
      const n = String(item.name || '').toLowerCase()
      const s = String(item.scientific_name || '').toLowerCase()
      return (
        n === query.toLowerCase() ||
        (s && s === String(record.organ.ta2_latin || '').toLowerCase())
      )
    })
    backendDetail.value = match?.description ? match : null
  } catch {
    if (token === lookupCounter) backendDetail.value = null
  } finally {
    if (token === lookupCounter) backendLookupBusy.value = false
  }
}

async function toggleBookmark() {
  if (!bookmarkKey.value) return
  await auth.toggleFavorite('structure', bookmarkKey.value)
}

watch(primary, (rec) => {
  showAllRelated.value = false
  fetchVerifiedBackendProse(rec)
}, { immediate: true })
</script>

<template>
  <aside class="info-panel" aria-label="Selected structure information">
    <header class="info-panel__head">
      <p class="info-eyebrow">STRUCTURE INSPECTOR</p>
      <button v-if="selectedRecords.length" type="button" class="info-clear" @click="emit('clear-selection')">Clear</button>
    </header>

    <!-- Single Selected Structure -->
    <template v-if="primary">
      <div class="info-title-row">
        <div>
          <h2>{{ primary.organ.name_en }}</h2>
          <p v-if="primary.organ.ta2_latin" class="info-latin">{{ primary.organ.ta2_latin }}</p>
        </div>
        <button
          type="button"
          class="info-bookmark"
          :class="{ 'is-active': isBookmarked }"
          :aria-label="isBookmarked ? 'Remove from favorites' : 'Save to favorites'"
          @click="toggleBookmark"
        >
          <Bookmark :size="16" :fill="isBookmarked ? 'currentColor' : 'none'" />
        </button>
      </div>

      <div class="info-badges">
        <AppBadge variant="primary">{{ primary.layerKey }}</AppBadge>
        <AppBadge variant="neutral">{{ primary.organ.laterality }}</AppBadge>
        <AppBadge variant="info">{{ primary.organ.license }}</AppBadge>
      </div>

      <!-- Visibility & Separation Actions -->
      <div class="info-actions">
        <AppButton size="sm" variant="outline" @click="emit('focus', primary.organId)">
          <template #icon-left><Focus :size="13" /></template>
          Focus
        </AppButton>
        <AppButton size="sm" variant="outline" @click="emit('isolate')">
          <template #icon-left><Crosshair :size="13" /></template>
          Isolate
        </AppButton>
        <AppButton size="sm" variant="outline" @click="emit('dim-toggle')">
          {{ dimUnselected ? 'Un-dim' : 'Dim others' }}
        </AppButton>
        <AppButton size="sm" variant="ghost" @click="emit('hide')">
          <template #icon-left><EyeOff :size="13" /></template>
          Hide
        </AppButton>
        <AppButton size="sm" variant="ghost" @click="emit('explode-system', primary.layerKey)">
          <template #icon-left><Expand :size="13" /></template>
          Explode system
        </AppButton>
        <AppButton size="sm" variant="ghost" @click="emit('explode-region', primary.regionKey)">
          <template #icon-left><Layers :size="13" /></template>
          Explode region
        </AppButton>
      </div>

      <!-- Hierarchy Breadcrumbs -->
      <section class="info-section">
        <h3>Anatomical Hierarchy</h3>
        <div class="info-breadcrumbs">
          <span>{{ primary.organ.layerKey }}</span>
          <template v-for="crumb in primary.organ.path" :key="crumb">
            <ChevronRight :size="12" aria-hidden="true" />
            <span>{{ crumb }}</span>
          </template>
        </div>
      </section>

      <!-- Verified Description / Function / Location -->
      <section class="info-section">
        <h3>Description &amp; Function</h3>
        <template v-if="backendDetail">
          <p>{{ backendDetail.description }}</p>
          <p v-if="backendDetail.function" class="info-kv"><strong>Function:</strong> {{ backendDetail.function }}</p>
          <p v-if="backendDetail.location" class="info-kv"><strong>Location:</strong> {{ backendDetail.location }}</p>
          <small class="info-note">Verified prose retrieved from local Laravel anatomy database.</small>
        </template>
        <div v-else class="info-honest-box">
          <Info :size="14" aria-hidden="true" />
          <p>
            {{ backendLookupBusy
              ? 'Checking verified backend notes…'
              : 'Descriptive prose (function/narrative) is not included in the Anatria-3D manifest for this structure. Verified terminology, hierarchy, and measured geometry are shown below.' }}
          </p>
        </div>
      </section>

      <!-- Measured Geometry Metadata -->
      <section class="info-section">
        <h3>Verified Geometry &amp; Metadata</h3>
        <dl class="info-dl">
          <dt>Organ ID</dt><dd class="mono">{{ primary.organId }}</dd>
          <dt>Region</dt><dd>{{ regionLabel(primary.regionKey) }}</dd>
          <dt>Tissue class</dt><dd>{{ primary.appearance.tissueLabel }}</dd>
          <dt>Dimensions</dt><dd class="tabular-nums">{{ dimensionsCm.w }} × {{ dimensionsCm.h }} × {{ dimensionsCm.d }} cm</dd>
          <dt>Center (XYZ)</dt><dd class="mono">{{ centerMeters.x }}, {{ centerMeters.y }}, {{ centerMeters.z }} m</dd>
          <dt>Geometry</dt><dd class="tabular-nums">{{ primary.triangles.toLocaleString() }} tris · {{ primary.vertices.toLocaleString() }} verts</dd>
          <dt>Source file</dt><dd class="mono">{{ primary.meshFile }}</dd>
          <template v-if="primary.mesh?.userData?.ontologyid">
            <dt>Ontology ID</dt><dd class="mono">{{ primary.mesh.userData.ontologyid }}</dd>
          </template>
          <template v-if="rowPlacement">
            <dt>Row Layout</dt>
            <dd class="tabular-nums">Row {{ rowPlacement.rowIndex + 1 }}, Col {{ rowPlacement.colIndex + 1 }} · {{ rowPlacement.groupLabel }}</dd>
          </template>
          <dt>Attribution</dt><dd>{{ primary.organ.credit }}</dd>
        </dl>
      </section>

      <!-- Paired Counterpart -->
      <section v-if="pairedCounterpart" class="info-section">
        <h3>Contralateral Pair</h3>
        <button type="button" class="info-related-btn" @click="emit('select-related', pairedCounterpart)">
          <span>
            <strong>{{ pairedCounterpart.name_en }}</strong>
            <small>{{ pairedCounterpart.ta2_latin }}</small>
          </span>
          <ChevronRight :size="13" />
        </button>
      </section>

      <!-- Real Same-Branch Related Structures -->
      <section v-if="relatedStructures.length" class="info-section">
        <h3>Related Structures <small>(same hierarchy group)</small></h3>
        <div class="info-related-list">
          <button
            v-for="item in relatedStructures"
            :key="item.organ_id"
            type="button"
            class="info-related-btn"
            @click="emit('select-related', item)"
          >
            <span>
              <strong>{{ item.name_en }}</strong>
              <small>{{ item.ta2_latin }}</small>
            </span>
            <ChevronRight :size="13" />
          </button>
          <button
            v-if="allRelatedStructures.length > 14"
            type="button"
            class="info-related-more"
            @click="showAllRelated = !showAllRelated"
          >
            {{ showAllRelated ? 'Show fewer' : `Show all ${allRelatedStructures.length} structures` }}
          </button>
        </div>
      </section>

      <div v-if="isIsolated" class="info-restore">
        <AppButton size="sm" variant="primary" block @click="emit('restore-all')">
          <template #icon-left><RotateCcw :size="13" /></template>
          Restore All Structures
        </AppButton>
      </div>
    </template>

    <!-- Multi-Selection Summary -->
    <template v-else-if="isMulti">
      <div class="info-title-row">
        <div>
          <h2>{{ selectedRecords.length }} Structures Selected</h2>
          <p class="info-latin">Hold Ctrl/Shift while clicking to add or remove meshes.</p>
        </div>
      </div>

      <div class="info-actions">
        <AppButton size="sm" variant="primary" @click="emit('isolate')">Isolate group</AppButton>
        <AppButton size="sm" variant="outline" @click="emit('explode-selection')">Explode group</AppButton>
        <AppButton size="sm" variant="outline" @click="emit('dim-toggle')">{{ dimUnselected ? 'Un-dim' : 'Dim others' }}</AppButton>
        <AppButton size="sm" variant="ghost" @click="emit('hide')">Hide selected</AppButton>
      </div>

      <section class="info-section">
        <h3>Selected Items</h3>
        <div class="info-related-list">
          <button
            v-for="rec in selectedRecords"
            :key="rec.organId"
            type="button"
            class="info-related-btn"
            @click="emit('select-related', rec.organ)"
          >
            <span>
              <strong>{{ rec.organ.name_en }}</strong>
              <small>{{ rec.layerKey }} · {{ rec.organ.laterality }}</small>
            </span>
            <Eye :size="13" />
          </button>
        </div>
      </section>
    </template>

    <!-- Empty State -->
    <div v-else class="info-empty">
      <span class="info-empty__orb">3D</span>
      <strong>Select a structure</strong>
      <p>Click any bone, muscle, vessel, or organ directly in the 3D scene — or search with <kbd>Ctrl K</kbd> — to inspect real terminology, hierarchy, dimensions, and related structures.</p>
      <ul class="info-tips">
        <li><strong>Drag:</strong> 360° orbit · <strong>Right-drag:</strong> pan</li>
        <li><strong>Scroll:</strong> zoom in/out</li>
        <li><strong>Ctrl / Shift + Click:</strong> multi-select</li>
        <li><strong>Keys:</strong> A, P, L, R, S, I · F fit · E explode</li>
      </ul>
    </div>
  </aside>
</template>

<style scoped>
.info-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  padding: 16px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  box-shadow: var(--shadow-xs);
}

.info-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.info-eyebrow {
  margin: 0;
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.info-clear {
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
}

.info-clear:hover {
  color: var(--text-primary);
}

.info-title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.info-title-row h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 700;
  line-height: 1.25;
  color: var(--text-primary);
}

.info-latin {
  margin: 4px 0 0;
  color: var(--text-muted);
  font-size: var(--text-sm);
  font-style: italic;
}

.info-bookmark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-muted);
}

.info-bookmark.is-active {
  border-color: var(--brand-primary-border);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.info-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.info-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.info-section {
  display: grid;
  gap: 7px;
  padding-top: 10px;
  border-top: 1px solid var(--border-subtle);
}

.info-section h3 {
  margin: 0;
  color: var(--text-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.info-section h3 small {
  color: var(--text-muted);
  font-weight: 500;
  text-transform: none;
}

.info-section p {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-base);
  line-height: 1.6;
}

.info-breadcrumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  color: var(--text-secondary);
  font-size: var(--text-xs);
}

.info-breadcrumbs span {
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  background: var(--bg-subtle);
  border: 1px solid var(--border-subtle);
}

.info-honest-box {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-muted);
}

.info-honest-box p {
  font-size: var(--text-xs);
  line-height: 1.5;
  color: var(--text-secondary);
}

.info-note {
  color: var(--text-muted);
  font-size: 11px;
}

.info-kv {
  font-size: var(--text-sm);
}

.info-dl {
  display: grid;
  grid-template-columns: 98px minmax(0, 1fr);
  gap: 7px 8px;
  margin: 0;
  font-size: var(--text-xs);
}

.info-dl dt {
  color: var(--text-muted);
  font-weight: 600;
}

.info-dl dd {
  margin: 0;
  color: var(--text-primary);
  word-break: break-word;
}

.mono {
  font-family: var(--font-mono);
  font-size: 11px;
}

.info-related-list {
  display: grid;
  gap: 5px;
}

.info-related-more {
  padding: 7px 10px;
  border: 1px dashed var(--border-default);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--brand-primary);
  font-size: var(--text-xs);
  font-weight: 600;
  cursor: pointer;
}

.info-related-more:hover {
  background: var(--brand-primary-soft);
  border-color: var(--brand-primary-border);
}

.info-related-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  text-align: left;
  color: var(--text-secondary);
  transition: background-color var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard);
}

.info-related-btn:hover {
  background: var(--bg-hover);
  border-color: var(--brand-primary-border);
  color: var(--brand-primary);
}

.info-related-btn span {
  display: grid;
  min-width: 0;
}

.info-related-btn strong {
  color: var(--text-primary);
  font-size: var(--text-xs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-related-btn small {
  color: var(--text-muted);
  font-size: 11px;
  font-style: italic;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-empty {
  display: grid;
  justify-items: center;
  align-content: center;
  text-align: center;
  gap: 10px;
  flex: 1;
  padding: 20px 10px;
  color: var(--text-muted);
}

.info-empty__orb {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 800;
}

.info-empty strong {
  color: var(--text-primary);
  font-size: var(--text-base);
}

.info-empty p {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.55;
}

.info-empty kbd {
  padding: 1px 5px;
  border: 1px solid var(--border-default);
  border-radius: 4px;
  background: var(--bg-subtle);
  color: var(--text-dim);
  font-family: var(--font-mono);
  font-size: 11px;
}

.info-tips {
  width: 100%;
  margin: 8px 0 0;
  padding: 10px 12px;
  list-style: none;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  text-align: left;
  font-size: var(--text-xs);
  display: grid;
  gap: 5px;
}
</style>
