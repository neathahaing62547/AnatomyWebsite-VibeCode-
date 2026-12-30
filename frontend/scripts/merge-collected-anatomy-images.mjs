import { createHash } from 'node:crypto'
import { readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicRoot = path.join(root, 'public')
const collectorRoot = path.join(publicRoot, 'data', 'anatomy')
const catalogPath = path.join(root, 'src', 'data', 'anatomyImageAssets.json')
const systems = [
  'skeletal', 'muscular', 'nervous', 'cardiovascular', 'lymphatic', 'respiratory',
  'digestive', 'urinary', 'reproductive', 'endocrine', 'integumentary',
]

const catalog = JSON.parse(await readFile(catalogPath, 'utf8'))
const sourcePages = new Set(catalog.map((image) => image.sourceUrl).filter(Boolean))
const imageIds = new Set(catalog.map((image) => image.imageId))
const hashes = new Set()

for (const image of catalog) {
  if (!image.imagePath?.startsWith('/')) continue
  const localPath = path.resolve(publicRoot, image.imagePath.slice(1))
  if (!localPath.startsWith(`${publicRoot}${path.sep}`)) continue
  try {
    hashes.add(createHash('sha256').update(await readFile(localPath)).digest('hex'))
  } catch {
    // Keep catalog entries whose asset is hosted outside the local filesystem.
  }
}

let added = 0
let skippedDuplicate = 0
const summary = []

for (const systemId of systems) {
  const filePath = path.join(collectorRoot, `${systemId}.json`)
  let records
  try {
    records = JSON.parse(await readFile(filePath, 'utf8'))
  } catch {
    summary.push(`${systemId}: no collector data`)
    continue
  }

  let systemAdded = 0
  for (const record of records) {
    const sourceUrl = record.image?.sourcePage
    const imagePath = record.image?.localPath
    if (!sourceUrl || !imagePath || record.system !== systemId) continue

    const localPath = path.resolve(publicRoot, imagePath.replace(/^\/+/, ''))
    if (!localPath.startsWith(`${publicRoot}${path.sep}`)) continue
    let bytes
    try {
      const details = await stat(localPath)
      if (!details.isFile() || details.size === 0) continue
      bytes = await readFile(localPath)
    } catch {
      continue
    }

    const hash = createHash('sha256').update(bytes).digest('hex')
    if (sourcePages.has(sourceUrl) || hashes.has(hash)) {
      skippedDuplicate += 1
      continue
    }

    const imageId = `collector-${record.id.toLowerCase()}`
    if (imageIds.has(imageId)) continue
    catalog.push({
      imageId,
      systemId,
      anatomyStructureId: null,
      imagePath,
      title: record.title || record.id,
      description: record.description || record.title || `Anatomy reference image for the ${systemId} system.`,
      sourceWebsite: record.image.sourceName || 'Wikimedia Commons',
      sourceTitle: record.title || record.id,
      sourceUrl,
      attribution: record.image.author || record.image.attribution || 'Creator not listed',
      license: record.image.license || 'Public domain',
      licenseUrl: record.image.licenseUrl || sourceUrl,
      availableLanguages: ['en'],
      view: record.view || '',
    })

    sourcePages.add(sourceUrl)
    hashes.add(hash)
    imageIds.add(imageId)
    added += 1
    systemAdded += 1
  }
  summary.push(`${systemId}: +${systemAdded}, total ${catalog.filter((image) => image.systemId === systemId).length}`)
}

await writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8')
console.log(`Added ${added} local collector images; skipped ${skippedDuplicate} duplicates.`)
console.log(summary.join('\n'))
