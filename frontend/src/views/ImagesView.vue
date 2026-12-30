<script setup>
defineOptions({ name: 'ImagesView' })

import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import AnatomyImageLibrary from '../components/AnatomyImageLibrary.vue'
import SiteNavbar from '../components/SiteNavbar.vue'
import { useAnatomyImageLibraryStore } from '../stores/anatomyImageLibrary.js'

const router = useRouter()
const { locale } = useI18n()
const { searchQuery } = storeToRefs(useAnatomyImageLibraryStore())

function setLocale(value) {
  locale.value = value
  localStorage.setItem('anatomy-locale', value)
  document.documentElement.lang = value
}
function goExplore() { router.push('/dashboard') }
onMounted(() => {
  const savedLocale = localStorage.getItem('anatomy-locale')
  if (savedLocale && ['km', 'en', 'fr'].includes(savedLocale)) setLocale(savedLocale)
})
</script>

<template>
  <main class="images-page">
    <SiteNavbar @open="goExplore" />
    <section class="images-page-content">
      <label class="images-page-search">
        <span aria-hidden="true">⌕</span>
        <input v-model="searchQuery" type="search" aria-label="Search anatomy images"
          :placeholder="locale === 'fr' ? 'Nom, vue ou description…' : 'Search by name, view, or description…'">
        <kbd>/</kbd>
      </label>
      <AnatomyImageLibrary :language="locale" />
    </section>
  </main>
</template>

<style scoped>
.images-page {
  min-height: 100vh;
  background: #eef2f6;
  color: #203552;
  font-family: var(--font-sans)
}

.images-page-content {
  width: min(1380px, 100%);
  margin: 0 auto;
  padding: 34px clamp(16px, 4vw, 52px) 60px
}

.images-page :deep(.anatomy-image-library) {
  padding: 18px;
  border: 1px solid #dde5ee;
  border-radius: 15px;
  background: #fff;
  box-shadow: 0 14px 36px rgba(37, 61, 88, .06)
}

.images-page :deep(.image-library-heading h2) {
  font-size: 22px
}

.images-page :deep(.image-system-tabs) {
  flex-wrap: wrap;
  overflow: visible
}

.images-page :deep(.image-system-tabs button) {
  padding: 9px 12px;
  font-size: 11px
}

.images-page :deep(.anatomy-image-grid) {
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 13px
}

.images-page :deep(.anatomy-image-card img) {
  height: 190px
}

.images-page :deep(.anatomy-image-card strong) {
  padding: 10px 12px 3px;
  font-size: 12px
}

.images-page :deep(.anatomy-image-card small) {
  padding: 0 12px 11px;
  font-size: 10px
}

.images-page :deep(.image-library-structures) {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 7px
}

.images-page :deep(.image-library-structures h3),
.images-page :deep(.image-library-structures>p) {
  grid-column: 1/-1
}

.images-page :deep(.image-library-structures h3) {
  font-size: 14px
}

.images-page :deep(.image-library-structures>button) {
  min-height: 42px;
  font-size: 11px
}

html[data-theme="dark"] .images-page {
  background: #0E0E0E;
  color: #e5edf6
}

html[data-theme="dark"] .images-page :deep(.anatomy-image-library) {
  border-color: #344456;
  background: #0E0E0E
}

@media(max-width:680px) {
  .images-page-content {
    padding-top: 24px
  }

  .images-page :deep(.anatomy-image-grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr))
  }

  .images-page :deep(.anatomy-image-card img) {
    height: 145px
  }

  .images-page :deep(.image-library-structures) {
    grid-template-columns: 1fr 1fr
  }
}

@media(max-width:430px) {
  .images-page :deep(.anatomy-image-grid),
  .images-page :deep(.image-library-structures) {
    grid-template-columns: 1fr
  }

  .images-page :deep(.anatomy-image-card img) {
    height: 180px
  }
}

.images-page {
  min-height: 100dvh;
  overflow-x: hidden
}

.images-page-content {
  display: flex;
  width: 100%;
  height: 100dvh;
  min-height: 0;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 101px clamp(16px, 3.5vw, 52px) 16px;
  overflow-y: auto
}

.images-page-search {
  display: flex;
  width: min(560px, 100%);
  min-height: 42px;
  flex: none;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  border: 1px solid #dbe4ee;
  border-radius: 10px;
  background: #fff;
  color: #6d8097
}

.images-page-search>span {
  font-size: 22px;
  line-height: 1
}

.images-page-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #293d57;
  font-size: 13px
}

.images-page-search input::placeholder {
  color: #91a0b2
}

.images-page-search kbd {
  padding: 2px 6px;
  border: 1px solid #dce4ed;
  border-radius: 5px;
  background: #f7f9fc;
  color: #7a8b9f;
  font-size: 10px
}

.images-page :deep(.anatomy-image-library) {
  min-height: 0;
  flex: 1;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 15px 17px;
  border-radius: 14px;
  box-shadow: 0 8px 26px rgba(37, 61, 88, .06)
}

.images-page :deep(.image-library-heading) {
  display: none
}

.images-page :deep(.image-system-tabs) {
  flex: none;
  flex-wrap: nowrap;
  overflow-x: auto
}

.images-page :deep(.image-system-tabs button) {
  padding: 8px 11px;
  font-size: 11px
}

.images-page :deep(.anatomy-image-grid) {
  grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
  gap: 14px
}

.images-page :deep(.anatomy-image-card img) {
  height: clamp(170px, 24vh, 280px)
}

.images-page :deep(.anatomy-image-card strong) {
  padding: 10px 12px 3px;
  font-size: 12px
}

.images-page :deep(.anatomy-image-card small) {
  padding: 0 12px 11px;
  font-size: 10px
}

.images-page :deep(.image-library-structures) {
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 8px
}

.images-page :deep(.image-library-structures h3) {
  font-size: 14px
}

.images-page :deep(.image-library-structures>button) {
  min-height: 42px;
  font-size: 11px
}

@media(max-width:700px) {
  .images-page-content {
    height: 100dvh;
    padding: 82px 12px 12px;
    gap: 9px
  }

  .images-page :deep(.anatomy-image-library) {
    padding: 10px
  }

  .images-page :deep(.anatomy-image-card img) {
    height: clamp(125px, 19vh, 190px)
  }

  .images-page :deep(.anatomy-image-grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px
  }
}

@media(max-width:420px) {
  .images-page :deep(.anatomy-image-grid) {
    grid-template-columns: 1fr
  }

  .images-page :deep(.anatomy-image-card img) {
    height: 180px
  }

  .images-page :deep(.image-library-structures) {
    grid-template-columns: 1fr
  }
}

.images-page-search {
  display: none;
}

.images-page :deep(.site-navbar) {
  height: 62px;
  padding-inline: clamp(18px, 3.2vw, 46px);
}

.images-page-content {
  height: 100dvh;
  padding: 70px 0 0;
  gap: 0;
}

.images-page :deep(.anatomy-image-library) {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 14px clamp(16px, 3.2vw, 46px) 24px;
  border: 0;
  border-radius: 0;
  background: #fff;
  box-shadow: none;
}

.images-page :deep(.image-library-heading) {
  display: flex;
  align-items: baseline;
  justify-content: flex-start;
  gap: 8px;
  margin-bottom: 10px;
}

.images-page :deep(.image-library-heading h2) {
  color: #182230;
  font-size: 15px;
  font-weight: 750;
  letter-spacing: -.015em;
}

.images-page :deep(.image-library-heading p) {
  margin: 0;
  color: #788392;
  font-size: 11px;
  font-weight: 500;
}

.images-page :deep(.library-browse-bar) {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
}

.images-page :deep(.image-library-search) {
  width: min(390px, 32vw);
  max-width: none;
  min-height: 34px;
  flex: none;
  gap: 8px;
  padding: 0 10px;
  border-color: #dfe4e9;
  border-radius: 6px;
}

.images-page :deep(.image-library-search svg) {
  width: 15px;
  height: 15px;
  flex: none;
  fill: none;
  stroke: #778391;
  stroke-width: 1.7;
  stroke-linecap: round;
}

.images-page :deep(.image-library-search input) {
  font-size: 11px;
}

.images-page :deep(.image-library-search input::placeholder) {
  color: #87919d;
}

.images-page :deep(.image-system-tabs) {
  min-width: 0;
  flex: 1;
  gap: 6px;
  overflow-x: auto;
  padding: 0 1px 1px;
  scrollbar-width: none;
}

.images-page :deep(.image-system-tabs::-webkit-scrollbar) {
  display: none;
}

.images-page :deep(.image-system-tabs button) {
  min-height: 30px;
  padding: 0 10px;
  border-color: #e0e5ea;
  border-radius: 999px;
  color: #394452;
  font-size: 10px;
  font-weight: 550;
}

.images-page :deep(.image-system-tabs button.active) {
  border-color: #172334;
  background: #172334;
  color: #fff;
  box-shadow: none;
}

.images-page :deep(.library-display-tools) {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}

.images-page :deep(.sort-button),
.images-page :deep(.layout-toggle button) {
  display: inline-flex;
  height: 30px;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 0 9px;
  border: 1px solid #e0e5ea;
  border-radius: 6px;
  background: #fff;
  color: #364252;
  font-size: 10px;
}

.images-page :deep(.sort-button svg),
.images-page :deep(.layout-toggle svg) {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.images-page :deep(.layout-toggle) {
  display: flex;
  gap: 2px;
  padding: 2px;
  border: 1px solid #e0e5ea;
  border-radius: 6px;
}

.images-page :deep(.layout-toggle button) {
  width: 28px;
  height: 24px;
  padding: 0;
  border: 0;
}

.images-page :deep(.layout-toggle button.active) {
  background: #eef2f6;
  color: #172334;
}

.images-page :deep(.image-library-summary) {
  display: none;
}

.images-page :deep(.anatomy-image-grid) {
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 10px;
}

.images-page :deep(.anatomy-image-card) {
  border-color: #e0e5ea;
  border-radius: 7px;
  box-shadow: none;
}

.images-page :deep(.anatomy-image-card:hover) {
  transform: translateY(-1px);
  border-color: #b7c4d1;
  box-shadow: 0 3px 10px #17233412;
}

.images-page :deep(.image-card-preview) {
  display: flex;
  height: clamp(170px, 22vh, 210px);
  align-items: center;
  justify-content: center;
  border-bottom: 0;
  background: #eef1f4;
}

.images-page :deep(.image-card-preview img) {
  display: block;
  width: 100%;
  height: 100%;
  padding: 2px;
  object-fit: contain;
  object-position: center center;
  transform: scale(1.12);
}

.images-page :deep(.image-card-caption) {
  display: block;
  height: 64px;
  min-height: 64px;
  padding: 8px 9px;
}

.images-page :deep(.image-card-caption strong) {
  color: #202a36;
  font-size: 10px;
  font-weight: 700;
}

.images-page :deep(.image-card-caption small) {
  margin-top: 4px;
  color: #738091;
  font-size: 9px;
}

.images-page :deep(.image-card-description) {
  display: none;
}

.images-page :deep(.image-card-open) {
  right: 6px;
  bottom: 6px;
  border-radius: 5px;
  font-size: 9px;
}

.images-page :deep(.anatomy-image-grid.compact-list) {
  grid-template-columns: 1fr;
}

.images-page :deep(.anatomy-image-grid.compact-list .anatomy-image-card) {
  flex-direction: row;
  align-items: center;
}

.images-page :deep(.anatomy-image-grid.compact-list .image-card-preview) {
  width: 104px;
  height: 74px;
}

.images-page :deep(.anatomy-image-grid.compact-list .image-card-caption) {
  min-height: 0;
}

@media (max-width: 1050px) {
  .images-page :deep(.library-browse-bar) {
    flex-wrap: wrap;
  }

  .images-page :deep(.image-library-search) {
    width: min(390px, 45vw);
  }

  .images-page :deep(.image-system-tabs) {
    order: 3;
    flex-basis: 100%;
  }

  .images-page :deep(.anatomy-image-grid) {
    grid-template-columns: repeat(auto-fill, minmax(155px, 1fr));
  }
}

@media (max-width: 600px) {
  .images-page :deep(.site-navbar) {
    height: 60px;
  }

  .images-page-content {
    padding-top: 60px;
  }

  .images-page :deep(.anatomy-image-library) {
    padding: 12px;
  }

  .images-page :deep(.library-browse-bar) {
    gap: 9px;
  }

  .images-page :deep(.image-library-search) {
    width: 100%;
  }

  .images-page :deep(.image-system-tabs) {
    order: 0;
    flex-basis: 100%;
  }

  .images-page :deep(.library-display-tools) {
    margin-left: auto;
  }

  .images-page :deep(.anatomy-image-grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .images-page :deep(.image-card-preview) {
    height: 150px;
  }

  .images-page :deep(.image-card-caption) {
    height: 58px;
    min-height: 58px;
    padding: 7px;
  }
}
</style>
