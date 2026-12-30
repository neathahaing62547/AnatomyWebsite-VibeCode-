/**
 * GLB loader and cache for CC-licensed Anatria-3D assets using the offline
 * Draco decoder in /draco/gltf/.
 *
 * - Male and female atlases are cached and mounted strictly separately.
 * - Unmanifested extra GLB meshes are hidden so rendered counts match manifests 1:1.
 * - Immutable original transforms and world bounds are captured once on mount.
 */

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLB_FILE_SIZES, sanitizeGlbNodeName } from './anatomyManifest.js'
import { resolveOrganAppearance } from './tissueMaterials.js'
import { classifyOrganRegion } from './anatomyRegions.js'

const ANATRIA_BASE_URL = '/anatria/'
const DRACO_DECODER_PATH = '/draco/gltf/'

function createMeshMaterial(appearance) {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(appearance.hex),
    roughness: appearance.roughness,
    metalness: appearance.metalness,
    transparent: appearance.baseOpacity < 0.999,
    opacity: appearance.baseOpacity,
    depthWrite: appearance.baseOpacity >= 0.999,
    side: THREE.FrontSide,
  })
  if (appearance.depthBias !== 0) {
    mat.polygonOffset = true
    mat.polygonOffsetFactor = appearance.depthBias
    mat.polygonOffsetUnits = appearance.depthBias
  }
  return mat
}

export class AnatomyModelLoader {
  constructor() {
    this._draco = new DRACOLoader()
    this._draco.setDecoderPath(DRACO_DECODER_PATH)
    this._draco.preload()

    this._loader = new GLTFLoader()
    this._loader.setDRACOLoader(this._draco)

    /** Cache of parsed GLTF scenes keyed by `/anatria/<file>` */
    this._filePromises = new Map()
    /** Mounted per-file Groups and records keyed by `${sex}::${meshFile}` */
    this._mountedFiles = new Map()
    this._disposed = false
  }

  getCachedFileCount() {
    return this._filePromises.size
  }

  isFileMounted(sex, meshFile) {
    return this._mountedFiles.has(`${sex}::${meshFile}`)
  }

  async _fetchGlb(meshFile, onByteProgress) {
    const url = `${ANATRIA_BASE_URL}${meshFile}`
    if (!this._filePromises.has(url)) {
      const promise = this._loader
        .loadAsync(url, (event) => {
          if (typeof onByteProgress === 'function') {
            const total = event.lengthComputable ? event.total : (GLB_FILE_SIZES[meshFile] || 0)
            onByteProgress(event.loaded || 0, total)
          }
        })
        .catch((err) => {
          this._filePromises.delete(url)
          throw err
        })
      this._filePromises.set(url, promise)
    }
    const gltf = await this._filePromises.get(url)
    if (typeof onByteProgress === 'function') {
      const total = GLB_FILE_SIZES[meshFile] || 0
      onByteProgress(total, total)
    }
    return gltf
  }

  /**
   * Loads one or more GLB files for `manifest` with aggregated byte progress.
   * Returns an array of mounted organ records created from newly loaded files.
   */
  async loadFiles(manifest, meshFiles, options = {}) {
    const { onProgress, isStale } = options
    const unique = [...new Set(meshFiles)].filter((f) => !this.isFileMounted(manifest.sex, f))
    if (unique.length === 0) return []

    const progressByFile = new Map()
    let totalExpected = 0
    for (const file of unique) {
      const size = GLB_FILE_SIZES[file] || 100000
      progressByFile.set(file, { loaded: 0, total: size })
      totalExpected += size
    }

    const report = (activeFile) => {
      if (typeof onProgress !== 'function') return
      let sum = 0
      for (const p of progressByFile.values()) sum += Math.min(p.loaded, p.total)
      const pct = totalExpected > 0 ? Math.min(99, Math.round((sum / totalExpected) * 100)) : 0
      onProgress({ percent: pct, loadedBytes: sum, totalBytes: totalExpected, activeFile, files: unique })
    }

    report(unique[0])
    const allNewRecords = []

    // Reference height bounds for fallback region classification
    const atlasHeightSpan = manifest.sex === 'female' ? { minY: -0.052, maxY: 0.718 } : { minY: 0.0, maxY: 1.743 }
    const heightRange = Math.max(atlasHeightSpan.maxY - atlasHeightSpan.minY, 0.1)

    await Promise.all(
      unique.map(async (meshFile) => {
        const gltf = await this._fetchGlb(meshFile, (loaded, total) => {
          progressByFile.set(meshFile, { loaded, total: total || GLB_FILE_SIZES[meshFile] || loaded })
          report(meshFile)
        })
        if (this._disposed || (typeof isStale === 'function' && isStale())) return

        const key = `${manifest.sex}::${meshFile}`
        if (this._mountedFiles.has(key)) return

        const root = gltf.scene
        root.name = `anatria:${key}`
        root.updateMatrixWorld(true)

        const fileRecords = []
        const scratchBox = new THREE.Box3()
        const scratchCenter = new THREE.Vector3()
        const scratchSize = new THREE.Vector3()
        const scratchWorldPos = new THREE.Vector3()
        const tempMeshes = []

        root.traverse((obj) => {
          if (!obj.isMesh) return
          tempMeshes.push(obj)
        })

        for (const mesh of tempMeshes) {
          // Match node name (or sanitized parent chain) strictly against manifest
          let matchedOrgan = null
          let owner = mesh
          while (owner && owner !== root.parent) {
            const candidateKey = `${meshFile}::${sanitizeGlbNodeName(owner.name)}`
            if (manifest.byMeshKey.has(candidateKey)) {
              matchedOrgan = manifest.byMeshKey.get(candidateKey)
              break
            }
            owner = owner.parent
          }

          if (!matchedOrgan) {
            // Hide extra unmanifested GLB geometry so counts & picking stay strictly verified
            mesh.visible = false
            mesh.userData.unmanifested = true
            continue
          }

          // Replace missing/empty GLB materials with deterministic anatomical shading
          const appearance = resolveOrganAppearance(matchedOrgan)
          const oldMat = mesh.material
          const nextMat = createMeshMaterial(appearance)
          mesh.material = nextMat
          if (Array.isArray(oldMat)) oldMat.forEach((m) => m?.dispose?.())
          else oldMat?.dispose?.()

          mesh.castShadow = false
          mesh.receiveShadow = false

          // Capture immutable rest transforms & world-space bounding box
          scratchBox.setFromObject(mesh)
          scratchBox.getCenter(scratchCenter)
          scratchBox.getSize(scratchSize)
          mesh.getWorldPosition(scratchWorldPos)

          const normalizedY = (scratchCenter.y - atlasHeightSpan.minY) / heightRange
          const regionKey = classifyOrganRegion(matchedOrgan, normalizedY)

          const record = {
            organId: matchedOrgan.organ_id,
            organ: matchedOrgan,
            mesh,
            parent: mesh.parent,
            meshFile,
            layerKey: matchedOrgan.layerKey,
            systemKey: matchedOrgan.systemKey,
            regionKey,
            branchKey: matchedOrgan.branchKey,
            appearance,
            originalLocalPosition: mesh.position.clone(),
            originalLocalQuaternion: mesh.quaternion.clone(),
            originalLocalScale: mesh.scale.clone(),
            originalWorldPosition: scratchWorldPos.clone(),
            originalWorldCenter: scratchCenter.clone(),
            originalWorldSize: scratchSize.clone(),
            originalWorldBox: scratchBox.clone(),
            currentWorldBox: scratchBox.clone(),
            currentOffset: new THREE.Vector3(),
            originalRaycast: mesh.raycast,
            triangles: mesh.geometry?.index
              ? Math.floor(mesh.geometry.index.count / 3)
              : Math.floor((mesh.geometry?.attributes?.position?.count || 0) / 3),
            vertices: mesh.geometry?.attributes?.position?.count || 0,
            // Dynamic visual state flags
            dimmed: false,
            highlighted: false,
            hovered: false,
            effectiveOpacity: appearance.baseOpacity,
          }

          mesh.userData = {
            ...mesh.userData,
            organId: record.organId,
            layerKey: record.layerKey,
            systemKey: record.systemKey,
            regionKey: record.regionKey,
            meshFile: record.meshFile,
            nodeName: matchedOrgan.node,
            unmanifested: false,
          }

          fileRecords.push(record)
          allNewRecords.push(record)
        }

        this._mountedFiles.set(key, { sex: manifest.sex, meshFile, root, records: fileRecords })
      }),
    )

    if (typeof onProgress === 'function') {
      onProgress({ percent: 100, loadedBytes: totalExpected, totalBytes: totalExpected, activeFile: '', files: unique })
    }

    return allNewRecords
  }

  getMountedGroup(sex, meshFile) {
    return this._mountedFiles.get(`${sex}::${meshFile}`)?.root || null
  }

  getMountedRecordsForSex(sex) {
    const out = []
    for (const entry of this._mountedFiles.values()) {
      if (entry.sex === sex) out.push(...entry.records)
    }
    return out
  }

  /** Unmounts and disposes GPU resources for all mounted files belonging to `sex`. */
  disposeSex(sex, scene) {
    const keysToRemove = []
    for (const [key, entry] of this._mountedFiles.entries()) {
      if (entry.sex !== sex) continue
      if (scene && entry.root.parent === scene) scene.remove(entry.root)
      this._disposeRoot(entry.root)
      this._filePromises.delete(`${ANATRIA_BASE_URL}${entry.meshFile}`)
      keysToRemove.push(key)
    }
    for (const key of keysToRemove) this._mountedFiles.delete(key)
  }

  _disposeRoot(root) {
    const geometries = new Set()
    const materials = new Set()
    root.traverse((obj) => {
      if (!obj.isMesh) return
      if (obj.geometry) geometries.add(obj.geometry)
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m && materials.add(m))
      else if (obj.material) materials.add(obj.material)
    })
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
  }

  disposeAll(scene) {
    this._disposed = true
    for (const entry of this._mountedFiles.values()) {
      if (scene && entry.root.parent === scene) scene.remove(entry.root)
      this._disposeRoot(entry.root)
    }
    this._mountedFiles.clear()
    this._filePromises.clear()
    this._draco.dispose()
  }
}
