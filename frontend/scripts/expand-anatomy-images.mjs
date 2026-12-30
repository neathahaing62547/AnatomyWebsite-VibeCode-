import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const imageRoot = path.join(root, 'public', 'images', 'anatomy')
const catalogPath = path.join(root, 'src', 'data', 'anatomyImageAssets.json')
const userAgent = 'AnatomyImageLibrary/1.0 (https://github.com/MervinR07/open-anatomy-3d)'
// Keep the gallery balanced at roughly 210 local images across its 11 systems.
const targetPerSystem = 19
const systems = [
  { id: 'skeletal', categories: ['Category:Anatomy of the human skeletal system', 'Category:Human bones', 'Category:Human skeletal system'] },
  { id: 'muscular', categories: ['Category:Anatomy of the human muscular system', 'Category:Muscular system', 'Category:Muscles of the human body'] },
  { id: 'nervous', categories: ['Category:Neuroanatomy of humans', 'Category:Human nervous system', 'Category:Neuroanatomy'] },
  { id: 'cardiovascular', categories: ['Category:Human cardiovascular system', 'Category:Human heart', 'Category:Human blood vessels'] },
  { id: 'lymphatic', categories: ['Category:Lymphatic system', 'Category:Human lymph nodes', 'Category:Lymphatic vessels'] },
  { id: 'respiratory', categories: ['Category:Anatomy of the human respiratory system', 'Category:Human lungs', 'Category:Human respiratory system'] },
  { id: 'digestive', categories: ['Category:Human digestive system', 'Category:Human digestive organs', 'Category:Human digestive anatomy'] },
  { id: 'urinary', categories: ['Category:Human urinary system', 'Category:Human kidneys', 'Category:Urinary system'] },
  { id: 'reproductive', categories: ['Category:Human reproductive system', 'Category:Human reproductive organs', 'Category:Male reproductive system', 'Category:Female reproductive system'] },
  { id: 'endocrine', categories: ['Category:Endocrine system', 'Category:Endocrine glands', 'Category:Human endocrine system'] },
  { id: 'integumentary', categories: ['Category:Human skin', 'Category:Skin anatomy', 'Category:Anatomy of the skin'] },
]
const relevant = {
  skeletal: /skeleton|skeletal|bone|osteolog|skull|vertebr|rib cage|pelvis|femur/i,
  muscular: /muscle|muscular|musculature|myolog|tendon|myofiber/i,
  nervous: /nerv|brain|spinal|neuron|cranial|cerebr|ganglion/i,
  cardiovascular: /cardio|heart|artery|arterial|vein|vascular|blood vessel|circulation|aorta/i,
  lymphatic: /lymph|thymus|spleen|lymph node|lymph vessel/i,
  respiratory: /respirat|lung|bronch|alveol|trachea|airway|pulmonary/i,
  digestive: /digest|stomach|intestin|gastro|liver|pancreas|colon|esophag|duodenum/i,
  urinary: /urinary|kidney|renal|nephron|ureter|bladder|urethra/i,
  reproductive: /reproduct|uterus|ovary|testis|genital|prostate|penis|vagina|fallopian/i,
  endocrine: /endocrin|gland|thyroid|pituitary|adrenal|hormone|pineal/i,
  integumentary: /skin|integument|epiderm|derm|hair follicle|sweat gland|sebaceous/i,
}

const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))
const clean = (value = '') => value.replace(/<br\s*\/?\s*>/gi, ' ').replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
  .replace(/\s+/g, ' ').trim()
const slug = (value) => value.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const allowedLicense = (value) => /^(public domain|cc0|cc by(?:-sa)?(?:\s|$))/i.test(value)
const extension = (url) => {
  const ext = path.extname(new URL(url).pathname).toLowerCase()
  return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'].includes(ext) ? ext : '.png'
}

async function commonsCategory(categoryTitle, continuation = {}) {
  const params = new URLSearchParams({
    action: 'query', generator: 'categorymembers', gcmtitle: categoryTitle,
    gcmtype: 'file', gcmlimit: '50', prop: 'imageinfo',
    iiprop: 'url|extmetadata|size', iiurlwidth: '800', format: 'json', origin: '*',
  })
  for (const [key, value] of Object.entries(continuation)) params.set(key, value)
  for (let attempt = 0; attempt < 5; attempt += 1) {
    let response
    try {
      response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
        headers: { 'User-Agent': userAgent },
        signal: AbortSignal.timeout(20000),
      })
    } catch (error) {
      if (attempt === 4) throw error
      await pause(1500 * (attempt + 1))
      continue
    }
    if (!response.ok) {
      if (![429, 503].includes(response.status) || attempt === 4) throw new Error(`Commons search failed: ${response.status}`)
      const retry = Number(response.headers.get('retry-after'))
      if (Number.isFinite(retry) && retry > 0) console.warn(`Commons asked for a ${retry}s pause before retrying.`)
      await pause(Number.isFinite(retry) && retry > 0 ? retry * 1000 : 3000 * (attempt + 1))
      continue
    }
    const data = await response.json()
    if (!data.error) return data
    if (attempt === 4) throw new Error(`Commons category failed: ${data.error.info}`)
    const retry = Number(response.headers.get('retry-after'))
    await pause(Number.isFinite(retry) && retry > 0 ? retry * 1000 : 2500 * (attempt + 1))
  }
  return { query: { pages: {} } }
}

async function downloadImage(url) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': userAgent },
        signal: AbortSignal.timeout(30000),
      })
      if (response.ok) return new Uint8Array(await response.arrayBuffer())
      if (response.status !== 429 || attempt === 4) return null
      const retry = Number(response.headers.get('retry-after'))
      await pause(Number.isFinite(retry) && retry > 0 ? retry * 1000 : 2500 * (attempt + 1))
    } catch (error) {
      if (attempt === 4) {
        console.warn(`Image download timed out or failed: ${error.message}`)
        return null
      }
      await pause(1000 * (attempt + 1))
    }
  }
  return null
}

const catalog = JSON.parse(await readFile(catalogPath, 'utf8'))
const existingTitles = new Set(catalog.map((item) => item.sourceTitle.toLowerCase()))
const imageIds = new Set(catalog.map((item) => item.imageId))
let downloaded = 0
const summary = []

for (const system of systems) {
  let count = catalog.filter((item) => item.systemId === system.id).length
  const seen = new Set()
  for (const category of system.categories) {
    if (count >= targetPerSystem) break
    let continuation = {}
    while (count < targetPerSystem) {
      // Commons applies request limits; leave breathing room between category pages.
      await pause(1200)
      console.log(`Checking ${system.id}: ${category}`)
      let result
      try { result = await commonsCategory(category, continuation) } catch (error) {
        console.warn(`Skipped unavailable category ${category}: ${error.message}`)
        break
      }
      if (result.error) {
        console.warn(`Skipped Commons category ${category}: ${result.error.info}`)
        break
      }
      const pages = Object.values(result.query?.pages ?? {}).sort((a, b) => a.index - b.index)
      for (const page of pages) {
        if (count >= targetPerSystem) break
        const sourceTitle = page.title.replace(/^File:/i, '')
        const key = sourceTitle.toLowerCase()
        if (seen.has(key) || existingTitles.has(key)) continue
        seen.add(key)
        const info = page.imageinfo?.[0]
        const metadata = info?.extmetadata ?? {}
        const description = clean(metadata.ImageDescription?.value ?? '')
        const license = clean(metadata.LicenseShortName?.value ?? '')
        const searchable = `${sourceTitle} ${description}`
        const width = Number(info?.width ?? info?.thumbwidth ?? 0)
        const height = Number(info?.height ?? info?.thumbheight ?? 0)
        if (!info?.thumburl || !info.descriptionurl || !allowedLicense(license)
          || !relevant[system.id].test(searchable) || Math.max(width, height) < 400) continue

        const ext = extension(info.thumburl)
        const fileName = `${slug(sourceTitle)}${ext}`
        let imageId = `${system.id}-${slug(sourceTitle)}`
        if (imageIds.has(imageId)) imageId = `${imageId}-${ext.slice(1)}`
        if (imageIds.has(imageId)) continue
        const relativePath = `/images/anatomy/${system.id}/${fileName}`
        const target = path.join(imageRoot, system.id, fileName)
        let bytes
        try { await access(target) } catch { bytes = await downloadImage(info.thumburl) }
        if (!bytes && !await access(target).then(() => true, () => false)) continue
        if (bytes) {
          await mkdir(path.dirname(target), { recursive: true })
          await writeFile(target, bytes)
        }
        catalog.push({
          imageId, systemId: system.id, anatomyStructureId: null, imagePath: relativePath,
          title: clean(metadata.ObjectName?.value ?? '') || sourceTitle.replace(/\.[^.]+$/, '').replaceAll('_', ' '),
          description: description || `Anatomical illustration related to the ${system.id} system.`,
          sourceWebsite: 'Wikimedia Commons', sourceTitle, sourceUrl: info.descriptionurl,
          attribution: clean(metadata.Artist?.value ?? '') || 'Creator not listed on the Commons file page',
          license, licenseUrl: clean(metadata.LicenseUrl?.value ?? '') || info.descriptionurl,
          availableLanguages: ['en'], view: '',
        })
        existingTitles.add(key)
        imageIds.add(imageId)
        count += 1
        downloaded += 1
        // Keep below Commons' anonymous thumbnail rate limit.
        await pause(5000)
      }
      if (!result.continue || count >= targetPerSystem) break
      continuation = result.continue
    }
    await pause(500)
  }
  summary.push(`${system.id}: ${count}`)
  await writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8')
  console.log(`${system.id}: saved ${count} local images`)
}

await writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8')
console.log(`Added ${downloaded} locally stored, license-checked images. Catalog total: ${catalog.length}.`)
console.log(summary.join('\n'))
if (catalog.length < 200) process.exitCode = 1
