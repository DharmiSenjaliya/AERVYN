/**
 * AERVYN: Echoes of Time - 3D Mathematics System
 * Practical Three.js-compatible Vector3, Dot/Cross Product, Quaternion, Matrix4,
 * Slope Projection, Raycasting, and Frame-Rate Independent Interpolation utilities.
 */

import * as THREE from 'three';

export const WORLD_UP = new THREE.Vector3(0, 1, 0);
export const WORLD_FORWARD = new THREE.Vector3(0, 0, -1);
export const WORLD_RIGHT = new THREE.Vector3(1, 0, 0);

const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _tmpScale = new THREE.Vector3(1, 1, 1);

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

/**
 * Frame-rate independent exponential smoothing (damp toward target).
 */
export function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * Math.max(0, dt)));
}

export function dampVec3(current, target, lambda, dt, out = current) {
  const factor = 1 - Math.exp(-lambda * Math.max(0, dt));
  out.x = current.x + (target.x - current.x) * factor;
  out.y = current.y + (target.y - current.y) * factor;
  out.z = current.z + (target.z - current.z) * factor;
  return out;
}

export function vec3(x = 0, y = 0, z = 0) {
  return new THREE.Vector3(x, y, z);
}

export function addVec3(a, b, out = new THREE.Vector3()) {
  return out.set(a.x + b.x, a.y + b.y, a.z + b.z);
}

export function subVec3(a, b, out = new THREE.Vector3()) {
  return out.set(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function scaleVec3(v, scalar, out = new THREE.Vector3()) {
  return out.set(v.x * scalar, v.y * scalar, v.z * scalar);
}

export function lengthVec3(v) {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function lengthXZ(v) {
  return Math.sqrt(v.x * v.x + v.z * v.z);
}

export function normalizeVec3(v, out = new THREE.Vector3()) {
  const len = lengthVec3(v);
  if (len < 1e-6) {
    return out.set(0, 0, 0);
  }
  const inv = 1 / len;
  return out.set(v.x * inv, v.y * inv, v.z * inv);
}

export function dotVec3(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function crossVec3(a, b, out = new THREE.Vector3()) {
  const ax = a.x, ay = a.y, az = a.z;
  const bx = b.x, by = b.y, bz = b.z;
  return out.set(
    ay * bz - az * by,
    az * bx - ax * bz,
    ax * by - ay * bx
  );
}

export function distance3D(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function distanceXZ(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dz * dz);
}

/**
 * Angle (radians) between two 3D vectors via normalized dot product.
 */
export function angleBetweenVec3(a, b) {
  const lenA = lengthVec3(a);
  const lenB = lengthVec3(b);
  if (lenA < 1e-6 || lenB < 1e-6) return 0;
  const cosTheta = clamp(dotVec3(a, b) / (lenA * lenB), -1, 1);
  return Math.acos(cosTheta);
}

/**
 * Compute surface slope angle (radians) relative to WORLD_UP using dot product.
 */
export function computeSlopeAngleRad(surfaceNormal) {
  const n = normalizeVec3(surfaceNormal, _tmpVecA);
  if (lengthVec3(n) < 1e-5) return 0;
  return Math.acos(clamp(dotVec3(n, WORLD_UP), -1, 1));
}

/**
 * Project a 3D movement vector onto a surface plane defined by its normal:
 * v_proj = v - (v · n) * n, re-normalized to preserve original horizontal speed.
 */
export function projectOntoPlane(vector, normal, preserveMagnitude = true, out = new THREE.Vector3()) {
  const n = normalizeVec3(normal, _tmpVecA);
  const origLen = lengthVec3(vector);
  if (origLen < 1e-6) return out.set(0, 0, 0);

  const d = dotVec3(vector, n);
  out.set(vector.x - n.x * d, vector.y - n.y * d, vector.z - n.z * d);

  if (preserveMagnitude) {
    const projLen = lengthVec3(out);
    if (projLen > 1e-6) {
      out.multiplyScalar(origLen / projLen);
    }
  }
  return out;
}

/**
 * Compute camera-relative horizontal Forward and Right basis vectors using cross product.
 */
export function computeCameraBasis(cameraYaw, forwardOut = new THREE.Vector3(), rightOut = new THREE.Vector3()) {
  forwardOut.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw)).normalize();
  crossVec3(forwardOut, WORLD_UP, rightOut).normalize();
  return { forward: forwardOut, right: rightOut };
}

/**
 * Construct a Y-axis rotation Quaternion from a yaw angle (radians).
 */
export function yawToQuaternion(yawRad, out = new THREE.Quaternion()) {
  return out.setFromAxisAngle(WORLD_UP, yawRad);
}

/**
 * Construct a Y-axis rotation Quaternion facing direction (dirX, dirZ).
 */
export function directionToQuaternion(dirX, dirZ, out = new THREE.Quaternion()) {
  if (dirX * dirX + dirZ * dirZ < 1e-8) return out;
  const yaw = Math.atan2(dirX, dirZ);
  return out.setFromAxisAngle(WORLD_UP, yaw);
}

/**
 * Smooth Quaternion spherical linear interpolation (SLERP) with frame-rate independence.
 */
export function slerpQuaternion(currentQuat, targetQuat, lambda, dt, out = currentQuat) {
  const alpha = 1 - Math.exp(-lambda * Math.max(0, dt));
  out.copy(currentQuat).slerp(targetQuat, clamp(alpha, 0, 1));
  return out;
}

/**
 * Signed yaw angle difference in radians (-PI..PI) between current quaternion and target direction.
 */
export function signedTurnDelta(currentQuat, targetDirX, targetDirZ) {
  if (targetDirX * targetDirX + targetDirZ * targetDirZ < 1e-6) return 0;
  _tmpVecA.set(0, 0, 1).applyQuaternion(currentQuat);
  _tmpVecB.set(targetDirX, 0, targetDirZ).normalize();
  const crossY = _tmpVecA.z * _tmpVecB.x - _tmpVecA.x * _tmpVecB.z;
  const dot = clamp(_tmpVecA.x * _tmpVecB.x + _tmpVecA.z * _tmpVecB.z, -1, 1);
  return Math.atan2(crossY, dot);
}

/**
 * Compose a 4x4 transformation matrix from position, quaternion, and optional scale.
 */
export function composeMatrix4(position, quaternion, scale = _tmpScale, out = new THREE.Matrix4()) {
  return out.compose(position, quaternion, scale);
}

/**
 * Transform a local-space point by a Matrix4 into world space.
 */
export function transformPointMatrix4(localPoint, matrix4, out = new THREE.Vector3()) {
  return out.copy(localPoint).applyMatrix4(matrix4);
}

/**
 * Create a Three.js Ray from origin and normalized direction.
 */
export function createRay(origin, direction, out = new THREE.Ray()) {
  normalizeVec3(direction, _tmpVecA);
  return out.set(origin, _tmpVecA);
}

/**
 * Compute world forward direction vector from a Quaternion.
 */
export function extractWorldDirection(quaternion, localForward = WORLD_FORWARD, out = new THREE.Vector3()) {
  return out.copy(localForward).applyQuaternion(quaternion).normalize();
}

export default {
  WORLD_UP,
  WORLD_FORWARD,
  WORLD_RIGHT,
  clamp,
  lerp,
  damp,
  dampVec3,
  vec3,
  addVec3,
  subVec3,
  scaleVec3,
  lengthVec3,
  lengthXZ,
  normalizeVec3,
  dotVec3,
  crossVec3,
  distance3D,
  distanceXZ,
  angleBetweenVec3,
  computeSlopeAngleRad,
  projectOntoPlane,
  computeCameraBasis,
  yawToQuaternion,
  directionToQuaternion,
  slerpQuaternion,
  signedTurnDelta,
  composeMatrix4,
  transformPointMatrix4,
  createRay,
  extractWorldDirection
};
