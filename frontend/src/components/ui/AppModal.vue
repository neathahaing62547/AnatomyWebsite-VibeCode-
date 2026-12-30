<script setup>
import { onBeforeUnmount, watch } from 'vue'
import { X } from 'lucide-vue-next'

const props = defineProps({
  open: Boolean,
  title: { type: String, default: '' },
  size: { type: String, default: 'md' }, // sm | md | lg
  closeOnBackdrop: { type: Boolean, default: true },
})
const emit = defineEmits(['close'])

function onKeydown(event) {
  if (event.key === 'Escape') emit('close')
}

watch(() => props.open, (isOpen) => {
  if (typeof window === 'undefined') return
  if (isOpen) {
    window.addEventListener('keydown', onKeydown)
    document.body.style.overflow = 'hidden'
  } else {
    window.removeEventListener('keydown', onKeydown)
    document.body.style.overflow = ''
  }
}, { immediate: true })

onBeforeUnmount(() => {
  if (typeof window === 'undefined') return
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="ui-fade">
      <div
        v-if="open"
        class="app-modal-backdrop"
        @click.self="closeOnBackdrop && emit('close')"
      >
        <Transition name="ui-modal" appear>
          <div
            class="app-modal"
            :class="`app-modal--${size}`"
            role="dialog"
            aria-modal="true"
            :aria-label="title || undefined"
          >
            <header v-if="title || $slots.header" class="app-modal__header">
              <slot name="header">
                <h2 class="app-modal__title">{{ title }}</h2>
              </slot>
              <button class="app-modal__close" type="button" aria-label="Close dialog" @click="emit('close')">
                <X :size="18" :stroke-width="1.8" aria-hidden="true" />
              </button>
            </header>
            <div class="app-modal__body">
              <slot />
            </div>
            <footer v-if="$slots.footer" class="app-modal__footer">
              <slot name="footer" />
            </footer>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.app-modal-backdrop {
  position: fixed;
  z-index: var(--z-modal);
  inset: 0;
  display: grid;
  place-items: center;
  padding: var(--space-4);
  background: var(--bg-overlay);
  backdrop-filter: blur(4px);
}

.app-modal {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: min(90dvh, 840px);
  overflow: hidden;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  color: var(--text-primary);
  box-shadow: var(--shadow-lg);
}

.app-modal--sm { max-width: 420px; }
.app-modal--md { max-width: 560px; }
.app-modal--lg { max-width: 780px; }

.app-modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--border-subtle);
}

.app-modal__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.app-modal__close {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  transition: background-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
}

.app-modal__close:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.app-modal__body {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-5);
}

.app-modal__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-5);
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
}
</style>
