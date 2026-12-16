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
    this.defaultBounds = { minX: -48, maxX: 48, minZ: -95, maxZ: 45 };
    this.worldBounds = { ...this.defaultBounds };
  }

  setWorldBounds(bounds = null) {
    if (!bounds) {
      this.worldBounds = { ...this.defaultBounds };
      return;
    }
    this.worldBounds = {
      minX: Number.isFinite(bounds.minX) ? bounds.minX : this.defaultBounds.minX,
      maxX: Number.isFinite(bounds.maxX) ? bounds.maxX : this.defaultBounds.maxX,
      minZ: Number.isFinite(bounds.minZ) ? bounds.minZ : this.defaultBounds.minZ,
      maxZ: Number.isFinite(bounds.maxZ) ? bounds.maxZ : this.defaultBounds.maxZ
    };
  }

  resetWorldBounds() {
    this.worldBounds = { ...this.defaultBounds };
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
   * Resolve horizontal character/enemy movement against 3D obstacle AABBs with smooth multi-pass sliding
   */
  resolveMovement(currX, currZ, targetX, targetZ, radius = 0.5, playerY = 0, customBounds = null) {
    const activeBounds = customBounds || this.worldBounds || this.defaultBounds;
    let resolvedX = Math.max(activeBounds.minX, Math.min(activeBounds.maxX, targetX));
    let resolvedZ = Math.max(activeBounds.minZ, Math.min(activeBounds.maxZ, targetZ));
    const playerHeight = 1.8;

    for (let pass = 0; pass < 2; pass++) {
      for (const box of this.colliders) {
        // Skip obstacles strictly above or below the entity's vertical capsule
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
            // Center inside box fallback: push toward nearest box edge cleanly
            const penLeft = Math.abs(resolvedX - box.minX);
            const penRight = Math.abs(box.maxX - resolvedX);
            const penFront = Math.abs(resolvedZ - box.minZ);
            const penBack = Math.abs(box.maxZ - resolvedZ);
            const minPen = Math.min(penLeft, penRight, penFront, penBack);

            if (minPen === penLeft) resolvedX = box.minX - radius;
            else if (minPen === penRight) resolvedX = box.maxX + radius;
            else if (minPen === penFront) resolvedZ = box.minZ - radius;
            else resolvedZ = box.maxZ + radius;
          }
        }
      }

      resolvedX = Math.max(activeBounds.minX, Math.min(activeBounds.maxX, resolvedX));
      resolvedZ = Math.max(activeBounds.minZ, Math.min(activeBounds.maxZ, resolvedZ));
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
