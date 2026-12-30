import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const structuresPath = path.join(root, 'src', 'components', 'openAnatomyCatalog.json')
const imagesPath = path.join(root, 'src', 'data', 'anatomyImageAssets.json')
const mapPath = path.join(root, 'src', 'data', 'anatomyStructureImageMap.json')
const structures = JSON.parse(await readFile(structuresPath, 'utf8'))
const images = JSON.parse(await readFile(imagesPath, 'utf8'))
const imageById = new Map(images.map((image) => [image.imageId, image]))

const systemOverviewImageIds = {
  skeletal: 'skeletal-human-skeleton-front-numbered',
  muscular: 'muscular-1105-anterior-and-posterior-views-of-muscles',
  nervous: 'nervous-nervous-system-psf',
  cardiovascular: 'cardiovascular-human-circulatory-system',
  lymphatic: 'lymphatic-anatomy-of-the-lymphatic-system',
  respiratory: 'respiratory-human-respiratory-system-nih',
  digestive: 'digestive-digestive-system-diagram-en',
  urinary: 'urinary-anatomytool-male-and-female-urinary-tract-english',
  reproductive: 'reproductive-male-and-female-anatomy',
  endocrine: 'endocrine-endocrine-glands',
  integumentary: 'integumentary-anatomy-the-skin-nci-visuals-online',
}

const structureImageOverrides = {
  diaphragm: 'muscular-diaphragme',
  abdominal_muscles: 'muscular-abdomen-muscle',
  neck_muscles_l: 'muscular-bell-heads-with-neck-muscles',
  neck_muscles_r: 'muscular-bell-heads-with-neck-muscles',
  chest_muscles_l: 'muscular-ecorche-model-showing-chest-muscles-wellcome-l0007908',
  chest_muscles_r: 'muscular-ecorche-model-showing-chest-muscles-wellcome-l0007908',
  forearm_muscles_l: 'muscular-avant-bras',
  forearm_muscles_r: 'muscular-avant-bras',
  intercostals_l: 'muscular-1105-anterior-and-posterior-views-of-muscles',
  intercostals_r: 'muscular-1105-anterior-and-posterior-views-of-muscles',
  skull: 'collector-skeletal-0004',
  mandible: 'collector-skeletal-0007',
  teeth: 'collector-skeletal-0007',
  brain: 'collector-nervous-0004',
  brainstem: 'nervous-anatomy-human-brainstem',
  cerebellum: 'collector-nervous-0007',
  spinal_cord: 'nervous-central-nervous-system',
  eye_l: 'nervous-eye-orbit-anterior',
  eye_r: 'nervous-eye-orbit-anterior',
  coronary_arteries: 'collector-cardiovascular-0003',
  lung_l: 'respiratory-the-human-lungs',
  lung_r: 'respiratory-the-human-lungs',
  trachea: 'collector-respiratory-0004',
  bronchi: 'collector-respiratory-0004',
  larynx: 'respiratory-respiratory-system-complete-numbered',
  pharynx: 'digestive-digestive-system-diagram-numbered',
  salivary_glands: 'digestive-digestive-system-diagram-numbered',
  tongue: 'digestive-digestive-system-diagram-numbered',
  appendix: 'digestive-digestive-system-diagram-numbered',
  esophagus: 'digestive-digestive-system-diagram-numbered',
  gallbladder: 'digestive-digestive-system-diagram-numbered',
  colon: 'digestive-digestive-system-diagram-numbered',
  small_intestine: 'digestive-digestive-system-diagram-numbered',
  stomach: 'digestive-digestive-system-diagram-numbered',
  kidney_l: 'urinary-kidney-nephron',
  kidney_r: 'urinary-kidney-nephron',
  bladder: 'urinary-bladder-psf',
  ureter_l: 'urinary-gray1120-ureters',
  ureter_r: 'urinary-gray1120-ureters',
  liver: 'digestive-glisson-liver',
  pancreas: 'collector-digestive-0005',
  adrenal_l: 'endocrine-adrenal-gland-detail-english',
  adrenal_r: 'endocrine-adrenal-gland-detail-english',
  reproductive: 'reproductive-illu-repdt-male',
  prostate: 'reproductive-male-internal-reproductive-organs',
  fallopian_tubes: 'reproductive-female-anatomy-frontal',
  ovary_l: 'reproductive-female-anatomy-frontal',
  ovary_r: 'reproductive-female-anatomy-frontal',
  uterus: 'reproductive-female-anatomy-frontal',
  vagina: 'reproductive-female-anatomy-frontal',
}

function imageSystemFor(structure) {
  if (structure.category === 'Musculoskeletal') return structure.system === 'muscles' ? 'muscular' : 'skeletal'
  return ({
    Respiratory: 'respiratory', 'Renal / Urinary': 'urinary', Neurological: 'nervous',
    Endocrine: 'endocrine', Digestive: 'digestive', Reproductive: 'reproductive',
    'Eye / Sensory': 'nervous', Cardiovascular: 'cardiovascular', 'Oral / ENT': 'nervous',
    'Immune / Lymphatic': 'lymphatic', Skin: 'integumentary',
  })[structure.category] ?? 'nervous'
}

function mappedByExistingMetadata(structure) {
  return images.find((image) => image.meshIds?.includes(structure.key))
    ?? images.find((image) => image.anatomyStructureIds?.includes(structure.key))
    ?? images.find((image) => image.anatomyStructureId === structure.key)
}

const map = structures.map((structure) => {
  const overviewSystemId = imageSystemFor(structure)
  const explicitImageId = structureImageOverrides[structure.key]
  const explicitImage = explicitImageId ? imageById.get(explicitImageId) : null
  const existingImage = mappedByExistingMetadata(structure)
  const overviewImageId = systemOverviewImageIds[overviewSystemId]
  const overviewImage = imageById.get(overviewImageId)
  const image = explicitImage ?? existingImage ?? overviewImage
  if (!image) throw new Error(`No local reference image found for ${structure.key} (${overviewSystemId}).`)

  const mappingLevel = explicitImage || image.anatomyStructureId === structure.key
    ? 'structure-specific'
    : image.meshIds?.includes(structure.key) || image.anatomyStructureIds?.includes(structure.key)
      ? 'multi-structure-reference'
      : 'system-overview'

  return {
    structureId: structure.key,
    imageId: image.imageId,
    systemId: image.systemId,
    mappingLevel,
    note: mappingLevel === 'system-overview'
      ? 'System overview reference; the selected 3D mesh marks this structure’s exact position.'
      : '',
  }
})

await writeFile(mapPath, `${JSON.stringify(map, null, 2)}\n`, 'utf8')
console.log(`Mapped ${map.length} local 3D structures to local reference images.`)
for (const level of ['structure-specific', 'multi-structure-reference', 'system-overview']) {
  console.log(`${level}: ${map.filter((entry) => entry.mappingLevel === level).length}`)
}
