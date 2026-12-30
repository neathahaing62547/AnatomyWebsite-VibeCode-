<script setup>
import { computed, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '../stores/auth.js'
import AnatomyPositionViewer from './AnatomyPositionViewer.vue'
import { anatomyByKey, anatomyStructures } from './openAnatomyCatalog.js'
import { useAnatomyImageLibraryStore } from '../stores/anatomyImageLibrary.js'
import {
  anatomyImageForStructure, anatomyImageSystems as systems,
  anatomyStructureMappingsForImage,
} from '../data/anatomyImageCatalog.js'

const props = defineProps({
  language: { type: String, default: 'en' },
})

const library = useAnatomyImageLibraryStore()
const auth = useAuthStore()
const {
  images, searchQuery, loadingImages, hasMoreImages, totalImageCount,
  openedImageId, zoom, focusedStructureId, focusedByUser, isolated,
} = storeToRefs(library)
const imageErrors = ref(new Set())
const activeSystemId = ref('')
const alphabetical = ref(false)
const compactList = ref(false)
const modelSex = ref('male')
const modelAvailableStructureIds = ref([])
const modelLoadStatus = ref('loading')
const viewport = ref(null)
const loadMoreSentinel = ref(null)
let searchTimer
let loadMoreObserver
let libraryActive = true
let waitForScrollBeforeLoadingMore = false
const systemNames = Object.fromEntries(systems.map((system) => [system.id, system.names.en]))
const activeImage = computed(() => images.value.find((image) => image.imageId === openedImageId.value) ?? null)
function getScrollContainer() {
  return loadMoreSentinel.value?.closest('.anatomy-image-library') ?? window
}
const visibleImages = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase()
  return images.value.filter((image) => {
    if (imageErrors.value.has(image.imageId)) return false
    if (activeSystemId.value && image.systemId !== activeSystemId.value) return false
    if (!query) return true
    const haystack = [image.title, image.description, image.anatomicalView, image.view, image.attribution, systemName(image.systemId)].join(' ').toLocaleLowerCase()
    return haystack.includes(query)
  })
})
const orderedImages = computed(() => alphabetical.value
  ? [...visibleImages.value].sort((a, b) => a.title.localeCompare(b.title, props.language))
  : visibleImages.value)
const currentIndex = computed(() => visibleImages.value.findIndex((image) => image.imageId === openedImageId.value))
const imageStructureMappings = computed(() => activeImage.value ? anatomyStructureMappingsForImage(activeImage.value.imageId) : [])
const mappedStructureIds = computed(() => imageStructureMappings.value.map((mapping) => mapping.structureId).filter((key) => Boolean(anatomyByKey[key])))
const availableMappedStructureIds = computed(() => mappedStructureIds.value.filter((key) => modelAvailableStructureIds.value.includes(key)))
const highlightedStructureIds = computed(() => focusedByUser.value && modelAvailableStructureIds.value.includes(focusedStructureId.value) ? [focusedStructureId.value] : availableMappedStructureIds.value)
const allStructureIds = anatomyStructures.map((structure) => structure.key)
const activeMappingLevel = computed(() => imageStructureMappings.value[0]?.mappingLevel ?? '')
const focusedStructure = computed(() => anatomyByKey[focusedStructureId.value] ?? null)

const copy = computed(() => ({
  title: 'Anatomy image library',
  allImages: props.language === 'fr' ? 'Toutes les images anatomiques' : 'All anatomy images',
  systems: props.language === 'fr' ? 'Systèmes du corps' : 'Body systems',
  search: props.language === 'fr' ? 'Rechercher les images d’anatomie' : 'Search anatomy images',
  searchPlaceholder: props.language === 'fr' ? 'Nom, vue ou description…' : 'Search by name, view, or description…',
  source: props.language === 'fr' ? 'Source' : 'Source',
  creator: props.language === 'fr' ? 'Auteur' : 'Creator',
  license: props.language === 'fr' ? 'Licence' : 'License',
  previous: props.language === 'fr' ? 'Image précédente' : 'Previous image',
  next: props.language === 'fr' ? 'Image suivante' : 'Next image',
  close: props.language === 'fr' ? 'Fermer' : 'Close viewer',
  loading: props.language === 'fr' ? 'Chargement des images…' : 'Loading images…',
  noResults: props.language === 'fr' ? 'Aucune image ne correspond à cette recherche.' : 'No images match this search.',
}))

function systemName(systemId) {
  if (systemId === 'lymphatic' && props.language === 'en') return 'Lymphatic and Immune'
  return systemNames[systemId] ?? 'Anatomy'
}
function loadImages() {
  imageErrors.value = new Set()
  return library.loadFirstPage(searchQuery.value)
}
function loadMoreImages() { library.loadNextPage() }
async function observeLoadMore() {
  await nextTick()
  loadMoreObserver?.disconnect()
  if (!libraryActive || waitForScrollBeforeLoadingMore || !loadMoreSentinel.value || !hasMoreImages.value || loadingImages.value || !('IntersectionObserver' in window)) return
  loadMoreObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) loadMoreImages()
  }, { root: getScrollContainer() === window ? null : getScrollContainer(), rootMargin: '600px 0px' })
  loadMoreObserver.observe(loadMoreSentinel.value)
}
function resumeInfiniteScrollAfterUserScroll() {
  waitForScrollBeforeLoadingMore = false
  getScrollContainer().removeEventListener('scroll', resumeInfiniteScrollAfterUserScroll)
  observeLoadMore()
}
function openImage(image, preferredStructureId = '') {
  openedImageId.value = image.imageId
  zoom.value = 1
  isolated.value = false
  const mappedIds = anatomyStructureMappingsForImage(image.imageId).map((mapping) => mapping.structureId)
  focusedStructureId.value = preferredStructureId || image.focusStructureId || (mappedIds.length === 1 ? mappedIds[0] : '')
  focusedByUser.value = Boolean(preferredStructureId)
}
function closeImage() {
  openedImageId.value = ''
  zoom.value = 1
  isolated.value = false
  focusedStructureId.value = ''
  focusedByUser.value = false
}
function stepImage(amount) {
  if (!visibleImages.value.length) return
  const index = (currentIndex.value + amount + visibleImages.value.length) % visibleImages.value.length
  openImage(visibleImages.value[index])
}
function setZoom(amount) { zoom.value = Math.max(0.5, Math.min(4, Number((zoom.value + amount).toFixed(2)))) }
function markImageError(image) { imageErrors.value = new Set([...imageErrors.value, image.imageId]) }
function focusMappedStructure(key) {
  focusedStructureId.value = key
  focusedByUser.value = true
}
function selectStructurePhoto(key) {
  const image = anatomyImageForStructure(key)
  if (!image) return
  searchQuery.value = ''
  if (!images.value.some((item) => item.imageId === image.imageId)) images.value = [image, ...images.value]
  isolated.value = false
  if (openedImageId.value === image.imageId) focusMappedStructure(key)
  else openImage(image, key)
}
function onModelStatus(status) {
  modelLoadStatus.value = status
  if (status === 'loading') {
    modelAvailableStructureIds.value = []
    isolated.value = false
  }
}
function onModelLoaded(structureIds) {
  modelAvailableStructureIds.value = structureIds
  modelLoadStatus.value = 'ready'
}
async function toggleFullscreen() {
  if (!viewport.value) return
  if (document.fullscreenElement) await document.exitFullscreen()
  else await viewport.value.requestFullscreen?.()
}
function onKeydown(event) {
  if (!activeImage.value || event.target instanceof HTMLInputElement) return
  if (event.key === 'Escape') closeImage()
  if (event.key === 'ArrowLeft') stepImage(-1)
  if (event.key === 'ArrowRight') stepImage(1)
}

loadImages()
watch(searchQuery, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    imageErrors.value = new Set()
    library.loadFirstPage(searchQuery.value, { force: true })
  }, 250)
})
watch([hasMoreImages, loadingImages], observeLoadMore)
watch(activeImage, (image) => {
  if (image) window.addEventListener('keydown', onKeydown)
  else window.removeEventListener('keydown', onKeydown)
})
onActivated(() => {
  libraryActive = true
  nextTick(() => {
    const scrollContainer = getScrollContainer()
    if (scrollContainer === window) window.scrollTo({ top: library.scrollY, behavior: 'auto' })
    else scrollContainer.scrollTop = library.scrollY
  })
  library.refreshIfExpired()
  if (waitForScrollBeforeLoadingMore) nextTick(() => getScrollContainer().addEventListener('scroll', resumeInfiniteScrollAfterUserScroll, { passive: true }))
  else observeLoadMore()
  if (activeImage.value) window.addEventListener('keydown', onKeydown)
})
onDeactivated(() => {
  libraryActive = false
  waitForScrollBeforeLoadingMore = true
  const scrollContainer = getScrollContainer()
  library.scrollY = scrollContainer === window ? window.scrollY : scrollContainer.scrollTop
  loadMoreObserver?.disconnect()
  scrollContainer.removeEventListener('scroll', resumeInfiniteScrollAfterUserScroll)
  window.removeEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  loadMoreObserver?.disconnect()
  getScrollContainer().removeEventListener('scroll', resumeInfiniteScrollAfterUserScroll)
  window.removeEventListener('keydown', onKeydown)
})
onMounted(observeLoadMore)
</script>

<template>
  <section class="anatomy-image-library">
    <div class="image-library-heading">
      <div>
        <h2>All Anatomy Models</h2>
        <p>{{ totalImageCount.toLocaleString() }} models available</p>
      </div>
    </div>

    <div class="library-browse-bar">
      <label class="image-library-search">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.2" />
          <path d="m15.5 15.5 4.2 4.2" />
        </svg>
        <input v-model="searchQuery" type="search" :aria-label="copy.search" :placeholder="copy.searchPlaceholder">
      </label>
      <nav class="image-system-tabs" aria-label="Filter anatomy models by body system">
        <button :class="{ active: !activeSystemId }" :aria-pressed="!activeSystemId" @click="activeSystemId = ''">All
          Models</button>
        <button v-for="system in systems" :key="system.id" :class="{ active: activeSystemId === system.id }"
          :aria-pressed="activeSystemId === system.id" @click="activeSystemId = system.id">{{ systemName(system.id)
          }}</button>
      </nav>
      <div class="library-display-tools">
        <button class="sort-button" :aria-pressed="alphabetical" @click="alphabetical = !alphabetical"><svg
            viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 4v16m0-16L5 7m3-3 3 3m5 13V4m0 16 3-3m-3 3-3-3" />
          </svg>{{ alphabetical ? 'A–Z' : 'Sort by' }}</button>
        <div class="layout-toggle" role="group" aria-label="Card layout">
          <button :class="{ active: !compactList }" :aria-pressed="!compactList" aria-label="Grid view"
            @click="compactList = false"><svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="4" y="4" width="6" height="6" rx="1" />
              <rect x="14" y="4" width="6" height="6" rx="1" />
              <rect x="4" y="14" width="6" height="6" rx="1" />
              <rect x="14" y="14" width="6" height="6" rx="1" />
            </svg></button>
          <button :class="{ active: compactList }" :aria-pressed="compactList" aria-label="Compact view"
            @click="compactList = true"><svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
            </svg></button>
        </div>
      </div>
    </div>

    <p v-if="!loadingImages && !orderedImages.length" class="image-library-message">{{ copy.noResults }}</p>
    <div v-else-if="loadingImages && !images.length" class="anatomy-image-grid image-loading-grid" role="status"
      :aria-label="copy.loading">
      <div v-for="placeholder in 8" :key="placeholder" class="image-loading-card" aria-hidden="true">
        <span class="image-loading-preview"></span>
        <span class="image-loading-line"></span>
        <span class="image-loading-line short"></span>
      </div>
    </div>
    <div v-else class="anatomy-image-grid" :class="{ 'compact-list': compactList }">
      <article v-for="image in orderedImages" :key="image.imageId" class="anatomy-image-card">
        <button class="image-card-main" type="button" :aria-label="`Open ${image.title} details`"
          @click="openImage(image)">
          <span class="image-card-preview">
            <img :src="image.imagePath" :alt="image.description" loading="lazy" decoding="async"
              @error="markImageError(image)">
            <span class="image-card-open">Open details <b aria-hidden="true">↗</b></span>
          </span>
          <span class="image-card-caption">
            <strong>{{ image.title }}</strong>
            <small><span class="card-system-tag">{{ systemName(image.systemId) }}</span> · {{ image.anatomicalView ||
              (image.view ? `${image.view} view` : 'Anatomical view not specified') }} · {{ image.attribution }}</small>
            <span class="image-card-description">{{ image.description }}</span>
          </span>
        </button>
        <button class="image-favorite-button" type="button" :class="{ saved: auth.hasFavorite('image', image.imageId) }"
          :aria-pressed="auth.hasFavorite('image', image.imageId)"
          :aria-label="auth.hasFavorite('image', image.imageId) ? `Remove ${image.title} from saved images` : `Save ${image.title}`"
          :title="auth.hasFavorite('image', image.imageId) ? 'Remove saved image' : 'Save image'"
          @click.stop="auth.toggleFavorite('image', image.imageId)">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.8 8.7c0 5.3-8.8 11-8.8 11s-8.8-5.7-8.8-11a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z" />
          </svg>
        </button>
      </article>
      <div v-for="placeholder in (loadingImages ? 4 : 0)" :key="`loading-${placeholder}`" class="image-loading-card"
        aria-hidden="true">
        <span class="image-loading-preview"></span>
        <span class="image-loading-line"></span>
        <span class="image-loading-line short"></span>
      </div>
    </div>
    <div v-if="hasMoreImages || loadingImages" ref="loadMoreSentinel" class="image-load-more-sentinel" role="status"
      aria-live="polite">
      <span v-if="loadingImages && images.length">{{ copy.loading }}</span>
    </div>

    <Teleport to="body">
      <div v-if="activeImage" class="anatomy-image-viewer-backdrop" @click.self="closeImage">
        <section ref="viewport" class="anatomy-image-viewer" role="dialog" aria-modal="true"
          :aria-label="activeImage.title">
          <header class="image-viewer-header">
            <div>
              <span>{{ systemName(activeImage.systemId) }} system · {{ currentIndex + 1 }} / {{ visibleImages.length
                }}</span>
              <h2>{{ activeImage.title }}</h2>
            </div>
            <button class="viewer-close" :aria-label="copy.close" @click="closeImage">×</button>
          </header>

          <div class="anatomy-image-viewer-body">
            <section class="image-detail-left" aria-label="Image and anatomy explanation">
              <div class="anatomy-image-stage">
                <img :src="activeImage.imagePath" :alt="activeImage.description"
                  :style="{ transform: `scale(${zoom})` }" @error="markImageError(activeImage)">
              </div>
              <div class="anatomy-image-explanation">
                <div class="detail-section">
                  <h3>Description</h3>
                  <p>{{ activeImage.description }}</p>
                </div>
                <div v-if="activeImage.function" class="detail-section">
                  <h3>Function</h3>
                  <p>{{ activeImage.function }}</p>
                </div>
                <div v-if="activeImage.location" class="detail-section">
                  <h3>Anatomical location</h3>
                  <p>{{ activeImage.location }}</p>
                </div>
                <div v-if="activeImage.relatedStructureIds?.length" class="detail-section">
                  <h3>Related structures</h3>
                  <div class="related-structure-list"><span v-for="key in activeImage.relatedStructureIds" :key="key">{{
                    anatomyByKey[key]?.label ?? key }}</span></div>
                </div>
                <div class="detail-section">
                  <h3>Image annotations</h3>
                  <ol v-if="activeImage.annotations?.length" class="annotation-list">
                    <li v-for="annotation in activeImage.annotations" :key="annotation.id"><strong>{{ annotation.label
                        }}</strong><span>{{ annotation.description }}</span></li>
                  </ol>
                  <p v-else class="annotation-note">No verified label coordinates are attached to this image, so no
                    arrows or hotspots are drawn.</p>
                </div>
                <div class="detail-section">
                  <h3>Image source</h3>
                  <dl class="image-source-list">
                    <dt>{{ copy.source }}</dt>
                    <dd><a v-if="activeImage.sourceUrl" :href="activeImage.sourceUrl" target="_blank"
                        rel="noreferrer">{{ activeImage.sourceWebsite }}</a><span v-else>{{ activeImage.sourceWebsite
                        }}</span></dd>
                    <dt>{{ copy.creator }}</dt>
                    <dd>{{ activeImage.attribution }}</dd>
                    <dt>{{ copy.license }}</dt>
                    <dd><a :href="activeImage.licenseUrl" target="_blank" rel="noreferrer">{{ activeImage.license }}</a>
                    </dd>
                  </dl>
                </div>
                <div v-if="activeImage.referenceSources?.length" class="detail-section">
                  <h3>Medical reference</h3>
                  <a v-for="source in activeImage.referenceSources" :key="source.url" :href="source.url" target="_blank"
                    rel="noreferrer">{{ source.title }}</a>
                </div>
              </div>
            </section>

            <section class="image-detail-right" aria-label="3D position in the body">
              <div class="position-heading">
                <div><span class="position-kicker">YOUR LOCAL MODEL</span>
                  <h3>Position in the body</h3>
                </div>
                <div class="model-sex-toggle" aria-label="Choose model">
                  <button :class="{ active: modelSex === 'male' }" @click="modelSex = 'male'">Male</button>
                  <button :class="{ active: modelSex === 'female' }" @click="modelSex = 'female'">Female</button>
                </div>
                <span v-if="modelLoadStatus === 'loading'" class="mapping-badge">Loading model</span>
                <span v-else-if="availableMappedStructureIds.length" class="mapping-badge">{{ activeMappingLevel ===
                  'system-overview' ? `System overview · ${availableMappedStructureIds.length} parts` :
                  `${availableMappedStructureIds.length} mapped structures` }}</span>
                <span v-else class="mapping-badge mapping-badge-unmapped">Choose a structure</span>
              </div>
              <AnatomyPositionViewer class="position-model" :model-url="`/models/anatomy/anatomy-${modelSex}.glb`"
                :structure-ids="mappedStructureIds" :highlight-ids="highlightedStructureIds"
                :interactive-ids="allStructureIds" :focus-id="focusedStructureId" :isolated="isolated"
                :ghost-unrelated="availableMappedStructureIds.length > 0" @select="selectStructurePhoto"
                @status="onModelStatus" @loaded="onModelLoaded" />
              <template v-if="modelLoadStatus === 'ready' && availableMappedStructureIds.length">
                <div class="position-controls">
                  <button :class="{ active: isolated }" @click="isolated = true">Isolate highlighted parts</button>
                  <button :class="{ active: !isolated }" @click="isolated = false">Restore full body</button>
                </div>
                <div class="mapped-structure-panel">
                  <span class="mapped-structure-label">Mapped structures</span>
                  <div class="mapped-structure-list">
                    <button v-for="key in availableMappedStructureIds" :key="key"
                      :class="{ active: focusedStructureId === key }" @click="focusMappedStructure(key)">{{
                      anatomyByKey[key].label }}</button>
                  </div>
                  <p v-if="focusedStructure">Focused: {{ focusedStructure.label }}</p>
                  <p v-if="activeMappingLevel === 'system-overview'">This is a system overview. Select a mesh to focus
                    its exact position in the model.</p>
                  <p v-else>Click any visible model part to open its matching reference photo.</p>
                  <p v-if="activeImage.mappingNote" class="mapping-note">{{ activeImage.mappingNote }}</p>
                </div>
              </template>
              <div v-else-if="modelLoadStatus === 'ready' && mappedStructureIds.length"
                class="unmapped-position unmapped-instructions">
                <h3>This mapping is not in the {{ modelSex }} model</h3>
                <p>Switch model type to view and select these structures.</p>
              </div>
              <div v-else-if="modelLoadStatus === 'ready'" class="unmapped-position unmapped-instructions">
                <h3>Select a structure in the 3D model</h3>
                <p>Click a mesh to open its matching gallery photo. The image and selected position update together.</p>
              </div>
            </section>
          </div>

          <footer class="image-viewer-footer">
            <button :aria-label="copy.previous" @click="stepImage(-1)">‹ Previous</button>
            <span class="footer-spacer"></span>
            <button aria-label="Zoom out" @click="setZoom(-0.25)">−</button>
            <button aria-label="Zoom in" @click="setZoom(0.25)">+</button>
            <button aria-label="Reset image zoom" @click="zoom = 1">1:1</button>
            <button aria-label="Fullscreen" @click="toggleFullscreen">⛶</button>
            <span class="footer-spacer"></span>
            <button :aria-label="copy.next" @click="stepImage(1)">Next ›</button>
          </footer>
        </section>
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.anatomy-image-library {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 4px 0 24px
}

.image-library-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px
}

.image-library-heading h2 {
  margin: 0;
  color: #243c5a;
  font-size: 22px;
  font-weight: 850
}

.image-library-heading p {
  margin: 4px 0 0;
  color: #718198;
  font-size: 12px;
  font-weight: 700
}

.image-library-badge {
  padding: 6px 10px;
  border: 1px solid #d5e5f6;
  border-radius: 999px;
  background: #f2f7fd;
  color: #35689d;
  font-size: 10px;
  font-weight: 850;
  white-space: nowrap
}

.image-library-search {
  display: flex;
  max-width: 560px;
  min-height: 42px;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  border: 1px solid #dbe4ee;
  border-radius: 10px;
  background: #fff;
  color: #6d8097
}

.image-library-search>span {
  font-size: 22px;
  line-height: 1
}

.image-library-search input {
  width: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  color: #293d57;
  font-size: 13px
}

.image-library-search input::placeholder {
  color: #91a0b2
}

.image-library-search kbd {
  padding: 2px 6px;
  border: 1px solid #dce4ed;
  border-radius: 5px;
  background: #f7f9fc;
  color: #7a8b9f;
  font-size: 10px
}

.image-system-tabs {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  padding: 1px 1px 7px;
  scrollbar-width: thin
}

.image-system-tabs button {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 7px;
  padding: 8px 11px;
  border: 1px solid #d9e1e9;
  border-radius: 8px;
  background: #fff;
  color: #435267;
  font-size: 11px;
  font-weight: 650
}

.image-system-tabs button.active {
  border-color: #3978e9;
  background: #3978e9;
  color: #fff;
  box-shadow: 0 3px 8px #3978e92b
}

.system-tab-icon {
  display: grid;
  width: 19px;
  height: 19px;
  flex: none;
  place-items: center;
  border: 1px solid currentColor;
  border-radius: 6px;
  font-size: 8px;
  font-weight: 850;
  line-height: 1
}

.image-library-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 2px 0 0;
  color: #344c68;
  font-size: 13px
}

.image-library-summary strong {
  font-weight: 850;
  text-transform: capitalize
}

.image-library-summary span {
  padding: 3px 8px;
  border: 1px solid #e1e7ee;
  border-radius: 999px;
  background: #f7f9fb;
  color: #7b8ca1;
  font-size: 10px
}

.image-library-message {
  margin: 0;
  padding: 18px;
  border: 1px dashed #d4dde7;
  border-radius: 10px;
  color: #718198;
  font-size: 12px;
  line-height: 1.55
}

.anatomy-image-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px
}

.anatomy-image-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
  border: 1px solid #dce3ea;
  border-radius: 11px;
  background: #fff;
  color: #26374b;
  text-align: left;
  box-shadow: 0 2px 5px #2035520a;
  transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease;
  cursor: pointer
}

.anatomy-image-card:hover {
  transform: translateY(-2px);
  border-color: #b8cbe1;
  box-shadow: 0 8px 20px #20355216
}

.image-card-preview {
  position: relative;
  display: grid;
  width: 100%;
  height: clamp(155px, 20vh, 225px);
  flex: none;
  place-items: center;
  overflow: hidden;
  border-bottom: 1px solid #e8edf2;
  background: #f4f7fa
}

.image-card-preview img {
  width: 100%;
  height: 100%;
  padding: 8px;
  object-fit: contain
}

.image-card-open {
  position: absolute;
  right: 9px;
  bottom: 9px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 9px;
  border: 1px solid #d8e0e9;
  border-radius: 7px;
  background: #ffffffed;
  color: #344b65;
  font-size: 10px;
  font-weight: 750;
  opacity: 0;
  transform: translateY(3px);
  transition: opacity .15s ease, transform .15s ease
}

.anatomy-image-card:hover .image-card-open,
.anatomy-image-card:focus-visible .image-card-open {
  opacity: 1;
  transform: none
}

.image-card-caption {
  display: block;
  min-height: 102px;
  padding: 10px
}

.image-card-caption strong {
  display: block;
  overflow: hidden;
  color: #2d3d52;
  font-size: 12px;
  font-weight: 800;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap
}

.image-card-caption small {
  display: block;
  overflow: hidden;
  margin-top: 5px;
  color: #7b8795;
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap
}

.image-card-description {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 7px;
  color: #61738a;
  font-size: 10px;
  line-height: 1.45;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical
}

.anatomy-image-viewer-backdrop {
  position: fixed;
  z-index: 5000;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(10, 18, 28, .76);
  backdrop-filter: blur(5px)
}

.anatomy-image-viewer {
  display: flex;
  width: min(1500px, 98vw);
  height: min(930px, 96vh);
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #d4dce7;
  border-radius: 16px;
  background: #f7f9fc;
  color: #253b57;
  box-shadow: 0 28px 90px #07111d80
}

.image-viewer-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  padding: 14px 20px;
  border-bottom: 1px solid #e0e6ed;
  background: #fff
}

.image-viewer-header>div {
  min-width: 0
}

.image-viewer-header span {
  color: #6280a1;
  font-size: 10px;
  font-weight: 750
}

.image-viewer-header h2 {
  overflow: hidden;
  margin: 3px 0 0;
  font-size: 18px;
  font-weight: 850;
  text-overflow: ellipsis;
  white-space: nowrap
}

.viewer-close {
  width: 36px;
  height: 36px;
  flex: none;
  border: 1px solid #dce4ed;
  border-radius: 9px;
  background: #f7f9fc;
  color: #52677f;
  font-size: 24px;
  line-height: 1;
  cursor: pointer
}

.anatomy-image-viewer-body {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: minmax(0, 1.03fr) minmax(0, .97fr)
}

.image-detail-left {
  display: flex;
  min-height: 0;
  flex-direction: column;
  overflow: auto;
  border-right: 1px solid #e0e6ed;
  background: #fff
}

.anatomy-image-stage {
  display: grid;
  min-height: 250px;
  height: 42%;
  flex: none;
  place-items: center;
  overflow: auto;
  background: #e8edf3
}

.anatomy-image-stage img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transition: transform .18s ease
}

.anatomy-image-explanation {
  display: flex;
  flex-direction: column;
  gap: 15px;
  padding: 18px 21px 24px
}

.detail-section h3 {
  margin: 0 0 7px;
  color: #334b68;
  font-size: 12px;
  font-weight: 850
}

.detail-section p {
  margin: 0;
  color: #596d86;
  font-size: 12px;
  line-height: 1.6
}

.annotation-note {
  padding: 9px 10px;
  border: 1px dashed #d8e1eb;
  border-radius: 8px;
  background: #f8fafc;
  color: #718198 !important;
  font-size: 10px !important
}

.annotation-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding-left: 19px;
  color: #455b76;
  font-size: 11px
}

.annotation-list li span {
  display: block;
  margin-top: 3px;
  line-height: 1.45
}

.related-structure-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px
}

.related-structure-list span {
  padding: 5px 8px;
  border: 1px solid #dce5ef;
  border-radius: 999px;
  background: #f6f9fc;
  color: #4d637d;
  font-size: 10px
}

.image-source-list {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr);
  gap: 7px 9px;
  margin: 0;
  font-size: 10px;
  line-height: 1.45
}

.image-source-list dt {
  color: #7b8ca1;
  font-weight: 800
}

.image-source-list dd {
  overflow-wrap: anywhere;
  margin: 0;
  color: #455b76
}

.detail-section a {
  color: #2567b5
}

.image-detail-right {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  background: #f5f8fb
}

.position-heading {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 10px
}

.position-heading h3 {
  margin: 2px 0 0;
  color: #2c4562;
  font-size: 15px;
  font-weight: 850
}

.position-kicker {
  color: #6e86a1;
  font-size: 9px;
  font-weight: 850;
  letter-spacing: .12em
}

.mapping-badge {
  padding: 5px 8px;
  border: 1px solid #b9d3ef;
  border-radius: 999px;
  background: #e9f3ff;
  color: #2a65a3;
  font-size: 9px;
  font-weight: 800
}

.position-model {
  min-height: 250px;
  flex: 1
}

.position-controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px
}

.position-controls button,
.mapped-structure-list button {
  min-height: 34px;
  padding: 7px 9px;
  border: 1px solid #d4dfeb;
  border-radius: 8px;
  background: #fff;
  color: #425a76;
  font-size: 10px;
  font-weight: 750;
  cursor: pointer
}

.position-controls button.active,
.mapped-structure-list button.active {
  border-color: #4384d3;
  background: #e8f2ff;
  color: #245e9f
}

.mapped-structure-panel {
  padding: 10px;
  border: 1px solid #dce5ef;
  border-radius: 10px;
  background: #fff
}

.mapped-structure-label {
  display: block;
  margin-bottom: 7px;
  color: #70839a;
  font-size: 9px;
  font-weight: 850;
  text-transform: uppercase;
  letter-spacing: .06em
}

.mapped-structure-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px
}

.mapped-structure-list button {
  min-height: 30px;
  padding: 6px 8px
}

.mapped-structure-panel p {
  margin: 7px 0 0;
  color: #718198;
  font-size: 9px;
  line-height: 1.45
}

.unmapped-position {
  display: flex;
  min-height: 0;
  flex: 1;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  padding: 22px;
  border: 1px dashed #cad7e5;
  border-radius: 12px;
  background: #f9fbfd;
  text-align: center
}

.unmapped-icon {
  display: grid;
  width: 54px;
  height: 54px;
  place-items: center;
  border: 1px solid #c6d9ed;
  border-radius: 16px;
  background: #e9f3ff;
  color: #326ca7;
  font-size: 16px;
  font-weight: 900
}

.unmapped-position h3 {
  margin: 14px 0 6px;
  color: #334b68;
  font-size: 15px
}

.unmapped-position p {
  max-width: 330px;
  margin: 0;
  color: #718198;
  font-size: 11px;
  line-height: 1.55
}

.image-viewer-footer {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 9px 14px;
  border-top: 1px solid #e0e6ed;
  background: #fff
}

.image-viewer-footer button {
  min-width: 36px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid #dce4ed;
  border-radius: 8px;
  background: #f8fafc;
  color: #425d7c;
  font-size: 12px;
  font-weight: 750;
  cursor: pointer
}

.image-viewer-footer button:hover,
.viewer-close:hover {
  border-color: #9cb8d7;
  background: #edf4fc
}

.footer-spacer {
  flex: 1
}

html[data-theme="dark"] .anatomy-image-library {
  color: #dce6f1
}

html[data-theme="dark"] .image-library-heading h2,
html[data-theme="dark"] .position-heading h3 {
  color: #e1eaf5
}

html[data-theme="dark"] .image-library-heading p,
html[data-theme="dark"] .image-library-message {
  color: #aebdd0
}

html[data-theme="dark"] .image-library-search,
html[data-theme="dark"] .image-library-summary span,
html[data-theme="dark"] .image-system-tabs button,
html[data-theme="dark"] .anatomy-image-card {
  border-color: #344456;
  background: #1c2835;
  color: #dce6f1
}

html[data-theme="dark"] .image-library-search input {
  color: #e1eaf5
}

html[data-theme="dark"] .image-library-search kbd,
html[data-theme="dark"] .image-card-preview {
  border-color: #344456;
  background: #202c3a
}

html[data-theme="dark"] .image-library-badge {
  border-color: #344456;
  background: #202c3a;
  color: #b9d8fa
}

html[data-theme="dark"] .image-system-tabs button.active {
  border-color: #5688df;
  background: #3978e9;
  color: #fff
}

html[data-theme="dark"] .image-library-summary {
  color: #dce6f1
}

html[data-theme="dark"] .image-card-caption strong {
  color: #e1eaf5
}

html[data-theme="dark"] .image-card-caption small,
html[data-theme="dark"] .image-card-description {
  color: #aebdd0
}

html[data-theme="dark"] .image-card-open,
html[data-theme="dark"] .image-viewer-footer button,
html[data-theme="dark"] .viewer-close {
  border-color: #40546a;
  background: #202c3a;
  color: #dce6f1
}

html[data-theme="dark"] .anatomy-image-viewer {
  border-color: #354456;
  background: #17212d;
  color: #e1eaf5
}

html[data-theme="dark"] .image-viewer-header,
html[data-theme="dark"] .image-viewer-footer,
html[data-theme="dark"] .image-detail-left {
  border-color: #354456;
  background: #17212d
}

html[data-theme="dark"] .image-viewer-header h2,
html[data-theme="dark"] .detail-section h3,
html[data-theme="dark"] .unmapped-position h3 {
  color: #e1eaf5
}

html[data-theme="dark"] .image-viewer-header span,
html[data-theme="dark"] .detail-section p,
html[data-theme="dark"] .image-source-list dd {
  color: #b9c6d5
}

html[data-theme="dark"] .anatomy-image-stage {
  background: #111923
}

html[data-theme="dark"] .image-detail-right {
  background: #111923
}

html[data-theme="dark"] .annotation-note,
html[data-theme="dark"] .mapped-structure-panel,
html[data-theme="dark"] .unmapped-position,
html[data-theme="dark"] .position-controls button,
html[data-theme="dark"] .mapped-structure-list button {
  border-color: #344456;
  background: #1c2835;
  color: #dce6f1
}

html[data-theme="dark"] .mapped-structure-list button.active,
html[data-theme="dark"] .position-controls button.active {
  border-color: #5688df;
  background: #29425c;
  color: #d8eaff
}

html[data-theme="dark"] .mapped-structure-label,
html[data-theme="dark"] .mapped-structure-panel p,
html[data-theme="dark"] .annotation-note {
  color: #aebdd0 !important
}

html[data-theme="dark"] .related-structure-list span {
  border-color: #344456;
  background: #202c3a;
  color: #c4d1df
}

html[data-theme="dark"] .detail-section a {
  color: #9dc8ff
}

@media(max-width:1050px) {
  .anatomy-image-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr))
  }

  .anatomy-image-viewer {
    width: 98vw;
    height: 96vh
  }

  .anatomy-image-viewer-body {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)
  }
}

@media(max-width:760px) {
  .anatomy-image-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px
  }

  .anatomy-image-viewer-backdrop {
    padding: 5px
  }

  .anatomy-image-viewer {
    width: 100%;
    height: 98vh;
    border-radius: 12px
  }

  .anatomy-image-viewer-body {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(520px, 1fr) minmax(430px, .9fr);
    overflow: auto
  }

  .image-detail-left {
    border-right: 0;
    border-bottom: 1px solid #e0e6ed
  }

  .anatomy-image-stage {
    height: 300px;
    min-height: 230px
  }

  .image-detail-right {
    min-height: 420px
  }

  .image-viewer-footer {
    gap: 4px;
    padding: 7px
  }

  .image-viewer-footer button {
    min-width: 32px;
    padding: 0 7px;
    font-size: 10px
  }
}

@media(max-width:480px) {
  .anatomy-image-grid {
    grid-template-columns: 1fr
  }

  .image-card-preview {
    height: 185px
  }

  .image-card-caption {
    min-height: 0
  }

  .image-library-heading h2 {
    font-size: 19px
  }

  .image-library-search {
    max-width: none
  }

  .anatomy-image-viewer-body {
    grid-template-rows: minmax(500px, 1fr) minmax(420px, .9fr)
  }

  .image-detail-right {
    padding: 10px
  }

  .image-viewer-footer .footer-spacer {
    display: none
  }

  .image-viewer-footer {
    flex-wrap: wrap
  }

  .image-viewer-footer button:first-child,
  .image-viewer-footer button:last-child {
    flex: 1
  }
}

.card-system-tag {
  color: #426e9e;
  font-weight: 850
}

.model-sex-toggle {
  display: flex;
  flex: none;
  gap: 3px;
  padding: 3px;
  border: 1px solid #d8e2ed;
  border-radius: 9px;
  background: #fff
}

.model-sex-toggle button {
  padding: 5px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #60758e;
  font-size: 9px;
  font-weight: 800;
  cursor: pointer
}

.model-sex-toggle button.active {
  background: #3978e9;
  color: #fff
}

.mapping-badge-unmapped {
  border-color: #d7e0ea;
  background: #fff;
  color: #637890
}

.mapping-note {
  padding: 7px 8px;
  border-left: 2px solid #b58129;
  background: #fff8e6;
  color: #73531c !important
}

html[data-theme="dark"] .card-system-tag {
  color: #9dc8ff
}

html[data-theme="dark"] .model-sex-toggle {
  border-color: #40546a;
  background: #1c2835
}

html[data-theme="dark"] .model-sex-toggle button {
  color: #c5d2e0
}

html[data-theme="dark"] .model-sex-toggle button.active {
  background: #3978e9;
  color: #fff
}

html[data-theme="dark"] .mapping-badge-unmapped {
  border-color: #40546a;
  background: #202c3a;
  color: #c5d2e0
}

html[data-theme="dark"] .mapping-note {
  border-color: #c9a355;
  background: #392f1d;
  color: #e4c889 !important
}

.image-detail-right {
  overflow: auto
}

.mapped-structure-panel {
  max-height: 180px;
  overflow: auto
}

.position-heading {
  flex-wrap: wrap
}

@media(max-width:760px) {
  .model-sex-toggle {
    margin-left: auto
  }

  .position-heading .mapping-badge {
    margin-left: auto
  }
}
</style>
<style scoped>

.image-load-more-sentinel {
  display: flex;
  min-height: 24px;
  align-items: center;
  justify-content: center;
  color: #718198;
  font-size: 11px
}

.image-loading-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 9px;
  overflow: hidden;
  padding: 0 0 12px;
  border: 1px solid #dce3ea;
  border-radius: 11px;
  background: #fff
}

.image-loading-preview,
.image-loading-line {
  display: block;
  background: linear-gradient(100deg, #edf1f5 25%, #f7f9fb 42%, #edf1f5 60%);
  background-size: 200% 100%;
  animation: image-loading-shimmer 1.25s linear infinite
}

.image-loading-preview {
  width: 100%;
  height: clamp(155px, 20vh, 225px)
}

.image-loading-line {
  width: 78%;
  height: 10px;
  margin: 2px 10px 0;
  border-radius: 6px
}

.image-loading-line.short {
  width: 52%;
  margin-top: 0
}

@keyframes image-loading-shimmer {
  to {
    background-position-x: -200%
  }
}

html[data-theme="dark"] .image-loading-card {
  border-color: #344456;
  background: #1c2835
}

html[data-theme="dark"] .image-loading-preview,
html[data-theme="dark"] .image-loading-line {
  background: linear-gradient(100deg, #263442 25%, #344454 42%, #263442 60%);
  background-size: 200% 100%
}

html[data-theme="dark"] .image-load-more-sentinel {
  color: #aebdd0
}

.anatomy-image-card {
  position: relative;
  cursor: default
}

.image-card-main {
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer
}

.image-favorite-button {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
  display: grid;
  width: 35px;
  height: 35px;
  place-items: center;
  border: 1px solid #d5dde7;
  border-radius: 50%;
  background: #ffffffed;
  color: #68798d;
  box-shadow: 0 2px 8px #1d2d4018;
  cursor: pointer
}

.image-favorite-button svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round
}

.image-favorite-button:hover {
  border-color: #e5a1ae;
  color: #c74460
}

.image-favorite-button.saved {
  border-color: #e7a7b3;
  background: #fff5f7;
  color: #c74460
}

.image-favorite-button.saved svg {
  fill: #d34b68
}

.image-card-main:focus-visible,
.image-favorite-button:focus-visible {
  outline: 3px solid #93bdf2;
  outline-offset: 2px
}

html[data-theme="dark"] .image-favorite-button {
  border-color: #40546a;
  background: #1c2835;
  color: #c2d0e0
}

html[data-theme="dark"] .image-favorite-button.saved {
  border-color: #9d5366;
  background: #3a2630;
  color: #ff9eaf
}
</style>
