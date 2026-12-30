<script setup>
defineProps({
  modelValue: { type: String, required: true },
  items: { type: Array, default: () => [] }, // [{ id, label, count?, icon? }]
  label: { type: String, default: 'Tabs' },
  variant: { type: String, default: 'underline' }, // underline | pill
})
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <div class="app-tabs" :class="`app-tabs--${variant}`" role="tablist" :aria-label="label">
    <button
      v-for="item in items"
      :key="item.id"
      type="button"
      role="tab"
      class="app-tab"
      :class="{ 'is-active': modelValue === item.id }"
      :aria-selected="modelValue === item.id"
      @click="emit('update:modelValue', item.id)"
    >
      <component :is="item.icon" v-if="item.icon" :size="15" :stroke-width="1.8" aria-hidden="true" />
      <span>{{ item.label }}</span>
      <span v-if="item.count !== undefined" class="app-tab__count tabular-nums">{{ item.count }}</span>
    </button>
  </div>
</template>

<style scoped>
.app-tabs {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  overflow-x: auto;
  scrollbar-width: none;
}

.app-tabs::-webkit-scrollbar {
  display: none;
}

.app-tabs--underline {
  gap: var(--space-5);
  border-bottom: 1px solid var(--border-subtle);
}

.app-tab {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 7px;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  font-size: var(--text-sm);
  font-weight: 600;
  white-space: nowrap;
  transition: color var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) var(--ease-standard);
}

.app-tabs--underline .app-tab {
  padding: 10px 0 12px;
}

.app-tabs--underline .app-tab::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--brand-primary);
  content: '';
  opacity: 0;
  transform: scaleX(0.6);
  transition: opacity var(--duration-base) var(--ease-standard), transform var(--duration-base) var(--ease-standard);
}

.app-tabs--underline .app-tab:hover {
  color: var(--text-primary);
}

.app-tabs--underline .app-tab.is-active {
  color: var(--brand-primary);
}

.app-tabs--underline .app-tab.is-active::after {
  opacity: 1;
  transform: scaleX(1);
}

.app-tabs--pill {
  padding: 3px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
}

.app-tabs--pill .app-tab {
  padding: 6px 12px;
  border-radius: calc(var(--radius-md) - 3px);
  font-size: var(--text-xs);
}

.app-tabs--pill .app-tab:hover {
  color: var(--text-primary);
}

.app-tabs--pill .app-tab.is-active {
  background: var(--bg-surface);
  color: var(--text-primary);
  box-shadow: var(--shadow-xs);
}

:global(html[data-theme="dark"]) .app-tabs--pill .app-tab.is-active {
  background: var(--bg-hover);
}

.app-tab__count {
  padding: 1px 6px;
  border-radius: var(--radius-pill);
  background: var(--bg-elevated);
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 600;
}

.app-tab.is-active .app-tab__count {
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

@media (prefers-reduced-motion: reduce) {
  .app-tab,
  .app-tabs--underline .app-tab::after { transition: none; }
}
</style>
