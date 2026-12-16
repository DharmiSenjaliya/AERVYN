/**
 * AERVYN: Echoes of Time - Shared Multi-World Rapier Physics Configuration
 * Central single source of truth guaranteeing identical movement feel, gravity,
 * jump curves, slope handling, capsule dimensions, and respawn bounds across Worlds 1-4.
 */

export const SHARED_PHYSICS_CONSTANTS = Object.freeze({
  gravity: [0, -24, 0],
  timeStep: 1 / 60,
  capsuleHalfHeight: 0.52,
  capsuleRadius: 0.38,
  capsuleOffsetY: 0.9,
  walkSpeed: 5.5,
  sprintSpeed: 9.6,
  jumpSpeed: 10.6,
  doubleJumpSpeed: 9.4,
  coyoteTime: 0.12,
  jumpBuffer: 0.12,
  maxWalkableSlopeDeg: 44
});

export const WORLD_PHYSICS_PROFILES = Object.freeze({
  world_1: {
    worldId: 'world_1',
    loadingMessage: 'Assembling The Forgotten Kingdom...',
    backgroundColor: '#84ADD0',
    spawn: [0, 0.3, 21.5],
    cameraInitialPos: [0, 5, 28],
    fallThresholdY: -6.5,
    bounds: { minX: -48, maxX: 48, minZ: -95, maxZ: 45 },
    defaultSurface: 'stone'
  },
  world_2: {
    worldId: 'world_2',
    loadingMessage: 'Assembling The Broken Present...',
    backgroundColor: '#050814',
    spawn: [0, 0.1, 12],
    cameraInitialPos: [0, 4.5, 19],
    fallThresholdY: -6.5,
    bounds: { minX: -30, maxX: 30, minZ: -48, maxZ: 24 },
    defaultSurface: 'stone'
  },
  world_3: {
    worldId: 'world_3',
    loadingMessage: 'Transcending to The Fractured Future...',
    backgroundColor: '#060412',
    spawn: [0, 2.0, 24],
    cameraInitialPos: [0, 5.5, 31],
    fallThresholdY: -8.0,
    bounds: { minX: -28, maxX: 28, minZ: -82, maxZ: 36 },
    defaultSurface: 'metal'
  },
  world_final: {
    worldId: 'world_final',
    loadingMessage: 'Transcending to The Last Timeline (Zero Horizon)...',
    backgroundColor: '#04020C',
    spawn: [0, 2.2, 20],
    cameraInitialPos: [0, 5.5, 27],
    fallThresholdY: -7.5,
    bounds: { minX: -26, maxX: 26, minZ: -38, maxZ: 28 },
    defaultSurface: 'stone'
  }
});

export function getWorldPhysicsProfile(worldId = 'world_1') {
  return WORLD_PHYSICS_PROFILES[worldId] || WORLD_PHYSICS_PROFILES.world_1;
}

export function detectWorldSurfaceType(worldId = 'world_1', x = 0, z = 0, y = 0) {
  if (worldId === 'world_1') {
    if (x >= 12.2 && x <= 16.0 && z >= -2.5 && z <= 12.5 && y <= 0.45) return 'water';
    if (Math.abs(Math.abs(x) - 6.8) < 1.3 && Math.abs(z - 22.8) < 1.3) return 'wood';
    if (Math.abs(x) > 25.5 && !(x >= 26 && x <= 44 && z >= -26 && z <= -6)) return 'grass';
    return 'stone';
  }
  if (worldId === 'world_2') {
    if (z <= -19) return 'metal';
    if (Math.abs(x) <= 5.2 && z >= -2) return 'stone';
    return 'stone';
  }
  if (worldId === 'world_3') {
    return y >= 3.2 ? 'crystal' : 'metal';
  }
  if (worldId === 'world_final') {
    return y >= 2.2 ? 'crystal' : 'stone';
  }
  return 'stone';
}
