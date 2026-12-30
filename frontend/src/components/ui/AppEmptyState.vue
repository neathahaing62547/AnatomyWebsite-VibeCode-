<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  icon: { type: [Object, Function], default: null },
})
</script>

<template>
  <div class="app-empty">
    <div v-if="icon || $slots.icon" class="app-empty__icon" aria-hidden="true">
      <slot name="icon">
        <component :is="icon" :size="22" :stroke-width="1.7" />
      </slot>
    </div>
    <h3 class="app-empty__title">{{ title }}</h3>
    <p v-if="description" class="app-empty__description">{{ description }}</p>
    <div v-if="$slots.action" class="app-empty__action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped>
.app-empty {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-5);
  text-align: center;
}

.app-empty__icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  margin-bottom: var(--space-1);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.app-empty__title {
  margin: 0;
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: var(--text-md);
  font-weight: 700;
}

.app-empty__description {
  max-width: 360px;
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.app-empty__action {
  margin-top: var(--space-3);
}
</style>
