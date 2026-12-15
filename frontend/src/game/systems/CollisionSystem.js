/**
 * AERVYN: Echoes of Time - Spatial Collision & Ground Detection System
 * - Cylindrical player collision against 3D AABB obstacles (with smooth wall sliding)
 * - Walkable platform elevation & ground detection (bridges, steps, stone daises)
 * - 3D ray-vs-AABB camera clipping prevention so obstacles pull the camera forward cleanly
 */

class CollisionSystemManager {
  constructor() {
    this.colliders = [];
    this.platforms = [];
  }

  /**
   * Register static bounding box obstacle (replaces existing entry with same id)
   * Optional minY / maxY allow overhead arches or low curbs to behave accurately in 3D.
   */
  registerBoxCollider(id, minX, maxX, minZ, maxZ, minY = 0, maxY = 10) {
    this.colliders = this.colliders.filter((c) => c.id !== id);
    if (minX === maxX && minZ === maxZ) return;
    this.colliders.push({
      id,
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      minY,
      maxY
    });
  }

  /**
   * Cross-world AABB collider signature used by World 3 & World 4 ({ min: [x,y,z], max: [x,y,z] })
   */
  registerCollider(id, bounds = {}) {
    const min = bounds.min || [0, 0, 0];
    const max = bounds.max || [0, 0, 0];
    this.registerBoxCollider(
      id,
      Math.min(min[0], max[0]),
      Math.max(min[0], max[0]),
      Math.min(min[2], max[2]),
      Math.max(min[2], max[2]),
      Math.min(min[1], max[1]),
      Math.max(min[1], max[1])
    );
  }

  unregisterCollider(id) {
    this.colliders = this.colliders.filter((c) => c.id !== id);
  }

  /**
   * Register a walkable elevated surface (bridge, steps, stone dais)
   */
  registerPlatform(id, minX, maxX, minZ, maxZ, topY = 0) {
    this.platforms = this.platforms.filter((p) => p.id !== id);
    this.platforms.push({
      id,
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      topY
    });
  }

  unregisterPlatform(id) {
    this.platforms = this.platforms.filter((p) => p.id !== id);
  }

  clear() {
    this.colliders = [];
    this.platforms = [];
  }

  /**
   * Ground height detection at (x, z) for a character at currentY.
   * Allows smooth step-up onto low ledges/steps (<= 0.65m) and landing on raised platforms.
   */
  getGroundHeight(x, z, currentY = 0) {
    let groundY = 0;
    const stepUpTolerance = 0.65;

    for (const plat of this.platforms) {
      if (x >= plat.minX && x <= plat.maxX && z >= plat.minZ && z <= plat.maxZ) {
        if (plat.topY <= currentY + stepUpTolerance && plat.topY > groundY) {
          groundY = plat.topY;
        }
      }
    }

    return groundY;
  }

  /**
   * Resolve horizontal character movement against 3D obstacle AABBs with smooth sliding
   */
  resolveMovement(currX, currZ, targetX, targetZ, radius = 0.5, playerY = 0) {
    let resolvedX = Math.max(-48, Math.min(48, targetX));
    let resolvedZ = Math.max(-95, Math.min(45, targetZ));
    const playerHeight = 1.8;

    for (const box of this.colliders) {
      // Skip obstacles strictly above or below the player's vertical capsule
      if (playerY >= (box.maxY ?? 10) || playerY + playerHeight <= (box.minY ?? 0)) {
        continue;
      }

      // Nearest point on AABB to proposed circle center
      const closestX = Math.max(box.minX, Math.min(resolvedX, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(resolvedZ, box.maxZ));
      const dx = resolvedX - closestX;
      const dz = resolvedZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          resolvedX += (dx / dist) * overlap;
          resolvedZ += (dz / dist) * overlap;
        } else {
          // Center inside box fallback: push back along axis with smallest penetration
          if (currX + radius > box.minX && currX - radius < box.maxX) {
            resolvedZ = currZ;
          } else {
            resolvedX = currX;
          }
        }
      }
    }

    return { x: resolvedX, z: resolvedZ };
  }

  /**
   * Raycast from look-at target `origin` to ideal camera position `target` against registered
   * 3D colliders so walls, gates, and columns prevent camera clipping.
   */
  clipCameraRay(origin, target, padding = 0.35) {
    const dirX = target.x - origin.x;
    const dirY = target.y - origin.y;
    const dirZ = target.z - origin.z;
    const totalDist = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ);
    if (totalDist < 0.01) return target;

    const invDx = dirX !== 0 ? 1 / dirX : 1e9;
    const invDy = dirY !== 0 ? 1 / dirY : 1e9;
    const invDz = dirZ !== 0 ? 1 / dirZ : 1e9;

    let closestT = 1.0;

    for (const box of this.colliders) {
      const minY = box.minY ?? 0;
      const maxY = box.maxY ?? 10;

      const t1 = (box.minX - origin.x) * invDx;
      const t2 = (box.maxX - origin.x) * invDx;
      const t3 = (minY - origin.y) * invDy;
      const t4 = (maxY - origin.y) * invDy;
      const t5 = (box.minZ - origin.z) * invDz;
      const t6 = (box.maxZ - origin.z) * invDz;

      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));

      if (tmax >= 0 && tmin <= tmax && tmin > 0.05 && tmin < closestT) {
        closestT = tmin;
      }
    }

    if (closestT < 1.0) {
      const safeDist = Math.max(1.4, closestT * totalDist - padding);
      const ratio = Math.min(1.0, safeDist / totalDist);
      return {
        x: origin.x + dirX * ratio,
        y: origin.y + dirY * ratio,
        z: origin.z + dirZ * ratio,
        clipped: true
      };
    }

    return { x: target.x, y: target.y, z: target.z, clipped: false };
  }
}

export const CollisionSystem = new CollisionSystemManager();
export default CollisionSystem;
