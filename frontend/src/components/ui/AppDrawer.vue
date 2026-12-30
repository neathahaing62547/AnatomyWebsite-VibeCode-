<script setup>
import { onBeforeUnmount, watch } from 'vue'
import { X } from 'lucide-vue-next'

const props = defineProps({
  open: Boolean,
  side: { type: String, default: 'right' }, // left | right | bottom
  title: { type: String, default: '' },
})
const emit = defineEmits(['close'])

function onKeydown(event) {
  if (event.key === 'Escape') emit('close')
}

watch(() => props.open, (isOpen) => {
  if (typeof window === 'undefined') return
  if (isOpen) window.addEventListener('keydown', onKeydown)
  else window.removeEventListener('keydown', onKeydown)
}, { immediate: true })

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="ui-fade">
      <div v-if="open" class="app-drawer-backdrop" @click.self="emit('close')">
        <Transition :name="`ui-drawer-${side}`" appear>
          <aside class="app-drawer" :class="`app-drawer--${side}`" role="dialog" aria-modal="true" :aria-label="title || undefined">
            <header class="app-drawer__header">
              <slot name="header">
                <h2 class="app-drawer__title">{{ title }}</h2>
              </slot>
              <button class="app-drawer__close" type="button" aria-label="Close panel" @click="emit('close')">
                <X :size="18" :stroke-width="1.8" aria-hidden="true" />
              </button>
            </header>
            <div class="app-drawer__body">
              <slot />
            </div>
          </aside>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.app-drawer-backdrop {
  position: fixed;
  z-index: var(--z-drawer);
  inset: 0;
  background: var(--bg-overlay);
  backdrop-filter: blur(2px);
}

.app-drawer {
  position: fixed;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-default);
  background: var(--bg-surface);
  color: var(--text-primary);
  box-shadow: var(--shadow-lg);
}

.app-drawer--right {
  top: 0;
  right: 0;
  bottom: 0;
  width: min(92vw, 380px);
  border-width: 0 0 0 1px;
}

.app-drawer--left {
  top: 0;
  bottom: 0;
  left: 0;
  width: min(92vw, 340px);
  border-width: 0 1px 0 0;
}

.app-drawer--bottom {
  right: 0;
  bottom: 0;
  left: 0;
  max-height: 82dvh;
  border-width: 1px 0 0;
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
}

.app-drawer__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4);
  border-bottom: 1px solid var(--border-subtle);
}

.app-drawer__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-md);
  font-weight: 700;
}

.app-drawer__close {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
}

.app-drawer__close:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.app-drawer__body {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-4);
}
</style>
