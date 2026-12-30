<script setup>
defineProps({
  variant: { type: String, default: 'neutral' }, // neutral | primary | success | warning | danger | info
  dot: Boolean,
  accentColor: { type: String, default: '' },
  softBg: { type: String, default: '' },
})
</script>

<template>
  <span
    class="app-badge"
    :class="`app-badge--${variant}`"
    :style="accentColor ? { color: accentColor, backgroundColor: softBg || 'var(--bg-elevated)', borderColor: 'transparent' } : undefined"
  >
    <span v-if="dot" class="app-badge__dot" :style="accentColor ? { backgroundColor: accentColor } : undefined" aria-hidden="true" />
    <slot />
  </span>
</template>

<style scoped>
.app-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding: 2px 9px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}

.app-badge__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  flex: none;
}

.app-badge--neutral {
  background: var(--bg-elevated);
  border-color: var(--border-default);
  color: var(--text-secondary);
}

.app-badge--primary,
.app-badge--info {
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.app-badge--success {
  background: var(--status-success-soft);
  color: var(--status-success);
}

.app-badge--warning {
  background: var(--status-warning-soft);
  color: var(--status-warning);
}

.app-badge--danger {
  background: var(--status-danger-soft);
  color: var(--status-danger);
}
</style>
