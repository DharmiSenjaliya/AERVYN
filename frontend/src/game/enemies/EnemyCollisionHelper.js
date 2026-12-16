/**
 * AERVYN: Echoes of Time - Enemy & Boss Collision-Aware Locomotion Helper
 * Prevents enemies and bosses from clipping through pillars, walls, and Crypt/arena boundaries,
 * prevents unfair kinematic pushing of the player capsule, and stabilizes knockback trajectories.
 */

import CollisionSystem from '../systems/CollisionSystem';
import * as Math3D from '../math/Math3D';

export const CRYPT_CONTAINMENT_BOUNDS = Object.freeze({
  minX: 33.7,
  maxX: 42.5,
  minZ: -24.2,
  maxZ: -8.6
});

/**
 * Determine safe horizontal containment bounds for an enemy based on spawn context or explicit bounds.
 */
export function resolveEntityContainmentBounds(initialPosition = [0, 0, 0], customBounds = null) {
  if (customBounds) return customBounds;
  if (
    initialPosition[0] >= 30 &&
    initialPosition[0] <= 46 &&
    initialPosition[1] <= -1.2 &&
    initialPosition[2] >= -27 &&
    initialPosition[2] <= -5
  ) {
    return CRYPT_CONTAINMENT_BOUNDS;
  }
  return null;
}

/**
 * Cast a short forward horizontal Rapier ray to catch any fixed collider geometry not registered in CollisionSystem.
 */
function hasRapierForwardObstacle(rapierCtx, originX, originY, originZ, dirX, dirZ, checkDist) {
  const world = rapierCtx?.world;
  const rapier = rapierCtx?.rapier;
  if (!world || !rapier || typeof world.castRay !== 'function') return false;

  const len = Math.hypot(dirX, dirZ);
  if (len < 1e-4 || checkDist <= 0.01) return false;

  const ray = new rapier.Ray(
    { x: originX, y: originY + 0.85, z: originZ },
    { x: dirX / len, y: 0, z: dirZ / len }
  );
  const hit = world.castRay(
    ray,
    checkDist,
    true,
    undefined,
    undefined,
    undefined,
    rapierCtx.selfBody || undefined,
    (collider) => !collider.isSensor() && collider.shape.type !== rapier.ShapeType.Capsule
  );
  return Boolean(hit && (hit.toi ?? hit.timeOfImpact ?? checkDist) < checkDist);
}

/**
 * Sample ground elevation below an entity using Rapier downward raycast with smooth fallback.
 */
export function detectEntityGroundY(rapierCtx, x, currentY, z, maxDrop = 2.5) {
  const world = rapierCtx?.world;
  const rapier = rapierCtx?.rapier;
  if (!world || !rapier || typeof world.castRay !== 'function') {
    return currentY;
  }

  const startY = currentY + 0.65;
  const ray = new rapier.Ray({ x, y: startY, z }, { x: 0, y: -1, z: 0 });
  const hit = world.castRay(
    ray,
    maxDrop + 0.65,
    true,
    undefined,
    undefined,
    undefined,
    rapierCtx.selfBody || undefined,
    (collider) => !collider.isSensor() && collider.shape.type !== rapier.ShapeType.Capsule
  );

  if (!hit) return currentY;
  const toi = hit.toi ?? hit.timeOfImpact;
  if (!Number.isFinite(toi)) return currentY;
  const hitY = startY - toi;
  // Prevent snapping onto overhead archways or steep cliffs above step tolerance
  if (Math.abs(hitY - currentY) <= 1.2) {
    return hitY;
  }
  return currentY;
}

/**
 * Resolve one collision-safe enemy movement or knockback step.
 */
export function resolveEnemyStep({
  currX,
  currZ,
  deltaX,
  deltaZ,
  radius = 0.55,
  y = 0,
  playerPos = null,
  minPlayerSeparation = 1.15,
  bounds = null,
  rapierCtx = null,
  respectPlayerStandoff = true
}) {
  let proposedX = currX + deltaX;
  let proposedZ = currZ + deltaZ;

  // Prevent kinematic enemies from walking directly into/pushing the dynamic player capsule
  if (respectPlayerStandoff && playerPos) {
    const px = playerPos[0] ?? 0;
    const pz = playerPos[2] ?? 0;
    const toTargetX = proposedX - px;
    const toTargetZ = proposedZ - pz;
    const distAfter = Math.hypot(toTargetX, toTargetZ);
    if (distAfter < minPlayerSeparation) {
      if (distAfter > 0.001) {
        proposedX = px + (toTargetX / distAfter) * minPlayerSeparation;
        proposedZ = pz + (toTargetZ / distAfter) * minPlayerSeparation;
      } else {
        proposedX = currX;
        proposedZ = currZ;
      }
    }
  }

  // First guard against any Rapier-only static wall/column along step vector
  const stepLen = Math.hypot(proposedX - currX, proposedZ - currZ);
  if (
    stepLen > 0.001 &&
    hasRapierForwardObstacle(
      rapierCtx,
      currX,
      y,
      currZ,
      proposedX - currX,
      proposedZ - currZ,
      radius + stepLen
    )
  ) {
    // Allow axis-separated wall slide probe so enemy glides along walls rather than freezing
    const slideXBlocked = hasRapierForwardObstacle(
      rapierCtx,
      currX,
      y,
      currZ,
      proposedX - currX,
      0,
      radius + Math.abs(proposedX - currX)
    );
    const slideZBlocked = hasRapierForwardObstacle(
      rapierCtx,
      currX,
      y,
      currZ,
      0,
      proposedZ - currZ,
      radius + Math.abs(proposedZ - currZ)
    );
    if (slideXBlocked) proposedX = currX;
    if (slideZBlocked) proposedZ = currZ;
  }

  return CollisionSystem.resolveMovement(currX, currZ, proposedX, proposedZ, radius, y, bounds);
}

/**
 * Resolve collision-safe Boss movement clamped strictly inside its arena radius and AABB colliders.
 */
export function resolveBossStep({
  currX,
  currZ,
  deltaX,
  deltaZ,
  radius = 0.85,
  y = 0,
  anchorX = 0,
  anchorZ = -21,
  maxArenaRadius = 10.5,
  playerPos = null,
  minPlayerSeparation = 1.65,
  bounds = null,
  rapierCtx = null
}) {
  const stepped = resolveEnemyStep({
    currX,
    currZ,
    deltaX,
    deltaZ,
    radius,
    y,
    playerPos,
    minPlayerSeparation,
    bounds,
    rapierCtx,
    respectPlayerStandoff: true
  });

  // Enforce circular arena perimeter containment around initial anchor
  const offX = stepped.x - anchorX;
  const offZ = stepped.z - anchorZ;
  const distFromAnchor = Math.hypot(offX, offZ);
  if (distFromAnchor > maxArenaRadius && distFromAnchor > 0.001) {
    return {
      x: anchorX + (offX / distFromAnchor) * maxArenaRadius,
      z: anchorZ + (offZ / distFromAnchor) * maxArenaRadius
    };
  }
  return stepped;
}

/**
 * Compute bounded knockback impulse vector for player hits so boss attacks feel punchy
 * without destabilizing Rapier physics or launching players outside arena walls.
 */
export function computeBossKnockback(bossPos = [0, 0, 0], playerPos = [0, 0, 0], attackType = 'slam') {
  const bx = bossPos[0] ?? 0;
  const bz = bossPos[2] ?? 0;
  const px = playerPos[0] ?? 0;
  const pz = playerPos[2] ?? 0;
  let dx = px - bx;
  let dz = pz - bz;
  const len = Math.hypot(dx, dz);
  if (len < 0.01) {
    dx = 0;
    dz = 1;
  } else {
    dx /= len;
    dz /= len;
  }
  const strength = attackType === 'slam' ? 6.2 : attackType === 'barrage' ? 5.2 : 4.6;
  const lift = attackType === 'slam' ? 2.4 : 1.4;
  return {
    dirX: dx,
    dirZ: dz,
    strength: Math3D.clamp(strength, 1, 7.5),
    lift: Math3D.clamp(lift, 0, 3.0)
  };
}
