/**
 * Canonical mapping and manifest indexing for the separate CC-licensed atlases:
 * - Male:   /anatria/manifest.json        (CC BY-SA 4.0, 3,478 unique organs)
 * - Female: /anatria/manifest_female.json (CC BY 4.0,     264 unique organs, trunk-only)
 *
 * The two manifests are fetched, stored, and queried separately and are never merged.
 */

export const ATLAS_METADATA = Object.freeze({
  male: Object.freeze({
    sex: 'male',
    label: 'Male Whole Body',
    shortLabel: 'Male',
    manifestUrl: '/anatria/manifest.json',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    credit: 'Z-Anatomy / BodyParts3D (DBCLS)',
    scopeNote: 'Whole-body male atlas (3,478 manifested structures). No true Cutis skin mesh; surface territory tiles are provided separately under Regional.',
    limitations: [
      'No true skin organ mesh (Cutis); regional meshes are surface territory tiles, not skin.',
      'No ileum, caecum, rectum, anal canal, meninges, thoracic duct, or vocal folds in source geometry.',
      'No bronchopulmonary lung segment meshes (segmental bronchi are present).',
    ],
    totalBytesApprox: 36743848,
    startupSystems: ['skeletal'],
    isTrunkOnly: false,
  }),
  female: Object.freeze({
    sex: 'female',
    label: 'Female Trunk Only',
    shortLabel: 'Female (Trunk)',
    manifestUrl: '/anatria/manifest_female.json',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    credit: 'NIH Human Reference Atlas / Visible Human Female (NLM)',
    scopeNote: 'Female trunk atlas only (264 structures: vertebral column C1–coccyx, pelvic girdle, abdominal/pelvic viscera, vessels, spleen & breast).',
    limitations: [
      'Trunk only — no skull, ribcage, limbs, skeletal muscle, nervous, respiratory, or endocrine meshes exist in the source.',
      'Individual subject (59-year-old Visible Human Female, sectioned supine): includes 6 lumbar vertebrae (L1–L6) and kidneys spanning L1–L5.',
    ],
    totalBytesApprox: 5554432,
    startupSystems: ['skeletal'],
    isTrunkOnly: true,
  }),
})

/**
 * Exact byte sizes for progress calculation across lazy-loaded GLBs.
 * Measured directly from copied files in frontend/public/anatria/.
 */
export const GLB_FILE_SIZES = Object.freeze({
  'articular_male.glb': 1541408,
  'cardiovascular_male.glb': 7217588,
  'digestive_male.glb': 929984,
  'endocrine_male.glb': 39824,
  'lymphatic_male.glb': 509592,
  'muscular_male.glb': 11972116,
  'nervous_male.glb': 8535424,
  'regional_male.glb': 765860,
  'renal_male.glb': 59040,
  'reproductive_male.glb': 63600,
  'respiratory_male.glb': 585232,
  'skeletal_male.glb': 2823900,
  'visceral_male.glb': 1700280,
  'cardiovascular_female.glb': 448900,
  'digestive_female.glb': 476856,
  'integumentary_female.glb': 2183908,
  'lymphatic_female.glb': 42572,
  'renal_female.glb': 617164,
  'reproductive_female.glb': 428960,
  'skeletal_female.glb': 1356072,
})

/**
 * Maps manifest system names onto canonical UI keys.
 * - `renal` maps to `urinary`.
 * - `articular` stays a separate toggleable sub-layer under `skeletal`.
 * - `regional` stays a clearly labeled separate overlay (NOT skin).
 */
export const LAYER_DEFINITIONS = Object.freeze([
  { key: 'skeletal', parentSystem: 'skeletal', rawSystems: ['skeletal'], label: 'Skeletal', isSubLayer: false },
  { key: 'articular', parentSystem: 'skeletal', rawSystems: ['articular'], label: 'Joints & Ligaments (Articular)', isSubLayer: true },
  { key: 'muscular', parentSystem: 'muscular', rawSystems: ['muscular'], label: 'Muscular', isSubLayer: false },
  { key: 'nervous', parentSystem: 'nervous', rawSystems: ['nervous'], label: 'Nervous', isSubLayer: false },
  { key: 'cardiovascular', parentSystem: 'cardiovascular', rawSystems: ['cardiovascular'], label: 'Cardiovascular', isSubLayer: false },
  { key: 'respiratory', parentSystem: 'respiratory', rawSystems: ['respiratory'], label: 'Respiratory', isSubLayer: false },
  { key: 'digestive', parentSystem: 'digestive', rawSystems: ['digestive'], label: 'Digestive', isSubLayer: false },
  { key: 'urinary', parentSystem: 'urinary', rawSystems: ['renal'], label: 'Urinary', isSubLayer: false },
  { key: 'reproductive', parentSystem: 'reproductive', rawSystems: ['reproductive'], label: 'Reproductive', isSubLayer: false },
  { key: 'endocrine', parentSystem: 'endocrine', rawSystems: ['endocrine'], label: 'Endocrine', isSubLayer: false },
  { key: 'lymphatic', parentSystem: 'lymphatic', rawSystems: ['lymphatic'], label: 'Lymphatic', isSubLayer: false },
  { key: 'integumentary', parentSystem: 'integumentary', rawSystems: ['integumentary'], label: 'Integumentary', isSubLayer: false },
  { key: 'regional', parentSystem: 'regional', rawSystems: ['regional'], label: 'Regional Surface Territories (Not Skin)', isSubLayer: true, isSurfaceOverlay: true },
])

export function canonicalLayerKey(rawSystem) {
  if (rawSystem === 'renal') return 'urinary'
  return rawSystem
}

/**
 * Mirrors Three.js PropertyBinding.sanitizeNodeName so GLB lookup matches
 * loaded Object3D names deterministically.
 */
export function sanitizeGlbNodeName(name) {
  return String(name || '')
    .replace(/\s/g, '_')
    .replace(/[\[\]\.\:\/]/g, '')
}

export function inferLaterality(organ) {
  const id = organ?.organ_id || ''
  const node = organ?.node || ''
  const name = organ?.name_en || ''
  if (/_l$/.test(id) || /\.l$/.test(node) || /_L(?:_|$)/.test(node) || /\(left\)/i.test(name) || /^left\b/i.test(name)) return 'Left'
  if (/_r$/.test(id) || /\.r$/.test(node) || /_R(?:_|$)/.test(node) || /\(right\)/i.test(name) || /^right\b/i.test(name)) return 'Right'
  return 'Midline / Unpaired'
}

export function normalizeManifest(rawManifest, sex) {
  const meta = ATLAS_METADATA[sex] || ATLAS_METADATA.male
  const organs = []
  const byOrganId = new Map()
  const byMeshKey = new Map()
  const byLayer = new Map()
  const byBranch = new Map()
  const filesByLayer = new Map()
  const organsByFile = new Map()
  const pairBases = new Map()

  for (const def of LAYER_DEFINITIONS) {
    byLayer.set(def.key, [])
    filesByLayer.set(def.key, new Set())
  }

  for (const entry of rawManifest.organs || []) {
    const layerKey = canonicalLayerKey(entry.system)
    const sanitizedNode = sanitizeGlbNodeName(entry.node)
    const meshKey = `${entry.mesh_file}::${sanitizedNode}`
    const pathArr = Array.isArray(entry.path) ? entry.path : []
    const branchKey = `${layerKey}::${pathArr.join(' > ')}`
    const organ = {
      organ_id: entry.organ_id,
      ta2_latin: entry.ta2_latin || '',
      name_en: entry.name_en || entry.organ_id,
      rawSystem: entry.system,
      layerKey,
      systemKey: layerKey === 'articular' ? 'skeletal' : layerKey,
      mesh_file: entry.mesh_file,
      node: entry.node,
      sanitizedNode,
      meshKey,
      path: pathArr,
      branchKey,
      laterality: inferLaterality(entry),
      sex,
      license: meta.license,
      credit: meta.credit,
    }
    organs.push(organ)
    byOrganId.set(organ.organ_id, organ)
    byMeshKey.set(meshKey, organ)

    if (!byLayer.has(layerKey)) {
      byLayer.set(layerKey, [])
      filesByLayer.set(layerKey, new Set())
    }
    byLayer.get(layerKey).push(organ)
    filesByLayer.get(layerKey).add(organ.mesh_file)

    if (!organsByFile.has(organ.mesh_file)) organsByFile.set(organ.mesh_file, [])
    organsByFile.get(organ.mesh_file).push(organ)

    if (!byBranch.has(branchKey)) byBranch.set(branchKey, [])
    byBranch.get(branchKey).push(organ)

    if (organ.organ_id.endsWith('_l')) {
      const base = organ.organ_id.slice(0, -2)
      const pair = pairBases.get(base) || {}
      pair.left = organ.organ_id
      pairBases.set(base, pair)
    } else if (organ.organ_id.endsWith('_r')) {
      const base = organ.organ_id.slice(0, -2)
      const pair = pairBases.get(base) || {}
      pair.right = organ.organ_id
      pairBases.set(base, pair)
    }
  }

  const pairedIds = []
  for (const pair of pairBases.values()) {
    if (pair.left && pair.right) pairedIds.push([pair.left, pair.right])
  }

  const layerCounts = {}
  const layerFiles = {}
  const layerSizes = {}
  for (const [layerKey, list] of byLayer.entries()) {
    layerCounts[layerKey] = list.length
    const files = [...(filesByLayer.get(layerKey) || [])].sort()
    layerFiles[layerKey] = files
    layerSizes[layerKey] = files.reduce((sum, f) => sum + (GLB_FILE_SIZES[f] || 0), 0)
  }

  return {
    sex,
    meta,
    rawLicense: rawManifest.license || meta.license,
    rawAttribution: rawManifest.attribution || '',
    rawCredit: rawManifest.credit || meta.credit,
    totalOrgans: organs.length,
    organs,
    byOrganId,
    byMeshKey,
    byLayer,
    byBranch,
    organsByFile,
    layerCounts,
    layerFiles,
    layerSizes,
    pairedIds,
    uniqueFiles: [...organsByFile.keys()].sort(),
  }
}

const manifestCache = new Map()

export async function loadAtlasManifest(sex = 'male') {
  const safeSex = sex === 'female' ? 'female' : 'male'
  if (!manifestCache.has(safeSex)) {
    const url = ATLAS_METADATA[safeSex].manifestUrl
    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch manifest ${url} (HTTP ${res.status})`)
        return res.json()
      })
      .then((json) => normalizeManifest(json, safeSex))
      .catch((err) => {
        manifestCache.delete(safeSex)
        throw err
      })
    manifestCache.set(safeSex, promise)
  }
  return manifestCache.get(safeSex)
}
