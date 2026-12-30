import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDir, '../..')
const sourcePath = path.join(projectRoot, 'TA2.csv')
const modelDir = path.join(projectRoot, 'frontend/public/landing/models')
const outputPath = path.join(projectRoot, 'backend/database/data/ta2-z-anatomy-map.json')
const objectCatalogPath = path.join(projectRoot, 'frontend/src/data/z-anatomy-object-catalog.json')
const reportPath = path.join(projectRoot, 'backend/database/data/ta2-z-anatomy-import-report.json')

const sourceModels = [
  { file: 'nervous-head.glb', system: 'nervous', category: 'Nervous System & Sense Organs' },
  { file: 'nervous-thorax.glb', system: 'nervous', category: 'Nervous System & Sense Organs' },
  { file: 'organs-abdomen.glb', system: 'visceral', category: 'Visceral Systems' },
  { file: 'organs-thorax.glb', system: 'visceral', category: 'Visceral Systems' },
  { file: 'vascular-thorax.glb', system: 'cardiovascular', category: 'Cardiovascular System' },
]

function parseDelimitedRow(line) {
  let text = line.trim()
  if (text.startsWith('"') && text.endsWith('"')) text = text.slice(1, -1).replaceAll('""', '"')
  const fields = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i += 1 }
      else quoted = !quoted
    } else if (char === ';' && !quoted) {
      fields.push(field.trim())
      field = ''
    } else field += char
  }
  fields.push(field.trim())
  return fields
}
     
function normalizeName(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function readGlbJson(filePath) {
  const bytes = fs.readFileSync(filePath)
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`Invalid GLB header: ${filePath}`)
  let offset = 12
  while (offset < bytes.length) {
    const length = bytes.readUInt32LE(offset)
    const type = bytes.toString('ascii', offset + 4, offset + 8)
    if (type === 'JSON') return JSON.parse(bytes.subarray(offset + 8, offset + 8 + length).toString('utf8'))
    offset += 8 + length
  }
  throw new Error(`GLB JSON chunk not found: ${filePath}`)
}

const objectRows = []
for (const model of sourceModels) {
  const filePath = path.join(modelDir, model.file)
  const gltf = readGlbJson(filePath)
  const sceneNodes = gltf.scenes?.flatMap((scene) => scene.nodes ?? []) ?? []
  const reachable = new Set()
  const visit = (nodeIndex) => {
    if (reachable.has(nodeIndex)) return
    reachable.add(nodeIndex)
    for (const child of gltf.nodes?.[nodeIndex]?.children ?? []) visit(child)
  }
  for (const nodeIndex of sceneNodes) visit(nodeIndex)
  for (const nodeIndex of reachable) {
    const node = gltf.nodes?.[nodeIndex]
    if (node?.mesh === undefined || !node.name) continue
    objectRows.push({
      blender_object_name: node.name,
      glb_model_path: `/landing/models/${model.file}`,
      system: model.system,
      category: model.category,
    })
  }
}

const lines = fs.readFileSync(sourcePath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim())
const headers = parseDelimitedRow(lines.shift())
const headerIndexes = Object.fromEntries(headers.map((header, index) => [header.trim(), index]))
if (!['TA2ID', 'English', 'Latin'].every((key) => headerIndexes[key] !== undefined)) {
  throw new Error(`Unexpected TA2.csv header: ${headers.join(' | ')}`)
}

const objectIndex = new Map()
for (const object of objectRows) {
  const normalized = normalizeName(object.blender_object_name)
  const exactRows = objectIndex.get(normalized) ?? []
  exactRows.push({ ...object, name_match: 'exact_name' })
  objectIndex.set(normalized, exactRows)

  const alias = object.blender_object_name.match(/^(.*)\.([lr])$/i)
  if (alias) {
    const aliasName = normalizeName(`${alias[1]} ${alias[2].toLowerCase() === 'l' ? 'left' : 'right'}`)
    const aliasRows = objectIndex.get(aliasName) ?? []
    aliasRows.push({ ...object, name_match: 'verified_side_suffix_alias' })
    objectIndex.set(aliasName, aliasRows)
  }
}

const ta2IdCounts = new Map()
const englishCounts = new Map()
const records = []
for (const line of lines) {
  const fields = parseDelimitedRow(line)
  const translations = Object.fromEntries(headers.map((header, index) => [header, fields[index] ?? '']))
  const ta2Id = translations.TA2ID
  const englishName = translations.English
  if (!ta2Id || !englishName) continue
  ta2IdCounts.set(ta2Id, (ta2IdCounts.get(ta2Id) ?? 0) + 1)
  const normalizedEnglish = normalizeName(englishName)
  englishCounts.set(normalizedEnglish, (englishCounts.get(normalizedEnglish) ?? 0) + 1)
  records.push({ ta2_id: ta2Id, english_name: englishName, latin_name: translations.Latin || null, translations })
}

for (const record of records) {
  const idDuplicate = ta2IdCounts.get(record.ta2_id) > 1
  const englishDuplicate = englishCounts.get(normalizeName(record.english_name)) > 1
  const candidates = objectIndex.get(normalizeName(record.english_name)) ?? []
  const distinctCandidates = [...new Map(candidates.map((candidate) => [`${candidate.glb_model_path}\0${candidate.blender_object_name}`, candidate])).values()]
  let matchStatus = 'unmatched'
  let object = null
  if (idDuplicate || englishDuplicate || distinctCandidates.length > 1) matchStatus = 'ambiguous'
  else if (distinctCandidates.length === 1) {
    object = distinctCandidates[0]
    matchStatus = object.name_match
  }
  record.parent_ta2_id = null
  record.category = object?.category ?? null
  record.system = object?.system ?? null
  record.blender_object_name = matchStatus === 'ambiguous' ? null : object?.blender_object_name ?? null
  record.glb_model_path = matchStatus === 'ambiguous' ? null : object?.glb_model_path ?? null
  record.match_status = matchStatus
  record.match_metadata = {
    match_method: object?.name_match ?? null,
    candidates: distinctCandidates.map(({ blender_object_name, glb_model_path }) => ({ blender_object_name, glb_model_path })),
    source_parent_hierarchy_available: false,
  }
}

const report = {
  ta2_total_records: records.length,
  blender_objects_in_licensed_supplied_glbs: objectRows.length,
  exact_id_matches: 0,
  verified_name_matches: records.filter((record) => record.match_status === 'exact_name').length,
  verified_alias_matches: records.filter((record) => record.match_status === 'verified_side_suffix_alias').length,
  ambiguous_matches: records.filter((record) => record.match_status === 'ambiguous').length,
  unmatched_ta2_records: records.filter((record) => record.match_status === 'unmatched').length,
  matched_ta2_records: records.filter((record) => record.match_status.startsWith('verified_') || record.match_status === 'exact_name').length,
  duplicate_ta2_ids: [...ta2IdCounts].filter(([, count]) => count > 1).map(([id]) => id),
  duplicate_english_names: [...englishCounts].filter(([, count]) => count > 1).map(([name]) => name),
  unmatched_blender_objects: objectRows.filter((object) => !records.some((record) => record.glb_model_path === object.glb_model_path && record.blender_object_name === object.blender_object_name)).map((object) => object.blender_object_name),
  parent_child_relationships_in_source: 0,
  full_startup_blend_object_count: null,
  full_startup_blend_inspection: 'Not available: Blender/bpy is not installed in this environment. The count below covers the five supplied licensed Z-Anatomy-derived GLBs only.',
  exported_3d_objects: objectRows.length,
  working_viewer_objects: objectRows.length,
  geometry_provenance: 'Supplied Marrow-converted Z-Anatomy and BodyParts3D-derived GLBs, CC BY-SA 4.0; this is not a direct export of the full Startup.blend.',
  source_files: sourceModels.map((model) => `/landing/models/${model.file}`),
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true })
fs.writeFileSync(outputPath, `${JSON.stringify({ report, objects: objectRows, records }, null, 2)}\n`)
fs.writeFileSync(objectCatalogPath, `${JSON.stringify(objectRows, null, 2)}\n`)
fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify(report, null, 2))
console.log(`Wrote ${records.length} TA2 records, ${objectRows.length} GLB objects, and the import report.`)
