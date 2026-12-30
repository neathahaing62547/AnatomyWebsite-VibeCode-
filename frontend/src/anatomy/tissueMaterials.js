/**
 * Pure tissue shading and classification logic.
 * Anatria-3D GLB binaries contain 0 embedded materials/textures, so the viewer
 * assigns muted anatomical colors, roughness, translucency, and depth bias
 * deterministically from `organ_id`, `layerKey`, Latin name, and English name.
 *
 * Pure module with no Three.js DOM dependency (easy to unit-test).
 */

export const LAYER_BASE_COLORS = Object.freeze({
  skeletal: '#e2d7c1',
  articular: '#bac9d1',
  muscular: '#a14046',
  cardiovascular: '#b34448',
  nervous: '#dfcf87',
  lymphatic: '#86b07c',
  digestive: '#c28a62',
  respiratory: '#d49fa4',
  urinary: '#9a5244',
  reproductive: '#bb88a4',
  endocrine: '#d19f3d',
  integumentary: '#deb097',
  regional: '#b7b2ab',
})

export const LAYER_ROUGHNESS = Object.freeze({
  skeletal: 0.78,
  articular: 0.48,
  muscular: 0.44,
  cardiovascular: 0.36,
  nervous: 0.58,
  lymphatic: 0.54,
  digestive: 0.42,
  respiratory: 0.52,
  urinary: 0.46,
  reproductive: 0.48,
  endocrine: 0.5,
  integumentary: 0.66,
  regional: 0.72,
})

const CONTINUOUS_LAYERS = new Set(['regional', 'integumentary'])

const VENOUS_RE = /\b(vena|venae|venous|vein|veins|sinus)\b/i
const ARTERIAL_RE = /\b(arteria|arteriae|arterial|artery|arteries|aorta|truncus)\b/i

const TISSUE_RULES = Object.freeze([
  { id: 'connective', label: 'Tendon / Fascia', re: /\b(tendo|tendon|tendons|tendinis|aponeurosis|fascia|retinaculum|septum intermusculare)\b/i, hex: '#ded3bd', opacity: 0.46, depthBias: -1 },
  { id: 'ligament', label: 'Ligament', re: /\b(ligamentum|ligament|ligaments|ligamenta)\b/i, hex: '#d4c9b2', opacity: 1, depthBias: -1 },
  { id: 'cartilage', label: 'Cartilage / Disc', re: /\b(cartilago|cartilage|cartilagines|meniscus|discus|labrum)\b/i, hex: '#c2d3d9', opacity: 1, depthBias: 0 },
  { id: 'fat', label: 'Adipose tissue', re: /\b(adiposum|adipose|fat|panniculus|corpus adiposum)\b/i, hex: '#e2c768', opacity: 1, depthBias: 0 },
  { id: 'tooth', label: 'Tooth', re: /\b(dens|dentes|tooth|teeth|molaris|incisivus|caninus|enamel)\b/i, hex: '#f0e9d8', layers: ['digestive'], opacity: 1, depthBias: 0 },
  { id: 'grey-matter', label: 'Grey matter', re: /\b(substantia grisea|grey matter|gray matter|cortex cerebri)\b/i, hex: '#a99199', opacity: 1, depthBias: 0 },
  { id: 'white-matter', label: 'White matter', re: /\b(substantia alba|white matter|corpus callosum)\b/i, hex: '#ebe2d4', opacity: 1, depthBias: 0 },
  { id: 'spinal-cord', label: 'Spinal cord', re: /\b(medulla spinalis|spinal cord)\b/i, hex: '#e5dbc2', opacity: 1, depthBias: 0 },
  { id: 'liver', label: 'Liver', re: /\b(hepar|liver|hepatis)\b/i, hex: '#7f4335', opacity: 1, depthBias: 0 },
  { id: 'biliary', label: 'Biliary tract', re: /\b(vesica biliaris|vesica fellea|gallbladder|bilis|bile)\b/i, hex: '#5f7a3f', opacity: 1, depthBias: 0 },
  { id: 'spleen', label: 'Spleen', re: /\b(splen|lien|spleen|splenic)\b/i, hex: '#6f3550', opacity: 1, depthBias: 0 },
  { id: 'pancreas', label: 'Pancreas', re: /\b(pancreas|pancreatic)\b/i, hex: '#d8be8a', opacity: 1, depthBias: 0 },
  { id: 'stomach', label: 'Stomach', re: /\b(gaster|stomach|gastric)\b/i, hex: '#c88d78', opacity: 1, depthBias: 0 },
  { id: 'lung', label: 'Lung', re: /\b(pulmo|lung|lungs|pulmonis)\b/i, hex: '#cf9ba0', opacity: 1, depthBias: 0 },
  { id: 'kidney', label: 'Kidney', re: /\b(ren|renis|kidney|kidneys|renal cortex)\b/i, hex: '#8f4a3a', opacity: 1, depthBias: 0 },
  { id: 'adrenal', label: 'Adrenal gland', re: /\b(glandula suprarenalis|suprarenal|adrenal)\b/i, hex: '#d8b24e', opacity: 1, depthBias: 0 },
  { id: 'thyroid', label: 'Thyroid', re: /\b(glandula thyroidea|thyroid|thyroidea)\b/i, hex: '#9e5c4c', opacity: 1, depthBias: 0 },
  { id: 'myocardium', label: 'Myocardium', re: /\b(myocardium|myocardial)\b/i, hex: '#a83e42', opacity: 1, depthBias: 0 },
  { id: 'lymphoid', label: 'Lymphoid tissue', re: /\b(thymus|tonsilla|tonsil|nodus lymphoideus|lymph node)\b/i, hex: '#94bc88', opacity: 1, depthBias: 0 },
  { id: 'sclera', label: 'Sclera', re: /\b(sclera|scleral)\b/i, hex: '#f0ece2', opacity: 1, depthBias: 0 },
  { id: 'iris', label: 'Iris', re: /\biris\b/i, hex: '#3f6fa8', opacity: 1, depthBias: 0 },
  { id: 'ocular-clear', label: 'Cornea / Lens', re: /\b(cornea|corneal|lens|lentis|camera anterior|anterior chamber|anterior segment)\b/i, hex: '#cfe2ea', opacity: 0.2, depthBias: 0 },
  { id: 'ocular-vitreous', label: 'Vitreous body', re: /\b(corpus vitreum|humor vitreus|vitreous)\b/i, hex: '#141a24', opacity: 0.55, depthBias: 0 },
])

export function fnv1aHash(text) {
  let value = 0x811c9dc5
  const str = String(text || '')
  for (let i = 0; i < str.length; i += 1) {
    value ^= str.charCodeAt(i)
    value = Math.imul(value, 0x01000193)
  }
  return value >>> 0
}

function hashSpread(seed, shift) {
  return (((seed >>> shift) & 0xff) / 128) - 1
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return [h, s, l]
}

function hslToHex(h, s, l) {
  const hue2rgb = (p, q, t) => {
    let u = t
    if (u < 0) u += 1
    if (u > 1) u -= 1
    if (u < 1 / 6) return p + (q - p) * 6 * u
    if (u < 1 / 2) return q
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6
    return p
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const r = Math.round(hue2rgb(p, q, h + 1 / 3) * 255)
  const g = Math.round(hue2rgb(p, q, h) * 255)
  const b = Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
  return `#${[r, g, b].map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('')}`
}

export function classifyTissue(organ) {
  const layerKey = organ?.layerKey || organ?.systemKey || 'skeletal'
  const text = `${organ?.ta2_latin || ''} ${organ?.name_en || ''}`

  if (layerKey === 'cardiovascular') {
    if (VENOUS_RE.test(text)) return { id: 'vein', label: 'Vein', hex: '#436da8', opacity: 1, depthBias: 0 }
    if (ARTERIAL_RE.test(text)) return { id: 'artery', label: 'Artery', hex: '#c0372f', opacity: 1, depthBias: 0 }
  }

  for (const rule of TISSUE_RULES) {
    if (rule.layers && !rule.layers.includes(layerKey)) continue
    if (rule.re.test(text)) {
      return {
        id: rule.id,
        label: rule.label,
        hex: rule.hex,
        opacity: rule.opacity ?? 1,
        depthBias: rule.depthBias ?? 0,
      }
    }
  }

  return {
    id: layerKey,
    label: layerKey,
    hex: LAYER_BASE_COLORS[layerKey] || '#b8c4d0',
    opacity: 1,
    depthBias: layerKey === 'regional' || layerKey === 'integumentary' ? -2 : 0,
  }
}

export function resolveOrganAppearance(organ) {
  const tissue = classifyTissue(organ)
  const layerKey = organ?.layerKey || organ?.systemKey || 'skeletal'
  let hex = tissue.hex

  if (!CONTINUOUS_LAYERS.has(layerKey)) {
    const seed = fnv1aHash(organ?.organ_id || organ?.node || '')
    const [r, g, b] = hexToRgb(hex)
    const [h, s, l] = rgbToHsl(r, g, b)
    const nextH = (h + hashSpread(seed, 0) * 0.013 + 1) % 1
    const nextS = Math.max(0, Math.min(1, s + hashSpread(seed, 8) * 0.055))
    const nextL = Math.max(0.06, Math.min(0.94, l + hashSpread(seed, 16) * 0.06))
    hex = hslToHex(nextH, nextS, nextL)
  }

  return {
    tissueId: tissue.id,
    tissueLabel: tissue.label,
    hex,
    roughness: LAYER_ROUGHNESS[layerKey] ?? 0.54,
    metalness: 0.03,
    baseOpacity: tissue.opacity,
    depthBias: tissue.depthBias,
  }
}
