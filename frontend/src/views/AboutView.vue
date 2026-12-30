<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Languages,
  Layers,
  ShieldCheck,
} from 'lucide-vue-next'
import SiteNavbar from '../components/SiteNavbar.vue'
import { ANATOMY_SYSTEMS } from '../constants/anatomySystems.js'

const router = useRouter()
const { locale } = useI18n()
const pageRef = ref(null)
let revealObserver

const valueIcons = [Compass, Layers, ShieldCheck, Languages]

const copy = {
  en: {
    badge: 'ANATOMY 3D · ABOUT US',
    eyebrow: 'ABOUT US',
    title: 'Anatomy, made visible for everyone.',
    lead: 'Anatomy 3D is an interactive learning platform that turns the human body into an explorable, three-dimensional classroom — built for students, teachers, and the curious.',
    primaryCta: 'Open 3D workspace',
    secondaryCta: 'Contact us',
    stats: [
      { value: '11', label: 'Body systems' },
      { value: '3,478', label: 'Atlas structures' },
      { value: '3', label: 'Languages' },
      { value: '360°', label: 'Interactive view' },
    ],
    statsHint: 'A full-body atlas mapped into the interactive 3D workspace.',
    missionLabel: 'OUR MISSION',
    missionTitle: 'Make human anatomy easier to see, easier to understand, and easier to remember.',
    missionBody: 'Diagrams flatten a three-dimensional body. We rebuild it in 3D so every structure can be rotated, isolated, and studied from any angle — in the language you learn in.',
    storyEyebrow: 'OUR STORY',
    storyTitle: 'Built because a textbook page is not enough.',
    storyP1: 'Anatomy 3D began with a simple frustration: students were asked to memorize complex spatial relationships from flat pictures. We wanted a place where the body keeps its depth — where you can turn a heart, lift away a layer of muscle, or follow a nerve from its origin.',
    storyP2: 'Today the platform pairs an openly licensed 3D atlas with guided controls, system filters, search, and multilingual descriptions, so learning anatomy feels like exploring rather than cramming.',
    pullQuote: 'Learn anatomy. Explore in 3D. Understand better.',
    valuesEyebrow: 'WHAT WE STAND FOR',
    valuesTitle: 'Principles behind every screen.',
    values: [
      { title: 'Clarity first', description: 'Every layout and control is designed to remove noise and keep attention on the anatomy.' },
      { title: 'Layered understanding', description: 'Explore system by system, isolate structures, and see how parts work together.' },
      { title: 'Open access', description: 'We build on openly licensed atlas data and credit the sources behind every model.' },
      { title: 'Language for all', description: 'Interface, labels, and descriptions are available in Khmer, English, and French.' },
    ],
    systemsEyebrow: 'THE BODY, MAPPED',
    systemsTitle: 'Eleven systems. One body.',
    systemsIntro: 'Open the workspace filtered to any system to study its structures in 3D.',
    systemsHint: 'Select a system to open it in the 3D workspace',
    stepsEyebrow: 'HOW IT WORKS',
    stepsTitle: 'From curiosity to understanding in three moves.',
    steps: [
      { number: '01', title: 'Choose what to explore', description: 'Pick a body system, search for a structure, or start from a region.' },
      { number: '02', title: 'Rotate, isolate, and layer', description: 'Use orbit, explode, and visibility controls to see how anatomy is arranged.' },
      { number: '03', title: 'Read and remember', description: 'Select any structure to read a clear description in your language.' },
    ],
    ctaTitle: 'Ready to look inside?',
    ctaText: 'Step into the 3D workspace and explore the human body at your own pace.',
    ctaPrimary: 'Start exploring',
    ctaSecondary: 'Send feedback',
  },
  km: {
    badge: 'ANATOMY 3D · អំពីយើង',
    eyebrow: 'អំពីយើង',
    title: 'កាយវិភាគវិទ្យា កាន់តែច្បាស់សម្រាប់គ្រប់គ្នា។',
    lead: 'Anatomy 3D គឺជាវេទិកាសិក្សាអន្តរកម្ម ដែលបង្វែររាងកាយមនុស្សទៅជាថ្នាក់រៀន 3D ដែលអាចស្វែងយល់បាន — សម្រាប់សិស្ស គ្រូ និងអ្នកដែលចង់ដឹង។',
    primaryCta: 'បើកកន្លែងការងារ 3D',
    secondaryCta: 'ទាក់ទងយើង',
    stats: [
      { value: '១១', label: 'ប្រព័ន្ធរាងកាយ' },
      { value: '៣,៤៧៨', label: 'រចនាសម្ព័ន្ធក្នុងអាត្លាស' },
      { value: '៣', label: 'ភាសា' },
      { value: '360°', label: 'ទិដ្ឋភាពអន្តរកម្ម' },
    ],
    statsHint: 'អាត្លាសរាងកាយពេញលេញ ភ្ជាប់ទៅកន្លែងការងារ 3D អន្តរកម្ម។',
    missionLabel: 'បេសកកម្មរបស់យើង',
    missionTitle: 'ធ្វើឱ្យកាយវិភាគវិទ្យាមនុស្ស មើលឃើញងាយ យល់ងាយ និងចងចាំងាយ។',
    missionBody: 'រូបភាពសាមញ្ញធ្វើឱ្យរាងកាយបីវិមាត្រសំប៉ែត។ យើងបង្កើតវាឡើងវិញជា 3D ដើម្បីឱ្យរចនាសម្ព័ន្ធនីមួយៗអាចបង្វិល បំបែក និងសិក្សាពីគ្រប់មុំ — ជាភាសាដែលអ្នកសិក្សា។',
    storyEyebrow: 'រឿងរបស់យើង',
    storyTitle: 'បង្កើតឡើង ព្រោះទំព័រសៀវភៅមួយមិនគ្រប់គ្រាន់។',
    storyP1: 'Anatomy 3D ចាប់ផ្តើមពីភាពច្របូកច្របល់ដ៏សាមញ្ញមួយ៖ សិស្សត្រូវចងចាំទំនាក់ទំនងលំហស្មុគស្មាញពីរូបភាពសំប៉ែត។ យើងចង់បានកន្លែងដែលរាងកាយនៅរក្សាជម្រៅ — កន្លែងដែលអ្នកអាចបង្វិលបេះដូង បកស្រទាប់សាច់ដុំ ឬតាមដានសរសៃប្រសាទពីដើមកំណើតរបស់វា។',
    storyP2: 'សព្វថ្ងៃ វេទិកានេះផ្សំអាត្លាស 3D ដែលមានអាជ្ញាបណ្ណបើកទូលាយ ជាមួយឧបករណ៍ណែនាំ តម្រងប្រព័ន្ធ ការស្វែងរក និងការពិពណ៌នាច្រើនភាសា ដើម្បីឱ្យការរៀនកាយវិភាគវិទ្យាមានអារម្មណ៍ដូចជាការស្វែងយល់ ជាជាងការទន្ទេញ។',
    pullQuote: 'រៀនកាយវិភាគវិទ្យា។ ស្វែងយល់ជា 3D។ យល់កាន់តែច្បាស់។',
    valuesEyebrow: 'គោលការណ៍របស់យើង',
    valuesTitle: 'គោលការណ៍នៅពីក្រោយគ្រប់អេក្រង់។',
    values: [
      { title: 'ភាពច្បាស់លាស់ជាមុន', description: 'ប្លង់ និងឧបករណ៍នីមួយៗ ត្រូវបានរចនាដើម្បីបំបាត់ភាពរញ៉េរញ៉ៃ និងផ្តោតលើកាយវិភាគវិទ្យា។' },
      { title: 'ការយល់ដឹងតាមស្រទាប់', description: 'ស្វែងយល់តាមប្រព័ន្ធម្តងមួយៗ បំបែករចនាសម្ព័ន្ធ និងមើលពីរបៀបដែលផ្នែកនីមួយៗធ្វើការជាមួយគ្នា។' },
      { title: 'ការចូលប្រើបើកទូលាយ', description: 'យើងបង្កើតលើទិន្នន័យអាត្លាសដែលមានអាជ្ញាបណ្ណបើក និងផ្តល់ការទទួលស្គាល់ប្រភពនៅពីក្រោយម៉ូដែលនីមួយៗ។' },
      { title: 'ភាសាសម្រាប់គ្រប់គ្នា', description: 'ចំណុចប្រទាក់ ស្លាក និងការពិពណ៌នា មានជាភាសាខ្មែរ អង់គ្លេស និងបារាំង។' },
    ],
    systemsEyebrow: 'រាងកាយដែលបានគូសផែនទី',
    systemsTitle: 'ប្រព័ន្ធទាំង ១១។ រាងកាយតែមួយ។',
    systemsIntro: 'បើកកន្លែងការងារដែលចម្រោះតាមប្រព័ន្ធណាមួយ ដើម្បីសិក្សារចនាសម្ព័ន្ធរបស់វាជា 3D។',
    systemsHint: 'ជ្រើសរើសប្រព័ន្ធមួយ ដើម្បីបើកវាក្នុងកន្លែងការងារ 3D',
    stepsEyebrow: 'របៀបដែលវាដំណើរការ',
    stepsTitle: 'ពីការចង់ដឹង ទៅការយល់ដឹង ក្នុងបីជំហាន។',
    steps: [
      { number: '01', title: 'ជ្រើសរើសអ្វីដែលត្រូវស្វែងយល់', description: 'ជ្រើសរើសប្រព័ន្ធរាងកាយ ស្វែងរករចនាសម្ព័ន្ធ ឬចាប់ផ្តើមពីតំបន់មួយ។' },
      { number: '02', title: 'បង្វិល បំបែក និងបង្ហាញស្រទាប់', description: 'ប្រើការបង្វិល ការបំបែក និងការគ្រប់គ្រងភាពមើលឃើញ ដើម្បីមើលការរៀបចំកាយវិភាគវិទ្យា។' },
      { number: '03', title: 'អាន និងចងចាំ', description: 'ជ្រើសរើសរចនាសម្ព័ន្ធណាមួយ ដើម្បីអានការពិពណ៌នាច្បាស់លាស់ជាភាសារបស់អ្នក។' },
    ],
    ctaTitle: 'ត្រៀមហើយឬនៅ ដើម្បីមើលខាងក្នុង?',
    ctaText: 'ចូលទៅកន្លែងការងារ 3D ហើយស្វែងយល់រាងកាយមនុស្សតាមល្បឿនរបស់អ្នក។',
    ctaPrimary: 'ចាប់ផ្តើមស្វែងយល់',
    ctaSecondary: 'ផ្ញើមតិយោបល់',
  },
  fr: {
    badge: 'ANATOMY 3D · À PROPOS',
    eyebrow: 'À PROPOS DE NOUS',
    title: 'L’anatomie, rendue visible pour tous.',
    lead: 'Anatomy 3D est une plateforme d’apprentissage interactive qui transforme le corps humain en une salle de classe en trois dimensions — pensée pour les étudiants, les enseignants et les curieux.',
    primaryCta: 'Ouvrir l’espace 3D',
    secondaryCta: 'Nous contacter',
    stats: [
      { value: '11', label: 'Systèmes du corps' },
      { value: '3 478', label: 'Structures de l’atlas' },
      { value: '3', label: 'Langues' },
      { value: '360°', label: 'Vue interactive' },
    ],
    statsHint: 'Un atlas complet du corps intégré à l’espace de travail 3D interactif.',
    missionLabel: 'NOTRE MISSION',
    missionTitle: 'Rendre l’anatomie humaine plus facile à voir, à comprendre et à retenir.',
    missionBody: 'Les schémas aplatissent un corps en trois dimensions. Nous le reconstruisons en 3D pour que chaque structure puisse être tournée, isolée et étudiée sous tous les angles — dans la langue dans laquelle vous apprenez.',
    storyEyebrow: 'NOTRE HISTOIRE',
    storyTitle: 'Née parce qu’une page de manuel ne suffit pas.',
    storyP1: 'Anatomy 3D est née d’une frustration simple : on demandait aux étudiants de mémoriser des relations spatiales complexes à partir d’images plates. Nous voulions un lieu où le corps conserve sa profondeur — où l’on peut faire pivoter un cœur, soulever une couche de muscle ou suivre un nerf depuis son origine.',
    storyP2: 'Aujourd’hui, la plateforme associe un atlas 3D sous licence ouverte à des commandes guidées, des filtres par système, une recherche et des descriptions multilingues, pour que l’apprentissage de l’anatomie ressemble à une exploration plutôt qu’à du bourrage.',
    pullQuote: 'Apprenez l’anatomie. Explorez en 3D. Comprenez mieux.',
    valuesEyebrow: 'NOS PRINCIPES',
    valuesTitle: 'Les principes derrière chaque écran.',
    values: [
      { title: 'La clarté d’abord', description: 'Chaque mise en page et chaque commande sont pensées pour éliminer le bruit et garder l’attention sur l’anatomie.' },
      { title: 'Une compréhension par couches', description: 'Explorez système par système, isolez les structures et découvrez comment les parties fonctionnent ensemble.' },
      { title: 'Un accès ouvert', description: 'Nous nous appuyons sur des données d’atlas sous licence ouverte et créditons les sources de chaque modèle.' },
      { title: 'Une langue pour tous', description: 'L’interface, les libellés et les descriptions sont disponibles en khmer, en anglais et en français.' },
    ],
    systemsEyebrow: 'LE CORPS CARTOGRAPHIÉ',
    systemsTitle: 'Onze systèmes. Un seul corps.',
    systemsIntro: 'Ouvrez l’espace de travail filtré sur un système pour étudier ses structures en 3D.',
    systemsHint: 'Choisissez un système pour l’ouvrir dans l’espace 3D',
    stepsEyebrow: 'COMMENT ÇA MARCHE',
    stepsTitle: 'De la curiosité à la compréhension en trois gestes.',
    steps: [
      { number: '01', title: 'Choisissez ce que vous voulez explorer', description: 'Choisissez un système du corps, recherchez une structure ou partez d’une région.' },
      { number: '02', title: 'Tournez, isolez et superposez', description: 'Utilisez l’orbite, l’éclatement et la visibilité pour voir comment l’anatomie est organisée.' },
      { number: '03', title: 'Lisez et retenez', description: 'Sélectionnez une structure pour lire une description claire dans votre langue.' },
    ],
    ctaTitle: 'Prêt à regarder à l’intérieur ?',
    ctaText: 'Entrez dans l’espace 3D et explorez le corps humain à votre rythme.',
    ctaPrimary: 'Commencer l’exploration',
    ctaSecondary: 'Envoyer un avis',
  },
}

const text = computed(() => copy[locale.value] ?? copy.en)

function setLocale(value) {
  locale.value = value
  localStorage.setItem('anatomy-locale', value)
  document.documentElement.lang = value
}

function openWorkspace() {
  router.push({ name: 'dashboard' })
}

function goContact() {
  router.push({ name: 'contact' })
}

function openSystem(key) {
  router.push({ name: 'dashboard', query: { view: 'systems', system: key } })
}

onMounted(() => {
  const savedLocale = localStorage.getItem('anatomy-locale')
  if (savedLocale && ['km', 'en', 'fr'].includes(savedLocale)) setLocale(savedLocale)

  const targets = pageRef.value?.querySelectorAll('[data-reveal]') ?? []
  if (!('IntersectionObserver' in window)) {
    targets.forEach((element) => element.classList.add('is-visible'))
    return
  }
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return
      entry.target.classList.add('is-visible')
      revealObserver.unobserve(entry.target)
    })
  }, { rootMargin: '0px 0px -70px 0px' })
  targets.forEach((element) => revealObserver.observe(element))
})

onBeforeUnmount(() => revealObserver?.disconnect())
</script>

<template>
  <main ref="pageRef" class="about-page">
    <SiteNavbar @open="openWorkspace" />

    <section class="about-hero" aria-labelledby="about-title">
      <div class="about-hero-copy">
        <span class="about-badge">{{ text.badge }}</span>
        <p class="about-eyebrow">{{ text.eyebrow }}</p>
        <h1 id="about-title">{{ text.title }}</h1>
        <p class="about-lead">{{ text.lead }}</p>
        <div class="about-actions">
          <button class="about-btn about-btn-primary" type="button" @click="openWorkspace">
            {{ text.primaryCta }}
            <ArrowRight :size="16" :stroke-width="2" aria-hidden="true" />
          </button>
          <button class="about-btn" type="button" @click="goContact">{{ text.secondaryCta }}</button>
        </div>
      </div>

      <aside class="about-stats" aria-label="Anatomy 3D at a glance" data-reveal>
        <div class="about-stats-rings" aria-hidden="true">
          <span></span><span></span><span></span>
        </div>
        <div class="about-stats-grid">
          <div v-for="stat in text.stats" :key="stat.label" class="about-stat">
            <strong>{{ stat.value }}</strong>
            <span>{{ stat.label }}</span>
          </div>
        </div>
        <p class="about-stats-hint">{{ text.statsHint }}</p>
      </aside>
    </section>

    <section class="about-mission" aria-labelledby="about-mission-title">
      <div class="about-mission-inner">
        <p class="about-mission-label">{{ text.missionLabel }}</p>
        <div>
          <h2 id="about-mission-title">{{ text.missionTitle }}</h2>
          <p>{{ text.missionBody }}</p>
        </div>
      </div>
    </section>

    <section class="about-story" aria-labelledby="about-story-title">
      <div class="about-story-copy">
        <p class="about-eyebrow">{{ text.storyEyebrow }}</p>
        <h2 id="about-story-title">{{ text.storyTitle }}</h2>
        <blockquote class="about-quote">{{ text.pullQuote }}</blockquote>
      </div>
      <div class="about-story-body" data-reveal>
        <p>{{ text.storyP1 }}</p>
        <p>{{ text.storyP2 }}</p>
      </div>
    </section>

    <section class="about-values" aria-labelledby="about-values-title">
      <header class="about-section-head">
        <p class="about-eyebrow">{{ text.valuesEyebrow }}</p>
        <h2 id="about-values-title">{{ text.valuesTitle }}</h2>
      </header>
      <div class="about-values-grid">
        <article
          v-for="(value, index) in text.values"
          :key="value.title"
          class="about-value-card"
          data-reveal
        >
          <div class="about-value-top">
            <span class="about-value-icon" aria-hidden="true">
              <component :is="valueIcons[index]" :size="18" :stroke-width="1.9" />
            </span>
            <span class="about-value-number">0{{ index + 1 }}</span>
          </div>
          <h3>{{ value.title }}</h3>
          <p>{{ value.description }}</p>
        </article>
      </div>
    </section>

    <section class="about-systems" aria-labelledby="about-systems-title">
      <header class="about-section-head">
        <p class="about-eyebrow">{{ text.systemsEyebrow }}</p>
        <h2 id="about-systems-title">{{ text.systemsTitle }}</h2>
        <p class="about-section-intro">{{ text.systemsIntro }}</p>
      </header>
      <div class="about-systems-grid">
        <button
          v-for="system in ANATOMY_SYSTEMS"
          :key="system.key"
          class="about-system"
          type="button"
          :style="{ '--chip-color': system.color, '--chip-soft': system.softColor }"
          @click="openSystem(system.key)"
        >
          <span class="about-system-icon" aria-hidden="true">
            <component :is="system.icon" :size="17" :stroke-width="1.9" />
          </span>
          <span class="about-system-name">{{ system.names[locale] ?? system.names.en }}</span>
          <ArrowUpRight class="about-system-arrow" :size="15" :stroke-width="2" aria-hidden="true" />
        </button>
      </div>
      <p class="about-systems-hint">{{ text.systemsHint }}</p>
    </section>

    <section class="about-steps" aria-labelledby="about-steps-title">
      <header class="about-section-head">
        <p class="about-eyebrow">{{ text.stepsEyebrow }}</p>
        <h2 id="about-steps-title">{{ text.stepsTitle }}</h2>
      </header>
      <ol class="about-steps-list">
        <li v-for="step in text.steps" :key="step.number" class="about-step" data-reveal>
          <span class="about-step-number">{{ step.number }}</span>
          <h3>{{ step.title }}</h3>
          <p>{{ step.description }}</p>
        </li>
      </ol>
    </section>

    <section class="about-cta" aria-labelledby="about-cta-title">
      <div class="about-cta-card" data-reveal>
        <h2 id="about-cta-title">{{ text.ctaTitle }}</h2>
        <p>{{ text.ctaText }}</p>
        <div class="about-actions about-actions-center">
          <button class="about-btn about-btn-primary" type="button" @click="openWorkspace">
            {{ text.ctaPrimary }}
            <ArrowRight :size="16" :stroke-width="2" aria-hidden="true" />
          </button>
          <button class="about-btn" type="button" @click="goContact">{{ text.ctaSecondary }}</button>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.about-page {
  min-height: 100vh;
  padding-top: var(--navbar-height);
  background: var(--bg-canvas);
  color: var(--text-primary);
}

/* ---------- Hero ---------- */

.about-hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(320px, 0.88fr);
  align-items: center;
  gap: clamp(32px, 5vw, 76px);
  max-width: var(--container-max);
  margin: 0 auto;
  padding: clamp(44px, 6vw, 92px) clamp(20px, 5vw, 64px) clamp(40px, 5vw, 72px);
}

.about-hero::before {
  content: '';
  position: absolute;
  z-index: 0;
  inset: 0 calc(50% - 50vw);
  background:
    radial-gradient(56% 68% at 84% 10%, color-mix(in srgb, var(--brand-primary) 13%, transparent) 0%, transparent 62%),
    linear-gradient(180deg, var(--bg-canvas) 0%, var(--bg-surface) 100%);
}

.about-hero-copy,
.about-stats {
  position: relative;
  z-index: 1;
}

.about-badge {
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--brand-primary-border);
  border-radius: var(--radius-pill);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
}

.about-eyebrow {
  margin: var(--space-5) 0 var(--space-3);
  color: var(--brand-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.about-hero h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 5vw, 4.2rem);
  font-weight: 800;
  letter-spacing: -0.045em;
  line-height: 1.02;
}

.about-lead {
  max-width: 58ch;
  margin: var(--space-5) 0 0;
  color: var(--text-secondary);
  font-size: var(--text-md);
  line-height: var(--leading-relaxed);
}

.about-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.about-actions-center {
  justify-content: center;
}

.about-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0 var(--space-5);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-pill);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-size: var(--text-sm);
  font-weight: 600;
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard),
    color var(--duration-fast) var(--ease-standard),
    transform var(--duration-fast) var(--ease-standard);
}

.about-btn:hover {
  border-color: var(--border-strong);
  background: var(--bg-hover);
}

.about-btn:active {
  transform: scale(0.98);
}

.about-btn-primary {
  border-color: var(--brand-primary);
  background: var(--brand-primary);
  color: var(--text-inverse);
  box-shadow: var(--shadow-sm);
}

.about-btn-primary:hover {
  border-color: var(--brand-primary-hover);
  background: var(--brand-primary-hover);
  color: var(--text-inverse);
}

/* ---------- Stats panel ---------- */

.about-stats {
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xl);
  background: var(--bg-surface);
  box-shadow: var(--shadow-md);
}

.about-stats-rings span {
  position: absolute;
  top: -46%;
  right: -32%;
  width: 78%;
  aspect-ratio: 1;
  border: 1px solid color-mix(in srgb, var(--brand-primary) 18%, transparent);
  border-radius: 50%;
  pointer-events: none;
}

.about-stats-rings span:nth-child(2) {
  top: -32%;
  right: -18%;
  width: 62%;
}

.about-stats-rings span:nth-child(3) {
  top: -18%;
  right: -4%;
  width: 46%;
}

.about-stats-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.about-stat {
  display: grid;
  gap: 4px;
  padding: var(--space-6) var(--space-5);
}

.about-stat:nth-child(odd) {
  border-right: 1px solid var(--border-subtle);
}

.about-stat:nth-child(n + 3) {
  border-top: 1px solid var(--border-subtle);
}

.about-stat strong {
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 3vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1.05;
  color: var(--text-primary);
}

.about-stat span {
  color: var(--text-muted);
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.about-stats-hint {
  position: relative;
  margin: 0;
  padding: var(--space-4) var(--space-5);
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-muted);
  font-size: var(--text-sm);
  line-height: var(--leading-snug);
}

/* ---------- Mission band ---------- */

.about-mission {
  padding: clamp(52px, 7vw, 96px) clamp(20px, 5vw, 64px);
  background:
    radial-gradient(70% 130% at 12% 0%, rgba(59, 130, 246, 0.32) 0%, transparent 58%),
    linear-gradient(135deg, #0f223a 0%, #12315a 100%);
  color: #ffffff;
}

.about-mission-inner {
  display: grid;
  grid-template-columns: minmax(0, 0.32fr) minmax(0, 1fr);
  gap: clamp(24px, 5vw, 72px);
  max-width: var(--container-max);
  margin: 0 auto;
}

.about-mission-label {
  margin: 6px 0 0;
  color: #8fc0ff;
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.16em;
}

.about-mission h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.6rem, 3vw, 2.6rem);
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.22;
}

.about-mission-inner p:last-child {
  max-width: 62ch;
  margin: var(--space-4) 0 0;
  color: rgba(255, 255, 255, 0.72);
  font-size: var(--text-base);
  line-height: var(--leading-relaxed);
}

/* ---------- Story ---------- */

.about-story {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: clamp(28px, 5vw, 72px);
  max-width: var(--container-max);
  margin: 0 auto;
  padding: clamp(52px, 7vw, 96px) clamp(20px, 5vw, 64px);
}

.about-story-copy .about-eyebrow {
  margin-top: 0;
}

.about-story h2,
.about-section-head h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3.2vw, 2.75rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.12;
}

.about-quote {
  margin: var(--space-6) 0 0;
  padding: var(--space-3) 0 var(--space-3) var(--space-5);
  border-left: 3px solid var(--brand-primary);
  color: var(--text-secondary);
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  line-height: var(--leading-snug);
}

.about-story-body {
  display: grid;
  gap: var(--space-5);
  align-content: center;
}

.about-story-body p {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-base);
  line-height: var(--leading-relaxed);
}

/* ---------- Shared section heading ---------- */

.about-section-head {
  max-width: 720px;
  margin: 0 auto var(--space-8);
  text-align: center;
}

.about-section-head .about-eyebrow {
  margin-top: 0;
}

.about-section-intro {
  margin: var(--space-3) auto 0;
  color: var(--text-secondary);
  font-size: var(--text-base);
  line-height: var(--leading-relaxed);
}

/* ---------- Values ---------- */

.about-values {
  padding: clamp(52px, 6vw, 88px) clamp(20px, 5vw, 64px);
  background: var(--bg-subtle);
  border-top: 1px solid var(--border-subtle);
  border-bottom: 1px solid var(--border-subtle);
}

.about-values-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: var(--space-4);
  max-width: var(--container-max);
  margin: 0 auto;
}

.about-value-card {
  padding: var(--space-6);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  transition:
    border-color var(--duration-base) var(--ease-standard),
    box-shadow var(--duration-base) var(--ease-standard),
    transform var(--duration-base) var(--ease-standard);
}

.about-value-card:hover {
  border-color: var(--brand-primary-border);
  box-shadow: var(--shadow-sm);
  transform: translateY(-3px);
}

.about-value-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-4);
}

.about-value-icon {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
}

.about-value-number {
  color: var(--text-dim);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 600;
}

.about-value-card h3 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.about-value-card p {
  margin: var(--space-2) 0 0;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
}

/* ---------- Systems ---------- */

.about-systems {
  padding: clamp(52px, 7vw, 96px) clamp(20px, 5vw, 64px);
}

.about-systems-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: var(--space-3);
  max-width: var(--container-max);
  margin: 0 auto;
}

.about-system {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  color: var(--text-primary);
  text-align: left;
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard),
    transform var(--duration-fast) var(--ease-standard);
}

.about-system:hover {
  border-color: var(--chip-color, var(--brand-primary-border));
  background: var(--chip-soft, var(--bg-hover));
  transform: translateY(-2px);
}

.about-system-icon {
  display: grid;
  flex: none;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: var(--radius-sm);
  background: var(--chip-soft, var(--bg-subtle));
  color: var(--chip-color, var(--brand-primary));
}

.about-system-name {
  flex: 1;
  min-width: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  line-height: var(--leading-snug);
}

.about-system-arrow {
  flex: none;
  color: var(--text-dim);
  transition: color var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard);
}

.about-system:hover .about-system-arrow {
  color: var(--chip-color, var(--brand-primary));
  transform: translate(2px, -2px);
}

.about-systems-hint {
  max-width: var(--container-max);
  margin: var(--space-4) auto 0;
  color: var(--text-muted);
  font-size: var(--text-xs);
  text-align: center;
}

/* ---------- Steps ---------- */

.about-steps {
  padding: 0 clamp(20px, 5vw, 64px) clamp(52px, 7vw, 96px);
}

.about-steps-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(20px, 3vw, 44px);
  max-width: var(--container-max);
  margin: 0 auto;
  padding: 0;
  list-style: none;
}

.about-step {
  padding-top: var(--space-5);
  border-top: 2px solid var(--border-subtle);
}

.about-step-number {
  color: var(--brand-primary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.12em;
}

.about-step h3 {
  margin: var(--space-3) 0 0;
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: var(--leading-snug);
}

.about-step p {
  margin: var(--space-2) 0 0;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
}

/* ---------- CTA ---------- */

.about-cta {
  padding: 0 clamp(20px, 5vw, 64px) clamp(64px, 8vw, 112px);
}

.about-cta-card {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: clamp(36px, 5vw, 68px) clamp(24px, 4vw, 56px);
  border: 1px solid var(--brand-primary-border);
  border-radius: var(--radius-xl);
  background:
    radial-gradient(60% 120% at 50% 0%, color-mix(in srgb, var(--brand-primary) 12%, transparent) 0%, transparent 64%),
    var(--bg-surface);
  text-align: center;
}

.about-cta-card h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 3.4vw, 2.75rem);
  font-weight: 800;
  letter-spacing: -0.035em;
}

.about-cta-card p {
  max-width: 52ch;
  margin: var(--space-3) auto 0;
  color: var(--text-secondary);
  font-size: var(--text-base);
  line-height: var(--leading-relaxed);
}

/* ---------- Reveal animation ---------- */

[data-reveal] {
  opacity: 0;
  transform: translateY(22px);
  transition:
    opacity var(--duration-slow) var(--ease-standard),
    transform 0.55s var(--ease-standard);
}

[data-reveal].is-visible {
  opacity: 1;
  transform: none;
}

/* ---------- Responsive ---------- */

@media (max-width: 960px) {
  .about-hero {
    grid-template-columns: minmax(0, 1fr);
  }

  .about-mission-inner {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }

  .about-story {
    grid-template-columns: minmax(0, 1fr);
  }

  .about-steps-list {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 760px) {
  .about-page {
    padding-top: var(--navbar-height-mobile);
  }

  .about-hero {
    padding-top: var(--space-8);
  }

  .about-actions .about-btn {
    flex: 1 1 auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .about-btn,
  .about-value-card,
  .about-system,
  .about-system-arrow {
    transition: none;
  }

  [data-reveal] {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
