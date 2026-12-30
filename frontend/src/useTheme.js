import { readonly, ref } from 'vue'

const currentTheme = ref('light')
let initialized = false

function syncThemeColorMeta(theme) {
  if (typeof document === 'undefined') return
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0E0E0E' : '#f5f8fc')
  }
}

function applyTheme(value, persist = true) {
  currentTheme.value = value === 'dark' ? 'dark' : 'light'
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = currentTheme.value
    syncThemeColorMeta(currentTheme.value)
  }
  if (persist && typeof localStorage !== 'undefined') {
    localStorage.setItem('anatomy-theme', currentTheme.value)
  }
}

export function initializeTheme() {
  if (initialized || typeof localStorage === 'undefined') return
  const savedTheme = localStorage.getItem('anatomy-theme')
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light', false)
  initialized = true
}

export function useTheme() {
  initializeTheme()
  return {
    theme: readonly(currentTheme),
    toggleTheme: () => applyTheme(currentTheme.value === 'dark' ? 'light' : 'dark'),
  }
}
