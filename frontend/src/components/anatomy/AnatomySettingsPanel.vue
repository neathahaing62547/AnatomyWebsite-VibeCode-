<script setup>
import { useI18n } from 'vue-i18n'
import { ExternalLink, ShieldCheck } from 'lucide-vue-next'
import { useTheme } from '../../useTheme.js'
import { AppTabs } from '../ui/index.js'

const props = defineProps({
  reducedMotion: Boolean,
  qualityCap: { type: Number, default: 2 },
  defaultExplodeMode: { type: String, default: 'layered' },
  showTelemetryOverlay: Boolean,
  telemetry: { type: Object, default: null },
})

const emit = defineEmits([
  'update:reducedMotion',
  'update:qualityCap',
  'update:defaultExplodeMode',
  'update:showTelemetryOverlay',
])

const { theme, toggleTheme } = useTheme()
const { locale } = useI18n()

const explodeModeItems = [
  { id: 'layered', label: 'Layered (Anatomical)' },
  { id: 'radial', label: 'Radial' },
]

function setLocale(code) {
  locale.value = code
  localStorage.setItem('anatomy-locale', code)
  document.documentElement.lang = code
}
</script>

<template>
  <section class="settings-page">
    <header class="settings-head">
      <p class="settings-eyebrow">DASHBOARD PREFERENCES</p>
      <h1>Settings &amp; Licensing</h1>
      <p>Configure visual theme, 3D rendering quality, motion preferences, and review verified asset licenses.</p>
    </header>

    <div class="settings-grid">
      <article class="settings-card">
        <h2>Appearance &amp; Language</h2>
        <div class="settings-row">
          <div>
            <strong>Color Theme</strong>
            <small>Clinical white &amp; blue light mode, or low-glare dark studio mode.</small>
          </div>
          <button type="button" class="settings-btn" @click="toggleTheme">
            {{ theme === 'dark' ? 'Switch to Light' : 'Switch to Dark' }}
          </button>
        </div>

        <div class="settings-row">
          <div>
            <strong>UI Language</strong>
            <small>Translates interface labels. Anatomical nomenclature remains TA2 Latin &amp; clinical English.</small>
          </div>
          <div class="settings-lang">
            <button v-for="code in ['en', 'km', 'fr']" :key="code" type="button" :class="{ 'is-active': locale === code }" @click="setLocale(code)">
              {{ code.toUpperCase() }}
            </button>
          </div>
        </div>
      </article>

      <article class="settings-card">
        <h2>3D Engine &amp; Animation</h2>
        <div class="settings-row">
          <div>
            <strong>Default Explosion Mode</strong>
            <small>Layered respects anatomical regions &amp; parent groups; Radial expands strictly outward.</small>
          </div>
          <AppTabs
            :model-value="defaultExplodeMode"
            :items="explodeModeItems"
            variant="pill"
            label="Default explosion mode"
            @update:model-value="emit('update:defaultExplodeMode', $event)"
          />
        </div>

        <div class="settings-row">
          <div>
            <strong>Render Resolution Cap (DPR)</strong>
            <small>Lower values improve frame rates on high-DPI laptops and mobile GPUs.</small>
          </div>
          <select :value="qualityCap" class="settings-select" @change="emit('update:qualityCap', Number($event.target.value))">
            <option :value="1">1.0× (Performance)</option>
            <option :value="1.5">1.5× (Balanced)</option>
            <option :value="2">2.0× (High Quality)</option>
          </select>
        </div>

        <div class="settings-row">
          <div>
            <strong>Reduced Motion</strong>
            <small>Snap camera &amp; explode transitions immediately without tweening.</small>
          </div>
          <input
            type="checkbox"
            :checked="reducedMotion"
            class="settings-check"
            @change="emit('update:reducedMotion', $event.target.checked)"
          />
        </div>

        <div class="settings-row">
          <div>
            <strong>Show Live FPS / Telemetry Overlay</strong>
            <small>Display draw calls, rendered triangles, and cached GLB count in the viewport.</small>
          </div>
          <input
            type="checkbox"
            :checked="showTelemetryOverlay"
            class="settings-check"
            @change="emit('update:showTelemetryOverlay', $event.target.checked)"
          />
        </div>
      </article>

      <article v-if="telemetry" class="settings-card">
        <h2>Current Session Telemetry</h2>
        <dl class="settings-stats tabular-nums">
          <dt>FPS</dt><dd>{{ telemetry.fps }}</dd>
          <dt>Draw calls</dt><dd>{{ telemetry.drawCalls }}</dd>
          <dt>Rendered triangles</dt><dd>{{ telemetry.trianglesRendered?.toLocaleString() }}</dd>
          <dt>Loaded organs</dt><dd>{{ telemetry.loadedOrgans?.toLocaleString() }}</dd>
          <dt>Visible organs</dt><dd>{{ telemetry.visibleOrgans?.toLocaleString() }}</dd>
          <dt>Cached GLB files</dt><dd>{{ telemetry.cachedGlbs }}</dd>
          <dt>GPU geometries</dt><dd>{{ telemetry.geometriesInGpu }}</dd>
          <dt>Measured +X axis</dt><dd>{{ telemetry.leftSign > 0 ? 'Anatomical Left' : 'Anatomical Right' }}</dd>
        </dl>
      </article>

      <article class="settings-card">
        <h2><ShieldCheck :size="16" /> Verified Asset Licensing</h2>
        <p class="settings-copy">
          Male and female atlases are kept strictly separate to honor each upstream license. No BUSL-1.1 source code from Anatria-3D is bundled into this application.
        </p>
        <ul class="settings-licenses">
          <li>
            <strong>Male Whole-Body Atlas (3,478 structures):</strong> CC BY-SA 4.0 (Z-Anatomy / BodyParts3D, © DBCLS). Share-alike applies to redistributed male asset files.
          </li>
          <li>
            <strong>Female Trunk Atlas (264 structures):</strong> CC BY 4.0 (NIH Human Reference Atlas / Visible Human Female, NLM). Attribution only; no share-alike.
          </li>
          <li>
            <strong>Draco glTF Decoder:</strong> Apache-2.0 (Google Draco, bundled from Three.js MIT).
          </li>
        </ul>
        <div class="settings-links">
          <a href="/THIRD-PARTY-LICENSES.md" target="_blank" rel="noreferrer">THIRD-PARTY-LICENSES.md <ExternalLink :size="12" /></a>
          <a href="/anatria/NOTICE" target="_blank" rel="noreferrer">Upstream Asset NOTICE <ExternalLink :size="12" /></a>
          <a href="/anatria/LICENSE" target="_blank" rel="noreferrer">Asset LICENSE <ExternalLink :size="12" /></a>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.settings-page {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.settings-eyebrow {
  margin: 0 0 4px;
  color: var(--brand-primary);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.settings-head h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 700;
}

.settings-head p:last-child {
  margin: 6px 0 0;
  color: var(--text-secondary);
  font-size: var(--text-base);
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: var(--space-4);
}

.settings-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: var(--space-5);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  background: var(--bg-surface);
  box-shadow: var(--shadow-xs);
}

.settings-card h2 {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
}

.settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--border-subtle);
}

.settings-row strong {
  display: block;
  font-size: var(--text-base);
  color: var(--text-primary);
}

.settings-row small {
  display: block;
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.settings-btn,
.settings-select {
  height: 34px;
  padding: 0 12px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: var(--text-xs);
  font-weight: 600;
  flex: none;
}

.settings-btn:hover,
.settings-select:hover {
  border-color: var(--border-strong);
  background: var(--bg-hover);
}

.settings-lang {
  display: flex;
  gap: 4px;
}

.settings-lang button {
  height: 30px;
  padding: 0 9px;
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xs);
  background: var(--bg-subtle);
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 700;
}

.settings-lang button.is-active {
  background: var(--brand-primary);
  border-color: var(--brand-primary);
  color: #fff;
}

.settings-check {
  width: 18px;
  height: 18px;
  accent-color: var(--brand-primary);
}

.settings-stats {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px 12px;
  margin: 0;
  font-size: var(--text-xs);
}

.settings-stats dt {
  color: var(--text-muted);
}

.settings-stats dd {
  margin: 0;
  color: var(--text-primary);
  font-weight: 600;
}

.settings-copy {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.55;
}

.settings-licenses {
  margin: 0;
  padding-left: 16px;
  display: grid;
  gap: 6px;
  color: var(--text-secondary);
  font-size: var(--text-sm);
  line-height: 1.5;
}

.settings-links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.settings-links a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--brand-primary);
  font-size: var(--text-xs);
  font-weight: 600;
  text-decoration: none;
}

.settings-links a:hover {
  text-decoration: underline;
}
</style>
