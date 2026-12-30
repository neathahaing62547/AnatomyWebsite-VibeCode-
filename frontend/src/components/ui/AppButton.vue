<script setup>
import { Loader2 } from 'lucide-vue-next'

defineProps({
  variant: { type: String, default: 'secondary' }, // primary | secondary | outline | ghost | danger
  size: { type: String, default: 'md' },           // sm | md | lg | icon
  type: { type: String, default: 'button' },
  loading: Boolean,
  disabled: Boolean,
  block: Boolean,
})
</script>

<template>
  <button
    :type="type"
    class="app-btn"
    :class="[`app-btn--${variant}`, `app-btn--${size}`, { 'app-btn--block': block, 'is-loading': loading }]"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <Loader2 v-if="loading" class="app-btn__spinner ui-spin" :size="size === 'sm' ? 14 : 16" :stroke-width="2" aria-hidden="true" />
    <slot name="icon-left" />
    <span v-if="$slots.default" class="app-btn__label"><slot /></span>
    <slot name="icon-right" />
  </button>
</template>

<style scoped>
.app-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard),
    color var(--duration-fast) var(--ease-standard),
    transform var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard);
}

.app-btn:active:not(:disabled) {
  transform: scale(0.98);
}

.app-btn:disabled {
  opacity: 0.56;
}

.app-btn--block {
  width: 100%;
}

/* Sizes */
.app-btn--sm {
  height: 32px;
  padding: 0 var(--space-3);
  font-size: var(--text-xs);
}

.app-btn--md {
  height: 38px;
  padding: 0 var(--space-4);
  font-size: var(--text-sm);
}

.app-btn--lg {
  height: 44px;
  padding: 0 var(--space-5);
  font-size: var(--text-base);
}

.app-btn--icon {
  width: 36px;
  height: 36px;
  padding: 0;
}

/* Variants */
.app-btn--primary {
  background: var(--brand-primary);
  border-color: var(--brand-primary);
  color: #ffffff;
  box-shadow: var(--shadow-xs);
}

.app-btn--primary:hover:not(:disabled) {
  background: var(--brand-primary-hover);
  border-color: var(--brand-primary-hover);
}

.app-btn--primary:active:not(:disabled) {
  background: var(--brand-primary-active);
}

.app-btn--secondary {
  background: var(--bg-elevated);
  border-color: var(--border-default);
  color: var(--text-primary);
}

.app-btn--secondary:hover:not(:disabled) {
  background: var(--bg-hover);
  border-color: var(--border-strong);
}

.app-btn--outline {
  background: var(--bg-surface);
  border-color: var(--border-default);
  color: var(--text-primary);
}

.app-btn--outline:hover:not(:disabled) {
  background: var(--bg-hover);
  border-color: var(--border-strong);
}

.app-btn--ghost {
  background: transparent;
  border-color: transparent;
  color: var(--text-secondary);
}

.app-btn--ghost:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.app-btn--danger {
  background: var(--status-danger-soft);
  border-color: transparent;
  color: var(--status-danger);
}

.app-btn--danger:hover:not(:disabled) {
  background: var(--status-danger);
  color: #ffffff;
}

.app-btn__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

@media (prefers-reduced-motion: reduce) {
  .app-btn { transition: none; }
  .app-btn:active:not(:disabled) { transform: none; }
}
</style>
