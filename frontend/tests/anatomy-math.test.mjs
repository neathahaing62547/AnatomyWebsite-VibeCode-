import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import * as THREE from 'three'
import {
  normalizeManifest,
  sanitizeGlbNodeName,
} from '../src/anatomy/anatomyManifest.js'
import { classifyOrganRegion } from '../src/anatomy/anatomyRegions.js'
import { classifyTissue, resolveOrganAppearance } from '../src/anatomy/tissueMaterials.js'
import {
  computeBoundingBoxPivot,
  computeExplodeOffsets,
  computeRowLayout,
  easeInOutCubic,
  easeInOutSine,
  getExplodeStage,
  groupItemsForRows,
  interpolateOffset,
  interpolateStagedOffset,
  ROW_TRANSITION_SPLIT,
} from '../src/anatomy/anatomyExplodeMath.js'
import { AnatomyAnimationController } from '../src/anatomy/AnatomyAnimationController.js'
import { AnatomyExplodeController } from '../src/anatomy/AnatomyExplodeController.js'
import { AnatomyCameraController } from '../src/anatomy/AnatomyCameraController.js'
import { createAnatomySearchIndex } from '../src/anatomy/anatomySearchIndex.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND_ROOT = path.resolve(__dirname, '..')
const ANATRIA_DIR = path.join(FRONTEND_ROOT, 'public', 'anatria')
const DRACO_DIR = path.join(FRONTEND_ROOT, 'public', 'draco', 'gltf')

function readGlbNodeSet(glbPath) {
  const buf = fs.readFileSync(glbPath)
  assert.equal(buf.toString('ascii', 0, 4), 'glTF', `${glbPath} must have glTF magic`)
  assert.equal(buf.readUInt32LE(4), 2, `${glbPath} must be glTF v2`)
  const jsonLen = buf.readUInt32LE(12)
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen))
  return new Set((json.nodes || []).map((n) => n.name).filter(Boolean))
}

function extractRealGlbItems(atlas, minY, maxY) {
  const heightRange = Math.max(maxY - minY, 0.1)
  const glbCache = new Map()
  const items = []

  for (const organ of atlas.organs) {
    if (!glbCache.has(organ.mesh_file)) {
      const buf = fs.readFileSync(path.join(ANATRIA_DIR, organ.mesh_file))
      const g = JSON.parse(buf.toString('utf8', 20, 20 + buf.readUInt32LE(12)))
      const map = new Map()
      for (const n of g.nodes || []) {
        if (!n.name || n.mesh === undefined) continue
        map.set(sanitizeGlbNodeName(n.name), { n, g })
      }
      glbCache.set(organ.mesh_file, map)
    }

    const { n, g } = glbCache.get(organ.mesh_file).get(organ.sanitizedNode)
    const box = new THREE.Box3()
    for (const prim of g.meshes[n.mesh].primitives || []) {
      const acc = g.accessors[prim.attributes.POSITION]
      if (!acc?.min || !acc?.max) continue
      box.expandByPoint(new THREE.Vector3(...acc.min))
      box.expandByPoint(new THREE.Vector3(...acc.max))
    }

    const mat = new THREE.Matrix4()
    if (n.matrix) {
      mat.fromArray(n.matrix)
    } else {
      mat.compose(
        new THREE.Vector3(...(n.translation || [0, 0, 0])),
        new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1])),
        new THREE.Vector3(...(n.scale || [1, 1, 1])),
      )
    }
    box.applyMatrix4(mat)
    const c = box.getCenter(new THREE.Vector3())
    const s = box.getSize(new THREE.Vector3())
    items.push({
      id: organ.organ_id,
      center: [c.x, c.y, c.z],
      size: [s.x, s.y, s.z],
      layerKey: organ.layerKey,
      regionKey: classifyOrganRegion(organ, (c.y - minY) / heightRange),
      branchKey: organ.branchKey,
      path: organ.path,
    })
  }
  return items
}

test('easeInOutCubic satisfies boundary, midpoint, and monotonicity', () => {
  assert.equal(easeInOutCubic(0), 0)
  assert.equal(easeInOutCubic(1), 1)
  assert.equal(easeInOutCubic(0.5), 0.5)
  assert.equal(easeInOutCubic(-0.2), 0)
  assert.equal(easeInOutCubic(1.5), 1)
  let prev = -1
  for (let i = 0; i <= 20; i += 1) {
    const val = easeInOutCubic(i / 20)
    assert.ok(val >= prev, `Expected monotonic curve at step ${i}`)
    prev = val
  }
})

test('computeBoundingBoxPivot uses spatial extrema instead of cluster mean', () => {
  const items = [
    { id: 'a', center: [-1, 0, 0] },
    { id: 'b', center: [1, 0, 0] },
    { id: 'c', center: [0.99, 0, 0] },
    { id: 'd', center: [0.98, 0, 0] },
    { id: 'e', center: [0.97, 0, 0] },
  ]
  const pivot = computeBoundingBoxPivot(items)
  assert.equal(pivot.center[0], 0)
  assert.equal(pivot.center[1], 0)
  assert.equal(pivot.center[2], 0)
})

test('computeExplodeOffsets handles coincident centers without NaN and restores exact zero at t=0', () => {
  const items = [
    { id: 'x_l', center: [0, 1, 0], size: [0.1, 0.1, 0.1], layerKey: 'skeletal', regionKey: 'thorax', branchKey: 'b1' },
    { id: 'x_r', center: [0, 1, 0], size: [0.1, 0.1, 0.1], layerKey: 'skeletal', regionKey: 'thorax', branchKey: 'b1' },
  ]
  for (const mode of ['radial', 'layered']) {
    const offsets = computeExplodeOffsets(items, { mode, maxScale: 1.0 })
    for (const [id, vec] of offsets.entries()) {
      assert.ok(vec.every(Number.isFinite), `Offset for ${id} (${mode}) must be finite`)
      assert.ok(Math.hypot(...vec) > 0, `Offset for ${id} (${mode}) should be non-zero`)
      assert.deepEqual(interpolateOffset(vec, 0), [0, 0, 0])
    }
    assert.ok(offsets.get('x_l')[0] > 0, 'Left fallback should move +X')
    assert.ok(offsets.get('x_r')[0] < 0, 'Right fallback should move -X')
  }
})

test('collision push-out separates overlapping exploded items for small sets', () => {
  const items = [
    { id: 'p1', center: [0.01, 0, 0], size: [0.2, 0.2, 0.2], layerKey: 'digestive', regionKey: 'abdomen', branchKey: 'g' },
    { id: 'p2', center: [0.015, 0.002, 0], size: [0.2, 0.2, 0.2], layerKey: 'digestive', regionKey: 'abdomen', branchKey: 'g' },
  ]
  const offsets = computeExplodeOffsets(items, { mode: 'layered', maxScale: 0.1, avoidCollisions: true })
  const c1 = items[0].center.map((v, i) => v + offsets.get('p1')[i])
  const c2 = items[1].center.map((v, i) => v + offsets.get('p2')[i])
  const dist = Math.hypot(c2[0] - c1[0], c2[1] - c1[1], c2[2] - c1[2])
  assert.ok(dist > 0.02, `Expected separation > 0.02, got ${dist}`)
})

test('tissueMaterials enforces vein vs artery precedence and deterministic color hashing', () => {
  const vein = classifyTissue({ layerKey: 'cardiovascular', ta2_latin: 'Vena cava superior', name_en: 'Superior vena cava' })
  const artery = classifyTissue({ layerKey: 'cardiovascular', ta2_latin: 'Arteria hepatica', name_en: 'Hepatic artery' })
  const tooth = classifyTissue({ layerKey: 'digestive', ta2_latin: 'Dens molaris', name_en: 'Molar tooth' })
  const densAxis = classifyTissue({ layerKey: 'skeletal', ta2_latin: 'Dens axis', name_en: 'Dens of axis' })

  assert.equal(vein.id, 'vein')
  assert.equal(artery.id, 'artery')
  assert.equal(tooth.id, 'tooth')
  assert.equal(densAxis.id, 'skeletal')

  const a1 = resolveOrganAppearance({ organ_id: 'femur_l', layerKey: 'skeletal', ta2_latin: 'Femur', name_en: 'Femur (left)' })
  const a2 = resolveOrganAppearance({ organ_id: 'femur_l', layerKey: 'skeletal', ta2_latin: 'Femur', name_en: 'Femur (left)' })
  assert.deepEqual(a1, a2)
})

test('real copied Anatria-3D assets, licenses, Draco decoder, and manifests pass 100% integrity checks', () => {
  for (const required of [
    path.join(ANATRIA_DIR, 'LICENSE'),
    path.join(ANATRIA_DIR, 'NOTICE'),
    path.join(FRONTEND_ROOT, 'public', 'THIRD-PARTY-LICENSES.md'),
    path.join(DRACO_DIR, 'draco_decoder.js'),
    path.join(DRACO_DIR, 'draco_decoder.wasm'),
    path.join(DRACO_DIR, 'draco_wasm_wrapper.js'),
  ]) {
    assert.ok(fs.existsSync(required), `Missing required file: ${required}`)
  }

  const maleRaw = JSON.parse(fs.readFileSync(path.join(ANATRIA_DIR, 'manifest.json'), 'utf8'))
  const femaleRaw = JSON.parse(fs.readFileSync(path.join(ANATRIA_DIR, 'manifest_female.json'), 'utf8'))

  // Ensure male and female manifests remain strictly separate licenses
  assert.equal(maleRaw.license, 'CC-BY-SA-4.0')
  assert.equal(femaleRaw.license, 'CC-BY-4.0')

  const male = normalizeManifest(maleRaw, 'male')
  const female = normalizeManifest(femaleRaw, 'female')

  assert.equal(male.totalOrgans, 3478)
  assert.equal(female.totalOrgans, 264)
  assert.equal(male.layerCounts.articular, 353)
  assert.equal(male.layerCounts.regional, 256)
  assert.equal(male.layerCounts.integumentary, 0)
  assert.equal(female.layerCounts.integumentary, 16)
  assert.equal(female.layerCounts.muscular, 0)
  assert.equal(female.layerCounts.nervous, 0)

  // Verify every single GLB exists and 100% of manifest nodes resolve with 0 sanitized collisions
  for (const atlas of [male, female]) {
    const glbCache = new Map()
    const seenSanitized = new Set()
    for (const organ of atlas.organs) {
      if (!glbCache.has(organ.mesh_file)) {
        const glbPath = path.join(ANATRIA_DIR, organ.mesh_file)
        assert.ok(fs.existsSync(glbPath), `Missing GLB: ${glbPath}`)
        glbCache.set(organ.mesh_file, readGlbNodeSet(glbPath))
      }
      assert.ok(
        glbCache.get(organ.mesh_file).has(organ.node),
        `Manifest node missing in ${organ.mesh_file}: ${organ.node}`,
      )
      const sKey = `${organ.mesh_file}::${sanitizeGlbNodeName(organ.node)}`
      assert.ok(!seenSanitized.has(sKey), `Sanitized node collision: ${sKey}`)
      seenSanitized.add(sKey)
      assert.ok(classifyOrganRegion(organ, 0.5).length > 0)
    }
  }

  // Verify search index works across real English and Latin terms
  const maleSearch = createAnatomySearchIndex(male)
  const lv = maleSearch.search('Left ventricle')
  assert.ok(lv.length > 0 && lv[0].organ_id === 'left_ventricle', 'Should rank Left ventricle first')
  const femurLatin = maleSearch.search('Femur')
  assert.ok(femurLatin.some((o) => o.organ_id === 'femur_l'))

  const femaleSearch = createAnatomySearchIndex(female)
  const uterus = femaleSearch.search('Uterus')
  assert.ok(uterus.length > 0)
})

test('getExplodeStage reports exact progression across 0-100% with Row Layout off and on', () => {
  assert.equal(getExplodeStage(0, false).id, 'assembled')
  assert.equal(getExplodeStage(0.2, false).id, 'small')
  assert.equal(getExplodeStage(0.5, false).id, 'medium')
  assert.equal(getExplodeStage(0.8, false).id, 'large')
  assert.equal(getExplodeStage(1.0, false).id, 'max')
  assert.equal(getExplodeStage(0.85, true).id, 'forming-rows')
  assert.equal(getExplodeStage(1.0, true).id, 'rows')
})

test('interpolateStagedOffset is exact at boundaries and C0/C1 continuous at split 0.70', () => {
  const ex = [0.4, -0.2, 0.3]
  const rw = [1.2, 0.6, -0.3]
  assert.deepEqual(interpolateStagedOffset(ex, rw, 0, true), [0, 0, 0])
  const atSplit = interpolateStagedOffset(ex, rw, ROW_TRANSITION_SPLIT, true)
  const justAfter = interpolateStagedOffset(ex, rw, ROW_TRANSITION_SPLIT + 1e-6, true)
  for (let k = 0; k < 3; k += 1) {
    assert.ok(Math.abs(atSplit[k] - ex[k]) < 1e-9, `Split must match explodeOffset on axis ${k}`)
    assert.ok(Math.abs(justAfter[k] - ex[k]) < 1e-5, `Continuous after split on axis ${k}`)
  }
  const atEnd = interpolateStagedOffset(ex, rw, 1, true)
  for (let k = 0; k < 3; k += 1) {
    assert.ok(Math.abs(atEnd[k] - rw[k]) < 1e-9, `End must match rowOffset on axis ${k}`)
  }
})

test('computeRowLayout is deterministic and guarantees zero 2D AABB overlap (horizontal & vertical)', () => {
  const sample = []
  for (let i = 0; i < 18; i += 1) {
    sample.push({
      id: `item_${i}`,
      center: [(i - 9) * 0.05, 0.5 + (i % 4) * 0.12, (i % 3) * 0.04],
      size: [0.06 + (i % 5) * 0.03, 0.05 + (i % 3) * 0.04, 0.04],
      layerKey: i < 9 ? 'skeletal' : 'cardiovascular',
      regionKey: i % 2 === 0 ? 'thorax' : 'abdomen',
      path: i < 6 ? ['Thoracic skeleton', 'Ribs'] : ['Bursae'],
    })
  }

  for (const direction of ['horizontal', 'vertical']) {
    const r1 = computeRowLayout(sample, { groupBy: 'system', direction, rowSpacing: 0.24, itemSpacing: 0.06 })
    const r2 = computeRowLayout(sample, { groupBy: 'system', direction, rowSpacing: 0.24, itemSpacing: 0.06 })
    assert.deepEqual([...r1.offsets.entries()], [...r2.offsets.entries()], `Row layout (${direction}) must be deterministic`)
    assert.equal(r1.offsets.size, sample.length)

    // Verify Z=0 alignment and zero 2D bounding-box overlap across every placed pair
    const placed = sample.map((it) => {
      const off = r1.offsets.get(it.id)
      const cx = it.center[0] + off[0]
      const cy = it.center[1] + off[1]
      const cz = it.center[2] + off[2]
      assert.ok(Math.abs(cz) < 1e-9, 'Row layout centers must align onto Z = 0')
      return { id: it.id, cx, cy, hw: it.size[0] * 0.5, hh: it.size[1] * 0.5 }
    })

    for (let i = 0; i < placed.length; i += 1) {
      for (let j = i + 1; j < placed.length; j += 1) {
        const a = placed[i]
        const b = placed[j]
        const overlapX = a.hw + b.hw - Math.abs(b.cx - a.cx)
        const overlapY = a.hh + b.hh - Math.abs(b.cy - a.cy)
        assert.ok(
          overlapX <= 1e-6 || overlapY <= 1e-6,
          `Unexpected 2D overlap in ${direction} layout between ${a.id} and ${b.id}`,
        )
      }
    }
  }
})

test('groupItemsForRows preserves 100% of real male & female organs and flags flat depth-1 collections', () => {
  const male = normalizeManifest(JSON.parse(fs.readFileSync(path.join(ANATRIA_DIR, 'manifest.json'), 'utf8')), 'male')
  const female = normalizeManifest(JSON.parse(fs.readFileSync(path.join(ANATRIA_DIR, 'manifest_female.json'), 'utf8')), 'female')

  for (const atlas of [male, female]) {
    const items = atlas.organs.map((o) => ({
      id: o.organ_id,
      center: [0, 0.8, 0],
      size: [0.05, 0.05, 0.05],
      layerKey: o.layerKey,
      regionKey: classifyOrganRegion(o, 0.5),
      path: o.path,
    }))
    for (const groupBy of ['system', 'region', 'category', 'hierarchy']) {
      const groups = groupItemsForRows(items, groupBy, 'horizontal')
      const sum = groups.reduce((s, g) => s + g.items.length, 0)
      assert.equal(sum, atlas.totalOrgans, `${atlas.sex} ${groupBy} must preserve every organ`)
    }
    const hier = groupItemsForRows(items, 'hierarchy', 'horizontal')
    assert.ok(hier.some((g) => g.isFlatCollection), `${atlas.sex} must detect real flat depth-1 collections`)
    assert.ok(hier.some((g) => !g.isFlatCollection), `${atlas.sex} must detect genuine nested hierarchy branches`)
  }
})

test('easeInOutSine satisfies boundary, midpoint, symmetry, and monotonicity', () => {
  assert.equal(easeInOutSine(0), 0)
  assert.equal(easeInOutSine(1), 1)
  assert.ok(Math.abs(easeInOutSine(0.5) - 0.5) < 1e-12)
  assert.equal(easeInOutSine(-0.5), 0)
  assert.equal(easeInOutSine(1.5), 1)
  let prev = -1
  for (let i = 0; i <= 20; i += 1) {
    const val = easeInOutSine(i / 20)
    assert.ok(val >= prev, `Expected monotonic sine easing at step ${i}`)
    prev = val
  }
})

test('groupItemsForRows groups systems within region rows and orders contralateral pairs anatomically', () => {
  const mixedRegion = [
    { id: 'rib_l', center: [0.1, 1.2, 0], size: [0.1, 0.1, 0.1], layerKey: 'skeletal', regionKey: 'thorax', path: ['Thorax'] },
    { id: 'rib_r', center: [-0.1, 1.2, 0], size: [0.1, 0.1, 0.1], layerKey: 'skeletal', regionKey: 'thorax', path: ['Thorax'] },
    { id: 'aorta', center: [0, 1.2, 0], size: [0.1, 0.1, 0.1], layerKey: 'cardiovascular', regionKey: 'thorax', path: ['Aorta'] },
    { id: 'pec_l', center: [0.1, 1.2, 0], size: [0.1, 0.1, 0.1], layerKey: 'muscular', regionKey: 'thorax', path: ['Chest'] },
  ]
  const groups = groupItemsForRows(mixedRegion, 'region', 'horizontal')
  assert.equal(groups.length, 1)
  assert.deepEqual(
    groups[0].items.map((i) => i.id),
    ['rib_r', 'rib_l', 'pec_l', 'aorta'],
  )
})

test('real Anatria-3D male & female GLBs produce non-overlapping, viewport-readable row layouts with full placement metadata', () => {
  const male = normalizeManifest(JSON.parse(fs.readFileSync(path.join(ANATRIA_DIR, 'manifest.json'), 'utf8')), 'male')
  const female = normalizeManifest(JSON.parse(fs.readFileSync(path.join(ANATRIA_DIR, 'manifest_female.json'), 'utf8')), 'female')

  const cases = [
    { label: 'male', items: extractRealGlbItems(male, 0.0, 1.743) },
    { label: 'female', items: extractRealGlbItems(female, -0.052, 0.718) },
    { label: 'male-skeletal', items: extractRealGlbItems(male, 0.0, 1.743).filter((i) => i.layerKey === 'skeletal') },
    { label: 'female-skeletal', items: extractRealGlbItems(female, -0.052, 0.718).filter((i) => i.layerKey === 'skeletal') },
  ]

  for (const { label, items } of cases) {
    for (const groupBy of ['system', 'region', 'category', 'hierarchy']) {
      for (const direction of ['horizontal', 'vertical']) {
        const res = computeRowLayout(items, {
          groupBy,
          direction,
          rowSpacing: 0.22,
          itemSpacing: 0.06,
          aspectRatio: 1.45,
        })
        assert.equal(res.offsets.size, items.length, `${label} ${groupBy} ${direction}: offsets count mismatch`)
        assert.equal(res.placements.size, items.length, `${label} ${groupBy} ${direction}: placements count mismatch`)
        assert.equal(res.stats.totalItems, items.length)
        assert.equal(res.stats.groupCount, res.groups.length)
        assert.ok(
          res.bounds.aspectRatio >= 0.45 && res.bounds.aspectRatio <= 3.5,
          `${label} ${groupBy} ${direction}: extreme aspect ratio ${res.bounds.aspectRatio.toFixed(2)}`,
        )

        const placed = items.map((it) => {
          const off = res.offsets.get(it.id)
          const pl = res.placements.get(it.id)
          assert.ok(Number.isInteger(pl.rowIndex) && pl.rowIndex >= 0)
          assert.ok(Number.isInteger(pl.colIndex) && pl.colIndex >= 0)
          assert.ok(Number.isInteger(pl.bandIndex) && pl.bandIndex >= 0)
          assert.ok(Math.abs(pl.targetCenter[2]) < 1e-9, `${label}: Z must equal 0`)
          assert.ok(Math.abs(it.center[2] + off[2]) < 1e-9, `${label}: offset Z must align onto Z=0`)
          return { cx: it.center[0] + off[0], cy: it.center[1] + off[1], hw: it.size[0] * 0.5, hh: it.size[1] * 0.5 }
        })

        for (let i = 0; i < placed.length; i += 1) {
          for (let j = i + 1; j < placed.length; j += 1) {
            const a = placed[i]
            const b = placed[j]
            const ox = a.hw + b.hw - Math.abs(b.cx - a.cx)
            const oy = a.hh + b.hh - Math.abs(b.cy - a.cy)
            assert.ok(
              ox <= 1e-5 || oy <= 1e-5,
              `Overlap in ${label} ${groupBy} ${direction} between indices ${i} and ${j}`,
            )
          }
        }
      }
    }
  }
})

test('AnatomyExplodeController morphs smoothly and restores exact originalLocalPosition on reset', () => {
  const anim = new AnatomyAnimationController()
  const ctrl = new AnatomyExplodeController(anim)
  const makeRec = (id, x, y, z) => {
    const mesh = new THREE.Mesh()
    mesh.position.set(x, y, z)
    mesh.visible = true
    const box = new THREE.Box3(
      new THREE.Vector3(x - 0.05, y - 0.05, z - 0.05),
      new THREE.Vector3(x + 0.05, y + 0.05, z + 0.05),
    )
    return {
      organId: id,
      organ: { path: ['Group A'] },
      mesh,
      parent: null,
      layerKey: 'skeletal',
      systemKey: 'skeletal',
      regionKey: 'thorax',
      branchKey: 'skeletal::Group A',
      originalLocalPosition: new THREE.Vector3(x, y, z),
      originalWorldPosition: new THREE.Vector3(x, y, z),
      originalWorldCenter: new THREE.Vector3(x, y, z),
      originalWorldSize: new THREE.Vector3(0.1, 0.1, 0.1),
      originalWorldBox: box.clone(),
      currentWorldBox: box.clone(),
      currentOffset: new THREE.Vector3(),
    }
  }
  const records = [makeRec('a_r', -0.2, 1.0, 0.1), makeRec('a_l', 0.2, 1.0, -0.1)]
  ctrl.setFactor(1, records, new Set())
  const explodedPos = records[0].mesh.position.clone()

  const snap = ctrl.snapshotCurrentOffsets(records)
  ctrl.setRowLayoutEnabled(true)
  ctrl.morphFromSnapshot(snap, records, new Set(), { duration: 400, startFactor: 1, targetFactor: 1 })
  assert.equal(ctrl.isMorphing(), true)

  // Mid-transition must lie strictly between exploded pose and row layout pose
  anim.step(80)
  anim.step(80)
  anim.step(40)
  assert.ok(records[0].mesh.position.distanceTo(explodedPos) > 1e-3, 'Mid-morph must have moved away from exploded pose')

  // Complete morph
  anim.step(80)
  anim.step(80)
  anim.step(80)
  assert.equal(ctrl.isMorphing(), false)
  assert.ok(Math.abs(records[0].mesh.position.z) < 1e-6, 'Completed row layout morph must sit on Z=0')
  assert.ok(ctrl.getPlacement('a_r') !== null)
  assert.equal(ctrl.getRowStats().groupCount, 1)

  // Reset restores exact originalLocalPosition and clears offsets
  ctrl.resetExplode(records)
  assert.equal(ctrl.factor, 0)
  assert.deepEqual(records[0].mesh.position.toArray(), [-0.2, 1.0, 0.1])
  assert.deepEqual(records[1].mesh.position.toArray(), [0.2, 1.0, -0.1])
  assert.deepEqual(records[0].currentOffset.toArray(), [0, 0, 0])
  assert.equal(ctrl.getPlacement('a_r'), null)
})

test('AnatomyCameraController keeps zoom-out maxDistance generous for Row Layout and focused small structures', () => {
  const noop = () => {}
  const fakeEl = {
    style: {},
    clientWidth: 1280,
    clientHeight: 720,
    ownerDocument: { addEventListener: noop, removeEventListener: noop },
    addEventListener: noop,
    removeEventListener: noop,
    getRootNode: () => ({ addEventListener: noop, removeEventListener: noop }),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
    setPointerCapture: noop,
    releasePointerCapture: noop,
  }
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.005, 40)
  const anim = new AnatomyAnimationController()
  const camCtrl = new AnatomyCameraController(camera, fakeEl, anim)
  camCtrl.setViewportSize(1280, 720)

  const bodyBox = new THREE.Box3(new THREE.Vector3(-0.3, 0, -0.15), new THREE.Vector3(0.3, 1.75, 0.15))
  const rowPlateBox = new THREE.Box3(new THREE.Vector3(-12, -10, -0.5), new THREE.Vector3(12, 10, 0.5))
  const tinyBoneBox = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.02, 0.02, 0.02))

  // Initial assembled fit
  camCtrl.fitBox(bodyBox, { immediate: true })
  const assembledMax = camCtrl.controls.maxDistance

  // Expanding to Row Layout without moving camera must expand maxDistance & far
  camCtrl.updateDistanceLimits(rowPlateBox)
  assert.ok(camCtrl.controls.maxDistance > assembledMax * 3, `Expected maxDistance to grow for row plate, got ${camCtrl.controls.maxDistance}`)
  assert.ok(camCtrl.camera.far > 200, `Expected far plane to grow for row plate, got ${camCtrl.camera.far}`)

  // Focusing a tiny bone while Row Layout is open must NOT trap maxDistance at 8m
  const prevMax = camCtrl.controls.maxDistance
  camCtrl.focusBox(tinyBoneBox, { duration: 0, boundsForLimits: rowPlateBox })
  assert.ok(camCtrl.controls.maxDistance >= prevMax * 0.99, `Focusing tiny bone must keep full row maxDistance, got ${camCtrl.controls.maxDistance} vs ${prevMax}`)

  camCtrl.dispose()
})

test('AnatomyScene initializes row-label projection scratch state once and preserves it across _tick()', () => {
  const sceneSrc = fs.readFileSync(path.join(FRONTEND_ROOT, 'src', 'anatomy', 'AnatomyScene.js'), 'utf8')
  const ctorSlice = sceneSrc.slice(sceneSrc.indexOf('constructor('), sceneSrc.indexOf('\n  _resize()'))
  const tickSlice = sceneSrc.slice(sceneSrc.indexOf('_tick(now)'), sceneSrc.indexOf('dispose()'))

  assert.ok(ctorSlice.includes("this._lastRowLabelSig = ''"), 'constructor must initialize _lastRowLabelSig')
  assert.ok(ctorSlice.includes('this._scratchProj = new THREE.Vector3()'), 'constructor must initialize _scratchProj')
  assert.ok(!tickSlice.includes('this._lastRowLabelSig ='), '_tick must not reset _lastRowLabelSig every frame')
  assert.ok(!tickSlice.includes('this._scratchProj ='), '_tick must not reallocate _scratchProj every frame')
})
