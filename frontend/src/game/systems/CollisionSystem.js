/**
 * AERVYN: Echoes of Time - Spatial Collision Detection System
 * Cylindrical player collision against bounding boxes, static world structures,
 * and world bounds to prevent clipping across all 4 timelines.
 */

class CollisionSystemManager {
  constructor() {
    this.colliders = [];
  }

  // Register static bounding box obstacle (replaces existing entry with same id)
  registerBoxCollider(id, minX, maxX, minZ, maxZ) {
    this.colliders = this.colliders.filter((c) => c.id !== id);
    if (minX === maxX && minZ === maxZ) return;
    this.colliders.push({ id, minX, maxX, minZ, maxZ });
  }

  // Cross-world AABB collider signature used by World 3 & World 4 ({ min: [x,y,z], max: [x,y,z] })
  registerCollider(id, bounds = {}) {
    const min = bounds.min || [0, 0, 0];
    const max = bounds.max || [0, 0, 0];
    this.registerBoxCollider(
      id,
      Math.min(min[0], max[0]),
      Math.max(min[0], max[0]),
      Math.min(min[2], max[2]),
      Math.max(min[2], max[2])
    );
  }

  unregisterCollider(id) {
    this.colliders = this.colliders.filter((c) => c.id !== id);
  }

  clear() {
    this.colliders = [];
  }

  // Check proposed player X/Z position against obstacles
  resolveMovement(currX, currZ, targetX, targetZ, radius = 0.5) {
    let resolvedX = targetX;
    let resolvedZ = targetZ;

    // Multi-world arena boundary clamp (accommodates World 1, World 2, World 3 Boss Arena at z=-64, World Final)
    resolvedX = Math.max(-48, Math.min(48, resolvedX));
    resolvedZ = Math.max(-95, Math.min(45, resolvedZ));

    // Check against registered obstacles
    for (const box of this.colliders) {
      // Check X movement
      if (
        resolvedX + radius > box.minX &&
        resolvedX - radius < box.maxX &&
        currZ + radius > box.minZ &&
        currZ - radius < box.maxZ
      ) {
        resolvedX = currX; // Stop X penetration
      }

      // Check Z movement
      if (
        currX + radius > box.minX &&
        currX - radius < box.maxX &&
        resolvedZ + radius > box.minZ &&
        resolvedZ - radius < box.maxZ
      ) {
        resolvedZ = currZ; // Stop Z penetration
      }
    }

    return { x: resolvedX, z: resolvedZ };
  }
}

export const CollisionSystem = new CollisionSystemManager();
export default CollisionSystem;
