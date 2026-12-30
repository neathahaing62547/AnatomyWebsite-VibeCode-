/**
 * Non-destructive exploded-view & organized row-layout controller.
 * Applies world-space displacement vectors accurately into each mesh's
 * original parent local space.
 *
 * Guarantees exact restoration to original transforms when factor === 0.
 */

import * as THREE from 'three'
import {
  computeExplodeOffsets,
  computeRowLayout,
  getExplodeStage,
  getRowTier,
  interpolateStagedOffset,
  rowBlendFactor,
  ROW_LABELS_MIN_FACTOR,
} from './anatomyExplodeMath.js'

const TWEEN_KEY = 'explode-transition'
const MORPH_TWEEN_KEY = 'explode-morph'

export class AnatomyExplodeController {
  constructor(animationController) {
    this.animation = animationController
    this.scope = 'all' // 'all' | 'system' | 'region' | 'selection'
    this.scopeKey = ''
    this.mode = 'layered' // 'layered' | 'radial'
    this.factor = 0 // 0..1
    this.maxScale = 0.65

    // Row Layout extension state (non-destructive; keeps existing explode behavior when OFF)
    this.rowLayoutEnabled = false
    this.rowGroupBy = 'system' // 'system' | 'region' | 'category' | 'hierarchy'
    this.rowDirection = 'horizontal' // 'horizontal' | 'vertical'
    this.rowSpacing = 0.22 // meters
    this.itemSpacing = 0.06 // meters
    this.showRowLabels = true
    this.viewportAspect = 1.45
    this.viewportWidth = 1280
    this.viewportHeight = 800
    this.screenWidth = 1280

    // Row paging (keyed by group key) — huge systems are viewed page by page
    this.rowPages = new Map()

    // Row-mode visual normalization scale per organ id + page metadata
    this._rowScales = new Map()
    this._rowOrganPages = new Map()
    this._rowPageInfo = new Map()
    this._rowHiddenIds = new Set()
    this._rowTier = 'desktop'

    // Immutable rest transforms keyed by mesh.uuid — captured once, restored on assemble/reset
    this.originalTransforms = new Map()

    this._offsets = new Map()
    this._rowOffsets = new Map()
    this._rowGroups = []
    this._rowPlacements = new Map()
    this._rowBounds = null
    this._rowStats = null
    this._dirty = true
    this._rowDirty = true

    this._scratchWorld = new THREE.Vector3()
    this._scratchLocal = new THREE.Vector3()
    this._scratchBox = new THREE.Box3()
  }

  /**
   * Snapshots each structure's rest transform once per mesh so Row-mode scaling
   * and displacement never drift from the original assembled body.
   */
  captureOriginalTransforms(records) {
    for (const rec of records || []) {
      const mesh = rec?.mesh
      if (!mesh || this.originalTransforms.has(mesh.uuid)) continue
      this.originalTransforms.set(mesh.uuid, {
        position: (rec.originalLocalPosition || mesh.position).clone(),
        rotation: (rec.originalLocalQuaternion || mesh.quaternion).clone(),
        scale: (rec.originalLocalScale || mesh.scale).clone(),
      })
    }
  }

  _ensureOriginalTransform(rec) {
    const mesh = rec.mesh
    let transform = this.originalTransforms.get(mesh.uuid)
    if (!transform) {
      transform = {
        position: (rec.originalLocalPosition || mesh.position).clone(),
        rotation: (rec.originalLocalQuaternion || mesh.quaternion).clone(),
        scale: (rec.originalLocalScale || mesh.scale).clone(),
      }
      this.originalTransforms.set(mesh.uuid, transform)
    }
    return transform
  }

  /**
   * Updates the measured viewer viewport. `screenWidth` (browser viewport width)
   * picks the responsive row tier: desktop >= 1280, tablet >= 768, mobile < 768.
   */
  setViewportSize(width, height, screenWidth = width) {
    const w = Math.max(320, Number(width) || 0)
    const h = Math.max(240, Number(height) || 0)
    if (!w || !h) return
    const nextAspect = Math.max(0.5, Math.min(3, w / h))
    const nextScreenWidth = Math.max(w, Number(screenWidth) || w)
    const tierChanged = getRowTier(nextScreenWidth).id !== getRowTier(this.screenWidth).id
    const aspectChanged = Math.abs(nextAspect - this.viewportAspect) >= 0.12
    this.viewportWidth = w
    this.viewportHeight = h
    this.screenWidth = nextScreenWidth
    if (!tierChanged && !aspectChanged) return
    this.viewportAspect = nextAspect
    this._rowDirty = true
  }

  /** Marks only the row layout dirty (spacing/viewport changes keep explode offsets). */
  markRowDirty() {
    this._rowDirty = true
  }

  setRowPage(groupKey, page) {
    if (!groupKey) return false
    const next = Math.max(0, Math.floor(Number(page) || 0))
    const current = this.rowPages.get(groupKey) || 0
    if (next === current) return false
    this.rowPages.set(groupKey, next)
    this._rowDirty = true
    return true
  }

  getRowPage(groupKey) {
    return this.rowPages.get(groupKey) || 0
  }

  getRowPageInfo(groupKey) {
    return this._rowPageInfo.get(groupKey) || null
  }

  getRowPageForOrgan(organId) {
    return this._rowOrganPages.get(organId) || null
  }

  getRowScale(organId) {
    return this._rowScales.get(organId) || 1
  }

  getRowHiddenIds() {
    return this._rowHiddenIds
  }

  getRowGroup(groupKey) {
    return this._rowGroups.find((g) => g.key === groupKey) || null
  }

  getAllRowGroups() {
    return this._rowGroups
  }

  getRowGroupSummaries() {
    if (!this.rowLayoutEnabled) return []
    return this._rowGroups.map((g) => ({
      key: g.key,
      label: g.label,
      count: g.count,
      page: g.page || 0,
      pageCount: g.pageCount || 1,
    }))
  }

  getRowTier() {
    return getRowTier(this.screenWidth)
  }

  markDirty() {
    this._dirty = true
    this._rowDirty = true
  }

  setViewportAspect(aspect) {
    const next = Math.max(0.5, Math.min(3, Number(aspect) || 1.45))
    if (Math.abs(next - this.viewportAspect) < 0.12) return
    this.viewportAspect = next
    this._rowDirty = true
  }

  setScope(scope, scopeKey = '') {
    if (this.scope === scope && this.scopeKey === scopeKey) return
    this.scope = scope
    this.scopeKey = scopeKey
    this._dirty = true
    this._rowDirty = true
  }

  setMode(mode) {
    const next = mode === 'radial' ? 'radial' : 'layered'
    if (this.mode === next) return
    this.mode = next
    this._dirty = true
  }

  setRowLayoutEnabled(enabled) {
    const next = Boolean(enabled)
    if (this.rowLayoutEnabled === next) return
    this.rowLayoutEnabled = next
    this._rowDirty = true
  }

  setRowGroupBy(groupBy) {
    const valid = ['system', 'region', 'category', 'hierarchy'].includes(groupBy) ? groupBy : 'system'
    if (this.rowGroupBy === valid) return
    this.rowGroupBy = valid
    this._rowDirty = true
  }

  setRowDirection(direction) {
    const next = direction === 'vertical' ? 'vertical' : 'horizontal'
    if (this.rowDirection === next) return
    this.rowDirection = next
    this._rowDirty = true
  }

  setRowSpacing(spacing) {
    const next = Math.max(0.06, Math.min(0.6, Number(spacing) || 0.22))
    if (Math.abs(next - this.rowSpacing) < 1e-4) return
    this.rowSpacing = next
    this._rowDirty = true
  }

  setItemSpacing(spacing) {
    const next = Math.max(0.015, Math.min(0.25, Number(spacing) || 0.06))
    if (Math.abs(next - this.itemSpacing) < 1e-4) return
    this.itemSpacing = next
    this._rowDirty = true
  }

  setShowRowLabels(show) {
    this.showRowLabels = Boolean(show)
  }

  getStage() {
    return getExplodeStage(this.factor, this.rowLayoutEnabled)
  }

  getRowGroups() {
    if (!this.rowLayoutEnabled || !this.showRowLabels || this.factor < ROW_LABELS_MIN_FACTOR) {
      return []
    }
    return this._rowGroups
  }

  getRowStats() {
    if (!this.rowLayoutEnabled) return null
    return this._rowStats
  }

  getRowBounds() {
    if (!this.rowLayoutEnabled) return null
    return this._rowBounds
  }

  getPlacement(organId) {
    if (!this.rowLayoutEnabled || this.factor < ROW_LABELS_MIN_FACTOR || !organId) return null
    return this._rowPlacements.get(organId) || null
  }

  isMorphing() {
    return this.animation.hasKey ? this.animation.hasKey(MORPH_TWEEN_KEY) : false
  }

  _writeOffset(rec, dx, dy, dz) {
    rec.currentOffset.set(dx, dy, dz)
    if (dx === 0 && dy === 0 && dz === 0) {
      rec.mesh.position.copy(rec.originalLocalPosition)
      rec.currentWorldBox.copy(rec.originalWorldBox)
      return
    }
    this._scratchWorld.set(
      rec.originalWorldPosition.x + dx,
      rec.originalWorldPosition.y + dy,
      rec.originalWorldPosition.z + dz,
    )
    if (rec.parent) {
      this._scratchLocal.copy(this._scratchWorld)
      rec.parent.worldToLocal(this._scratchLocal)
      rec.mesh.position.copy(this._scratchLocal)
    } else {
      rec.mesh.position.copy(this._scratchWorld)
    }
    rec.currentWorldBox.copy(rec.originalWorldBox).translate(rec.currentOffset)
  }

  _computeTargetOffsetForRecord(rec) {
    if (this.factor <= 0.0001) return [0, 0, 0]
    const ex = this._offsets.get(rec.organId)
    const rw = this.rowLayoutEnabled ? this._rowOffsets.get(rec.organId) : null
    if (!ex && !rw) return [0, 0, 0]
    return interpolateStagedOffset(ex, rw, this.factor, this.rowLayoutEnabled)
  }

  /**
   * Snapshots each record's current rendered offset for smooth morph transitions
   * between exploded mode, row layout, directions, or grouping schemes.
   */
  snapshotCurrentOffsets(records) {
    const snap = new Map()
    for (const rec of records) {
      snap.set(rec.organId, [rec.currentOffset.x, rec.currentOffset.y, rec.currentOffset.z])
    }
    return snap
  }

  /**
   * Smoothly morphs structures from `startOffsets` to the current target layout
   * (honoring reduced motion automatically through AnatomyAnimationController).
   */
  morphFromSnapshot(startOffsets, records, selectedIds, options = {}) {
    const {
      duration = 560,
      startFactor = this.factor,
      targetFactor = this.factor,
      onUpdate,
      onComplete,
    } = options
    this.animation.cancel(TWEEN_KEY)
    this.animation.cancel(MORPH_TWEEN_KEY)

    const endFactor = Math.max(0, Math.min(1, Number(targetFactor) || 0))
    this.factor = endFactor

    if (endFactor <= 0.0001 && (!startOffsets || records.every((r) => {
      const s = startOffsets.get(r.organId)
      return !s || (Math.abs(s[0]) < 1e-5 && Math.abs(s[1]) < 1e-5 && Math.abs(s[2]) < 1e-5)
    }))) {
      this.apply(records, selectedIds)
      if (typeof onComplete === 'function') onComplete(this.factor)
      return
    }

    if (this._dirty) this._recomputeOffsets(records, selectedIds)
    if (this.rowLayoutEnabled && this._rowDirty) this._recomputeRowOffsets(records, selectedIds)

    const targetOffsets = new Map()
    let hasDelta = Math.abs(endFactor - startFactor) > 1e-4
    for (const rec of records) {
      const tgt = this._computeTargetOffsetForRecord(rec)
      const src = startOffsets?.get(rec.organId) || [0, 0, 0]
      targetOffsets.set(rec.organId, tgt)
      if (
        !hasDelta &&
        (Math.abs(tgt[0] - src[0]) > 1e-4 ||
          Math.abs(tgt[1] - src[1]) > 1e-4 ||
          Math.abs(tgt[2] - src[2]) > 1e-4)
      ) {
        hasDelta = true
      }
    }

    if (!hasDelta) {
      this.apply(records, selectedIds)
      if (typeof onComplete === 'function') onComplete(this.factor)
      return
    }

    this.animation.start(MORPH_TWEEN_KEY, {
      duration,
      onUpdate: (easedT) => {
        this.factor = startFactor + (endFactor - startFactor) * easedT
        for (const rec of records) {
          const src = startOffsets?.get(rec.organId) || [0, 0, 0]
          const tgt = targetOffsets.get(rec.organId) || [0, 0, 0]
          const dx = src[0] + (tgt[0] - src[0]) * easedT
          const dy = src[1] + (tgt[1] - src[1]) * easedT
          const dz = src[2] + (tgt[2] - src[2]) * easedT
          this._writeOffset(rec, dx, dy, dz)
        }
        if (typeof onUpdate === 'function') onUpdate(this.factor)
      },
      onComplete: () => {
        this.factor = endFactor
        this.apply(records, selectedIds)
        if (typeof onComplete === 'function') onComplete(this.factor)
      },
    })
  }

  /** Instantly sets slider distance without reloading geometry. */
  setFactor(nextFactor, records, selectedIds, onApplied) {
    this.animation.cancel(TWEEN_KEY)
    this.animation.cancel(MORPH_TWEEN_KEY)
    this.factor = Math.max(0, Math.min(1, Number(nextFactor) || 0))
    this.apply(records, selectedIds)
    if (typeof onApplied === 'function') onApplied(this.factor)
  }

  animateTo(targetFactor, records, selectedIds, options = {}) {
    const { duration = 680, onUpdate, onComplete } = options
    this.animation.cancel(MORPH_TWEEN_KEY)
    const start = this.factor
    const end = Math.max(0, Math.min(1, Number(targetFactor) || 0))
    if (Math.abs(end - start) < 1e-4) {
      if (typeof onComplete === 'function') onComplete(end)
      return
    }
    this.animation.start(TWEEN_KEY, {
      duration,
      onUpdate: (easedT) => {
        this.factor = start + (end - start) * easedT
        this.apply(records, selectedIds)
        if (typeof onUpdate === 'function') onUpdate(this.factor)
      },
      onComplete: () => {
        this.factor = end
        this.apply(records, selectedIds)
        if (typeof onComplete === 'function') onComplete(end)
      },
    })
  }

  _selectMembers(records, selectedIds) {
    const visible = records.filter((r) => r.mesh.visible)
    if (this.scope === 'system' && this.scopeKey) {
      return visible.filter((r) => r.layerKey === this.scopeKey || r.systemKey === this.scopeKey)
    }
    if (this.scope === 'region' && this.scopeKey) {
      return visible.filter((r) => r.regionKey === this.scopeKey)
    }
    if (this.scope === 'selection' && selectedIds && selectedIds.size > 0) {
      return visible.filter((r) => selectedIds.has(r.organId))
    }
    return visible
  }

  _buildMathItems(members) {
    return members.map((r) => ({
      id: r.organId,
      center: [r.originalWorldCenter.x, r.originalWorldCenter.y, r.originalWorldCenter.z],
      size: [r.originalWorldSize.x, r.originalWorldSize.y, r.originalWorldSize.z],
      layerKey: r.layerKey,
      regionKey: r.regionKey,
      branchKey: r.branchKey,
      path: r.organ?.path || [],
    }))
  }

  _recomputeOffsets(records, selectedIds) {
    this._offsets.clear()
    const members = this._selectMembers(records, selectedIds)
    if (members.length === 0) {
      this._dirty = false
      return
    }

    let pivotOverride = null
    if (this.scope === 'selection' && members.length === 1) {
      const box = this._scratchBox.makeEmpty()
      for (const r of records) {
        if (r.mesh.visible) box.expandByPoint(r.originalWorldCenter)
      }
      if (!box.isEmpty()) {
        const c = box.getCenter(this._scratchWorld)
        pivotOverride = [c.x, c.y, c.z]
      }
    }

    const items = this._buildMathItems(members)
    this._offsets = computeExplodeOffsets(items, {
      mode: this.mode,
      maxScale: this.maxScale,
      pivotOverride,
      avoidCollisions: true,
    })
    this._dirty = false
  }

  _recomputeRowOffsets(records, selectedIds) {
    this._rowOffsets.clear()
    this._rowPlacements.clear()
    this._rowGroups = []
    this._rowBounds = null
    this._rowStats = null
    if (!this.rowLayoutEnabled) {
      this._rowDirty = false
      return
    }

    const members = this._selectMembers(records, selectedIds)
    if (members.length === 0) {
      this._rowDirty = false
      return
    }

    const items = this._buildMathItems(members)
    const { offsets, groups, placements, bounds, stats } = computeRowLayout(items, {
      groupBy: this.rowGroupBy,
      direction: this.rowDirection,
      rowSpacing: this.rowSpacing,
      itemSpacing: this.itemSpacing,
      aspectRatio: this.viewportAspect,
    })
    this._rowOffsets = offsets
    this._rowGroups = groups
    this._rowPlacements = placements
    this._rowBounds = bounds
    this._rowStats = stats
    this._rowDirty = false
  }

  apply(records, selectedIds) {
    if (this.factor <= 0.0001) {
      for (const rec of records) {
        this._writeOffset(rec, 0, 0, 0)
      }
      return
    }

    if (this._dirty) this._recomputeOffsets(records, selectedIds)
    if (this.rowLayoutEnabled && this._rowDirty) this._recomputeRowOffsets(records, selectedIds)

    for (const rec of records) {
      const [dx, dy, dz] = this._computeTargetOffsetForRecord(rec)
      this._writeOffset(rec, dx, dy, dz)
    }
  }

  /** Resets explode range immediately back to 0% exact rest pose (keeps row settings). */
  resetExplode(records) {
    this.animation.cancel(TWEEN_KEY)
    this.animation.cancel(MORPH_TWEEN_KEY)
    this.factor = 0
    this.apply(records, new Set())
  }

  reset(records) {
    this.resetExplode(records)
  }
}
