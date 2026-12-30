<script setup>
defineProps({ locale: { type: String, required: true } })
</script>

<template>
  <svg v-if="locale === 'fr'" class="language-flag" viewBox="0 0 60 40" aria-hidden="true">
    <path fill="#002395" d="M0 0h20v40H0z" />
    <path fill="#fff" d="M20 0h20v40H20z" />
    <path fill="#ed2939" d="M40 0h20v40H40z" />
  </svg>
  <svg v-else-if="locale === 'en'" class="language-flag" viewBox="0 0 60 40" aria-hidden="true">
    <path fill="#012169" d="M0 0h60v40H0z" />
    <path fill="#fff" d="M0 0 6 0 60 34v6h-6L0 6zm54 0h6v6L6 40H0v-6z" />
    <path fill="#c8102e" d="M0 0 60 36v4L0 4zm60 0v4L0 40v-4z" />
    <path fill="#fff" d="M24 0h12v40H24zM0 14h60v12H0z" />
    <path fill="#c8102e" d="M27 0h6v40h-6zM0 17h60v6H0z" />
  </svg>
  <svg v-else class="language-flag" viewBox="0 0 60 40" aria-hidden="true">
    <path fill="#032ea1" d="M0 0h60v12H0z" />
    <path fill="#e00025" d="M0 12h60v16H0z" />
    <path fill="#032ea1" d="M0 28h60v12H0z" />
    <path fill="#fff" d="M11 29h38v3H11zm4-3 5-6 5 6v3H15zm8 0V16l7-7 7 7v13H23zm12 0 5-6 5 6v3H35z" />
  </svg>
</template>

<style scoped>
.language-flag {
  display: inline-block;
  flex: none;
  width: 18px;
  height: 12px;
  overflow: hidden;
  border: 1px solid rgba(23, 35, 63, .14);
  border-radius: 2px;
  vertical-align: middle;
}
</style>
