<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { Menu, X } from 'lucide-vue-next'
import LanguageFlag from './LanguageFlag.vue'
import ThemeToggle from './ThemeToggle.vue'
import { useAutoHideNavbar } from '../useAutoHideNavbar.js'
import { useAuthStore } from '../stores/auth.js'

const emit = defineEmits(['open'])
const { locale } = useI18n()
const route = useRoute()
const router = useRouter()
const hidden = useAutoHideNavbar()
const auth = useAuthStore()
const menuOpen = ref(false)
const activePage = computed(() => {
  if (route.name === 'anatomy') return 'dashboard'
  if (route.name === 'anatomy-library') return 'anatomy'
  return route.name
})

function navigate(path) {
  menuOpen.value = false
  router.push(path)
}
function explore() {
  menuOpen.value = false
  emit('open')
}
function openSignIn(mode = 'login') {
  menuOpen.value = false
  auth.openAuth(mode)
}
async function signOut() {
  menuOpen.value = false
  await auth.logout()
}
function setLocale(value) {
  locale.value = value
  localStorage.setItem('anatomy-locale', value)
  document.documentElement.lang = value
}
</script>

<template>
  <header class="site-navbar" :class="{ 'navbar-hidden': hidden, 'menu-open': menuOpen }">
    <button class="site-navbar-brand" aria-label="Anatomy home" @click="navigate('/')">
      <img class="site-brand-logo" src="/anatomy-logo.png" alt="">
      <span>Anatomy</span>
    </button>
    <div id="site-navbar-panel" class="site-navbar-panel">
      <nav class="site-navbar-links" aria-label="Main navigation">
        <button :class="{ active: activePage === 'home' }" :aria-current="activePage === 'home' ? 'page' : undefined" @click="navigate('/')">HOME</button>
        <button :class="{ active: activePage === 'benefits' }" :aria-current="activePage === 'benefits' ? 'page' : undefined" @click="navigate('/benefits')">BENEFITS</button>
        <button :class="{ active: activePage === 'dashboard' }" @click="explore">EXPLORE</button>
        <button :class="{ active: activePage === 'anatomy' }" :aria-current="activePage === 'anatomy' ? 'page' : undefined" @click="navigate('/anatomy-library')">ANATOMY</button>
        <button :class="{ active: activePage === 'about' }" :aria-current="activePage === 'about' ? 'page' : undefined" @click="navigate('/about')">ABOUT</button>
        <button :class="{ active: activePage === 'contact' }" :aria-current="activePage === 'contact' ? 'page' : undefined" @click="navigate('/contact')">CONTACT</button>
      </nav>
      <div class="site-navbar-actions">
        <template v-if="auth.user">
          <span class="site-navbar-user" :title="auth.user.email">{{ auth.user.name }}</span>
          <button class="site-navbar-login" type="button" @click="signOut">LOG OUT</button>
        </template>
        <template v-else>
          <button class="site-navbar-login" type="button" @click="openSignIn('login')">LOG IN</button>
          <button class="site-navbar-signup" type="button" @click="openSignIn('register')">SIGN UP</button>
        </template>
      </div>
    </div>
    <div class="site-navbar-languages" aria-label="Choose language">
      <button :class="{ active: locale === 'km' }" aria-label="Khmer" title="Khmer" @click="setLocale('km')"><LanguageFlag locale="km" /> KM</button>
      <button :class="{ active: locale === 'en' }" aria-label="English" title="English" @click="setLocale('en')"><LanguageFlag locale="en" /> EN</button>
      <button :class="{ active: locale === 'fr' }" aria-label="French" title="French" @click="setLocale('fr')"><LanguageFlag locale="fr" /> FR</button>
    </div>
    <ThemeToggle />
    <button class="site-navbar-toggle" type="button" :aria-label="menuOpen ? 'Close navigation menu' : 'Open navigation menu'" aria-controls="site-navbar-panel" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
      <X v-if="menuOpen" :size="20" :stroke-width="1.9" aria-hidden="true" />
      <Menu v-else :size="20" :stroke-width="1.9" aria-hidden="true" />
    </button>
  </header>
</template>

<style scoped>
.site-navbar{position:fixed;z-index:var(--z-navbar);top:0;right:0;left:0;box-sizing:border-box;display:flex;height:var(--navbar-height);align-items:center;gap:var(--space-4);padding:0 clamp(16px,3.2vw,44px);border-bottom:1px solid var(--border-default);background:color-mix(in srgb,var(--bg-sidebar) 94%,transparent);backdrop-filter:blur(14px);box-shadow:var(--shadow-xs);transition:transform var(--duration-panel) var(--ease-standard),opacity var(--duration-base) var(--ease-standard),background-color var(--duration-base) var(--ease-standard),border-color var(--duration-base) var(--ease-standard)}
.site-navbar.navbar-hidden{transform:translateY(-110%);opacity:0;pointer-events:none}
.site-navbar-brand{display:flex;flex:none;align-items:center;gap:10px;padding:0;border:0;background:transparent;color:var(--text-primary);text-align:left}
.site-navbar-brand img{flex:none;width:38px;height:38px;object-fit:contain;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);background:#fff}
.site-navbar-brand span{font-family:var(--font-display);font-size:20px;font-weight:800;letter-spacing:-.04em}
.site-navbar-panel{display:contents}
.site-navbar-links{display:flex;align-items:center;gap:clamp(4px,1vw,14px);margin:0 auto;min-width:0}
.site-navbar-links button,.site-navbar-login{padding:8px 12px;border:0;border-radius:var(--radius-pill);background:transparent;color:var(--text-secondary);font-size:12px;font-weight:600;letter-spacing:.03em;white-space:nowrap;transition:background-color var(--duration-fast) var(--ease-standard),color var(--duration-fast) var(--ease-standard)}
.site-navbar-links button:hover,.site-navbar-login:hover{background:var(--bg-hover);color:var(--text-primary)}
.site-navbar-links button.active{background:var(--brand-primary-soft);color:var(--brand-primary)}
.site-navbar-actions{order:2;display:flex;align-items:center;gap:8px}
.site-navbar-login{padding:8px 12px;font-size:12px}
.site-navbar-signup{height:34px;padding:0 15px;border:1px solid var(--brand-primary);border-radius:var(--radius-pill);background:var(--brand-primary);color:#fff;font-size:12px;font-weight:600;letter-spacing:.02em;white-space:nowrap;box-shadow:var(--shadow-xs);transition:background-color var(--duration-fast) var(--ease-standard),border-color var(--duration-fast) var(--ease-standard),transform var(--duration-fast) var(--ease-standard)}
.site-navbar-signup:hover{background:var(--brand-primary-hover);border-color:var(--brand-primary-hover)}
.site-navbar-signup:active{transform:scale(.97)}
.site-navbar-languages{order:1;display:flex;gap:2px;padding:2px;border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--bg-subtle)}
.site-navbar-languages button{display:inline-flex;height:28px;align-items:center;justify-content:center;gap:4px;padding:0 7px;border:0;border-radius:calc(var(--radius-md) - 3px);background:transparent;color:var(--text-muted);font-size:11px;font-weight:600;transition:background-color var(--duration-fast) var(--ease-standard),color var(--duration-fast) var(--ease-standard)}
.site-navbar-languages button:hover{color:var(--text-primary)}
.site-navbar-languages button.active{background:var(--bg-surface);color:var(--text-primary);box-shadow:var(--shadow-xs)}
.site-navbar :deep(.theme-toggle){order:3}
.site-navbar-toggle{display:none;align-items:center;justify-content:center;width:38px;height:36px;flex:none;margin-left:4px;padding:0;border:1px solid var(--border-default);border-radius:var(--radius-md);background:var(--bg-surface);color:var(--text-primary);transition:background-color var(--duration-fast) var(--ease-standard)}
.site-navbar-toggle:hover{background:var(--bg-hover)}
.site-navbar-user{max-width:130px;overflow:hidden;color:var(--text-secondary);font-size:12px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}
@media(max-width:1280px){.site-navbar{gap:8px;padding:0 16px}.site-navbar-links{gap:2px}.site-navbar-links button{padding:7px 8px;font-size:12px}.site-navbar-brand span{font-size:18px}.site-navbar-actions{gap:4px}.site-navbar-languages button{padding:0 5px}}
@media(max-width:1024px){.site-navbar{height:var(--navbar-height-mobile);padding:0 14px}.site-navbar-brand span{font-size:17px}.site-navbar-brand img{width:34px;height:34px}.site-navbar-toggle{display:inline-flex}.site-navbar-panel{position:absolute;top:100%;right:12px;left:12px;display:none;align-items:stretch;flex-direction:column;padding:10px;border:1px solid var(--border-default);border-radius:0 0 var(--radius-lg) var(--radius-lg);background:var(--bg-surface);box-shadow:var(--shadow-lg)}.site-navbar.menu-open .site-navbar-panel{display:flex;animation:navbar-drop var(--duration-base) var(--ease-standard)}.site-navbar-links{position:static;display:flex;align-items:stretch;flex-direction:column;gap:2px;margin:0;transform:none}.site-navbar-links button{border-radius:var(--radius-sm);padding:10px 12px;text-align:left;font-size:13px}.site-navbar-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;padding:10px 4px 2px;border-top:1px solid var(--border-subtle)}.site-navbar-actions button{width:100%;min-height:38px;border:1px solid var(--border-default);border-radius:var(--radius-sm);background:var(--bg-subtle);color:var(--text-primary)}.site-navbar-actions .site-navbar-signup{border-color:var(--brand-primary);background:var(--brand-primary);color:#fff}.site-navbar-languages{margin-left:auto}.site-navbar-languages button{font-size:0}.site-navbar-languages :deep(svg){width:16px;height:12px}}
@media(max-width:390px){.site-navbar{padding:0 10px}.site-navbar-brand span{font-size:16px}.site-navbar-brand img{width:30px;height:30px}}
@keyframes navbar-drop{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.site-navbar,.site-navbar-links button,.site-navbar-signup,.site-navbar-languages button{transition:none}.site-navbar.menu-open .site-navbar-panel{animation:none}}
</style>
