import { computed, ref } from 'vue'

const STORAGE_KEY = 'anatomy-dashboard-recent-v1'
const MAX_RECENT = 14

function readStored() {
  if (typeof localStorage === 'undefined') return []
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const recentItems = ref(readStored())

function persist() {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recentItems.value))
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function useDashboardHistory() {
  function recordView(item) {
    if (!item?.key || !item?.label) return
    const entry = {
      key: item.key,
      label: item.label,
      latin: item.latin || '',
      sex: item.sex || 'male',
      systemKey: item.systemKey || '',
      source: item.source || 'anatria', // 'anatria' | legacy entries preserved
      viewedAt: Date.now(),
    }
    recentItems.value = [entry, ...recentItems.value.filter((row) => !(row.key === entry.key && row.source === entry.source && (row.sex || 'male') === entry.sex))].slice(0, MAX_RECENT)
    persist()
  }

  function clearHistory() {
    recentItems.value = []
    persist()
  }

  const exploredCount = computed(() => recentItems.value.length)

  return {
    recentItems,
    exploredCount,
    recordView,
    clearHistory,
  }
}
