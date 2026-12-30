<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  AlertTriangle,
  Box,
  Columns2,
  Expand,
  Eye,
  Hand,
  Layers,
  Maximize2,
  Minimize2,
  MousePointer2,
  RotateCcw,
  Rows3,
  Scan,
  Shrink,
  SlidersHorizontal,
  Tag,
  ZoomIn,
  ZoomOut,
} from 'lucide-vue-next'
import { AnatomyScene } from '../../anatomy/AnatomyScene.js'
import { CAMERA_VIEWS } from '../../anatomy/AnatomyCameraController.js'
import { ANATOMY_REGION_DEFS } from '../../anatomy/anatomyRegions.js'
import { useTheme } from '../../useTheme.js'

const props = defineProps({
  sex: { type: String, default: 'male' },
  reducedMotion: Boolean,
  qualityCap: { type: Number, default: 2 },
  defaultExplodeMode: { type: String, default: 'layered' },
  showTelemetryOverlay: Boolean,
})

const emit = defineEmits([
  'atlas-ready',
  'state-change',
  'selection-change',
  'telemetry',
  'status-change',
  'explode-change',
  'drag-change',
])

const { theme } = useTheme()
const stageRef = ref(null)
const canvasHostRef = ref(null)

let sceneEngine = null

const status = ref({ state: 'loading', percent: 0, message: 'Initializing 3D viewer…' })
const contextLost = ref(false)
const panMode = ref(false)
const isDragging = ref(false)
const isFullscreen = ref(false)
const hoverTip = ref(null)
const sceneState = ref({
  layers: [],
  loadedOrgans: 0,
  totalOrgans: 0,
  selectedIds: [],
  hiddenCount: 0,
  isIsolated: false,
  dimUnselected: false,
  explodeScope: 'all',
  explodeScopeKey: '',
  explodeMode: props.defaultExplodeMode,
  explodeFactor: 0,
  explodeStage: { id: 'assembled', label: 'Assembled', range: '0%' },
  rowLayoutEnabled: false,
  rowGroupBy: 'system',
  rowDirection: 'horizontal',
  rowSpacing: 0.22,
  itemSpacing: 0.06,
  showRowLabels: true,
  rowStats: null,
  rowBounds: null,
  selectedRowPlacement: null,
  leftSign: 1,
})
const rowLabels = ref([])
const telemetry = ref(null)
const surfaceOpacity = ref(0.28)
const outerFade = ref(1.0)
const explodeDrawerOpen = ref(typeof window === 'undefined' ? true : window.innerWidth > 720)
const selectedScopeKey = ref('')

const loadedLayers = computed(() => sceneState.value.layers.filter((l) => l.available && l.loaded))
const isFemale = computed(() => props.sex === 'female')
const explodePercent = computed(() => Math.round((sceneState.value.explodeFactor || 0) * 100))
const rowStatsSummary = computed(() => {
  const s = sceneState.value.rowStats
  if (!s) return ''
  const parts = [`${s.groupCount} ${s.groupCount === 1 ? 'group' : 'groups'}`]
  if (s.bandCount > 1 && s.bandCount < s.groupCount) {
    parts.push(`${s.bandCount} bands`)
  }
  if (sceneState.value.rowGroupBy === 'category' || sceneState.value.rowGroupBy === 'hierarchy') {
    parts.push(`${s.flatGroupCount} flat · ${s.nestedGroupCount} nested`)
  }
  return parts.join(' · ')
})
const rowBoundsSummary = computed(() => {
  const b = sceneState.value.rowBounds
  if (!b || !b.width || !b.height) return ''
  return `${b.width.toFixed(1)}×${b.height.toFixed(1)} m`
})
const rowMetadataNote = computed(() => {
  if (sceneState.value.rowGroupBy === 'hierarchy') {
    return 'Uses real manifest path[] nesting; depth-1 collections are labeled flat (all GLB scene graphs are flat).'
  }
  if (sceneState.value.rowGroupBy === 'category') {
    return 'Grouped by top-level manifest path[0] category; depth-1 entries have no nested children.'
  }
  if (sceneState.value.rowGroupBy === 'region') {
    return 'Grouped by body region; structures stay sorted by anatomical system within each row.'
  }
  return '0–70% explode → 70–100% organized rows (Z=0 plane at 100%).'
})

function onExplodeSlider(event) {
  const val = Number(event.target.value) / 100
  sceneState.value.explodeFactor = val
  sceneEngine?.setExplodeFactor(val)
}

function toggleRowLayout() {
  const next = !sceneState.value.rowLayoutEnabled
  sceneState.value.rowLayoutEnabled = next
  sceneEngine?.setRowLayoutEnabled(next)
}

function onRowGroupBy(groupBy) {
  sceneState.value.rowGroupBy = groupBy
  sceneEngine?.setRowGroupBy(groupBy)
}

function onRowDirection(direction) {
  sceneState.value.rowDirection = direction
  sceneEngine?.setRowDirection(direction)
}

function onRowSpacing(event) {
  const meters = Number(event.target.value) / 100
  sceneState.value.rowSpacing = meters
  sceneEngine?.setRowSpacing(meters)
}

function onItemSpacing(event) {
  const meters = Number(event.target.value) / 100
  sceneState.value.itemSpacing = meters
  sceneEngine?.setItemSpacing(meters)
}

function toggleRowLabels() {
  const next = !sceneState.value.showRowLabels
  sceneState.value.showRowLabels = next
  sceneEngine?.setShowRowLabels(next)
}

function resetExplode() {
  sceneState.value.explodeFactor = 0
  rowLabels.value = []
  sceneEngine?.resetExplode()
}

function assembleAll() {
  sceneEngine?.assembleAll()
}

function onScopeChange(scope) {
  if (scope === 'system') {
    selectedScopeKey.value = loadedLayers.value[0]?.key || 'skeletal'
  } else if (scope === 'region') {
    selectedScopeKey.value = ANATOMY_REGION_DEFS[0].key
  } else {
    selectedScopeKey.value = ''
  }
  sceneEngine?.setExplodeScope(scope, selectedScopeKey.value)
}

function onScopeKeyChange(key) {
  selectedScopeKey.value = key
  sceneEngine?.setExplodeScope(sceneState.value.explodeScope, key)
}

function onModeChange(mode) {
  sceneEngine?.setExplodeMode(mode)
}

function animateExplode(target) {
  sceneEngine?.animateExplodeTo(target)
}

function animateToRowLayout() {
  sceneEngine?.animateToRowLayout()
}

function animateToMaxExplode() {
  sceneEngine?.animateToMaxExplode()
}

function onSurfaceOpacity(event) {
  const val = Number(event.target.value) / 100
  surfaceOpacity.value = val
  sceneEngine?.setSurfaceOpacity(val)
}

function onOuterFade(event) {
  const val = Number(event.target.value) / 100
  outerFade.value = val
  sceneEngine?.setOuterFade(val)
}

function togglePan(enabled) {
  panMode.value = enabled
  sceneEngine?.setPanMode(enabled)
}

function setView(view) {
  sceneEngine?.setView(view)
}

function resetCamera() {
  sceneEngine?.resetCamera()
}

function fitAll() {
  sceneEngine?.fitAll()
}

function zoom(dir) {
  sceneEngine?.zoom(dir)
}

function toggleFullscreen() {
  const el = stageRef.value
  if (!el) return
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => { })
  } else {
    el.requestFullscreen?.().catch(() => { })
  }
}

function onFullscreenChange() {
  isFullscreen.value = Boolean(document.fullscreenElement)
}

function onKeydown(event) {
  const tag = document.activeElement?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.ctrlKey || event.metaKey || event.altKey) return
  const key = event.key.toLowerCase()
  if (key === 'a') setView('anterior')
  else if (key === 'p') setView('posterior')
  else if (key === 'l') setView('left')
  else if (key === 'r') setView('right')
  else if (key === 's') setView('superior')
  else if (key === 'i') setView('inferior')
  else if (key === 'f') fitAll()
  else if (key === 'e') animateExplode(sceneState.value.explodeFactor > 0.2 ? 0 : 0.85)
  else if (event.key === '+' || event.key === '=' || event.code === 'NumpadAdd') zoom(1)
  else if (event.key === '-' || event.key === '_' || event.code === 'NumpadSubtract') zoom(-1)
}

function retryLoad() {
  sceneEngine?.loadAtlas(props.sex)
}

onMounted(() => {
  sceneEngine = new AnatomyScene(canvasHostRef.value, {
    onStatus: (s) => {
      status.value = s
      emit('status-change', s)
    },
    onAtlasReady: (manifest) => {
      surfaceOpacity.value = 0.28
      outerFade.value = 1.0
      emit('atlas-ready', manifest)
    },
    onStateChange: (state) => {
      sceneState.value = state
      emit('state-change', state)
    },
    onSelectionChange: (ids, records) => {
      emit('selection-change', { ids, records })
    },
    onHoverChange: (payload) => {
      if (!payload || !stageRef.value) {
        hoverTip.value = null
        return
      }
      const rect = stageRef.value.getBoundingClientRect()
      hoverTip.value = {
        name: payload.organ.name_en,
        latin: payload.organ.ta2_latin,
        layer: payload.organ.layerKey,
        x: Math.min(Math.max(payload.clientX - rect.left + 14, 10), Math.max(10, rect.width - 240)),
        y: Math.min(Math.max(payload.clientY - rect.top - 12, 10), Math.max(10, rect.height - 64)),
      }
    },
    onExplodeChange: (val) => {
      sceneState.value.explodeFactor = val
      emit('explode-change', val)
    },
    onRowLabels: (labels) => {
      rowLabels.value = labels || []
    },
    onTelemetry: (t) => {
      telemetry.value = t
      emit('telemetry', t)
    },
    onDragChange: (dragging) => {
      const flag = Boolean(dragging)
      isDragging.value = flag
      emit('drag-change', flag)
    },
    onContextLost: () => { contextLost.value = true },
    onContextRestored: () => { contextLost.value = false },
  })

  sceneEngine.setTheme(theme.value)
  sceneEngine.setReducedMotion(props.reducedMotion)
  sceneEngine.setQualityCap(props.qualityCap)
  sceneEngine.setExplodeMode(props.defaultExplodeMode)
  sceneEngine.loadAtlas(props.sex)

  document.addEventListener('fullscreenchange', onFullscreenChange)
  window.addEventListener('keydown', onKeydown)
})

watch(() => props.sex, (val) => {
  sceneEngine?.loadAtlas(val)
})
watch(theme, (val) => {
  sceneEngine?.setTheme(val)
})
watch(() => props.reducedMotion, (val) => {
  sceneEngine?.setReducedMotion(val)
})
watch(() => props.qualityCap, (val) => {
  sceneEngine?.setQualityCap(val)
})
watch(() => props.defaultExplodeMode, (val) => {
  sceneEngine?.setExplodeMode(val)
})

onBeforeUnmount(() => {
  isDragging.value = false
  emit('drag-change', false)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  window.removeEventListener('keydown', onKeydown)
  sceneEngine?.dispose()
  sceneEngine = null
})

defineExpose({
  setView,
  resetCamera,
  fitAll,
  zoom,
  toggleFullscreen,
  setLayerVisible: (k, v) => sceneEngine?.setLayerVisible(k, v),
  loadAllSystems: () => sceneEngine?.loadAllSystems(),
  setLayerOpacity: (k, v) => sceneEngine?.setLayerOpacity(k, v),
  setHighlightedLayer: (k) => sceneEngine?.setHighlightedLayer(k),
  isolateLayer: (k) => sceneEngine?.isolateLayer(k),
  isolateSelection: () => sceneEngine?.isolateSelection(),
  hideSelected: () => sceneEngine?.hideSelected(),
  toggleOrganHidden: (id) => sceneEngine?.toggleOrganHidden(id),
  setDimUnselected: (v) => sceneEngine?.setDimUnselected(v),
  restoreAll: () => {
    surfaceOpacity.value = 0.28
    outerFade.value = 1.0
    sceneEngine?.restoreAll()
  },
  selectAndFocusOrgan: (id, opts) => sceneEngine?.selectAndFocusOrgan(id, opts),
  clearSelection: () => sceneEngine?.clearSelection(),
  setExplodeScope: (scope, key) => {
    selectedScopeKey.value = key || ''
    sceneEngine?.setExplodeScope(scope, key || '')
  },
  setExplodeFactor: (val) => sceneEngine?.setExplodeFactor(val),
  animateExplodeTo: (target) => sceneEngine?.animateExplodeTo(target),
  animateToRowLayout,
  animateToMaxExplode,
  setRowLayoutEnabled: (val) => sceneEngine?.setRowLayoutEnabled(val),
  setRowGroupBy: (val) => sceneEngine?.setRowGroupBy(val),
  setRowDirection: (val) => sceneEngine?.setRowDirection(val),
  setRowSpacing: (val) => sceneEngine?.setRowSpacing(val),
  setItemSpacing: (val) => sceneEngine?.setItemSpacing(val),
  resetExplode,
  assembleAll,
  getTelemetry: () => sceneEngine?.getTelemetry() || null,
})
</script>

<template>
  <div ref="stageRef" class="vw-stage"
    :class="{ 'is-pan': panMode, 'is-fullscreen': isFullscreen, 'is-dragging': isDragging }">
    <!-- WebGL Canvas Host -->
    <div ref="canvasHostRef" class="vw-canvas" />

    <!-- Projected 2D Row Layout Group Labels (shown >= 72% when Row Layout is ON) -->
    <div v-if="rowLabels.length" class="vw-row-labels" aria-hidden="true">
      <div v-for="lbl in rowLabels" :key="lbl.key" class="vw-row-label"
        :style="{ left: `${lbl.x}px`, top: `${lbl.y}px`, opacity: lbl.opacity }">
        <strong>{{ lbl.label }}</strong>
        <span class="tabular-nums">{{ lbl.count }}</span>
        <em v-if="sceneState.rowGroupBy === 'hierarchy' || sceneState.rowGroupBy === 'category'"
          :class="lbl.isFlatCollection ? 'is-flat' : 'is-nested'">
          {{ lbl.isFlatCollection ? 'flat' : 'nested' }}
        </em>
      </div>
    </div>

    <!-- Top Status Badges -->
    <div class="vw-top-badges">
      <div class="vw-pill-count tabular-nums" :title="'Verified manifested meshes currently loaded in GPU'">
        <Box :size="13" />
        <span>{{ sceneState.loadedOrgans.toLocaleString() }} / {{ sceneState.totalOrgans.toLocaleString() }} structures
          loaded</span>
      </div>

      <div v-if="isFemale" class="vw-pill-warn">
        <AlertTriangle :size="13" />
        <span>Female trunk only (264 organs · spine, pelvis, viscera &amp; breast)</span>
      </div>
      <div v-else class="vw-pill-info">
        <span>Male atlas · CC BY-SA 4.0</span>
      </div>

      <button v-if="sceneState.loadedOrgans < sceneState.totalOrgans && status.state === 'ready'" type="button"
        class="vw-pill-action" @click="sceneEngine?.loadAllSystems()">
        Load all {{ isFemale ? '7 trunk (5.3 MB)' : '13 files (35.0 MB)' }}
      </button>
    </div>

    <!-- Optional Telemetry Overlay -->
    <div v-if="showTelemetryOverlay && telemetry" class="vw-telemetry tabular-nums">
      <span>{{ telemetry.fps }} FPS</span>
      <span>{{ telemetry.drawCalls }} draws</span>
      <span>{{ (telemetry.visibleTriangles / 1000).toFixed(0) }}k tris</span>
      <span>{{ telemetry.cachedGlbs }} GLBs</span>
      <span>+X={{ telemetry.leftSign > 0 ? 'Left' : 'Right' }}</span>
    </div>

    <!-- Hover Tooltip -->
    <div v-if="hoverTip" class="vw-hover-tip" :style="{ left: `${hoverTip.x}px`, top: `${hoverTip.y}px` }">
      <strong>{{ hoverTip.name }}</strong>
      <small v-if="hoverTip.latin">{{ hoverTip.latin }}</small>
      <span>{{ hoverTip.layer }}</span>
    </div>

    <!-- Active Selection Floating Chip -->
    <div v-if="sceneState.selectedIds.length > 1" class="vw-multi-chip">
      <span>{{ sceneState.selectedIds.length }} structures selected</span>
      <button type="button" @click="sceneEngine?.isolateSelection()">Isolate</button>
      <button type="button" @click="onScopeChange('selection'); animateExplode(0.8)">Explode group</button>
      <button type="button" @click="sceneEngine?.clearSelection()">Clear</button>
    </div>

    <!-- Camera Floating Bar (Right Edge / Top Right) -->
    <div class="vw-camera-bar" aria-label="Camera controls">
      <div class="vw-camera-group">
        <button v-for="view in CAMERA_VIEWS" :key="view.id" type="button" class="vw-cam-btn"
          :title="`${view.label} (${view.short === '3D' ? 'Iso' : view.short})`" :aria-label="view.label"
          @click="setView(view.id)">
          {{ view.short }}
        </button>
      </div>
      <div class="vw-camera-sep" />
      <div class="vw-camera-group">
        <button type="button" class="vw-cam-btn" :class="{ 'is-active': !panMode }" title="Orbit mode"
          aria-label="Orbit mode" @click="togglePan(false)">
          <MousePointer2 :size="14" />
        </button>
        <button type="button" class="vw-cam-btn" :class="{ 'is-active': panMode }" title="Pan mode"
          aria-label="Pan mode" @click="togglePan(true)">
          <Hand :size="14" />
        </button>
        <button type="button" class="vw-cam-btn" title="Zoom in (+)" aria-label="Zoom in" @click="zoom(1)">
          <ZoomIn :size="14" />
        </button>
        <button type="button" class="vw-cam-btn" title="Zoom out (-)" aria-label="Zoom out" @click="zoom(-1)">
          <ZoomOut :size="14" />
        </button>
        <button type="button" class="vw-cam-btn" title="Fit to view (F)" aria-label="Fit to view" @click="fitAll">
          <Scan :size="14" />
        </button>
        <button type="button" class="vw-cam-btn" title="Reset camera" aria-label="Reset camera" @click="resetCamera">
          <RotateCcw :size="14" />
        </button>
        <button type="button" class="vw-cam-btn" :title="isFullscreen ? 'Exit fullscreen' : 'Fullscreen'"
          :aria-label="isFullscreen ? 'Exit fullscreen' : 'Fullscreen'" @click="toggleFullscreen">
          <Minimize2 v-if="isFullscreen" :size="14" />
          <Maximize2 v-else :size="14" />
        </button>
      </div>
    </div>

    <!-- Bottom Animation & Exploded View Toolbar -->
    <div class="vw-bottom-bar" :class="{ 'is-collapsed': !explodeDrawerOpen }">
      <button type="button" class="vw-bottom-toggle" :aria-expanded="explodeDrawerOpen"
        @click="explodeDrawerOpen = !explodeDrawerOpen">
        <SlidersHorizontal :size="13" />
        <span>Explode &amp; Transparency</span>
      </button>

      <div v-show="explodeDrawerOpen" class="vw-bottom-controls">
        <div class="vw-ctrl-group">
          <label class="vw-ctrl-label">Scope</label>
          <select :value="sceneState.explodeScope" aria-label="Explosion scope"
            @change="onScopeChange($event.target.value)">
            <option value="all">All Loaded</option>
            <option value="system">System</option>
            <option value="region">Region</option>
            <option value="selection" :disabled="sceneState.selectedIds.length === 0">Selection ({{
              sceneState.selectedIds.length }})</option>
          </select>

          <select v-if="sceneState.explodeScope === 'system'" :value="selectedScopeKey"
            aria-label="Select system to explode" @change="onScopeKeyChange($event.target.value)">
            <option v-for="l in loadedLayers" :key="l.key" :value="l.key">{{ l.label }}</option>
          </select>

          <select v-else-if="sceneState.explodeScope === 'region'" :value="selectedScopeKey"
            aria-label="Select body region to explode" @change="onScopeKeyChange($event.target.value)">
            <option v-for="r in ANATOMY_REGION_DEFS" :key="r.key" :value="r.key">{{ r.label }}</option>
          </select>

          <select :value="sceneState.explodeMode" aria-label="Explosion math mode"
            @change="onModeChange($event.target.value)">
            <option value="layered">Layered</option>
            <option value="radial">Radial</option>
          </select>
        </div>

        <div class="vw-ctrl-group vw-ctrl-slider">
          <button type="button" class="vw-mini-btn" title="Animate medium exploded anatomy (50%)"
            @click="animateExplode(0.5)">
            <span>50%</span>
          </button>
          <button type="button" class="vw-mini-btn" title="Animate maximum exploded anatomy (100%, Row Layout OFF)"
            @click="animateToMaxExplode">
            <Expand :size="13" />
            <span>Explode</span>
          </button>
          <div class="vw-range-wrap">
            <input type="range" min="0" max="100" step="1" :value="explodePercent" aria-label="Explode range"
              @input="onExplodeSlider" />
            <div class="vw-range-ticks" aria-hidden="true">
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span :class="{ 'is-split': sceneState.rowLayoutEnabled }">70%</span>
              <span>100%</span>
            </div>
          </div>
          <output class="tabular-nums">{{ explodePercent }}%</output>
          <button type="button" class="vw-mini-btn"
            :class="{ 'is-active': sceneState.rowLayoutEnabled && explodePercent === 100 }"
            title="Smoothly morph into organized non-overlapping rows (100%)" @click="animateToRowLayout">
            <Rows3 :size="13" />
            <span>Rows 100%</span>
          </button>
          <button type="button" class="vw-mini-btn" title="Animate smoothly back to assembled pose"
            @click="assembleAll">
            <Shrink :size="13" />
            <span>Assemble All</span>
          </button>
          <button type="button" class="vw-mini-btn" :disabled="explodePercent === 0"
            title="Restore exact original assembled transforms immediately" @click="resetExplode">
            <RotateCcw :size="12" />
            <span>Reset Explode</span>
          </button>
        </div>

        <div class="vw-ctrl-group">
          <button type="button" class="vw-mini-btn" :class="{ 'is-active': sceneState.rowLayoutEnabled }"
            title="0–70% explodes anatomically; 70–100% morphs smoothly into organized non-overlapping rows"
            @click="toggleRowLayout">
            <Rows3 :size="13" />
            <span>Row Layout</span>
          </button>
          <label class="vw-ctrl-label"
            :title="isFemale ? 'Breast / integumentary opacity' : 'Regional surface territories opacity (not true skin)'">
            <Layers :size="12" />
            <span>{{ isFemale ? 'Surface' : 'Regions' }}</span>
            <input type="range" min="0" max="100" :value="Math.round(surfaceOpacity * 100)" @input="onSurfaceOpacity" />
          </label>
          <label v-if="!isFemale" class="vw-ctrl-label" title="Fade muscular layer to inspect internal organs">
            <Eye :size="12" />
            <span>Muscle</span>
            <input type="range" min="10" max="100" :value="Math.round(outerFade * 100)" @input="onOuterFade" />
          </label>
        </div>

        <div class="vw-ctrl-group">
          <button type="button" class="vw-mini-btn" :class="{ 'is-active': sceneState.dimUnselected }"
            title="Dim unselected structures" @click="sceneEngine?.setDimUnselected(!sceneState.dimUnselected)">
            Dim others
          </button>
          <button
            v-if="sceneState.isIsolated || sceneState.hiddenCount > 0 || explodePercent > 0 || sceneState.dimUnselected"
            type="button" class="vw-mini-btn is-primary"
            @click="sceneEngine?.restoreAll(); surfaceOpacity = 0.28; outerFade = 1; rowLabels = []">
            Restore all
          </button>
        </div>
      </div>

      <!-- Row Layout Sub-Controls (only displayed when Row Layout is ON) -->
      <div v-if="explodeDrawerOpen && sceneState.rowLayoutEnabled" class="vw-row-options">
        <div class="vw-ctrl-group">
          <label class="vw-ctrl-label"
            title="Hierarchy uses real manifest path[] nesting; depth-1 collections are labeled flat">
            Group by
          </label>
          <select :value="sceneState.rowGroupBy" aria-label="Row group organization"
            @change="onRowGroupBy($event.target.value)">
            <option value="system">Anatomical System</option>
            <option value="region">Body Region</option>
            <option value="category">Structure Category (path[0])</option>
            <option value="hierarchy">Hierarchy (path[])</option>
          </select>
        </div>

        <div class="vw-ctrl-group">
          <button type="button" class="vw-mini-btn" :class="{ 'is-active': sceneState.rowDirection === 'horizontal' }"
            @click="onRowDirection('horizontal')">
            <Rows3 :size="12" />
            <span>Horizontal</span>
          </button>
          <button type="button" class="vw-mini-btn" :class="{ 'is-active': sceneState.rowDirection === 'vertical' }"
            @click="onRowDirection('vertical')">
            <Columns2 :size="12" />
            <span>Vertical</span>
          </button>
        </div>

        <div class="vw-ctrl-group">
          <label class="vw-ctrl-label">
            <span>Row gap</span>
            <input type="range" min="8" max="60" step="2" :value="Math.round(sceneState.rowSpacing * 100)"
              aria-label="Row spacing" @input="onRowSpacing" />
            <output class="vw-mini-out tabular-nums">{{ Math.round(sceneState.rowSpacing * 100) }}cm</output>
          </label>
          <label class="vw-ctrl-label">
            <span>Item gap</span>
            <input type="range" min="2" max="25" step="1" :value="Math.round(sceneState.itemSpacing * 100)"
              aria-label="Structure spacing" @input="onItemSpacing" />
            <output class="vw-mini-out tabular-nums">{{ Math.round(sceneState.itemSpacing * 100) }}cm</output>
          </label>
        </div>

        <button type="button" class="vw-mini-btn" :class="{ 'is-active': sceneState.showRowLabels }"
          title="Toggle projected HTML group header labels (>= 72%)" @click="toggleRowLabels">
          <Tag :size="12" />
          <span>Labels</span>
        </button>

        <span v-if="rowStatsSummary" class="vw-row-meta tabular-nums">
          {{ rowStatsSummary }}<template v-if="rowBoundsSummary"> · {{ rowBoundsSummary }}</template>
        </span>

        <small class="vw-row-hint">
          {{ rowMetadataNote }}
        </small>
      </div>
    </div>

    <!-- Loading Progress Bar / Overlay -->
    <Transition name="ui-fade">
      <div v-if="status.state === 'loading' || status.state === 'loading-layer'" class="vw-loading-banner"
        :class="{ 'is-initial': sceneState.loadedOrgans === 0 }" role="status">
        <div class="vw-loading-card">
          <strong>{{ status.state === 'loading' ? 'Loading Anatria-3D Atlas' : 'Lazy-loading System Geometry'
            }}</strong>
          <small>{{ status.message || 'Decoding Draco-compressed GLB meshes locally…' }}</small>
          <div class="vw-loading-track"><span :style="{ width: `${status.percent || 5}%` }" /></div>
          <em class="tabular-nums">{{ status.percent || 0 }}%</em>
        </div>
      </div>
    </Transition>

    <!-- Error Overlay -->
    <div v-if="status.state === 'error'" class="vw-loading-banner is-initial" role="alert">
      <div class="vw-loading-card is-error">
        <AlertTriangle :size="22" />
        <strong>Could not load 3D anatomy assets</strong>
        <small>{{ status.message }}</small>
        <button type="button" class="vw-retry-btn" @click="retryLoad">Retry</button>
      </div>
    </div>

    <!-- WebGL Context Lost Banner -->
    <div v-if="contextLost" class="vw-loading-banner is-initial" role="alert">
      <div class="vw-loading-card is-error">
        <AlertTriangle :size="22" />
        <strong>WebGL context interrupted</strong>
        <small>GPU memory was reset by the browser. Reload or restore the tab to resume 3D rendering.</small>
      </div>
    </div>
  </div>
</template>

<style scoped>
.vw-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 440px;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--viewer-bg);
}

.vw-stage.is-fullscreen {
  border-radius: 0;
}

.vw-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.vw-canvas :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  outline: 0;
  cursor: grab;
  touch-action: none;
}

.vw-stage.is-pan .vw-canvas :deep(canvas) {
  cursor: move;
}

.vw-stage.is-dragging {
  user-select: none;
  -webkit-user-select: none;
}

.vw-stage.is-dragging .vw-canvas :deep(canvas) {
  cursor: grabbing;
}

.vw-stage.is-pan.is-dragging .vw-canvas :deep(canvas) {
  cursor: move;
}

/* Keep floating UI visible while actively dragging, but pass pointer/click events through */
.vw-stage.is-dragging .vw-top-badges,
.vw-stage.is-dragging .vw-top-badges *,
.vw-stage.is-dragging .vw-multi-chip,
.vw-stage.is-dragging .vw-multi-chip *,
.vw-stage.is-dragging .vw-camera-bar,
.vw-stage.is-dragging .vw-camera-bar *,
.vw-stage.is-dragging .vw-bottom-bar,
.vw-stage.is-dragging .vw-bottom-bar * {
  pointer-events: none !important;
  user-select: none;
  -webkit-user-select: none;
}

/* Top Badges */
.vw-top-badges {
  position: absolute;
  z-index: 5;
  top: 10px;
  left: 10px;
  right: 54px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  pointer-events: none;
}

.vw-pill-count,
.vw-pill-warn,
.vw-pill-info,
.vw-pill-action {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 600;
  backdrop-filter: blur(10px);
  pointer-events: none;
}

.vw-pill-action {
  pointer-events: auto;
}

.vw-pill-count {
  border: 1px solid var(--border-default);
  background: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  color: var(--text-primary);
}

.vw-pill-info {
  border: 1px solid var(--border-default);
  background: color-mix(in srgb, var(--bg-surface) 88%, transparent);
  color: var(--text-secondary);
}

.vw-pill-warn {
  border: 1px solid var(--status-warning-border);
  background: color-mix(in srgb, var(--status-warning-soft) 94%, transparent);
  color: var(--status-warning);
}

.vw-pill-action {
  border: 1px solid var(--brand-primary);
  background: var(--brand-primary);
  color: #fff;
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.vw-pill-action:hover {
  background: var(--brand-primary-hover);
}

/* Telemetry */
.vw-telemetry {
  position: absolute;
  z-index: 5;
  top: 46px;
  left: 10px;
  display: inline-flex;
  gap: 8px;
  padding: 4px 9px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 11px;
  pointer-events: none;
}

/* Hover Tooltip */
.vw-hover-tip {
  position: absolute;
  z-index: 8;
  max-width: 245px;
  display: grid;
  gap: 2px;
  padding: 7px 10px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--bg-surface) 96%, transparent);
  box-shadow: var(--shadow-md);
  pointer-events: none;
}

.vw-hover-tip strong {
  color: var(--text-primary);
  font-size: var(--text-xs);
}

.vw-hover-tip small {
  color: var(--text-secondary);
  font-size: 11px;
  font-style: italic;
}

.vw-hover-tip span {
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* Multi-select bar */
.vw-multi-chip {
  position: absolute;
  z-index: 6;
  top: 46px;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 11px;
  border: 1px solid var(--brand-primary-border);
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--bg-surface) 96%, transparent);
  box-shadow: var(--shadow-sm);
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--text-primary);
}

.vw-multi-chip button {
  padding: 3px 8px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 600;
}

/* Camera Bar (vertical right edge) */
.vw-camera-bar {
  position: absolute;
  z-index: 5;
  top: 10px;
  right: 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--bg-surface) 90%, transparent);
  backdrop-filter: blur(10px);
  box-shadow: var(--shadow-sm);
}

.vw-camera-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.vw-camera-sep {
  height: 1px;
  margin: 2px 4px;
  background: var(--border-subtle);
}

.vw-cam-btn {
  display: grid;
  place-items: center;
  width: 30px;
  height: 28px;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 700;
  transition: background-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
}

.vw-cam-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.vw-cam-btn.is-active {
  background: var(--brand-primary-soft);
  border-color: var(--brand-primary-border);
  color: var(--brand-primary);
}

/* Bottom Animation & Explode Toolbar */
.vw-bottom-bar {
  position: absolute;
  z-index: 5;
  right: 10px;
  bottom: 10px;
  left: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: min(38%, 220px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 7px 10px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  backdrop-filter: blur(12px);
  box-shadow: var(--shadow-sm);
}

.vw-bottom-bar.is-collapsed {
  right: auto;
  width: fit-content;
}

.vw-bottom-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  font-weight: 700;
}

.vw-bottom-toggle:hover {
  color: var(--text-primary);
}

.vw-bottom-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}

.vw-ctrl-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.vw-ctrl-group select {
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xs);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.vw-ctrl-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 600;
}

.vw-ctrl-label input[type="range"] {
  width: 68px;
  accent-color: var(--brand-primary);
}

.vw-range-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.vw-ctrl-slider input[type="range"] {
  width: 148px;
  accent-color: var(--brand-primary);
}

.vw-range-ticks {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  font-weight: 600;
  color: var(--text-dim);
  line-height: 1;
  user-select: none;
}

.vw-range-ticks .is-split {
  color: var(--brand-primary);
}

.vw-ctrl-slider output {
  min-width: 36px;
  color: var(--brand-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  text-align: right;
}

.vw-mini-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 9px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xs);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.vw-mini-btn:hover {
  border-color: var(--border-strong);
  background: var(--bg-hover);
  color: var(--text-primary);
}

.vw-mini-btn.is-active {
  background: var(--brand-primary-soft);
  border-color: var(--brand-primary-border);
  color: var(--brand-primary);
}

.vw-mini-btn.is-primary {
  background: var(--brand-primary);
  border-color: var(--brand-primary);
  color: #fff;
}

.vw-mini-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.vw-row-options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  padding-top: 6px;
  border-top: 1px solid var(--border-subtle);
}

.vw-row-options select {
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xs);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.vw-mini-out {
  min-width: 32px;
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 700;
}

.vw-row-meta {
  padding: 2px 8px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.vw-row-hint {
  margin-left: auto;
  color: var(--text-muted);
  font-size: 11px;
}

/* Projected 2D Row Group Labels */
.vw-row-labels {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
  overflow: hidden;
}

.vw-row-label {
  position: absolute;
  transform: translate(-50%, -100%);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 260px;
  padding: 3px 9px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--bg-surface) 94%, transparent);
  box-shadow: var(--shadow-xs);
  backdrop-filter: blur(6px);
  white-space: nowrap;
  pointer-events: none;
}

.vw-row-label strong {
  color: var(--text-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
}

.vw-row-label span {
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 600;
}

.vw-row-label em {
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 10px;
  font-style: normal;
  font-weight: 700;
  text-transform: uppercase;
}

.vw-row-label em.is-nested {
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.vw-row-label em.is-flat {
  background: var(--status-warning-soft);
  color: var(--status-warning);
}

/* Loading & Error States */
.vw-loading-banner {
  position: absolute;
  z-index: 10;
  right: 14px;
  bottom: 92px;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.vw-loading-banner.is-initial {
  inset: 0;
  align-items: center;
  background: color-mix(in srgb, var(--bg-elevated) 84%, transparent);
  backdrop-filter: blur(6px);
  pointer-events: auto;
}

.vw-loading-card {
  display: grid;
  gap: 6px;
  width: min(310px, 86vw);
  padding: 14px 16px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  box-shadow: var(--shadow-md);
  text-align: center;
}

.vw-loading-card strong {
  color: var(--text-primary);
  font-size: var(--text-sm);
}

.vw-loading-card small {
  color: var(--text-secondary);
  font-size: var(--text-xs);
}

.vw-loading-card em {
  color: var(--brand-primary);
  font-style: normal;
  font-size: var(--text-xs);
  font-weight: 700;
}

.vw-loading-card.is-error {
  justify-items: center;
  color: var(--status-danger);
}

.vw-loading-track {
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--bg-elevated);
  overflow: hidden;
}

.vw-loading-track span {
  display: block;
  height: 100%;
  background: var(--brand-primary);
  transition: width 160ms ease;
}

.vw-retry-btn {
  margin-top: 4px;
  padding: 6px 14px;
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--brand-primary);
  color: #fff;
  font-size: var(--text-xs);
  font-weight: 600;
}

@media (max-width: 720px) {
  .vw-bottom-bar {
    padding: 6px 8px;
  }

  .vw-ctrl-slider input[type="range"] {
    width: 82px;
  }

  .vw-pill-info {
    display: none;
  }

  .vw-camera-bar {
    top: auto;
    right: 8px;
    bottom: 54px;
    left: 8px;
    flex-direction: row;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .vw-camera-bar::-webkit-scrollbar {
    display: none;
  }

  .vw-camera-group {
    flex-direction: row;
    flex: none;
  }

  .vw-camera-sep {
    width: 1px;
    height: auto;
    margin: 4px 2px;
  }

  .vw-top-badges {
    right: 10px;
  }
}
</style>
