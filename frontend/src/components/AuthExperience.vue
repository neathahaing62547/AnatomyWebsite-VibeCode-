<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../services/api.js'
import { useAuthStore } from '../stores/auth.js'

const props = defineProps({ standalone: { type: Boolean, default: false }, initialMode: { type: String, default: 'login' } })
const emit = defineEmits(['success'])
const route = useRoute()
const auth = useAuthStore()
const mode = ref(props.initialMode === 'register' ? 'register' : 'login')
const passwordVisible = ref(false)
const confirmVisible = ref(false)
const notice = ref('')
const error = ref('')
const errors = ref({})
const form = ref({ name: '', username: '', email: '', password: '', password_confirmation: '', remember: true, terms: false })

onMounted(() => {
  if (route.query.verified === '1') notice.value = 'Email verified. You can now use your account.'
})

function clearFeedback() {
  error.value = ''
  notice.value = ''
  errors.value = {}
}
function fieldError(name) { return errors.value?.[name]?.[0] || '' }
function messageFromFailure(reason) {
  errors.value = reason.response?.data?.errors || {}
  if ((reason.response?.status ?? 0) >= 500) {
    return 'Account services are temporarily unavailable. Please try again shortly.'
  }
  return reason.response?.data?.message || 'We could not complete that request. Please try again.'
}
async function sendCsrf() { await api.get('/auth/csrf-cookie') }

async function submit() {
  clearFeedback()
  try {
    if (mode.value === 'login') {
      await auth.login({ username: form.value.username, password: form.value.password, remember: form.value.remember })
      emit('success')
    } else {
      await auth.register({ ...form.value })
      emit('success')
    }
  } catch (reason) {
    error.value = messageFromFailure(reason)
  }
}
async function resendVerification() {
  clearFeedback()
  try {
    await sendCsrf()
    const { data } = await api.post('/auth/verification-notification')
    notice.value = data.message
  } catch (reason) {
    error.value = messageFromFailure(reason)
  }
}
</script>
<template>
  <div class="auth-experience" :class="{ 'auth-standalone': props.standalone }">
    <section class="auth-form-side">
      <header class="auth-brand"><img src="/anatomy-logo.png" alt=""><strong>Anatomy</strong><span>Medical
          learning</span></header>
      <div class="auth-form-wrap">
        <p class="auth-eyebrow">ANATOMY LEARNING PLATFORM</p>
        <template v-if="mode === 'login'">
          <h1>Welcome back</h1>
          <p class="auth-intro">Sign in to access your saved anatomy references and learning progress.</p>
        </template>
        <template v-else-if="mode === 'register'">
          <h1>Create your account</h1>
          <p class="auth-intro">Save anatomy references and keep your learning in one place.</p>
        </template>

        <p v-if="notice" class="auth-feedback success" role="status">{{ notice }}</p>
        <p v-if="error" class="auth-feedback error" role="alert">{{ error }}</p>
        <form class="auth-form" @submit.prevent="submit">
          <label v-if="mode === 'register'" class="auth-field">Full name
            <input v-model.trim="form.name" autocomplete="name" required maxlength="120"
              :aria-invalid="Boolean(fieldError('name'))">
            <small v-if="fieldError('name')">{{ fieldError('name') }}</small>
          </label>
          <label v-if="mode === 'login' || mode === 'register'" class="auth-field">Username
            <input v-model.trim="form.username" autocomplete="username" required minlength="3" maxlength="30"
              autocapitalize="none" :aria-invalid="Boolean(fieldError('username'))">
            <small v-if="fieldError('username')">{{ fieldError('username') }}</small>
          </label>
          <label v-if="mode === 'register'" class="auth-field">Email address
            <input v-model.trim="form.email" type="email" autocomplete="email" required maxlength="254"
              :aria-invalid="Boolean(fieldError('email'))">
            <small v-if="fieldError('email')">{{ fieldError('email') }}</small>
          </label>
          <label class="auth-field">Password
            <span class="auth-password-wrap"><input v-model="form.password"
                :type="passwordVisible ? 'text' : 'password'"
                :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" required minlength="10"
                maxlength="128"><button type="button" @click="passwordVisible = !passwordVisible">{{ passwordVisible ?
                'Hide' :
                'Show' }}</button></span>
            <small v-if="fieldError('password')">{{ fieldError('password') }}</small>
          </label>
          <label v-if="mode === 'register'" class="auth-field">Confirm password
            <span class="auth-password-wrap"><input v-model="form.password_confirmation"
                :type="confirmVisible ? 'text' : 'password'" autocomplete="new-password" required minlength="10"
                maxlength="128"><button type="button" @click="confirmVisible = !confirmVisible">{{ confirmVisible ?
                'Hide' :
                'Show' }}</button></span>
          </label>
          <div v-if="mode === 'login'" class="auth-form-options">
            <label class="auth-check"><input v-model="form.remember" type="checkbox"> Remember me</label>
          </div>
          <label v-if="mode === 'register'" class="auth-check auth-terms"><input v-model="form.terms" type="checkbox"
              required>
            I agree to the terms and privacy policy.</label>
          <button class="auth-submit" type="submit" :disabled="auth.loading">{{ auth.loading ? 'Please wait…' : mode ===
            'login'
            ? 'Sign in' : 'Create account' }}</button>
        </form>

        <template v-if="mode === 'login' || mode === 'register'">
          <div class="auth-divider"><span>or</span></div>
          <button class="auth-google" type="button" disabled
            title="Google sign-in is not configured for this project"><span class="google-mark">G</span> Continue with
            Google <small>Not configured</small></button>
        </template>
        <p v-if="mode === 'login'" class="auth-switch">New to Anatomy? <button class="auth-text-button"
            @click="clearFeedback(); mode = 'register'">Create an account</button></p>
        <p v-else-if="mode === 'register'" class="auth-switch">Already have an account? <button class="auth-text-button"
            @click="clearFeedback(); mode = 'login'">Sign in</button></p>
        <button v-if="auth.user && !auth.user.email_verified_at" class="auth-verify-link"
          @click="resendVerification">Resend
          email verification</button>
      </div>
      <footer class="auth-footer">© Anatomy · Evidence informed anatomy learning</footer>
    </section>
    <aside v-if="props.standalone" class="auth-visual" aria-label="Human anatomy educational illustration">
      <div class="auth-visual-copy"><span>UNDERSTAND THE HUMAN BODY</span>
        <h2>Learn anatomy with clarity.</h2>
        <p>Explore detailed anatomy references alongside an interactive 3D body model.</p>
      </div>
      <img src="/landing/home-hero-cutout.png"
        alt="Medical anatomy portrait showing facial, chest, and shoulder muscles" loading="lazy">
      <div class="auth-visual-note">Interactive anatomy · Image library · Medical references</div>
    </aside>
  </div>
</template>
