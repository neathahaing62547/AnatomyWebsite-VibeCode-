<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import SiteNavbar from '../components/SiteNavbar.vue'
const Organ3D = defineAsyncComponent(() => import('../components/Organ3D.vue'))
import { anatomyModels, getAnatomyModel } from '../components/modelCatalog.js'

const { t, locale } = useI18n()
const router = useRouter()
const active = ref('half-skin-half-muscle-figure')
const aboutSection = ref(null)
const aboutModelVisible = ref(false)
const aboutModel = ref('half-skin-half-muscle-figure')
const aboutModels = anatomyModels
let aboutObserver
const modelIcons = {
  'brain-cross-section': { src: '/landing/icons/brain.png', fallback: '🧠' },
  'heart-cross-section': { src: '/landing/icons/heart.png', fallback: '❤️' },
  uterus: { src: '/landing/icons/uterus.png', fallback: '⚕️' },
  liver: { src: '/landing/icons/liver.png', fallback: '🟤' },
  'heart-lungs': { src: '/landing/icons/lungs.png', fallback: '🫀' },
}

const copy = {
  en: {
    tagline: 'Streamlining medical collaboration for faster, more accurate patient outcomes.',
    choose: 'What you want to explore:',
    start: 'Explore now',
    rotate: '360° view · Interactive',
    selected: 'Selected model',
    model: 'Interactive 3D model · Central view',
    note: 'Educational models · Explore in 3D',
    aboutEyebrow: 'ABOUT ANATOMY 3D',
    aboutTitle: 'Explore the Human Body in 3D',
    aboutIntro: 'Anatomy 3D is an interactive human anatomy learning platform designed to make studying the human body easier, clearer, and more engaging.',
    aboutDetail: 'Explore the human body in realistic 3D, discover individual organs, examine anatomical systems, and understand how different structures work together.',
    aboutMissionTitle: 'Our Mission',
    aboutMission: 'To make human anatomy education more accessible through interactive 3D technology and multilingual learning.',
    aboutExploreTitle: 'What You Can Explore',
    aboutExploreItems: [
      '11 human body systems',
      'Realistic 3D organs and anatomical structures',
      'Interactive models with clickable details',
      'Exploded anatomy and individual structure exploration',
      'Detailed anatomical descriptions',
      'Khmer, English, and French languages',
    ],
    aboutVisionTitle: 'Our Vision',
    aboutVision: 'To create an engaging digital learning experience where everyone can explore and understand the complexity of the human body.',
    aboutMotto: 'Learn Anatomy. Explore in 3D. Understand Better.',
    aboutModelLabel: 'INTERACTIVE ANATOMY',
    aboutModelHint: 'DRAG TO ROTATE · INTERACTIVE 3D',
  },
  km: {
    tagline: 'ធ្វើឱ្យការសហការវេជ្ជសាស្ត្រកាន់តែងាយស្រួល សម្រាប់លទ្ធផលអ្នកជំងឺលឿន និងត្រឹមត្រូវជាងមុន។',
    choose: 'អ្វីដែលអ្នកចង់ស្វែងយល់:',
    start: 'ចាប់ផ្តើមស្វែងយល់',
    rotate: 'មើល 360° · អន្តរកម្ម',
    selected: 'ម៉ូដែលដែលបានជ្រើស',
    model: 'ម៉ូដែល 3D អន្តរកម្ម · ទិដ្ឋភាពកណ្ដាល',
    note: 'ម៉ូដែលសម្រាប់ការអប់រំ · ស្វែងយល់ជា 3D',
    aboutEyebrow: 'អំពី ANATOMY 3D',
    aboutTitle: 'ស្វែងយល់ពីរាងកាយមនុស្សជា 3D',
    aboutIntro: 'Anatomy 3D គឺជាវេទិកាសិក្សាកាយវិភាគវិទ្យាមនុស្សអន្តរកម្ម ដែលបង្កើតឡើងដើម្បីធ្វើឱ្យការសិក្សារាងកាយមនុស្សកាន់តែងាយស្រួល ច្បាស់លាស់ និងទាក់ទាញ។',
    aboutDetail: 'ស្វែងយល់ពីរាងកាយមនុស្សជា 3D បែបប្រាកដនិយម សិក្សាសរីរាង្គនីមួយៗ ពិនិត្យប្រព័ន្ធកាយវិភាគវិទ្យា និងយល់ពីរបៀបដែលរចនាសម្ព័ន្ធផ្សេងៗធ្វើការជាមួយគ្នា។',
    aboutMissionTitle: 'បេសកកម្មរបស់យើង',
    aboutMission: 'ធ្វើឱ្យការអប់រំកាយវិភាគវិទ្យាមនុស្សកាន់តែងាយស្រួល តាមរយៈបច្ចេកវិទ្យា 3D អន្តរកម្ម និងការសិក្សាច្រើនភាសា។',
    aboutExploreTitle: 'អ្វីដែលអ្នកអាចស្វែងយល់',
    aboutExploreItems: [
      'ប្រព័ន្ធរាងកាយមនុស្ស ១១',
      'សរីរាង្គ 3D និងរចនាសម្ព័ន្ធកាយវិភាគវិទ្យាបែបប្រាកដនិយម',
      'ម៉ូដែលអន្តរកម្មដែលអាចចុចមើលព័ត៌មានលម្អិត',
      'ការពិនិត្យកាយវិភាគវិទ្យាបែបបំបែក និងរចនាសម្ព័ន្ធនីមួយៗ',
      'ការពិពណ៌នាកាយវិភាគវិទ្យាលម្អិត',
      'ភាសាខ្មែរ អង់គ្លេស និងបារាំង',
    ],
    aboutVisionTitle: 'ចក្ខុវិស័យរបស់យើង',
    aboutVision: 'បង្កើតបទពិសោធន៍សិក្សាឌីជីថលដ៏ទាក់ទាញ ដែលមនុស្សគ្រប់គ្នាអាចស្វែងយល់ និងយល់ពីភាពស្មុគស្មាញនៃរាងកាយមនុស្ស។',
    aboutMotto: 'រៀនកាយវិភាគវិទ្យា។ ស្វែងយល់ជា 3D។ យល់កាន់តែច្បាស់។',
    aboutModelLabel: 'កាយវិភាគវិទ្យាអន្តរកម្ម',
    aboutModelHint: 'អូសដើម្បីបង្វិល · 3D អន្តរកម្ម',
  },
  fr: {
    tagline: 'Simplifier la collaboration médicale pour des soins plus rapides et plus précis.',
    choose: 'Que voulez-vous explorer :',
    start: 'Explorer',
    rotate: 'Vue à 360° · Interactif',
    selected: 'Modèle sélectionné',
    model: 'Modèle 3D interactif · Vue centrale',
    note: 'Modèles pédagogiques · Explorez en 3D',
    aboutEyebrow: 'À PROPOS D’ANATOMY 3D',
    aboutTitle: 'Explorez le corps humain en 3D',
    aboutIntro: 'Anatomy 3D est une plateforme interactive d’apprentissage de l’anatomie humaine, conçue pour rendre l’étude du corps humain plus simple, plus claire et plus captivante.',
    aboutDetail: 'Explorez le corps humain en 3D réaliste, découvrez les organes, examinez les systèmes anatomiques et comprenez comment les différentes structures fonctionnent ensemble.',
    aboutMissionTitle: 'Notre mission',
    aboutMission: 'Rendre l’enseignement de l’anatomie humaine plus accessible grâce à la technologie 3D interactive et à l’apprentissage multilingue.',
    aboutExploreTitle: 'Ce que vous pouvez explorer',
    aboutExploreItems: [
      '11 systèmes du corps humain',
      'Des organes et structures anatomiques réalistes en 3D',
      'Des modèles interactifs avec des détails cliquables',
      'L’anatomie éclatée et l’exploration des structures individuelles',
      'Des descriptions anatomiques détaillées',
      'Les langues khmère, anglaise et française',
    ],
    aboutVisionTitle: 'Notre vision',
    aboutVision: 'Créer une expérience d’apprentissage numérique captivante où chacun peut explorer et comprendre la complexité du corps humain.',
    aboutMotto: 'Apprenez l’anatomie. Explorez en 3D. Comprenez mieux.',
    aboutModelLabel: 'ANATOMIE INTERACTIVE',
    aboutModelHint: 'FAITES GLISSER POUR TOURNER · 3D INTERACTIVE',
  },
}
const text = computed(() => copy[locale.value] ?? copy.en)
function open(part) {
  router.push({ name: 'dashboard', query: { model: active.value, ...(part ? { part } : {}) } })
}

function setLocale(value) {
  locale.value = value
  localStorage.setItem('anatomy-locale', value)
  document.documentElement.lang = value
}

onMounted(() => {
  const requested = router.currentRoute.value.query.model
  if (getAnatomyModel(String(requested || ''))) active.value = String(requested)
  const savedLocale = localStorage.getItem('anatomy-locale')
  setLocale(savedLocale && ['km', 'en', 'fr'].includes(savedLocale) ? savedLocale : 'en')
  if (!('IntersectionObserver' in window)) {
    aboutModelVisible.value = true
    aboutSection.value?.classList.add('is-visible')
    return
  }
  aboutObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      entry.target.classList.add('is-visible')
      if (entry.target === aboutSection.value) aboutModelVisible.value = true
      aboutObserver.unobserve(entry.target)
    })
  }, { rootMargin: '0px 0px -80px 0px' })
  if (aboutSection.value) aboutObserver.observe(aboutSection.value)
})

onBeforeUnmount(() => aboutObserver?.disconnect())
</script>

<template>
  <main class="anatomy-home">
    <SiteNavbar @open="open" />
    <div class="home-frame">
      <section class="home-stage">
        <h1 class="hero-title"><span>ANATOMICA</span> <b>INSIGHT</b></h1>
        <div class="hero-copy">
          <p>{{ text.tagline }}</p>
          <button class="explore-button" @click="open()">{{ text.start }} <span>↗</span></button>
        </div>

        <div class="orbit orbit-one"></div>
        <div class="orbit orbit-two"></div>
        <div class="orbit orbit-three"></div>
        <div class="model-shadow"></div>
        <img class="home-hero-photo" src="/landing/home-hero-cutout.png" alt="Anatomy portrait showing a person and the muscles of the face, neck, chest, and arm">

        <button class="callout callout-top" @click="open()">
          <span class="callout-icon">◉</span>
          <span><b>CRANIOFACIAL</b><small>MUSCLE SYSTEM</small></span>
        </button>
        <button class="callout callout-right" @click="open()">
          <span class="callout-icon">✳</span>
          <span><b>UPPER EXTREMITY</b><small>MUSCULOSKELETAL</small></span>
        </button>
        <button class="callout callout-left" @click="open()">
          <span class="callout-icon">◇</span>
          <span><b>PECTORALIS MAJOR</b><small>THORACIC ANATOMY</small></span>
        </button>
        <button class="scroll-hint" @click="open()">Explore anatomy <span>↓</span></button>
      </section>
    </div>
    <section id="about" ref="aboutSection" class="about-section" aria-labelledby="about-title">
      <div class="about-content">
        <div class="about-copy">
          <p class="about-eyebrow">{{ text.aboutEyebrow }}</p>
          <h2 id="about-title">{{ text.aboutTitle }}</h2>
          <p class="about-description">{{ text.aboutIntro }}</p>
          <p class="about-description">{{ text.aboutDetail }}</p>
          <div class="about-copy-block">
            <h3>{{ text.aboutMissionTitle }}</h3>
            <p>{{ text.aboutMission }}</p>
          </div>
          <div class="about-copy-block">
            <h3>{{ text.aboutExploreTitle }}</h3>
            <ul class="about-explore-list">
              <li v-for="item in text.aboutExploreItems" :key="item">{{ item }}</li>
            </ul>
          </div>
          <div class="about-copy-block">
            <h3>{{ text.aboutVisionTitle }}</h3>
            <p>{{ text.aboutVision }}</p>
          </div>
          <p class="about-motto">{{ text.aboutMotto }}</p>
          <button class="about-cta" @click="open()">{{ text.start }} <span>↗</span></button>
        </div>
        <div class="about-visual" :aria-label="text.aboutModelLabel">
          <div class="about-orbit about-orbit-one"></div>
          <div class="about-orbit about-orbit-two"></div>
          <Organ3D v-if="aboutModelVisible" class="about-organ-viewer" :organ="aboutModel" />
          <span class="about-visual-label">{{ text.aboutModelLabel }}</span>
          <span class="about-visual-hint">{{ text.aboutModelHint }}</span>
        </div>
      </div>
        <div class="about-model-loop" aria-label="Anatomy model gallery">
          <div class="about-model-track">
            <div v-for="copyIndex in 2" :key="copyIndex" class="about-model-group" :aria-hidden="copyIndex === 2 ? 'true' : undefined">
              <button
                v-for="model in aboutModels"
                :key="`${copyIndex}-${model.key}`"
                class="about-model-card"
                :class="{ active: aboutModel === model.key }"
                type="button"
                :aria-label="`Show ${model.names.en} in the 3D viewer`"
                :aria-pressed="aboutModel === model.key"
                :tabindex="copyIndex === 2 ? -1 : 0"
                @click="aboutModel = model.key"
              >
                <span class="about-model-art" aria-hidden="true">
                  <img v-if="modelIcons[model.key]?.src" :src="modelIcons[model.key].src" alt="" loading="lazy" />
                  <span v-else>3D</span>
                </span>
                <span class="about-model-name">{{ model.names.en }}</span>
                <span class="about-model-type">ANATOMY MODEL</span>
              </button>
            </div>
          </div>
        </div>
    </section>
    <p class="model-credit">
      Supplied model files are shown locally. See
      <a href="/THIRD_PARTY_NOTICES.md">model attribution and licensing notes</a>
      before redistribution.
    </p>
  </main>
</template>

<style scoped>
.anatomy-home {
  width: 100%;
  min-height: 100vh;
  min-height: 100svh;
  margin: 0;
  padding: 0;
  background: linear-gradient(135deg, #f6faff 0%, #eef5ff 58%, #e8f2ff 100%);
  color: #17191d
}

.home-frame {
  container-type: inline-size;
  width: 100%;
  height: 100vh;
  height: 100svh;
  margin: 0
}

.about-section {
  scroll-margin-top: 24px;
  padding: clamp(56px, 7vw, 96px) 6%;
  background: #fff;
  color: #171d27;
}

.about-visual {
  opacity: 0;
  transform: translateY(28px);
  transition: opacity .75s ease, transform .75s cubic-bezier(.2, .7, .25, 1);
}

.about-copy>* {
  opacity: 0;
  transform: translateY(36px);
  transition: opacity .65s ease, transform .65s cubic-bezier(.2, .7, .25, 1);
}

.about-section.is-visible .about-copy>*,
.about-section.is-visible .about-visual {
  opacity: 1;
  transform: translateY(0);
}

.about-section.is-visible .about-copy>*:nth-child(1) { transition-delay: .04s; }
.about-section.is-visible .about-copy>*:nth-child(2) { transition-delay: .1s; }
.about-section.is-visible .about-copy>*:nth-child(3) { transition-delay: .16s; }
.about-section.is-visible .about-copy>*:nth-child(4) { transition-delay: .22s; }
.about-section.is-visible .about-copy>*:nth-child(5) { transition-delay: .28s; }
.about-section.is-visible .about-copy>*:nth-child(6) { transition-delay: .34s; }
.about-section.is-visible .about-copy>*:nth-child(7) { transition-delay: .4s; }
.about-section.is-visible .about-copy>*:nth-child(8) { transition-delay: .46s; }
.about-section.is-visible .about-copy>*:nth-child(9) { transition-delay: .52s; }

.about-section.is-visible .about-visual {
  transition-delay: .14s;
}

.about-content {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(320px, .95fr);
  align-items: start;
  gap: clamp(32px, 5vw, 72px);
  max-width: 1320px;
  margin: 0 auto;
}

.about-copy {
  max-width: 760px;
}

.about-eyebrow {
  margin: 0 0 16px;
  color: #586d87;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: .16em;
}

.about-copy h2 {
  margin: 0;
  color: #171d27;
  font-size: clamp(38px, 5vw, 62px);
  font-weight: 800;
  letter-spacing: -.055em;
  line-height: 1.04;
}

.about-description {
  margin: 20px 0 0;
  color: #566170;
  font-size: 16px;
  line-height: 1.7;
}

.about-copy-block {
  margin-top: 26px;
}

.about-copy-block h3 {
  margin: 0 0 10px;
  color: #202a37;
  font-size: 18px;
  font-weight: 800;
}

.about-copy-block>p {
  margin: 0;
  color: #566170;
  font-size: 15px;
  line-height: 1.65;
}

.about-explore-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.about-explore-list li {
  position: relative;
  padding-left: 20px;
  color: #566170;
  font-size: 14px;
  line-height: 1.5;
}

.about-explore-list li::before {
  position: absolute;
  left: 0;
  color: #668d92;
  content: "✓";
  font-weight: 800;
}

.about-motto {
  margin: 28px 0 0;
  color: #27394b;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.5;
}

.about-cta {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  margin-top: 28px;
  padding: 11px 16px;
  border: 1px solid #222831;
  border-radius: 999px;
  background: #fff;
  color: #191d24;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}

.about-cta span {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border: 1px solid #222831;
  border-radius: 50%;
}

.about-visual {
  position: sticky;
  top: 24px;
  min-width: 0;
  height: clamp(480px, 55vw, 700px);
  overflow: hidden;
  border: 1px solid #e8edf3;
  border-radius: 28px;
  background:
    radial-gradient(ellipse at 50% 46%, rgba(255, 255, 255, .98), rgba(244, 248, 252, .95) 58%, rgba(233, 239, 247, .9));
}

.about-organ-viewer {
  position: absolute !important;
  z-index: 1;
  inset: 0;
  width: 100%;
  height: 100%;
}

.about-orbit {
  position: absolute;
  z-index: 0;
  top: 50%;
  left: 50%;
  width: 78%;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(126, 151, 181, .2);
  border-radius: 50%;
  pointer-events: none;
}

.about-orbit-two {
  width: 96%;
  opacity: .7;
}

.about-visual-label,
.about-visual-hint {
  position: absolute;
  z-index: 2;
  left: 20px;
  padding: 10px 13px;
  border: 1px solid rgba(255, 255, 255, .9);
  border-radius: 999px;
  background: rgba(255, 255, 255, .82);
  color: #3c5269;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .08em;
  pointer-events: none;
}

.about-visual-label {
  top: 20px;
}

.about-visual-hint {
  bottom: 20px;
  color: #687889;
  font-size: 9px;
}

.about-model-loop {
  position: relative;
  overflow: hidden;
  margin: 40px auto 0;
  padding: 8px 0 14px;
  max-width: 1320px;
  mask-image: linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent);
}

.about-model-track,
.about-model-group {
  display: flex;
  width: max-content;
  align-items: stretch;
}

.about-model-track {
  gap: 16px;
  animation: anatomy-model-loop 52s linear infinite;
}

.about-model-loop:hover .about-model-track,
.about-model-loop:focus-within .about-model-track {
  animation-play-state: paused;
}

.about-model-group {
  gap: 14px;
}

.about-model-card {
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr);
  grid-template-rows: 1fr auto;
  align-items: center;
  column-gap: 12px;
  width: 196px;
  min-height: 88px;
  padding: 12px;
  border: 1px solid #dfe7ef;
  border-radius: 16px;
  background: #fff;
  color: #263d55;
  text-align: left;
  box-shadow: 0 8px 24px rgba(35, 55, 77, .07);
  transition: border-color .2s ease, transform .2s ease, box-shadow .2s ease;
}

.about-model-card:hover,
.about-model-card.active {
  transform: translateY(-3px);
  border-color: #5d91ce;
  box-shadow: 0 12px 28px rgba(44, 91, 145, .16);
}

.about-model-art {
  display: grid;
  grid-row: 1 / 3;
  width: 58px;
  height: 58px;
  place-items: center;
  overflow: hidden;
  border-radius: 12px;
  background: linear-gradient(145deg, #f3f7fb, #e6eef7);
  color: #47719e;
  font-size: 17px;
  font-weight: 800;
}

.about-model-art img {
  width: 44px;
  height: 44px;
  object-fit: contain;
}

.about-model-name {
  align-self: end;
  font-size: 12px;
  font-weight: 800;
  line-height: 1.25;
}

.about-model-type {
  align-self: start;
  margin-top: 5px;
  color: #8293a6;
  font-size: 8px;
  font-weight: 800;
  letter-spacing: .09em;
}

@keyframes anatomy-model-loop {
  to { transform: translateX(-50%); }
}

@media (prefers-reduced-motion: reduce) {
  .about-model-loop { overflow-x: auto; mask-image: none; }
  .about-model-track { animation: none; }
  .about-model-group[aria-hidden="true"] { display: none; }
}

.home-stage {
  --u: calc(100cqw / 1990);
  position: relative;
  isolation: isolate;
  width: 100%;
  height: 100%;
  min-height: 620px;
  overflow: hidden;
  border: 0;
  border-radius: 0;
  background: #c7cbcf;
  box-shadow: none
}

.home-header {
  position: fixed;
  z-index: 20;
  top: 0;
  left: 0;
  right: 0;
  height: 82px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 2.1%;
  padding: 0 3.5%;
  border-bottom: 1px solid #e8edf3;
  background: rgba(255, 255, 255, .9);
  transition: transform .28s ease, opacity .28s ease;
}

.home-header.navbar-hidden {
  transform: translateY(-110%);
  opacity: 0;
  pointer-events: none;
}

.home-brand {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #151c27;
  text-align: left
}

.site-brand-logo {
  flex: none;
  width: 44px;
  height: 44px;
  object-fit: contain;
}

.home-brand-name {
  font-family: "Arial Black", Arial, sans-serif;
  font-size: 24px;
  font-weight: 900;
  letter-spacing: -.06em;
  line-height: 1;
}

.home-menu-panel {
  display: contents;
}

.home-nav {
  position: absolute;
  left: 50%;
  top: 50%;
  margin: 0;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: clamp(8px, 1.5vw, 22px)
}

.home-nav button {
  padding: 8px 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #202630;
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
  transition: background-color .18s ease, color .18s ease;
}

.home-nav button.active {
  color: #67818f
}

.home-languages {
  order: 1;
  margin-left: auto;
  display: flex;
  gap: 0;
  padding: 0;
  border: 0;
  background: transparent
}

.home-languages button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 6px 5px;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #4f5968;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap
}

.home-languages button.active {
  color: #1b2635;
  font-weight: 800
}

.header-login {
  padding: 9px 10px;
  border: 0;
  background: transparent;
  color: #202630;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap
}

.home-menu-actions {
  order: 2;
  display: flex;
  align-items: center;
  gap: 8px;
}

.home-menu-toggle {
  display: none;
}

.header-cta {
  flex: none;
  padding: 10px 16px;
  border: 1px solid #27313f;
  border-radius: 999px;
  background: transparent;
  color: #171d27;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap
}

.hero-title {
  position: absolute;
  z-index: 1;
  left: 0;
  top: 11.8%;
  width: 100%;
  margin: 0;
  white-space: nowrap;
  text-align: center;
  font-family: Arial, Helvetica, sans-serif;
  font-size: calc(var(--u)*154);
  font-weight: 900;
  letter-spacing: -.065em;
  line-height: 1;
  color: #17191d
}

.hero-title span {
  font-weight: 900
}

.hero-title b {
  font-weight: 900
}

.hero-copy {
  position: absolute;
  z-index: 5;
  left: 3.5%;
  top: 27%;
  width: 31%;
  text-align: left;
}

.hero-copy p {
  margin: 0;
  color: #191d23;
  font-size: calc(var(--u)*20);
  line-height: 1.24;
  max-width: 100%;
  font-weight: 700;
  text-transform: uppercase
}

.explore-button {
  display: flex;
  align-items: center;
  gap: calc(var(--u)*13);
  margin: calc(var(--u)*40) 0 0;
  padding: calc(var(--u)*10) calc(var(--u)*16);
  border: 1px solid #222831;
  border-radius: 999px;
  background: rgba(255, 255, 255, .55);
  color: #191d24;
  font-size: calc(var(--u)*12);
  font-weight: 700;
  text-transform: uppercase
}

.explore-button span {
  display: grid;
  place-items: center;
  width: calc(var(--u)*22);
  height: calc(var(--u)*22);
  border: 1px solid #222831;
  border-radius: 50%;
  font-size: 1em
}

.model-picker {
  position: absolute;
  z-index: 7;
  right: 3.5%;
  top: 30.5%;
  width: 22%;
}

.model-picker>p {
  margin: 0 0 calc(var(--u)*12);
  font-size: calc(var(--u)*16);
  line-height: 1.2;
  text-align: left;
  font-weight: 700;
  text-transform: uppercase
}

.model-pills {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  align-items: center;
  padding: calc(var(--u)*8);
  border: calc(var(--u)*5) solid rgba(255, 255, 255, .9);
  border-radius: 999px;
  background: rgba(255, 255, 255, .72);
  box-shadow: 0 calc(var(--u)*8) calc(var(--u)*28) rgba(79, 98, 124, .09)
}

.model-pills button {
  width: 100%;
  aspect-ratio: 1;
  border: 0;
  border-radius: 50%;
  background: transparent;
  opacity: .72;
  transition: opacity .2s, transform .2s, box-shadow .2s
}

.model-pills button span {
  font-size: calc(var(--u)*26)
}
.model-pills .model-icon {
  display: block;
  width: 72%;
  height: 72%;
  margin: auto;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
}

.model-pills button:hover {
  opacity: 1;
  transform: scale(1.05)
}

.model-pills button.active {
  opacity: 1;
  background: #fff;
  box-shadow: 0 0 0 calc(var(--u)*3) #e8edf4, 0 calc(var(--u)*4) calc(var(--u)*16) #21344a1a
}

.orbit {
  position: absolute;
  z-index: 0;
  left: 50%;
  top: 57%;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(132, 157, 191, .22);
  border-radius: 50%;
  pointer-events: none
}

.orbit-one {
  width: 49%;
  height: 58%;
}

.orbit-two {
  width: 61%;
  height: 68%;
}

.orbit-three {
  width: 74%;
  height: 82%;
  border-style: dashed;
  opacity: .55
}

.model-shadow {
  position: absolute;
  z-index: 1;
  left: 36%;
  top: 84%;
  width: 31%;
  height: 7%;
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(96, 120, 153, .18), transparent 70%)
}

.home-hero-photo {
  position: absolute;
  z-index: 3;
  left: 26%;
  top: 15%;
  width: 48%;
  height: 85%;
  object-fit: contain;
  object-position: center bottom;
  pointer-events: none;
}

.model-chip {
  position: absolute;
  z-index: 6;
  left: 72%;
  top: 56%;
  display: flex;
  align-items: center;
  gap: calc(var(--u)*10);
  max-width: 22%;
  padding: calc(var(--u)*13) calc(var(--u)*20);
  border: 1px solid rgba(255, 255, 255, .95);
  border-radius: 999px;
  background: rgba(255, 255, 255, .76);
  box-shadow: 0 calc(var(--u)*9) calc(var(--u)*26) #30415b16;
  color: #66717f;
  font-size: calc(var(--u)*15);
  line-height: 1.2
}

.live-dot {
  width: calc(var(--u)*10);
  height: calc(var(--u)*10);
  flex: none;
  border-radius: 50%;
  background: #75aeb0
}

.callout {
  position: absolute;
  z-index: 6;
  display: flex;
  align-items: center;
  gap: calc(var(--u)*13);
  min-height: calc(var(--u)*68);
  padding: calc(var(--u)*10) calc(var(--u)*13);
  border: 1px solid rgba(255, 255, 255, .95);
  border-radius: calc(var(--u)*15);
  background: linear-gradient(115deg, rgba(255, 255, 255, .94), rgba(242, 246, 250, .78));
  box-shadow: 0 calc(var(--u)*8) calc(var(--u)*26) rgba(38, 55, 78, .16);
  text-align: left;
  color: #1d2732
}

.callout-icon {
  flex: none;
  width: calc(var(--u)*48);
  height: calc(var(--u)*48);
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #f1f5fa;
  color: #627187;
  font-size: calc(var(--u)*20)
}

.callout>span:last-child {
  display: grid;
  gap: calc(var(--u)*4)
}

.callout b {
  color: #1a2431;
  font-size: calc(var(--u)*13);
  line-height: 1.05;
  font-weight: 800
}

.callout small {
  color: #596779;
  font-size: calc(var(--u)*10);
  font-weight: 600;
  line-height: 1.25
}

.callout-top {
  right: 34%;
  top: 32%;
  width: 14%
}

.callout-right {
  right: 9.5%;
  top: 60.5%;
  width: 16%
}

.callout-bottom {
  left: 14.5%;
  top: 69.5%;
  width: 16%
}

.callout-left {
  left: 31.5%;
  top: 54%;
  width: 16%
}

.bottom-caption {
  position: absolute;
  z-index: 6;
  left: 50%;
  bottom: 8.5%;
  transform: translateX(-50%);
  padding: calc(var(--u)*8) calc(var(--u)*20);
  border: 1px solid #e3e7ed;
  border-radius: 999px;
  background: rgba(255, 255, 255, .82);
  color: #566170;
  font-size: calc(var(--u)*11);
  white-space: nowrap
}

.bottom-caption span {
  color: #7d9bb1
}

.scroll-hint {
  position: absolute;
  z-index: 7;
  right: 3.5%;
  bottom: 6.5%;
  border: 0;
  background: transparent;
  color: #555f6c;
  font-size: calc(var(--u)*12);
  text-transform: uppercase
}

.scroll-hint span {
  margin-left: calc(var(--u)*7);
  font-size: 1.25em
}

.viewer-error {
  position: absolute;
  z-index: 9;
  left: 43%;
  top: 47%;
  max-width: 30%;
  padding: 12px;
  border-radius: 10px;
  background: #fff0f0;
  color: #9e3a3a;
  font-size: 12px
}

.model-credit {
  display: none
}

@media(max-width:850px) {
  .about-content {
    grid-template-columns: 1fr;
    gap: 36px;
  }

  .about-copy {
    max-width: 720px;
  }

  .about-visual {
    position: relative;
    top: auto;
    width: 100%;
    height: min(72vw, 600px);
    min-height: 380px;
  }

  .home-header {
    gap: 8px
  }

  .home-menu-actions {
    gap: 4px
  }

  .home-brand-name {
    font-size: 20px
  }

  .home-nav {
    gap: 0
  }

  .home-nav button {
    padding: 8px 7px;
    font-size: 14px
  }

  .home-languages button {
    padding: 7px 4px;
    font-size: 10px
  }

  .header-login {
    padding: 7px;
    font-size: 10px
  }

  .header-cta {
    padding: 8px 12px;
    font-size: 10px
  }

  .hero-title {
    font-size: calc(var(--u)*166)
  }

  .hero-copy {
    left: 3.5%;
    top: 29%;
    width: 32%
  }

  .hero-copy p {
    font-size: calc(var(--u)*26)
  }

  .home-hero-photo {
    left: 23%;
    width: 54%
  }

  .model-picker {
    left: auto;
    width: 28%;
    right: 2.5%;
    transform: none
  }

  .callout-top {
    right: 27%;
    width: 22%
  }

  .callout-right {
    right: 2.5%;
    width: 23%
  }

  .callout-left {
    left: 2.5%;
    top: 59%;
    width: 25%
  }
}

@media(max-width:850px) {
  .about-section {
    padding: 54px 20px;
  }

  .about-copy h2 {
    font-size: clamp(34px, 9vw, 48px);
  }

  .about-explore-list {
    grid-template-columns: 1fr;
  }

  .about-visual {
    height: 92vw;
    min-height: 320px;
    max-height: 420px;
    border-radius: 22px;
  }

  .home-frame {
    height: auto;
    min-height: 100svh
  }

  .home-stage {
    height: auto;
    min-height: 100svh;
    padding: 110px 16px 22px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    background: linear-gradient(135deg, #f6faff 0%, #eef5ff 58%, #e8f2ff 100%)
  }

  .home-stage>* {
    position: static !important;
    transform: none !important;
    width: auto !important;
    max-width: none !important
  }

  .home-header {
    height: auto;
    top: 0;
    left: 0;
    right: 0;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: "brand languages toggle";
    gap: 4px 6px;
    padding: 8px 14px;
    border-radius: 0
  }

  .home-brand {
    grid-area: brand
  }

  .home-brand-name {
    font-size: 18px
  }

  .site-brand-logo {
    width: 36px;
    height: 36px;
  }

  .home-menu-panel {
    display: none;
    position: absolute;
    z-index: 20;
    top: 100%;
    left: 0;
    right: 0;
    padding: 10px 14px;
    border-top: 1px solid #e8edf3;
    border-bottom: 1px solid #e8edf3;
    background: #fff
  }

  .home-header.menu-open .home-menu-panel {
    display: grid;
    gap: 8px
  }

  .home-nav {
    position: static;
    display: grid;
    grid-template-columns: 1fr;
    transform: none;
    margin: 0;
    width: 100%;
    justify-content: stretch;
    gap: 0
  }

  .home-nav button {
    padding: 11px 12px;
    font-size: 15px;
    text-align: left
  }

  .home-languages {
    grid-area: languages;
    justify-self: end;
    margin-left: 0
  }

  .home-languages button {
    font-size: 9px;
    padding: 5px 2px;
    gap: 2px
  }

  .header-login {
    padding: 6px;
    font-size: 9px
  }

  .header-cta {
    padding: 6px 9px;
    font-size: 9px
  }

  .home-menu-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    padding-top: 6px;
    border-top: 1px solid #e8edf2
  }

  .home-menu-actions .header-login,
  .home-menu-actions .header-cta {
    width: 100%;
    min-height: 38px;
    border-radius: 10px
  }

  .home-menu-actions .header-login {
    border: 1px solid #dfe6ed;
    background: #fff
  }

  .home-menu-toggle {
    grid-area: toggle;
    display: grid;
    place-content: center;
    gap: 4px;
    width: 38px;
    height: 38px;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    order: 3
  }

  .home-menu-toggle span {
    display: block;
    width: 16px;
    height: 2px;
    border-radius: 2px;
    background: #27394b;
    transition: transform .18s ease, opacity .18s ease
  }

  .home-header.menu-open .home-menu-toggle span:first-child {
    transform: translateY(6px) rotate(45deg)
  }

  .home-header.menu-open .home-menu-toggle span:nth-child(2) {
    opacity: 0
  }

  .home-header.menu-open .home-menu-toggle span:last-child {
    transform: translateY(-6px) rotate(-45deg)
  }

  .hero-title {
    order: 2;
    white-space: normal;
    font-size: clamp(35px, 10vw, 62px);
    letter-spacing: -.07em;
    line-height: .95
  }

  .hero-title span,
  .hero-title b {
    display: block
  }

  .home-hero-photo {
    order: 3;
    width: min(100%, 480px) !important;
    height: min(95vw, 480px);
    max-width: 100% !important;
    object-fit: contain
  }

  .hero-copy {
    order: 4
  }

  .hero-copy p {
    font-size: 14px;
    max-width: 450px
  }

  .explore-button {
    margin-top: 12px;
    padding: 10px 14px;
    font-size: 12px
  }

  .model-picker {
    order: 5
  }

  .model-picker>p {
    margin: 0 0 8px;
    font-size: 12px;
    text-align: center
  }

  .model-pills {
    padding: 5px;
    border-width: 2px
  }

  .model-pills button span {
    font-size: 26px
  }

  .orbit {
    display: none
  }

  .model-shadow {
    display: none
  }

  .callout {
    min-height: 62px;
    padding: 8px 10px;
    gap: 10px
  }

  .callout-icon {
    width: 36px;
    height: 36px;
    font-size: 16px
  }

  .callout b {
    font-size: 12px
  }

  .callout small {
    font-size: 9px
  }

  .callout-top {
    order: 6
  }

  .callout-right {
    order: 7
  }

  .callout-left {
    order: 8
  }

  .scroll-hint {
    order: 9;
    align-self: center;
    font-size: 10px
  }

  .viewer-error {
    order: 11;
    font-size: 10px
  }
}

@media(prefers-reduced-motion:reduce) {
  .model-pills button {
    transition: none
  }
}

@keyframes home-enter {
  from {
    opacity: 0;
    translate: 0 16px;
  }
  to {
    opacity: 1;
    translate: 0 0;
  }
}

.home-header {
  animation: home-enter 1.25s ease-out .1s both
}

.hero-title {
  animation: home-enter 1.8s cubic-bezier(.2,.7,.25,1) .3s both
}

.hero-copy {
  animation: home-enter 1.7s ease-out .65s both
}

.model-picker {
  animation: home-enter 1.7s ease-out .9s both
}

.callout-top {
  animation: home-enter 1.5s ease-out 1.15s both
}

.callout-right {
  animation: home-enter 1.5s ease-out 1.35s both
}

.callout-left {
  animation: home-enter 1.5s ease-out 1.55s both
}
.scroll-hint {
  animation: home-enter 1.4s ease-out 1.8s both
}

@media(prefers-reduced-motion:reduce) {
  .home-header,
  .hero-title,
  .hero-copy,
  .model-picker,
  .callout-top,
  .callout-right,
  .callout-left,
  .scroll-hint {
    animation: none
  }

  .home-header {
    transition: none;
  }

  .about-copy>*,
  .about-visual {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
