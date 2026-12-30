/**
 * Manages the 11 canonical anatomical systems plus verified sub-layers
 * (`articular` under Skeletal, `regional` surface territory tiles separate
 * from true `integumentary`). Coordinates lazy GLB loading without duplicating
 * shared files like `visceral_male.glb`.
 */

import { LAYER_DEFINITIONS } from './anatomyManifest.js'

export class AnatomySystemManager {
  constructor(loader, visibility) {
    this.loader = loader
    this.visibility = visibility
    this.manifest = null
    this.loadingLayers = new Set()
  }

  setManifest(manifest) {
    this.manifest = manifest
    this.loadingLayers.clear()
  }

  getLayerSummaries() {
    if (!this.manifest) return []
    return LAYER_DEFINITIONS.map((def) => {
      const count = this.manifest.layerCounts[def.key] || 0
      const files = this.manifest.layerFiles[def.key] || []
      const bytes = this.manifest.layerSizes[def.key] || 0
      const allLoaded = count > 0 && files.every((f) => this.loader.isFileMounted(this.manifest.sex, f))
      return {
        ...def,
        count,
        files,
        bytes,
        available: count > 0,
        loaded: allLoaded,
        loading: this.loadingLayers.has(def.key),
        visible: this.visibility.isLayerVisible(def.key),
        opacity: this.visibility.getLayerOpacity(def.key),
      }
    })
  }

  getFilesForLayer(layerKey) {
    return this.manifest?.layerFiles?.[layerKey] || []
  }

  getAllFiles() {
    return this.manifest?.uniqueFiles || []
  }

  isLayerLoaded(layerKey) {
    if (!this.manifest) return false
    const files = this.getFilesForLayer(layerKey)
    if (files.length === 0) return false
    return files.every((f) => this.loader.isFileMounted(this.manifest.sex, f))
  }

  async ensureLayersLoaded(layerKeys, options = {}) {
    if (!this.manifest) return []
    const files = []
    const targetKeys = []
    for (const key of layerKeys) {
      const layerFiles = this.getFilesForLayer(key)
      if (layerFiles.length === 0) continue
      targetKeys.push(key)
      this.loadingLayers.add(key)
      files.push(...layerFiles)
    }

    try {
      const loaded = await this.loader.loadFiles(this.manifest, files, options)
      return loaded
    } finally {
      for (const key of targetKeys) this.loadingLayers.delete(key)
    }
  }
}
