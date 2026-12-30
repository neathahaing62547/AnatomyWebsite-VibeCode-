/**
 * Camera & OrbitControls controller with dynamically measured anatomical
 * laterality (never hardcoded blindly).
 *
 * Verified axes for both Anatria-3D atlases:
 *   +Y = Superior (up)
 *   +Z = Anterior (front)
 *   +X = Anatomical Left (measured dynamically via paired _l / _r centers)
 */

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const TWEEN_KEY = 'camera-transition'

export const CAMERA_VIEWS = Object.freeze([
  { id: 'anterior', short: 'A', label: 'Front (Anterior)' },
  { id: 'posterior', short: 'P', label: 'Back (Posterior)' },
  { id: 'left', short: 'L', label: 'Left Lateral' },
  { id: 'right', short: 'R', label: 'Right Lateral' },
  { id: 'superior', short: 'S', label: 'Top (Superior)' },
  { id: 'inferior', short: 'I', label: 'Bottom (Inferior)' },
  { id: 'isometric', short: '3D', label: 'Isometric' },
])

export class AnatomyCameraController {
  constructor(camera, domElement, animationController) {
    this.camera = camera
    this.animation = animationController
    this.controls = new OrbitControls(camera, domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.controls.rotateSpeed = 0.85
    this.controls.zoomSpeed = 0.95
    this.controls.panSpeed = 0.85
    this.controls.minDistance = 0.04
    this.controls.maxDistance = 12
    this.controls.maxPolarAngle = Math.PI - 0.015
    this.controls.minPolarAngle = 0.015

    this.leftSign = 1
    this._homeBox = new THREE.Box3(new THREE.Vector3(-0.35, 0, -0.15), new THREE.Vector3(0.35, 1.75, 0.15))
    this._startPos = new THREE.Vector3()
    this._endPos = new THREE.Vector3()
    this._startTarget = new THREE.Vector3()
    this._endTarget = new THREE.Vector3()
    this._viewportSize = { width: 1, height: 1 }

    this._onControlStart = () => {
      this.animation.cancel(TWEEN_KEY)
    }
    this.controls.addEventListener('start', this._onControlStart)
  }

  setViewportSize(width, height) {
    if (!width || !height) return
    this._viewportSize = { width, height }
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  setPanMode(enabled) {
    this.controls.mouseButtons.LEFT = enabled ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE
    this.controls.touches.ONE = enabled ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE
  }

  /**
   * Measures which X direction corresponds to the body's anatomical LEFT
   * using real loaded paired left/right structures.
   */
  measureLateralSign(pairedIds, recordsById) {
    let votes = 0
    for (const [leftId, rightId] of pairedIds || []) {
      const lRec = recordsById.get(leftId)
      const rRec = recordsById.get(rightId)
      if (!lRec || !rRec) continue
      const lx = lRec.originalWorldCenter.x
      const rx = rRec.originalWorldCenter.x
      if (lx > rx) votes += 1
      else if (lx < rx) votes -= 1
    }
    this.leftSign = votes >= 0 ? 1 : -1
    return this.leftSign
  }

  setHomeBox(box) {
    if (box && !box.isEmpty()) {
      this._homeBox.copy(box)
    }
  }

  getViewDirection(view) {
    const s = this.leftSign
    switch (view) {
      case 'anterior':
      case 'front':
        return new THREE.Vector3(0, 0, 1)
      case 'posterior':
      case 'back':
        return new THREE.Vector3(0, 0, -1)
      case 'left':
        return new THREE.Vector3(s, 0, 0)
      case 'right':
        return new THREE.Vector3(-s, 0, 0)
      case 'superior':
      case 'top':
        // Nudge slightly off the pole so OrbitControls maintains a stable up axis
        return new THREE.Vector3(0, 1, 0.002).normalize()
      case 'inferior':
      case 'bottom':
        return new THREE.Vector3(0, -1, 0.002).normalize()
      case 'isometric':
      default:
        return new THREE.Vector3(s * 0.7, 0.36, 0.85).normalize()
    }
  }

  computeFitDistance(box, direction, padding = 1.24) {
    const size = box.getSize(new THREE.Vector3())
    const aspect = Math.max(0.25, this._viewportSize.width / Math.max(1, this._viewportSize.height))
    const vFov = THREE.MathUtils.degToRad(this.camera.fov)
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect)

    // Project box extents onto camera basis for accurate framing across every view angle
    const up = Math.abs(direction.y) > 0.98 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0)
    const right = new THREE.Vector3().crossVectors(up, direction).normalize()
    const camUp = new THREE.Vector3().crossVectors(direction, right).normalize()

    const projectedWidth =
      Math.abs(right.x) * size.x + Math.abs(right.y) * size.y + Math.abs(right.z) * size.z
    const projectedHeight =
      Math.abs(camUp.x) * size.x + Math.abs(camUp.y) * size.y + Math.abs(camUp.z) * size.z
    const projectedDepth =
      Math.abs(direction.x) * size.x + Math.abs(direction.y) * size.y + Math.abs(direction.z) * size.z

    const distH = (projectedHeight * 0.5) / Math.tan(vFov / 2)
    const distW = (projectedWidth * 0.5) / Math.tan(hFov / 2)
    return Math.max(distH, distW, projectedDepth * 0.65, 0.14) * padding + projectedDepth * 0.32
  }

  /**
   * Expands camera zoom/clip limits to comfortably cover `box` (and optional
   * `floorBox`) without moving the camera. Prevents zoom-out dead walls when
   * Row Layout or spacing sliders grow the scene beyond initial load bounds.
   */
  updateDistanceLimits(box, floorBox = null, padding = 1.44) {
    const union = new THREE.Box3()
    if (box && !box.isEmpty()) union.union(box)
    if (floorBox && !floorBox.isEmpty()) union.union(floorBox)
    if (union.isEmpty()) return

    const dir = this.getViewDirection('anterior')
    const spanDist = this.computeFitDistance(union, dir, padding)
    const nextMin = Math.max(Math.min(spanDist * 0.04, 0.08), 0.025)
    const nextMax = Math.max(spanDist * 8, 25)
    const nextNear = Math.max(Math.min(spanDist * 0.004, 0.01), 0.002)
    const nextFar = Math.max(spanDist * 24, 80)

    this.controls.minDistance = Math.min(this.controls.minDistance, nextMin)
    this.controls.maxDistance = Math.max(this.controls.maxDistance, nextMax)
    this.camera.near = Math.min(this.camera.near, nextNear)
    this.camera.far = Math.max(this.camera.far, nextFar)
    this.camera.updateProjectionMatrix()
  }

  fitBox(box, options = {}) {
    const {
      direction = null,
      padding = 1.38,
      duration = 420,
      immediate = false,
      verticalShift = -0.055,
      boundsForLimits = null,
    } = options
    if (!box || box.isEmpty()) return

    const target = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    target.y += size.y * verticalShift
    const dir = (direction ? direction.clone().normalize() : this.getViewDirection('anterior'))
    const distance = this.computeFitDistance(box, dir, padding)

    const limitBox = new THREE.Box3().copy(box)
    if (boundsForLimits && !boundsForLimits.isEmpty()) limitBox.union(boundsForLimits)
    const limitDistance = this.computeFitDistance(limitBox, dir, Math.max(padding, 1.44))

    this.controls.minDistance = Math.max(Math.min(distance * 0.04, 0.08), 0.025)
    this.controls.maxDistance = Math.max(limitDistance * 8, 25)
    this.camera.near = Math.max(Math.min(distance * 0.004, 0.01), 0.002)
    this.camera.far = Math.max(limitDistance * 24, 80)
    this.camera.updateProjectionMatrix()

    const endPos = target.clone().addScaledVector(dir, distance)
    this.transitionTo(endPos, target, immediate ? 0 : duration)
  }

  setView(view, box = null, duration = 420) {
    const dir = this.getViewDirection(view)
    this.fitBox(box && !box.isEmpty() ? box : this._homeBox, {
      direction: dir,
      padding: view === 'isometric' ? 1.34 : 1.38,
      verticalShift: view === 'superior' || view === 'inferior' ? 0 : -0.055,
      duration,
    })
  }

  resetView(box = null, duration = 420) {
    this.fitBox(box && !box.isEmpty() ? box : this._homeBox, {
      direction: this.getViewDirection('anterior'),
      padding: 1.38,
      verticalShift: -0.055,
      duration,
    })
  }

  focusBox(box, options = 420) {
    if (!box || box.isEmpty()) return
    const opts = typeof options === 'number' ? { duration: options } : (options || {})
    const { duration = 420, boundsForLimits = null } = opts
    const currentDir = this.camera.position.clone().sub(this.controls.target)
    if (currentDir.lengthSq() < 1e-6) currentDir.copy(this.getViewDirection('anterior'))
    else currentDir.normalize()
    this.fitBox(box, {
      direction: currentDir,
      padding: 1.85,
      verticalShift: -0.04,
      duration,
      boundsForLimits,
    })
  }

  zoomStep(direction) {
    const offset = this.camera.position.clone().sub(this.controls.target)
    const factor = direction > 0 ? 0.78 : 1.28
    const targetDist = THREE.MathUtils.clamp(
      offset.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance,
    )
    const endPos = this.controls.target.clone().add(offset.setLength(targetDist))
    this.transitionTo(endPos, this.controls.target.clone(), 200)
  }

  transitionTo(endPosition, endTarget, duration = 420) {
    if (duration <= 0) {
      this.animation.cancel(TWEEN_KEY)
      this.camera.position.copy(endPosition)
      this.controls.target.copy(endTarget)
      this.controls.update()
      return
    }
    this._startPos.copy(this.camera.position)
    this._endPos.copy(endPosition)
    this._startTarget.copy(this.controls.target)
    this._endTarget.copy(endTarget)

    this.animation.start(TWEEN_KEY, {
      duration,
      onUpdate: (easedT) => {
        this.camera.position.lerpVectors(this._startPos, this._endPos, easedT)
        this.controls.target.lerpVectors(this._startTarget, this._endTarget, easedT)
      },
    })
  }

  update() {
    this.controls.update()
  }

  dispose() {
    this.controls.removeEventListener('start', this._onControlStart)
    this.controls.dispose()
  }
}
