<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { displayMeshName, getAnatomyModel } from './modelCatalog.js'

const props = defineProps({ organ: { type: String, default: 'heart-lungs' } })
const emit = defineEmits(['error', 'select'])
const host = ref(null)
let renderer, scene, camera, controls, raf, resizeObserver, current, roomEnvironment, environmentTexture
let autoRotateTimer, loadToken = 0
let raycaster, pointer, pointerDown, selectedMesh, selectedOriginalMaterial

const displayStandBounds = {
  'heart-cross-section': { platformBelow: -0.8, supportBelow: -0.24, supportRadiusSq: 0.0036 },
  'brain-cross-section': { platformBelow: -0.86, supportBelow: -0.33, supportRadiusSq: 0.0064 },
  uterus: { platformBelow: -0.68, supportBelow: -0.33, supportRadiusSq: 0.0064 },
}

function dispose(object) {
  object.traverse((node) => {
    if (node.geometry) node.geometry.dispose()
    if (node.material) {
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
        material.map?.dispose()
        material.dispose()
      }
    }
  })
}

function fit(object) {
  const bounds = new THREE.Box3().setFromObject(object)
  const size = bounds.getSize(new THREE.Vector3())
  object.position.sub(bounds.getCenter(new THREE.Vector3()))
  const wrapper = new THREE.Group()
  wrapper.add(object)
  wrapper.userData.baseScale = 2.55 / Math.max(size.y, size.x / 0.8, size.z / 0.8)
  wrapper.scale.setScalar(wrapper.userData.baseScale)
  return wrapper
}

function removeDisplayStand(object, key) {
  const bounds = displayStandBounds[key]
  if (!bounds) return

  object.traverse((node) => {
    if (!node.isMesh || !node.geometry.index) return
    const positions = node.geometry.attributes.position
    const indices = node.geometry.index.array
    const retained = []

    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2]
      const centerX = (positions.getX(a) + positions.getX(b) + positions.getX(c)) / 3
      const centerY = (positions.getY(a) + positions.getY(b) + positions.getY(c)) / 3
      const centerZ = (positions.getZ(a) + positions.getZ(b) + positions.getZ(c)) / 3
      const platform = centerY < bounds.platformBelow
      const support = centerY < bounds.supportBelow
        && centerX * centerX + centerZ * centerZ < bounds.supportRadiusSq
      if (!platform && !support) retained.push(a, b, c)
    }

    if (retained.length !== indices.length) {
      node.geometry.setIndex(retained)
      node.geometry.computeBoundingBox()
      node.geometry.computeBoundingSphere()
    }
  })
}

async function loadOrgan(key) {
  const token = ++loadToken
  const model = getAnatomyModel(key)
  if (!model) {
    emit('error', new Error(`Unknown anatomy model: ${key}`))
    return
  }
  try {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const object = (await loader.loadAsync(`/landing/models/${model.file}`)).scene
    if (token !== loadToken || !renderer) {
      dispose(object)
      return
    }

    removeDisplayStand(object, key)
    const next = fit(object)
    if (current) {
      selectMesh(null)
      scene.remove(current)
      dispose(current)
    }
    current = next
    selectedMesh = null
    selectedOriginalMaterial = null
    scene.add(current)
    current.userData.startedAt = null
    current.scale.setScalar(0.001)
    emit('select', null)
  } catch (error) {
    emit('error', error)
  }
}

function selectMesh(mesh) {
  if (selectedMesh && selectedOriginalMaterial) {
    const highlighted = selectedMesh.material
    selectedMesh.material = selectedOriginalMaterial
    for (const material of Array.isArray(highlighted) ? highlighted : [highlighted]) material.dispose()
  }

  selectedMesh = mesh
  selectedOriginalMaterial = mesh?.material ?? null
  if (!mesh) {
    emit('select', null)
    return
  }
  const highlight = (material) => {
    const clone = material.clone()
    if (clone.emissive) {
      clone.emissive.set('#ffb454')
      clone.emissiveIntensity = 0.45
    } else {
      clone.color?.lerp(new THREE.Color('#ffb454'), 0.38)
    }
    return clone
  }
  mesh.material = Array.isArray(mesh.material) ? mesh.material.map(highlight) : highlight(mesh.material)
  const model = getAnatomyModel(props.organ)
  const id = mesh.name || mesh.userData.name || 'unnamed-structure'
  emit('select', {
    id: `${props.organ}:${id}`,
    label: model?.selectionLabel || displayMeshName(id),
  })
}
onMounted(() => {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.92
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D organ preview. Drag to rotate.')
    renderer.domElement.tabIndex = 0
    scene = new THREE.Scene()
    const generator = new THREE.PMREMGenerator(renderer)
    roomEnvironment = new RoomEnvironment()
    environmentTexture = generator.fromScene(roomEnvironment, 0.04).texture
    scene.environment = environmentTexture
    generator.dispose()

    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    camera.position.set(0, 0.1, 5.8)
    scene.add(
      new THREE.DirectionalLight('#fff4ea', 2.1),
      new THREE.DirectionalLight('#bcd2ff', 1.25),
      new THREE.AmbientLight('#ffffff', 0.5),
    )
    scene.children[0].position.set(3, 4, 5)
    scene.children[1].position.set(-4, 2, -3)

    controls = new OrbitControls(camera, renderer.domElement)
    Object.assign(controls, {
      enableZoom: false,
      enablePan: false,
      enableDamping: true,
      autoRotate: true,
      autoRotateSpeed: 1.6,
      minPolarAngle: Math.PI * 0.3,
      maxPolarAngle: Math.PI * 0.7,
    })
    controls.addEventListener('start', () => {
      controls.autoRotate = false
      clearTimeout(autoRotateTimer)
    })
    controls.addEventListener('end', () => {
      autoRotateTimer = setTimeout(() => { if (controls) controls.autoRotate = true }, 2500)
    })
    raycaster = new THREE.Raycaster()
    pointer = new THREE.Vector2()
    renderer.domElement.addEventListener('pointerdown', (event) => {
      pointerDown = { x: event.clientX, y: event.clientY }
    })
    renderer.domElement.addEventListener('pointerup', (event) => {
      if (!pointerDown || Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 5) {
        pointerDown = null
        return
      }
      pointerDown = null
      if (!current) return
      const bounds = renderer.domElement.getBoundingClientRect()
      pointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
      )
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObject(current, true).find(({ object }) => object.isMesh)
      selectMesh(hit?.object ?? null)
    })

    host.value.appendChild(renderer.domElement)
    resizeObserver = new ResizeObserver(() => {
      const width = host.value.clientWidth
      const height = host.value.clientHeight
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    })
    resizeObserver.observe(host.value)

    const animate = (now) => {
      raf = requestAnimationFrame(animate)
      if (current) {
        if (current.userData.startedAt === null) current.userData.startedAt = now
        const elapsed = Math.min(1, (now - current.userData.startedAt) / 3000)
        const eased = 1 - (1 - elapsed) ** 3
        current.scale.setScalar(current.userData.baseScale * eased)
        current.rotation.y = (1 - eased) * -1.1
        current.position.y = Math.sin(now / 1600) * 0.025 * eased
      }
      controls.update()
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)
    loadOrgan(props.organ)
  } catch (error) {
    emit('error', error)
  }
})
watch(() => props.organ, loadOrgan)

onBeforeUnmount(() => {
  loadToken++
  cancelAnimationFrame(raf)
  clearTimeout(autoRotateTimer)
  resizeObserver?.disconnect()
  controls?.dispose()
  if (current) dispose(current)
  if (selectedMesh && selectedOriginalMaterial) selectedMesh.material = selectedOriginalMaterial
  scene?.clear()
  environmentTexture?.dispose()
  roomEnvironment?.dispose()
  renderer?.dispose()
  renderer?.forceContextLoss()
  renderer?.domElement.remove()
  renderer = null
})
</script>

<template><div ref="host" class="organ3d-canvas"></div></template>

<style scoped>
.organ3d-canvas { width: 100%; height: 100%; cursor: grab; touch-action: pan-y; }
.organ3d-canvas:active { cursor: grabbing; }
.organ3d-canvas :deep(canvas) { width: 100% !important; height: 100% !important; display: block; outline: none; }
</style>
