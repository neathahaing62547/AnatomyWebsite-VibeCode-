<script setup>
import { useRoute, useRouter } from 'vue-router'
import AuthExperience from '../components/AuthExperience.vue'

const route = useRoute()
const router = useRouter()
function onSuccess() {
  const destination = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') && !route.query.redirect.startsWith('//')
    ? route.query.redirect
    : '/'
  router.replace(destination)
}
</script>

<template>
  <main class="auth-page">
    <AuthExperience standalone :initial-mode="typeof route.query.mode === 'string' ? route.query.mode : 'login'" @success="onSuccess" />
  </main>
</template>
