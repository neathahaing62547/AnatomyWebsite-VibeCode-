<script setup>
import { onBeforeUnmount, watch } from 'vue'
import AuthExperience from './AuthExperience.vue'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()
let previousOverflow = ''
function onKeydown(event) {
  if (event.key === 'Escape' && auth.modalOpen) auth.cancelPendingAction()
}
watch(() => auth.modalOpen, (open) => {
  if (open) {
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeydown)
  } else {
    document.body.style.overflow = previousOverflow
    window.removeEventListener('keydown', onKeydown)
  }
}, { immediate: true })
onBeforeUnmount(() => {
  document.body.style.overflow = previousOverflow
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="auth.modalOpen" class="auth-modal-backdrop" @click.self="auth.cancelPendingAction">
      <section class="auth-modal" role="dialog" aria-modal="true" aria-label="Sign in to Anatomy">
        <button class="auth-modal-close" aria-label="Close sign in" @click="auth.cancelPendingAction">×</button>
        <AuthExperience :key="auth.modalMode" :initial-mode="auth.modalMode" @success="auth.finishModalAuthentication" />
      </section>
    </div>
  </Teleport>
</template>
