<script setup>
import { computed, ref, watch } from 'vue'
import { ChevronDown, ChevronRight, Eye, EyeOff, Search } from 'lucide-vue-next'
import { createAnatomySearchIndex } from '../../anatomy/anatomySearchIndex.js'
import { LAYER_DEFINITIONS } from '../../anatomy/anatomyManifest.js'
import { ANATOMY_REGION_DEFS, classifyOrganRegion } from '../../anatomy/anatomyRegions.js'

const props = defineProps({
  manifest: { type: Object, default: null },
  selectedIds: { type: Array, default: () => [] },
  initialLayer: { type: String, default: '' },
})

const emit = defineEmits(['select-organ', 'toggle-hide'])

const query = ref('')
const layerFilter = ref(props.initialLayer || '')
const regionFilter = ref('')
const expandedGroups = ref(new Set())
const visibleLimitByGroup = ref({})
const hiddenMap = ref({})
const PAGE_STEP = 80
const AUTO_EXPAND_LIMIT = 40

const searchIndex = computed(() => (props.manifest ? createAnatomySearchIndex(props.manifest) : null))
const selectedSet = computed(() => new Set(props.selectedIds))

const availableLayers = computed(() => {
  if (!props.manifest) return []
  return LAYER_DEFINITIONS.filter((def) => (props.manifest.layerCounts[def.key] || 0) > 0)
})

const filteredOrgans = computed(() => {
  if (!props.manifest) return []
  const term = query.value.trim()
  let list = term.length >= 2 && searchIndex.value
    ? searchIndex.value.search(term, { limit: 250, layerKey: layerFilter.value })
    : (layerFilter.value ? (props.manifest.byLayer.get(layerFilter.value) || []) : props.manifest.organs)

  if (regionFilter.value) {
    list = list.filter((o) => classifyOrganRegion(o) === regionFilter.value)
  }
  return list
})

const grouped = computed(() => {
  const groups = new Map()
  for (const organ of filteredOrgans.value) {
    const groupKey = `${organ.layerKey} · ${organ.path?.[0] || 'General'}`
    if (!groups.has(groupKey)) groups.set(groupKey, [])
    groups.get(groupKey).push(organ)
  }
  return [...groups.entries()]
    .map(([name, items]) => ({ name, items }))
    .sort((a, b) => a.name.localeCompare(b.name))
})

function isExpanded(group) {
  if (query.value.trim().length >= 2 || grouped.value.length <= 2) return true
  return expandedGroups.value.has(group.name)
}

function groupLimit(groupName) {
  return visibleLimitByGroup.value[groupName] || PAGE_STEP
}

function showMoreInGroup(groupName, total) {
  const next = Math.min(total, groupLimit(groupName) + PAGE_STEP)
  visibleLimitByGroup.value = { ...visibleLimitByGroup.value, [groupName]: next }
}

function showAllInGroup(groupName, total) {
  visibleLimitByGroup.value = { ...visibleLimitByGroup.value, [groupName]: total }
}

function expandAllGroups() {
  expandedGroups.value = new Set(grouped.value.slice(0, AUTO_EXPAND_LIMIT).map((g) => g.name))
}

function collapseAllGroups() {
  expandedGroups.value = new Set()
}

function subPathText(organ) {
  if (!Array.isArray(organ?.path) || organ.path.length <= 1) return ''
  return organ.path.slice(1).join(' › ')
}

function toggleGroup(name) {
  const next = new Set(expandedGroups.value)
  if (next.has(name)) next.delete(name)
  else next.add(name)
  expandedGroups.value = next
}

function onSelect(organ, event) {
  emit('select-organ', organ, { additive: Boolean(event.ctrlKey || event.metaKey || event.shiftKey) })
}

function onToggleEye(organ) {
  hiddenMap.value = { ...hiddenMap.value, [organ.organ_id]: !hiddenMap.value[organ.organ_id] }
  emit('toggle-hide', organ.organ_id)
}

watch(() => props.initialLayer, (val) => {
  layerFilter.value = val || ''
})

watch(() => props.manifest?.sex, () => {
  expandedGroups.value = new Set()
  visibleLimitByGroup.value = {}
  layerFilter.value = ''
  regionFilter.value = ''
  hiddenMap.value = {}
})
</script>

<template>
  <section class="exp-tree" aria-label="Anatomy hierarchy explorer">
    <header class="exp-tree__head">
      <p class="exp-eyebrow">HIERARCHY EXPLORER</p>
      <small class="tabular-nums">{{ filteredOrgans.length.toLocaleString() }} verified structures</small>
    </header>

    <div class="exp-search">
      <Search :size="14" aria-hidden="true" />
      <input v-model="query" type="search" placeholder="Search English, Latin, or ID…" />
    </div>

    <div class="exp-filters">
      <select v-model="layerFilter" aria-label="Filter by system">
        <option value="">All systems</option>
        <option v-for="l in availableLayers" :key="l.key" :value="l.key">
          {{ l.label }} ({{ manifest?.layerCounts[l.key] }})
        </option>
      </select>
      <select v-model="regionFilter" aria-label="Filter by body region">
        <option value="">All regions</option>
        <option v-for="r in ANATOMY_REGION_DEFS" :key="r.key" :value="r.key">{{ r.label }}</option>
      </select>
    </div>

    <div class="exp-toolbar">
      <small class="tabular-nums">{{ grouped.length }} {{ grouped.length === 1 ? 'path group' : 'path groups' }}</small>
      <div class="exp-toolbar__actions">
        <button type="button" :disabled="!grouped.length" @click="expandAllGroups">
          Expand {{ grouped.length > AUTO_EXPAND_LIMIT ? `first ${AUTO_EXPAND_LIMIT}` : 'all' }}
        </button>
        <button type="button" :disabled="expandedGroups.size === 0" @click="collapseAllGroups">Collapse</button>
      </div>
    </div>

    <div class="exp-groups">
      <div v-for="group in grouped" :key="group.name" class="exp-group">
        <button type="button" class="exp-group__head" :title="group.name" @click="toggleGroup(group.name)">
          <ChevronDown v-if="isExpanded(group)" :size="14" />
          <ChevronRight v-else :size="14" />
          <span class="exp-group__title">{{ group.name }}</span>
          <b class="tabular-nums">{{ group.items.length }}</b>
        </button>

        <div v-if="isExpanded(group)" class="exp-group__items">
          <div v-for="organ in group.items.slice(0, groupLimit(group.name))" :key="organ.organ_id" class="exp-item">
            <button
              type="button"
              class="exp-item__btn"
              :class="{ 'is-selected': selectedSet.has(organ.organ_id) }"
              :title="[organ.name_en, organ.ta2_latin, organ.path?.join(' › ')].filter(Boolean).join(' — ')"
              @click="onSelect(organ, $event)"
            >
              <strong>{{ organ.name_en }}</strong>
              <small v-if="organ.ta2_latin">{{ organ.ta2_latin }}</small>
              <span v-if="subPathText(organ)" class="exp-item__path">{{ subPathText(organ) }}</span>
            </button>
            <button
              type="button"
              class="exp-item__eye"
              :aria-label="hiddenMap[organ.organ_id] ? 'Show structure' : 'Hide structure'"
              @click="onToggleEye(organ)"
            >
              <EyeOff v-if="hiddenMap[organ.organ_id]" :size="13" />
              <Eye v-else :size="13" />
            </button>
          </div>
          <div v-if="group.items.length > groupLimit(group.name)" class="exp-more-bar">
            <small class="tabular-nums">Showing {{ groupLimit(group.name) }} of {{ group.items.length }}</small>
            <div>
              <button type="button" @click="showMoreInGroup(group.name, group.items.length)">
                +{{ Math.min(PAGE_STEP, group.items.length - groupLimit(group.name)) }} more
              </button>
              <button type="button" @click="showAllInGroup(group.name, group.items.length)">
                Show all
              </button>
            </div>
          </div>
        </div>
      </div>

      <p v-if="!grouped.length" class="exp-empty">No matching structures in this atlas.</p>
    </div>
  </section>
</template>

<style scoped>
.exp-tree {
  display: flex;
  flex-direction: column;
  gap: 10px;
  height: 100%;
  min-height: 0;
  padding: 14px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  box-shadow: var(--shadow-xs);
}

.exp-tree__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}

.exp-eyebrow {
  margin: 0;
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.exp-tree__head small {
  color: var(--text-muted);
  font-size: var(--text-xs);
}

.exp-search {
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

.exp-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text-primary);
  font-size: var(--text-sm);
}

.exp-filters {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.exp-filters select {
  height: 32px;
  min-width: 0;
  padding: 0 7px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xs);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: var(--text-xs);
}

.exp-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 600;
}

.exp-toolbar__actions {
  display: inline-flex;
  gap: 4px;
}

.exp-toolbar__actions button,
.exp-more-bar button {
  padding: 3px 8px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xs);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.exp-toolbar__actions button:hover:not(:disabled),
.exp-more-bar button:hover {
  border-color: var(--border-strong);
  background: var(--bg-hover);
  color: var(--text-primary);
}

.exp-toolbar__actions button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.exp-groups {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  padding-right: 2px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.exp-group {
  flex-shrink: 0;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
}

.exp-group__head {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 7px 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  text-align: left;
  cursor: pointer;
}

.exp-group__head:hover {
  background: var(--bg-hover);
}

.exp-group__title {
  flex: 1;
  min-width: 0;
  line-height: 1.3;
  word-break: break-word;
}

.exp-group__head b {
  flex: none;
  padding: 1px 6px;
  border-radius: var(--radius-pill);
  background: var(--bg-surface);
  color: var(--text-muted);
  font-size: 11px;
}

.exp-group__items {
  display: flex;
  flex-direction: column;
  padding: 3px;
  gap: 2px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-surface);
}

.exp-item {
  display: flex;
  align-items: center;
  gap: 2px;
}

.exp-item__btn {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 7px;
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.exp-item__btn:hover {
  background: var(--bg-hover);
}

.exp-item__btn.is-selected {
  background: var(--brand-primary-soft);
}

.exp-item__btn strong {
  color: var(--text-primary);
  font-size: var(--text-xs);
  line-height: 1.35;
  word-break: break-word;
}

.exp-item__btn small {
  color: var(--text-muted);
  font-size: 11px;
  font-style: italic;
  line-height: 1.3;
  word-break: break-word;
}

.exp-item__path {
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.25;
  opacity: 0.9;
  word-break: break-word;
}

.exp-more-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 7px;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-muted);
  font-size: 11px;
}

.exp-more-bar > div {
  display: inline-flex;
  gap: 4px;
}

.exp-item__eye {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-muted);
}

.exp-item__eye:hover {
  color: var(--brand-primary);
}

.exp-cap,
.exp-empty {
  margin: 0;
  padding: 10px;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  text-align: center;
}
</style>
