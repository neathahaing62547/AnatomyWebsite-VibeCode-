/**
 * Keyed animation tween scheduler driven by the single requestAnimationFrame
 * loop inside AnatomyScene. Avoids creating extra loops or leaks.
 */

import { easeInOutCubic } from './anatomyExplodeMath.js'

export class AnatomyAnimationController {
  constructor() {
    this._tweens = new Map()
    this._reducedMotion = false
  }

  setReducedMotion(enabled) {
    this._reducedMotion = Boolean(enabled)
  }

  /**
   * Starts or replaces a named tween.
   * `onUpdate(easedT, rawT)` runs each frame until completion.
   */
  start(key, { duration = 360, easing = easeInOutCubic, onUpdate, onComplete } = {}) {
    if (typeof onUpdate !== 'function') return
    if (this._reducedMotion || duration <= 0) {
      this._tweens.delete(key)
      onUpdate(1, 1)
      if (typeof onComplete === 'function') onComplete()
      return
    }
    this._tweens.set(key, {
      elapsed: 0,
      duration,
      easing,
      onUpdate,
      onComplete,
    })
  }

  cancel(key) {
    this._tweens.delete(key)
  }

  cancelAll() {
    this._tweens.clear()
  }

  hasActive() {
    return this._tweens.size > 0
  }

  hasKey(key) {
    return this._tweens.has(key)
  }

  /** Advances all active tweens by `deltaMs`. */
  step(deltaMs) {
    if (this._tweens.size === 0) return false
    const dt = Math.max(0, Math.min(deltaMs, 80))
    let active = false

    for (const [key, tween] of this._tweens.entries()) {
      tween.elapsed += dt
      const rawT = Math.min(1, tween.elapsed / tween.duration)
      const easedT = tween.easing(rawT)
      tween.onUpdate(easedT, rawT)
      if (rawT >= 1) {
        this._tweens.delete(key)
        if (typeof tween.onComplete === 'function') tween.onComplete()
      } else {
        active = true
      }
    }
    return active
  }

  dispose() {
    this._tweens.clear()
  }
}
