<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft } from 'lucide-vue-next'

const router = useRouter()

function goHome() {
  router.push({ name: 'home' })
}
</script>

<template>
  <main class="nf-page">
    <section class="nf-banner" aria-labelledby="nf-title">
      <div class="nf-orbit nf-orbit--outer" aria-hidden="true"></div>
      <div class="nf-orbit nf-orbit--inner" aria-hidden="true"></div>

      <span class="nf-badge">Error 404</span>

      <div class="nf-code" aria-hidden="true">
        <span>4</span>
        <span class="nf-zero">
          <svg viewBox="0 0 120 120" fill="none">
            <circle cx="60" cy="60" r="46" stroke="currentColor" stroke-width="10" stroke-dasharray="18 10" stroke-linecap="round" />
            <circle cx="60" cy="60" r="18" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="3" />
            <path d="M47 73L73 47" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
          </svg>
        </span>
        <span>4</span>
      </div>

      <h1 id="nf-title" class="nf-title">Page not found</h1>
      <p class="nf-subtitle">
        Sorry, the page you are looking for doesn’t exist or has been moved.
      </p>

      <button type="button" class="nf-home-btn" @click="goHome">
        <ArrowLeft :size="16" :stroke-width="2.2" aria-hidden="true" />
        <span>Go Home</span>
      </button>
    </section>
  </main>
</template>

<style scoped>
.nf-page {
  min-height: 100vh;
  min-height: 100svh;
  padding: clamp(20px, 5vw, 48px);
  display: grid;
  place-items: center;
  background:
    radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--brand-primary) 10%, transparent) 0%, transparent 56%),
    linear-gradient(135deg, var(--bg-canvas) 0%, var(--bg-elevated) 100%);
  color: var(--text-primary);
}

.nf-banner {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  width: min(760px, 100%);
  padding: clamp(44px, 7vw, 76px) clamp(24px, 6vw, 64px);
  border: 1px solid var(--border-subtle);
  border-radius: 28px;
  background: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  box-shadow: var(--shadow-lg);
  backdrop-filter: blur(14px);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  animation: nf-enter 0.45s var(--ease-standard) both;
}

.nf-orbit {
  position: absolute;
  z-index: -1;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--brand-primary) 14%, transparent);
  pointer-events: none;
}

.nf-orbit--outer {
  width: min(560px, 118%);
  aspect-ratio: 1;
  border-style: dashed;
}

.nf-orbit--inner {
  width: min(390px, 84%);
  aspect-ratio: 1;
}

.nf-badge {
  display: inline-flex;
  align-items: center;
  padding: 6px 14px;
  border: 1px solid var(--brand-primary-border);
  border-radius: var(--radius-pill);
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.nf-code {
  margin: 22px 0 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: clamp(8px, 2vw, 18px);
  font-family: var(--font-display);
  font-size: clamp(76px, 15vw, 132px);
  font-weight: 800;
  letter-spacing: -0.06em;
  line-height: 0.95;
  color: var(--text-primary);
  user-select: none;
}

.nf-zero {
  display: inline-flex;
  width: clamp(72px, 13vw, 116px);
  height: clamp(72px, 13vw, 116px);
  color: var(--brand-primary);
}

.nf-zero svg {
  width: 100%;
  height: 100%;
}

.nf-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(26px, 4vw, 38px);
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.15;
  color: var(--text-primary);
}

.nf-subtitle {
  margin: 12px 0 0;
  max-width: 44ch;
  color: var(--text-secondary);
  font-size: clamp(14px, 1.5vw, 16px);
  line-height: 1.6;
}

.nf-home-btn {
  margin-top: 28px;
  height: 46px;
  padding: 0 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border: 1px solid var(--brand-primary);
  border-radius: var(--radius-pill);
  background: var(--brand-primary);
  color: #ffffff;
  font-size: 14px;
  font-weight: 700;
  box-shadow: 0 12px 26px color-mix(in srgb, var(--brand-primary) 28%, transparent);
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard),
    transform var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard);
}

.nf-home-btn:hover {
  background: var(--brand-primary-hover);
  border-color: var(--brand-primary-hover);
  transform: translateY(-1px);
}

.nf-home-btn:active {
  transform: scale(0.98);
}

@keyframes nf-enter {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nf-banner {
    animation: none;
  }

  .nf-home-btn {
    transition: none;
  }
}
</style>
