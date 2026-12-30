import { onBeforeUnmount, onMounted, ref } from 'vue'

export function useAutoHideNavbar() {
  const hidden = ref(false)
  let showTimer

  function handleScroll() {
    hidden.value = window.scrollY > 24
    clearTimeout(showTimer)
    showTimer = setTimeout(() => {
      hidden.value = false
    }, 280)
  }

  onMounted(() => window.addEventListener('scroll', handleScroll, { passive: true }))
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', handleScroll)
    clearTimeout(showTimer)
  })

  return hidden
}
