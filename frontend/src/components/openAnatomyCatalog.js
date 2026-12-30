import structures from './openAnatomyCatalog.json'

export const anatomySystems = [
  { key: 'skin', label: 'Skin' },
  { key: 'skeleton', label: 'Skeleton' },
  { key: 'joints', label: 'Joints' },
  { key: 'muscles', label: 'Muscles' },
  { key: 'organs', label: 'Organs' },
  { key: 'vessels', label: 'Vessels' },
  { key: 'nerves', label: 'Nerves' },
]

export const anatomyStructures = structures
export const anatomyByKey = Object.fromEntries(structures.map((structure) => [structure.key, structure]))

export const explodedSystems = [
  { key: 'integumentary', label: 'Integumentary System', matches: (item) => item.system === 'skin' },
  { key: 'muscular', label: 'Muscular System', matches: (item) => item.system === 'muscles' && !['Respiratory', 'Renal / Urinary'].includes(item.category) },
  { key: 'skeletal', label: 'Skeletal System', matches: (item) => (item.system === 'skeleton' || item.system === 'joints') && item.category !== 'Oral / ENT' },
  { key: 'nervous', label: 'Nervous System', matches: (item) => item.system === 'nerves' || ['Neurological', 'Eye / Sensory', 'Oral / ENT'].includes(item.category) },
  { key: 'cardiovascular', label: 'Cardiovascular System', matches: (item) => item.category === 'Cardiovascular' },
  { key: 'lymphatic', label: 'Lymphatic System', matches: (item) => item.category === 'Immune / Lymphatic' },
  { key: 'respiratory', label: 'Respiratory System', matches: (item) => item.category === 'Respiratory' },
  { key: 'digestive', label: 'Digestive System', matches: (item) => item.category === 'Digestive' },
  { key: 'urinary', label: 'Urinary System', matches: (item) => item.category === 'Renal / Urinary' },
  { key: 'reproductive', label: 'Reproductive System', matches: (item) => item.category === 'Reproductive' },
  { key: 'endocrine', label: 'Endocrine System', matches: (item) => item.category === 'Endocrine' },
]

export function explodedSystemFor(structure) {
  return explodedSystems.find((system) => system.matches(structure))
}

export function structuresForSex(sex) {
  return structures.filter((structure) => !structure.sex || structure.sex === sex)
}

export function displayStructureName(key) {
  return anatomyByKey[key]?.label ?? key.replace(/[_-]/g, ' ')
}
