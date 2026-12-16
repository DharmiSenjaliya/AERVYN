/**
 * AERVYN: Echoes of Time - Production GLB/GLTF Asset Loader & GPU Resource Manager
 * - Supports .glb/.gltf with local Draco (/draco/gltf/) and Meshopt decompression
 * - Deduplicates concurrent loads via URL promise cache
 * - Uses SkeletonUtils.clone() so multiple skinned/animated character instances work independently
 * - Validates and repairs PBR materials, colorSpaces (sRGB vs Linear), UV2/uv1 for AO maps, and mipmaps
 * - Preloads/disposes world-scoped assets cleanly to prevent memory leaks across scenes
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import GameDebugStore from '../debug/GameDebugStore';
import { getWorldAssetUrls } from './ProductionAssetRegistry';

const MODEL_CACHE = new Map();
const IN_FLIGHT_CACHE = new Map();

let sharedLoader = null;
let sharedDracoLoader = null;

export function getConfiguredGLTFLoader() {
  if (sharedLoader) return sharedLoader;

  const loader = new GLTFLoader();
  try {
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/gltf/');
    loader.setDRACOLoader(draco);
    sharedDracoLoader = draco;
  } catch {
    // Headless environments without Worker support can still use non-Draco GLTF or Meshopt
  }

  try {
    if (MeshoptDecoder) {
      loader.setMeshoptDecoder(MeshoptDecoder);
    }
  } catch {
    // Meshopt optional in minimal runtimes
  }

  sharedLoader = loader;
  return sharedLoader;
}

export function createFallbackMaterial(color = '#8e877a') {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.85,
    metalness: 0.1
  });
}

/**
 * Validate and normalize texture color spaces, mipmaps, anisotropy, and AO UV1 bindings.
 */
export function validateMaterialTextures(mat, { anisotropy = 4, url = 'unknown' } = {}) {
  if (!mat) return { checked: 0, repaired: 0 };
  let checked = 0;
  let repaired = 0;

  const srgbSlots = ['map', 'emissiveMap'];
  const linearSlots = ['normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'];

  for (const slot of srgbSlots) {
    const tex = mat[slot];
    if (tex && tex.isTexture) {
      checked += 1;
      if (tex.colorSpace !== THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
        repaired += 1;
      }
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.anisotropy = Math.min(anisotropy, tex.anisotropy || anisotropy);
      tex.needsUpdate = true;
    }
  }

  for (const slot of linearSlots) {
    const tex = mat[slot];
    if (tex && tex.isTexture) {
      checked += 1;
      if (tex.colorSpace !== THREE.NoColorSpace) {
        tex.colorSpace = THREE.NoColorSpace;
        repaired += 1;
      }
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.anisotropy = Math.min(anisotropy, tex.anisotropy || anisotropy);
      tex.needsUpdate = true;
    }
  }

  if (repaired > 0) {
    GameDebugStore.log('info', 'AssetLoader', `Repaired ${repaired} texture setting(s) on ${url}`);
  }
  return { checked, repaired };
}

export function validateLoadedModel(object3d, url = 'unknown') {
  if (!object3d) {
    GameDebugStore.recordAssetStatus(url, 'error', 'Model scene graph missing');
    return { valid: false, meshCount: 0, repairedMaterials: 0, skinnedCount: 0 };
  }

  let meshCount = 0;
  let skinnedCount = 0;
  let repairedMaterials = 0;

  object3d.traverse((child) => {
    if (!child.isMesh) return;
    meshCount += 1;
    if (child.isSkinnedMesh) skinnedCount += 1;

    if (!child.material) {
      child.material = createFallbackMaterial();
      repairedMaterials += 1;
    }

    const mats = Array.isArray(child.material) ? child.material : [child.material];
    // Ensure Three.js r151+ `uv1` exists if a material uses `aoMap`
    const usesAo = mats.some((m) => m && m.aoMap);
    if (usesAo && child.geometry && child.geometry.attributes?.uv && !child.geometry.attributes?.uv1) {
      child.geometry.setAttribute('uv1', child.geometry.attributes.uv);
    }
  });

  if (meshCount === 0) {
    GameDebugStore.recordAssetStatus(url, 'error', 'No renderable meshes found');
    return { valid: false, meshCount: 0, repairedMaterials, skinnedCount };
  }

  GameDebugStore.recordAssetStatus(
    url,
    'loaded',
    `${meshCount} meshes${skinnedCount > 0 ? `, ${skinnedCount} skinned` : ''}`
  );
  return { valid: true, meshCount, repairedMaterials, skinnedCount };
}

export function normalizeModelMaterials(
  object3d,
  { castShadow = true, receiveShadow = true, envMapIntensity = 1.0, anisotropy = 4, url = null } = {}
) {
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
      validateMaterialTextures(mat, { anisotropy, url: url || 'model' });
      mat.needsUpdate = true;
    });
  });
  return object3d;
}

/**
 * Safely clone a GLTF scene graph including SkinnedMesh skeletons so multiple
 * instances of the same character/enemy/NPC animate independently.
 */
export function cloneModelScene(scene) {
  if (!scene) return null;
  const cloned = SkeletonUtils.clone(scene);
  return cloned;
}

/**
 * Load & cache a .glb/.gltf model with Draco/Meshopt decompression and deduplicated promises.
 */
export async function loadGLTF(url, { onProgress = null } = {}) {
  if (!url) {
    throw new Error('Asset URL is required');
  }
  if (MODEL_CACHE.has(url)) {
    const cached = MODEL_CACHE.get(url);
    if (onProgress) onProgress(1);
    return cached;
  }
  if (IN_FLIGHT_CACHE.has(url)) {
    return IN_FLIGHT_CACHE.get(url);
  }

  const loader = getConfiguredGLTFLoader();
  GameDebugStore.recordAssetStatus(url, 'loading', 'Loading GLTF...');

  const promise = new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        normalizeModelMaterials(gltf.scene, { url });
        const payload = {
          scene: gltf.scene,
          animations: gltf.animations || [],
          url
        };
        MODEL_CACHE.set(url, payload);
        IN_FLIGHT_CACHE.delete(url);
        if (onProgress) onProgress(1);
        resolve(payload);
      },
      (xhr) => {
        if (onProgress && xhr && xhr.total > 0) {
          onProgress(Math.min(0.99, xhr.loaded / xhr.total));
        }
      },
      (err) => {
        IN_FLIGHT_CACHE.delete(url);
        GameDebugStore.recordAssetStatus(url, 'error', err?.message || 'GLTF load failed');
        reject(err);
      }
    );
  });

  IN_FLIGHT_CACHE.set(url, promise);
  return promise;
}

/**
 * Lazily preload only the verified external models needed for the active world.
 */
export async function preloadWorldAssets(worldId = 'world_1', onProgress = null) {
  const urls = getWorldAssetUrls(worldId);
  if (urls.length === 0) {
    if (onProgress) onProgress(1);
    return { loaded: 0, total: 0, failed: 0 };
  }

  let completed = 0;
  let failed = 0;
  await Promise.all(
    urls.map((url) =>
      loadGLTF(url)
        .then(() => {
          completed += 1;
          if (onProgress) onProgress(completed / urls.length);
        })
        .catch(() => {
          completed += 1;
          failed += 1;
          if (onProgress) onProgress(completed / urls.length);
        })
    )
  );

  return { loaded: urls.length - failed, total: urls.length, failed };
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

export function releaseAssetCache(keepUrls = []) {
  const keepSet = new Set(keepUrls);
  for (const [url, entry] of MODEL_CACHE.entries()) {
    if (!keepSet.has(url)) {
      disposeObject3D(entry.scene);
      MODEL_CACHE.delete(url);
    }
  }
}

export function disposeSharedDecoders() {
  if (sharedDracoLoader && typeof sharedDracoLoader.dispose === 'function') {
    sharedDracoLoader.dispose();
    sharedDracoLoader = null;
  }
  sharedLoader = null;
}

export default {
  getConfiguredGLTFLoader,
  createFallbackMaterial,
  validateMaterialTextures,
  validateLoadedModel,
  normalizeModelMaterials,
  cloneModelScene,
  loadGLTF,
  preloadWorldAssets,
  disposeObject3D,
  releaseAssetCache,
  disposeSharedDecoders
};
