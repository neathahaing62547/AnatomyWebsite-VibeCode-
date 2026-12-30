import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { AnatomySelectionManager } from '../src/anatomy/AnatomySelectionManager.js'

function createEventTarget() {
  const listeners = new Map()
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type).add(fn)
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn)
    },
    dispatch(type, event) {
      for (const fn of [...(listeners.get(type) || [])]) {
        fn(event)
      }
    },
  }
}

function createHarness() {
  const domTarget = createEventTarget()
  const domElement = {
    style: { cursor: '' },
    addEventListener: domTarget.addEventListener,
    removeEventListener: domTarget.removeEventListener,
    dispatch: domTarget.dispatch,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
  }

  const camera = new THREE.PerspectiveCamera(45, 800 / 600, 0.1, 100)
  camera.position.set(0, 0, 5)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld(true)

  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial())
  mesh.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(mesh)

  const records = [
    {
      organId: 'heart',
      organ: { organ_id: 'heart', name_en: 'Heart', ta2_latin: 'Cor', layerKey: 'cardiovascular' },
      mesh,
      effectiveOpacity: 1,
      currentWorldBox: box,
    },
  ]

  const selections = []
  const hovers = []
  const drags = []

  const manager = new AnatomySelectionManager(domElement, camera, () => records, {
    onSelectionChange: (ids) => selections.push(ids),
    onHoverChange: (payload) => hovers.push(payload),
    onDragChange: (dragging) => drags.push(dragging),
  })

  return { domElement, manager, selections, hovers, drags }
}

const nextTick = () => new Promise((resolve) => setTimeout(resolve, 10))

test('AnatomySelectionManager selects on short left click without triggering drag state', () => {
  const { domElement, manager, selections, drags } = createHarness()

  domElement.dispatch('pointerdown', { pointerId: 1, button: 0, clientX: 400, clientY: 300 })
  domElement.dispatch('pointermove', { pointerId: 1, button: 0, clientX: 402, clientY: 301 })
  domElement.dispatch('pointerup', { pointerId: 1, button: 0, clientX: 402, clientY: 301 })

  assert.deepEqual(drags, [])
  assert.deepEqual(selections, [['heart']])
  manager.dispose()
})

test('AnatomySelectionManager enters drag state on >4px move, clears hover, skips click, and releases after turn', async () => {
  const { domElement, manager, selections, hovers, drags } = createHarness()

  // Hover over the mesh first
  domElement.dispatch('pointermove', { pointerId: 1, clientX: 400, clientY: 300 })
  assert.equal(manager.processPendingHover(), true)
  assert.equal(domElement.style.cursor, 'pointer')
  assert.equal(hovers.at(-1)?.organId, 'heart')

  // Start dragging
  domElement.dispatch('pointerdown', { pointerId: 1, button: 0, clientX: 400, clientY: 300 })
  domElement.dispatch('pointermove', { pointerId: 1, button: 0, clientX: 420, clientY: 300 })

  assert.deepEqual(drags, [true])
  assert.equal(manager._isDragging, true)
  assert.equal(domElement.style.cursor, '')
  assert.equal(hovers.at(-1), null)
  assert.equal(manager.processPendingHover(), false)

  // Release stays in drag state synchronously so trailing click events are ignored by UI
  domElement.dispatch('pointerup', { pointerId: 1, button: 0, clientX: 420, clientY: 300 })
  assert.deepEqual(selections, [])
  assert.equal(manager._isDragging, true)

  await nextTick()
  assert.equal(manager._isDragging, false)
  assert.deepEqual(drags, [true, false])
  manager.dispose()
})

test('AnatomySelectionManager tracks right-click pan drag and multi-touch drag without selecting', async () => {
  const { domElement, manager, selections, drags } = createHarness()

  // Right-button pan drag
  domElement.dispatch('pointerdown', { pointerId: 2, button: 2, clientX: 400, clientY: 300 })
  domElement.dispatch('pointermove', { pointerId: 2, button: 2, clientX: 418, clientY: 310 })
  assert.deepEqual(drags, [true])
  domElement.dispatch('pointerup', { pointerId: 2, button: 2, clientX: 418, clientY: 310 })
  await nextTick()
  assert.deepEqual(drags, [true, false])
  assert.deepEqual(selections, [])

  // Two-finger touch drag
  domElement.dispatch('pointerdown', { pointerId: 10, button: 0, clientX: 380, clientY: 300 })
  domElement.dispatch('pointerdown', { pointerId: 11, button: 0, clientX: 420, clientY: 300 })
  assert.deepEqual(drags, [true, false, true])
  domElement.dispatch('pointerup', { pointerId: 10, button: 0, clientX: 380, clientY: 300 })
  domElement.dispatch('pointerup', { pointerId: 11, button: 0, clientX: 420, clientY: 300 })
  await nextTick()
  assert.deepEqual(drags, [true, false, true, false])
  assert.deepEqual(selections, [])

  manager.dispose()
})

test('AnatomySelectionManager clears drag state on pointercancel', async () => {
  const { domElement, manager, drags } = createHarness()

  domElement.dispatch('pointerdown', { pointerId: 3, button: 0, clientX: 400, clientY: 300 })
  domElement.dispatch('pointermove', { pointerId: 3, button: 0, clientX: 430, clientY: 300 })
  assert.deepEqual(drags, [true])

  domElement.dispatch('pointercancel', { pointerId: 3 })
  await nextTick()
  assert.equal(manager._isDragging, false)
  assert.deepEqual(drags, [true, false])

  manager.dispose()
})
