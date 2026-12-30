export const anatomyModels = [
  {
    key: 'brain-cross-section',
    file: 'brain-cross-section.glb',
    symbol: '🧠',
    homepage: true,
    selectionLabel: 'Brain cross-section model',
    names: { en: 'Brain cross-section', km: 'ផ្នែកកាត់ខួរក្បាល', fr: 'Coupe du cerveau' },
    meshes: ['Mesh'],
  },
  {
    key: 'heart-cross-section',
    file: 'heart-cross-section.glb',
    symbol: '❤️',
    homepage: true,
    selectionLabel: 'Heart cross-section model',
    names: { en: 'Heart cross-section', km: 'ផ្នែកកាត់បេះដូង', fr: 'Coupe du cœur' },
    meshes: ['Mesh'],
  },
  {
    key: 'uterus',
    file: 'uterus.glb',
    symbol: '⚕️',
    homepage: true,
    selectionLabel: 'Uterus model',
    names: { en: 'Uterus', km: 'ស្បូន', fr: 'Utérus' },
    meshes: ['Mesh'],
  },
  {
    key: 'liver',
    file: 'liver.glb',
    symbol: '🟤',
    homepage: true,
    selectionLabel: 'Liver model',
    names: { en: 'Liver', km: 'ថ្លើម', fr: 'Foie' },
    meshes: ['Mesh'],
  },
  {
    key: 'heart-lungs',
    file: 'heart-lungs.glb',
    symbol: '🫀',
    homepage: true,
    selectionLabel: 'Heart and lungs model',
    names: { en: 'Heart and lungs', km: 'បេះដូង និងសួត', fr: 'Cœur et poumons' },
    meshes: ['Mesh'],
  },
  {
    key: 'human-muscle-figure',
    file: 'human-muscle-figure.glb',
    symbol: '🧍',
    selectionLabel: 'Human muscle figure',
    names: { en: 'Human muscle figure', km: 'រូបសាច់ដុំមនុស្ស', fr: 'Figure musculaire humaine' },
    meshes: ['Mesh'],
  },
  {
    key: 'half-skin-half-muscle-figure',
    file: 'half-skin-half-muscle-figure.glb',
    symbol: '🧍',
    selectionLabel: 'Half-skin half-muscle figure',
    names: { en: 'Half-skin half-muscle figure', km: 'រូបរាងកាយពាក់កណ្តាលស្បែក និងសាច់ដុំ', fr: 'Figure moitié peau, moitié muscles' },
    meshes: ['Mesh'],
  },
  {
    key: 'thorax-organs',
    symbol: '🫁',
    file: 'organs-thorax.glb',
    names: { en: 'Thoracic organs', km: 'សរីរាង្គក្នុងទ្រូង', fr: 'Organes du thorax' },
    meshes: ['bronchi', 'liver', 'lungs', 'oesophagus', 'stomach', 'trachea'],
    license: 'CC BY-SA 4.0',
    attribution: 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.',
  },
  {
    key: 'thorax-nerves',
    symbol: '⚡',
    file: 'nervous-thorax.glb',
    names: { en: 'Thoracic nerves', km: 'សរសៃប្រសាទក្នុងទ្រូង', fr: 'Nerfs du thorax' },
    meshes: ['axillary-nerve.l', 'axillary-nerve.r', 'intercostal-nerves.l', 'intercostal-nerves.r', 'minor-nerves-thorax.l', 'minor-nerves-thorax.r', 'spinal-nerve-roots.l', 'spinal-nerve-roots.r', 'sympathetic-trunk.l', 'sympathetic-trunk.r', 'vagus-nerve.r'],
    license: 'CC BY-SA 4.0',
    attribution: 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.',
  },
  {
    key: 'thorax-vessels',
    symbol: '❤️',
    file: 'vascular-thorax.glb',
    names: { en: 'Thoracic vessels', km: 'សរសៃឈាមក្នុងទ្រូង', fr: 'Vaisseaux du thorax' },
    meshes: ['aorta', 'axillary-artery.l', 'axillary-artery.r', 'azygos-vein', 'brachiocephalic-veins', 'cardiac-veins', 'coeliac-trunk', 'coronary-arteries', 'heart-valves', 'heart', 'hepatic-veins', 'minor-vessels-thorax.l', 'minor-vessels-thorax', 'minor-vessels-thorax.r', 'pulmonary-arteries', 'pulmonary-veins', 'subclavian-arteries', 'subclavian-veins', 'superior-vena-cava'],
    license: 'CC BY-SA 4.0',
    attribution: 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.',
  },
  {
    key: 'head-nerves',
    symbol: '🧠',
    file: 'nervous-head.glb',
    names: { en: 'Brain and head nerves', km: 'ខួរក្បាល និងសរសៃប្រសាទក្បាល', fr: 'Cerveau et nerfs de la tête' },
    meshes: ['abducens-nerve.l', 'abducens-nerve.r', 'amygdala.l', 'amygdala.r', 'basal-ganglia.l', 'basal-ganglia.r', 'cerebellum.l', 'cerebellum', 'cerebellum.r', 'cerebral-white-matter.l', 'cerebral-white-matter', 'cerebral-white-matter.r', 'eye.l', 'eye.r', 'facial-nerve.l', 'facial-nerve.r', 'frontal-lobe.l', 'frontal-lobe.r', 'glossopharyngeal-nerve.l', 'glossopharyngeal-nerve.r', 'hippocampus.l', 'hippocampus.r', 'hypoglossal-nerve.l', 'hypoglossal-nerve.r', 'hypothalamus', 'insula.l', 'insula.r', 'lacrimal-apparatus.l', 'lacrimal-apparatus.r', 'limbic-lobe.l', 'limbic-lobe.r', 'medulla-oblongata.l', 'medulla-oblongata.r', 'midbrain.l', 'midbrain.r', 'occipital-lobe.l', 'occipital-lobe.r', 'oculomotor-nerve.l', 'oculomotor-nerve.r', 'olfactory-nerve.l', 'olfactory-nerve.r', 'optic-nerve.l', 'optic-nerve.r', 'parietal-lobe.l', 'parietal-lobe.r', 'pons.l', 'pons.r', 'temporal-lobe.l', 'temporal-lobe.r', 'thalamus.l', 'thalamus.r', 'trigeminal-nerve.l', 'trigeminal-nerve.r', 'trochlear-nerve.l', 'trochlear-nerve.r', 'vestibulocochlear-nerve.l', 'vestibulocochlear-nerve', 'vestibulocochlear-nerve.r'],
    license: 'CC BY-SA 4.0',
    attribution: 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.',
  },
  {
    key: 'abdomen-organs',
    symbol: '〰️',
    file: 'organs-abdomen.glb',
    names: { en: 'Abdominal organs', km: 'សរីរាង្គក្នុងពោះ', fr: 'Organes abdominaux' },
    meshes: ['adrenal-gland.l', 'adrenal-gland.r', 'duodenum', 'gallbladder', 'kidney.l', 'kidney.r', 'omentum', 'pancreas', 'small-intestine', 'ureter.l', 'ureter.r'],
    license: 'CC BY-SA 4.0',
    attribution: 'Derived from Z-Anatomy and BodyParts3D; converted by Marrow.',
  },
]

export function getAnatomyModel(key) {
  return anatomyModels.find((model) => model.key === key)
}

export const homepageModels = [
  getAnatomyModel('brain-cross-section'),
  getAnatomyModel('heart-cross-section'),
  getAnatomyModel('uterus'),
  getAnatomyModel('liver'),
  getAnatomyModel('heart-lungs'),
].filter(Boolean)

export function displayMeshName(name) {
  return name
    .replace(/\.l$/i, ' (left)')
    .replace(/\.r$/i, ' (right)')
    .replace(/[-_.]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}
