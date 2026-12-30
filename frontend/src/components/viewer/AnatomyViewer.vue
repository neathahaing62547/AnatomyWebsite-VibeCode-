<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { anatomyByKey, explodedSystemFor, explodedSystems } from '../openAnatomyCatalog.js'

const props = defineProps({
  activeRow: { type: String, default: '' },
  systemProgress: { type: Object, default: () => ({}) },
  hidden: Boolean,
  hiddenRows: { type: Object, default: () => ({}) },
  hiddenStructures: { type: Object, default: () => ({}) },
  panMode: Boolean,
  modelUrl: { type: String, required: true },
  selectedId: { type: String, default: '' },
  sex: { type: String, default: 'male' },
})
const emit = defineEmits(['select', 'error', 'loaded'])
const host = ref(null)
const viewerStatus = ref('loading')
const loadProgress = ref(0)
const layoutRows = ref([])
const labelElements = new Map()
let renderer
let scene
let camera
let controls
let animationFrame
let resizeObserver
let modelRoot
let loadToken = 0
let highlightedKey = ''
let pointerStart
let lastFrameTime = 0
let assembledBounds = null
let explodedBounds = null
let cameraGoalPosition = null
let cameraGoalTarget = null
let cameraTransitionRate = 7.5
const meshes = []
const parts = []
const partsByKey = new Map()
const noRaycast = () => {}
const explodedScale = 2.6
const scratchBox = new THREE.Box3()
const scratchVector = new THREE.Vector3()

function eachMaterial(mesh, callback) {
  for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) callback(material)
}

function setLabelElement(key, element) {
  if (element) labelElements.set(key, element)
  else labelElements.delete(key)
}

function updateVisibility() {
  for (const part of parts) {
    part.mesh.visible = !props.hidden && !props.hiddenRows[part.rowKey] && !props.hiddenStructures[part.structure.key] && (!props.activeRow || part.rowKey === props.activeRow)
  }
}

function setPanMode(enabled) {
  if (!controls) return
  controls.mouseButtons.LEFT = enabled ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE
  controls.touches.ONE = enabled ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE
}

function setHighlighted(key) {
  if (highlightedKey) {
    for (const part of partsByKey.get(highlightedKey) ?? []) {
      eachMaterial(part.mesh, (material) => {
        if (material.emissive) {
          material.emissive.set(0x000000)
          material.emissiveIntensity = 0
        }
      })
    }
  }
  highlightedKey = key || ''
  if (highlightedKey) {
    for (const part of partsByKey.get(highlightedKey) ?? []) {
      eachMaterial(part.mesh, (material) => {
        if (material.emissive) {
          material.emissive.set('#3f80d8')
          material.emissiveIntensity = 0.24
        }
      })
    }
  }
}

function disposeModel(root) {
  root?.traverse((object) => {
    if (!object.isMesh) return
    object.geometry?.dispose()
    eachMaterial(object, (material) => material.dispose())
  })
}

function restoreOriginalParent(part) {
  if (part.mesh.parent !== part.originalParent) part.originalParent.attach(part.mesh)
  part.mesh.position.copy(part.originalPosition)
  part.mesh.quaternion.copy(part.originalQuaternion)
  part.mesh.scale.copy(part.originalScale)
  part.mesh.updateMatrix()
}

function clearModel() {
  loadToken += 1
  if (modelRoot) {
    scene?.remove(modelRoot)
    disposeModel(modelRoot)
    modelRoot = null
  }
  meshes.length = 0
  parts.length = 0
  partsByKey.clear()
  labelElements.clear()
  layoutRows.value = []
  highlightedKey = ''
  explodedBounds = null
  assembledBounds = null
}

function addStructureMaterial(mesh, structure) {
  if (structure.system === 'skin') {
    mesh.userData.skinRaycast = mesh.raycast
    mesh.raycast = noRaycast
  }
  mesh.material = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((material) => {
    const next = material.clone()
    next.color.set(structure.color || '#c96f5d')
    const opacity = { skin: 0.13, skeleton: 0.58, muscles: 0.84, joints: 1, organs: 1, vessels: 1, nerves: 1 }[structure.system]
    if (opacity < 1) {
      next.transparent = true
      next.opacity = opacity
      next.depthWrite = false
    }
    return next
  })
  if (mesh.material.length === 1) mesh.material = mesh.material[0]
}

function positionForProgress(part, progress) {
  let from
  let to
  let amount
  if (progress <= 0.25) {
    from = part.assembledPosition
    to = part.systemPosition
    amount = progress / 0.25
  } else if (progress <= 0.5) {
    from = part.systemPosition
    to = part.rowPosition
    amount = (progress - 0.25) / 0.25
  } else {
    from = part.rowPosition
    to = part.maxPosition
    amount = (progress - 0.5) / 0.5
  }
  const eased = amount * amount * (3 - 2 * amount)
  return from.clone().lerp(to, eased)
}

function setPartProgress(part, progress) {
  if (progress <= 0.0005) {
    restoreOriginalParent(part)
    if (part.structure.system === 'skin') part.mesh.raycast = noRaycast
    return
  }
  if (part.mesh.parent !== modelRoot) modelRoot.attach(part.mesh)
  part.mesh.position.copy(positionForProgress(part, progress))
  part.mesh.scale.copy(part.assembledScale).multiplyScalar(1 + (explodedScale - 1) * progress)
  if (part.structure.system === 'skin') part.mesh.raycast = progress > 0.015 ? part.mesh.userData.skinRaycast : noRaycast
}

function hasExplodedParts() {
  return Object.values(props.systemProgress).some((value) => Number(value) > 0)
}

function updateLabelPositions() {
  if (!host.value || !camera) return
  const { width, height } = host.value.getBoundingClientRect()
  if (!width || !height) return
  for (const row of layoutRows.value) {
    const element = labelElements.get(row.key)
    if (!element) continue
    const progress = THREE.MathUtils.clamp(Number(props.systemProgress[row.key] || 0) / 100, 0, 1)
    if (progress < 0.2 || (props.activeRow && row.key !== props.activeRow)) {
      element.style.opacity = '0'
      continue
    }
    const position = row.labelPosition.clone().lerp(row.maxLabelPosition, progress > 0.5 ? (progress - 0.5) / 0.5 : 0)
    position.applyMatrix4(modelRoot.matrixWorld).project(camera)
    const x = (position.x * 0.5 + 0.5) * width
    const y = (-position.y * 0.5 + 0.5) * height
    const labelWidth = element.offsetWidth || 150
    const labelHeight = element.offsetHeight || 44
    const onScreen = position.z >= -1 && position.z <= 1 && y > -labelHeight / 2 && y < height + labelHeight / 2
    const visibleX = THREE.MathUtils.clamp(x, labelWidth + 12, Math.max(labelWidth + 12, width - 12))
    const visibleY = THREE.MathUtils.clamp(y, labelHeight / 2 + 10, Math.max(labelHeight / 2 + 10, height - labelHeight / 2 - 10))
    element.style.left = `${visibleX}px`
    element.style.top = `${visibleY}px`
    element.style.opacity = onScreen ? '1' : '0'
  }
}

function fitBox(box, padding = 1.16, verticalOffset = 0) {
  if (!camera || !controls || !box || box.isEmpty()) return
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  center.y += size.y * verticalOffset
  const hostWidth = host.value?.clientWidth || 1
  const hostHeight = host.value?.clientHeight || 1
  const aspect = hostWidth / hostHeight
  const verticalFov = THREE.MathUtils.degToRad(camera.fov)
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect)
  const distance = Math.max(
    (size.y / 2) / Math.tan(verticalFov / 2),
    (size.x / 2) / Math.tan(horizontalFov / 2),
    size.z * 1.5,
  ) * padding
  cameraGoalTarget = center.clone()
  cameraGoalPosition = center.clone().add(new THREE.Vector3(0, Math.max(size.y * 0.015, 0.02), distance))
  controls.minDistance = Math.max(distance * 0.025, 0.25)
  controls.maxDistance = Math.max(distance * 5, 12)
  camera.far = Math.max(distance * 12, 50)
  camera.updateProjectionMatrix()
}

function fitAll() {
  if (!hasExplodedParts()) {
    fitBox(assembledBounds, 1.28)
    return
  }

  const currentBounds = new THREE.Box3().makeEmpty()
  for (const part of parts) {
    const progress = THREE.MathUtils.clamp(Number(props.systemProgress[part.rowKey] || 0) / 100, 0, 1)
    const position = positionForProgress(part, progress)
    const center = part.originalCenter.clone().add(position.sub(part.assembledPosition))
    const half = part.boundsSize.clone().multiplyScalar((1 + (explodedScale - 1) * progress) * 0.5)
    currentBounds.expandByPoint(center.clone().sub(half))
    currentBounds.expandByPoint(center.clone().add(half))
  }
  for (const row of layoutRows.value) {
    const progress = THREE.MathUtils.clamp(Number(props.systemProgress[row.key] || 0) / 100, 0, 1)
    if (progress < 0.2) continue
    const labelPosition = row.labelPosition.clone().lerp(row.maxLabelPosition, progress > 0.5 ? (progress - 0.5) / 0.5 : 0)
    currentBounds.expandByPoint(labelPosition.clone().add(new THREE.Vector3(-4.1, -0.42, 0)))
    currentBounds.expandByPoint(labelPosition.clone().add(new THREE.Vector3(0.85, 0.42, 0)))
  }
  fitBox(currentBounds.isEmpty() ? assembledBounds : currentBounds, 1.5, -0.08)
}

function focusStructure(key) {
  const candidates = partsByKey.get(key)
  if (!candidates?.length || !camera || !controls) return
  const visibleParts = candidates.filter((part) => part.mesh.visible)
  if (!visibleParts.length) return
  const bounds = new THREE.Box3()
  for (const part of visibleParts) bounds.expandByObject(part.mesh)
  const center = bounds.getCenter(new THREE.Vector3())
  const size = bounds.getSize(new THREE.Vector3())
  const currentOffset = camera.position.clone().sub(controls.target)
  const direction = currentOffset.lengthSq() > 0 ? currentOffset.normalize() : new THREE.Vector3(0, 0, 1)
  controls.minDistance = Math.max(size.length() * 0.35, 0.08)
  const distance = Math.max(size.length() * 1.8, 0.3)
  cameraGoalTarget = center
  cameraGoalPosition = center.clone().add(direction.multiplyScalar(distance))
}

function focusSystem(key, progressPercent) {
  const rowParts = parts.filter((part) => part.rowKey === key)
  if (!rowParts.length) return
  const progress = THREE.MathUtils.clamp(Number(progressPercent) / 100, 0, 1)
  const bounds = new THREE.Box3().makeEmpty()
  for (const part of rowParts) {
    const position = positionForProgress(part, progress)
    const center = part.originalCenter.clone().add(position.sub(part.assembledPosition))
    const half = part.boundsSize.clone().multiplyScalar((1 + (explodedScale - 1) * progress) * 0.5)
    bounds.expandByPoint(center.clone().sub(half))
    bounds.expandByPoint(center.clone().add(half))
  }
  fitBox(bounds, 0.92)
}

function buildExplodedLayout() {
  const recordsByRow = new Map()
  for (const part of parts) {
    const row = explodedSystemFor(part.structure)
    if (!row) continue
    part.rowKey = row.key
    const group = recordsByRow.get(row.key) ?? []
    group.push(part)
    recordsByRow.set(row.key, group)
  }

  const activeRows = explodedSystems
    .map((system) => ({ ...system, parts: recordsByRow.get(system.key) ?? [] }))
    .filter((system) => system.parts.length > 0)
  const itemGap = 0.32
  const laneGap = 0.38
  const rowGap = 0.6
  const rowLayouts = activeRows.map((row) => {
    const ordered = [...row.parts].sort((a, b) => a.structure.label.localeCompare(b.structure.label))
    const columns = Math.min(24, Math.max(1, Math.ceil(ordered.length / 2)))
    const laneCount = Math.ceil(ordered.length / columns)
    const widths = ordered.map((part) => Math.max(part.boundsSize.x, part.boundsSize.z, 0.14) * explodedScale)
    const columnWidths = Array(columns).fill(0)
    widths.forEach((width, index) => {
      const column = index % columns
      columnWidths[column] = Math.max(columnWidths[column], width)
    })
    const laneHeight = Math.max(1, ...ordered.map((part) => part.boundsSize.y * explodedScale)) + laneGap
    const rowHeight = laneCount * laneHeight
    const rowWidth = columnWidths.reduce((sum, width) => sum + width, 0) + itemGap * Math.max(columns - 1, 0)
    return { row, ordered, columns, laneCount, widths, columnWidths, laneHeight, rowHeight, rowWidth }
  })
  const totalHeight = rowLayouts.reduce((sum, layout) => sum + layout.rowHeight, 0) + rowGap * Math.max(rowLayouts.length - 1, 0)
  let cursorY = totalHeight / 2
  const fullBounds = new THREE.Box3().makeEmpty()
  const labelRows = []

  rowLayouts.forEach(({ row, ordered, columns, laneCount, widths, columnWidths, laneHeight, rowHeight, rowWidth }) => {
    const rowY = cursorY - rowHeight / 2
    cursorY -= rowHeight + rowGap
    const columnCenters = []
    let cursorX = -rowWidth / 2
    for (const columnWidth of columnWidths) {
      columnCenters.push(cursorX + columnWidth / 2)
      cursorX += columnWidth + itemGap
    }

    ordered.forEach((part, index) => {
      const column = index % columns
      const lane = Math.floor(index / columns)
      const laneY = rowY + (laneCount - 1) * laneHeight / 2 - lane * laneHeight
      const targetCenter = new THREE.Vector3(columnCenters[column], laneY, 0)
      const centerDelta = targetCenter.clone().sub(part.originalCenter)
      part.systemPosition = part.assembledPosition.clone().add(new THREE.Vector3(0, rowY - part.originalCenter.y, 0))
      part.rowPosition = part.assembledPosition.clone().add(centerDelta)
      const expandedCenter = new THREE.Vector3(targetCenter.x * 1.18, targetCenter.y * 1.1, targetCenter.z)
      part.maxPosition = part.assembledPosition.clone().add(expandedCenter.sub(part.originalCenter))

      for (const destination of [targetCenter, expandedCenter]) {
        const half = part.boundsSize.clone().multiplyScalar(explodedScale * 0.5)
        fullBounds.expandByPoint(destination.clone().sub(half))
        fullBounds.expandByPoint(destination.clone().add(half))
      }
    })

    const labelPosition = new THREE.Vector3(-rowWidth / 2 - 0.72, rowY, 0)
    labelRows.push({
      key: row.key,
      label: row.label,
      count: row.parts.length,
      labelPosition,
      maxLabelPosition: new THREE.Vector3(labelPosition.x * 1.28, rowY * 1.16, 0),
    })
    fullBounds.expandByPoint(labelRows[labelRows.length - 1].maxLabelPosition.clone().add(new THREE.Vector3(-4.1, -0.42, 0)))
    fullBounds.expandByPoint(labelRows[labelRows.length - 1].maxLabelPosition.clone().add(new THREE.Vector3(0.85, 0.42, 0)))
  })

  explodedBounds = fullBounds
  layoutRows.value = labelRows
}

function addJointLandmarks() {
  const joints = new THREE.Group()
  joints.name = 'joints'
  const geometry = new THREE.SphereGeometry(0.024, 14, 10)
  for (const structure of Object.values(anatomyByKey)) {
    if (structure.system !== 'joints') continue
    const anchor = props.sex === 'female' ? structure.anchorFemale : structure.anchor
    if (!anchor) continue
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: structure.color,
      emissive: '#000000',
      roughness: 0.45,
    }))
    mesh.name = structure.key
    mesh.userData.objectId = structure.key
    mesh.position.set(...anchor)
    joints.add(mesh)
    meshes.push(mesh)
  }
  modelRoot.add(joints)
}

function recordStructures() {
  modelRoot.updateMatrixWorld(true)
  const namedMeshes = meshes.filter((mesh) => mesh.userData.objectId && anatomyByKey[mesh.userData.objectId])
  for (const mesh of namedMeshes) {
    const structure = anatomyByKey[mesh.userData.objectId]
    const originalParent = mesh.parent
    const originalPosition = mesh.position.clone()
    const originalQuaternion = mesh.quaternion.clone()
    const originalScale = mesh.scale.clone()
    scratchBox.setFromObject(mesh)
    const originalWorldCenter = scratchBox.getCenter(new THREE.Vector3())
    const boundsSize = scratchBox.getSize(new THREE.Vector3())
    const originalCenter = modelRoot.worldToLocal(originalWorldCenter)
    modelRoot.attach(mesh)
    mesh.userData.sourceSystem = structure.system
    mesh.userData.row = explodedSystemFor(structure)?.key ?? ''
    const assembledScale = mesh.scale.clone()
    const part = {
      mesh,
      structure,
      originalParent,
      originalPosition,
      originalQuaternion,
      originalScale,
      assembledScale,
      originalCenter,
      assembledPosition: mesh.position.clone(),
      boundsSize,
      systemPosition: mesh.position.clone(),
      rowPosition: mesh.position.clone(),
      maxPosition: mesh.position.clone(),
    }
    parts.push(part)
    part.progressCurrent = 0
    const group = partsByKey.get(structure.key) ?? []
    group.push(part)
    partsByKey.set(structure.key, group)
  }
  modelRoot.updateMatrixWorld(true)
  meshes.length = 0
  meshes.push(...parts.map((part) => part.mesh))
  for (const part of parts) restoreOriginalParent(part)
  modelRoot.updateMatrixWorld(true)
}

async function loadModel() {
  if (!scene || !props.modelUrl) return
  clearModel()
  const token = loadToken
  loadProgress.value = 0
  viewerStatus.value = 'loading'
  try {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const gltf = await loader.loadAsync(props.modelUrl, (event) => {
      if (!event.lengthComputable) return
      loadProgress.value = Math.round((event.loaded / event.total) * 100)
    })
    if (token !== loadToken || !scene) {
      disposeModel(gltf.scene)
      return
    }

    modelRoot = gltf.scene
    modelRoot.traverse((object) => {
      if (!object.isMesh) return
      let owner = object
      while (owner && !anatomyByKey[owner.name]) owner = owner.parent
      if (!owner) return
      const structure = anatomyByKey[owner.name]
      object.userData.objectId = structure.key
      addStructureMaterial(object, structure)
      meshes.push(object)
    })
    addJointLandmarks()
    scene.add(modelRoot)
    recordStructures()
    buildExplodedLayout()

    assembledBounds = new THREE.Box3().setFromObject(modelRoot)
    const size = assembledBounds.getSize(new THREE.Vector3())
    const center = assembledBounds.getCenter(new THREE.Vector3())
    const distance = Math.max(size.x, size.y, size.z) * 1.7
    camera.position.set(center.x, center.y + size.y * 0.06, center.z + distance)
    controls.target.copy(center)
    controls.update()
    cameraGoalPosition = camera.position.clone()
    cameraGoalTarget = controls.target.clone()
    updateVisibility()
    setHighlighted(props.selectedId)
    viewerStatus.value = 'ready'
    if (hasExplodedParts()) fitAll()
    emit('loaded')
  } catch (error) {
    if (token !== loadToken) return
    viewerStatus.value = 'error'
    emit('error', error)
  }
}

function animate(now) {
  const delta = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.05) : 1 / 60
  lastFrameTime = now
  const blend = 1 - Math.exp(-7.5 * delta)
  const cameraBlend = 1 - Math.exp(-cameraTransitionRate * delta)

  if (viewerStatus.value === 'ready') {
    for (const part of parts) {
      const target = THREE.MathUtils.clamp(Number(props.systemProgress[part.rowKey] || 0) / 100, 0, 1)
      part.progressCurrent += (target - part.progressCurrent) * blend
      if (Math.abs(target - part.progressCurrent) < 0.0005) part.progressCurrent = target
      setPartProgress(part, part.progressCurrent)
    }
    modelRoot.updateMatrixWorld(true)
    if (cameraGoalPosition && cameraGoalTarget) {
      camera.position.lerp(cameraGoalPosition, cameraBlend)
      controls.target.lerp(cameraGoalTarget, cameraBlend)
      if (camera.position.distanceToSquared(cameraGoalPosition) < 0.000001 && controls.target.distanceToSquared(cameraGoalTarget) < 0.000001) {
        camera.position.copy(cameraGoalPosition)
        controls.target.copy(cameraGoalTarget)
        cameraGoalPosition = null
        cameraGoalTarget = null
        cameraTransitionRate = 7.5
      }
    }
    updateLabelPositions()
  }
  controls?.update()
  if (renderer && scene && camera) renderer.render(scene, camera)
  animationFrame = requestAnimationFrame(animate)
}

onMounted(() => {
  THREE.Cache.enabled = true
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(34, 1, 0.01, 100)
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  host.value.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.075
  controls.enablePan = true
  controls.target.set(0, 0.9, 0)
  setPanMode(props.panMode)
  controls.addEventListener('start', () => {
    cameraGoalPosition = null
    cameraGoalTarget = null
    cameraTransitionRate = 7.5
  })

  scene.add(new THREE.HemisphereLight(0xffffff, 0x9ca9ba, 2.1))
  const key = new THREE.DirectionalLight(0xffffff, 2.4)
  key.position.set(3, 5, 4)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xdbe8ff, 1.1)
  fill.position.set(-4, 2, -3)
  scene.add(fill)

  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const canvas = renderer.domElement
  const isVisible = (object) => {
    let current = object
    while (current && current !== scene) {
      if (!current.visible) return false
      current = current.parent
    }
    return true
  }
  canvas.addEventListener('pointerdown', (event) => { pointerStart = { x: event.clientX, y: event.clientY } })
  canvas.addEventListener('pointerup', (event) => {
    const start = pointerStart
    pointerStart = null
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return
    const rect = canvas.getBoundingClientRect()
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
    const hit = raycaster.intersectObjects(meshes, false).find((item) => isVisible(item.object))
    if (hit) emit('select', hit.object.userData.objectId)
  })
  resizeObserver = new ResizeObserver(() => {
    const { width, height } = host.value.getBoundingClientRect()
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  })
  resizeObserver.observe(host.value)
  animate(performance.now())
  loadModel()
})

watch(() => props.modelUrl, loadModel)
watch(() => props.sex, loadModel)
watch(() => props.activeRow, updateVisibility)
watch(() => props.hidden, updateVisibility)
watch(() => ({ ...props.hiddenRows }), updateVisibility, { deep: true })
watch(() => ({ ...props.hiddenStructures }), updateVisibility, { deep: true })
watch(() => props.panMode, setPanMode)
watch(() => props.selectedId, setHighlighted)

onBeforeUnmount(() => {
  clearModel()
  cancelAnimationFrame(animationFrame)
  resizeObserver?.disconnect()
  controls?.dispose()
  renderer?.dispose()
  renderer?.domElement.remove()
})

function resetView() {
  fitBox(assembledBounds, 1.35)
}

function zoom(direction) {
  if (!camera || !controls) return
  const offset = camera.position.clone().sub(controls.target)
  offset.multiplyScalar(direction > 0 ? 0.82 : 1.22)
  const distance = THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance)
  cameraGoalTarget = controls.target.clone()
  cameraGoalPosition = controls.target.clone().add(offset.setLength(distance))
}

function setView(view) {
  if (!camera || !controls || !['front', 'back'].includes(view)) return
  const target = controls.target.clone()
  const currentOffset = camera.position.clone().sub(target)
  const distance = Math.max(currentOffset.length(), controls.minDistance || 0.1)
  const vertical = THREE.MathUtils.clamp(currentOffset.y, -distance * 0.8, distance * 0.8)
  const horizontal = Math.sqrt(Math.max(distance * distance - vertical * vertical, 0.01))
  const direction = view === 'front' ? 1 : -1
  cameraGoalTarget = target
  cameraGoalPosition = target.clone().add(new THREE.Vector3(0, vertical, direction * horizontal))
  cameraTransitionRate = 34
}

defineExpose({ fitAll, focusStructure, focusSystem, resetView, setView, zoom })
</script>

<template>
  <div ref="host" class="three-host" :class="{ 'viewer-loading': viewerStatus === 'loading', 'pan-mode': panMode }">
    <div class="viewer-system-labels" aria-hidden="true">
      <span
        v-for="row in layoutRows"
        :key="row.key"
        :ref="(element) => setLabelElement(row.key, element)"
        class="viewer-system-label"
      >
        <strong>{{ row.label }}</strong><small>{{ row.count }} structures</small>
      </span>
    </div>
    <div v-if="viewerStatus === 'loading'" class="asset-state" role="status">
      <span class="asset-icon">3D</span>
      <strong>Loading anatomy model</strong>
      <small>{{ loadProgress ? `${loadProgress}% · ` : '' }}The selected model is loaded on demand and reused from browser cache.</small>
      <span class="asset-progress" aria-hidden="true"><i :style="{ width: `${loadProgress}%` }" /></span>
    </div>
    <div v-else-if="viewerStatus === 'error'" class="asset-state" role="alert">
      <span class="asset-icon">!</span>
      <strong>Could not load the anatomy model</strong>
      <small>Check that the local model files are available.</small>
    </div>
  </div>
</template>
