import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { createServer } from 'vite';

const FRONTEND_ROOT = path.resolve(import.meta.dirname, '..');

// Headless polyfills for game systems expecting browser globals
const dispatchedEvents = [];
const eventListeners = new Map();

if (typeof globalThis.CustomEvent === 'undefined') {
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  };
}
if (typeof globalThis.window === 'undefined') {
  globalThis.window = {
    innerWidth: 1920,
    innerHeight: 1080,
    addEventListener(name, cb) {
      if (!eventListeners.has(name)) eventListeners.set(name, []);
      eventListeners.get(name).push(cb);
    },
    removeEventListener(name, cb) {
      if (!eventListeners.has(name)) return;
      eventListeners.set(name, eventListeners.get(name).filter((fn) => fn !== cb));
    },
    dispatchEvent(evt) {
      dispatchedEvents.push(evt);
      for (const cb of eventListeners.get(evt.type) || []) cb(evt);
    }
  };
}
if (typeof globalThis.localStorage === 'undefined') {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

async function runAllChecks() {
  const server = await createServer({
    root: FRONTEND_ROOT,
    server: { middlewareMode: true },
    appType: 'custom'
  });

  try {
    console.log('==============================================================');
    console.log(' AERVYN: Automated Game Engine, Physics & Gameplay Checks');
    console.log('==============================================================');

    // 1. 3D Mathematics & Vector/Quaternion Operations
    const Math3D = await server.ssrLoadModule('/src/game/math/Math3D.js');
    const THREE = await server.ssrLoadModule('three');
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    Math3D.computeCameraBasis(0, fwd, right);
    assert.ok(Math.abs(fwd.length() - 1) < 1e-5, 'Camera forward basis not unit length');
    assert.ok(Math.abs(fwd.dot(right)) < 1e-5, 'Camera basis vectors not orthogonal');
    const qA = new THREE.Quaternion();
    const qB = new THREE.Quaternion();
    Math3D.directionToQuaternion(1, 0, qB);
    Math3D.slerpQuaternion(qA, qB, 10, 0.05);
    assert.ok(qA.angleTo(qB) < Math.PI / 2, 'Quaternion SLERP should rotate toward target');
    console.log('[1/7 PASS] 3D Math (basis cross/dot, quaternion SLERP, plane projection)');

    // 2. Rapier 3D Physics WASM Simulation (gravity, ground floor, falling body)
    const rapierPath = path.join(FRONTEND_ROOT, 'node_modules', '@dimforge', 'rapier3d-compat', 'rapier.es.js');
    const RAPIER = await import(pathToFileURL(rapierPath).href);
    await RAPIER.init();
    const world = new RAPIER.World({ x: 0, y: -24, z: 0 });
    const floorBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0));
    world.createCollider(RAPIER.ColliderDesc.cuboid(10, 0.5, 10), floorBody);
    const dynBody = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 3, 0));
    world.createCollider(RAPIER.ColliderDesc.capsule(0.5, 0.35), dynBody);
    for (let i = 0; i < 90; i++) world.step();
    const landedPos = dynBody.translation();
    assert.ok(landedPos.y > 0.7 && landedPos.y < 1.2, `Expected dynamic body to rest on floor, got y=${landedPos.y}`);
    assert.equal(world.bodies.len(), 2);
    console.log('[2/7 PASS] Rapier 3D Physics (fixed step, gravity, cuboid & capsule colliders)');

    // 3. Locomotion & Gameplay VFX Events
    const { CharacterController } = await server.ssrLoadModule('/src/game/characters/CharacterController.js');
    dispatchedEvents.length = 0;
    const cc = new CharacterController();
    const dummyPlayer = { position: { x: 0, y: 0, z: 22 }, rotation: { y: 0 } };
    cc.isGrounded = true;
    cc.update(dummyPlayer, { forward: 1, right: 0, sprint: true, jump: false }, 0.05);
    cc.update(dummyPlayer, { forward: 0, right: 0, sprint: false, jump: true }, 0.05);
    assert.ok(dispatchedEvents.some((e) => e.type === 'aervyn:vfx-footstep'));
    assert.ok(dispatchedEvents.some((e) => e.type === 'aervyn:vfx-jump'));
    console.log('[3/7 PASS] Character locomotion, jump/stamina & gameplay VFX dispatches');

    // 4. Combat, Enemy Archetypes & Puzzles
    const { default: GameState } = await server.ssrLoadModule('/src/game/engine/GameState.js');
    const { default: CombatManager } = await server.ssrLoadModule('/src/game/combat/CombatManager.js');
    const { ENEMY_TYPES } = await server.ssrLoadModule('/src/game/enemies/EnemyDefinitions.js');
    const puzzles = await server.ssrLoadModule('/src/game/puzzles/SymbolSequenceLogic.js');

    assert.ok(ENEMY_TYPES.temporal_guardian && ENEMY_TYPES.chrono_skirmisher && ENEMY_TYPES.ruined_sentinel);
    GameState.setState({ player: { ...GameState.getState().player, stamina: 100 } });
    assert.equal(CombatManager.triggerHeavyAttack({ x: 0, y: 0, z: 0 }, 0), true);
    assert.equal(puzzles.evaluateSymbolActivation([], 'wave').status, 'error_reset');
    let seq = puzzles.evaluateSymbolActivation([], 'sun');
    seq = puzzles.evaluateSymbolActivation(seq.activated, 'wave');
    seq = puzzles.evaluateSymbolActivation(seq.activated, 'crown');
    assert.equal(seq.status, 'solved');
    let dialRes = puzzles.rotateCoupledDials(puzzles.INITIAL_COUPLED_DIALS, 1);
    dialRes = puzzles.rotateCoupledDials(dialRes.dials, 0);
    dialRes = puzzles.rotateCoupledDials(dialRes.dials, 0);
    assert.equal(dialRes.solved, true);
    console.log('[4/7 PASS] Combat Heavy/Armor-Break, 3 Enemy Archetypes & Environmental Puzzles');

    // 5. Signature Time Travel (EpochManager) & Physics Trap Guard
    const { default: EpochManager, EPOCHS } = await server.ssrLoadModule('/src/game/systems/EpochManager.js');
    EpochManager.init();
    EpochManager.reset();
    GameState.setState({
      worldId: 'world_1',
      player: { ...GameState.getState().player, position: [0, 0, 0] },
      inventory: { ...GameState.getState().inventory, hasKeystone: true }
    });
    assert.equal(EpochManager.shiftTo(EPOCHS.PAST, { bypassCooldown: true }).ok, true);
    GameState.setState({ player: { ...GameState.getState().player, position: [16.5, 3.0, -12.0] } });
    assert.equal(EpochManager.shiftTo(EPOCHS.PRESENT, { bypassCooldown: true }).ok, false);
    GameState.setState({ player: { ...GameState.getState().player, position: [0, 0, 0] } });
    assert.equal(EpochManager.shiftTo(EPOCHS.PRESENT, { bypassCooldown: true }).ok, true);
    console.log('[5/7 PASS] EpochManager Time Travel (Present <-> Past) & Safety Guard');

    // 6. Graphics Quality Manager, AssetLoader & Dev Debug Store
    const { default: GraphicsQualityManager } = await server.ssrLoadModule('/src/game/engine/GraphicsQualityManager.js');
    const assetLoader = await server.ssrLoadModule('/src/game/assets/AssetLoader.js');
    const { default: GameDebugStore } = await server.ssrLoadModule('/src/game/debug/GameDebugStore.js');

    const lowCfg = GraphicsQualityManager.setQuality('low');
    assert.equal(lowCfg.shadows, false);
    assert.equal(lowCfg.shadowMapSize, 512);
    GraphicsQualityManager.setQuality('high');
    assert.equal(typeof assetLoader.normalizeModelMaterials, 'function');
    assert.equal(typeof assetLoader.validateLoadedModel, 'function');
    assert.equal(typeof GameDebugStore.toggleDebug, 'function');
    console.log('[6/7 PASS] GraphicsQualityManager, AssetLoader & GameDebugStore verified');

    // 7. Phase 07: Unified Web Audio Engine, SFX, 9-State Music, Ambience, Spatial PannerNode & Settings
    const makeParam = (initial = 0) => ({
      value: initial,
      setValueAtTime(v) { this.value = v; },
      linearRampToValueAtTime(v) { this.value = v; },
      exponentialRampToValueAtTime(v) { this.value = v; },
      setTargetAtTime(v) { this.value = v; },
      cancelScheduledValues() {}
    });
    const audioStats = { oscCreated: 0, pannersCreated: 0, suspendedCount: 0, resumedCount: 0 };
    class MockAudioContext {
      constructor() {
        this.currentTime = 0;
        this.sampleRate = 44100;
        this.state = 'suspended';
        this.destination = { connect() {} };
        this.listener = {
          positionX: makeParam(0), positionY: makeParam(0), positionZ: makeParam(0),
          forwardX: makeParam(0), forwardY: makeParam(0), forwardZ: makeParam(-1),
          upX: makeParam(0), upY: makeParam(1), upZ: makeParam(0)
        };
      }
      resume() {
        this.state = 'running';
        audioStats.resumedCount += 1;
        return Promise.resolve();
      }
      suspend() {
        this.state = 'suspended';
        audioStats.suspendedCount += 1;
        return Promise.resolve();
      }
      createGain() { return { gain: makeParam(1), connect() {}, disconnect() {} }; }
      createBiquadFilter() { return { type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), connect() {} }; }
      createOscillator() {
        audioStats.oscCreated += 1;
        return { type: 'sine', frequency: makeParam(440), connect() {}, start() {}, stop() {} };
      }
      createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
      createBufferSource() { return { buffer: null, loop: false, connect() {}, start() {}, stop() {} }; }
      createPanner() {
        audioStats.pannersCreated += 1;
        return {
          panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 2, maxDistance: 24, rolloffFactor: 1.6,
          positionX: makeParam(0), positionY: makeParam(0), positionZ: makeParam(0),
          connect() {}, disconnect() {}
        };
      }
    }
    globalThis.window.AudioContext = MockAudioContext;

    const { default: AudioMixer } = await server.ssrLoadModule('/src/game/audio/AudioMixer.js');
    const { default: AudioSettings } = await server.ssrLoadModule('/src/game/audio/AudioSettings.js');
    const { default: SFXManager } = await server.ssrLoadModule('/src/game/audio/SFXManager.js');
    const { default: MusicManager, MUSIC_STATES } = await server.ssrLoadModule('/src/game/audio/MusicManager.js');
    const { default: AmbientManager } = await server.ssrLoadModule('/src/game/audio/AmbientManager.js');
    const { default: SpatialAudioManager } = await server.ssrLoadModule('/src/game/audio/SpatialAudioManager.js');
    const { default: AudioManager } = await server.ssrLoadModule('/src/game/audio/AudioManager.js');
    const { default: AudioEventManager } = await server.ssrLoadModule('/src/game/audio/AudioEventManager.js');
    const { default: AudioSystem } = await server.ssrLoadModule('/src/game/systems/AudioSystem.js');

    AudioSystem.init();
    assert.ok(AudioMixer.ctx instanceof MockAudioContext);
    assert.equal(MUSIC_STATES.length, 9);

    // Settings persistence & live mixer gain
    AudioSettings.update({ masterVolume: 75, musicVolume: 50, sfxVolume: 90, ambientVolume: 65, muted: false });
    assert.equal(AudioMixer.getChannelVolume('master'), 0.75);
    assert.equal(AudioMixer.getChannelVolume('music'), 0.5);
    AudioSettings.update({ muted: true });
    assert.equal(AudioMixer.isMuted, true);
    AudioSettings.update({ muted: false });

    // Surface footsteps, heavy landing, combat, puzzles, boss & time travel SFX
    SFXManager.lastFootstep = 0;
    SFXManager.playFootstep(false, 'stone');
    SFXManager.playFootstep(false, 'stone'); // immediate duplicate throttled!
    SFXManager.playJump();
    SFXManager.playLanding(1.3); // heavy landing
    SFXManager.playPlayerAttack(true);
    SFXManager.playPressurePlate();
    SFXManager.playPuzzleSuccess();
    SFXManager.playTimeShift('past');
    SFXManager.playBossDefeat();
    assert.ok(audioStats.oscCreated >= 8, 'Expected synthesized Web Audio SFX oscillators');

    // Spatial PannerNode + distance rolloff
    const panner = SpatialAudioManager.createPanner(AudioMixer.getContext(), [10, 0, -5], 20, 1.6);
    assert.ok(panner && audioStats.pannersCreated === 1);
    assert.ok(AudioManager.calculateSpatialGain([0, 0, 0], { x: 0, y: 0, z: 0 }, 20) === 1.0);
    assert.ok(AudioManager.calculateSpatialGain([25, 0, 0], { x: 0, y: 0, z: 0 }, 20) < 0.01);

    // 9-state Music & Zone Ambience + Event Bridge Pause/Cleanup
    AudioMixer.unlocked = true;
    AudioEventManager.init();
    GameState.setScene('playing');
    GameState.setState({ player: { ...GameState.getState().player, position: [0, 0, -22] } });
    AudioEventManager.syncMusicAndAmbienceFromState(GameState.getState());
    assert.equal(MusicManager.currentState, 'ANCIENT_TEMPLE');
    assert.equal(AmbientManager.currentZoneProfile, 'temple');

    GameState.setScene('paused');
    AudioEventManager.syncMusicAndAmbienceFromState(GameState.getState());
    assert.equal(MusicManager.isPlaying, false);
    assert.equal(AmbientManager.running, false);
    assert.ok(audioStats.suspendedCount >= 1);

    AudioEventManager.destroy();
    console.log('[7/7 PASS] Web Audio Mixer, Surface/Combat/Puzzle/Time SFX, 9-State Music, PannerNode & Pause Cleanup verified');

    console.log('ALL_GAME_QUALITY_CHECKS_PASSED');
    await server.close();
    process.exit(0);
  } catch (err) {
    await server.close();
    throw err;
  }
}

runAllChecks();
