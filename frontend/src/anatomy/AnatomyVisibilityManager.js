/**
 * Manages visibility, per-layer opacity, surface/skin ghost transparency,
 * individually hidden organs, isolation sets, dim-unselected state,
 * and highlight/hover emissive styling.
 */

import * as THREE from 'three'

const NO_RAYCAST = () => {}
const SELECT_EMISSIVE = new THREE.Color('#f59e0b')
const HOVER_EMISSIVE = new THREE.Color('#38bdf8')
const SYSTEM_HL_EMISSIVE = new THREE.Color('#0ea5e9')
const ZERO_EMISSIVE = new THREE.Color('#000000')

export class AnatomyVisibilityManager {
  constructor() {
    this.layerVisibility = new Map()
    this.layerOpacity = new Map()
    this.hiddenOrganIds = new Set()
    this.isolatedOrganIds = null // Set<string> | null
    this.dimUnselected = false
    this.highlightedLayer = ''
    this.surfaceOpacity = 0.25 // Regional surface territories / female breast overlay slider
    this.outerFade = 1.0 // Internal-structure viewing fade for muscular layer
  }

  resetForAtlas(defaultVisibleLayers) {
    this.layerVisibility.clear()
    this.layerOpacity.clear()
    this.hiddenOrganIds.clear()
    this.isolatedOrganIds = null
    this.dimUnselected = false
    this.highlightedLayer = ''
    this.surfaceOpacity = 0.28
    this.outerFade = 1.0
    for (const key of defaultVisibleLayers) {
      this.layerVisibility.set(key, true)
    }
  }

  setLayerVisible(layerKey, visible) {
    this.layerVisibility.set(layerKey, Boolean(visible))
  }

  isLayerVisible(layerKey) {
    return this.layerVisibility.get(layerKey) === true
  }

  setLayerOpacity(layerKey, opacity) {
    const clamped = Math.max(0.05, Math.min(1, Number(opacity)))
    this.layerOpacity.set(layerKey, clamped)
  }

  getLayerOpacity(layerKey) {
    return this.layerOpacity.has(layerKey) ? this.layerOpacity.get(layerKey) : 1
  }

  setSurfaceOpacity(opacity) {
    this.surfaceOpacity = Math.max(0, Math.min(1, Number(opacity)))
  }

  setOuterFade(opacity) {
    this.outerFade = Math.max(0.08, Math.min(1, Number(opacity)))
  }

  hideOrgan(organId) {
    this.hiddenOrganIds.add(organId)
  }

  showOrgan(organId) {
    this.hiddenOrganIds.delete(organId)
  }

  toggleOrganHidden(organId) {
    if (this.hiddenOrganIds.has(organId)) {
      this.hiddenOrganIds.delete(organId)
      return false
    }
    this.hiddenOrganIds.add(organId)
    return true
  }

  setIsolated(organIds) {
    if (!organIds || organIds.length === 0) {
      this.isolatedOrganIds = null
      return
    }
    this.isolatedOrganIds = new Set(organIds)
  }

  clearIsolation() {
    this.isolatedOrganIds = null
  }

  setDimUnselected(enabled) {
    this.dimUnselected = Boolean(enabled)
  }

  setHighlightedLayer(layerKey) {
    this.highlightedLayer = layerKey || ''
  }

  restoreAll() {
    this.hiddenOrganIds.clear()
    this.isolatedOrganIds = null
    this.dimUnselected = false
    this.highlightedLayer = ''
    this.outerFade = 1.0
    this.surfaceOpacity = 0.28
    for (const key of this.layerOpacity.keys()) {
      this.layerOpacity.set(key, 1)
    }
  }

  /**
   * Re-applies visibility, opacity, raycast gating, and emissive highlights
   * across all mounted records for the active atlas.
   */
  apply(records, selectedIds, hoveredId) {
    const hasSelection = selectedIds && selectedIds.size > 0
    const isIsolating = this.isolatedOrganIds !== null
    let visibilityChanged = false

    for (const rec of records) {
      const mesh = rec.mesh
      const mat = mesh.material
      if (!mat) continue

      const inLayer = this.isLayerVisible(rec.layerKey)
      const inIsolation = !isIsolating || this.isolatedOrganIds.has(rec.organId)
      const isHidden = this.hiddenOrganIds.has(rec.organId)
      const isSelected = hasSelection && selectedIds.has(rec.organId)
      const isHovered = hoveredId === rec.organId
      const isSystemHL = Boolean(this.highlightedLayer) && rec.layerKey === this.highlightedLayer

      // Effective visibility
      let visible = inLayer && inIsolation && !isHidden

      // Effective opacity
      let opacity = rec.appearance.baseOpacity * this.getLayerOpacity(rec.layerKey)

      if (rec.layerKey === 'regional') {
        opacity *= this.surfaceOpacity
      } else if (rec.layerKey === 'integumentary') {
        opacity *= Math.max(0.12, this.surfaceOpacity)
      } else if (rec.layerKey === 'muscular') {
        opacity *= this.outerFade
      }

      if (this.dimUnselected && hasSelection && !isSelected) {
        opacity *= 0.16
      } else if (this.highlightedLayer && !isSystemHL) {
        opacity *= 0.22
      }

      if (opacity <= 0.015) {
        visible = false
      }

      if (mesh.visible !== visible) visibilityChanged = true
      mesh.visible = visible
      rec.effectiveOpacity = opacity

      // Disable raycasting on hidden or near-invisible overlay tiles so users click right through
      const allowPick = visible && (opacity >= 0.09 || isSelected)
      mesh.raycast = allowPick ? rec.originalRaycast : NO_RAYCAST

      if (!visible) continue

      const needsTransparent = opacity < 0.992
      if (mat.transparent !== needsTransparent) {
        mat.transparent = needsTransparent
        mat.needsUpdate = true
      }
      mat.opacity = opacity
      mat.depthWrite = !needsTransparent || rec.layerKey === 'skeletal' && opacity > 0.72

      // Highlight emissive precedence: Selected > Hovered > System highlight > None
      if (isSelected) {
        mat.emissive.copy(SELECT_EMISSIVE)
        mat.emissiveIntensity = 0.42
      } else if (isHovered) {
        mat.emissive.copy(HOVER_EMISSIVE)
        mat.emissiveIntensity = 0.28
      } else if (isSystemHL) {
        mat.emissive.copy(SYSTEM_HL_EMISSIVE)
        mat.emissiveIntensity = 0.22
      } else {
        mat.emissive.copy(ZERO_EMISSIVE)
        mat.emissiveIntensity = 0
      }
    }

    return visibilityChanged
  }
}
