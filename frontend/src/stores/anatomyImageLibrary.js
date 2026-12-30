import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../services/api.js'

const PAGE_SIZE = 150
const CACHE_TTL = 5 * 60 * 1000
const systems = {
  skeletal: 'Skeletal', muscular: 'Muscular', nervous: 'Nervous', cardiovascular: 'Cardiovascular',
  lymphatic: 'Lymphatic and Immune', respiratory: 'Respiratory', digestive: 'Digestive',
  urinary: 'Urinary', reproductive: 'Reproductive', endocrine: 'Endocrine', integumentary: 'Integumentary',
}

let localAssetsPromise
function getLocalImages() {
  if (!localAssetsPromise) {
    localAssetsPromise = fetch('/data/mint-anatomy-images.json').then((response) => {
      if (!response.ok) throw new Error('Local anatomy image catalogue is unavailable.')
      return response.json()
    })
  }
  return localAssetsPromise
}

async function fetchPage(query, page) {
  try {
    const { data } = await api.get('/anatomy/images', {
      params: { q: query || undefined, page, per_page: PAGE_SIZE },
      timeout: 5000,
    })
    return { images: data.data, meta: data.meta }
  } catch {
    const allImages = await getLocalImages()
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const matches = allImages.filter((image) => !normalizedQuery || [
      image.title, image.description, image.view, image.attribution, systems[image.systemId],
    ].join(' ').toLocaleLowerCase().includes(normalizedQuery))
    const start = (page - 1) * PAGE_SIZE
    const pageImages = matches.slice(start, start + PAGE_SIZE)
    return {
      images: pageImages,
      meta: {
        current_page: page,
        last_page: Math.ceil(matches.length / PAGE_SIZE),
        total: matches.length,
      },
    }
  }
}

export const useAnatomyImageLibraryStore = defineStore('anatomy-image-library', () => {
  const images = ref([])
  const searchQuery = ref('')
  const loadingImages = ref(false)
  const refreshingImages = ref(false)
  const hasMoreImages = ref(false)
  const totalImageCount = ref(0)
  const loadedPage = ref(0)
  const isLoaded = ref(false)
  const cachedQuery = ref('')
  const cacheUpdatedAt = ref(0)
  const scrollY = ref(0)
  const openedImageId = ref('')
  const zoom = ref(1)
  const focusedStructureId = ref('')
  const focusedByUser = ref(false)
  const isolated = ref(false)
  let requestVersion = 0
  let firstPageRequest

  async function loadFirstPage(query = searchQuery.value, { force = false } = {}) {
    const normalizedQuery = query.trim()
    searchQuery.value = normalizedQuery
    const cacheIsFresh = isLoaded.value
      && cachedQuery.value === normalizedQuery
      && Date.now() - cacheUpdatedAt.value < CACHE_TTL
    if (!force && cacheIsFresh) return
    if (firstPageRequest && cachedQuery.value === normalizedQuery) return firstPageRequest

    const version = ++requestVersion
    if (cachedQuery.value !== normalizedQuery) {
      images.value = []
      loadedPage.value = 0
      totalImageCount.value = 0
      hasMoreImages.value = false
      isLoaded.value = false
      openedImageId.value = ''
    }
    cachedQuery.value = normalizedQuery
    loadingImages.value = images.value.length === 0
    let currentRequest
    currentRequest = (async () => {
      try {
        const result = await fetchPage(normalizedQuery, 1)
        if (version !== requestVersion) return
        images.value = result.images
        totalImageCount.value = result.meta.total
        loadedPage.value = result.meta.current_page
        hasMoreImages.value = result.meta.current_page < result.meta.last_page
        cacheUpdatedAt.value = Date.now()
        isLoaded.value = true
      } catch {
        if (version === requestVersion) {
          images.value = []
          loadedPage.value = 0
          totalImageCount.value = 0
          hasMoreImages.value = false
          isLoaded.value = false
        }
      } finally {
        if (version === requestVersion) loadingImages.value = false
        if (firstPageRequest === currentRequest) firstPageRequest = null
      }
    })()
    firstPageRequest = currentRequest
    return currentRequest
  }

  async function loadNextPage() {
    if (loadingImages.value || refreshingImages.value || !hasMoreImages.value) return
    const query = searchQuery.value
    const page = loadedPage.value + 1
    const version = requestVersion
    loadingImages.value = true
    try {
      const result = await fetchPage(query, page)
      if (version !== requestVersion || query !== searchQuery.value) return
      const currentIds = new Set(images.value.map((image) => image.imageId))
      images.value = [...images.value, ...result.images.filter((image) => !currentIds.has(image.imageId))]
      loadedPage.value = result.meta.current_page
      totalImageCount.value = result.meta.total
      hasMoreImages.value = result.meta.current_page < result.meta.last_page
      cacheUpdatedAt.value = Date.now()
      isLoaded.value = true
    } catch {
      // Keep the already visible pages in place if the next batch cannot be fetched.
    } finally {
      if (version === requestVersion) loadingImages.value = false
    }
  }

  async function refreshIfExpired() {
    if (!isLoaded.value || Date.now() - cacheUpdatedAt.value < CACHE_TTL || refreshingImages.value) return
    const query = cachedQuery.value
    const pageCount = Math.max(loadedPage.value, 1)
    const version = requestVersion
    refreshingImages.value = true
    try {
      const pages = await Promise.all(Array.from({ length: pageCount }, (_, index) => fetchPage(query, index + 1)))
      if (version !== requestVersion || query !== searchQuery.value) return
      images.value = pages.flatMap((page) => page.images)
      const lastPage = pages.at(-1)
      totalImageCount.value = lastPage.meta.total
      loadedPage.value = lastPage.meta.current_page
      hasMoreImages.value = lastPage.meta.current_page < lastPage.meta.last_page
      cacheUpdatedAt.value = Date.now()
    } catch {
      // Keep stale data visible; a later activation can retry after the cache expires.
    } finally {
      refreshingImages.value = false
    }
  }

  return {
    images, searchQuery, loadingImages, refreshingImages, hasMoreImages, totalImageCount,
    loadedPage, isLoaded, cachedQuery, cacheUpdatedAt, scrollY, openedImageId, zoom,
    focusedStructureId, focusedByUser, isolated, loadFirstPage, loadNextPage, refreshIfExpired,
  }
})
