import { access, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const imageRoot = path.join(root, 'public', 'images', 'anatomy')
const catalogPath = path.join(root, 'src', 'data', 'anatomyImageAssets.json')

const selected = [
  { systemId: 'skeletal', file: 'Human skeleton front numbered.png', title: 'Human skeleton, front view', description: 'Numbered anterior view of the human skeleton.', view: 'front' },
  { systemId: 'skeletal', file: 'Axial skeleton diagram.svg', title: 'Axial skeleton diagram', description: 'Diagram of the skull, vertebral column, ribs, and other axial bones.', view: '' },
  { systemId: 'muscular', file: '1105 Anterior and Posterior Views of Muscles.jpg', title: 'Major muscles, anterior and posterior views', description: 'Labeled diagram of major skeletal muscles in front and back views.', view: 'both' },
  { systemId: 'muscular', file: 'Skeletal muscles homo sapiens.JPG', title: 'Major skeletal muscles', description: 'Diagram showing major skeletal muscles of the human body.', view: '' },
  { systemId: 'nervous', file: 'Nervous System (PSF).png', title: 'Human nervous system', description: 'Diagram of the human nervous system.', view: '' },
  { systemId: 'nervous', file: 'Central nervous system.svg', title: 'Central nervous system', description: 'Diagram of the brain and spinal cord.', view: '' },
  { systemId: 'cardiovascular', file: 'Human circulatory system.svg', title: 'Human circulatory system', description: 'Schematic of pulmonary and systemic blood circulation.', view: '' },
  { systemId: 'cardiovascular', file: 'Diagram of the Human Heart.jpg', title: 'Human heart and blood flow', description: 'Diagram of blood flow through the human heart.', view: '' },
  { systemId: 'lymphatic', file: 'TE-Lymphatic system diagram.svg', title: 'Lymphatic system', description: 'Labeled diagram of key lymphatic structures.', view: '' },
  { systemId: 'lymphatic', file: 'Illu lymphatic system.jpg', title: 'Human lymphatic system and lymph nodes', description: 'Illustration of lymphatic vessels and lymph nodes.', view: '' },
  { systemId: 'respiratory', file: 'Human respiratory system-NIH.PNG', title: 'Human respiratory system', description: 'NIH diagram of the human respiratory system.', view: '' },
  { systemId: 'respiratory', file: 'Respiratory system complete numbered.svg', title: 'Respiratory organs, numbered diagram', description: 'Numbered diagram of the human respiratory system.', view: '' },
  { systemId: 'digestive', file: 'Digestive System.png', title: 'Digestive system', description: 'Diagram of the human digestive system.', view: '' },
  { systemId: 'digestive', file: 'Digestive system diagram en.svg', title: 'Digestive tract and organs', description: 'Labeled diagram of the human digestive system.', view: '' },
  { systemId: 'urinary', file: 'Anatomytool Male and female urinary tract English.jpg', title: 'Male and female urinary tract', description: 'Labeled male and female urinary anatomy.', view: 'both' },
  { systemId: 'urinary', file: 'Urinary system.gif', title: 'Urinary system', description: 'Diagram of the human urinary system.', view: '' },
  { systemId: 'reproductive', file: 'Illu repdt male.jpg', title: 'Male reproductive system', description: 'Cross-section diagram of the male reproductive system.', view: '' },
  { systemId: 'reproductive', file: 'Female anatomy frontal.png', title: 'Female reproductive anatomy, front view', description: 'Frontal schematic drawing of the female reproductive organs.', view: 'front' },
  { systemId: 'endocrine', file: 'Endocrine System.svg', title: 'Endocrine system', description: 'Diagram of the major endocrine glands.', view: '' },
  { systemId: 'endocrine', file: '1801 The Endocrine System.jpg', title: 'Major endocrine organs', description: 'Illustration of the major organs of the endocrine system.', view: '' },
  { systemId: 'integumentary', file: 'Anatomy The Skin - NCI Visuals Online.jpg', title: 'Skin layers and structures', description: 'NCI diagram of the epidermis, dermis, glands, vessels, and hair follicle.', view: '' },
  { systemId: 'integumentary', file: 'Skin.png', title: 'Anatomy of the skin', description: 'Labeled diagram explaining the components and layers of human skin.', view: '' },
  { systemId: 'skeletal', file: '202403 human anatomy skeleton.svg', title: 'Human anatomy skeleton', description: 'Full body skeletal anatomy illustration from DBCLS.', view: '' },
  { systemId: 'skeletal', file: 'Skeleton whole body.svg', title: 'Skeleton, anterior and lateral views', description: 'Anterior and lateral diagrams of the human skeleton.', view: 'both' },
  { systemId: 'muscular', file: 'Muscular system.svg', title: 'Male muscular system', description: 'Diagram of the major muscle groups.', view: '' },
  { systemId: 'muscular', file: '1121 Intrinsic Muscles of the Hand.jpg', title: 'Intrinsic muscles of the hand', description: 'OpenStax labeled diagrams of the intrinsic hand muscles.', anatomyStructureId: 'hand_muscles_l', view: '' },
  { systemId: 'nervous', file: 'Nervous system.svg', title: 'Nervous system and peripheral nerves', description: 'Diagram of the human central and peripheral nervous systems.', view: '' },
  { systemId: 'nervous', file: 'NervSis.jpg', title: 'Nervous system, detailed view', description: 'Detailed anatomy illustration of the human nervous system.', view: '' },
  { systemId: 'cardiovascular', file: 'Heart blood.png', title: 'Coronary blood vessels', description: 'Schematic of the coronary vessels on the heart.', view: '' },
  { systemId: 'cardiovascular', file: 'Diagram of the human heart.svg', id: 'heart-chambers-valves', title: 'Heart chambers, valves, and vessels', description: 'Labeled diagram of the heart chambers, valves, and major vessels.', anatomyStructureId: 'heart', view: '' },
  { systemId: 'lymphatic', file: 'Anatomy of the lymphatic system.jpg', title: 'Lymphatic vessels and lymphoid organs', description: 'Scientific diagram of lymphatic drainage, lymph nodes, and lymphoid organs.', view: '' },
  { systemId: 'lymphatic', file: 'Lymph nodes illustration.jpg', title: 'Lymph node regions', description: 'NCI illustration showing major lymph node groups from neck to upper thigh.', view: '' },
  { systemId: 'respiratory', file: '2301 Major Respiratory Organs.jpg', title: 'Major respiratory organs', description: 'OpenStax labeled illustration of the major respiratory structures.', view: '' },
  { systemId: 'respiratory', file: 'The human lungs.png', title: 'Human lungs and airways', description: 'Diagram showing the lungs and main branching airways.', view: '' },
  { systemId: 'digestive', file: 'Stomach Location.png', title: 'Stomach and nearby digestive organs', description: 'NCI diagram locating the stomach among neighboring digestive organs.', anatomyStructureId: 'stomach', view: '' },
  { systemId: 'digestive', file: 'Digestive system diagram numbered.svg', title: 'Digestive tract, numbered diagram', description: 'Numbered diagram of the gastrointestinal tract and accessory organs.', view: '' },
  { systemId: 'urinary', file: 'Urinary system.jpg', id: 'urinary-system-photograph', title: 'Urinary organs', description: 'Illustration showing kidneys, ureters, bladder, and urethra.', view: '' },
  { systemId: 'urinary', file: 'Kidney nephron.jpg', title: 'Kidney and nephron anatomy', description: 'Anatomical diagram of kidney structures and the nephron.', view: '' },
  { systemId: 'reproductive', file: 'Male and female anatomy.svg', title: 'Male and female reproductive anatomy', description: 'Comparative lateral diagrams of male and female reproductive anatomy.', view: 'both' },
  { systemId: 'reproductive', file: 'Human (Male Reproductive System).jpg', title: 'Male reproductive system, front and side', description: 'Front and side views of the male reproductive system.', view: 'both' },
  { systemId: 'endocrine', file: 'Endocrine glands.png', title: 'Major endocrine glands', description: 'Labeled illustration of major hormone-producing glands.', view: '' },
  { systemId: 'endocrine', file: 'Endocrine miscelaneous en.svg', title: 'Endocrine organs and glands', description: 'Diagram identifying the main components of the endocrine system.', view: '' },
  { systemId: 'integumentary', file: 'Anatomy of the skin.jpg', title: 'Skin layers and hair structures', description: 'Diagram of epidermis, dermis, hypodermis, and hair follicle structures.', view: '' },
  { systemId: 'integumentary', file: 'Skin layers.svg', title: 'Labeled layers of the skin', description: 'Diagram showing the layers of human skin.', view: '' },
]

function plainText(value = '') {
  return value
    .replace(/<br\s*\/?\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

function slug(value) {
  return value.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function licenseAllowed(license) {
  return /^(public domain|cc0|cc by(?:-sa)?(?:\s|$))/i.test(license)
}

function mediaExtension(url) {
  const ext = path.extname(new URL(url).pathname).toLowerCase()
  return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'].includes(ext) ? ext : '.png'
}

const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

const titles = selected.map((asset) => `File:${asset.file}`).join('|')
const params = new URLSearchParams({
  action: 'query', titles, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1200',
  format: 'json', origin: '*',
})
const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
  headers: { 'User-Agent': 'AnatomyDashboardImageLibrary/1.0 (educational project)' },
})
if (!response.ok) throw new Error(`Commons metadata request failed: ${response.status}`)
const data = await response.json()
if (data.error) throw new Error(`Commons metadata request failed: ${data.error.info}`)

const pages = Object.values(data.query?.pages ?? [])
const pageByTitle = new Map(pages.map((page) => [page.title.toLowerCase().replaceAll('_', ' '), page]))
const catalog = []
const skipped = []

for (const item of selected) {
  const page = pageByTitle.get(`file:${item.file}`.toLowerCase())
  const info = page?.imageinfo?.[0]
  const metadata = info?.extmetadata ?? {}
  const license = plainText(metadata.LicenseShortName?.value ?? '')
  const author = plainText(metadata.Artist?.value ?? '') || 'Creator not listed on the Commons file page'
  if (!info?.thumburl || !info.descriptionurl || !licenseAllowed(license)) {
    skipped.push(`${item.systemId}: ${item.file} (missing URL or reusable license: ${license || 'unknown'})`)
    continue
  }

  const ext = mediaExtension(info.thumburl)
  const fileName = `${slug(item.file)}${ext}`
  const relativePath = `/images/anatomy/${item.systemId}/${fileName}`
  const target = path.join(imageRoot, item.systemId, fileName)
  let imageBytes
  try { await access(target) } catch {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const imageResponse = await fetch(info.thumburl, {
        headers: { 'User-Agent': 'AnatomyDashboardImageLibrary/1.0 (educational project)' },
      })
      if (imageResponse.ok) {
        imageBytes = new Uint8Array(await imageResponse.arrayBuffer())
        break
      }
      if (imageResponse.status !== 429 || attempt === 3) {
        skipped.push(`${item.systemId}: ${item.file} (download returned ${imageResponse.status})`)
        break
      }
      const retryAfter = Number(imageResponse.headers.get('retry-after'))
      await pause(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2000 * (2 ** attempt))
    }
    if (!imageBytes) continue
  }
  await mkdir(path.dirname(target), { recursive: true })
  if (imageBytes) await writeFile(target, imageBytes)

  catalog.push({
    imageId: `${item.systemId}-${item.id ?? slug(item.file)}`,
    systemId: item.systemId,
    anatomyStructureId: item.anatomyStructureId ?? null,
    imagePath: relativePath,
    title: item.title,
    description: plainText(metadata.ImageDescription?.value ?? '') || item.description,
    sourceWebsite: 'Wikimedia Commons',
    sourceTitle: page.title.replace(/^File:/, ''),
    sourceUrl: info.descriptionurl,
    attribution: author,
    license,
    licenseUrl: plainText(metadata.LicenseUrl?.value ?? '') || info.descriptionurl,
    availableLanguages: ['en'],
    view: item.view,
  })
}

await mkdir(path.dirname(catalogPath), { recursive: true })
await writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8')
console.log(`Downloaded ${catalog.length} licensed anatomy illustrations into public/images/anatomy.`)
for (const item of skipped) console.warn(`Skipped: ${item}`)
if (catalog.length === 0) process.exitCode = 1
