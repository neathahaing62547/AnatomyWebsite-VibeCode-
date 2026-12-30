import imageAssets from './anatomyImageAssets.json'
import structureImageMappings from './anatomyStructureImageMap.json'

export const anatomyImageSystems = [
  { id: 'skeletal', names: { en: 'Skeletal', fr: 'Squelettique', km: 'ប្រព័ន្ធគ្រោងឆ្អឹង' } },
  { id: 'muscular', names: { en: 'Muscular', fr: 'Musculaire', km: 'ប្រព័ន្ធសាច់ដុំ' } },
  { id: 'nervous', names: { en: 'Nervous', fr: 'Nerveux', km: 'ប្រព័ន្ធប្រសាទ' } },
  { id: 'cardiovascular', names: { en: 'Cardiovascular', fr: 'Cardiovasculaire', km: 'ប្រព័ន្ធសរសៃឈាមបេះដូង' } },
  { id: 'lymphatic', names: { en: 'Lymphatic', fr: 'Lymphatique', km: 'ប្រព័ន្ធទឹករងៃ' } },
  { id: 'respiratory', names: { en: 'Respiratory', fr: 'Respiratoire', km: 'ប្រព័ន្ធដង្ហើម' } },
  { id: 'digestive', names: { en: 'Digestive', fr: 'Digestif', km: 'ប្រព័ន្ធរំលាយអាហារ' } },
  { id: 'urinary', names: { en: 'Urinary', fr: 'Urinaire', km: 'ប្រព័ន្ធទឹកនោម' } },
  { id: 'reproductive', names: { en: 'Reproductive', fr: 'Reproducteur', km: 'ប្រព័ន្ធបន្តពូជ' } },
  { id: 'endocrine', names: { en: 'Endocrine', fr: 'Endocrinien', km: 'ប្រព័ន្ធអង់ដូគ្រីន' } },
  { id: 'integumentary', names: { en: 'Integumentary', fr: 'Tégumentaire', km: 'ប្រព័ន្ធស្បែក' } },
]

export const anatomyImageCatalog = imageAssets
export const anatomyStructureImageMap = structureImageMappings
const imageById = Object.fromEntries(imageAssets.map((image) => [image.imageId, image]))
const structureImageMappingById = Object.fromEntries(structureImageMappings.map((entry) => [entry.structureId, entry]))

export function anatomyImagesForSystem(systemId) {
  return anatomyImageCatalog.filter((image) => image.systemId === systemId)
}

export function anatomyImageForStructure(structureId) {
  const mapping = structureImageMappingById[structureId]
  return mapping ? imageById[mapping.imageId] ?? null : null
}

export function anatomyStructureMappingsForImage(imageId) {
  return structureImageMappings.filter((mapping) => mapping.imageId === imageId)
}

export function anatomyStructureMappingFor(structureId) {
  return structureImageMappingById[structureId] ?? null
}

export function anatomyImageSystemForStructure(structure) {
  if (structure.category === 'Musculoskeletal') return structure.system === 'muscles' ? 'muscular' : 'skeletal'
  return ({
    Respiratory: 'respiratory', 'Renal / Urinary': 'urinary', Neurological: 'nervous',
    Endocrine: 'endocrine', Digestive: 'digestive', Reproductive: 'reproductive',
    'Eye / Sensory': 'nervous', Cardiovascular: 'cardiovascular', 'Oral / ENT': 'nervous',
    'Immune / Lymphatic': 'lymphatic', Skin: 'integumentary',
  })[structure.category] ?? 'nervous'
}
