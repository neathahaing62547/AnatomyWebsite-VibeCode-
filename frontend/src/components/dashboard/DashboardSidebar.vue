<script setup>
import {
  Bookmark,
  Box,
  ChevronLeft,
  ChevronRight,
  Compass,
  Home,
  Images,
  Layers,
  Settings,
} from 'lucide-vue-next'
import { ANATOMY_SYSTEMS } from '../../constants/anatomySystems.js'

defineProps({
  activeSection: { type: String, default: 'viewer' },
  activeSystem: { type: String, default: '' },
  systemCounts: { type: Object, default: () => ({}) },
  favoritesCount: { type: Number, default: 0 },
  collapsed: Boolean,
  mobile: Boolean,
  locale: { type: String, default: 'en' },
  sex: { type: String, default: 'male' },
})

const emit = defineEmits(['navigate', 'select-system', 'toggle-collapse'])

const primaryItems = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'viewer', label: '3D Anatomy', icon: Box },
  { id: 'systems', label: 'Anatomy Systems', icon: Layers, badge: '11' },
  { id: 'explorer', label: 'Anatomy Explorer', icon: Compass },
  { id: 'library', label: 'Image Library', icon: Images },
  { id: 'favorites', label: 'Favorites', icon: Bookmark, isFav: true },
  { id: 'settings', label: 'Settings', icon: Settings },
]
</script>

<template>
  <aside
    class="dash-sidebar"
    :class="{ 'is-collapsed': collapsed && !mobile, 'is-mobile': mobile }"
    aria-label="Dashboard navigation"
  >
    <div v-if="!mobile" class="dash-sidebar__head">
      <span v-if="!collapsed" class="dash-sidebar__caption">Anatria-3D Atlas</span>
      <button
        type="button"
        class="dash-sidebar__collapse"
        :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        :title="collapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        @click="emit('toggle-collapse')"
      >
        <ChevronRight v-if="collapsed" :size="16" :stroke-width="1.9" aria-hidden="true" />
        <ChevronLeft v-else :size="16" :stroke-width="1.9" aria-hidden="true" />
      </button>
    </div>

    <nav class="dash-sidebar__nav">
      <button
        v-for="item in primaryItems"
        :key="item.id"
        type="button"
        class="dash-nav-item"
        :class="{ 'is-active': activeSection === item.id }"
        :title="collapsed && !mobile ? item.label : undefined"
        @click="emit('navigate', item.id)"
      >
        <component :is="item.icon" :size="17" :stroke-width="1.8" aria-hidden="true" />
        <span v-if="!collapsed || mobile" class="dash-nav-item__label">{{ item.label }}</span>
        <span v-if="(!collapsed || mobile) && item.badge" class="dash-nav-item__badge tabular-nums">{{ item.badge }}</span>
        <span v-if="(!collapsed || mobile) && item.isFav && favoritesCount" class="dash-nav-item__count tabular-nums">{{ favoritesCount }}</span>
      </button>

      <div class="dash-sidebar__divider" role="separator" />
      <p v-if="!collapsed || mobile" class="dash-sidebar__group">
        Systems · {{ sex === 'female' ? 'Female Trunk' : 'Male' }}
      </p>

      <button
        v-for="sys in ANATOMY_SYSTEMS"
        :key="sys.key"
        type="button"
        class="dash-nav-item dash-nav-item--system"
        :class="{
          'is-active': activeSystem === sys.key,
          'is-empty': (systemCounts[sys.key] ?? 0) === 0,
        }"
        :style="{ '--item-accent': sys.color, '--item-soft': sys.softColor }"
        :title="collapsed && !mobile ? `${sys.names[locale] || sys.names.en} (${systemCounts[sys.key] ?? 0})` : undefined"
        @click="emit('select-system', sys.key)"
      >
        <span class="dash-sys-icon" aria-hidden="true">
          <component :is="sys.icon" :size="15" :stroke-width="1.8" />
        </span>
        <span v-if="!collapsed || mobile" class="dash-nav-item__label">{{ sys.names[locale] || sys.names.en }}</span>
        <span v-if="!collapsed || mobile" class="dash-nav-item__count tabular-nums">
          {{ (systemCounts[sys.key] ?? 0) > 0 ? systemCounts[sys.key] : '—' }}
        </span>
      </button>
    </nav>
  </aside>
</template>

<style scoped>
.dash-sidebar {
  display: flex;
  flex-direction: column;
  width: 248px;
  flex: none;
  border-right: 1px solid var(--border-default);
  background: var(--bg-sidebar);
  transition: width var(--duration-panel) var(--ease-standard), background-color var(--duration-base) var(--ease-standard);
  overflow: hidden;
}

.dash-sidebar.is-collapsed {
  width: 66px;
}

.dash-sidebar.is-mobile {
  width: 100%;
  border-right: 0;
}

.dash-sidebar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 44px;
  padding: 0 var(--space-3) 0 var(--space-4);
  border-bottom: 1px solid var(--border-subtle);
}

.dash-sidebar.is-collapsed .dash-sidebar__head {
  justify-content: center;
  padding: 0;
}

.dash-sidebar__caption {
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.dash-sidebar__collapse {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
}

.dash-sidebar__collapse:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.dash-sidebar__nav {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-3) var(--space-2);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dash-sidebar__divider {
  height: 1px;
  margin: var(--space-2) var(--space-2);
  background: var(--border-subtle);
}

.dash-sidebar__group {
  margin: var(--space-1) var(--space-3);
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.dash-nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 36px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  font-weight: 500;
  text-align: left;
  transition: background-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
}

.dash-sidebar.is-collapsed .dash-nav-item {
  justify-content: center;
  padding: 0;
}

.dash-nav-item:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.dash-nav-item.is-active {
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-weight: 600;
}

.dash-nav-item--system.is-active {
  background: var(--item-soft);
  color: var(--item-accent);
}

.dash-nav-item--system.is-empty {
  opacity: 0.52;
}

.dash-sys-icon {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: 6px;
  color: var(--item-accent);
  background: var(--item-soft);
}

.dash-nav-item__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dash-nav-item__badge {
  padding: 1px 7px;
  border-radius: var(--radius-pill);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 700;
}

.dash-nav-item__count {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
}

@media (prefers-reduced-motion: reduce) {
  .dash-sidebar,
  .dash-nav-item { transition: none; }
}
</style>
