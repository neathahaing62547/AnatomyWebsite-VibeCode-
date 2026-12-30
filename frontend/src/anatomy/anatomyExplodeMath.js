/**
 * Pure mathematical exploded-view & deterministic row-layout engine
 * (zero DOM / Three.js dependency).
 *
 * Implements:
 * - Bounding-box center pivot `C` (avoids density skew toward skull/hands)
 * - Radial displacement:  V_i = normalize(P_i - C),  P_i' = P_i + V_i * D
 * - Hybrid anatomical ("layered") displacement using region axis biases,
 *   bilateral lateral push, superficial radial spread, axial spinal spread,
 *   and parent/path cluster cohesion
 * - Deterministic manual overrides for concentric/special structures
 * - Safe non-zero fallback when ||P_i - C|| < EPS (prevents NaN)
 * - Bounded AABB collision-avoidance push-out pass for manageable active sets
 * - Smooth cubic ease-in-out interpolation for time-based animation:
 *     P(t) = lerp(P_original, P_exploded, easeInOutCubic(t))
 * - Upgraded staged continuous transition for Row Layout mode (C1 easeInOutSine):
 *     0%        -> exact original assembled pose (P_orig)
 *     0%–70%    -> P_orig -> P_explode  (u = easeInOutSine(r / 0.70))
 *     70%–100%  -> P_explode -> P_row   (v = easeInOutSine((r - 0.70) / 0.30))
 * - Deterministic aspect-ratio-balanced non-overlapping Row Layout grouped by:
 *     system | region | category (path[0]) | hierarchy (full path[])
 * - Clearly distinguishes flat depth-1 collections from genuine nested hierarchy
 * - Exposes per-structure placement metadata (rowIndex, colIndex, bandIndex,
 *   targetCenter, dimensions), overall bounds, and flat/nested group stats
 * - Non-destructive: returns pure world-space offset vectors; t = 0 yields exact zero.
 */

import { ANATOMY_REGION_DEFS, REGION_META } from './anatomyRegions.js'

const EPS = 1e-5
export const COLLISION_PASS_MAX_ITEMS = 320
export const ROW_TRANSITION_SPLIT = 0.7
export const ROW_LABELS_MIN_FACTOR = 0.72
const MACRO_BAND_GROUP_THRESHOLD = 14

const SYSTEM_ORDER = Object.freeze([
  'skeletal',
  'articular',
  'muscular',
  'nervous',
  'cardiovascular',
  'respiratory',
  'digestive',
  'urinary',
  'reproductive',
  'endocrine',
  'lymphatic',
  'integumentary',
  'regional',
])

const SYSTEM_ORDER_INDEX = Object.freeze(
  Object.fromEntries(SYSTEM_ORDER.map((k, i) => [k, i])),
)

const SYSTEM_DISPLAY_LABELS = Object.freeze({
  skeletal: 'Skeletal',
  articular: 'Joints & Ligaments (Articular)',
  muscular: 'Muscular',
  nervous: 'Nervous',
  cardiovascular: 'Cardiovascular',
  respiratory: 'Respiratory',
  digestive: 'Digestive',
  urinary: 'Urinary',
  reproductive: 'Reproductive',
  endocrine: 'Endocrine',
  lymphatic: 'Lymphatic',
  integumentary: 'Integumentary',
  regional: 'Regional Territories (Not Skin)',
})

const REGION_DISPLAY_ORDER = Object.freeze([
  'head-neck',
  'thorax',
  'spine-back',
  'upper-limb',
  'abdomen',
  'pelvis',
  'lower-limb',
])

const REGION_ORDER_INDEX = Object.freeze(
  Object.fromEntries(REGION_DISPLAY_ORDER.map((k, i) => [k, i])),
)

export function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, Number(t) || 0))
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

export function easeInOutSine(t) {
  const x = Math.max(0, Math.min(1, Number(t) || 0))
  return (1 - Math.cos(Math.PI * x)) * 0.5
}

export function vecLength(v) {
  return Math.hypot(v[0], v[1], v[2])
}

export function vecNormalize(v, fallback = [0, 1, 0]) {
  const len = vecLength(v)
  if (!Number.isFinite(len) || len < EPS) return [...fallback]
  return [v[0] / len, v[1] / len, v[2] / len]
}

export function vecSub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

export function vecAdd(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

export function vecScale(v, s) {
  return [v[0] * s, v[1] * s, v[2] * s]
}

/**
 * Reports the human-readable stage along the continuous 0%–100% Explode Range.
 */
export function getExplodeStage(factor, rowLayoutEnabled = false) {
  const pct = Math.round(Math.max(0, Math.min(1, Number(factor) || 0)) * 100)
  if (pct === 0) return { id: 'assembled', label: 'Assembled', range: '0%' }
  if (pct < 10) return { id: 'small', label: 'Minimal', range: '1–9%' }
  if (pct <= 35) return { id: 'small', label: 'Small', range: '10–30%' }
  if (pct <= 65) return { id: 'medium', label: 'Medium', range: '40–60%' }
  if (rowLayoutEnabled) {
    if (pct < 100) return { id: 'forming-rows', label: 'To Rows', range: '70–99%' }
    return { id: 'rows', label: 'Rows', range: '100%' }
  }
  if (pct < 100) return { id: 'large', label: 'Large', range: '70–90%' }
  return { id: 'max', label: 'Max', range: '100%' }
}

/**
 * Manual directional overrides for concentric or special anatomical structures
 * whose natural bounding-box centers sit close together.
 */
const MANUAL_OVERRIDES = Object.freeze({
  adenohypophysis: [0, -0.3, 1],
  neurohypophysis: [0, -0.3, -1],
  pineal_gland: [0, 0.7, -0.7],
  left_ventricle: [0.65, -0.35, 0.65],
  right_ventricle: [-0.65, -0.35, 0.65],
  left_atrium: [0.65, 0.5, -0.55],
  right_atrium: [-0.65, 0.5, 0.55],
  cornea_l: [0.25, 0, 1],
  cornea_r: [-0.25, 0, 1],
  lens_l: [0.15, 0, 0.75],
  lens_r: [-0.15, 0, 0.75],
  sclera_l: [0.6, 0, -0.3],
  sclera_r: [-0.6, 0, -0.3],
  thyroid_gland: [0, 0, 1],
})

const SYSTEM_SPREAD_WEIGHT = Object.freeze({
  regional: 1.55,
  integumentary: 1.45,
  muscular: 1.25,
  cardiovascular: 1.0,
  nervous: 1.05,
  lymphatic: 1.15,
  skeletal: 0.9,
  articular: 1.05,
  respiratory: 1.0,
  digestive: 0.95,
  urinary: 0.95,
  reproductive: 0.95,
  endocrine: 0.85,
})

/**
 * Computes the bounding-box center across member centers (ignores subdivision skew).
 */
export function computeBoundingBoxPivot(items) {
  if (!items || items.length === 0) return null
  let minX = Infinity, minY = Infinity, minZ = Infinity
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
  let count = 0

  for (const item of items) {
    const c = item.center
    if (!c) continue
    if (c[0] < minX) minX = c[0]
    if (c[1] < minY) minY = c[1]
    if (c[2] < minZ) minZ = c[2]
    if (c[0] > maxX) maxX = c[0]
    if (c[1] > maxY) maxY = c[1]
    if (c[2] > maxZ) maxZ = c[2]
    count += 1
  }

  if (count === 0) return null
  return {
    center: [(minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5],
    size: [maxX - minX, maxY - minY, maxZ - minZ],
    radius: Math.max(vecLength([maxX - minX, maxY - minY, maxZ - minZ]) * 0.5, 0.05),
  }
}

function deterministicFallbackDirection(item) {
  const ov = MANUAL_OVERRIDES[item.id]
  if (ov) return vecNormalize(ov)
  if (item.id.endsWith('_l')) return [1, 0.15, 0.2]
  if (item.id.endsWith('_r')) return [-1, 0.15, 0.2]
  const bias = REGION_META[item.regionKey]?.explodeAxisBias
  if (bias) return vecNormalize(bias)
  return [0, 1, 0]
}

/**
 * Iterative minimum-penetration AABB push-out pass so nearby exploded parts
 * separate cleanly without passing through one another (bounded for FPS).
 */
function resolveBoxCollisions(items, offsets, iterations = 3, gap = 0.008) {
  const count = items.length
  if (count < 2 || count > COLLISION_PASS_MAX_ITEMS) return

  const centers = items.map((item) => vecAdd(item.center, offsets.get(item.id) || [0, 0, 0]))
  const half = items.map((item) => [
    Math.max((item.size?.[0] || 0.01) * 0.5, 0.004),
    Math.max((item.size?.[1] || 0.01) * 0.5, 0.004),
    Math.max((item.size?.[2] || 0.01) * 0.5, 0.004),
  ])

  for (let iter = 0; iter < iterations; iter += 1) {
    let moved = false
    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        const dx = centers[j][0] - centers[i][0]
        const dy = centers[j][1] - centers[i][1]
        const dz = centers[j][2] - centers[i][2]

        const ox = half[i][0] + half[j][0] + gap - Math.abs(dx)
        if (ox <= 0) continue
        const oy = half[i][1] + half[j][1] + gap - Math.abs(dy)
        if (oy <= 0) continue
        const oz = half[i][2] + half[j][2] + gap - Math.abs(dz)
        if (oz <= 0) continue

        let axis = 0
        let pen = ox
        let delta = dx
        if (oy < pen) { axis = 1; pen = oy; delta = dy }
        if (oz < pen) { axis = 2; pen = oz; delta = dz }

        const sign = delta === 0 ? ((i + j) % 2 === 0 ? 1 : -1) : Math.sign(delta)
        const push = Math.min(pen * 0.45, 0.06) * sign
        centers[i][axis] -= push
        centers[j][axis] += push
        moved = true
      }
    }
    if (!moved) break
  }

  for (let i = 0; i < count; i += 1) {
    const id = items[i].id
    offsets.set(id, vecSub(centers[i], items[i].center))
  }
}

/**
 * Computes full-amplitude (t = 1) anatomical displacement vectors for every member.
 */
export function computeExplodeOffsets(items, options = {}) {
  const {
    mode = 'layered',
    maxScale = 1.0,
    pivotOverride = null,
    avoidCollisions = true,
  } = options

  const offsets = new Map()
  if (!items || items.length === 0 || !Number.isFinite(maxScale) || maxScale <= 0) {
    return offsets
  }

  const pivotInfo = computeBoundingBoxPivot(items)
  if (!pivotInfo) return offsets
  const pivot = pivotOverride || pivotInfo.center

  const branchCenters = new Map()
  if (mode === 'layered') {
    const accum = new Map()
    for (const item of items) {
      if (!item.branchKey) continue
      let entry = accum.get(item.branchKey)
      if (!entry) {
        entry = { sum: [0, 0, 0], count: 0 }
        accum.set(item.branchKey, entry)
      }
      entry.sum[0] += item.center[0]
      entry.sum[1] += item.center[1]
      entry.sum[2] += item.center[2]
      entry.count += 1
    }
    for (const [key, entry] of accum.entries()) {
      branchCenters.set(key, [
        entry.sum[0] / entry.count,
        entry.sum[1] / entry.count,
        entry.sum[2] / entry.count,
      ])
    }
  }

  const baseDistance = Math.max(pivotInfo.radius * 0.95, 0.16)

  for (const item of items) {
    const rawDiff = vecSub(item.center, pivot)
    const dist = vecLength(rawDiff)
    const fallback = deterministicFallbackDirection(item)
    const override = MANUAL_OVERRIDES[item.id]

    if (mode === 'radial') {
      const dir = override ? vecNormalize(override) : vecNormalize(rawDiff, fallback)
      const radialMag = (dist < EPS ? baseDistance * 0.35 : Math.max(dist * 1.15, baseDistance * 0.28)) * maxScale
      offsets.set(item.id, vecScale(dir, radialMag))
      continue
    }

    const regionBias = REGION_META[item.regionKey]?.explodeAxisBias || [1, 1, 1]
    const systemWeight = SYSTEM_SPREAD_WEIGHT[item.layerKey] ?? 1.0

    const branchCenter = branchCenters.get(item.branchKey)
    const localDiff = branchCenter ? vecSub(item.center, branchCenter) : [0, 0, 0]
    const combinedRaw = override
      ? vecNormalize(override)
      : [
          rawDiff[0] * 0.72 + localDiff[0] * 0.28,
          rawDiff[1] * 0.72 + localDiff[1] * 0.28,
          rawDiff[2] * 0.72 + localDiff[2] * 0.28,
        ]

    const dir = vecNormalize(combinedRaw, fallback)

    let wx = regionBias[0]
    let wy = regionBias[1]
    let wz = regionBias[2]

    if (item.layerKey === 'regional' || item.layerKey === 'integumentary') {
      wx = Math.max(wx, 1.35)
      wy *= 0.45
      wz = Math.max(wz, 1.35)
    } else if (item.regionKey === 'spine-back' && item.layerKey === 'skeletal') {
      wx *= 0.55
      wy = Math.max(wy, 1.3)
    }

    if (item.id.endsWith('_l') && dir[0] < 0) dir[0] = Math.abs(dir[0]) * 0.5
    if (item.id.endsWith('_r') && dir[0] > 0) dir[0] = -Math.abs(dir[0]) * 0.5

    const weighted = [dir[0] * wx, dir[1] * wy, dir[2] * wz]
    const finalDir = vecNormalize(weighted, fallback)

    const mag = (dist < EPS
      ? baseDistance * 0.35
      : (dist * 0.92 + baseDistance * 0.26) * systemWeight) * maxScale

    offsets.set(item.id, vecScale(finalDir, mag))
  }

  if (avoidCollisions && items.length <= COLLISION_PASS_MAX_ITEMS) {
    resolveBoxCollisions(items, offsets)
  }

  return offsets
}

// =========================================================================
// Deterministic Organized Row Layout
// =========================================================================

function pairedBaseKey(id) {
  return String(id || '').replace(/_(l|r)$/, '')
}

function itemPath(item) {
  return Array.isArray(item.path) ? item.path.filter(Boolean) : []
}

function resolveGroupMeta(item, groupBy) {
  const pathArr = itemPath(item)
  if (groupBy === 'region') {
    const key = item.regionKey || 'thorax'
    const label = REGION_META[key]?.label || key
    return {
      key,
      label,
      systemOrder: REGION_ORDER_INDEX[key] ?? 99,
      isFlatCollection: false,
      depth: pathArr.length,
    }
  }

  if (groupBy === 'category') {
    const cat = pathArr[0] || SYSTEM_DISPLAY_LABELS[item.layerKey] || item.layerKey || 'Uncategorized'
    return {
      key: `${item.layerKey || 'misc'}::${cat}`,
      label: cat,
      systemOrder: SYSTEM_ORDER_INDEX[item.layerKey] ?? 99,
      isFlatCollection: pathArr.length <= 1,
      depth: pathArr.length,
    }
  }

  if (groupBy === 'hierarchy') {
    const full = pathArr.length > 0 ? pathArr.join(' › ') : (SYSTEM_DISPLAY_LABELS[item.layerKey] || item.layerKey || 'Root')
    return {
      key: `${item.layerKey || 'misc'}::${full}`,
      label: full,
      systemOrder: SYSTEM_ORDER_INDEX[item.layerKey] ?? 99,
      // Explicitly flag depth-1 collections (no nested parent inside manifest path[])
      isFlatCollection: pathArr.length <= 1,
      depth: pathArr.length,
    }
  }

  // Default: canonical anatomical system
  const sysKey = item.layerKey || 'skeletal'
  return {
    key: sysKey,
    label: SYSTEM_DISPLAY_LABELS[sysKey] || sysKey,
    systemOrder: SYSTEM_ORDER_INDEX[sysKey] ?? 99,
    isFlatCollection: false,
    depth: pathArr.length,
  }
}

/**
 * Deterministically groups items by real manifest metadata (`system`, `region`,
 * `category` = path[0], or `hierarchy` = full path[]). Preserves every member
 * without dropping or inventing parent-child relationships.
 */
export function groupItemsForRows(items, groupBy = 'system', direction = 'horizontal') {
  const buckets = new Map()

  for (const item of items || []) {
    const meta = resolveGroupMeta(item, groupBy)
    let bucket = buckets.get(meta.key)
    if (!bucket) {
      bucket = {
        key: meta.key,
        label: meta.label,
        systemOrder: meta.systemOrder,
        isFlatCollection: meta.isFlatCollection,
        maxPathDepth: meta.depth,
        sumY: 0,
        items: [],
      }
      buckets.set(meta.key, bucket)
    }
    bucket.items.push(item)
    bucket.sumY += Number(item.center?.[1] || 0)
    if (meta.depth > bucket.maxPathDepth) bucket.maxPathDepth = meta.depth
    if (meta.depth > 1) bucket.isFlatCollection = false
  }

  const groups = [...buckets.values()].map((bucket) => {
    bucket.meanY = bucket.items.length > 0 ? bucket.sumY / bucket.items.length : 0
    // Keep anatomical systems grouped in region mode, related path branches adjacent,
    // paired contralateral L/R together (anatomical right/_r first on viewer's left),
    // and preserve original anatomical X/Y ordering.
    bucket.items.sort((a, b) => {
      if (groupBy === 'region') {
        const sa = SYSTEM_ORDER_INDEX[a.layerKey] ?? 99
        const sb = SYSTEM_ORDER_INDEX[b.layerKey] ?? 99
        if (sa !== sb) return sa - sb
      }
      const pa = itemPath(a).join(' > ')
      const pb = itemPath(b).join(' > ')
      if (pa !== pb) return pa.localeCompare(pb)
      const ba = pairedBaseKey(a.id)
      const bb = pairedBaseKey(b.id)
      if (ba !== bb) {
        if (direction === 'horizontal') {
          const dx = (a.center?.[0] || 0) - (b.center?.[0] || 0)
          if (Math.abs(dx) > 0.015) return dx
        } else {
          const dy = (b.center?.[1] || 0) - (a.center?.[1] || 0)
          if (Math.abs(dy) > 0.015) return dy
        }
        return ba.localeCompare(bb)
      }
      // Match anterior frontal orientation: -X (right, _r) on viewer's left before +X (left, _l)
      const aId = String(a.id)
      const bId = String(b.id)
      if (aId.endsWith('_r') && bId.endsWith('_l')) return -1
      if (aId.endsWith('_l') && bId.endsWith('_r')) return 1
      return aId.localeCompare(bId)
    })
    return bucket
  })

  groups.sort((a, b) => {
    if (a.systemOrder !== b.systemOrder) return a.systemOrder - b.systemOrder
    if (groupBy === 'category' || groupBy === 'hierarchy') {
      const dy = b.meanY - a.meanY
      if (Math.abs(dy) > 0.08) return dy
    }
    return a.label.localeCompare(b.label)
  })

  return groups
}

function clampNum(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

function packGroupShelves(group, budgetW, gItem, shelfGap, safeSize) {
  const shelves = []
  let current = []
  let curW = 0
  for (const item of group.items) {
    const w = safeSize(item, 0)
    const h = safeSize(item, 1)
    const d = safeSize(item, 2)
    const nextW = current.length === 0 ? w : curW + gItem + w
    if (current.length > 0 && nextW > budgetW) {
      shelves.push({
        items: current,
        width: curW,
        height: Math.max(...current.map((e) => e.h)),
      })
      current = [{ item, w, h, d }]
      curW = w
    } else {
      current.push({ item, w, h, d })
      curW = nextW
    }
  }
  if (current.length > 0) {
    shelves.push({
      items: current,
      width: curW,
      height: Math.max(...current.map((e) => e.h)),
    })
  }
  const groupHeight = shelves.reduce((sum, s) => sum + s.height, 0) + shelfGap * Math.max(shelves.length - 1, 0)
  const groupWidth = Math.max(...shelves.map((s) => s.width))
  return { group, shelves, groupWidth, groupHeight }
}

function packGroupColumns(group, budgetH, gItem, shelfGap, safeSize) {
  const columns = []
  let current = []
  let curH = 0
  for (const item of group.items) {
    const w = safeSize(item, 0)
    const h = safeSize(item, 1)
    const d = safeSize(item, 2)
    const nextH = current.length === 0 ? h : curH + gItem + h
    if (current.length > 0 && nextH > budgetH) {
      columns.push({
        items: current,
        height: curH,
        width: Math.max(...current.map((e) => e.w)),
      })
      current = [{ item, w, h, d }]
      curH = h
    } else {
      current.push({ item, w, h, d })
      curH = nextH
    }
  }
  if (current.length > 0) {
    columns.push({
      items: current,
      height: curH,
      width: Math.max(...current.map((e) => e.w)),
    })
  }
  const groupWidth = columns.reduce((sum, c) => sum + c.width, 0) + shelfGap * Math.max(columns.length - 1, 0)
  const groupHeight = Math.max(...columns.map((c) => c.height))
  return { group, columns, groupWidth, groupHeight }
}

function computeLayoutStats(items, groups, bandCount) {
  let flatGroupCount = 0
  let nestedGroupCount = 0
  let flatItemCount = 0
  let nestedItemCount = 0
  for (const g of groups) {
    if (g.isFlatCollection) {
      flatGroupCount += 1
      flatItemCount += g.count
    } else {
      nestedGroupCount += 1
      nestedItemCount += g.count
    }
  }
  return {
    totalItems: items.length,
    groupCount: groups.length,
    flatGroupCount,
    nestedGroupCount,
    flatItemCount,
    nestedItemCount,
    bandCount,
  }
}

/**
 * Deterministic aspect-ratio-balanced non-overlapping Row Layout packing.
 *
 * - Small/medium group counts (<= 14, e.g. system & region) keep every group as
 *   its own full horizontal row (or vertical column), scaling the row/column length
 *   to total bounding-box area & viewport aspectRatio so the whole plate stays readable.
 * - Large group counts (> 14, e.g. category & hierarchy) arrange compact self-contained
 *   group cards into balanced horizontal macro-rows (or vertical macro-columns) so
 *   all 50–230+ groups stay legible inside a single landscape viewport instead of
 *   forming an unreadable 120m strip.
 * - Aligns every structure center onto `Z = 0` for occlusion-free frontal inspection.
 *
 * Returns `{ offsets, groups, placements, bounds, stats }`
 */
export function computeRowLayout(items, options = {}) {
  if (options.responsive) return computeResponsiveRowLayout(items, options)
  const {
    groupBy = 'system',
    direction = 'horizontal',
    rowSpacing = 0.22,
    itemSpacing = 0.06,
    aspectRatio = 1.45,
    centerYOverride = null,
  } = options

  const offsets = new Map()
  const placements = new Map()
  const groupLayouts = []
  const emptyBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0, aspectRatio: 1 }

  if (!items || items.length === 0) {
    return {
      offsets,
      groups: groupLayouts,
      placements,
      bounds: emptyBounds,
      stats: computeLayoutStats([], [], 0),
    }
  }

  const gItem = Math.max(0.01, Number(itemSpacing) || 0.06)
  const gRow = Math.max(0.04, Number(rowSpacing) || 0.22)
  const shelfGap = Math.max(gItem * 1.15, gRow * 0.5)
  const groupSideGap = Math.max(gRow * 0.9, gItem * 2.5)
  const safeAspect = clampNum(Number(aspectRatio) || 1.45, 0.65, 2.8)
  const labelLift = Math.max(gRow * 0.26, 0.05)
  const labelHeadroom = Math.max(gRow * 0.42, 0.085)

  const pivotInfo = computeBoundingBoxPivot(items)
  const targetCenterY = Number.isFinite(centerYOverride) ? centerYOverride : (pivotInfo?.center?.[1] ?? 0.85)

  const groups = groupItemsForRows(items, groupBy, direction)
  const safeSize = (item, idx) => Math.max(Number(item.size?.[idx] || 0.02), 0.018)
  const useMacroBands = groups.length > MACRO_BAND_GROUP_THRESHOLD

  const totalArea = items.reduce(
    (sum, it) => sum + (safeSize(it, 0) + gItem) * (safeSize(it, 1) + shelfGap),
    0,
  )
  const overallMaxW = Math.max(...items.map((it) => safeSize(it, 0)))
  const overallMaxH = Math.max(...items.map((it) => safeSize(it, 1)))

  let overallMinX = Infinity, overallMaxX = -Infinity
  let overallMinY = Infinity, overallMaxY = -Infinity

  if (direction === 'horizontal') {
    const packedGroups = groups.map((group) => {
      const groupArea = group.items.reduce(
        (sum, it) => sum + (safeSize(it, 0) + gItem) * (safeSize(it, 1) + shelfGap),
        0,
      )
      const maxItemW = Math.max(...group.items.map((it) => safeSize(it, 0)))
      let budgetW
      if (useMacroBands) {
        // Keep each category/hierarchy card compact so sibling groups sit neatly side-by-side
        budgetW = Math.max(
          maxItemW + gItem,
          Math.sqrt(groupArea * clampNum(safeAspect * 1.35, 1.4, 2.8)),
        )
      } else if (groups.length === 1) {
        budgetW = Math.max(
          maxItemW + gItem,
          Math.sqrt(groupArea * safeAspect),
        )
      } else {
        // Keep every system/region as its own full horizontal row scaled to the whole atlas
        const avgRowSpan = Math.sqrt(totalArea / groups.length) * 1.4
        const rowOverhead = Math.max(groups.length - 1, 0) * gRow * avgRowSpan
        const globalTargetW = Math.sqrt((totalArea + rowOverhead) * safeAspect * 1.35)
        const groupTargetW = Math.max(
          globalTargetW,
          Math.sqrt(groupArea * clampNum(safeAspect * 1.5, 1.5, 3.2)),
        )
        budgetW = Math.max(maxItemW + gItem, groupTargetW, 1.05)
      }
      return packGroupShelves(group, budgetW, gItem, shelfGap, safeSize)
    })

    // Partition packed groups into horizontal macro-rows (1 group per row when !useMacroBands)
    const bands = []
    if (!useMacroBands) {
      for (const pg of packedGroups) {
        bands.push({ groups: [pg], width: pg.groupWidth, height: pg.groupHeight })
      }
    } else {
      const estBandArea = packedGroups.reduce(
        (sum, pg) => sum + (pg.groupWidth + groupSideGap) * (pg.groupHeight + gRow + labelHeadroom),
        0,
      )
      const maxGroupW = Math.max(...packedGroups.map((pg) => pg.groupWidth))
      const bandBudgetW = Math.max(
        maxGroupW,
        overallMaxW + gItem,
        Math.sqrt(estBandArea * safeAspect * 1.5),
      )

      let curBand = []
      let curW = 0
      for (const pg of packedGroups) {
        const nextW = curBand.length === 0 ? pg.groupWidth : curW + groupSideGap + pg.groupWidth
        if (curBand.length > 0 && nextW > bandBudgetW) {
          bands.push({
            groups: curBand,
            width: curW,
            height: Math.max(...curBand.map((g) => g.groupHeight)),
          })
          curBand = [pg]
          curW = pg.groupWidth
        } else {
          curBand.push(pg)
          curW = nextW
        }
      }
      if (curBand.length > 0) {
        bands.push({
          groups: curBand,
          width: curW,
          height: Math.max(...curBand.map((g) => g.groupHeight)),
        })
      }
    }

    const interBandGap = gRow + (useMacroBands ? labelHeadroom : 0)
    const totalHeight =
      bands.reduce((sum, b) => sum + b.height, 0) +
      interBandGap * Math.max(bands.length - 1, 0)

    let cursorY = targetCenterY + totalHeight * 0.5
    let globalRowIndex = 0

    for (let bIdx = 0; bIdx < bands.length; bIdx += 1) {
      const band = bands[bIdx]
      const maxShelvesInBand = Math.max(...band.groups.map((pg) => pg.shelves.length))
      let cursorGroupX = -band.width * 0.5

      for (const pg of band.groups) {
        const groupCenterX = cursorGroupX + pg.groupWidth * 0.5
        let groupCursorY = cursorY
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity

        for (let sIdx = 0; sIdx < pg.shelves.length; sIdx += 1) {
          const shelf = pg.shelves[sIdx]
          const shelfCenterY = groupCursorY - shelf.height * 0.5
          let cursorX = groupCenterX - shelf.width * 0.5

          for (let cIdx = 0; cIdx < shelf.items.length; cIdx += 1) {
            const entry = shelf.items[cIdx]
            const tx = cursorX + entry.w * 0.5
            const ty = shelfCenterY
            const tz = 0

            offsets.set(entry.item.id, [
              tx - entry.item.center[0],
              ty - entry.item.center[1],
              tz - entry.item.center[2],
            ])
            placements.set(entry.item.id, {
              groupKey: pg.group.key,
              groupLabel: pg.group.label,
              rowIndex: globalRowIndex + sIdx,
              colIndex: cIdx,
              bandIndex: bIdx,
              targetCenter: [tx, ty, tz],
              dimensions: [entry.w, entry.h, entry.d],
            })

            minX = Math.min(minX, tx - entry.w * 0.5)
            maxX = Math.max(maxX, tx + entry.w * 0.5)
            minY = Math.min(minY, ty - entry.h * 0.5)
            maxY = Math.max(maxY, ty + entry.h * 0.5)
            cursorX += entry.w + gItem
          }

          groupCursorY -= shelf.height + (sIdx < pg.shelves.length - 1 ? shelfGap : 0)
        }

        overallMinX = Math.min(overallMinX, minX)
        overallMaxX = Math.max(overallMaxX, maxX)
        overallMinY = Math.min(overallMinY, minY)
        overallMaxY = Math.max(overallMaxY, maxY)

        groupLayouts.push({
          key: pg.group.key,
          label: pg.group.label,
          count: pg.group.items.length,
          systemOrder: pg.group.systemOrder,
          isFlatCollection: pg.group.isFlatCollection,
          maxPathDepth: pg.group.maxPathDepth,
          bandIndex: bIdx,
          bounds: { minX, maxX, minY, maxY },
          labelAnchor: [minX, maxY + labelLift, 0],
        })

        cursorGroupX += pg.groupWidth + groupSideGap
      }

      globalRowIndex += maxShelvesInBand
      cursorY -= band.height + interBandGap
    }

    const bounds = {
      minX: overallMinX,
      maxX: overallMaxX,
      minY: overallMinY,
      maxY: overallMaxY,
      width: overallMaxX - overallMinX,
      height: overallMaxY - overallMinY,
      aspectRatio: (overallMaxX - overallMinX) / Math.max(overallMaxY - overallMinY, 1e-4),
    }
    return {
      offsets,
      groups: groupLayouts,
      placements,
      bounds,
      stats: computeLayoutStats(items, groupLayouts, bands.length),
    }
  }

  // Vertical direction: symmetric transpose (each group is a vertical column,
  // with balanced macro-columns for > 14 groups so the plate fits comfortably)
  const packedGroups = groups.map((group) => {
    const groupArea = group.items.reduce(
      (sum, it) => sum + (safeSize(it, 0) + shelfGap) * (safeSize(it, 1) + gItem),
      0,
    )
    const maxItemH = Math.max(...group.items.map((it) => safeSize(it, 1)))
    let budgetH
    if (useMacroBands) {
      budgetH = Math.max(
        maxItemH + gItem,
        Math.sqrt(groupArea * clampNum(1.45 / safeAspect, 0.75, 2.2)),
      )
    } else if (groups.length === 1) {
      budgetH = Math.max(
        maxItemH + gItem,
        Math.sqrt(groupArea / safeAspect),
      )
    } else {
      const avgColSpan = Math.sqrt(totalArea / groups.length) * 1.4
      const colOverhead = Math.max(groups.length - 1, 0) * gRow * avgColSpan
      const globalTargetH = Math.sqrt((totalArea + colOverhead) / safeAspect * 1.35)
      const groupTargetH = Math.max(
        globalTargetH,
        Math.sqrt(groupArea * clampNum(1.5 / safeAspect, 0.8, 2.5)),
      )
      budgetH = Math.max(maxItemH + gItem, groupTargetH, 1.05)
    }
    return packGroupColumns(group, budgetH, gItem, shelfGap, safeSize)
  })

  const bands = []
  if (!useMacroBands) {
    for (const pg of packedGroups) {
      bands.push({ groups: [pg], width: pg.groupWidth, height: pg.groupHeight })
    }
  } else {
    const estBandArea = packedGroups.reduce(
      (sum, pg) => sum + (pg.groupWidth + gRow) * (pg.groupHeight + groupSideGap + labelHeadroom),
      0,
    )
    const maxGroupH = Math.max(...packedGroups.map((pg) => pg.groupHeight))
    const bandBudgetH = Math.max(
      maxGroupH,
      overallMaxH + gItem,
      Math.sqrt(estBandArea / safeAspect * 1.5),
    )

    let curBand = []
    let curH = 0
    for (const pg of packedGroups) {
      const vSlot = pg.groupHeight + labelHeadroom
      const nextH = curBand.length === 0 ? pg.groupHeight : curH + groupSideGap + vSlot
      if (curBand.length > 0 && nextH > bandBudgetH) {
        bands.push({
          groups: curBand,
          width: Math.max(...curBand.map((g) => g.groupWidth)),
          height: curH,
        })
        curBand = [pg]
        curH = pg.groupHeight
      } else {
        curBand.push(pg)
        curH = nextH
      }
    }
    if (curBand.length > 0) {
      bands.push({
        groups: curBand,
        width: Math.max(...curBand.map((g) => g.groupWidth)),
        height: curH,
      })
    }
  }

  const totalWidth =
    bands.reduce((sum, b) => sum + b.width, 0) +
    gRow * Math.max(bands.length - 1, 0)

  let cursorX = -totalWidth * 0.5
  let globalColIndex = 0
  const interGroupVerticalGap = groupSideGap + labelHeadroom

  for (let bIdx = 0; bIdx < bands.length; bIdx += 1) {
    const band = bands[bIdx]
    const maxColsInBand = Math.max(...band.groups.map((pg) => pg.columns.length))
    let cursorGroupY = targetCenterY + band.height * 0.5

    for (const pg of band.groups) {
      let groupCursorX = cursorX + (band.width - pg.groupWidth) * 0.5
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity

      for (let cIdx = 0; cIdx < pg.columns.length; cIdx += 1) {
        const col = pg.columns[cIdx]
        const colCenterX = groupCursorX + col.width * 0.5
        let cursorY = cursorGroupY

        for (let rIdx = 0; rIdx < col.items.length; rIdx += 1) {
          const entry = col.items[rIdx]
          const tx = colCenterX
          const ty = cursorY - entry.h * 0.5
          const tz = 0

          offsets.set(entry.item.id, [
            tx - entry.item.center[0],
            ty - entry.item.center[1],
            tz - entry.item.center[2],
          ])
          placements.set(entry.item.id, {
            groupKey: pg.group.key,
            groupLabel: pg.group.label,
            rowIndex: rIdx,
            colIndex: globalColIndex + cIdx,
            bandIndex: bIdx,
            targetCenter: [tx, ty, tz],
            dimensions: [entry.w, entry.h, entry.d],
          })

          minX = Math.min(minX, tx - entry.w * 0.5)
          maxX = Math.max(maxX, tx + entry.w * 0.5)
          minY = Math.min(minY, ty - entry.h * 0.5)
          maxY = Math.max(maxY, ty + entry.h * 0.5)
          cursorY -= entry.h + gItem
        }

        groupCursorX += col.width + (cIdx < pg.columns.length - 1 ? shelfGap : 0)
      }

      overallMinX = Math.min(overallMinX, minX)
      overallMaxX = Math.max(overallMaxX, maxX)
      overallMinY = Math.min(overallMinY, minY)
      overallMaxY = Math.max(overallMaxY, maxY)

      groupLayouts.push({
        key: pg.group.key,
        label: pg.group.label,
        count: pg.group.items.length,
        systemOrder: pg.group.systemOrder,
        isFlatCollection: pg.group.isFlatCollection,
        maxPathDepth: pg.group.maxPathDepth,
        bandIndex: bIdx,
        bounds: { minX, maxX, minY, maxY },
        labelAnchor: [minX, maxY + labelLift, 0],
      })

      cursorGroupY -= pg.groupHeight + interGroupVerticalGap
    }

    globalColIndex += maxColsInBand
    cursorX += band.width + gRow
  }

  const bounds = {
    minX: overallMinX,
    maxX: overallMaxX,
    minY: overallMinY,
    maxY: overallMaxY,
    width: overallMaxX - overallMinX,
    height: overallMaxY - overallMinY,
    aspectRatio: (overallMaxX - overallMinX) / Math.max(overallMaxY - overallMinY, 1e-4),
  }
  return {
    offsets,
    groups: groupLayouts,
    placements,
    bounds,
    stats: computeLayoutStats(items, groupLayouts, bands.length),
  }
}

/* ============================================================================
 * Responsive Cell-Normalized Row Layout (Rows 100% v2)
 *
 * - Every structure is scaled to fit a normalized visual cell so tiny vessels,
 *   nerves and bone fragments stay large & recognizable instead of microscopic.
 * - Each group (system / region / category / hierarchy) becomes a wrapped
 *   column grid whose column count adapts to the viewport tier:
 *     desktop (>= 1280px) -> 10 cols x 3 rows per page
 *     tablet  (>= 768px)  -> 6 cols x 3 rows per page
 *     mobile  (< 768px)   -> 4 cols x 2 rows per page
 * - Huge systems are paged so objects never shrink to fit the screen.
 * - Returns the per-structure row scale map + page metadata.
 * ========================================================================== */

export const ROW_TIERS = Object.freeze({
  desktop: Object.freeze({ id: 'desktop', columns: 10, rowsPerPage: 3, cellTarget: 0.3, gapScale: 1.15 }),
  tablet: Object.freeze({ id: 'tablet', columns: 6, rowsPerPage: 3, cellTarget: 0.28, gapScale: 1.0 }),
  mobile: Object.freeze({ id: 'mobile', columns: 4, rowsPerPage: 2, cellTarget: 0.26, gapScale: 0.9 }),
})

export function getRowTier(viewportWidth) {
  const w = Number(viewportWidth)
  if (!Number.isFinite(w) || w <= 0) return ROW_TIERS.desktop
  if (w >= 1280) return ROW_TIERS.desktop
  if (w >= 768) return ROW_TIERS.tablet
  return ROW_TIERS.mobile
}

/** Eased 0..1 blend used to apply Row-mode scale changes between 70% and 100%. */
export function rowBlendFactor(factor) {
  const r = Math.max(0, Math.min(1, Number(factor) || 0))
  if (r <= ROW_TRANSITION_SPLIT) return 0
  return easeInOutSine((r - ROW_TRANSITION_SPLIT) / (1 - ROW_TRANSITION_SPLIT))
}

/** Uniform scale that brings a structure's largest dimension up to `cellTarget`. */
export function computeRowNormalizeScale(size, cellTarget = 0.3, maxScale = 16, minScale = 0.35) {
  const sx = Math.max(Number(size?.[0]) || 0, 0)
  const sy = Math.max(Number(size?.[1]) || 0, 0)
  const sz = Math.max(Number(size?.[2]) || 0, 0)
  const maxDim = Math.max(sx, sy, sz, 1e-4)
  const target = Number(cellTarget) > 0 ? Number(cellTarget) : 0.3
  return Math.max(minScale, Math.min(maxScale, target / maxDim))
}

export function computeResponsiveRowLayout(items, options = {}) {
  const {
    groupBy = 'system',
    direction = 'horizontal',
    rowSpacing = 0.22,
    itemSpacing = 0.06,
    viewportWidth = 1280,
    cellTarget = 0,
    pages = null,
    paged = true,
    centerYOverride = null,
  } = options

  const tier = getRowTier(viewportWidth)
  const cell = Number(cellTarget) > 0 ? Number(cellTarget) : tier.cellTarget
  const gItem = Math.max(0.01, Number(itemSpacing) || 0.06) * tier.gapScale
  const gRow = Math.max(0.04, Number(rowSpacing) || 0.22) * tier.gapScale
  const shelfGap = Math.max(gItem * 1.25, gRow * 0.5)
  const labelLift = Math.max(gRow * 0.26, 0.05)
  const labelHeadroom = Math.max(gRow * 0.42, 0.085)
  const bandGap = gRow + labelHeadroom

  const offsets = new Map()
  const placements = new Map()
  const scales = new Map()
  const organPages = new Map()
  const pageInfo = new Map()
  const groupLayouts = []
  const emptyBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0, aspectRatio: 1 }

  if (!items || items.length === 0) {
    return {
      offsets,
      groups: [],
      placements,
      bounds: emptyBounds,
      stats: { ...computeLayoutStats([], [], 0), visibleItems: 0, columns: tier.columns, pageSize: 0, tier: tier.id },
      scales,
      organPages,
      pageInfo,
      tier,
    }
  }

  const pivotInfo = computeBoundingBoxPivot(items)
  const targetCenterY = Number.isFinite(centerYOverride) ? centerYOverride : (pivotInfo?.center?.[1] ?? 0.85)
  const groups = groupItemsForRows(items, groupBy, direction)
  const pageSize = paged ? Math.max(1, tier.columns * tier.rowsPerPage) : 0
  const isVertical = direction === 'vertical'

  // Normalized display size per structure (never mutates source data).
  const displaySize = new Map()
  for (const item of items) {
    const s = computeRowNormalizeScale(item.size, cell)
    scales.set(item.id, s)
    const size = item.size || [0, 0, 0]
    displaySize.set(item.id, [
      Math.max((Number(size[0]) || 0) * s, 0.02),
      Math.max((Number(size[1]) || 0) * s, 0.02),
      Math.max((Number(size[2]) || 0) * s, 0.02),
    ])
  }

  // Per-group page slice + wrapped column-grid measurement
  const plans = []
  for (const group of groups) {
    const count = group.items.length
    const pageCount = paged ? Math.max(1, Math.ceil(count / pageSize)) : 1
    const requested = pages && Number.isFinite(Number(pages[group.key])) ? Number(pages[group.key]) : 0
    const page = Math.max(0, Math.min(pageCount - 1, Math.floor(requested)))
    pageInfo.set(group.key, { page, pageCount })
    group.items.forEach((it, idx) => {
      organPages.set(it.id, {
        groupKey: group.key,
        page: paged ? Math.floor(idx / pageSize) : 0,
        index: idx,
        pageCount,
      })
    })
    const slice = paged ? group.items.slice(page * pageSize, page * pageSize + pageSize) : group.items
    const columns = Math.max(1, Math.min(tier.columns, slice.length))
    const lines = Math.ceil(slice.length / columns)
    const colCount = isVertical ? lines : columns
    const rowCount = isVertical ? columns : lines
    const colSizes = new Array(colCount).fill(0)
    const rowSizes = new Array(rowCount).fill(0)
    slice.forEach((it, i) => {
      const dims = displaySize.get(it.id)
      const c = isVertical ? Math.floor(i / columns) : i % columns
      const r = isVertical ? i % columns : Math.floor(i / columns)
      if (dims[0] > colSizes[c]) colSizes[c] = dims[0]
      if (dims[1] > rowSizes[r]) rowSizes[r] = dims[1]
    })
    const groupWidth = colSizes.reduce((a, b) => a + b, 0) + gItem * Math.max(colCount - 1, 0)
    const groupHeight = rowSizes.reduce((a, b) => a + b, 0) + shelfGap * Math.max(rowCount - 1, 0)
    plans.push({ group, page, pageCount, slice, columns, colCount, rowCount, colSizes, rowSizes, groupWidth, groupHeight })
  }

  let overallMinX = Infinity
  let overallMaxX = -Infinity
  let overallMinY = Infinity
  let overallMaxY = -Infinity

  const placePlan = (plan, bandIndex, leftX, topY) => {
    const { group, slice, page, pageCount, columns, colCount, rowCount, colSizes, rowSizes } = plan
    const colStart = new Array(colCount)
    let accX = leftX
    for (let c = 0; c < colCount; c += 1) {
      colStart[c] = accX
      accX += colSizes[c] + gItem
    }
    const rowTop = new Array(rowCount)
    let accY = topY
    for (let r = 0; r < rowCount; r += 1) {
      rowTop[r] = accY
      accY -= rowSizes[r] + shelfGap
    }

    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    slice.forEach((it, i) => {
      const dims = displaySize.get(it.id)
      const c = isVertical ? Math.floor(i / columns) : i % columns
      const r = isVertical ? i % columns : Math.floor(i / columns)
      const tx = colStart[c] + colSizes[c] * 0.5
      const ty = rowTop[r] - rowSizes[r] * 0.5
      const tz = 0

      offsets.set(it.id, [tx - it.center[0], ty - it.center[1], tz - it.center[2]])
      placements.set(it.id, {
        groupKey: group.key,
        groupLabel: group.label,
        rowIndex: r,
        colIndex: c,
        bandIndex,
        page,
        pageCount,
        targetCenter: [tx, ty, tz],
        dimensions: dims,
        scale: scales.get(it.id),
      })
      minX = Math.min(minX, tx - dims[0] * 0.5)
      maxX = Math.max(maxX, tx + dims[0] * 0.5)
      minY = Math.min(minY, ty - dims[1] * 0.5)
      maxY = Math.max(maxY, ty + dims[1] * 0.5)
    })

    overallMinX = Math.min(overallMinX, minX)
    overallMaxX = Math.max(overallMaxX, maxX)
    overallMinY = Math.min(overallMinY, minY)
    overallMaxY = Math.max(overallMaxY, maxY)

    groupLayouts.push({
      key: group.key,
      label: group.label,
      count: group.items.length,
      visibleCount: slice.length,
      systemOrder: group.systemOrder,
      isFlatCollection: group.isFlatCollection,
      maxPathDepth: group.maxPathDepth,
      bandIndex,
      page,
      pageCount,
      bounds: { minX, maxX, minY, maxY },
      labelAnchor: [minX, maxY + labelLift, 0],
    })
  }

  if (!isVertical) {
    const totalHeight = plans.reduce((sum, p) => sum + p.groupHeight, 0) + bandGap * Math.max(plans.length - 1, 0)
    let cursorY = targetCenterY + totalHeight * 0.5
    plans.forEach((plan, gIdx) => {
      placePlan(plan, gIdx, -plan.groupWidth * 0.5, cursorY)
      cursorY -= plan.groupHeight + bandGap
    })
  } else {
    const totalWidth = plans.reduce((sum, p) => sum + p.groupWidth, 0) + bandGap * Math.max(plans.length - 1, 0)
    let cursorX = -totalWidth * 0.5
    plans.forEach((plan, gIdx) => {
      placePlan(plan, gIdx, cursorX, targetCenterY + plan.groupHeight * 0.5)
      cursorX += plan.groupWidth + bandGap
    })
  }

  const bounds = {
    minX: overallMinX,
    maxX: overallMaxX,
    minY: overallMinY,
    maxY: overallMaxY,
    width: overallMaxX - overallMinX,
    height: overallMaxY - overallMinY,
    aspectRatio: (overallMaxX - overallMinX) / Math.max(overallMaxY - overallMinY, 1e-4),
  }

  return {
    offsets,
    groups: groupLayouts,
    placements,
    bounds,
    stats: {
      ...computeLayoutStats(items, groupLayouts, plans.length),
      visibleItems: placements.size,
      columns: tier.columns,
      pageSize: paged ? pageSize : 0,
      tier: tier.id,
    },
    scales,
    organPages,
    pageInfo,
    tier,
  }
}

/**
 * Evaluates current displacement for factor `r` in [0, 1].
 * Uses smooth C1-continuous `easeInOutSine` so 10–30%, 40–60%, 70–90%, and 100%
 * all respond evenly with zero dead zone while remaining exact at boundaries.
 * - When `rowLayoutEnabled === false`: smooth sine curve 0 -> explodeOffset.
 * - When `rowLayoutEnabled === true`:  C1-continuous 2-phase curve:
 *     r === 0           -> [0, 0, 0] (exact original pose)
 *     0 < r <= 0.70     -> lerp([0,0,0], explodeOffset, easeInOutSine(r / 0.70))
 *     0.70 < r <= 1.00  -> lerp(explodeOffset, rowOffset, easeInOutSine((r - 0.70) / 0.30))
 */
export function interpolateStagedOffset(explodeOffset, rowOffset, factor, rowLayoutEnabled = false) {
  const r = Math.max(0, Math.min(1, Number(factor) || 0))
  if (r <= 0) return [0, 0, 0]

  const ex = explodeOffset || [0, 0, 0]

  if (!rowLayoutEnabled) {
    const k = easeInOutSine(r)
    return [ex[0] * k, ex[1] * k, ex[2] * k]
  }

  if (r <= ROW_TRANSITION_SPLIT) {
    const u = easeInOutSine(r / ROW_TRANSITION_SPLIT)
    return [ex[0] * u, ex[1] * u, ex[2] * u]
  }

  const rw = rowOffset || ex
  const v = easeInOutSine((r - ROW_TRANSITION_SPLIT) / (1 - ROW_TRANSITION_SPLIT))
  return [
    ex[0] + (rw[0] - ex[0]) * v,
    ex[1] + (rw[1] - ex[1]) * v,
    ex[2] + (rw[2] - ex[2]) * v,
  ]
}

/**
 * Kept for backwards compatibility with existing callers and tests.
 */
export function interpolateOffset(fullOffset, t) {
  return interpolateStagedOffset(fullOffset, null, t, false)
}
