import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import i18n from './locales'
import './styles/tokens.css'
import './styles/base.css'
import './style.css'
import './auth.css'
import App from './App.vue'
import { initializeTheme } from './useTheme.js'

initializeTheme()
createApp(App).use(createPinia()).use(router).use(i18n).mount('#app')
