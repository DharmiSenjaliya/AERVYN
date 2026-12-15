/**
 * AERVYN: Echoes of Time - Three.js AnimationMixer Controller
 * Generates real THREE.AnimationClip tracks (QuaternionKeyframeTrack & VectorKeyframeTrack)
 * for Idle, Walk, Run, Jump, Fall, Land, Turn, Interact, Attack, and Block states,
 * and seamlessly integrates external GLTF/GLB animation clips when supplied.
 */

import * as THREE from 'three';

const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

function quatEuler(rx = 0, ry = 0, rz = 0) {
  const q = new THREE.Quaternion();
  const qx = new THREE.Quaternion().setFromAxisAngle(X_AXIS, rx);
  const qy = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, ry);
  const qz = new THREE.Quaternion().setFromAxisAngle(Z_AXIS, rz);
  q.multiplyQuaternions(qy, qx).multiply(qz);
  return [q.x, q.y, q.z, q.w];
}

function qTrack(nodeName, times, poses) {
  const values = [];
  for (const [rx, ry, rz] of poses) {
    values.push(...quatEuler(rx, ry, rz));
  }
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, values);
}

function pTrack(nodeName, times, positions) {
  const values = [];
  for (const [x, y, z] of positions) {
    values.push(x, y, z);
  }
  return new THREE.VectorKeyframeTrack(`${nodeName}.position`, times, values);
}

export function createProceduralCharacterClips() {
  // 1. IDLE (2.0s breathing loop)
  const idle = new THREE.AnimationClip('idle', 2.0, [
    pTrack('Torso', [0, 1.0, 2.0], [[0, 0.85, 0], [0, 0.885, 0], [0, 0.85, 0]]),
    qTrack('Torso', [0, 1.0, 2.0], [[0, 0, 0], [0.02, 0, 0], [0, 0, 0]]),
    qTrack('LeftLeg', [0, 2.0], [[0, 0, 0], [0, 0, 0]]),
    qTrack('RightLeg', [0, 2.0], [[0, 0, 0], [0, 0, 0]]),
    qTrack('LeftArm', [0, 1.0, 2.0], [[0.04, 0, 0.04], [-0.04, 0, 0.04], [0.04, 0, 0.04]]),
    qTrack('RightArm', [0, 1.0, 2.0], [[-0.04, 0, -0.04], [0.04, 0, -0.04], [-0.04, 0, -0.04]]),
    qTrack('Cape', [0, 1.0, 2.0], [[0.08, 0, 0], [0.14, 0, 0], [0.08, 0, 0]])
  ]);

  // 2. WALK (0.72s stride cycle)
  const walk = new THREE.AnimationClip('walk', 0.72, [
    pTrack('Torso', [0, 0.18, 0.36, 0.54, 0.72], [[0, 0.85, 0], [0, 0.88, 0], [0, 0.85, 0], [0, 0.88, 0], [0, 0.85, 0]]),
    qTrack('Torso', [0, 0.18, 0.36, 0.54, 0.72], [[0.08, 0, 0], [0.08, 0.05, 0], [0.08, 0, 0], [0.08, -0.05, 0], [0.08, 0, 0]]),
    qTrack('LeftLeg', [0, 0.18, 0.36, 0.54, 0.72], [[0, 0, 0], [0.46, 0, 0], [0, 0, 0], [-0.46, 0, 0], [0, 0, 0]]),
    qTrack('RightLeg', [0, 0.18, 0.36, 0.54, 0.72], [[0, 0, 0], [-0.46, 0, 0], [0, 0, 0], [0.46, 0, 0], [0, 0, 0]]),
    qTrack('LeftArm', [0, 0.18, 0.36, 0.54, 0.72], [[0, 0, 0.05], [-0.38, 0, 0.05], [0, 0, 0.05], [0.38, 0, 0.05], [0, 0, 0.05]]),
    qTrack('RightArm', [0, 0.18, 0.36, 0.54, 0.72], [[0, 0, -0.05], [0.38, 0, -0.05], [0, 0, -0.05], [-0.38, 0, -0.05], [0, 0, -0.05]]),
    qTrack('Cape', [0, 0.36, 0.72], [[0.28, 0, 0], [0.38, 0, 0], [0.28, 0, 0]])
  ]);

  // 3. RUN (0.48s sprint cycle)
  const run = new THREE.AnimationClip('run', 0.48, [
    pTrack('Torso', [0, 0.12, 0.24, 0.36, 0.48], [[0, 0.84, 0], [0, 0.90, 0], [0, 0.84, 0], [0, 0.90, 0], [0, 0.84, 0]]),
    qTrack('Torso', [0, 0.12, 0.24, 0.36, 0.48], [[0.22, 0, 0], [0.22, 0.09, 0], [0.22, 0, 0], [0.22, -0.09, 0], [0.22, 0, 0]]),
    qTrack('LeftLeg', [0, 0.12, 0.24, 0.36, 0.48], [[0, 0, 0], [0.78, 0, 0], [0, 0, 0], [-0.78, 0, 0], [0, 0, 0]]),
    qTrack('RightLeg', [0, 0.12, 0.24, 0.36, 0.48], [[0, 0, 0], [-0.78, 0, 0], [0, 0, 0], [0.78, 0, 0], [0, 0, 0]]),
    qTrack('LeftArm', [0, 0.12, 0.24, 0.36, 0.48], [[0, 0, 0.08], [-0.72, 0, 0.08], [0, 0, 0.08], [0.72, 0, 0.08], [0, 0, 0.08]]),
    qTrack('RightArm', [0, 0.12, 0.24, 0.36, 0.48], [[0, 0, -0.08], [0.72, 0, -0.08], [0, 0, -0.08], [-0.72, 0, -0.08], [0, 0, -0.08]]),
    qTrack('Cape', [0, 0.24, 0.48], [[0.62, 0, 0], [0.78, 0, 0], [0.62, 0, 0]])
  ]);

  // 4. JUMP (upward leap pose)
  const jump = new THREE.AnimationClip('jump', 0.4, [
    pTrack('Torso', [0, 0.4], [[0, 0.89, 0], [0, 0.89, 0]]),
    qTrack('Torso', [0, 0.4], [[0.10, 0, 0], [0.10, 0, 0]]),
    qTrack('LeftLeg', [0, 0.4], [[0.48, 0, 0], [0.48, 0, 0]]),
    qTrack('RightLeg', [0, 0.4], [[-0.25, 0, 0], [-0.25, 0, 0]]),
    qTrack('LeftArm', [0, 0.4], [[-0.78, 0, 0.18], [-0.78, 0, 0.18]]),
    qTrack('RightArm', [0, 0.4], [[-0.78, 0, -0.18], [-0.78, 0, -0.18]]),
    qTrack('Cape', [0, 0.4], [[0.64, 0, 0], [0.64, 0, 0]])
  ]);

  // 5. FALL (descending brace pose)
  const fall = new THREE.AnimationClip('fall', 0.5, [
    pTrack('Torso', [0, 0.5], [[0, 0.86, 0], [0, 0.86, 0]]),
    qTrack('Torso', [0, 0.25, 0.5], [[-0.08, 0, 0], [-0.12, 0, 0], [-0.08, 0, 0]]),
    qTrack('LeftLeg', [0, 0.5], [[0.18, 0, 0.08], [0.22, 0, 0.08]]),
    qTrack('RightLeg', [0, 0.5], [[0.24, 0, -0.08], [0.20, 0, -0.08]]),
    qTrack('LeftArm', [0, 0.25, 0.5], [[-1.05, 0, 0.45], [-1.15, 0, 0.52], [-1.05, 0, 0.45]]),
    qTrack('RightArm', [0, 0.25, 0.5], [[-1.05, 0, -0.45], [-1.15, 0, -0.52], [-1.05, 0, -0.45]]),
    qTrack('Cape', [0, 0.25, 0.5], [[0.92, 0, 0], [1.05, 0, 0], [0.92, 0, 0]])
  ]);

  // 6. LAND (impact squash & recovery)
  const land = new THREE.AnimationClip('land', 0.28, [
    pTrack('Torso', [0, 0.1, 0.28], [[0, 0.82, 0], [0, 0.70, 0], [0, 0.85, 0]]),
    qTrack('Torso', [0, 0.1, 0.28], [[0.14, 0, 0], [0.24, 0, 0], [0.02, 0, 0]]),
    qTrack('LeftLeg', [0, 0.1, 0.28], [[-0.18, 0, 0], [-0.34, 0, 0], [0, 0, 0]]),
    qTrack('RightLeg', [0, 0.1, 0.28], [[-0.18, 0, 0], [-0.34, 0, 0], [0, 0, 0]]),
    qTrack('LeftArm', [0, 0.1, 0.28], [[0.22, 0, 0.2], [0.42, 0, 0.28], [0, 0, 0.05]]),
    qTrack('RightArm', [0, 0.1, 0.28], [[0.22, 0, -0.2], [0.42, 0, -0.28], [0, 0, -0.05]]),
    qTrack('Cape', [0, 0.1, 0.28], [[0.45, 0, 0], [0.28, 0, 0], [0.1, 0, 0]])
  ]);

  // 7. TURN (sharp directional pivot)
  const turn = new THREE.AnimationClip('turn', 0.4, [
    pTrack('Torso', [0, 0.2, 0.4], [[0, 0.84, 0], [0, 0.86, 0], [0, 0.84, 0]]),
    qTrack('Torso', [0, 0.2, 0.4], [[0.10, 0.22, 0.08], [0.12, -0.18, -0.08], [0.10, 0.22, 0.08]]),
    qTrack('LeftLeg', [0, 0.2, 0.4], [[0.28, 0, 0], [-0.28, 0, 0], [0.28, 0, 0]]),
    qTrack('RightLeg', [0, 0.2, 0.4], [[-0.28, 0, 0], [0.28, 0, 0], [-0.28, 0, 0]]),
    qTrack('LeftArm', [0, 0.2, 0.4], [[-0.25, 0, 0.18], [0.25, 0, 0.18], [-0.25, 0, 0.18]]),
    qTrack('RightArm', [0, 0.2, 0.4], [[0.25, 0, -0.18], [-0.25, 0, -0.18], [0.25, 0, -0.18]]),
    qTrack('Cape', [0, 0.2, 0.4], [[0.42, 0.12, 0], [0.42, -0.12, 0], [0.42, 0.12, 0]])
  ]);

  // 8. INTERACT
  const interact = new THREE.AnimationClip('interact', 0.5, [
    pTrack('Torso', [0, 0.5], [[0, 0.85, 0], [0, 0.85, 0]]),
    qTrack('Torso', [0, 0.5], [[0.14, -0.15, 0], [0.14, -0.15, 0]]),
    qTrack('RightArm', [0, 0.5], [[-1.35, 0, -0.18], [-1.35, 0, -0.18]]),
    qTrack('LeftArm', [0, 0.5], [[0.12, 0, 0.08], [0.12, 0, 0.08]])
  ]);

  // 9. ATTACK
  const attack = new THREE.AnimationClip('attack', 0.26, [
    qTrack('Torso', [0, 0.13, 0.26], [[0.12, -0.35, 0], [0.18, 0.42, 0], [0.05, 0, 0]]),
    qTrack('RightArm', [0, 0.13, 0.26], [[-2.1, -0.4, -0.4], [-1.5, 0.35, -0.7], [-0.3, 0, -0.1]])
  ]);

  // 10. BLOCK
  const block = new THREE.AnimationClip('block', 0.35, [
    qTrack('Torso', [0, 0.35], [[-0.08, 0, 0], [-0.08, 0, 0]]),
    qTrack('LeftArm', [0, 0.35], [[-1.45, 0.35, -0.35], [-1.45, 0.35, -0.35]]),
    qTrack('RightArm', [0, 0.35], [[-1.45, -0.35, 0.35], [-1.45, -0.35, 0.35]])
  ]);

  return { idle, walk, run, jump, fall, land, turn, interact, attack, block };
}

export class CharacterAnimationMixer {
  constructor(rootObject, externalClips = null) {
    this.root = rootObject;
    this.mixer = new THREE.AnimationMixer(rootObject);
    this.actions = {};
    this.currentState = null;

    const procedural = createProceduralCharacterClips();
    const clipMap = { ...procedural };

    if (Array.isArray(externalClips) && externalClips.length > 0) {
      for (const clip of externalClips) {
        const key = String(clip.name || '').toLowerCase();
        if (key.includes('idle')) clipMap.idle = clip;
        else if (key.includes('run') || key.includes('sprint')) clipMap.run = clip;
        else if (key.includes('walk')) clipMap.walk = clip;
        else if (key.includes('jump')) clipMap.jump = clip;
        else if (key.includes('fall')) clipMap.fall = clip;
        else if (key.includes('land')) clipMap.land = clip;
        else if (key.includes('turn')) clipMap.turn = clip;
      }
    }

    for (const [name, clip] of Object.entries(clipMap)) {
      const action = this.mixer.clipAction(clip);
      if (name === 'land' || name === 'attack') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      this.actions[name] = action;
    }

    this.transitionTo('idle', 0);
  }

  transitionTo(nextState, fadeDuration = 0.16) {
    const resolved = this.actions[nextState] ? nextState : 'idle';
    if (this.currentState === resolved) return;

    const nextAction = this.actions[resolved];
    const prevAction = this.currentState ? this.actions[this.currentState] : null;

    nextAction.reset();
    nextAction.enabled = true;
    nextAction.setEffectiveWeight(1);
    nextAction.play();

    if (prevAction && prevAction !== nextAction && fadeDuration > 0) {
      nextAction.crossFadeFrom(prevAction, fadeDuration, false);
    } else if (prevAction && prevAction !== nextAction) {
      prevAction.stop();
    }

    this.currentState = resolved;
  }

  update(delta, stateName = 'idle') {
    const fadeMap = {
      idle: 0.22,
      walk: 0.16,
      run: 0.14,
      jump: 0.08,
      fall: 0.14,
      land: 0.06,
      turn: 0.1,
      interact: 0.1,
      attack: 0.06,
      block: 0.1
    };
    this.transitionTo(stateName, fadeMap[stateName] ?? 0.15);
    this.mixer.update(Math.min(delta, 0.05));
  }

  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.actions = {};
  }
}

export default CharacterAnimationMixer;
