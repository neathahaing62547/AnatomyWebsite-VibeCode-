<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Box,
  Clock,
  Compass,
  Images,
  Layers,
  ShieldCheck,
  Trash2,
} from 'lucide-vue-next'
import DashboardTopbar from '../components/dashboard/DashboardTopbar.vue'
import DashboardSidebar from '../components/dashboard/DashboardSidebar.vue'
import AnatomyWorkspaceViewer from '../components/anatomy/AnatomyWorkspaceViewer.vue'
import AnatomyInformationPanel from '../components/anatomy/AnatomyInformationPanel.vue'
import AnatomySystemsPanel from '../components/anatomy/AnatomySystemsPanel.vue'
import AnatomyExplorerList from '../components/anatomy/AnatomyExplorerList.vue'
import AnatomySettingsPanel from '../components/anatomy/AnatomySettingsPanel.vue'
import { AppBadge, AppButton, AppDrawer, AppEmptyState } from '../components/ui/index.js'
import { ANATOMY_SYSTEMS } from '../constants/anatomySystems.js'
import { useDashboardHistory } from '../composables/useDashboardHistory.js'
import { useAuthStore } from '../stores/auth.js'

const route = useRoute()
const router = useRouter()
const { locale } = useI18n()
const auth = useAuthStore()
const { recentItems, exploredCount, recordView, clearHistory } = useDashboardHistory()

const activeSection = ref('viewer') // home | viewer | systems | explorer | favorites | settings
const sidebarCollapsed = ref(false)
const mobileNavOpen = ref(false)
const inspectorOpen = ref(true)

const viewerRef = ref(null)
const sex = ref('male')
const manifest = ref(null)
const layers = ref([])
const selectedRecords = ref([])
const selectedIds = ref([])
const isIsolated = ref(false)
const dimUnselected = ref(false)
const highlightedLayer = ref('')
const activeSystemFilter = ref('')
const pendingSelectOrganId = ref('')
const telemetry = ref(null)
const selectedRowPlacement = ref(null)
const isDragging3D = ref(false)

// Settings persisted locally
const reducedMotion = ref(false)
const qualityCap = ref(2)
const defaultExplodeMode = ref('layered')
const showTelemetryOverlay = ref(false)

const isWorkspaceSection = computed(() =>
  activeSection.value === 'viewer' || activeSection.value === 'systems' || activeSection.value === 'explorer',
)

const systemCounts = computed(() => {
  const counts = Object.fromEntries(ANATOMY_SYSTEMS.map((s) => [s.key, 0]))
  if (manifest.value) {
    for (const s of ANATOMY_SYSTEMS) {
      counts[s.key] = manifest.value.layerCounts[s.key] || 0
    }
  }
  return counts
})

const loadedCount = computed(() => layers.value.filter((l) => l.loaded).reduce((sum, l) => sum + l.count, 0))
const totalOrgans = computed(() => manifest.value?.totalOrgans || 0)

const favoriteItems = computed(() =>
  auth.favorites.map((fav) => {
    const key = fav.item_key
    if (key.startsWith('anatria:')) {
      const [, favSex, ...rest] = key.split(':')
      const organId = rest.join(':')
      const found = manifest.value?.sex === favSex ? manifest.value.byOrganId.get(organId) : null
      return {
        ...fav,
        source: 'anatria',
        sex: favSex,
        organId,
        label: found?.name_en || organId.replaceAll('_', ' '),
        meta: `${found?.ta2_latin ? `${found.ta2_latin} · ` : ''}${favSex === 'female' ? 'Female Trunk' : 'Male'} · Anatria-3D`,
      }
    }
    return { ...fav, source: 'legacy', label: key, meta: `Saved ${fav.kind}` }
  }),
)

function navigate(section) {
  mobileNavOpen.value = false
  if (section === 'library') {
    router.push('/anatomy-library')
    return
  }
  activeSection.value = section
}

function onAtlasReady(nextManifest) {
  manifest.value = nextManifest
  // Apply pending cross-sex selection or deep-linked structure query
  const targetId = pendingSelectOrganId.value || (typeof route.query.structure === 'string' ? route.query.structure : '')
  pendingSelectOrganId.value = ''
  if (targetId && nextManifest.byOrganId.has(targetId)) {
    viewerRef.value?.selectAndFocusOrgan(targetId, { focus: true })
  }
}

function onStateChange(state) {
  layers.value = state.layers || []
  selectedIds.value = state.selectedIds || []
  isIsolated.value = Boolean(state.isIsolated)
  dimUnselected.value = Boolean(state.dimUnselected)
  highlightedLayer.value = state.highlightedLayer || ''
  selectedRowPlacement.value = state.selectedRowPlacement || null
}

function onSelectionChange({ records }) {
  selectedRecords.value = records || []
  if (records && records.length === 1) {
    const organ = records[0].organ
    recordView({
      key: organ.organ_id,
      label: organ.name_en,
      latin: organ.ta2_latin,
      sex: organ.sex,
      systemKey: organ.layerKey,
      source: 'anatria',
    })
  }
}

function onUpdateSex(nextSex) {
  if (nextSex !== 'male' && nextSex !== 'female') return
  if (sex.value === nextSex) return
  sex.value = nextSex
  selectedRecords.value = []
  selectedIds.value = []
  activeSystemFilter.value = ''
}

async function onSelectSystemFromSidebar(sysKey) {
  mobileNavOpen.value = false
  activeSystemFilter.value = sysKey
  activeSection.value = 'viewer'
  const layer = layers.value.find((l) => l.key === sysKey)
  if (layer?.available) {
    await viewerRef.value?.setLayerVisible(sysKey, true)
  } else {
    activeSection.value = 'systems'
  }
}

async function onSelectOrgan(organ, opts = {}) {
  if (!organ) return
  if (organ.sex && organ.sex !== sex.value) {
    pendingSelectOrganId.value = organ.organ_id
    sex.value = organ.sex
  } else {
    await viewerRef.value?.selectAndFocusOrgan(organ.organ_id, { focus: true, ...opts })
  }
  activeSection.value = isWorkspaceSection.value ? activeSection.value : 'viewer'
}

function onBrowseLayer(layerKey) {
  activeSystemFilter.value = layerKey
  activeSection.value = 'explorer'
}

function onExplodeLayer(layerKey) {
  viewerRef.value?.setExplodeScope('system', layerKey)
  viewerRef.value?.animateExplodeTo(0.88)
}

function onExplodeRegion(regionKey) {
  viewerRef.value?.setExplodeScope('region', regionKey)
  viewerRef.value?.animateExplodeTo(0.88)
}

function onExplodeSelection() {
  viewerRef.value?.setExplodeScope('selection', '')
  viewerRef.value?.animateExplodeTo(0.85)
}

function openFavorite(fav) {
  if (fav.source === 'anatria') {
    onSelectOrgan({ organ_id: fav.organId, sex: fav.sex })
  }
}

function applyRouteQuery() {
  const { model, view, system } = route.query
  if (model === 'female') sex.value = 'female'
  if (model === 'male') sex.value = 'male'
  if (typeof view === 'string' && ['home', 'viewer', 'systems', 'explorer', 'favorites', 'settings'].includes(view)) {
    activeSection.value = view
  }
  if (typeof system === 'string' && system) {
    activeSystemFilter.value = system
  }
}

onMounted(() => {
  applyRouteQuery()
})

watch(() => route.query, applyRouteQuery)
</script>

<template>
  <div class="dash-app" :class="{ 'is-dragging-3d': isDragging3D }">
    <DashboardTopbar
      :active-section="activeSection"
      :sex="sex"
      :manifest="manifest"
      :inspector-open="inspectorOpen"
      @open-mobile-nav="mobileNavOpen = true"
      @navigate="navigate"
      @update-sex="onUpdateSex"
      @set-view="(v) => viewerRef?.setView(v)"
      @reset-camera="viewerRef?.resetCamera()"
      @toggle-fullscreen="viewerRef?.toggleFullscreen()"
      @toggle-inspector="inspectorOpen = !inspectorOpen"
      @select-search-organ="(o) => onSelectOrgan(o)"
    />

    <div class="dash-body">
      <div class="dash-sidebar-desktop">
        <DashboardSidebar
          :active-section="activeSection"
          :active-system="activeSystemFilter"
          :system-counts="systemCounts"
          :favorites-count="auth.favorites.length"
          :collapsed="sidebarCollapsed"
          :locale="locale"
          :sex="sex"
          @navigate="navigate"
          @select-system="onSelectSystemFromSidebar"
          @toggle-collapse="sidebarCollapsed = !sidebarCollapsed"
        />
      </div>

      <AppDrawer :open="mobileNavOpen" side="left" title="Anatria-3D Dashboard" @close="mobileNavOpen = false">
        <DashboardSidebar
          mobile
          :active-section="activeSection"
          :active-system="activeSystemFilter"
          :system-counts="systemCounts"
          :favorites-count="auth.favorites.length"
          :locale="locale"
          :sex="sex"
          @navigate="navigate"
          @select-system="onSelectSystemFromSidebar"
        />
      </AppDrawer>

      <main class="dash-main" :class="{ 'is-workspace': isWorkspaceSection }">
        <!-- PERSISTENT 3D WORKSPACE (kept mounted across viewer / systems / explorer so models never reload!) -->
        <section
          v-show="isWorkspaceSection"
          class="workspace-grid"
          :class="{
            'has-side-panel': activeSection === 'systems' || activeSection === 'explorer',
            'no-inspector': !inspectorOpen,
          }"
        >
          <!-- Contextual Left Tool Panel for Systems / Explorer -->
          <div v-if="activeSection === 'systems'" class="workspace-side">
            <AnatomySystemsPanel
              :layers="layers"
              :manifest="manifest"
              :highlighted-layer="highlightedLayer"
              @toggle-layer="(k, v) => viewerRef?.setLayerVisible(k, v)"
              @set-opacity="(k, v) => viewerRef?.setLayerOpacity(k, v)"
              @highlight-layer="(k) => viewerRef?.setHighlightedLayer(k)"
              @isolate-layer="(k) => viewerRef?.isolateLayer(k)"
              @explode-layer="onExplodeLayer"
              @search-layer="onBrowseLayer"
              @load-all="viewerRef?.loadAllSystems()"
              @restore-all="viewerRef?.restoreAll()"
            />
          </div>

          <div v-else-if="activeSection === 'explorer'" class="workspace-side">
            <AnatomyExplorerList
              :manifest="manifest"
              :selected-ids="selectedIds"
              :initial-layer="activeSystemFilter"
              @select-organ="onSelectOrgan"
              @toggle-hide="(id) => viewerRef?.toggleOrganHidden(id)"
            />
          </div>

          <!-- Center Large Interactive 3D Viewer -->
          <div class="workspace-stage">
            <AnatomyWorkspaceViewer
              ref="viewerRef"
              :sex="sex"
              :reduced-motion="reducedMotion"
              :quality-cap="qualityCap"
              :default-explode-mode="defaultExplodeMode"
              :show-telemetry-overlay="showTelemetryOverlay"
              @atlas-ready="onAtlasReady"
              @state-change="onStateChange"
              @selection-change="onSelectionChange"
              @telemetry="(t) => { telemetry = t }"
              @drag-change="(v) => { isDragging3D = Boolean(v) }"
            />
          </div>

          <!-- Right Structure Information Sidebar -->
          <div v-show="inspectorOpen" class="workspace-inspector">
            <AnatomyInformationPanel
              :manifest="manifest"
              :selected-records="selectedRecords"
              :is-isolated="isIsolated"
              :dim-unselected="dimUnselected"
              :row-placement="selectedRowPlacement"
              @focus="(id) => viewerRef?.selectAndFocusOrgan(id, { focus: true })"
              @select-related="(o) => onSelectOrgan(o)"
              @isolate="viewerRef?.isolateSelection()"
              @hide="viewerRef?.hideSelected()"
              @dim-toggle="viewerRef?.setDimUnselected(!dimUnselected)"
              @explode-system="onExplodeLayer"
              @explode-region="onExplodeRegion"
              @explode-selection="onExplodeSelection"
              @restore-all="viewerRef?.restoreAll()"
              @clear-selection="viewerRef?.clearSelection()"
            />
          </div>
        </section>

        <!-- HOME / OVERVIEW -->
        <section v-if="activeSection === 'home'" class="dash-page">
          <header class="dash-welcome">
            <div>
              <p class="dash-eyebrow">INTERACTIVE MEDICAL EDUCATION · ANATRIA-3D ASSETS</p>
              <h1>{{ auth.user ? `Welcome back, ${auth.user.name}.` : '3D Human Anatomy Dashboard' }}</h1>
              <p class="dash-subtitle">
                Powered by verified CC-licensed Anatria-3D meshes with coordinate-accurate camera controls, mathematical layered/radial exploded views, raycast selection, and on-demand system streaming.
              </p>
            </div>
            <div class="dash-welcome__actions">
              <AppButton variant="primary" size="lg" @click="navigate('viewer')">
                <template #icon-left><Box :size="17" /></template>
                Open 3D Anatomy
              </AppButton>
              <AppButton variant="outline" size="lg" @click="navigate('library')">
                <template #icon-left><Images :size="16" /></template>
                Image Library
              </AppButton>
            </div>
          </header>

          <!-- Verified Real Asset Statistics -->
          <section class="dash-stats">
            <article class="dash-stat-card">
              <span>Active Atlas</span>
              <strong>{{ sex === 'female' ? 'Female Trunk' : 'Male Body' }}</strong>
              <small>{{ manifest?.rawLicense || 'CC BY-SA 4.0' }}</small>
            </article>
            <article class="dash-stat-card">
              <span>Verified Structures</span>
              <strong class="tabular-nums">{{ totalOrgans.toLocaleString() }}</strong>
              <small>Exact 1:1 manifest-to-GLB match</small>
            </article>
            <article class="dash-stat-card">
              <span>Currently Loaded</span>
              <strong class="tabular-nums">{{ loadedCount.toLocaleString() }}</strong>
              <small>Lazy-loaded on demand</small>
            </article>
            <article class="dash-stat-card">
              <span>Structures Viewed</span>
              <strong class="tabular-nums">{{ exploredCount }}</strong>
              <small>Saved locally in browser</small>
            </article>
          </section>

          <div v-if="manifest?.meta?.limitations?.length" class="dash-limitations">
            <AlertTriangle :size="16" />
            <div>
              <strong>Known Source Atlas Limitations ({{ manifest.meta.label }})</strong>
              <ul>
                <li v-for="lim in manifest.meta.limitations" :key="lim">{{ lim }}</li>
              </ul>
            </div>
          </div>

          <section class="dash-block">
            <div class="dash-block__head">
              <div>
                <h2>11 Anatomy Systems</h2>
                <p>Click any available system to lazy-load and view it inside the 3D scene.</p>
              </div>
              <button type="button" class="dash-link-btn" @click="navigate('systems')">
                Manage all systems <ArrowRight :size="14" />
              </button>
            </div>
            <div class="dash-systems-grid">
              <button
                v-for="sys in ANATOMY_SYSTEMS"
                :key="sys.key"
                type="button"
                class="dash-sys-card"
                :class="{ 'is-empty': (systemCounts[sys.key] ?? 0) === 0 }"
                :style="{ '--sys-color': sys.color, '--sys-soft': sys.softColor }"
                @click="onSelectSystemFromSidebar(sys.key)"
              >
                <div class="dash-sys-card__top">
                  <span class="dash-sys-card__icon" aria-hidden="true">
                    <component :is="sys.icon" :size="19" />
                  </span>
                  <AppBadge :variant="(systemCounts[sys.key] ?? 0) > 0 ? 'primary' : 'neutral'">
                    {{ (systemCounts[sys.key] ?? 0) > 0 ? systemCounts[sys.key].toLocaleString() : 'Unavailable' }}
                  </AppBadge>
                </div>
                <h3>{{ sys.names[locale] || sys.names.en }}</h3>
                <p>
                  {{ (systemCounts[sys.key] ?? 0) > 0
                    ? `Verified meshes in ${sex === 'female' ? 'female trunk' : 'male'} atlas`
                    : (sys.key === 'integumentary' && sex === 'male' ? 'No true skin mesh (regional tiles separate)' : 'Not present in this source atlas') }}
                </p>
              </button>
            </div>
          </section>

          <section v-if="recentItems.length" class="dash-block">
            <div class="dash-block__head">
              <div>
                <h2>Recently Viewed</h2>
                <p>Your latest explored anatomical structures.</p>
              </div>
              <button type="button" class="dash-link-btn" @click="clearHistory">
                <Trash2 :size="13" /> Clear history
              </button>
            </div>
            <div class="dash-record-grid">
              <button
                v-for="item in recentItems.slice(0, 8)"
                :key="`${item.source}:${item.sex}:${item.key}`"
                type="button"
                class="dash-record-card"
                @click="item.source === 'anatria' ? onSelectOrgan({ organ_id: item.key, sex: item.sex || 'male' }) : navigate('viewer')"
              >
                <div>
                  <strong>{{ item.label }}</strong>
                  <small>{{ item.latin || item.systemKey || item.source }}</small>
                </div>
                <Clock :size="14" />
              </button>
            </div>
          </section>

          <footer class="dash-attribution">
            <ShieldCheck :size="15" />
            <span>
              Male atlas: <strong>CC BY-SA 4.0</strong> (Z-Anatomy / BodyParts3D, © DBCLS).
              Female trunk atlas: <strong>CC BY 4.0</strong> (NIH Human Reference Atlas / Visible Human Female).
              Kept strictly separate.
              <a href="/THIRD-PARTY-LICENSES.md" target="_blank" rel="noreferrer">THIRD-PARTY-LICENSES.md</a>
            </span>
          </footer>
        </section>

        <!-- FAVORITES -->
        <section v-else-if="activeSection === 'favorites'" class="dash-page">
          <header class="dash-welcome">
            <div>
              <p class="dash-eyebrow">SAVED LIBRARY</p>
              <h1>Favorites</h1>
              <p class="dash-subtitle">Structures bookmarked across sessions using your existing account API.</p>
            </div>
            <AppButton variant="primary" @click="navigate('explorer')">
              <template #icon-left><Compass :size="15" /></template>
              Browse Explorer
            </AppButton>
          </header>

          <AppEmptyState
            v-if="!auth.user"
            title="Sign in to view favorites"
            description="Sign in to save and sync your bookmarked Anatria-3D structures."
            :icon="Bookmark"
          >
            <template #action>
              <AppButton variant="primary" @click="auth.openAuth('login')">Sign in</AppButton>
            </template>
          </AppEmptyState>
          <div v-else-if="favoriteItems.length" class="dash-record-grid">
            <button
              v-for="fav in favoriteItems"
              :key="fav.id"
              type="button"
              class="dash-record-card"
              @click="openFavorite(fav)"
            >
              <div>
                <strong>{{ fav.label }}</strong>
                <small>{{ fav.meta }}</small>
              </div>
              <ArrowRight :size="14" />
            </button>
          </div>
          <AppEmptyState
            v-else
            title="No favorites yet"
            description="Select any structure in the 3D viewer and click the bookmark icon in the inspector."
            :icon="Bookmark"
          >
            <template #action>
              <AppButton variant="primary" @click="navigate('viewer')">Open 3D Anatomy</AppButton>
            </template>
          </AppEmptyState>
        </section>

        <!-- SETTINGS -->
        <section v-else-if="activeSection === 'settings'" class="dash-page">
          <AnatomySettingsPanel
            v-model:reduced-motion="reducedMotion"
            v-model:quality-cap="qualityCap"
            v-model:default-explode-mode="defaultExplodeMode"
            v-model:show-telemetry-overlay="showTelemetryOverlay"
            :telemetry="telemetry"
          />
        </section>
      </main>
    </div>
  </div>
</template>

<style scoped>
.dash-app {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--bg-canvas);
  color: var(--text-primary);
}

.dash-app.is-dragging-3d {
  user-select: none;
  -webkit-user-select: none;
}

.dash-app.is-dragging-3d .dash-topbar,
.dash-app.is-dragging-3d .dash-sidebar-desktop,
.dash-app.is-dragging-3d .workspace-side,
.dash-app.is-dragging-3d .workspace-inspector {
  pointer-events: none !important;
}

.dash-body {
  flex: 1;
  display: flex;
  min-height: calc(100dvh - var(--navbar-height));
}

.dash-sidebar-desktop {
  display: flex;
  position: sticky;
  top: var(--navbar-height);
  height: calc(100dvh - var(--navbar-height));
}

.dash-main {
  flex: 1;
  min-width: 0;
  padding: var(--space-5) clamp(14px, 2.2vw, 28px) var(--space-8);
}

.dash-main.is-workspace {
  padding: 12px;
  height: calc(100dvh - var(--navbar-height));
  overflow: hidden;
}

/* 3D Workspace Grid */
.workspace-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 316px;
  gap: 12px;
  height: 100%;
  min-height: 0;
}

.workspace-grid.has-side-panel {
  grid-template-columns: 318px minmax(0, 1fr) 308px;
}

.workspace-grid.no-inspector {
  grid-template-columns: minmax(0, 1fr);
}

.workspace-grid.has-side-panel.no-inspector {
  grid-template-columns: 318px minmax(0, 1fr);
}

.workspace-side,
.workspace-stage,
.workspace-inspector {
  min-width: 0;
  min-height: 0;
  height: 100%;
}

/* Non-workspace pages */
.dash-page {
  max-width: 1320px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.dash-welcome {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.dash-eyebrow {
  margin: 0 0 6px;
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.dash-welcome h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 2.4vw, 2rem);
  font-weight: 700;
  letter-spacing: -0.03em;
}

.dash-subtitle {
  margin: 6px 0 0;
  max-width: 680px;
  color: var(--text-secondary);
  font-size: var(--text-base);
  line-height: 1.6;
}

.dash-welcome__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.dash-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.dash-stat-card {
  display: grid;
  gap: 4px;
  padding: 16px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  box-shadow: var(--shadow-xs);
}

.dash-stat-card span {
  color: var(--text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
}

.dash-stat-card strong {
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 700;
}

.dash-stat-card small {
  color: var(--text-secondary);
  font-size: var(--text-xs);
}

.dash-limitations {
  display: flex;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--status-warning-border);
  border-radius: var(--radius-md);
  background: var(--status-warning-soft);
  color: var(--status-warning);
  font-size: var(--text-xs);
  line-height: 1.5;
}

.dash-limitations ul {
  margin: 4px 0 0;
  padding-left: 16px;
  display: grid;
  gap: 2px;
}

.dash-block {
  display: grid;
  gap: 12px;
}

.dash-block__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.dash-block__head h2 {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: 700;
}

.dash-block__head p {
  margin: 3px 0 0;
  color: var(--text-secondary);
  font-size: var(--text-sm);
}

.dash-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--brand-primary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.dash-systems-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.dash-sys-card {
  display: grid;
  gap: 8px;
  padding: 14px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  text-align: left;
  transition: transform var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard), box-shadow var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) var(--ease-standard);
}

.dash-sys-card:hover {
  transform: translateY(-2px);
  border-color: var(--brand-primary-border);
  background: var(--bg-hover);
  box-shadow: var(--shadow-sm);
}

.dash-sys-card.is-empty {
  opacity: 0.65;
}

.dash-sys-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dash-sys-card__icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  background: var(--sys-soft);
  color: var(--sys-color);
}

.dash-sys-card h3 {
  margin: 0;
  color: var(--text-primary);
  font-size: var(--text-base);
  font-weight: 700;
}

.dash-sys-card p {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  line-height: 1.45;
}

.dash-record-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 10px;
}

.dash-record-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  color: var(--text-muted);
  text-align: left;
  transition: border-color var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
}

.dash-record-card:hover {
  border-color: var(--brand-primary-border);
  background: var(--bg-hover);
  color: var(--brand-primary);
}

.dash-record-card strong {
  display: block;
  color: var(--text-primary);
  font-size: var(--text-sm);
}

.dash-record-card small {
  display: block;
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.dash-attribution {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: var(--text-xs);
  line-height: 1.5;
}

.dash-attribution a {
  color: var(--brand-primary);
  font-weight: 600;
}

@media (max-width: 1200px) {
  .workspace-grid.has-side-panel {
    grid-template-columns: 280px minmax(0, 1fr);
  }
  .workspace-grid.has-side-panel .workspace-inspector {
    display: none;
  }
  .dash-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .dash-sidebar-desktop {
    display: none;
  }
  .dash-main.is-workspace {
    height: auto;
    min-height: calc(100dvh - var(--navbar-height));
    overflow: visible;
  }
  .workspace-grid,
  .workspace-grid.has-side-panel {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
  }
  .workspace-stage {
    height: 62dvh;
    min-height: 440px;
  }
  .workspace-side,
  .workspace-inspector {
    display: flex;
    flex-direction: column;
    height: 460px;
    max-height: 70dvh;
    min-height: 320px;
  }
}

@media (max-width: 640px) {
  .dash-stats {
    grid-template-columns: 1fr;
  }
}
</style>
