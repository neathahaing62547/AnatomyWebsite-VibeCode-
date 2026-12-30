<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Search, X } from 'lucide-vue-next'
import { createAnatomySearchIndex } from '../../anatomy/anatomySearchIndex.js'

const props = defineProps({
  manifest: { type: Object, default: null },
  placeholder: { type: String, default: 'Search structures, Latin terms, or IDs…' },
})
const emit = defineEmits(['select'])

const inputRef = ref(null)
const wrapperRef = ref(null)
const query = ref('')
const open = ref(false)
const activeIndex = ref(0)

const searchIndex = computed(() => (props.manifest ? createAnatomySearchIndex(props.manifest) : null))

const results = computed(() => {
  const term = query.value.trim()
  if (term.length < 2 || !searchIndex.value) return []
  return searchIndex.value.search(term, { limit: 18 })
})

function pick(organ) {
  if (!organ) return
  open.value = false
  query.value = ''
  activeIndex.value = 0
  emit('select', organ)
}

function onKeydown(event) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (results.value.length) activeIndex.value = (activeIndex.value + 1) % results.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (results.value.length) activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length
  } else if (event.key === 'Enter' && results.value[activeIndex.value]) {
    event.preventDefault()
    pick(results.value[activeIndex.value])
  } else if (event.key === 'Escape') {
    open.value = false
  }
}

function onGlobalKeydown(event) {
  const tag = document.activeElement?.tagName
  const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    inputRef.value?.focus()
    open.value = query.value.trim().length >= 2
  } else if (event.key === '/' && !isTyping) {
    event.preventDefault()
    inputRef.value?.focus()
    open.value = query.value.trim().length >= 2
  }
}

function onClickOutside(event) {
  if (wrapperRef.value && !wrapperRef.value.contains(event.target)) {
    open.value = false
  }
}

watch(query, (val) => {
  activeIndex.value = 0
  open.value = val.trim().length >= 2
})

watch(() => props.manifest?.sex, () => {
  activeIndex.value = 0
})

onMounted(() => {
  window.addEventListener('click', onClickOutside)
  window.addEventListener('keydown', onGlobalKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('click', onClickOutside)
  window.removeEventListener('keydown', onGlobalKeydown)
})
</script>

<template>
  <div ref="wrapperRef" class="anat-search">
    <Search :size="15" :stroke-width="1.9" class="anat-search__icon" aria-hidden="true" />
    <input
      ref="inputRef"
      v-model="query"
      type="search"
      :placeholder="placeholder"
      aria-label="Search anatomy structures"
      aria-autocomplete="list"
      :aria-expanded="open"
      @focus="open = query.trim().length >= 2"
      @keydown="onKeydown"
    />
    <button
      v-if="query"
      type="button"
      class="anat-search__clear"
      aria-label="Clear search"
      @click="query = ''; open = false"
    >
      <X :size="14" />
    </button>
    <kbd v-else class="anat-search__kbd">Ctrl K</kbd>

    <Transition name="ui-modal">
      <div v-if="open" class="anat-search__dropdown" role="listbox" aria-label="Structure search results">
        <p class="anat-search__heading">
          {{ manifest?.sex === 'female' ? 'Female Trunk Atlas (264)' : 'Male Atlas (3,478)' }}
          <span v-if="results.length">· {{ results.length }} shown</span>
        </p>

        <button
          v-for="(organ, idx) in results"
          :key="organ.organ_id"
          type="button"
          role="option"
          :aria-selected="idx === activeIndex"
          class="anat-search__item"
          :class="{ 'is-active': idx === activeIndex }"
          @mouseenter="activeIndex = idx"
          @click="pick(organ)"
        >
          <span class="anat-search__text">
            <strong>{{ organ.name_en }}</strong>
            <small>
              <em v-if="organ.ta2_latin">{{ organ.ta2_latin }}</em>
              <span v-if="organ.path?.length"> · {{ organ.path[organ.path.length - 1] }}</span>
            </small>
          </span>
          <b class="anat-search__tag">{{ organ.layerKey }}</b>
        </button>

        <p v-if="!results.length" class="anat-search__empty">
          No verified structures match “{{ query.trim() }}” in the active {{ manifest?.sex || 'male' }} atlas.
        </p>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.anat-search {
  position: relative;
  display: flex;
  flex: 1;
  max-width: 410px;
  min-width: 170px;
  height: 38px;
  align-items: center;
  gap: 8px;
  padding: 0 10px 0 12px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
  transition: border-color var(--duration-fast) var(--ease-standard), box-shadow var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) var(--ease-standard);
}

.anat-search:focus-within {
  border-color: var(--border-focus);
  background: var(--bg-surface);
  box-shadow: var(--shadow-focus);
}

.anat-search__icon {
  color: var(--text-muted);
  flex: none;
}

.anat-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text-primary);
  font-size: var(--text-sm);
}

.anat-search input::placeholder {
  color: var(--text-dim);
}

.anat-search__clear {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-muted);
}

.anat-search__clear:hover {
  color: var(--text-primary);
}

.anat-search__kbd {
  flex: none;
  padding: 2px 6px;
  border: 1px solid var(--border-default);
  border-radius: 5px;
  background: var(--bg-surface);
  color: var(--text-dim);
  font-family: var(--font-mono);
  font-size: 11px;
}

.anat-search__dropdown {
  position: absolute;
  z-index: var(--z-dropdown);
  top: calc(100% + 6px);
  right: 0;
  left: 0;
  max-height: 410px;
  overflow-y: auto;
  padding: var(--space-2);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  box-shadow: var(--shadow-lg);
}

.anat-search__heading {
  margin: 0 0 4px;
  padding: 2px 8px 6px;
  border-bottom: 1px solid var(--border-subtle);
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.anat-search__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.anat-search__item:hover,
.anat-search__item.is-active {
  background: var(--brand-primary-soft);
}

.anat-search__text {
  display: grid;
  min-width: 0;
}

.anat-search__text strong {
  color: var(--text-primary);
  font-size: var(--text-sm);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.anat-search__text small {
  color: var(--text-muted);
  font-size: var(--text-xs);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.anat-search__text em {
  font-style: italic;
}

.anat-search__tag {
  flex: none;
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  background: var(--bg-elevated);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 600;
  text-transform: capitalize;
}

.anat-search__empty {
  margin: 0;
  padding: var(--space-4);
  color: var(--text-secondary);
  font-size: var(--text-sm);
  text-align: center;
}

@media (max-width: 960px) {
  .anat-search__kbd {
    display: none;
  }
}

@media (max-width: 640px) {
  .anat-search {
    min-width: 0;
    padding: 0 8px;
  }
}
</style>
