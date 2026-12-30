<script setup>
import { onMounted } from 'vue'
import AuthModal from './components/AuthModal.vue'
import { useAuthStore } from './stores/auth.js'

const auth = useAuthStore()
onMounted(() => { auth.initialize() })
</script>

<template>
  <AuthModal />
  <RouterView v-slot="{ Component, route }">
    <Transition :name="route.name === 'anatomy-library' ? '' : 'app-route'" mode="out-in">
      <KeepAlive include="ImagesView">
        <component :is="Component" :key="route.name" />
      </KeepAlive>
    </Transition>
  </RouterView>
</template>
