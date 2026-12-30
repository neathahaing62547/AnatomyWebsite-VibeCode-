/**
 * Top-level Three.js coordinator for the Anatria-3D interactive dashboard.
 * Runs a single requestAnimationFrame loop, manages lighting per theme,
 * handles WebGL context loss, lazy-loads GLBs, and guarantees clean disposal.
 */

import * as THREE from 'three'
import { loadAtlasManifest } from './anatomyManifest.js'
import { AnatomyAnimationController } from './AnatomyAnimationController.js'
import { AnatomyModelLoader } from './AnatomyModelLoader.js'
import { AnatomyCameraController } from './AnatomyCameraController.js'
import { AnatomyVisibilityManager } from './AnatomyVisibilityManager.js'
import { AnatomySelectionManager } from './AnatomySelectionManager.js'
import { AnatomyExplodeController } from './AnatomyExplodeController.js'
import { AnatomySystemManager } from './AnatomySystemManager.js'

export class AnatomyScene {
  constructor(hostElement, callbacks = {}) {
    this.host = hostElement
    this.callbacks = callbacks

    this.manifest = null
    this.sex = 'male'
    this.records = []
    this.recordsById = new Map()
    this._atlasToken = 0
    this._disposed = false
    this._lastFrameTime = performance.now()
    this._fpsFrames = 0
    this._fpsElapsed = 0
    this._currentFps = 0
    this._statsTimer = 0
    this._sceneDirty = true
    this._qualityCap = 2

    // Three.js core
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#eef4fa')

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.005, 40)
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._qualityCap))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12
    this.host.appendChild(this.renderer.domElement)

    // Clinical studio lighting
    this._hemi = new THREE.HemisphereLight('#f8fbff', '#90a4bc', 1.65)
    this._key = new THREE.DirectionalLight('#ffffff', 2.05)
    this._key.position.set(2.4, 4.2, 3.6)
    this._fill = new THREE.DirectionalLight('#cfe2ff', 0.95)
    this._fill.position.set(-3.2, 1.8, -2.5)
    this._rim = new THREE.DirectionalLight('#dbeafe', 0.65)
    this._rim.position.set(0.4, 2.2, -4.0)
    this.scene.add(this._hemi, this._key, this._fill, this._rim)

    // Dedicated container group per loaded atlas (male and female never mixed)
    this.atlasRoot = new THREE.Group()
    this.atlasRoot.name = 'anatria-atlas-root'
    this.scene.add(this.atlasRoot)

    // Modular controllers
    this.animation = new AnatomyAnimationController()
    this.loader = new AnatomyModelLoader()
    this.visibility = new AnatomyVisibilityManager()
    this.cameraController = new AnatomyCameraController(
      this.camera,
      this.renderer.domElement,
      this.animation,
    )
    this.explode = new AnatomyExplodeController(this.animation)
    this.systems = new AnatomySystemManager(this.loader, this.visibility)
    this.selection = new AnatomySelectionManager(
      this.renderer.domElement,
      this.camera,
      () => this.records,
      {
        onSelectionChange: (ids) => {
          this.visibility.apply(this.records, this.selection.selectedIds, this.selection.hoveredId)
          if (this.explode.scope === 'selection') {
            this.explode.markDirty()
            if (this.explode.factor > 0) this.explode.apply(this.records, this.selection.selectedIds)
          }
          this.callbacks.onSelectionChange?.(ids, ids.map((id) => this.recordsById.get(id)).filter(Boolean))
          this._emitState()
        },
        onHoverChange: (payload) => {
          this.visibility.apply(this.records, this.selection.selectedIds, this.selection.hoveredId)
          this.callbacks.onHoverChange?.(payload)
        },
        onDragChange: (dragging) => {
          this.callbacks.onDragChange?.(dragging)
        },
      },
    )

    // Context loss & resize handling
    this._onContextLost = (e) => {
      e.preventDefault()
      this.callbacks.onContextLost?.()
    }
    this._onContextRestored = () => {
      this.callbacks.onContextRestored?.()
    }
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost)
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored)

    this._resizeObserver = new ResizeObserver(() => this._resize())
    this._resizeObserver.observe(this.host)
    this._resize()

    this._lastRowLabelSig = ''
    this._scratchProj = new THREE.Vector3()
    this._rafId = requestAnimationFrame((t) => this._tick(t))
  }

  _resize() {
    if (this._disposed || !this.host) return
    const { width, height } = this.host.getBoundingClientRect()
    if (!width || !height) return
    this.renderer.setSize(width, height, false)
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.cameraController.setViewportSize(width, height)
    this.explode.setViewportAspect(width / Math.max(1, height))
  }

  setTheme(theme) {
    const isDark = theme === 'dark'
    this.scene.background = new THREE.Color(isDark ? '#0E0E0E' : '#eef4fa')
    this._hemi.intensity = isDark ? 1.35 : 1.7
    this._hemi.groundColor.set(isDark ? '#334155' : '#94a8c0')
    this._key.intensity = isDark ? 2.1 : 1.95
    this._fill.intensity = isDark ? 1.05 : 0.9
    this._rim.intensity = isDark ? 0.95 : 0.6
  }

  setQualityCap(dprCap) {
    this._qualityCap = Math.max(1, Math.min(2.5, Number(dprCap) || 2))
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._qualityCap))
    this._resize()
  }

  setReducedMotion(enabled) {
    this.animation.setReducedMotion(enabled)
  }

  async loadAtlas(sex = 'male') {
    const targetSex = sex === 'female' ? 'female' : 'male'
    const token = ++this._atlasToken
    const prevSex = this.sex
    this.sex = targetSex

    this.callbacks.onStatus?.({ state: 'loading', percent: 4, message: `Loading ${targetSex} manifest…` })

    // Cleanly dispose previous atlas meshes when switching sexes (keeps memory bounded & licenses separate)
    if (prevSex !== targetSex || this.records.length > 0) {
      this.animation.cancelAll()
      this.selection.clearSelection()
      this.loader.disposeSex(prevSex, this.atlasRoot)
      this.records = []
      this.recordsById.clear()
      this.explode.reset([])
      this._emitRowLabels(true)
    }

    try {
      const manifest = await loadAtlasManifest(targetSex)
      if (this._disposed || token !== this._atlasToken) return null

      this.manifest = manifest
      this.systems.setManifest(manifest)
      this.visibility.resetForAtlas(manifest.meta.startupSystems)

      await this._loadAndMountLayers(manifest.meta.startupSystems, token)
      if (this._disposed || token !== this._atlasToken) return null

      // Measure dynamic left/right axis & frame initial model immediately
      this.cameraController.measureLateralSign(manifest.pairedIds, this.recordsById)
      const homeBox = this._computeVisibleBox()
      this.cameraController.setHomeBox(homeBox)
      this.cameraController.fitBox(homeBox, { immediate: true, padding: 1.44, verticalShift: -0.06 })

      this.callbacks.onAtlasReady?.(manifest)
      this.callbacks.onStatus?.({ state: 'ready', percent: 100, message: '' })
      this._emitState()
      return manifest
    } catch (error) {
      if (this._disposed || token !== this._atlasToken) return null
      this.callbacks.onStatus?.({ state: 'error', percent: 0, message: error?.message || 'Failed to load atlas.' })
      return null
    }
  }

  async _loadAndMountLayers(layerKeys, token) {
    const filesToMount = []
    for (const key of layerKeys) filesToMount.push(...this.systems.getFilesForLayer(key))
    const uniqueNewFiles = [...new Set(filesToMount)].filter(
      (f) => !this.loader.isFileMounted(this.manifest.sex, f),
    )

    if (uniqueNewFiles.length > 0) {
      this.callbacks.onStatus?.({
        state: 'loading-layer',
        percent: 2,
        message: `Loading ${uniqueNewFiles.join(', ')}…`,
      })

      const newRecords = await this.systems.ensureLayersLoaded(layerKeys, {
        isStale: () => this._disposed || token !== this._atlasToken,
        onProgress: (p) => {
          if (this._disposed || token !== this._atlasToken) return
          const mbLoaded = (p.loadedBytes / 1048576).toFixed(1)
          const mbTotal = (p.totalBytes / 1048576).toFixed(1)
          this.callbacks.onStatus?.({
            state: 'loading-layer',
            percent: p.percent,
            message: `Loading ${p.activeFile || 'geometry'} (${mbLoaded}/${mbTotal} MB)`,
          })
        },
      })

      if (this._disposed || token !== this._atlasToken) return

      for (const file of uniqueNewFiles) {
        const group = this.loader.getMountedGroup(this.manifest.sex, file)
        if (group && group.parent !== this.atlasRoot) {
          this.atlasRoot.add(group)
        }
      }

      for (const rec of newRecords) {
        if (!this.recordsById.has(rec.organId)) {
          this.records.push(rec)
          this.recordsById.set(rec.organId, rec)
        }
      }

      this.cameraController.measureLateralSign(this.manifest.pairedIds, this.recordsById)
      this.explode.markDirty()
      this.callbacks.onStatus?.({ state: 'ready', percent: 100, message: '' })
    }

    this._syncSceneVisuals()
  }

  _refreshCameraLimits() {
    const visible = new THREE.Box3()
    for (const rec of this.records) {
      if (rec.mesh.visible) visible.union(rec.currentWorldBox)
    }
    const rowBounds = this.explode.getRowBounds()
    if (rowBounds) {
      const rb = new THREE.Box3(
        new THREE.Vector3(rowBounds.minX, rowBounds.minY, -0.5),
        new THREE.Vector3(rowBounds.maxX, rowBounds.maxY, 0.5),
      )
      this.cameraController.updateDistanceLimits(visible, rb)
    } else {
      this.cameraController.updateDistanceLimits(visible)
    }
  }

  _syncSceneVisuals() {
    this.visibility.apply(this.records, this.selection.selectedIds, this.selection.hoveredId)
    if (this.explode.factor > 0.0001) {
      this.explode.markDirty()
      this.explode.apply(this.records, this.selection.selectedIds)
      this._refreshCameraLimits()
    }
    this._emitState()
    this._emitRowLabels(true)
  }

  _computeVisibleBox(filterFn = null) {
    this.atlasRoot.updateMatrixWorld(true)
    const box = new THREE.Box3()
    for (const rec of this.records) {
      if (!rec.mesh.visible) continue
      if (filterFn && !filterFn(rec)) continue
      box.expandByObject(rec.mesh)
    }
    return box
  }

  _computeOverallHomeBox() {
    const box = new THREE.Box3()
    for (const rec of this.records) {
      if (rec.mesh.visible) box.expandByPoint(rec.originalWorldBox.min).expandByPoint(rec.originalWorldBox.max)
    }
    if (box.isEmpty()) {
      for (const rec of this.records) {
        box.expandByPoint(rec.originalWorldBox.min).expandByPoint(rec.originalWorldBox.max)
      }
    }
    return box
  }

  // ---- System & visibility API ----

  async setLayerVisible(layerKey, visible) {
    if (!this.manifest) return
    this.visibility.setLayerVisible(layerKey, visible)
    if (visible && !this.systems.isLayerLoaded(layerKey)) {
      await this._loadAndMountLayers([layerKey], this._atlasToken)
      // Update home box gently when full body gets larger (without jarring user camera)
      this.cameraController.setHomeBox(this._computeOverallHomeBox())
    } else {
      this._syncSceneVisuals()
    }
  }

  async loadAllSystems() {
    if (!this.manifest) return
    const keys = this.systems
      .getLayerSummaries()
      .filter((s) => s.available)
      .map((s) => s.key)
    for (const key of keys) {
      // Regional surface overlay starts visible at low ghost opacity when loaded
      this.visibility.setLayerVisible(key, true)
    }
    await this._loadAndMountLayers(keys, this._atlasToken)
    const homeBox = this._computeOverallHomeBox()
    this.cameraController.setHomeBox(homeBox)
    this.cameraController.fitBox(homeBox, { duration: 480 })
  }

  setLayerOpacity(layerKey, opacity) {
    this.visibility.setLayerOpacity(layerKey, opacity)
    const changed = this.visibility.apply(this.records, this.selection.selectedIds, this.selection.hoveredId)
    if (changed) {
      this.explode.markDirty()
      if (this.explode.factor > 0.0001) this.explode.apply(this.records, this.selection.selectedIds)
    }
    this._emitState()
    if (changed) this._emitRowLabels(true)
  }

  setSurfaceOpacity(opacity) {
    this.visibility.setSurfaceOpacity(opacity)
    const changed = this.visibility.apply(this.records, this.selection.selectedIds, this.selection.hoveredId)
    if (changed) {
      this.explode.markDirty()
      if (this.explode.factor > 0.0001) this.explode.apply(this.records, this.selection.selectedIds)
      this._emitState()
      this._emitRowLabels(true)
    }
  }

  setOuterFade(opacity) {
    this.visibility.setOuterFade(opacity)
    const changed = this.visibility.apply(this.records, this.selection.selectedIds, this.selection.hoveredId)
    if (changed) {
      this.explode.markDirty()
      if (this.explode.factor > 0.0001) this.explode.apply(this.records, this.selection.selectedIds)
      this._emitState()
      this._emitRowLabels(true)
    }
  }

  setHighlightedLayer(layerKey) {
    this.visibility.setHighlightedLayer(layerKey)
    this.visibility.apply(this.records, this.selection.selectedIds, this.selection.hoveredId)
    this._emitState()
  }

  async isolateLayer(layerKey) {
    if (!this.manifest) return
    if (!this.systems.isLayerLoaded(layerKey)) {
      this.visibility.setLayerVisible(layerKey, true)
      await this._loadAndMountLayers([layerKey], this._atlasToken)
    }
    const members = this.manifest.byLayer.get(layerKey) || []
    this.visibility.setLayerVisible(layerKey, true)
    this.visibility.setIsolated(members.map((m) => m.organ_id))
    this._syncSceneVisuals()
    const box = this._computeVisibleBox()
    if (!box.isEmpty()) this.cameraController.fitBox(box, { padding: 1.25 })
  }

  isolateSelection() {
    if (this.selection.selectedIds.size === 0) return
    this.visibility.setIsolated([...this.selection.selectedIds])
    this._syncSceneVisuals()
    const box = this._computeVisibleBox()
    if (!box.isEmpty()) this.cameraController.focusBox(box)
  }

  hideSelected() {
    for (const id of this.selection.selectedIds) this.visibility.hideOrgan(id)
    this.selection.clearSelection()
    this._syncSceneVisuals()
  }

  toggleOrganHidden(organId) {
    this.visibility.toggleOrganHidden(organId)
    this._syncSceneVisuals()
  }

  setDimUnselected(enabled) {
    this.visibility.setDimUnselected(enabled)
    this.visibility.apply(this.records, this.selection.selectedIds, this.selection.hoveredId)
    this._emitState()
  }

  restoreAll() {
    this.visibility.restoreAll()
    this.explode.reset(this.records)
    this._syncSceneVisuals()
    this.callbacks.onExplodeChange?.(0)
    this._emitRowLabels(true)
  }

  // ---- Selection & focus API ----

  async selectAndFocusOrgan(organId, options = {}) {
    const { focus = true, additive = false } = options
    if (!this.manifest) return null
    const organ = this.manifest.byOrganId.get(organId)
    if (!organ) return null

    if (!this.visibility.isLayerVisible(organ.layerKey) || !this.systems.isLayerLoaded(organ.layerKey)) {
      this.visibility.setLayerVisible(organ.layerKey, true)
      await this._loadAndMountLayers([organ.layerKey], this._atlasToken)
    }

    this.visibility.showOrgan(organId)
    if (this.visibility.isolatedOrganIds && !this.visibility.isolatedOrganIds.has(organId)) {
      this.visibility.clearIsolation()
    }

    if (additive) this.selection.toggleSelection(organId)
    else this.selection.setSelection([organId])

    const rec = this.recordsById.get(organId)
    if (focus && rec) {
      this.cameraController.focusBox(rec.currentWorldBox, {
        boundsForLimits: this._computeVisibleBox(),
      })
    }
    return rec || null
  }

  clearSelection() {
    this.selection.clearSelection()
  }

  // ---- Camera API ----

  setView(view) {
    const box = this._computeVisibleBox()
    this.cameraController.setView(view, box.isEmpty() ? this._computeOverallHomeBox() : box)
  }

  fitAll() {
    const box = this._computeVisibleBox()
    const isRowPlate = this.explode.rowLayoutEnabled && this.explode.factor >= 0.72
    this.cameraController.fitBox(box.isEmpty() ? this._computeOverallHomeBox() : box, {
      direction: isRowPlate ? this.cameraController.getViewDirection('anterior') : null,
      padding: isRowPlate ? 1.32 : 1.44,
      verticalShift: isRowPlate ? -0.02 : -0.06,
    })
  }

  resetCamera() {
    const box = this._computeVisibleBox()
    this.cameraController.resetView(box.isEmpty() ? this._computeOverallHomeBox() : box)
  }

  zoom(dir) {
    this.cameraController.zoomStep(dir)
  }

  setPanMode(enabled) {
    this.cameraController.setPanMode(enabled)
  }

  // ---- Exploded view API ----

  _morphExplodeChange(applyChange, duration = 560, refit = true, targetFactor = null) {
    const startFactor = this.explode.factor
    const snap = startFactor > 0.0001 ? this.explode.snapshotCurrentOffsets(this.records) : null
    applyChange()
    if (startFactor <= 0.0001 && targetFactor === null) {
      this._emitState()
      this._emitRowLabels(true)
      return
    }
    const endFactor = targetFactor === null ? startFactor : targetFactor
    this.explode.morphFromSnapshot(snap, this.records, this.selection.selectedIds, {
      duration,
      startFactor,
      targetFactor: endFactor,
      onUpdate: (val) => {
        this.callbacks.onExplodeChange?.(val)
        this._emitRowLabels(false)
      },
      onComplete: (val) => {
        this.callbacks.onExplodeChange?.(val)
        this._refreshCameraLimits()
        this._emitState()
        this._emitRowLabels(true)
        if (refit) this.fitAll()
      },
    })
    this._refreshCameraLimits()
    this._emitState()
    this._emitRowLabels(true)
  }

  setExplodeScope(scope, scopeKey = '') {
    if (this.explode.scope === scope && this.explode.scopeKey === scopeKey) return
    this._morphExplodeChange(() => this.explode.setScope(scope, scopeKey), 520, true)
  }

  setExplodeMode(mode) {
    const next = mode === 'radial' ? 'radial' : 'layered'
    if (this.explode.mode === next) return
    this._morphExplodeChange(() => this.explode.setMode(next), 520, false)
  }

  setExplodeFactor(factor) {
    const prevStatsPresent = Boolean(this.explode.getRowStats())
    const prevBand = this.explode.factor >= 0.72
    this.explode.setFactor(factor, this.records, this.selection.selectedIds, (val) => {
      this.callbacks.onExplodeChange?.(val)
    })
    const nextStatsPresent = Boolean(this.explode.getRowStats())
    const nextBand = this.explode.factor >= 0.72
    if (this.explode.factor > 0.0001 && (prevStatsPresent !== nextStatsPresent || prevBand !== nextBand || this.explode.factor >= 0.7)) {
      this._refreshCameraLimits()
    }
    if (prevStatsPresent !== nextStatsPresent || prevBand !== nextBand || this.explode.factor === 0 || this.explode.factor === 1) {
      this._emitState()
    }
    this._emitRowLabels(true)
  }

  animateExplodeTo(target, options = {}) {
    const { refit = true } = options
    const duration = this.explode.rowLayoutEnabled ? 820 : 580
    this.explode.animateTo(target, this.records, this.selection.selectedIds, {
      duration,
      onUpdate: (val) => {
        this.callbacks.onExplodeChange?.(val)
        if (val >= 0.7) this._refreshCameraLimits()
        this._emitRowLabels(false)
      },
      onComplete: (val) => {
        this.callbacks.onExplodeChange?.(val)
        this._refreshCameraLimits()
        this._emitState()
        this._emitRowLabels(true)
        if (refit) this.fitAll()
      },
    })
  }

  /** Smoothly transitions to 100% organized Row Layout from any current pose. */
  animateToRowLayout() {
    if (this.explode.rowLayoutEnabled) {
      this.animateExplodeTo(1)
      return
    }
    if (this.explode.factor <= 0.0001) {
      this.explode.setRowLayoutEnabled(true)
      this._emitState()
      this.animateExplodeTo(1)
      return
    }
    this._morphExplodeChange(() => this.explode.setRowLayoutEnabled(true), 680, true, 1)
  }

  /** Smoothly transitions to 100% normal exploded pose (Row Layout OFF). */
  animateToMaxExplode() {
    if (!this.explode.rowLayoutEnabled) {
      this.animateExplodeTo(1)
      return
    }
    if (this.explode.factor <= 0.0001) {
      this.explode.setRowLayoutEnabled(false)
      this._emitState()
      this.animateExplodeTo(1)
      return
    }
    this._morphExplodeChange(() => this.explode.setRowLayoutEnabled(false), 640, true, 1)
  }

  setRowLayoutEnabled(enabled) {
    const next = Boolean(enabled)
    if (this.explode.rowLayoutEnabled === next) return
    this._morphExplodeChange(() => this.explode.setRowLayoutEnabled(next), 620, true)
  }

  setRowGroupBy(groupBy) {
    const valid = ['system', 'region', 'category', 'hierarchy'].includes(groupBy) ? groupBy : 'system'
    if (this.explode.rowGroupBy === valid) return
    if (!this.explode.rowLayoutEnabled) {
      this.explode.setRowGroupBy(valid)
      this._emitState()
      return
    }
    this._morphExplodeChange(() => this.explode.setRowGroupBy(valid), 600, this.explode.factor >= 0.72)
  }

  setRowDirection(direction) {
    const next = direction === 'vertical' ? 'vertical' : 'horizontal'
    if (this.explode.rowDirection === next) return
    if (!this.explode.rowLayoutEnabled) {
      this.explode.setRowDirection(next)
      this._emitState()
      return
    }
    this._morphExplodeChange(() => this.explode.setRowDirection(next), 600, this.explode.factor >= 0.72)
  }

  setRowSpacing(spacing) {
    this.explode.setRowSpacing(spacing)
    if (this.explode.rowLayoutEnabled && this.explode.factor > 0) {
      this.explode.apply(this.records, this.selection.selectedIds)
      this._refreshCameraLimits()
    }
    this._emitState()
    this._emitRowLabels(true)
  }

  setItemSpacing(spacing) {
    this.explode.setItemSpacing(spacing)
    if (this.explode.rowLayoutEnabled && this.explode.factor > 0) {
      this.explode.apply(this.records, this.selection.selectedIds)
      this._refreshCameraLimits()
    }
    this._emitState()
    this._emitRowLabels(true)
  }

  setShowRowLabels(show) {
    this.explode.setShowRowLabels(show)
    this._emitState()
    this._emitRowLabels(true)
  }

  resetExplode() {
    this.explode.resetExplode(this.records)
    this.callbacks.onExplodeChange?.(0)
    this._emitState()
    this._emitRowLabels(true)
    this.resetCamera()
  }

  assembleAll() {
    if (this.explode.factor <= 0.0001 && !this.explode.isMorphing()) return
    if (this.explode.isMorphing()) {
      this._morphExplodeChange(() => {}, 640, true, 0)
      return
    }
    this.animateExplodeTo(0)
  }

  _emitRowLabels(force = false) {
    if (!this.callbacks.onRowLabels || !this.host) return
    const groups = this.explode.getRowGroups()
    if (!groups || groups.length === 0) {
      if (this._lastRowLabelSig !== '') {
        this._lastRowLabelSig = ''
        this.callbacks.onRowLabels([])
      }
      return
    }

    const { width, height } = this.host.getBoundingClientRect()
    if (!width || !height) return

    const opacity = Math.min(1, Math.max(0, (this.explode.factor - 0.72) / 0.14))
    const projected = []
    const occupied = []

    // Prioritize larger groups during decluttering so major anatomical rows stay labeled when zoomed out
    const orderedGroups = groups.length > 8
      ? [...groups].sort((a, b) => b.count - a.count)
      : groups

    for (const group of orderedGroups) {
      this._scratchProj.set(group.labelAnchor[0], group.labelAnchor[1], group.labelAnchor[2])
      this._scratchProj.project(this.camera)
      if (this._scratchProj.z < -1 || this._scratchProj.z > 1) continue

      const x = (this._scratchProj.x * 0.5 + 0.5) * width
      const y = (-this._scratchProj.y * 0.5 + 0.5) * height
      if (x < -40 || x > width + 40 || y < 12 || y > height - 96) continue

      const overlaps = occupied.some(
        (box) => Math.abs(box.x - x) < 124 && Math.abs(box.y - y) < 24,
      )
      if (overlaps && groups.length > 8) continue

      occupied.push({ x, y })
      projected.push({
        key: group.key,
        label: group.label,
        count: group.count,
        isFlatCollection: group.isFlatCollection,
        maxPathDepth: group.maxPathDepth,
        x: Math.round(x),
        y: Math.round(y),
        opacity: Number(opacity.toFixed(2)),
      })
    }

    const sig = projected.map((p) => `${p.key}:${p.x},${p.y},${p.opacity}`).join('|')
    if (force || sig !== this._lastRowLabelSig) {
      this._lastRowLabelSig = sig
      this.callbacks.onRowLabels(projected)
    }
  }

  // ---- Telemetry & state emission ----

  getTelemetry() {
    let loadedTris = 0
    let visibleMeshes = 0
    for (const r of this.records) {
      if (r.mesh.visible) {
        loadedTris += r.triangles
        visibleMeshes += 1
      }
    }
    return {
      fps: this._currentFps,
      drawCalls: this.renderer.info.render.calls,
      trianglesRendered: this.renderer.info.render.triangles,
      loadedOrgans: this.records.length,
      visibleOrgans: visibleMeshes,
      visibleTriangles: loadedTris,
      cachedGlbs: this.loader.getCachedFileCount(),
      leftSign: this.cameraController.leftSign,
      geometriesInGpu: this.renderer.info.memory.geometries,
    }
  }

  _emitState() {
    if (this._disposed) return
    const selectedIds = [...this.selection.selectedIds]
    const primaryPlacement = selectedIds.length === 1 ? this.explode.getPlacement(selectedIds[0]) : null
    this.callbacks.onStateChange?.({
      layers: this.systems.getLayerSummaries(),
      loadedOrgans: this.records.length,
      totalOrgans: this.manifest?.totalOrgans || 0,
      selectedIds,
      hiddenCount: this.visibility.hiddenOrganIds.size,
      isIsolated: this.visibility.isolatedOrganIds !== null,
      dimUnselected: this.visibility.dimUnselected,
      highlightedLayer: this.visibility.highlightedLayer,
      explodeScope: this.explode.scope,
      explodeScopeKey: this.explode.scopeKey,
      explodeMode: this.explode.mode,
      explodeFactor: this.explode.factor,
      explodeStage: this.explode.getStage(),
      rowLayoutEnabled: this.explode.rowLayoutEnabled,
      rowGroupBy: this.explode.rowGroupBy,
      rowDirection: this.explode.rowDirection,
      rowSpacing: this.explode.rowSpacing,
      itemSpacing: this.explode.itemSpacing,
      showRowLabels: this.explode.showRowLabels,
      rowStats: this.explode.getRowStats(),
      rowBounds: this.explode.getRowBounds(),
      selectedRowPlacement: primaryPlacement,
      leftSign: this.cameraController.leftSign,
    })
  }

  _tick(now) {
    if (this._disposed) return
    const deltaMs = now - this._lastFrameTime
    this._lastFrameTime = now

    this.animation.step(deltaMs)
    const hoverChanged = this.selection.processPendingHover()
    if (hoverChanged) {
      this.visibility.apply(this.records, this.selection.selectedIds, this.selection.hoveredId)
    }

    this.cameraController.update()
    this.renderer.render(this.scene, this.camera)
    this._emitRowLabels(false)

    // Low-frequency telemetry update (~2 Hz) — zero per-frame Vue reactivity churn
    this._fpsFrames += 1
    this._fpsElapsed += deltaMs
    this._statsTimer += deltaMs
    if (this._statsTimer >= 550) {
      this._currentFps = this._fpsElapsed > 0 ? Math.round((this._fpsFrames * 1000) / this._fpsElapsed) : 0
      this._fpsFrames = 0
      this._fpsElapsed = 0
      this._statsTimer = 0
      this.callbacks.onTelemetry?.(this.getTelemetry())
    }

    this._rafId = requestAnimationFrame((t) => this._tick(t))
  }

  dispose() {
    this._disposed = true
    this._atlasToken += 1
    cancelAnimationFrame(this._rafId)
    this._resizeObserver.disconnect()
    this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost)
    this.renderer.domElement.removeEventListener('webglcontextrestored', this._onContextRestored)
    this.animation.dispose()
    this.selection.dispose()
    this.cameraController.dispose()
    this.loader.disposeAll(this.atlasRoot)
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
