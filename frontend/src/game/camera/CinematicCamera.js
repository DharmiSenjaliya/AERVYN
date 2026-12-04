/**
 * AERVYN: Echoes of Time - Cinematic Camera Controller
 * Professional camera choreography system supporting multi-shot transitions,
 * smooth position/target lerping, camera shake, zoom interpolation, and shot presets.
 */

import * as THREE from 'three';
import GameState from '../engine/GameState';

class CinematicCameraSystem {
  constructor() {
    this.active = false;
    this.shots = [];
    this.currentShotIndex = 0;
    this.shotTimer = 0;
    this.onSequenceComplete = null;

    this.currentPos = new THREE.Vector3();
    this.currentTarget = new THREE.Vector3();
    this.desiredPos = new THREE.Vector3();
    this.desiredTarget = new THREE.Vector3();
    this.shakeOffset = new THREE.Vector3();

    this.shakeIntensity = 0;
    this.lerpSpeed = 4.0;
    this.subscribers = new Set();
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    const shot = this.getCurrentShot();
    for (const sub of this.subscribers) {
      sub({ active: this.active, shot, shotIndex: this.currentShotIndex });
    }
  }

  isActive() {
    return this.active;
  }

  getCurrentShot() {
    return this.shots[this.currentShotIndex] || null;
  }

  startSequence(shots, onComplete = null) {
    if (!shots || shots.length === 0) return;

    this.shots = shots;
    this.currentShotIndex = 0;
    this.shotTimer = 0;
    this.active = true;
    this.onSequenceComplete = onComplete;

    this.setupShot(this.shots[0]);
    this.notify();
  }

  setupShot(shot) {
    if (!shot) return;

    this.shotTimer = 0;
    this.desiredPos.set(...shot.cameraPosition);
    this.desiredTarget.set(...shot.targetPosition);
    this.lerpSpeed = shot.lerpSpeed || 3.5;
    this.shakeIntensity = shot.shake || 0;

    // If starting fresh sequence, snap initial vectors
    if (this.currentShotIndex === 0) {
      this.currentPos.copy(this.desiredPos);
      this.currentTarget.copy(this.desiredTarget);
    }
  }

  skipSequence() {
    if (!this.active) return;

    this.active = false;
    const callback = this.onSequenceComplete;
    this.onSequenceComplete = null;
    this.shots = [];
    this.notify();

    if (callback) {
      callback();
    }
  }

  update(camera, delta) {
    if (!this.active || !camera) return;

    const currentShot = this.getCurrentShot();
    if (!currentShot) {
      this.skipSequence();
      return;
    }

    this.shotTimer += delta;

    // Check shot duration completion
    if (this.shotTimer >= currentShot.duration) {
      this.currentShotIndex++;
      if (this.currentShotIndex < this.shots.length) {
        this.setupShot(this.shots[this.currentShotIndex]);
        this.notify();
      } else {
        // Entire sequence finished
        this.skipSequence();
        return;
      }
    }

    // Smooth position and target interpolation
    this.currentPos.lerp(this.desiredPos, this.lerpSpeed * delta);
    this.currentTarget.lerp(this.desiredTarget, this.lerpSpeed * delta);

    // Apply optional camera shake only when cameraShake is enabled and reducedMotion is off
    this.shakeOffset.set(0, 0, 0);
    const settings = GameState.getState()?.settings || {};
    const allowShake = settings.cameraShake !== false && !settings.reducedMotion;
    if (this.shakeIntensity > 0 && allowShake) {
      this.shakeOffset.set(
        (Math.random() - 0.5) * this.shakeIntensity,
        (Math.random() - 0.5) * this.shakeIntensity,
        (Math.random() - 0.5) * this.shakeIntensity
      );
      this.shakeIntensity = Math.max(0, this.shakeIntensity - delta * 0.5);
    } else if (!allowShake) {
      this.shakeIntensity = 0;
    }

    camera.position.copy(this.currentPos).add(this.shakeOffset);
    camera.lookAt(this.currentTarget);
  }
}

export const CinematicCamera = new CinematicCameraSystem();
export default CinematicCamera;
