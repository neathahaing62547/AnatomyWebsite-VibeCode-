/**
 * Handles raycasting with fast AABB pre-filtering, throttled hover picking,
 * click vs drag disambiguation, active drag reporting, and single/multi-structure selection.
 */

import * as THREE from 'three'

const DRAG_THRESHOLD_PX = 4

export class AnatomySelectionManager {
  constructor(domElement, camera, getRecords, callbacks = {}) {
    this.domElement = domElement
    this.camera = camera
    this.getRecords = getRecords
    this.onSelectionChange = callbacks.onSelectionChange || (() => {})
    this.onHoverChange = callbacks.onHoverChange || (() => {})
    this.onDragChange = callbacks.onDragChange || (() => {})

    this.selectedIds = new Set()
    this.hoveredId = ''

    this._raycaster = new THREE.Raycaster()
    this._pointer = new THREE.Vector2()
    this._pointerDown = null
    this._activePointers = new Map()
    this._pendingHoverEvent = null
    this._isDragging = false
    this._releaseTimer = null

    const getPointerId = (e) => e.pointerId ?? 'mouse'

    this._onPointerDown = (e) => {
      const pid = getPointerId(e)
      const button = e.button ?? 0
      this._cancelDragRelease()
      this._activePointers.set(pid, { x: e.clientX, y: e.clientY, button })

      if (this._activePointers.size === 1 && button === 0) {
        this._pointerDown = { pointerId: pid, x: e.clientX, y: e.clientY }
        this._setDragging(false)
      } else {
        // Multi-touch or non-primary mouse buttons (pan/zoom) never trigger click selection
        this._pointerDown = null
        if (this._activePointers.size > 1) {
          this._setDragging(true)
        }
      }
    }

    this._handlePointerMove = (e) => {
      const pid = getPointerId(e)
      const entry = this._activePointers.get(pid)
      if (entry) {
        if (
          this._activePointers.size > 1 ||
          Math.hypot(e.clientX - entry.x, e.clientY - entry.y) > DRAG_THRESHOLD_PX
        ) {
          this._setDragging(true)
        }
        return
      }
      if (this._isDragging) return
      this._pendingHoverEvent = { clientX: e.clientX, clientY: e.clientY }
    }

    this._onPointerMove = (e) => {
      this._handlePointerMove(e)
    }

    this._onWindowPointerMove = (e) => {
      if (this._activePointers.size === 0 || e.target === this.domElement) return
      this._handlePointerMove(e)
    }

    this._onPointerUp = (e) => {
      const pid = getPointerId(e)
      const hadPointer = this._activePointers.delete(pid)
      const start = this._pointerDown
      const wasDragging = this._isDragging
      const isPrimaryClickCandidate =
        hadPointer &&
        start &&
        start.pointerId === pid &&
        (e.button ?? 0) === 0 &&
        !wasDragging &&
        Math.hypot(e.clientX - start.x, e.clientY - start.y) <= DRAG_THRESHOLD_PX

      if (this._activePointers.size === 0 || start?.pointerId === pid) {
        this._pointerDown = null
      }

      if (this._activePointers.size === 0 && wasDragging) {
        this._scheduleDragRelease()
      }

      if (!isPrimaryClickCandidate) return

      const hitRecord = this._pick(e.clientX, e.clientY)
      const additive = e.ctrlKey || e.metaKey || e.shiftKey

      if (!hitRecord) {
        if (!additive && this.selectedIds.size > 0) {
          this.clearSelection()
        }
        return
      }

      if (additive) {
        this.toggleSelection(hitRecord.organId)
      } else {
        this.setSelection([hitRecord.organId])
      }
    }

    this._onPointerCancel = (e) => {
      const pid = getPointerId(e)
      this._activePointers.delete(pid)
      if (this._activePointers.size === 0) {
        this._pointerDown = null
        if (this._isDragging) this._scheduleDragRelease()
      }
    }

    this._onWindowPointerUp = (e) => {
      const pid = getPointerId(e)
      if (!this._activePointers.has(pid)) return
      this._activePointers.delete(pid)
      if (this._activePointers.size === 0) {
        this._pointerDown = null
        if (this._isDragging) this._scheduleDragRelease()
      }
    }

    this._onWindowBlur = () => {
      this._cancelDragRelease()
      this._activePointers.clear()
      this._pointerDown = null
      this._pendingHoverEvent = null
      this._setDragging(false)
    }

    this._onPointerLeave = () => {
      this._pendingHoverEvent = null
      this._clearHover()
    }

    domElement.addEventListener('pointerdown', this._onPointerDown)
    domElement.addEventListener('pointermove', this._onPointerMove, { passive: true })
    domElement.addEventListener('pointerup', this._onPointerUp)
    domElement.addEventListener('pointercancel', this._onPointerCancel)
    domElement.addEventListener('pointerleave', this._onPointerLeave)

    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', this._onWindowPointerMove, { passive: true })
      window.addEventListener('pointerup', this._onWindowPointerUp)
      window.addEventListener('pointercancel', this._onWindowPointerUp)
      window.addEventListener('blur', this._onWindowBlur)
    }
  }

  _cancelDragRelease() {
    if (this._releaseTimer) {
      clearTimeout(this._releaseTimer)
      this._releaseTimer = null
    }
  }

  _scheduleDragRelease() {
    this._cancelDragRelease()
    this._releaseTimer = setTimeout(() => {
      this._releaseTimer = null
      if (this._activePointers.size === 0) {
        this._setDragging(false)
      }
    }, 0)
  }

  _setDragging(next) {
    const flag = Boolean(next)
    if (flag) {
      this._pendingHoverEvent = null
      this._clearHover()
      this.domElement.style.cursor = ''
    }
    if (this._isDragging === flag) return
    this._isDragging = flag
    this.onDragChange(flag)
  }

  /**
   * Executes at most one throttled hover raycast per animation frame.
   * Returns true if hover state changed.
   */
  processPendingHover() {
    if (!this._pendingHoverEvent || this._isDragging || this._activePointers.size > 0) return false
    const ev = this._pendingHoverEvent
    this._pendingHoverEvent = null
    const hit = this._pick(ev.clientX, ev.clientY)
    const nextId = hit?.organId || ''

    if (nextId !== this.hoveredId) {
      this.hoveredId = nextId
      this.domElement.style.cursor = nextId ? 'pointer' : ''
      this.onHoverChange(hit ? {
        organId: hit.organId,
        organ: hit.organ,
        clientX: ev.clientX,
        clientY: ev.clientY,
      } : null)
      return true
    } else if (hit) {
      this.onHoverChange({
        organId: hit.organId,
        organ: hit.organ,
        clientX: ev.clientX,
        clientY: ev.clientY,
      })
    }
    return false
  }

  _clearHover() {
    if (!this.hoveredId) return
    this.hoveredId = ''
    this.domElement.style.cursor = ''
    this.onHoverChange(null)
  }

  /**
   * Two-phase picking:
   * 1. Fast ray vs AABB pre-filter over all visible pickable records
   * 2. Exact triangle intersection only against candidates whose AABB hits
   */
  _pick(clientX, clientY) {
    const rect = this.domElement.getBoundingClientRect()
    if (!rect.width || !rect.height) return null

    this._pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    this._raycaster.setFromCamera(this._pointer, this.camera)
    const ray = this._raycaster.ray

    const records = this.getRecords()
    const candidates = []
    const meshToRecord = new Map()

    for (const rec of records) {
      if (!rec.mesh.visible || rec.effectiveOpacity < 0.09) continue
      if (ray.intersectsBox(rec.currentWorldBox)) {
        candidates.push(rec.mesh)
        meshToRecord.set(rec.mesh, rec)
      }
    }

    if (candidates.length === 0) return null
    const hits = this._raycaster.intersectObjects(candidates, false)
    if (hits.length === 0) return null
    return meshToRecord.get(hits[0].object) || null
  }

  setSelection(organIds) {
    this.selectedIds = new Set(organIds || [])
    this.onSelectionChange([...this.selectedIds])
  }

  toggleSelection(organId) {
    if (this.selectedIds.has(organId)) this.selectedIds.delete(organId)
    else this.selectedIds.add(organId)
    this.onSelectionChange([...this.selectedIds])
  }

  clearSelection() {
    this.selectedIds.clear()
    this.onSelectionChange([])
  }

  dispose() {
    this._cancelDragRelease()
    this._activePointers.clear()
    this._pointerDown = null
    this._pendingHoverEvent = null
    this._setDragging(false)
    this.domElement.removeEventListener('pointerdown', this._onPointerDown)
    this.domElement.removeEventListener('pointermove', this._onPointerMove)
    this.domElement.removeEventListener('pointerup', this._onPointerUp)
    this.domElement.removeEventListener('pointercancel', this._onPointerCancel)
    this.domElement.removeEventListener('pointerleave', this._onPointerLeave)
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', this._onWindowPointerMove)
      window.removeEventListener('pointerup', this._onWindowPointerUp)
      window.removeEventListener('pointercancel', this._onWindowPointerUp)
      window.removeEventListener('blur', this._onWindowBlur)
    }
  }
}
