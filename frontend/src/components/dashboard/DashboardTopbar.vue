<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import {
  LogOut,
  Maximize2,
  Menu,
  PanelRight,
  RotateCcw,
  User,
} from 'lucide-vue-next'
import AnatomySearch from '../anatomy/AnatomySearch.vue'
import LanguageFlag from '../LanguageFlag.vue'
import ThemeToggle from '../ThemeToggle.vue'
import { useAuthStore } from '../../stores/auth.js'

defineProps({
  activeSection: { type: String, default: 'viewer' },
  sex: { type: String, default: 'male' },
  manifest: { type: Object, default: null },
  inspectorOpen: { type: Boolean, default: true },
})

const emit = defineEmits([
  'open-mobile-nav',
  'navigate',
  'update-sex',
  'set-view',
  'reset-camera',
  'toggle-fullscreen',
  'toggle-inspector',
  'select-search-organ',
])

const router = useRouter()
const { locale } = useI18n()
const auth = useAuthStore()

const userMenuOpen = ref(false)
const userWrapper = ref(null)

function setLocale(value) {
  locale.value = value
  localStorage.setItem('anatomy-locale', value)
  document.documentElement.lang = value
}

function onClickOutside(event) {
  if (userWrapper.value && !userWrapper.value.contains(event.target)) {
    userMenuOpen.value = false
  }
}

async function signOut() {
  userMenuOpen.value = false
  await auth.logout()
}

onMounted(() => window.addEventListener('click', onClickOutside))
onBeforeUnmount(() => window.removeEventListener('click', onClickOutside))
</script>

<template>
  <header class="dash-topbar">
    <div class="dash-topbar__left">
      <button
        type="button"
        class="dash-icon-btn dash-mobile-menu"
        aria-label="Open navigation sidebar"
        @click="emit('open-mobile-nav')"
      >
        <Menu :size="18" />
      </button>

      <button type="button" class="dash-brand" aria-label="Anatomy home" @click="router.push('/')">
        <img src="/anatomy-logo.png" alt="" />
        <span class="dash-brand__text">
          <strong>Anatria</strong>
          <small>3D Dashboard</small>
        </span>
      </button>
    </div>

    <AnatomySearch
      :manifest="manifest"
      @select="emit('select-search-organ', $event)"
    />

    <div class="dash-topbar__right">
      <!-- Male / Female Atlas Switcher -->
      <div class="dash-sex-toggle" role="group" aria-label="Anatomical model selector">
        <button
          type="button"
          :class="{ 'is-active': sex === 'male' }"
          title="Male whole-body atlas (3,478 structures, CC BY-SA 4.0)"
          @click="emit('update-sex', 'male')"
        >
          Male
        </button>
        <button
          type="button"
          :class="{ 'is-active': sex === 'female' }"
          title="Female trunk-only atlas (264 structures, CC BY 4.0)"
          @click="emit('update-sex', 'female')"
        >
          Female <span class="dash-trunk-tag">trunk</span>
        </button>
      </div>

      <!-- Quick Front / Back / Reset / Fullscreen -->
      <div class="dash-view-actions" role="group" aria-label="Quick camera views">
        <button type="button" class="dash-quick-btn" title="Anterior / Front view (A)" @click="emit('set-view', 'anterior')">Front</button>
        <button type="button" class="dash-quick-btn" title="Posterior / Back view (P)" @click="emit('set-view', 'posterior')">Back</button>
        <button type="button" class="dash-icon-btn" title="Reset camera" aria-label="Reset camera" @click="emit('reset-camera')">
          <RotateCcw :size="15" />
        </button>
        <button type="button" class="dash-icon-btn" title="Toggle fullscreen" aria-label="Toggle fullscreen" @click="emit('toggle-fullscreen')">
          <Maximize2 :size="15" />
        </button>
        <button
          type="button"
          class="dash-icon-btn dash-inspector-btn"
          :class="{ 'is-active': inspectorOpen }"
          title="Toggle structure inspector"
          aria-label="Toggle structure inspector"
          @click="emit('toggle-inspector')"
        >
          <PanelRight :size="15" />
        </button>
      </div>

      <div class="dash-locales" aria-label="Choose UI language">
        <button
          v-for="code in ['en', 'km', 'fr']"
          :key="code"
          type="button"
          :class="{ 'is-active': locale === code }"
          :aria-label="code.toUpperCase()"
          @click="setLocale(code)"
        >
          <LanguageFlag :locale="code" />
        </button>
      </div>

      <ThemeToggle />

      <div ref="userWrapper" class="dash-user">
        <button
          v-if="auth.user"
          type="button"
          class="dash-user__btn"
          :aria-expanded="userMenuOpen"
          aria-label="User menu"
          @click="userMenuOpen = !userMenuOpen"
        >
          <span class="dash-user__avatar">{{ auth.user.name.slice(0, 1).toUpperCase() }}</span>
        </button>
        <button
          v-else
          type="button"
          class="dash-signin-btn"
          @click="auth.openAuth('login')"
        >
          <User :size="14" />
          <span>Sign in</span>
        </button>

        <Transition name="ui-modal">
          <div v-if="userMenuOpen && auth.user" class="dash-user__menu">
            <div class="dash-user__meta">
              <strong>{{ auth.user.name }}</strong>
              <small>{{ auth.user.email }}</small>
            </div>
            <button type="button" @click="userMenuOpen = false; emit('navigate', 'favorites')">Saved favorites</button>
            <button type="button" @click="userMenuOpen = false; emit('navigate', 'settings')">Settings &amp; licenses</button>
            <button type="button" class="is-danger" @click="signOut">
              <LogOut :size="14" />
              Sign out
            </button>
          </div>
        </Transition>
      </div>
    </div>
  </header>
</template>

<style scoped>
.dash-topbar {
  position: sticky;
  z-index: var(--z-navbar);
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  height: var(--navbar-height);
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--border-default);
  background: color-mix(in srgb, var(--bg-sidebar) 96%, transparent);
  backdrop-filter: blur(12px);
}

.dash-topbar__left,
.dash-topbar__right {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.dash-mobile-menu {
  display: none;
}

.dash-icon-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--text-secondary);
}

.dash-icon-btn:hover,
.dash-icon-btn.is-active {
  border-color: var(--brand-primary-border);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.dash-brand {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
}

.dash-brand img {
  width: 32px;
  height: 32px;
  object-fit: contain;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: #fff;
}

.dash-brand__text {
  display: grid;
  line-height: 1.05;
}

.dash-brand__text strong {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.dash-brand__text small {
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 600;
}

/* Sex toggle */
.dash-sex-toggle {
  display: inline-flex;
  padding: 2px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  flex: none;
}

.dash-sex-toggle button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
  white-space: nowrap;
}

.dash-sex-toggle button.is-active {
  background: var(--bg-surface);
  color: var(--brand-primary);
  box-shadow: var(--shadow-xs);
}

:global(html[data-theme="dark"]) .dash-sex-toggle button.is-active,
:global(html[data-theme="dark"]) .dash-locales button.is-active {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.dash-trunk-tag {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--status-warning-soft);
  color: var(--status-warning);
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
}

/* View actions */
.dash-view-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.dash-quick-btn {
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: var(--text-xs);
  font-weight: 600;
}

.dash-quick-btn:hover {
  border-color: var(--border-strong);
  background: var(--bg-hover);
  color: var(--text-primary);
}

.dash-locales {
  display: flex;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
}

.dash-locales button {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 5px;
  background: transparent;
}

.dash-locales button.is-active {
  background: var(--bg-surface);
  box-shadow: var(--shadow-xs);
}

.dash-signin-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 13px;
  border: 1px solid var(--brand-primary);
  border-radius: var(--radius-pill);
  background: var(--brand-primary);
  color: #fff;
  font-size: var(--text-xs);
  font-weight: 600;
  white-space: nowrap;
}

.dash-user {
  position: relative;
}

.dash-user__btn {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  background: transparent;
}

.dash-user__avatar {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--brand-primary);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}

.dash-user__menu {
  position: absolute;
  z-index: var(--z-dropdown);
  top: calc(100% + 8px);
  right: 0;
  width: 215px;
  padding: var(--space-2);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  box-shadow: var(--shadow-lg);
}

.dash-user__meta {
  display: grid;
  padding: 8px 10px 10px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--border-subtle);
}

.dash-user__meta strong {
  font-size: var(--text-sm);
  color: var(--text-primary);
}

.dash-user__meta small {
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.dash-user__menu button {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  font-weight: 500;
  text-align: left;
}

.dash-user__menu button:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.dash-user__menu button.is-danger {
  color: var(--status-danger);
}

@media (max-width: 1200px) {
  .dash-quick-btn,
  .dash-locales {
    display: none;
  }
}

@media (max-width: 960px) {
  .dash-mobile-menu {
    display: grid;
  }
  .dash-trunk-tag,
  .dash-brand__text small,
  .dash-signin-btn span {
    display: none;
  }
}

@media (max-width: 640px) {
  .dash-topbar {
    height: var(--navbar-height-mobile);
    padding: 0 var(--space-2);
    gap: 6px;
  }
  .dash-brand {
    display: none;
  }
  .dash-view-actions {
    display: none;
  }
  .dash-sex-toggle button {
    padding: 0 7px;
    font-size: 10px;
  }
}
</style>
