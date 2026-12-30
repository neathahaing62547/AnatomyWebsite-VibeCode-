import { createRouter, createWebHistory } from 'vue-router'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('../views/HomeView.vue') },
    { path: '/benefits', name: 'benefits', component: () => import('../views/BenefitsView.vue') },
    { path: '/about', name: 'about', component: () => import('../views/AboutView.vue') },
    { path: '/contact', name: 'contact', component: () => import('../views/ContactView.vue') },
    { path: '/auth', name: 'auth', component: () => import('../views/AuthView.vue') },
    { path: '/images', redirect: { name: 'anatomy-library' } },
    { path: '/anatomy-library', name: 'anatomy-library', component: () => import('../views/ImagesView.vue') },
    { path: '/dashboard', name: 'dashboard', component: () => import('../views/AnatomyView.vue') },
    { path: '/anatomy', name: 'anatomy', component: () => import('../views/AnatomyView.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFoundView.vue') },
  ],
})
