import { getActiveWorld1Destination } from '../worlds/lost-kingdom/missionDestinations';

/**
 * Resolve active 3D objective destination across ALL 4 playable AERVYN worlds.
 * Returns { position: [x,y,z], label: string, color: string } or null.
 */
export function getActiveWorldDestination(state) {
  if (!state) return null;

  if (state.worldId === 'world_1') {
    const dest = getActiveWorld1Destination(state);
    if (!dest) return null;
    const step = state.mission?.currentStep || 1;
    if (step === 1) {
      return {
        ...dest,
        position: [0, 0.25, 16.5],
        label: 'Cross Broken Bridge (WASD + SPACE to Jump)'
      };
    }
    if (step === 2) {
      return {
        ...dest,
        position: [0, 0.25, 11.5],
        label: 'Leap Across Bridge Gaps to Courtyard (SPACE)'
      };
    }
    return dest;
  }

  const step = state.mission?.currentStep || 1;
  const obj = state.objects || {};
  const inv = state.inventory || {};

  if (state.worldId === 'world_2') {
    if (step <= 1) return { position: [0, 0.5, 7], label: 'Inspect City Terminal [E]', color: '#00D9FF' };
    if (step === 2) return { position: [-12, 0.5, -4], label: 'Activate Comm Relay [E]', color: '#38BDF8' };
    if (step === 3) {
      if ((inv.quantumCoresCollected || inv.coresCollected || 0) < 3) {
        return { position: [12, 1.2, 2], label: 'Collect 3 Quantum Cores [E]', color: '#C084FC' };
      }
      return { position: [0, 0.5, -20], label: 'Proceed to Lab Bulkhead [E]', color: '#F5B942' };
    }
    if (step === 4) return { position: [0, 0.5, -20], label: 'Breach Underground Lab Bulkhead [E]', color: '#F5B942' };
    if (step === 5) return { position: [0, 0.5, -28], label: 'Stabilize Time Anomaly Prisms [E]', color: '#C084FC' };
    if (step === 6) return { position: [0, 1.5, -32], label: 'Repair Central Time Core [E]', color: '#00D9FF' };
    return { position: [0, 1.5, -38], label: 'Enter Stabilized Time Gateway', color: '#10B981' };
  }

  if (state.worldId === 'world_3') {
    if (step <= 1) return { position: [0, 2, 16], label: 'Calibrate Chrono Beacon [E]', color: '#F5B942' };
    if (step === 2) return { position: [-12, 2, 6], label: 'Activate Phase Bridge Terminal [E]', color: '#00D9FF' };
    if (step === 3) return { position: [16, 5, 12], label: 'Recover 3 Chrono Shards [E]', color: '#C084FC' };
    if (step === 4) return { position: [0, 2, -28], label: 'Align 3 Time Labyrinth Switches [E]', color: '#F5B942' };
    if (step === 5) return { position: [0, 4, -38], label: 'Access Spire Archive Terminal [E]', color: '#00D9FF' };
    if (step === 6) return { position: [0, 4, -52], label: 'Defeat THE CHRONARCH in Arena', color: '#EF4444' };
    return { position: [0, 4, -58], label: 'Restore Master Timeline Engine [E]', color: '#10B981' };
  }

  if (state.worldId === 'world_final') {
    const matrix = obj.synchronizationMatrix || {};
    if (step <= 1) return { position: [0, 1, 2], label: 'Cross Zero Horizon Celestial Bridge', color: '#FEF08A' };
    if (step === 2 && !matrix.solved) {
      return { position: [0, 1, -12], label: 'Align 3 Epoch Keystones [E]', color: '#00D9FF' };
    }
    return { position: [0, 1.5, -24], label: 'Harmonize Primordial Chrono Core [E]', color: '#F5B942' };
  }

  return null;
}

/**
 * Compute horizontal distance (m) and camera-relative bearing angle (degrees, 0 = straight ahead, +90 = right)
 * from the player toward targetPos using active cameraYaw.
 */
export function computeCompassBearing(playerPos, cameraYaw = 0, targetPos = null) {
  if (!Array.isArray(playerPos) || !Array.isArray(targetPos)) {
    return { distance: 0, relativeDeg: 0, directionHint: 'Ahead' };
  }

  const dx = targetPos[0] - playerPos[0];
  const dz = targetPos[2] - playerPos[2];
  const distance = Math.hypot(dx, dz);

  const yaw = Number.isFinite(cameraYaw) ? cameraYaw : 0;
  const targetLen = Math.max(0.001, distance);
  const tx = dx / targetLen;
  const tz = dz / targetLen;

  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  const fwdDot = tx * fwdX + tz * fwdZ;
  const rightDot = tx * rightX + tz * rightZ;
  const relativeDeg = (Math.atan2(rightDot, fwdDot) * 180) / Math.PI;

  const abs = Math.abs(relativeDeg);
  let directionHint = 'Ahead';
  if (abs > 135) directionHint = 'Behind';
  else if (relativeDeg > 35) directionHint = 'Right';
  else if (relativeDeg < -35) directionHint = 'Left';

  return { distance, relativeDeg, directionHint };
}
