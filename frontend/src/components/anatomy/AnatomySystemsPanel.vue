<script setup>
import { computed, ref } from 'vue'
import {
  AlertTriangle,
  Crosshair,
  Download,
  Expand,
  Eye,
  EyeOff,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-vue-next'
import { ANATOMY_SYSTEMS } from '../../constants/anatomySystems.js'
import { AppBadge, AppButton } from '../ui/index.js'

const props = defineProps({
  layers: { type: Array, default: () => [] },
  manifest: { type: Object, default: null },
  highlightedLayer: { type: String, default: '' },
})

const emit = defineEmits([
  'toggle-layer',
  'set-opacity',
  'highlight-layer',
  'isolate-layer',
  'explode-layer',
  'search-layer',
  'load-all',
  'restore-all',
])

const filter = ref('')

const systemMap = computed(() => Object.fromEntries(props.layers.map((l) => [l.key, l])))

const rows = computed(() => {
  const term = filter.value.trim().toLowerCase()
  const base = ANATOMY_SYSTEMS.map((sys) => {
    const layer = systemMap.value[sys.key] || { key: sys.key, count: 0, available: false, loaded: false, visible: false, opacity: 1, bytes: 0 }
    const subLayers = []
    if (sys.key === 'skeletal' && systemMap.value.articular) {
      subLayers.push(systemMap.value.articular)
    }
    if (sys.key === 'integumentary' && systemMap.value.regional) {
      subLayers.push(systemMap.value.regional)
    }
    return { sys, layer, subLayers }
  })

  if (!term) return base
  return base.filter((row) =>
    row.sys.names.en.toLowerCase().includes(term) ||
    row.subLayers.some((s) => s.label.toLowerCase().includes(term)),
  )
})

const totalBytesMb = computed(() => {
  const bytes = props.manifest?.meta?.totalBytesApprox || 0
  return (bytes / 1048576).toFixed(1)
})

function fmtMb(bytes) {
  if (!bytes) return '0 MB'
  return `${(bytes / 1048576).toFixed(bytes < 1048576 ? 2 : 1)} MB`
}
</script>

<template>
  <section class="sys-panel" aria-label="Anatomy systems">
    <header class="sys-panel__head">
      <div>
        <p class="sys-eyebrow">ANATOMICAL SYSTEMS</p>
        <h2>11 Canonical Systems</h2>
        <p class="sys-sub">
          Verified counts from <strong>{{ manifest?.meta?.label || 'Active Atlas' }}</strong> ({{ manifest?.rawLicense }}). Unavailable systems stay disabled rather than simulated.
        </p>
      </div>
      <div class="sys-head-actions">
        <AppButton size="sm" variant="primary" @click="emit('load-all')">
          <template #icon-left><Download :size="13" /></template>
          Load all ({{ totalBytesMb }} MB)
        </AppButton>
        <AppButton size="sm" variant="outline" @click="emit('restore-all')">
          <template #icon-left><RotateCcw :size="13" /></template>
          Restore
        </AppButton>
      </div>
    </header>

    <div v-if="manifest?.meta?.isTrunkOnly" class="sys-notice">
      <AlertTriangle :size="15" />
      <span>
        <strong>Female trunk atlas only:</strong> skull, ribcage, limbs, muscular, nervous, respiratory, and endocrine geometry do not exist in the CC BY 4.0 NIH HRA source.
      </span>
    </div>

    <div class="sys-search">
      <Search :size="14" aria-hidden="true" />
      <input v-model="filter" type="search" placeholder="Filter systems or sub-layers…" />
    </div>

    <div class="sys-list">
      <article
        v-for="row in rows"
        :key="row.sys.key"
        class="sys-card"
        :class="{
          'is-unavailable': !row.layer.available && !row.subLayers.some((s) => s.available),
          'is-active': row.layer.visible,
        }"
        :style="{ '--sys-color': row.sys.color, '--sys-soft': row.sys.softColor }"
      >
        <div class="sys-card__top">
          <div class="sys-card__title">
            <span class="sys-icon" aria-hidden="true">
              <component :is="row.sys.icon" :size="17" :stroke-width="1.9" />
            </span>
            <div>
              <strong>{{ row.sys.names.en }}</strong>
              <small class="tabular-nums">
                <template v-if="row.layer.available">
                  {{ row.layer.count.toLocaleString() }} structures · {{ fmtMb(row.layer.bytes) }}
                  <span v-if="row.layer.loading"> · loading…</span>
                  <span v-else-if="!row.layer.loaded"> · lazy</span>
                </template>
                <template v-else-if="row.sys.key === 'integumentary' && manifest?.sex === 'male'">
                  0 true skin meshes (Cutis absent)
                </template>
                <template v-else>
                  Unavailable in {{ manifest?.sex || 'active' }} source
                </template>
              </small>
            </div>
          </div>

          <div class="sys-card__badges">
            <AppBadge v-if="!row.layer.available" variant="neutral">Missing</AppBadge>
            <AppBadge v-else-if="row.layer.loaded && row.layer.visible" variant="success">Shown</AppBadge>
            <AppBadge v-else-if="row.layer.loaded" variant="info">Loaded</AppBadge>
            <AppBadge v-else variant="neutral">On demand</AppBadge>
          </div>
        </div>

        <div v-if="row.layer.available" class="sys-card__controls">
          <button
            type="button"
            class="sys-btn"
            :class="{ 'is-on': row.layer.visible }"
            @click="emit('toggle-layer', row.layer.key, !row.layer.visible)"
          >
            <Eye v-if="row.layer.visible" :size="13" />
            <EyeOff v-else :size="13" />
            <span>{{ row.layer.visible ? 'Hide' : row.layer.loaded ? 'Show' : 'Load' }}</span>
          </button>

          <button
            type="button"
            class="sys-btn"
            :class="{ 'is-on': highlightedLayer === row.layer.key }"
            :disabled="!row.layer.visible"
            @click="emit('highlight-layer', highlightedLayer === row.layer.key ? '' : row.layer.key)"
          >
            <Sparkles :size="13" />
            <span>Highlight</span>
          </button>

          <button type="button" class="sys-btn" @click="emit('isolate-layer', row.layer.key)">
            <Crosshair :size="13" />
            <span>Isolate</span>
          </button>

          <button type="button" class="sys-btn" :disabled="!row.layer.visible" @click="emit('explode-layer', row.layer.key)">
            <Expand :size="13" />
            <span>Explode</span>
          </button>

          <button type="button" class="sys-btn" @click="emit('search-layer', row.layer.key)">
            <Search :size="13" />
            <span>Browse</span>
          </button>

          <label class="sys-opacity">
            <span>Opacity</span>
            <input
              type="range"
              min="10"
              max="100"
              :value="Math.round((row.layer.opacity ?? 1) * 100)"
              :disabled="!row.layer.visible"
              @input="emit('set-opacity', row.layer.key, Number($event.target.value) / 100)"
            />
          </label>
        </div>

        <!-- Separate verified sub-layers: Articular (under Skeletal) & Regional Surface Territories (under Integumentary) -->
        <div v-for="sub in row.subLayers.filter((s) => s.available)" :key="sub.key" class="sys-sublayer">
          <div class="sys-sublayer__head">
            <div>
              <strong>{{ sub.label }}</strong>
              <small class="tabular-nums">
                {{ sub.count.toLocaleString() }} meshes · {{ fmtMb(sub.bytes) }}
                <template v-if="sub.key === 'regional'"> · Territory overlay, NOT anatomical skin</template>
              </small>
            </div>
            <button
              type="button"
              class="sys-btn"
              :class="{ 'is-on': sub.visible }"
              @click="emit('toggle-layer', sub.key, !sub.visible)"
            >
              <Eye v-if="sub.visible" :size="12" />
              <EyeOff v-else :size="12" />
              <span>{{ sub.visible ? 'Hide' : sub.loaded ? 'Show' : 'Load' }}</span>
            </button>
          </div>
          <div class="sys-sublayer__actions">
            <button type="button" class="sys-btn" :disabled="!sub.visible" @click="emit('isolate-layer', sub.key)">Isolate</button>
            <button type="button" class="sys-btn" :disabled="!sub.visible" @click="emit('explode-layer', sub.key)">Explode</button>
            <button type="button" class="sys-btn" @click="emit('search-layer', sub.key)">Browse</button>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.sys-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  padding: 14px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  box-shadow: var(--shadow-xs);
}

.sys-panel__head {
  display: grid;
  gap: 10px;
}

.sys-eyebrow {
  margin: 0;
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.sys-panel__head h2 {
  margin: 2px 0 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 700;
}

.sys-sub {
  margin: 4px 0 0;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  line-height: 1.5;
}

.sys-head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.sys-notice {
  display: flex;
  gap: 8px;
  padding: 9px 10px;
  border: 1px solid var(--status-warning-border);
  border-radius: var(--radius-sm);
  background: var(--status-warning-soft);
  color: var(--status-warning);
  font-size: var(--text-xs);
  line-height: 1.45;
}

.sys-search {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-muted);
}

.sys-search input {
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text-primary);
  font-size: var(--text-sm);
}

.sys-list {
  display: grid;
  gap: 8px;
}

.sys-card {
  display: grid;
  gap: 8px;
  padding: 10px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
  transition: border-color var(--duration-fast) var(--ease-standard);
}

.sys-card.is-active {
  border-color: var(--brand-primary-border);
  background: var(--bg-surface);
}

.sys-card.is-unavailable {
  opacity: 0.72;
}

.sys-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.sys-card__title {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.sys-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: var(--radius-sm);
  background: var(--sys-soft);
  color: var(--sys-color);
}

.sys-card__title strong {
  display: block;
  color: var(--text-primary);
  font-size: var(--text-sm);
}

.sys-card__title small {
  display: block;
  color: var(--text-muted);
  font-size: 11px;
}

.sys-card__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.sys-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xs);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 600;
}

.sys-btn:hover:not(:disabled) {
  border-color: var(--border-strong);
  background: var(--bg-hover);
  color: var(--text-primary);
}

.sys-btn.is-on {
  border-color: var(--brand-primary);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.sys-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.sys-opacity {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 600;
}

.sys-opacity input {
  width: 64px;
  accent-color: var(--brand-primary);
}

.sys-sublayer {
  display: grid;
  gap: 6px;
  padding: 8px;
  border-left: 3px solid var(--brand-primary-border);
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
  background: var(--bg-surface);
}

.sys-sublayer__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sys-sublayer__head strong {
  display: block;
  font-size: var(--text-xs);
  color: var(--text-primary);
}

.sys-sublayer__head small {
  display: block;
  font-size: 11px;
  color: var(--text-muted);
}

.sys-sublayer__actions {
  display: flex;
  gap: 4px;
}
</style>
