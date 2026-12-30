import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const projectRoot = path.resolve(frontendRoot, '..')
const sourceRoot = process.env.MINT_ANATOMY_SOURCE
  || path.resolve(process.env.USERPROFILE, 'Downloads', 'Free Human Anatomy 3D Models_ GLB, FBX, OBJ, STL _ Mint')
const imageRoot = path.join(projectRoot, 'backend', 'public', 'images', 'mint-anatomy')
const frontendImageRoot = path.join(frontendRoot, 'public', 'images', 'mint-anatomy')
const dataRoot = path.join(projectRoot, 'backend', 'database', 'data')
const frontendDataRoot = path.join(frontendRoot, 'public', 'data')

const systems = [
  ['cardiovascular', /heart|cardiac|arter|vein|vascular|blood|aorta|atrium|ventricle|capillar/],
  ['reproductive', /reproduct|uter|ovary|ovarian|test|prostate|penis|vagina|placenta|sperm/],
  ['endocrine', /endocrin|thyroid|pituitary|adrenal|pancreas|hormone/],
  ['lymphatic', /lymph|immune|spleen|thymus|t.cell|lymphocyte/],
  ['respiratory', /respirat|lung|bronch|trachea|larynx|alveol|airway/],
  ['digestive', /digest|intestin|stomach|liver|colon|esophag|gastro|tooth|teeth|oral|pancreas/],
  ['urinary', /urinary|kidney|renal|ureter|bladder|nephron|urethra/],
  ['muscular', /muscle|muscular|tendon|bicep|tricep|quadricep|deltoid/],
  ['nervous', /nerv|brain|spinal|neuron|retina|optic|hippocampus|cerebr|eye/],
  ['integumentary', /skin|integument|epiderm|derm|hair|nail/],
]
const viewNames = new Set(['front', 'back', 'side', 'top', 'wire'])

await mkdir(imageRoot, { recursive: true })
await mkdir(frontendImageRoot, { recursive: true })
await mkdir(dataRoot, { recursive: true })
await mkdir(frontendDataRoot, { recursive: true })
const files = (await readdir(sourceRoot)).filter((file) => /^imgi_\d+_.+\.webp$/i.test(file)).sort((a, b) => {
  const number = (value) => Number(value.match(/^imgi_(\d+)_/i)?.[1] ?? 0)
  return number(a) - number(b)
})

const images = []
for (const file of files) {
  const sourceName = file.replace(/^imgi_\d+_/, '').replace(/\.webp$/i, '')
  const parts = sourceName.split('-')
  const finalPart = parts.at(-1)
  const view = viewNames.has(finalPart) ? parts.pop() : null
  const anatomyName = parts.join(' ').replace(/^human\s+/i, '').replace(/^anatomical\s+/i, '')
  const systemId = systems.find(([, pattern]) => pattern.test(anatomyName))?.[0] ?? 'skeletal'
  const title = anatomyName.replace(/\b\w/g, (letter) => letter.toUpperCase())
  const imageId = file.replace(/\.webp$/i, '')

  await copyFile(path.join(sourceRoot, file), path.join(imageRoot, file))
  await copyFile(path.join(sourceRoot, file), path.join(frontendImageRoot, file))
  images.push({
    image_id: imageId,
    system_slug: systemId,
    title: title || 'Anatomy reference',
    view,
    image_path: `/images/mint-anatomy/${file}`,
    source_website: 'Mint',
    source_url: null,
    attribution: 'Mint',
    license: 'Not provided with supplied files',
  })
}

await writeFile(path.join(dataRoot, 'mint-anatomy-images.json'), `${JSON.stringify(images, null, 2)}\n`)
const frontendImages = images.map((image) => ({
  imageId: image.image_id,
  systemId: image.system_slug,
  title: image.title,
  description: image.title,
  anatomicalView: image.view ? `${image.view[0].toUpperCase()}${image.view.slice(1)} view` : 'Reference image',
  view: image.view,
  imagePath: image.image_path,
  sourceWebsite: image.source_website,
  sourceUrl: image.source_url,
  attribution: image.attribution,
  license: image.license,
}))
await writeFile(path.join(frontendDataRoot, 'mint-anatomy-images.json'), `${JSON.stringify(frontendImages)}\n`)
console.log(`Imported ${images.length} Mint anatomy images from ${sourceRoot}`)
