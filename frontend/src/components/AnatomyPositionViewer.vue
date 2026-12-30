<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { anatomyByKey } from './openAnatomyCatalog.js'

const props = defineProps({
  modelUrl: { type: String, required: true },
  structureIds: { type: Array, default: () => [] },
  highlightIds: { type: Array, default: () => [] },
  interactiveIds: { type: Array, default: () => [] },
  focusId: { type: String, default: '' },
  isolated: Boolean,
  ghostUnrelated: { type: Boolean, default: true },
})
const emit = defineEmits(['select', 'status'])
const host = ref(null)
const status = ref('loading')
let scene
let camera
let renderer
let controls
let root
let frameId
let resizeObserver
let pointerStart
let disposed = false
let loadToken = 0
const parts = []

function materialsOf(mesh) {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material]
}

function findOwner(object) {
  let current = object
  while (current && !anatomyByKey[current.name]) current = current.parent
  return current
}

function applyDisplayState() {
  const highlightKeys = props.highlightIds.length ? props.highlightIds : props.structureIds
  const selected = new Set(highlightKeys)
  for (const part of parts) {
    const active = selected.has(part.key)
    part.mesh.visible = !props.isolated || active
    part.materials.forEach((material, index) => {
      const original = part.originals[index]
      const ghosted = props.ghostUnrelated && !active
      material.opacity = ghosted ? Math.min(original.opacity, 0.16) : original.opacity
      material.transparent = ghosted ? true : original.transparent
      material.depthWrite = ghosted ? false : original.depthWrite
      if (material.emissive) {
        material.emissive.copy(original.emissive)
        if (active) material.emissive.lerp(new THREE.Color('#3583ec'), 0.68)
        material.emissiveIntensity = active ? Math.max(original.emissiveIntensity, 0.55) : original.emissiveIntensity
      }
      material.needsUpdate = true
    })
  }
}

function boundsFor(keys) {
  const box = new THREE.Box3().makeEmpty()
  for (const part of parts) {
    if (!keys.includes(part.key)) continue
    box.expandByObject(part.mesh)
  }
  return box
}

function frameSelection() {
  if (!root || !controls || !camera) return
  root.updateMatrixWorld(true)
  const highlightKeys = props.highlightIds.length ? props.highlightIds : props.structureIds
  const selectedBox = props.focusId ? boundsFor([props.focusId]) : boundsFor(highlightKeys)
  const fullBox = new THREE.Box3().setFromObject(root)
  if (fullBox.isEmpty()) return
  const framingBox = props.isolated ? boundsFor(highlightKeys) : selectedBox
  const target = framingBox.isEmpty() ? fullBox.getCenter(new THREE.Vector3()) : framingBox.getCenter(new THREE.Vector3())
  const corners = [
    new THREE.Vector3(fullBox.min.x, fullBox.min.y, fullBox.min.z),
    new THREE.Vector3(fullBox.min.x, fullBox.min.y, fullBox.max.z),
    new THREE.Vector3(fullBox.min.x, fullBox.max.y, fullBox.min.z),
    new THREE.Vector3(fullBox.min.x, fullBox.max.y, fullBox.max.z),
    new THREE.Vector3(fullBox.max.x, fullBox.min.y, fullBox.min.z),
    new THREE.Vector3(fullBox.max.x, fullBox.min.y, fullBox.max.z),
    new THREE.Vector3(fullBox.max.x, fullBox.max.y, fullBox.min.z),
    new THREE.Vector3(fullBox.max.x, fullBox.max.y, fullBox.max.z),
  ]
  const radius = props.isolated && !framingBox.isEmpty()
    ? framingBox.getBoundingSphere(new THREE.Sphere()).radius * 1.8
    : Math.max(...corners.map((corner) => corner.distanceTo(target)))
  const verticalFov = THREE.MathUtils.degToRad(camera.fov)
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(camera.aspect, 0.1))
  const fovRadians = Math.min(verticalFov, horizontalFov)
  const distance = radius / Math.sin(fovRadians / 2) * 1.05
  const direction = new THREE.Vector3(0.12, 0.05, 1).normalize()
  controls.target.copy(target)
  camera.position.copy(target).addScaledVector(direction, Math.max(distance, 0.3))
  controls.minDistance = Math.max(radius * 0.12, 0.08)
  controls.maxDistance = Math.max(distance * 3, 2)
  controls.update()
}

function onCanvasClick(event) {
  if (!renderer || !host.value) return
  const bounds = renderer.domElement.getBoundingClientRect()
  const pointer = new THREE.Vector2(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
  )
  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(pointer, camera)
  const interactive = new Set(props.interactiveIds)
  const hit = raycaster.intersectObjects(parts.filter((part) => interactive.has(part.key)).map((part) => part.mesh), false)[0]
  if (hit?.object?.userData.structureKey) emit('select', hit.object.userData.structureKey)
}

function animate() {
  controls?.update()
  if (renderer && scene && camera) renderer.render(scene, camera)
  frameId = requestAnimationFrame(animate)
}

function clearLoadedModel() {
  if (!root) return
  scene?.remove(root)
  root.traverse((object) => {
    if (!object.isMesh) return
    object.geometry?.dispose()
    materialsOf(object).forEach((material) => material.dispose())
  })
  root = null
  parts.length = 0
}

function registerPart(mesh, structureKey) {
  mesh.userData.structureKey = structureKey
  const materials = materialsOf(mesh)
  mesh.material = materials.map((material) => material.clone())
  const clonedMaterials = materialsOf(mesh)
  parts.push({
    mesh,
    key: structureKey,
    materials: clonedMaterials,
    originals: clonedMaterials.map((material) => ({
      opacity: material.opacity,
      transparent: material.transparent,
      depthWrite: material.depthWrite,
      emissive: material.emissive?.clone() ?? new THREE.Color(0),
      emissiveIntensity: material.emissiveIntensity ?? 0,
    })),
  })
}

function addJointLandmarks(sex) {
  for (const structure of Object.values(anatomyByKey)) {
    if (structure.system !== 'joints') continue
    const anchor = sex === 'female' ? structure.anchorFemale : structure.anchor
    if (!anchor) continue
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 14, 10),
      new THREE.MeshStandardMaterial({ color: structure.color, emissive: '#000000', roughness: 0.45 }),
    )
    mesh.name = structure.key
    mesh.position.set(...anchor)
    root.add(mesh)
    registerPart(mesh, structure.key)
  }
}

async function loadModel() {
  if (!renderer || !props.modelUrl) return
  const token = ++loadToken
  clearLoadedModel()
  status.value = 'loading'
  emit('status', status.value)
  try {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(props.modelUrl)
    if (disposed || !renderer || token !== loadToken) {
      gltf.scene.traverse((object) => {
        if (!object.isMesh) return
        object.geometry?.dispose()
        materialsOf(object).forEach((material) => material.dispose())
      })
      return
    }
    root = gltf.scene
    root.traverse((object) => {
      if (!object.isMesh) return
      const owner = findOwner(object)
      const structureKey = owner?.name ?? ''
      registerPart(object, structureKey)
    })
    addJointLandmarks(props.modelUrl.includes('female') ? 'female' : 'male')
    scene.add(root)
    root.updateMatrixWorld(true)
    applyDisplayState()
    frameSelection()
    status.value = 'ready'
    emit('loaded', [...new Set(parts.map((part) => part.key).filter(Boolean))])
  } catch (error) {
    if (disposed || token !== loadToken) return
    console.error('Could not load local anatomy model in image detail popup.', error)
    status.value = 'error'
  }
  emit('status', status.value)
}

onMounted(() => {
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
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9ca9ba, 2.1))
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4)
  keyLight.position.set(3, 5, 4)
  scene.add(keyLight)
  const fillLight = new THREE.DirectionalLight(0xdbe8ff, 1.1)
  fillLight.position.set(-4, 2, -3)
  scene.add(fillLight)
  const resize = () => {
    if (!host.value || !renderer || !camera) return
    const width = Math.max(host.value.clientWidth, 1)
    const height = Math.max(host.value.clientHeight, 1)
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(host.value)
  renderer.domElement.addEventListener('pointerdown', (event) => { pointerStart = { x: event.clientX, y: event.clientY } })
  renderer.domElement.addEventListener('pointerup', (event) => {
    if (pointerStart && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) < 5) onCanvasClick(event)
    pointerStart = null
  })
  resize()
  animate()
  loadModel()
})

watch(() => [...props.structureIds, ...props.highlightIds, ...props.interactiveIds], () => {
  applyDisplayState()
  frameSelection()
}, { deep: true })
watch(() => props.modelUrl, loadModel)
watch(() => props.focusId, () => frameSelection())
watch(() => props.isolated, () => {
  applyDisplayState()
  frameSelection()
})

onBeforeUnmount(() => {
  disposed = true
  loadToken += 1
  resizeObserver?.disconnect()
  cancelAnimationFrame(frameId)
  controls?.dispose()
  clearLoadedModel()
  renderer?.dispose()
  renderer?.domElement.remove()
  parts.length = 0
})
</script>

<template>
  <div class="anatomy-position-viewer" :class="`is-${status}`" aria-label="Interactive local 3D anatomy model">
    <div ref="host" class="anatomy-position-canvas"></div>
    <div v-if="status !== 'ready'" class="anatomy-position-status" role="status">
      <strong>{{ status === 'error' ? '3D model unavailable' : 'Loading your 3D anatomy model' }}</strong>
      <small>{{ status === 'error' ? 'The local GLB could not be loaded.' : 'Preparing the thoracic structures…' }}</small>
    </div>
    <span v-if="status === 'ready'" class="anatomy-position-hint">Drag to rotate · Scroll to zoom · Right-drag to pan</span>
  </div>
</template>

<style scoped>
.anatomy-position-viewer{position:relative;width:100%;height:100%;min-height:260px;overflow:hidden;border-radius:12px;background:radial-gradient(ellipse at 50% 38%,#ffffff 0,#eef3f8 65%,#e6edf5 100%)}.anatomy-position-canvas{position:absolute;inset:0}.anatomy-position-canvas :deep(canvas){display:block;width:100%;height:100%;touch-action:none}.anatomy-position-status{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:7px;background:#edf2f8e8;color:#324a66;text-align:center}.anatomy-position-status strong{font-size:14px}.anatomy-position-status small{font-size:11px}.anatomy-position-hint{position:absolute;right:10px;bottom:9px;padding:6px 9px;border:1px solid #d5deea;border-radius:7px;background:#ffffffdf;color:#576b83;font-size:9px;pointer-events:none}html[data-theme="dark"] .anatomy-position-viewer{background:radial-gradient(ellipse at 50% 38%,#344457 0,#202c3a 70%,#182330 100%)}html[data-theme="dark"] .anatomy-position-status{background:#1e2a38e8;color:#dce6f1}html[data-theme="dark"] .anatomy-position-hint{border-color:#41556b;background:#17212dde;color:#dce6f1}
</style>
