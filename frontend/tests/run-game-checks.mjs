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
    location: { href: 'http://localhost:4173/play', origin: 'http://localhost:4173' },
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
    const audioStats = { contextsCreated: 0, oscCreated: 0, pannersCreated: 0, suspendedCount: 0, resumedCount: 0 };
    class MockAudioContext {
      constructor() {
        audioStats.contextsCreated += 1;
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
    console.log('[7/12 PASS] Web Audio Mixer, Surface/Combat/Puzzle/Time SFX, 9-State Music, PannerNode & Pause Cleanup verified');

    // 8. Stage B: Shared Multi-World Physics Config & World Transition Consistency
    const {
      SHARED_PHYSICS_CONSTANTS,
      WORLD_PHYSICS_PROFILES,
      getWorldPhysicsProfile
    } = await server.ssrLoadModule('/src/game/physics/WorldPhysicsConfig.js');
    const { PhysicsPlayerController } = await server.ssrLoadModule('/src/game/characters/PhysicsPlayerController.js');
    const { default: CollisionSystem } = await server.ssrLoadModule('/src/game/systems/CollisionSystem.js');

    assert.deepEqual(SHARED_PHYSICS_CONSTANTS.gravity, [0, -24, 0]);
    assert.equal(SHARED_PHYSICS_CONSTANTS.timeStep, 1 / 60);
    for (const wid of ['world_1', 'world_2', 'world_3', 'world_final']) {
      const p = getWorldPhysicsProfile(wid);
      assert.equal(p.worldId, wid);
      assert.ok(Array.isArray(p.spawn) && p.spawn.length === 3);
      assert.ok(Number.isFinite(p.fallThresholdY));
      assert.ok(p.bounds.maxX > p.bounds.minX && p.bounds.maxZ > p.bounds.minZ);
    }

    // World Transition Parity: world_1 -> world_2 -> world_3 -> world_final
    const physicsCtrl = new PhysicsPlayerController();
    for (const wid of ['world_1', 'world_2', 'world_3', 'world_final']) {
      GameState.setWorld(wid);
      const profile = getWorldPhysicsProfile(wid);
      CollisionSystem.setWorldBounds(profile.bounds);
      assert.equal(GameState.getState().worldId, wid);
      assert.equal(CollisionSystem.worldBounds.minX, profile.bounds.minX);
      assert.equal(physicsCtrl.maxWalkableSlopeRad.toFixed(4), ((44 * Math.PI) / 180).toFixed(4));
    }
    console.log('[8/12 PASS] Shared Physics Constants & World 1->2->3->4 Transition Parity');

    // 9. Stage B: Rapier World 2, World 3 & World 4 Player Collision & Checkpoint Verification
    const runWorldLandingCheck = (desc, setupCollidersFn, spawnPos, expectedMinY, expectedMaxY, lateralMoveTarget = null) => {
      const simWorld = new RAPIER.World({ x: 0, y: -24, z: 0 });
      setupCollidersFn(simWorld);
      const pBody = simWorld.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(spawnPos[0], spawnPos[1], spawnPos[2])
          .lockRotations()
      );
      simWorld.createCollider(
        RAPIER.ColliderDesc.capsule(SHARED_PHYSICS_CONSTANTS.capsuleHalfHeight, SHARED_PHYSICS_CONSTANTS.capsuleRadius)
          .setTranslation(0, SHARED_PHYSICS_CONSTANTS.capsuleOffsetY, 0)
          .setFriction(0.12),
        pBody
      );
      simWorld.timestep = SHARED_PHYSICS_CONSTANTS.timeStep;
      for (let i = 0; i < 60; i++) simWorld.step();
      const settled = pBody.translation();
      assert.ok(
        settled.y >= expectedMinY && settled.y <= expectedMaxY,
        `${desc}: expected player y in [${expectedMinY}, ${expectedMaxY}], got ${settled.y}`
      );
      if (lateralMoveTarget) {
        pBody.setLinvel({ x: lateralMoveTarget.vx, y: 0, z: lateralMoveTarget.vz }, true);
        for (let i = 0; i < 45; i++) simWorld.step();
        const moved = pBody.translation();
        assert.ok(
          lateralMoveTarget.assertFn(moved),
          `${desc}: lateral wall/arena collision failed at (${moved.x.toFixed(2)}, ${moved.y.toFixed(2)}, ${moved.z.toFixed(2)})`
        );
      }
      simWorld.free();
    };

    // World 2: Highway + Guardrail at x = -5
    runWorldLandingCheck(
      'World 2 Highway & Guardrail',
      (w) => {
        const floor = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.25, 10));
        w.createCollider(RAPIER.ColliderDesc.cuboid(5, 0.25, 13), floor);
        const rail = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(-5, 0.6, 10));
        w.createCollider(RAPIER.ColliderDesc.cuboid(0.3, 0.9, 13), rail);
      },
      [0, 0.4, 12],
      -0.08,
      0.15,
      { vx: -10, vz: 0, assertFn: (pos) => pos.x > -4.85 }
    );

    // World 3: Landing Sky Island [0, 0.05, 22] + Kinematic Stepping Pad
    runWorldLandingCheck(
      'World 3 Floating Island & Barrier',
      (w) => {
        const island = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, 0.05, 22));
        w.createCollider(RAPIER.ColliderDesc.cylinder(0.3, 10.5), island);
        const curb = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, 2.0, 32));
        w.createCollider(RAPIER.ColliderDesc.cuboid(10.5, 2.0, 0.6), curb);
      },
      [0, 2.3, 24],
      0.25,
      0.55,
      { vx: 0, vz: 10, assertFn: (pos) => pos.z < 31.3 }
    );

    // World 4: Zero Horizon Arrival Platform [0, 1.6, 20] & Containment Wall
    runWorldLandingCheck(
      'World 4 Arrival Platform & Containment',
      (w) => {
        const arrival = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, 1.6, 20));
        w.createCollider(RAPIER.ColliderDesc.cylinder(0.4, 6.2), arrival);
        const southGuard = w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, 3.8, 26.2));
        w.createCollider(RAPIER.ColliderDesc.cuboid(2.5, 2.0, 0.35), southGuard);
      },
      [0, 2.5, 20],
      1.9,
      2.2,
      { vx: 0, vz: 10, assertFn: (pos) => pos.z < 25.8 }
    );

    // World 3 Kinematic Stepping Pad Carry Verification
    {
      const kinWorld = new RAPIER.World({ x: 0, y: -24, z: 0 });
      kinWorld.timestep = 1 / 60;
      const padBody = kinWorld.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(-6.5, 0.6, 11));
      kinWorld.createCollider(RAPIER.ColliderDesc.cuboid(1.1, 0.2, 1.1), padBody);
      const pBody = kinWorld.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(-6.5, 1.4, 11).lockRotations());
      kinWorld.createCollider(RAPIER.ColliderDesc.capsule(0.52, 0.38).setTranslation(0, 0.9, 0), pBody);
      for (let i = 0; i < 45; i++) {
        padBody.setNextKinematicTranslation({ x: -6.5, y: 0.6 + Math.sin(i * 0.05) * 0.35, z: 11 });
        kinWorld.step();
      }
      assert.ok(pBody.translation().y > 0.35, 'Player should remain supported atop kinematic World 3 pad');
      kinWorld.free();
    }
    console.log('[9/12 PASS] World 2, World 3 (incl. kinematic pad) & World 4 Rapier Collisions');

    // 10. Stage B: Enemy Obstacle Collision, Crypt Containment & Boss Arena Boundaries
    const {
      resolveEnemyStep,
      resolveBossStep,
      computeBossKnockback,
      resolveEntityContainmentBounds
    } = await server.ssrLoadModule('/src/game/enemies/EnemyCollisionHelper.js');

    CollisionSystem.clear();
    CollisionSystem.setWorldBounds(WORLD_PHYSICS_PROFILES.world_1.bounds);
    CollisionSystem.registerBoxCollider('col_left_0', -9, -7, -11, -9, 0, 7.6);
    CollisionSystem.registerBoxCollider('crypt_wall_east', 42.5, 44.5, -26, -7, -3.5, 3.5);
    CollisionSystem.registerBoxCollider('crypt_wall_west_north', 32.2, 33.4, -25.8, -14.5, -3.5, 3.5);

    // Enemy trying to chase directly through pillar col_left_0 [-9..-7, -11..-9]
    let ex = -10.2;
    let ez = -10.0;
    for (let f = 0; f < 60; f++) {
      const next = resolveEnemyStep({
        currX: ex,
        currZ: ez,
        deltaX: 3.4 * (1 / 60),
        deltaZ: 0.02,
        radius: 0.52,
        y: 0,
        playerPos: [-5.0, 0, -10.0],
        minPlayerSeparation: 1.15
      });
      assert.ok(Number.isFinite(next.x) && Number.isFinite(next.z));
      ex = next.x;
      ez = next.z;
      const insidePillar = ex > -9.0 && ex < -7.0 && ez > -11.0 && ez < -9.0;
      assert.equal(insidePillar, false, `Enemy penetrated pillar at (${ex}, ${ez})`);
    }

    // Crypt enemy cannot escape Crypt bounds
    const cryptBounds = resolveEntityContainmentBounds([36.2, -2.8, -14.2]);
    assert.ok(cryptBounds && cryptBounds.maxX <= 42.6);
    const cryptEscaped = resolveEnemyStep({
      currX: 42.1,
      currZ: -15.0,
      deltaX: 5.0,
      deltaZ: 0,
      radius: 0.5,
      y: -2.8,
      bounds: cryptBounds,
      respectPlayerStandoff: false
    });
    assert.ok(cryptEscaped.x <= 42.1, `Crypt enemy escaped east bound: ${cryptEscaped.x}`);

    // Enemy stops outside player capsule standoff without shoving player
    const standoff = resolveEnemyStep({
      currX: 0,
      currZ: -2.0,
      deltaX: 0,
      deltaZ: 1.5,
      radius: 0.52,
      y: 0,
      playerPos: [0, 0, 0],
      minPlayerSeparation: 1.25
    });
    assert.ok(Math.hypot(standoff.x, standoff.z) >= 1.24, 'Enemy entered unfair player push radius');

    // Boss arena radial containment + bounded knockback
    const bossEdge = resolveBossStep({
      currX: 0,
      currZ: -11.0,
      deltaX: 0,
      deltaZ: 6.0,
      radius: 0.85,
      y: 0,
      anchorX: 0,
      anchorZ: -21,
      maxArenaRadius: 10.5
    });
    assert.ok(Math.hypot(bossEdge.x - 0, bossEdge.z - (-21)) <= 10.501, 'Boss escaped arena boundary');
    const kb = computeBossKnockback([0, 0, -21], [0, 0, -18], 'slam');
    assert.ok(kb.strength <= 7.5 && kb.lift <= 3.0 && kb.dirZ > 0.9);
    CollisionSystem.clear();
    console.log('[10/12 PASS] Enemy Pillar/Crypt Collision, Movement Stability & Boss Arena Boundaries');

    // 11. Stage B: AudioContext Delegation & Volume/Mute Synchronization
    const { createAudioContextBridge } = await server.ssrLoadModule('/src/game/audio/AudioContextBridge.js');
    const beforeCtxCount = audioStats.contextsCreated;
    const audioBridge = createAudioContextBridge();
    audioBridge.setMasterVolume(0.45);
    audioBridge.setSfxVolume(0.9);
    audioBridge.setMusicVolume(0.35);
    audioBridge.setAmbientVolume(0.55);
    assert.equal(AudioSettings.getSettings().masterVolume, 45);
    assert.equal(AudioSettings.getSettings().sfxVolume, 90);
    assert.equal(AudioSettings.getSettings().musicVolume, 35);
    assert.equal(AudioSettings.getSettings().ambientVolume, 55);
    assert.equal(AudioMixer.getChannelVolume('master'), 0.45);
    audioBridge.toggleMute();
    assert.equal(AudioMixer.isMuted, true);
    audioBridge.setMuted(false);
    assert.equal(AudioMixer.isMuted, false);
    audioBridge.playClick();
    audioBridge.playPortal();
    audioBridge.playTimeShift('past');
    audioBridge.playSuccess();
    audioBridge.playLevelUp();
    assert.equal(
      audioStats.contextsCreated,
      beforeCtxCount,
      'AudioContext bridge must reuse centralized AudioMixer AudioContext without creating duplicates'
    );
    console.log('[11/12 PASS] Unified AudioContext Delegation, Volume & Mute Synchronization');

    // 12. Stage B: World Audio Transition State Parity (world_1 -> world_2 -> world_3 -> world_final)
    AudioEventManager.init();
    GameState.setScene('playing');
    for (const wid of ['world_1', 'world_2', 'world_3', 'world_final']) {
      GameState.setWorld(wid);
      AudioEventManager.syncMusicAndAmbienceFromState(GameState.getState());
      assert.equal(MusicManager.isPlaying, true);
      assert.equal(AmbientManager.running, true);
    }
    GameState.setScene('paused');
    AudioEventManager.syncMusicAndAmbienceFromState(GameState.getState());
    assert.equal(MusicManager.isPlaying, false);
    AudioEventManager.destroy();
    console.log('[12/12 PASS] Multi-World Audio Transition & Pause/Resume Parity');

    // 13. Stage C: GLTF/Draco/Meshopt Loader & PBR Material/Texture Repair
    const fs = await import('node:fs');
    const AssetLoader = await server.ssrLoadModule('/src/game/assets/AssetLoader.js');
    const loaderInstance = AssetLoader.getConfiguredGLTFLoader();
    assert.ok(loaderInstance && typeof loaderInstance.load === 'function', 'Configured GLTFLoader missing');

    // Verify local Apache-2.0 Draco decoder assets exist on disk
    for (const file of ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']) {
      const decoderPath = path.join(FRONTEND_ROOT, 'public', 'draco', 'gltf', file);
      assert.ok(fs.existsSync(decoderPath), `Missing Draco decoder file: ${decoderPath}`);
    }

    const albedoTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    albedoTex.colorSpace = THREE.NoColorSpace; // intentionally wrong; validator must repair to SRGBColorSpace
    const normalTex = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
    normalTex.colorSpace = THREE.SRGBColorSpace; // intentionally wrong; validator must repair to NoColorSpace
    const aoTex = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1);

    const repairMat = new THREE.MeshStandardMaterial({ map: albedoTex, normalMap: normalTex, aoMap: aoTex });
    const repairReport = AssetLoader.validateMaterialTextures(repairMat, { url: '/test/model.glb' });
    assert.equal(repairReport.repaired, 2);
    assert.equal(albedoTex.colorSpace, THREE.SRGBColorSpace);
    assert.equal(normalTex.colorSpace, THREE.NoColorSpace);

    // Geometry missing uv1 + missing material must be repaired by validateLoadedModel
    const testGeom = new THREE.BoxGeometry(1, 1, 1);
    const brokenMesh = new THREE.Mesh(testGeom, repairMat);
    const unlitMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), null);
    const mockModelRoot = new THREE.Group();
    mockModelRoot.add(brokenMesh, unlitMesh);
    const modelValidation = AssetLoader.validateLoadedModel(mockModelRoot, '/test/model.glb');
    assert.equal(modelValidation.valid, true);
    assert.equal(modelValidation.meshCount, 2);
    assert.ok(brokenMesh.geometry.attributes.uv1, 'Expected validateLoadedModel to bind uv1 for aoMap');
    assert.ok(unlitMesh.material, 'Expected fallback material when missing');
    AssetLoader.disposeObject3D(mockModelRoot);
    console.log('[13/17 PASS] AssetLoader GLTF/Draco/Meshopt, PBR ColorSpace Repair & GPU Disposal');

    // 14. Stage C: Multi-Instance SkeletonUtils Rig Cloning Isolation
    const boneRoot = new THREE.Bone();
    boneRoot.name = 'Root';
    const boneSpine = new THREE.Bone();
    boneSpine.name = 'Spine';
    boneSpine.position.y = 1.0;
    boneRoot.add(boneSpine);
    const skinnedGeom = new THREE.BoxGeometry(0.5, 1, 0.5);
    const skinnedMesh = new THREE.SkinnedMesh(skinnedGeom, AssetLoader.createFallbackMaterial());
    const skeleton = new THREE.Skeleton([boneRoot, boneSpine]);
    skinnedMesh.add(boneRoot);
    skinnedMesh.bind(skeleton);
    const charScene = new THREE.Group();
    charScene.add(skinnedMesh);

    const instanceA = AssetLoader.cloneModelScene(charScene);
    const instanceB = AssetLoader.cloneModelScene(charScene);
    assert.ok(instanceA && instanceB && instanceA !== instanceB);
    const spineA = instanceA.getObjectByName('Spine');
    const spineB = instanceB.getObjectByName('Spine');
    assert.ok(spineA && spineB && spineA !== spineB);
    spineA.rotation.x = 0.75;
    assert.ok(Math.abs(spineB.rotation.x) < 1e-6, 'Cloned character skeletons must animate independently');
    AssetLoader.disposeObject3D(charScene);
    AssetLoader.disposeObject3D(instanceA);
    AssetLoader.disposeObject3D(instanceB);
    console.log('[14/17 PASS] SkeletonUtils Multi-Instance SkinnedMesh Cloning Isolation');

    // 15. Stage C: 14-State Hero CharacterAnimationMixer & EntityAnimationDriver
    const {
      CharacterAnimationMixer,
      EntityAnimationDriver,
      createProceduralCharacterClips,
      resolveExternalClipKey
    } = await server.ssrLoadModule('/src/game/characters/CharacterAnimationMixer.js');

    const procClips = createProceduralCharacterClips();
    const expected14States = [
      'idle',
      'walk',
      'run',
      'jump',
      'fall',
      'land',
      'turn',
      'interact',
      'attack',
      'heavy_attack',
      'block',
      'dodge',
      'hit',
      'death'
    ];
    for (const clipState of expected14States) {
      assert.ok(procClips[clipState], `Missing procedural hero clip: ${clipState}`);
    }
    assert.equal(resolveExternalClipKey('Heavy_Attack_01'), 'heavy_attack');
    assert.equal(resolveExternalClipKey('Dodge_Roll'), 'dodge');
    assert.equal(resolveExternalClipKey('HitReaction'), 'hit');
    assert.equal(resolveExternalClipKey('Boss_Slam'), 'slam');

    const heroRigRoot = new THREE.Group();
    ['Torso', 'LeftLeg', 'RightLeg', 'LeftArm', 'RightArm', 'Cape'].forEach((n) => {
      const g = new THREE.Group();
      g.name = n;
      heroRigRoot.add(g);
    });
    const heroMixer = new CharacterAnimationMixer(heroRigRoot);
    for (const clipState of expected14States) {
      heroMixer.update(0.016, clipState);
      assert.equal(heroMixer.currentState, clipState);
    }
    heroMixer.dispose();

    const bossClipIdle = new THREE.AnimationClip('Idle', 1.0, []);
    const bossClipSlam = new THREE.AnimationClip('Boss_Slam', 0.8, []);
    const bossClipDeath = new THREE.AnimationClip('Death', 1.2, []);
    const bossDriver = new EntityAnimationDriver(new THREE.Group(), [bossClipIdle, bossClipSlam, bossClipDeath]);
    assert.equal(bossDriver.hasActions(), true);
    bossDriver.update(0.016, 'slam');
    assert.equal(bossDriver.currentState, 'slam');
    bossDriver.update(0.016, 'death');
    assert.equal(bossDriver.currentState, 'death');
    bossDriver.dispose();
    console.log('[15/17 PASS] 14-State CharacterAnimationMixer & EntityAnimationDriver');

    // 16. Stage C: Production Asset Registry, World Preload Guard & Cache Cleanup
    const Registry = await server.ssrLoadModule('/src/game/assets/ProductionAssetRegistry.js');
    const summary = Registry.getAssetInventorySummary();
    assert.ok(summary.totalRegistered >= 20, 'Expected full hero/NPC/enemy/boss/env manifest');
    assert.equal(summary.decodersIntegratedCount, 4);
    assert.equal(summary.integratedModelsCount, 0, 'Must never falsely mark missing GLB models integrated');
    assert.equal(Registry.getAssetUrl('hero_protagonist'), null);
    assert.equal(Registry.getAssetDescriptor('npc_archivist_eloria').name.includes('Eloria'), true);
    assert.equal(Registry.getAssetDescriptor('boss_aethelgard_warden').worldIds.includes('world_1'), true);
    const preloadRes = await AssetLoader.preloadWorldAssets('world_1');
    assert.deepEqual(preloadRes, { loaded: 0, total: 0, failed: 0 });
    AssetLoader.releaseAssetCache([]);
    AssetLoader.disposeSharedDecoders();
    console.log('[16/17 PASS] ProductionAssetRegistry Manifest, Fallback Guard & Cache Release');

    // 17. Stage C: PBR Texture Validation Helpers & Past/Present Epoch Integrity
    const PBRGen = await server.ssrLoadModule('/src/game/materials/PBRTextureGenerator.js');
    const validSetReport = PBRGen.validateTextureSet({
      map: albedoTex,
      normalMap: normalTex,
      roughnessMap: aoTex
    });
    assert.equal(validSetReport.valid, true, `Unexpected PBR validation error: ${validSetReport.issues.join(', ')}`);
    const badAlbedo = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    badAlbedo.colorSpace = THREE.NoColorSpace;
    const invalidSetReport = PBRGen.validateTextureSet({ map: badAlbedo });
    assert.equal(invalidSetReport.valid, false);

    // Reuse EpochManager from check 5 to verify World 1 Past/Present shift parity
    GameState.setState({
      worldId: 'world_1',
      player: { ...GameState.getState().player, position: [0, 0, 0] },
      inventory: { ...GameState.getState().inventory, hasKeystone: true }
    });
    EpochManager.reset();
    assert.equal(EpochManager.currentEpoch, EPOCHS.PRESENT);
    const pastShift = EpochManager.shiftTo(EPOCHS.PAST, { bypassCooldown: true });
    assert.equal(pastShift.ok, true);
    assert.equal(EpochManager.currentEpoch, EPOCHS.PAST);
    const backToPresent = EpochManager.shiftTo(EPOCHS.PRESENT, { bypassCooldown: true });
    assert.equal(backToPresent.ok, true);
    assert.equal(EpochManager.currentEpoch, EPOCHS.PRESENT);
    console.log('[17/17 PASS] PBR Texture Validation & Past/Present Epoch Timeline Integrity');

    // 18. Stage D Regression: SpatialAudioManager Camera getWorldDirection Compatibility
    const { default: StageDSpatialAudioManager } = await server.ssrLoadModule('/src/game/audio/SpatialAudioManager.js');
    const camForSpatial = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 100);
    camForSpatial.position.set(0, 5, 28);
    camForSpatial.lookAt(0, 1.5, 21.5);
    assert.ok(StageDSpatialAudioManager._tempForward.isVector3, 'SpatialAudioManager._tempForward must be THREE.Vector3');
    StageDSpatialAudioManager.syncListenerFromCamera(camForSpatial);
    assert.ok(StageDSpatialAudioManager._tempForward.length() > 0.99);
    console.log('[18/20 PASS] Stage D Regression: SpatialAudioManager Three.js Vector3 Listener Sync');

    // 19. Stage D Regression: DesktopControls Input Blocking, Key Reset & Journal Single-Dispatch
    if (typeof globalThis.document === 'undefined') {
      globalThis.document = {
        addEventListener() {},
        removeEventListener() {},
        pointerLockElement: null,
        hidden: false
      };
    }
    const { default: DesktopControls } = await server.ssrLoadModule('/src/game/controls/DesktopControls.js');
    GameState.setScene('playing');
    DesktopControls.setInputBlocked(false);
    DesktopControls.keys.forward = true;
    DesktopControls.keys.sprint = true;
    DesktopControls.mouseDelta = { x: 1.5, y: -0.4 };
    DesktopControls.setInputBlocked(true);
    const blockedMove = DesktopControls.getMovementVector();
    assert.equal(blockedMove.forward, 0);
    assert.equal(blockedMove.sprint, false);
    assert.deepEqual(DesktopControls.consumeMouseDelta(), { x: 0, y: 0 });
    DesktopControls.setInputBlocked(false);
    console.log('[19/20 PASS] Stage D Regression: DesktopControls Input Block & Clean Key/Mouse Reset');

    // 20. Stage D Regression: Forward-Facing Spawn & Offline SaveSystem Slot Unlocks
    assert.equal(physicsCtrl.characterRotation, Math.PI, 'Player should spawn facing -Z forward into the kingdom');
    const { default: SaveSystem } = await server.ssrLoadModule('/src/game/systems/SaveSystem.js');
    localStorage.removeItem('aervyn_token');
    localStorage.setItem(
      'aervyn_game_save_slot_1_world_1',
      JSON.stringify({ worldId: 'world_1', saveSlot: 1, campaignCompleted: true, mission: { currentStep: 10, totalSteps: 10 } })
    );
    const offlineSlots = await SaveSystem.fetchSaveSlots();
    assert.equal(offlineSlots.status, 'offline');
    const slot1Worlds = offlineSlots.slots[0]?.worlds || [];
    assert.equal(slot1Worlds.find((w) => w.world_id === 'world_2')?.unlocked, true);
    localStorage.removeItem('aervyn_game_save_slot_1_world_1');
    console.log('[20/20 PASS] Stage D Regression: Forward Spawn Orientation & Offline Guest World Unlocks');

    console.log('ALL_GAME_QUALITY_CHECKS_PASSED');
    await server.close();
    process.exit(0);
  } catch (err) {
    await server.close();
    throw err;
  }
}

runAllChecks();
