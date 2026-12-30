import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const catalogPath = path.join(root, 'src', 'data', 'anatomyImageAssets.json')
const imageDirectory = path.join(root, 'public', 'images', 'anatomy', 'skeletal')
const fileTitle = 'Thoracic Cage with Spine - Anatomy.gif'
const sourceUrl = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileTitle.replaceAll(' ', '_'))}`
const userAgent = 'VibeAnatomy/1.0 (educational anatomy gallery; https://github.com/MervinR07/open-anatomy-3d)'

const apiUrl = new URL('https://commons.wikimedia.org/w/api.php')
apiUrl.search = new URLSearchParams({
  action: 'query',
  titles: `File:${fileTitle}`,
  prop: 'imageinfo',
  iiprop: 'url|size|mime|extmetadata',
  iiurlwidth: '1400',
  format: 'json',
}).toString()

const response = await fetch(apiUrl, { headers: { 'User-Agent': userAgent } })
if (!response.ok) throw new Error(`Wikimedia API returned HTTP ${response.status}`)
const payload = await response.json()
const page = Object.values(payload.query?.pages ?? {})[0]
const info = page?.imageinfo?.[0]
if (!info) throw new Error('Wikimedia did not return the requested image file.')

const mimeExtension = { 'image/gif': 'gif', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/svg+xml': 'svg' }
const extension = mimeExtension[info.mime]
if (!extension) throw new Error(`Unsupported Commons image type: ${info.mime}`)
const imageName = `thoracic-cage-with-spine-anatomy.${extension}`
const imagePath = `/images/anatomy/skeletal/${imageName}`
const imageResponse = await fetch(info.thumburl ?? info.url, { headers: { 'User-Agent': userAgent } })
if (!imageResponse.ok) throw new Error(`Wikimedia image request returned HTTP ${imageResponse.status}`)
const bytes = Buffer.from(await imageResponse.arrayBuffer())
if (!bytes.length) throw new Error('Wikimedia returned an empty image.')
await mkdir(imageDirectory, { recursive: true })
await writeFile(path.join(imageDirectory, imageName), bytes)

const catalog = JSON.parse(await readFile(catalogPath, 'utf8'))
const imageId = 'skeletal-thoracic-cage-with-spine-anatomy'
const existing = catalog.findIndex((image) => image.imageId === imageId || image.sourceUrl === sourceUrl)
const record = {
  imageId,
  systemId: 'skeletal',
  anatomyStructureId: null,
  anatomyStructureIds: ['ribs_l', 'ribs_r', 'sternum', 'spine_cervical', 'spine_thoracic', 'spine_lumbar', 'pelvis'],
  focusStructureId: 'sternum',
  anatomicalSide: 'bilateral',
  anatomicalView: 'Animated thoracic cage and spine model',
  imagePath,
  title: 'Thoracic cage with spine',
  description: 'Reference image of the thoracic cage, including the ribs, costal cartilages, sternum, and thoracic vertebrae.',
  function: 'The thoracic cage protects the heart and lungs and moves with the respiratory muscles during breathing.',
  location: 'The thorax, between the neck and abdomen. The ribs attach posteriorly to the thoracic vertebrae; the anterior rib ends connect to the sternum through costal cartilage.',
  relatedStructureIds: ['heart', 'lung_l', 'lung_r'],
  mappingNote: 'Costal cartilages and intervertebral discs are shown in the reference image but have no separately selectable meshes in this local GLB. The pictured cervical, thoracic, lumbar, and sacral spine areas are mapped to the available local spine and pelvis nodes.',
  annotations: [],
  sourceWebsite: 'Wikimedia Commons',
  sourceTitle: fileTitle,
  sourceUrl,
  attribution: 'DrJanaOfficial',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  availableLanguages: ['en'],
  view: '',
  referenceSources: [{
    title: 'OpenStax Anatomy & Physiology 2e: The Thoracic Cage',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/7-4-the-thoracic-cage',
  }],
  modelUrl: '/models/anatomy/anatomy-male.glb',
  meshIds: ['ribs_l', 'ribs_r', 'sternum', 'spine_cervical', 'spine_thoracic', 'spine_lumbar', 'pelvis'],
}
if (existing >= 0) catalog.splice(existing, 1)
catalog.unshift(record)
await writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8')
console.log(`Saved ${bytes.length} bytes to ${imagePath} and added the verified thoracic cage mesh mapping.`)
