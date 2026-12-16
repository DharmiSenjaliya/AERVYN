/**
 * AERVYN: Echoes of Time - 3D Spatial Audio Manager
 * Coordinates Web Audio PannerNode emitters, distance attenuation, directional HRTF stereo panning,
 * and active AudioListener orientation tracking from the active Three.js camera.
 */

import * as THREE from 'three';
import AudioMixer from './AudioMixer';
import AudioManager from './AudioManager';
import GameState from '../engine/GameState';

class SpatialAudioManagerSystem {
  constructor() {
    this.emitters = new Map();
    this._tempForward = new THREE.Vector3(0, 0, -1);
    this._tempUp = new THREE.Vector3(0, 1, 0);
  }

  registerEmitter(id, metadata = {}) {
    this.emitters.set(id, { id, ...metadata, registeredAt: Date.now() });
  }

  unregisterEmitter(id) {
    this.emitters.delete(id);
  }

  getActiveEmitterCount() {
    return this.emitters.size;
  }

  createPanner(ctx, position = [0, 0, 0], maxDistance = 24, rolloff = 1.6) {
    if (!ctx || typeof ctx.createPanner !== 'function') return null;
    try {
      const panner = ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 2.0;
      panner.maxDistance = maxDistance;
      panner.rolloffFactor = rolloff;
      const now = ctx.currentTime;
      if (panner.positionX) {
        panner.positionX.setValueAtTime(position[0] || 0, now);
        panner.positionY.setValueAtTime(position[1] || 0, now);
        panner.positionZ.setValueAtTime(position[2] || 0, now);
      } else if (panner.setPosition) {
        panner.setPosition(position[0] || 0, position[1] || 0, position[2] || 0);
      }
      return panner;
    } catch {
      return null;
    }
  }

  syncListenerFromCamera(camera) {
    if (!camera || !AudioMixer.ctx) return;
    if (typeof camera.getWorldDirection === 'function') {
      camera.getWorldDirection(this._tempForward);
    }
    AudioManager.setListenerTransform(camera.position, this._tempForward, camera.up || this._tempUp);
  }

  shouldPlaySpatial() {
    return !AudioMixer.isMuted && GameState.getState().currentScene === 'playing';
  }
}

export const SpatialAudioManager = new SpatialAudioManagerSystem();
export default SpatialAudioManager;
