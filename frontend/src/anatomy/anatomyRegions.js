/**
 * Anatomical region classification derived first from real Anatria-3D manifest
 * `path` hierarchy strings, falling back to normalized body height (Y) only when
 * no path keyword matches. Pure module with no DOM/WebGL dependency.
 */

export const ANATOMY_REGION_DEFS = Object.freeze([
  { key: 'head-neck', label: 'Head & Neck', explodeAxisBias: Object.freeze([0.75, 1.35, 0.75]) },
  { key: 'thorax', label: 'Thorax', explodeAxisBias: Object.freeze([1.05, 0.4, 1.15]) },
  { key: 'abdomen', label: 'Abdomen', explodeAxisBias: Object.freeze([1.05, 0.25, 1.15]) },
  { key: 'pelvis', label: 'Pelvis', explodeAxisBias: Object.freeze([1.15, -0.55, 1.0]) },
  { key: 'spine-back', label: 'Spine & Back', explodeAxisBias: Object.freeze([0.45, 1.15, -1.25]) },
  { key: 'upper-limb', label: 'Upper Limbs', explodeAxisBias: Object.freeze([1.45, 0.25, 0.5]) },
  { key: 'lower-limb', label: 'Lower Limbs', explodeAxisBias: Object.freeze([1.3, -0.65, 0.55]) },
])

export const REGION_META = Object.freeze(
  Object.fromEntries(ANATOMY_REGION_DEFS.map((r) => [r.key, r])),
)

const PATH_RULES = Object.freeze([
  { key: 'upper-limb', test: /\b(upper limb|arm|forearm|hand|wrist|shoulder|scapula|clavicle|brachi|palmar|metacarp|carpal|cubit|axilla|humer|radius|ulna|pectoral girdle)\b/i },
  { key: 'lower-limb', test: /\b(lower limb|thigh|leg|foot|ankle|knee|hip|gluteal|femoral|femur|tibia|fibula|patella|tarsal|metatars|plantar|popliteal|crural|inguinal|halluc)\b/i },
  { key: 'head-neck', test: /\b(cran|skull|head|face|facial|neck|cervic|brain|cerebr|cerebell|eye|ocular|orbit|ear|auric|nose|nasal|mouth|oral|tooth|teeth|tongue|pharyn|laryn|mandib|maxill|thyroid|parotid|pituitary|hypophys|pineal|cranial nerve|encephal|mening)\b/i },
  { key: 'spine-back', test: /\b(vertebr|spine|spinal|dorsal|back|sacrum|coccyx|intervertebr|nuchal|lumbar back|erector spinae)\b/i },
  { key: 'pelvis', test: /\b(pelvi|uterus|uterine|ovary|ovarian|vagina|prostate|testis|penis|seminal|bladder|urethra|rectum|anal|perine|pubis|ilium|ischium|broad ligament|hip bone)\b/i },
  { key: 'abdomen', test: /\b(abdom|liver|hepat|gallbladder|biliar|pancrea|spleen|splen|stomach|gastr|duoden|jejun|ileum|colon|intestin|oment|mesent|kidney|renal|ureter|suprarenal|adrenal|coeliac|celiac|portal)\b/i },
  { key: 'thorax', test: /\b(thorac|thorax|heart|cardiac|coronar|myocard|pericard|lung|pulmon|trache|bronch|pleur|mediastin|sternum|rib|costal|diaphragm|aorta|breast|mammary|nipple|areola|thymus|esophag|oesophag)\b/i },
])

/**
 * Classifies an organ using manifest hierarchy path & name first, then optional
 * normalized Y height in [0, 1] relative to the atlas bounding box.
 */
export function classifyOrganRegion(organ, normalizedHeight = null) {
  const pathText = (Array.isArray(organ?.path) ? organ.path.join(' ') : '')
  const haystack = `${pathText} ${organ?.name_en || ''}`

  for (const rule of PATH_RULES) {
    if (rule.test.test(haystack)) return rule.key
  }

  if (Number.isFinite(normalizedHeight)) {
    if (normalizedHeight >= 0.84) return 'head-neck'
    if (normalizedHeight >= 0.62) return 'thorax'
    if (normalizedHeight >= 0.48) return 'abdomen'
    if (normalizedHeight >= 0.38) return 'pelvis'
    return 'lower-limb'
  }

  return 'thorax'
}

export function regionLabel(regionKey) {
  return REGION_META[regionKey]?.label || regionKey
}
