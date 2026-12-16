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

  // 9. ATTACK (Light Attack)
  const attack = new THREE.AnimationClip('attack', 0.26, [
    qTrack('Torso', [0, 0.13, 0.26], [[0.12, -0.35, 0], [0.18, 0.42, 0], [0.05, 0, 0]]),
    qTrack('RightArm', [0, 0.13, 0.26], [[-2.1, -0.4, -0.4], [-1.5, 0.35, -0.7], [-0.3, 0, -0.1]])
  ]);

  // 10. HEAVY ATTACK (Two-handed Chrono Cleave)
  const heavy_attack = new THREE.AnimationClip('heavy_attack', 0.44, [
    pTrack('Torso', [0, 0.18, 0.44], [[0, 0.90, 0], [0, 0.78, 0], [0, 0.85, 0]]),
    qTrack('Torso', [0, 0.18, 0.44], [[-0.18, -0.45, 0], [0.32, 0.55, 0], [0.05, 0, 0]]),
    qTrack('RightArm', [0, 0.18, 0.44], [[-2.65, -0.25, -0.25], [-0.45, 0.25, -0.65], [-0.15, 0, -0.05]]),
    qTrack('LeftArm', [0, 0.18, 0.44], [[-2.35, 0.25, 0.25], [-0.45, -0.25, 0.55], [-0.1, 0, 0.05]])
  ]);

  // 11. BLOCK
  const block = new THREE.AnimationClip('block', 0.35, [
    qTrack('Torso', [0, 0.35], [[-0.08, 0, 0], [-0.08, 0, 0]]),
    qTrack('LeftArm', [0, 0.35], [[-1.45, 0.35, -0.35], [-1.45, 0.35, -0.35]]),
    qTrack('RightArm', [0, 0.35], [[-1.45, -0.35, 0.35], [-1.45, -0.35, 0.35]])
  ]);

  // 12. DODGE (Chrono Dash Evasion)
  const dodge = new THREE.AnimationClip('dodge', 0.3, [
    pTrack('Torso', [0, 0.14, 0.3], [[0, 0.82, 0], [0, 0.66, 0], [0, 0.85, 0]]),
    qTrack('Torso', [0, 0.14, 0.3], [[0.35, 0, 0.12], [0.48, 0, 0.18], [0.08, 0, 0]]),
    qTrack('LeftLeg', [0, 0.14, 0.3], [[0.45, 0, 0], [0.75, 0, 0], [0, 0, 0]]),
    qTrack('RightLeg', [0, 0.14, 0.3], [[-0.55, 0, 0], [-0.75, 0, 0], [0, 0, 0]]),
    qTrack('Cape', [0, 0.15, 0.3], [[0.75, 0, 0], [0.95, 0, 0], [0.25, 0, 0]])
  ]);

  // 13. HIT REACTION
  const hit = new THREE.AnimationClip('hit', 0.28, [
    pTrack('Torso', [0, 0.1, 0.28], [[0, 0.85, 0], [0, 0.81, -0.05], [0, 0.85, 0]]),
    qTrack('Torso', [0, 0.1, 0.28], [[-0.12, 0.15, 0], [-0.28, -0.18, 0.08], [0, 0, 0]]),
    qTrack('LeftArm', [0, 0.1, 0.28], [[0.2, 0, 0.25], [0.55, 0, 0.48], [0, 0, 0.05]]),
    qTrack('RightArm', [0, 0.1, 0.28], [[0.2, 0, -0.25], [0.55, 0, -0.48], [0, 0, -0.05]])
  ]);

  // 14. DEATH (Defeat Collapse)
  const death = new THREE.AnimationClip('death', 0.75, [
    pTrack('Torso', [0, 0.35, 0.75], [[0, 0.85, 0], [0, 0.48, 0], [0, 0.18, 0]]),
    qTrack('Torso', [0, 0.35, 0.75], [[0, 0, 0], [0.65, 0.15, 0.2], [1.45, 0.2, 0.3]]),
    qTrack('LeftArm', [0, 0.75], [[0, 0, 0.2], [0.4, 0, 0.85]]),
    qTrack('RightArm', [0, 0.75], [[0, 0, -0.2], [0.4, 0, -0.85]])
  ]);

  return {
    idle,
    walk,
    run,
    jump,
    fall,
    land,
    turn,
    interact,
    attack,
    heavy_attack,
    block,
    dodge,
    hit,
    death
  };
}

export function resolveExternalClipKey(clipName = '') {
  const key = String(clipName).toLowerCase();
  if (key.includes('heavy') || key.includes('smash') || key.includes('cleave')) return 'heavy_attack';
  if (key.includes('dodge') || key.includes('roll') || key.includes('evade') || key.includes('dash')) return 'dodge';
  if (key.includes('death') || key.includes('die') || key.includes('defeat') || key.includes('ko')) return 'death';
  if (key.includes('hit') || key.includes('hurt') || key.includes('impact') || key.includes('damage')) return 'hit';
  if (key.includes('block') || key.includes('guard') || key.includes('shield')) return 'block';
  if (key.includes('attack') || key.includes('slash') || key.includes('strike') || key.includes('punch')) return 'attack';
  if (key.includes('interact') || key.includes('use') || key.includes('activate')) return 'interact';
  if (key.includes('talk') || key.includes('speak')) return 'talk';
  if (key.includes('slam')) return 'slam';
  if (key.includes('barrage') || key.includes('cast') || key.includes('shockwave')) return 'barrage';
  if (key.includes('enrage') || key.includes('roar')) return 'enrage';
  if (key.includes('run') || key.includes('sprint') || key.includes('chase')) return 'run';
  if (key.includes('walk') || key.includes('patrol')) return 'walk';
  if (key.includes('jump') || key.includes('leap')) return 'jump';
  if (key.includes('fall')) return 'fall';
  if (key.includes('land')) return 'land';
  if (key.includes('turn')) return 'turn';
  if (key.includes('idle') || key.includes('stand') || key.includes('breath')) return 'idle';
  return null;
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
        const mapped = resolveExternalClipKey(clip.name);
        if (mapped && Object.prototype.hasOwnProperty.call(clipMap, mapped)) {
          clipMap[mapped] = clip;
        }
      }
    }

    const oneShotStates = new Set(['land', 'attack', 'heavy_attack', 'dodge', 'hit', 'death']);
    for (const [name, clip] of Object.entries(clipMap)) {
      const action = this.mixer.clipAction(clip);
      if (oneShotStates.has(name)) {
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
      heavy_attack: 0.08,
      block: 0.1,
      dodge: 0.05,
      hit: 0.05,
      death: 0.12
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

/**
 * Lightweight External GLTF Clip Driver for NPCs, Enemies, and Bosses.
 * Maps loaded GLB animation clips smoothly with crossfades and handles disposal cleanly.
 */
export class EntityAnimationDriver {
  constructor(rootObject, clips = []) {
    this.root = rootObject;
    this.mixer = new THREE.AnimationMixer(rootObject);
    this.actions = {};
    this.currentState = null;

    const oneShotStates = new Set(['attack', 'heavy_attack', 'hit', 'death', 'interact', 'slam', 'cleave']);
    if (Array.isArray(clips)) {
      for (const clip of clips) {
        const mapped = resolveExternalClipKey(clip.name) || String(clip.name || '').toLowerCase();
        if (!mapped || this.actions[mapped]) continue;
        const action = this.mixer.clipAction(clip);
        if (oneShotStates.has(mapped)) {
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
        } else {
          action.setLoop(THREE.LoopRepeat, Infinity);
        }
        this.actions[mapped] = action;
      }
    }

    this.transitionTo('idle', 0);
  }

  hasActions() {
    return Object.keys(this.actions).length > 0;
  }

  transitionTo(stateName = 'idle', fadeDuration = 0.16) {
    const aliasFallbacks = {
      patrol: ['walk', 'idle'],
      chase: ['run', 'walk', 'idle'],
      talk: ['talk', 'interact', 'idle'],
      slam: ['slam', 'heavy_attack', 'attack', 'idle'],
      cleave: ['cleave', 'heavy_attack', 'attack', 'idle'],
      barrage: ['barrage', 'interact', 'attack', 'idle'],
      enrage: ['enrage', 'attack', 'idle']
    };
    const candidates = [stateName, ...(aliasFallbacks[stateName] || []), 'idle'];
    const resolved = candidates.find((k) => Boolean(this.actions[k]));
    if (!resolved || this.currentState === resolved) return;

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
    this.transitionTo(stateName, 0.14);
    this.mixer.update(Math.min(delta, 0.05));
  }

  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.actions = {};
  }
}

export default CharacterAnimationMixer;
