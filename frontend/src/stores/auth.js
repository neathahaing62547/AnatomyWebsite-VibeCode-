import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../services/api.js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const favorites = ref([])
  const initialized = ref(false)
  const loading = ref(false)
  const modalOpen = ref(false)
  const modalMode = ref('login')
  let initializationRequest
  let pendingAction = null

  async function initialize() {
    if (initialized.value) return user.value
    if (!initializationRequest) {
      initializationRequest = api.get('/auth/me').then(({ data }) => {
        user.value = data.user
        initialized.value = true
        return user.value ? loadFavorites().catch(() => []).then(() => user.value) : null
      }).catch(() => {
        user.value = null
        favorites.value = []
        initialized.value = true
        return null
      }).finally(() => { initializationRequest = null })
    }
    return initializationRequest
  }

  async function prepareCsrf() {
    await api.get('/auth/csrf-cookie')
  }

  async function login(payload) {
    loading.value = true
    try {
      await prepareCsrf()
      const { data } = await api.post('/auth/login', payload)
      user.value = data.user
      initialized.value = true
      await loadFavorites()
      return data.user
    } finally {
      loading.value = false
    }
  }

  async function register(payload) {
    loading.value = true
    try {
      await prepareCsrf()
      const { data } = await api.post('/auth/register', payload)
      user.value = data.user
      initialized.value = true
      await loadFavorites()
      return data.user
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    loading.value = true
    try {
      await prepareCsrf()
      await api.post('/auth/logout')
    } finally {
      user.value = null
      favorites.value = []
      loading.value = false
    }
  }

  async function loadFavorites() {
    if (!user.value) return []
    const { data } = await api.get('/auth/favorites')
    favorites.value = data.data
    return favorites.value
  }

  function hasFavorite(kind, itemKey) {
    return favorites.value.some((item) => item.kind === kind && item.item_key === itemKey)
  }

  async function toggleFavorite(kind, itemKey) {
    if (!user.value) {
      openAuth('login', () => toggleFavorite(kind, itemKey))
      return false
    }
    const current = favorites.value.find((item) => item.kind === kind && item.item_key === itemKey)
    if (current) {
      await api.delete(`/auth/favorites/${current.id}`)
      favorites.value = favorites.value.filter((item) => item.id !== current.id)
      return false
    }
    const { data } = await api.post('/auth/favorites', { kind, item_key: itemKey })
    favorites.value = [...favorites.value, data.data]
    return true
  }

  function openAuth(mode = 'login', action = null) {
    if (action) pendingAction = action
    modalMode.value = mode
    modalOpen.value = true
  }

  async function finishModalAuthentication() {
    modalOpen.value = false
    const action = pendingAction
    pendingAction = null
    if (action) await action()
  }

  function cancelPendingAction() {
    pendingAction = null
    modalOpen.value = false
  }

  return {
    user, favorites, initialized, loading, modalOpen, modalMode,
    initialize, login, register, logout, loadFavorites, hasFavorite,
    toggleFavorite, openAuth, finishModalAuthentication, cancelPendingAction,
  }
})
