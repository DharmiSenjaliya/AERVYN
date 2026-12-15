/**
 * AERVYN: Echoes of Time - Modular GLB/GLTF Asset Loader & GPU Resource Helper
 * Prepares loaded 3D assets with shadows, PBR environment intensity, and clean disposal.
 */

import * as THREE from 'three';
import GameDebugStore from '../debug/GameDebugStore';

export function createFallbackMaterial(color = '#8e877a') {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.85,
    metalness: 0.1
  });
}

export function validateLoadedModel(object3d, url = 'unknown') {
  if (!object3d) {
    GameDebugStore.recordAssetStatus(url, 'error', 'Model scene graph missing');
    return { valid: false, meshCount: 0, repairedMaterials: 0 };
  }

  let meshCount = 0;
  let repairedMaterials = 0;
  object3d.traverse((child) => {
    if (!child.isMesh) return;
    meshCount += 1;
    if (!child.material) {
      child.material = createFallbackMaterial();
      repairedMaterials += 1;
    }
  });

  if (meshCount === 0) {
    GameDebugStore.recordAssetStatus(url, 'error', 'No renderable meshes found');
    return { valid: false, meshCount: 0, repairedMaterials };
  }

  GameDebugStore.recordAssetStatus(url, 'loaded', `${meshCount} meshes`);
  return { valid: true, meshCount, repairedMaterials };
}

export function normalizeModelMaterials(object3d, { castShadow = true, receiveShadow = true, envMapIntensity = 1.0, url = null } = {}) {
  if (!object3d) return object3d;
  if (url) {
    validateLoadedModel(object3d, url);
  }
  object3d.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = castShadow;
    child.receiveShadow = receiveShadow;
    child.frustumCulled = true;

    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((mat) => {
      if (!mat) return;
      if ('envMapIntensity' in mat) {
        mat.envMapIntensity = envMapIntensity;
      }
      if (mat.map && mat.map.isTexture) {
        mat.map.colorSpace = THREE.SRGBColorSpace;
      }
      mat.needsUpdate = true;
    });
  });
  return object3d;
}

export function disposeObject3D(object3d) {
  if (!object3d) return;
  object3d.traverse((child) => {
    if (child.geometry && typeof child.geometry.dispose === 'function') {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        if (!mat) return;
        for (const prop of Object.keys(mat)) {
          const val = mat[prop];
          if (val && val.isTexture && typeof val.dispose === 'function') {
            val.dispose();
          }
        }
        if (typeof mat.dispose === 'function') {
          mat.dispose();
        }
      });
    }
  });
}

export default {
  createFallbackMaterial,
  validateLoadedModel,
  normalizeModelMaterials,
  disposeObject3D
};
