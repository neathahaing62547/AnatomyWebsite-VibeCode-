<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import objectCatalog from '../../data/z-anatomy-object-catalog.json'
import { useTheme } from '../../useTheme.js'

const { theme } = useTheme()

const props = defineProps({ system: { type: String, default: 'visceral' }, selectedName: { type: String, default: '' }, explode: { type: Number, default: 0 }, hiddenNames: { type: Object, default: () => ({}) } })
const emit = defineEmits(['select'])
const host = ref(null)
const labelPosition = ref(null)
const progress = ref(0)
const status = ref('loading')
const objects = objectCatalog
const descriptors = computed(() => objects.filter((item) => item.system === props.system))
const files = {
  nervous: ['/landing/models/nervous-head.glb', '/landing/models/nervous-thorax.glb'],
  visceral: ['/landing/models/organs-abdomen.glb', '/landing/models/organs-thorax.glb'],
  cardiovascular: ['/landing/models/vascular-thorax.glb'],
}
const gltfCache = new Map()
let renderer, scene, camera, controls, frame, observer, root
let meshes = []
let selectedMesh
let assembledCenter = new THREE.Vector3()
let modelSize = .4
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
function load(url) {
  if (!gltfCache.has(url)) gltfCache.set(url, new Promise((resolve, reject) => loader.load(url, resolve, (e) => { progress.value = e.total ? Math.round(e.loaded / e.total * 100) : 0 }, reject)))
  return gltfCache.get(url)
}
function focus(mesh) {
  if (!mesh || !camera || !controls) return
  const box = new THREE.Box3().setFromObject(mesh), center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length()
  controls.target.copy(center); camera.position.copy(center).add(new THREE.Vector3(0, 0, Math.max(size * 2.2, .12))); camera.near = Math.max(size / 100, .001); camera.far = Math.max(size * 30, 10); camera.updateProjectionMatrix(); controls.update()
}
function highlight(shouldFocus = false) {
  if (selectedMesh?.material?.emissive) { selectedMesh.material.emissive.set(0x000000); selectedMesh.material.emissiveIntensity = 0 }
  selectedMesh = meshes.find((mesh) => mesh.name === props.selectedName)
  if (selectedMesh?.material?.emissive) { selectedMesh.material.emissive.set(0x3978d4); selectedMesh.material.emissiveIntensity = .32 }
  if (shouldFocus && selectedMesh) focus(selectedMesh)
}
async function showSystem() {
  if (!scene) return
  status.value = 'loading'; progress.value = 0
  if (root) scene.remove(root)
  root = new THREE.Group(); meshes = []; selectedMesh = null
  try {
    const loaded = await Promise.all((files[props.system] || []).map(load))
    loaded.forEach((gltf) => {
      const part = gltf.scene.clone(true)
      part.traverse((obj) => { if (obj.isMesh) { meshes.push(obj); obj.userData.base = obj.position.clone(); obj.visible = !props.hiddenNames[obj.name] } })
      root.add(part)
    })
    scene.add(root); status.value = 'ready'; progress.value = 100
    const box = new THREE.Box3().setFromObject(root), center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length()
    assembledCenter.copy(center); modelSize = size
    meshes.forEach((mesh) => { mesh.userData.baseWorld = mesh.getWorldPosition(new THREE.Vector3()) })
    controls.target.copy(center); camera.position.copy(center).add(new THREE.Vector3(0, 0, Math.max(size * 1.6, .3))); controls.update(); highlight(true); applyExplode()
  } catch (error) { console.error('Z-Anatomy GLB load failed', error); status.value = 'error' }
}
function applyExplode() {
  if (!root || !meshes.length) return
  const center = assembledCenter, amount = Number(props.explode) / 100
  for (const mesh of meshes) {
    const direction = mesh.userData.baseWorld.clone().sub(center)
    if (direction.lengthSq() < 1e-8) direction.set(0, 1, 0)
    mesh.position.copy(mesh.userData.base).add(direction.normalize().multiplyScalar(amount * .12))
  }
}
function updateLabel() {
  if (!selectedMesh?.visible || !renderer) { labelPosition.value = null; return }
  const point = new THREE.Box3().setFromObject(selectedMesh).getCenter(new THREE.Vector3()).project(camera)
  const rect = renderer.domElement.getBoundingClientRect()
  labelPosition.value = point.z < 1 ? { left: `${(point.x + 1) * rect.width / 2}px`, top: `${(1 - point.y) * rect.height / 2}px` } : null
}
function pick(event) {
  const rect = renderer.domElement.getBoundingClientRect(), pointer = new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1)
  const ray = new THREE.Raycaster(); ray.setFromCamera(pointer, camera); const hit = ray.intersectObjects(meshes, false)[0]
  if (hit) { emit('select', hit.object.name); focus(hit.object) }
}
function resize() { if (!host.value || !renderer) return; const w = host.value.clientWidth, h = host.value.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix() }
onMounted(() => {
  scene = new THREE.Scene(); scene.background = new THREE.Color(theme.value === 'dark' ? '#0E0E0E' : '#f2f5f8')
  camera = new THREE.PerspectiveCamera(35, 1, .001, 50); camera.position.set(0, 1.2, 2)
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2
  host.value.appendChild(renderer.domElement); scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, 2)); const light = new THREE.DirectionalLight(0xffffff, 2); light.position.set(2, 3, 4); scene.add(light)
  controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true
  renderer.domElement.addEventListener('click', pick); observer = new ResizeObserver(resize); observer.observe(host.value); resize()
  const draw = () => { frame = requestAnimationFrame(draw); controls.update(); renderer.render(scene, camera); updateLabel() }; draw(); showSystem()
})
watch(() => props.system, showSystem); watch(() => props.selectedName, () => highlight(true)); watch(() => props.explode, applyExplode)
watch(theme, (value) => { if (scene) scene.background = new THREE.Color(value === 'dark' ? '#0E0E0E' : '#f2f5f8') })
watch(() => props.hiddenNames, (hidden) => meshes.forEach((mesh) => { mesh.visible = !hidden[mesh.name] }), { deep: true })
onBeforeUnmount(() => { cancelAnimationFrame(frame); observer?.disconnect(); controls?.dispose(); renderer?.dispose(); renderer?.domElement.remove() })
function setView(view) {
  if (!controls || !['front', 'back', 'side', 'perspective'].includes(view)) return
  controls.target.copy(assembledCenter)
  const distance = Math.max(modelSize * 1.6, .3)
  const direction = view === 'front' ? new THREE.Vector3(0, 0, 1) : view === 'back' ? new THREE.Vector3(0, 0, -1) : view === 'side' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(1, .55, 1).normalize()
  camera.position.copy(assembledCenter).addScaledVector(direction, distance)
  controls.update()
}
defineExpose({ focusSelected: () => focus(selectedMesh), reset: () => setView('perspective'), setView, focus })
</script>

<template>
  <div ref="host" class="zanatomy-canvas">
    <div v-if="labelPosition && selectedName" class="structure-label" :style="labelPosition">{{ selectedName }}</div>
    <div v-if="status === 'loading'" class="zanatomy-load">Loading Z-Anatomy GLB… {{ progress }}%</div>
    <div v-else-if="status === 'error'" class="zanatomy-load error">Could not load this Z-Anatomy model.</div>
    <span v-else class="zanatomy-count">{{ descriptors.length }} named objects in this exported model</span>
  </div>
</template>

<style scoped>
.zanatomy-canvas{position:relative;width:100%;height:100%;min-height:460px;background:#f2f5f8}.zanatomy-canvas :deep(canvas){display:block;width:100%;height:100%;outline:0}.zanatomy-load{position:absolute;inset:0;display:grid;place-content:center;gap:10px;background:#f2f5f8;color:#163a63;font:600 14px Inter,Arial,sans-serif}.zanatomy-load.error{color:#9f3030}.zanatomy-count{position:absolute;right:12px;bottom:10px;padding:6px 9px;background:#fffD;border:1px solid #dbe3ec;color:#4b5d70;font:12px Inter,Arial,sans-serif}.structure-label{position:absolute;z-index:2;transform:translate(10px,-50%);max-width:220px;padding:5px 8px;border:1px solid #cbd8e7;border-radius:3px;background:#fffE;color:#163a63;box-shadow:0 1px 4px #1e293b22;font:600 11px Inter,Arial,sans-serif;pointer-events:none}
html[data-theme="dark"] .zanatomy-canvas,
html[data-theme="dark"] .zanatomy-load{background:#0E0E0E;color:#e5edf6}
html[data-theme="dark"] .zanatomy-load.error{color:#fca5a5}
html[data-theme="dark"] .zanatomy-count,
html[data-theme="dark"] .structure-label{background:#1d2a38ee;border-color:#394a5d;color:#e1eaf5}
</style>
