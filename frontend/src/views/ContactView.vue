<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import SiteNavbar from '../components/SiteNavbar.vue'

const router = useRouter()
const { locale } = useI18n()
const form = ref({ name: '', email: '', subject: '', message: '' })
const status = ref({ type: '', text: '' })
const contactRecipient = (import.meta.env.VITE_CONTACT_EMAIL || '').trim()

const copy = {
  en: {
    eyebrow: 'CONTACT ANATOMY 3D',
    title: 'Let’s talk about anatomy.',
    intro: 'Have a question, suggestion, or idea for using Anatomy 3D? Send us a message.',
    noteTitle: 'Get in touch',
    note: 'We welcome questions, feedback, and collaboration about anatomy learning.',
    response: 'Tell us a little about how we can help.',
    formTitle: 'Send us a message',
    name: 'Your name',
    email: 'Email address',
    subject: 'Subject',
    message: 'Your message',
    namePlaceholder: 'Enter your name',
    emailPlaceholder: 'you@example.com',
    subjectPlaceholder: 'What is this about?',
    messagePlaceholder: 'Write your message here...',
    send: 'Send message',
    emailMissing: 'Email delivery is not configured yet. Set VITE_CONTACT_EMAIL in the frontend environment before sending messages.',
    emailDraft: 'Your email app should open with this message. Review and send it there.',
    required: 'Please complete all fields with a valid email address.',
  },
  km: {
    eyebrow: 'ទំនាក់ទំនង ANATOMY 3D',
    title: 'មកនិយាយអំពីកាយវិភាគវិទ្យា។',
    intro: 'មានសំណួរ សំណើ ឬគំនិតអំពីការប្រើប្រាស់ Anatomy 3D មែនទេ? ផ្ញើសារមកយើង។',
    noteTitle: 'ទាក់ទងមកយើង',
    note: 'យើងស្វាគមន៍សំណួរ មតិយោបល់ និងកិច្ចសហការអំពីការសិក្សាកាយវិភាគវិទ្យា។',
    response: 'ប្រាប់យើងបន្តិចអំពីរបៀបដែលយើងអាចជួយអ្នកបាន។',
    formTitle: 'ផ្ញើសារមកយើង',
    name: 'ឈ្មោះរបស់អ្នក',
    email: 'អាសយដ្ឋានអ៊ីមែល',
    subject: 'ប្រធានបទ',
    message: 'សាររបស់អ្នក',
    namePlaceholder: 'បញ្ចូលឈ្មោះរបស់អ្នក',
    emailPlaceholder: 'you@example.com',
    subjectPlaceholder: 'តើសារនេះនិយាយអំពីអ្វី?',
    messagePlaceholder: 'សរសេរសាររបស់អ្នកនៅទីនេះ...',
    send: 'ផ្ញើសារ',
    emailMissing: 'មិនទាន់បានកំណត់ការផ្ញើអ៊ីមែលទេ។ កំណត់ VITE_CONTACT_EMAIL ក្នុងបរិស្ថាន frontend មុនពេលផ្ញើសារ។',
    emailDraft: 'កម្មវិធីអ៊ីមែលរបស់អ្នកគួរតែបើកជាមួយសារនេះ។ សូមពិនិត្យ និងផ្ញើពីទីនោះ។',
    required: 'សូមបំពេញគ្រប់ប្រអប់ និងបញ្ចូលអាសយដ្ឋានអ៊ីមែលត្រឹមត្រូវ។',
  },
  fr: {
    eyebrow: 'CONTACT ANATOMY 3D',
    title: 'Parlons d’anatomie.',
    intro: 'Une question, une suggestion ou une idée pour Anatomy 3D ? Envoyez-nous un message.',
    noteTitle: 'Contactez-nous',
    note: 'Vos questions, commentaires et propositions de collaboration sur l’apprentissage de l’anatomie sont les bienvenus.',
    response: 'Dites-nous comment nous pouvons vous aider.',
    formTitle: 'Envoyez-nous un message',
    name: 'Votre nom',
    email: 'Adresse e-mail',
    subject: 'Sujet',
    message: 'Votre message',
    namePlaceholder: 'Saisissez votre nom',
    emailPlaceholder: 'vous@exemple.com',
    subjectPlaceholder: 'Quel est le sujet ?',
    messagePlaceholder: 'Écrivez votre message ici...',
    send: 'Envoyer le message',
    emailMissing: 'L’envoi par e-mail n’est pas encore configuré. Définissez VITE_CONTACT_EMAIL dans l’environnement frontend avant l’envoi.',
    emailDraft: 'Votre application de messagerie devrait s’ouvrir avec ce message. Vérifiez-le puis envoyez-le depuis cette application.',
    required: 'Veuillez remplir tous les champs avec une adresse e-mail valide.',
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

function submitContact() {
  if (!contactRecipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactRecipient)) {
    status.value = { type: 'error', text: text.value.emailMissing }
    return
  }

  const { name, email, subject, message } = form.value
  if (![name, email, subject, message].every((value) => value.trim())) {
    status.value = { type: 'error', text: text.value.required }
    return
  }

  const body = [
    `${text.value.name}: ${name.trim()}`,
    `${text.value.email}: ${email.trim()}`,
    '',
    message.trim(),
  ].join('\n')
  const mailto = `mailto:${contactRecipient}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(body)}`
  window.location.href = mailto
  status.value = { type: 'info', text: text.value.emailDraft }
}

onMounted(() => {
  const savedLocale = localStorage.getItem('anatomy-locale')
  if (savedLocale && ['km', 'en', 'fr'].includes(savedLocale)) setLocale(savedLocale)
})
</script>

<template>
  <main class="contact-page">
    <SiteNavbar @open="openExplore" />

    <section class="contact-main" aria-labelledby="contact-title">
      <div class="contact-intro">
        <p class="contact-eyebrow">{{ text.eyebrow }}</p>
        <h1 id="contact-title">{{ text.title }}</h1>
        <p class="contact-intro-copy">{{ text.intro }}</p>
        <aside class="contact-note">
          <span class="contact-note-icon" aria-hidden="true">✉</span>
          <h2>{{ text.noteTitle }}</h2>
          <p>{{ text.note }}</p>
          <small>{{ text.response }}</small>
        </aside>
      </div>

      <form class="contact-form" @submit.prevent="submitContact">
        <h2>{{ text.formTitle }}</h2>
        <div class="contact-form-row">
          <label class="contact-field">
            <span>{{ text.name }}</span>
            <input v-model="form.name" autocomplete="name" maxlength="100" required :placeholder="text.namePlaceholder">
          </label>
          <label class="contact-field">
            <span>{{ text.email }}</span>
            <input v-model="form.email" type="email" autocomplete="email" maxlength="254" required :placeholder="text.emailPlaceholder">
          </label>
        </div>
        <label class="contact-field">
          <span>{{ text.subject }}</span>
          <input v-model="form.subject" maxlength="160" required :placeholder="text.subjectPlaceholder">
        </label>
        <label class="contact-field">
          <span>{{ text.message }}</span>
          <textarea v-model="form.message" rows="6" maxlength="5000" required :placeholder="text.messagePlaceholder"></textarea>
        </label>
        <button class="contact-submit" type="submit">{{ text.send }} <span>↗</span></button>
        <p v-if="status.text" class="contact-status" :class="status.type" :role="status.type === 'error' ? 'alert' : 'status'" aria-live="polite">
          {{ status.text }}
        </p>
      </form>
    </section>
  </main>
</template>

<style scoped>
.contact-page {
  min-height: 100vh;
  padding-top: 82px;
  background: #f5f7fb;
  color: #171d27;
}

.contact-header {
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

.contact-header.navbar-hidden {
  transform: translateY(-110%);
  opacity: 0;
  pointer-events: none;
}

.contact-brand {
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

.contact-menu-panel {
  display: contents;
}

.contact-nav {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  align-items: center;
  gap: clamp(8px, 1.5vw, 22px);
  transform: translate(-50%, -50%);
}

.contact-nav button,
.contact-login {
  padding: 8px 10px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #344151;
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
  transition: background-color .18s ease, color .18s ease;
}

.contact-nav button.active {
  color: #67818f;
}

.contact-languages {
  order: 1;
  display: flex;
  gap: 0;
  margin-left: auto;
}

.contact-languages button {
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

.contact-languages button.active {
  color: #172230;
  font-weight: 800;
}

.contact-login {
  flex: none;
  padding: 9px 10px;
  background: transparent;
}

.contact-menu-actions {
  order: 2;
  display: flex;
  align-items: center;
  gap: 8px;
}

.contact-menu-toggle {
  display: none;
}

.contact-signup {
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

.contact-main {
  display: grid;
  grid-template-columns: minmax(0, .85fr) minmax(420px, 1.15fr);
  gap: clamp(32px, 6vw, 88px);
  align-items: start;
  max-width: 1320px;
  margin: 0 auto;
  padding: clamp(56px, 7vw, 96px) 6%;
}

.contact-intro,
.contact-form {
  animation: contact-content-enter .62s cubic-bezier(.2, .75, .25, 1) both;
}

.contact-form {
  animation-delay: .1s;
}

@keyframes contact-content-enter {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .contact-intro,
  .contact-form {
    animation: none;
  }
}

.contact-intro {
  padding-top: 20px;
}

.contact-eyebrow {
  margin: 0 0 16px;
  color: #657f91;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .16em;
}

.contact-intro h1 {
  margin: 0;
  color: #171d27;
  font-size: clamp(42px, 5vw, 66px);
  font-weight: 850;
  letter-spacing: -.06em;
  line-height: .99;
}

.contact-intro-copy {
  margin: 22px 0 0;
  color: #5b6776;
  font-size: 16px;
  line-height: 1.7;
}

.contact-note {
  margin-top: 46px;
  padding: 26px;
  border: 1px solid #e2e9f1;
  border-radius: 20px;
  background: linear-gradient(145deg, #fff, #f3f7fb);
  box-shadow: 0 16px 38px rgba(49, 69, 94, .06);
}

.contact-note-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 50%;
  background: #eaf0f6;
  color: #536c84;
  font-size: 20px;
}

.contact-note h2 {
  margin: 20px 0 8px;
  color: #202a37;
  font-size: 20px;
  font-weight: 800;
}

.contact-note p,
.contact-note small {
  color: #657181;
  font-size: 14px;
  line-height: 1.6;
}

.contact-note p {
  margin: 0;
}

.contact-note small {
  display: block;
  margin-top: 12px;
}

.contact-form {
  display: grid;
  gap: 18px;
  padding: clamp(24px, 3.5vw, 42px);
  border: 1px solid #e5ebf2;
  border-radius: 24px;
  background: #fff;
  box-shadow: 0 22px 55px rgba(49, 69, 94, .08);
}

.contact-form h2 {
  margin: 0 0 4px;
  color: #202a37;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -.03em;
}

.contact-form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.contact-field {
  display: grid;
  gap: 8px;
  color: #384657;
  font-size: 13px;
  font-weight: 700;
}

.contact-field input,
.contact-field textarea {
  width: 100%;
  border: 1px solid #dfe6ee;
  border-radius: 11px;
  outline: none;
  background: #fbfcfe;
  color: #202a37;
  font: inherit;
  font-size: 14px;
  font-weight: 400;
  transition: border-color .2s, box-shadow .2s;
}

.contact-field input {
  min-height: 46px;
  padding: 0 13px;
}

.contact-field textarea {
  min-height: 145px;
  padding: 12px 13px;
  resize: vertical;
}

.contact-field input:focus,
.contact-field textarea:focus {
  border-color: #839eaf;
  box-shadow: 0 0 0 3px rgba(131, 158, 175, .16);
}

.contact-field input::placeholder,
.contact-field textarea::placeholder {
  color: #9aa5b2;
}

.contact-submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  justify-self: start;
  min-height: 46px;
  padding: 0 18px;
  border: 1px solid #263342;
  border-radius: 999px;
  background: #263342;
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

.contact-submit span {
  font-size: 16px;
}

.contact-status {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
}

.contact-status.error {
  color: #a63e3e;
}

.contact-status.info {
  color: #386b54;
}

@media(max-width:850px) {
  .contact-header {
    gap: 8px;
  }

  .contact-brand {
    font-size: 20px;
  }

  .contact-nav {
    gap: 0;
  }

  .contact-nav button,
  .contact-login {
    padding: 8px 7px;
    font-size: 14px;
  }

  .contact-languages button {
    padding: 7px 4px;
    font-size: 10px;
  }

  .contact-signup {
    padding: 8px 12px;
    font-size: 10px;
  }

  .contact-main {
    grid-template-columns: 1fr;
    max-width: 720px;
  }

  .contact-intro {
    padding-top: 0;
  }
}

@media(max-width:850px) {
  .contact-page {
    padding-top: 110px;
  }

  .contact-header {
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

  .contact-menu-panel {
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

  .contact-header.menu-open .contact-menu-panel {
    display: grid;
    gap: 8px;
  }

  .contact-brand {
    grid-area: brand;
    font-size: 19px;
  }

  .contact-nav {
    position: static;
    display: grid;
    grid-template-columns: 1fr;
    width: 100%;
    justify-content: stretch;
    gap: 0;
    margin: 0;
    transform: none;
  }

  .contact-nav button {
    padding: 11px 12px;
    font-size: 15px;
    text-align: left;
  }

  .contact-languages {
    grid-area: languages;
    justify-self: end;
    margin-left: 0;
  }

  .contact-languages button {
    padding: 5px 2px;
    font-size: 9px;
    gap: 2px;
  }

  .contact-brand {
    font-size: 18px;
  }

  .site-brand-logo {
    width: 36px;
    height: 36px;
  }

  .contact-login {
    padding: 6px;
    font-size: 9px;
  }

  .contact-signup {
    padding: 6px 9px;
    font-size: 9px;
  }

  .contact-menu-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    padding-top: 6px;
    border-top: 1px solid #e8edf2;
  }

  .contact-menu-actions .contact-login,
  .contact-menu-actions .contact-signup {
    width: 100%;
    min-height: 38px;
    border-radius: 10px;
  }

  .contact-menu-actions .contact-login {
    border: 1px solid #dfe6ed;
    background: #fff;
  }

  .contact-menu-toggle {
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

  .contact-menu-toggle span {
    display: block;
    width: 16px;
    height: 2px;
    border-radius: 2px;
    background: #27394b;
    transition: transform .18s ease, opacity .18s ease;
  }

  .contact-header.menu-open .contact-menu-toggle span:first-child {
    transform: translateY(6px) rotate(45deg);
  }

  .contact-header.menu-open .contact-menu-toggle span:nth-child(2) {
    opacity: 0;
  }

  .contact-header.menu-open .contact-menu-toggle span:last-child {
    transform: translateY(-6px) rotate(-45deg);
  }

  .contact-main {
    gap: 28px;
    padding: 48px 20px 64px;
  }

  .contact-intro h1 {
    font-size: clamp(38px, 10vw, 54px);
  }

  .contact-note {
    margin-top: 28px;
    padding: 20px;
  }

  .contact-form {
    gap: 15px;
    padding: 22px 18px;
    border-radius: 20px;
  }

  .contact-form h2 {
    font-size: 22px;
  }

  .contact-form-row {
    grid-template-columns: 1fr;
  }
}

@media(prefers-reduced-motion:reduce) {
  .contact-header {
    transition: none;
  }

  .contact-field input,
  .contact-field textarea {
    transition: none;
  }
}
</style>
