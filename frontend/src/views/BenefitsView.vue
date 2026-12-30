<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import SiteNavbar from '../components/SiteNavbar.vue'
const Organ3D = defineAsyncComponent(() => import('../components/Organ3D.vue'))

const router = useRouter()
const { locale } = useI18n()
const benefitsGrid = ref(null)
const benefitsVisible = ref(false)
let benefitsObserver

const copy = {
  en: {
    eyebrow: 'WHY ANATOMY 3D',
    title: 'Learn anatomy with clarity and confidence.',
    intro: 'Make studying the human body easier and more engaging with interactive 3D models, clear visual exploration, and learning tools designed for curiosity.',
    heroHint: 'DRAG TO ROTATE · INTERACTIVE 3D',
    sectionTitle: 'A better way to explore anatomy',
    sectionIntro: 'Move beyond memorizing diagrams. Explore structures, see how systems connect, and learn at your own pace.',
    benefits: [
      { title: 'Explore in realistic 3D', description: 'Rotate anatomical models and examine organs from different angles.' },
      { title: 'Understand body systems', description: 'Explore 11 body systems and see how structures work together.' },
      { title: 'Inspect individual structures', description: 'Select clickable model details to focus on specific anatomy.' },
      { title: 'Learn by interaction', description: 'Use exploded views and model controls to explore anatomy in layers.' },
      { title: 'Study in your language', description: 'Switch between Khmer, English, and French as you learn.' },
      { title: 'Learn at your own pace', description: 'Take time to review detailed descriptions and build understanding.' },
    ],
    closingTitle: 'Ready to explore the human body?',
    closingText: 'Start with an interactive model and discover anatomy in 3D.',
    cta: 'Explore anatomy',
  },
  km: {
    eyebrow: 'ហេតុអ្វីជ្រើសរើស ANATOMY 3D',
    title: 'រៀនកាយវិភាគវិទ្យាឱ្យកាន់តែច្បាស់ និងមានទំនុកចិត្ត។',
    intro: 'ធ្វើឱ្យការសិក្សារាងកាយមនុស្សកាន់តែងាយស្រួល និងទាក់ទាញ ដោយប្រើម៉ូដែល 3D អន្តរកម្ម ការស្វែងយល់តាមរូបភាព និងឧបករណ៍សិក្សាដែលជំរុញការចង់ដឹង។',
    heroHint: 'អូសដើម្បីបង្វិល · 3D អន្តរកម្ម',
    sectionTitle: 'វិធីស្វែងយល់កាយវិភាគវិទ្យាដែលកាន់តែប្រសើរ',
    sectionIntro: 'កុំត្រឹមតែចងចាំតាមរូបភាព។ ស្វែងយល់ពីរចនាសម្ព័ន្ធ មើលទំនាក់ទំនងរវាងប្រព័ន្ធ និងរៀនតាមល្បឿនរបស់អ្នក។',
    benefits: [
      { title: 'ស្វែងយល់ជា 3D បែបប្រាកដនិយម', description: 'បង្វិលម៉ូដែលកាយវិភាគវិទ្យា និងពិនិត្យសរីរាង្គពីមុំផ្សេងៗ។' },
      { title: 'យល់ពីប្រព័ន្ធរាងកាយ', description: 'ស្វែងយល់ពីប្រព័ន្ធរាងកាយ ១១ និងមើលពីរបៀបដែលរចនាសម្ព័ន្ធធ្វើការជាមួយគ្នា។' },
      { title: 'ពិនិត្យរចនាសម្ព័ន្ធនីមួយៗ', description: 'ជ្រើសរើសព័ត៌មានលម្អិតដែលអាចចុចបាន ដើម្បីផ្តោតលើកាយវិភាគវិទ្យាជាក់លាក់។' },
      { title: 'រៀនតាមរយៈអន្តរកម្ម', description: 'ប្រើទិដ្ឋភាពបំបែក និងឧបករណ៍ម៉ូដែល ដើម្បីស្វែងយល់កាយវិភាគវិទ្យាជាស្រទាប់ៗ។' },
      { title: 'រៀនជាភាសារបស់អ្នក', description: 'ប្តូររវាងភាសាខ្មែរ អង់គ្លេស និងបារាំងពេលសិក្សា។' },
      { title: 'រៀនតាមល្បឿនរបស់អ្នក', description: 'ចំណាយពេលអានការពិពណ៌នាលម្អិត និងបង្កើនការយល់ដឹង។' },
    ],
    closingTitle: 'ត្រៀមស្វែងយល់ពីរាងកាយមនុស្សហើយឬនៅ?',
    closingText: 'ចាប់ផ្តើមជាមួយម៉ូដែលអន្តរកម្ម និងស្វែងយល់កាយវិភាគវិទ្យាជា 3D។',
    cta: 'ស្វែងយល់កាយវិភាគវិទ្យា',
  },
  fr: {
    eyebrow: 'POURQUOI ANATOMY 3D',
    title: 'Apprenez l’anatomie avec clarté et confiance.',
    intro: 'Étudiez le corps humain plus facilement et de façon plus captivante grâce aux modèles 3D interactifs, à l’exploration visuelle et à des outils qui stimulent la curiosité.',
    heroHint: 'FAITES GLISSER POUR TOURNER · 3D INTERACTIVE',
    sectionTitle: 'Une meilleure façon d’explorer l’anatomie',
    sectionIntro: 'Allez au-delà de la mémorisation des schémas. Explorez les structures, découvrez leurs liens et apprenez à votre rythme.',
    benefits: [
      { title: 'Explorez en 3D réaliste', description: 'Faites pivoter les modèles anatomiques et observez les organes sous différents angles.' },
      { title: 'Comprenez les systèmes', description: 'Explorez 11 systèmes du corps et découvrez comment les structures fonctionnent ensemble.' },
      { title: 'Examinez chaque structure', description: 'Sélectionnez les détails interactifs pour vous concentrer sur une structure anatomique.' },
      { title: 'Apprenez en interagissant', description: 'Utilisez les vues éclatées et les commandes pour explorer l’anatomie par couches.' },
      { title: 'Étudiez dans votre langue', description: 'Passez du khmer à l’anglais ou au français pendant votre apprentissage.' },
      { title: 'Apprenez à votre rythme', description: 'Prenez le temps de consulter les descriptions détaillées et de progresser.' },
    ],
    closingTitle: 'Prêt à explorer le corps humain ?',
    closingText: 'Commencez avec un modèle interactif et découvrez l’anatomie en 3D.',
    cta: 'Explorer l’anatomie',
  },
}

const text = computed(() => copy[locale.value] ?? copy.en)

function openExplore() {
  router.push({ name: 'dashboard', query: { model: 'thorax-organs' } })
}

function setLocale(value) {
  locale.value = value
  localStorage.setItem('anatomy-locale', value)
  document.documentElement.lang = value
}

onMounted(() => {
  const savedLocale = localStorage.getItem('anatomy-locale')
  if (savedLocale && ['km', 'en', 'fr'].includes(savedLocale)) setLocale(savedLocale)
  if (!('IntersectionObserver' in window)) {
    benefitsVisible.value = true
    return
  }
  benefitsObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    benefitsVisible.value = true
    benefitsObserver.disconnect()
  }, { rootMargin: '0px 0px -80px 0px' })
  if (benefitsGrid.value) benefitsObserver.observe(benefitsGrid.value)
})

onBeforeUnmount(() => benefitsObserver?.disconnect())
</script>

<template>
  <main class="benefits-page">
    <SiteNavbar @open="openExplore" />

    <section class="benefits-hero" aria-labelledby="benefits-title">
      <div class="benefits-hero-copy">
        <p class="benefits-eyebrow">{{ text.eyebrow }}</p>
        <h1 id="benefits-title">{{ text.title }}</h1>
        <p class="benefits-intro">{{ text.intro }}</p>
        <button class="benefits-cta" @click="openExplore">{{ text.cta }} <span>↗</span></button>
      </div>
      <div class="benefits-visual">
        <div class="benefits-orbit benefits-orbit-one"></div>
        <div class="benefits-orbit benefits-orbit-two"></div>
        <Organ3D class="benefits-organ-viewer" organ="human-muscle-figure" />
        <span class="benefits-visual-hint">{{ text.heroHint }}</span>
      </div>
    </section>

    <section class="benefits-content" aria-labelledby="benefits-list-title">
      <div class="benefits-section-heading">
        <p class="benefits-eyebrow">{{ text.eyebrow }}</p>
        <h2 id="benefits-list-title">{{ text.sectionTitle }}</h2>
        <p>{{ text.sectionIntro }}</p>
      </div>
      <div ref="benefitsGrid" class="benefits-grid" :class="{ 'is-visible': benefitsVisible }">
        <article v-for="(benefit, index) in text.benefits" :key="benefit.title" class="benefits-card">
          <span class="benefits-number">0{{ index + 1 }}</span>
          <h3>{{ benefit.title }}</h3>
          <p>{{ benefit.description }}</p>
        </article>
      </div>
    </section>

    <section class="benefits-closing">
      <h2>{{ text.closingTitle }}</h2>
      <p>{{ text.closingText }}</p>
      <button class="benefits-cta" @click="openExplore">{{ text.cta }} <span>↗</span></button>
    </section>
  </main>
</template>

<style scoped>
.benefits-page {
  min-height: 100vh;
  padding-top: 82px;
  background: #f5f7fb;
  color: #171d27;
}

.benefits-header {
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
  transform: translateY(0);
  transition: transform .28s ease, opacity .28s ease;
}

.benefits-header.navbar-hidden {
  transform: translateY(-110%);
  opacity: 0;
  pointer-events: none;
}

.benefits-brand {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #151c27;
  font-family: "Arial Black", Arial, sans-serif;
  font-size: 24px;
  font-weight: 900;
  letter-spacing: -.06em;
}

.site-brand-logo {
  flex: none;
  width: 44px;
  height: 44px;
  object-fit: contain;
}

.benefits-menu-panel {
  display: contents;
}

.benefits-nav {
  position: absolute;
  left: 50%;
  top: 50%;
  display: flex;
  align-items: center;
  gap: clamp(8px, 1.5vw, 22px);
  transform: translate(-50%, -50%);
}

.benefits-nav button,
.benefits-login {
  padding: 8px 10px;
  border-radius: 999px;
  border: 0;
  background: transparent;
  color: #344151;
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
  transition: background-color .18s ease, color .18s ease;
}

.benefits-nav button.active {
  color: #67818f;
}

.benefits-languages {
  order: 1;
  margin-left: auto;
  display: flex;
  gap: 0;
}

.benefits-languages button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 6px 5px;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #687485;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.benefits-languages button.active {
  color: #172230;
  font-weight: 800;
}

.benefits-login {
  flex: none;
  padding: 9px 10px;
  background: transparent;
}

.benefits-menu-actions {
  order: 2;
  display: flex;
  align-items: center;
  gap: 8px;
}

.benefits-menu-toggle {
  display: none;
}

.benefits-signup {
  flex: none;
  padding: 10px 16px;
  border: 1px solid #27313f;
  border-radius: 999px;
  background: transparent;
  color: #171d27;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.benefits-hero {
  display: grid;
  grid-template-columns: minmax(0, .9fr) minmax(360px, 1.1fr);
  align-items: center;
  gap: clamp(30px, 6vw, 84px);
  max-width: 1440px;
  min-height: 660px;
  margin: 0 auto;
  padding: 60px 6%;
}

.benefits-hero-copy {
  max-width: 620px;
  animation: benefits-rise .8s ease-out both;
}

.benefits-eyebrow {
  margin: 0 0 15px;
  color: #657f91;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .16em;
}

.benefits-hero h1 {
  margin: 0;
  color: #171d27;
  font-size: clamp(42px, 5vw, 70px);
  font-weight: 850;
  letter-spacing: -.06em;
  line-height: .99;
}

.benefits-intro {
  margin: 22px 0 0;
  color: #5b6776;
  font-size: 16px;
  line-height: 1.7;
}

.benefits-cta {
  display: inline-flex;
  align-items: center;
  gap: 13px;
  margin-top: 28px;
  padding: 10px 14px;
  border: 1px solid #263342;
  border-radius: 999px;
  background: #fff;
  color: #19212c;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
}

.benefits-cta span {
  display: grid;
  width: 23px;
  height: 23px;
  place-items: center;
  border: 1px solid #263342;
  border-radius: 50%;
}

.benefits-visual {
  position: relative;
  height: min(56vw, 620px);
  min-height: 430px;
  overflow: hidden;
  border: 1px solid #e3eaf2;
  border-radius: 30px;
  background: radial-gradient(ellipse at 50% 48%, #fff 0, #f8fafd 54%, #eaf0f7 100%);
  animation: benefits-rise .95s ease-out .12s both;
}

.benefits-organ-viewer {
  position: absolute !important;
  z-index: 1;
  inset: 0;
  width: 100%;
  height: 100%;
}

.benefits-orbit {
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

.benefits-orbit-two {
  width: 96%;
  opacity: .7;
}

.benefits-visual-hint {
  position: absolute;
  z-index: 2;
  bottom: 18px;
  left: 18px;
  padding: 10px 13px;
  border: 1px solid rgba(255, 255, 255, .9);
  border-radius: 999px;
  background: rgba(255, 255, 255, .82);
  color: #586d82;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .08em;
  pointer-events: none;
}

.benefits-content {
  padding: clamp(64px, 8vw, 104px) 6%;
  background: #fff;
}

.benefits-section-heading {
  max-width: 760px;
  margin: 0 auto 42px;
  text-align: center;
}

.benefits-section-heading h2 {
  margin: 0;
  color: #19212c;
  font-size: clamp(32px, 4vw, 52px);
  font-weight: 800;
  letter-spacing: -.05em;
  line-height: 1.05;
}

.benefits-section-heading>p:last-child {
  margin: 16px 0 0;
  color: #647181;
  font-size: 15px;
  line-height: 1.65;
}

.benefits-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  max-width: 1280px;
  margin: 0 auto;
}

.benefits-card {
  min-height: 205px;
  padding: 24px;
  border: 1px solid #e6ebf1;
  border-radius: 18px;
  background: linear-gradient(150deg, #fff, #f7f9fc);
  opacity: 0;
  transform: translateY(30px);
  transition: opacity .65s ease, transform .65s cubic-bezier(.2, .7, .25, 1);
}

.benefits-grid.is-visible .benefits-card {
  opacity: 1;
  transform: translateY(0);
}

.benefits-grid.is-visible .benefits-card:nth-child(1) { transition-delay: .04s; }
.benefits-grid.is-visible .benefits-card:nth-child(2) { transition-delay: .1s; }
.benefits-grid.is-visible .benefits-card:nth-child(3) { transition-delay: .16s; }
.benefits-grid.is-visible .benefits-card:nth-child(4) { transition-delay: .22s; }
.benefits-grid.is-visible .benefits-card:nth-child(5) { transition-delay: .28s; }
.benefits-grid.is-visible .benefits-card:nth-child(6) { transition-delay: .34s; }

.benefits-number {
  color: #7890aa;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: .08em;
}

.benefits-card h3 {
  margin: 30px 0 10px;
  color: #202a37;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.2;
}

.benefits-card p {
  margin: 0;
  color: #657181;
  font-size: 14px;
  line-height: 1.55;
}

.benefits-closing {
  padding: 68px 6% 82px;
  background: #eef3f8;
  text-align: center;
}

.benefits-closing h2 {
  margin: 0;
  color: #19212c;
  font-size: clamp(30px, 4vw, 48px);
  font-weight: 800;
  letter-spacing: -.05em;
}

.benefits-closing p {
  margin: 14px 0 0;
  color: #657181;
  font-size: 15px;
}

.benefits-closing .benefits-cta {
  margin-top: 23px;
}

@keyframes benefits-rise {
  from {
    opacity: 0;
    transform: translateY(26px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media(max-width:1050px) {
  .benefits-hero {
    grid-template-columns: 1fr 1fr;
  }
}

@media(max-width:850px) {
  .benefits-header {
    gap: 8px;
  }

  .benefits-brand {
    font-size: 20px;
  }

  .benefits-nav {
    gap: 0;
  }

  .benefits-nav button,
  .benefits-login {
    padding: 8px 7px;
    font-size: 14px;
  }

  .benefits-languages button {
    padding: 7px 4px;
    font-size: 10px;
  }

  .benefits-signup {
    padding: 8px 12px;
    font-size: 10px;
  }
}

@media(max-width:850px) {
  .benefits-page {
    padding-top: 110px;
  }

  .benefits-header {
    top: 0;
    left: 0;
    right: 0;
    height: auto;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: "brand languages toggle";
    gap: 4px 6px;
    padding: 8px 14px;
    border-radius: 0;
  }

  .benefits-menu-panel {
    display: none;
    position: absolute;
    z-index: 20;
    top: 100%;
    left: 0;
    right: 0;
    padding: 10px 14px;
    border-top: 1px solid #e8edf3;
    border-bottom: 1px solid #e8edf3;
    background: #fff;
  }

  .benefits-header.menu-open .benefits-menu-panel {
    display: grid;
    gap: 8px;
  }

  .benefits-nav {
    position: static;
    display: grid;
    grid-template-columns: 1fr;
    transform: none;
    margin: 0;
    width: 100%;
    justify-content: stretch;
    gap: 0;
  }

  .benefits-nav button {
    padding: 11px 12px;
    font-size: 15px;
    text-align: left;
  }

  .benefits-brand {
    grid-area: brand;
    font-size: 18px;
  }

  .site-brand-logo {
    width: 36px;
    height: 36px;
  }

  .benefits-languages {
    grid-area: languages;
    justify-self: end;
    margin-left: 0;
  }

  .benefits-languages button {
    padding: 5px 2px;
    font-size: 9px;
    gap: 2px;
  }

  .benefits-brand {
    font-size: 16px;
  }

  .benefits-login {
    padding: 6px;
    font-size: 9px;
  }

  .benefits-signup {
    padding: 6px 9px;
    font-size: 9px;
  }

  .benefits-menu-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    padding-top: 6px;
    border-top: 1px solid #e8edf2;
  }

  .benefits-menu-actions .benefits-login,
  .benefits-menu-actions .benefits-signup {
    width: 100%;
    min-height: 38px;
    border-radius: 10px;
  }

  .benefits-menu-actions .benefits-login {
    border: 1px solid #dfe6ed;
    background: #fff;
  }

  .benefits-menu-toggle {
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
    order: 3;
  }

  .benefits-menu-toggle span {
    display: block;
    width: 16px;
    height: 2px;
    border-radius: 2px;
    background: #27394b;
    transition: transform .18s ease, opacity .18s ease;
  }

  .benefits-header.menu-open .benefits-menu-toggle span:first-child {
    transform: translateY(6px) rotate(45deg);
  }

  .benefits-header.menu-open .benefits-menu-toggle span:nth-child(2) {
    opacity: 0;
  }

  .benefits-header.menu-open .benefits-menu-toggle span:last-child {
    transform: translateY(-6px) rotate(-45deg);
  }

  .benefits-hero {
    grid-template-columns: 1fr;
    gap: 32px;
    min-height: 0;
    padding: 56px 20px;
  }

  .benefits-hero h1 {
    font-size: clamp(40px, 11vw, 60px);
  }

  .benefits-visual {
    height: 75vw;
    min-height: 320px;
    max-height: 480px;
    border-radius: 22px;
  }

  .benefits-content {
    padding: 58px 20px;
  }

  .benefits-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .benefits-card {
    min-height: 0;
  }

  .benefits-card h3 {
    margin-top: 18px;
  }

  .benefits-closing {
    padding: 58px 20px 68px;
  }
}

@media(prefers-reduced-motion:reduce) {
  .benefits-header {
    transition: none;
  }

  .benefits-hero-copy,
  .benefits-visual {
    animation: none;
  }

  .benefits-card {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
