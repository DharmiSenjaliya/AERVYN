/**
 * AERVYN: Echoes of Time - Procedural PBR Texture Generator
 * Generates seamless tileable Albedo (sRGB), Normal (Sobel gradient), Roughness,
 * Ambient Occlusion, and Metalness maps using deterministic procedural noise.
 * Adapts texture resolution (256px / 512px) to GraphicsQualityManager settings.
 */

import * as THREE from 'three';

const TEXTURE_CACHE = new Map();
const BASE_CANVAS_CACHE = new Map();

function hash2D(x, y, seed = 1) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y, period, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;

  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const a = hash2D(x0, y0, seed);
  const b = hash2D(x1, y0, seed);
  const c = hash2D(x0, y1, seed);
  const d = hash2D(x1, y1, seed);

  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function tileableFbm(u, v, baseFreq = 6, octaves = 4, seed = 1) {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(u * freq, v * freq, freq, seed + i * 17) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function clampByte(val) {
  return Math.max(0, Math.min(255, Math.round(val)));
}

function configureTexture(canvas, { isColor = false, repeatX = 1, repeatY = 1, anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildNormalMapFromHeight(heightField, size, strength = 2.4) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightField[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      data[idx] = clampByte((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function createMapsForPreset(type, size) {
  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const aoCanvas = document.createElement('canvas');
  albedoCanvas.width = roughCanvas.width = aoCanvas.width = size;
  albedoCanvas.height = roughCanvas.height = aoCanvas.height = size;

  const aCtx = albedoCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const oCtx = aoCanvas.getContext('2d');

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const oImg = oCtx.createImageData(size, size);
  const heightField = new Float32Array(size * size);

  let metalCanvas = null;
  let mImg = null;
  if (type === 'weatheredMetal' || type === 'celestialMarble') {
    metalCanvas = document.createElement('canvas');
    metalCanvas.width = metalCanvas.height = size;
    mImg = metalCanvas.getContext('2d').createImageData(size, size);
  }

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const f1 = tileableFbm(u, v, 6, 4, 11);
      const f2 = tileableFbm(u, v, 14, 3, 47);

      let r = 128, g = 128, b = 128;
      let rough = 210;
      let ao = 235;
      let h = f1;

      if (type === 'ancientStone' || type === 'mossyStone') {
        // Ashlar masonry blocks with staggered mortar grooves
        const rows = 4;
        const cols = 4;
        const row = Math.floor(v * rows);
        const offset = (row % 2) * 0.5;
        const bu = (u * cols + offset) % 1;
        const bv = (v * rows) % 1;
        const seam = bu < 0.045 || bu > 0.955 || bv < 0.055 || bv > 0.945;
        const blockTint = hash2D(Math.floor(u * cols + offset), row, 9) * 22 - 11;

        const base = seam ? 56 : 112 + f1 * 36 + f2 * 16 + blockTint;
        r = base * 0.94;
        g = base * 0.97;
        b = base * 1.05;

        if (type === 'mossyStone') {
          const mossMask = Math.max(0, (f1 * 0.75 + (seam ? 0.3 : 0) - 0.52) * 2.5);
          const m = Math.min(1, mossMask);
          r = r * (1 - m) + (46 + f2 * 24) * m;
          g = g * (1 - m) + (96 + f2 * 38) * m;
          b = b * (1 - m) + (54 + f2 * 18) * m;
          rough = seam ? 245 : 195 + f2 * 40 + m * 20;
        } else {
          rough = seam ? 245 : 185 + f2 * 45;
        }
        ao = seam ? 120 : 210 + f1 * 45;
        h = seam ? 0.15 : 0.65 + f1 * 0.25 + f2 * 0.1;
      } else if (type === 'grassTerrain') {
        const blade = tileableFbm(u, v, 24, 3, 83);
        r = 42 + f1 * 28 + blade * 16;
        g = 86 + f1 * 44 + blade * 28;
        b = 44 + f2 * 20;
        rough = 215 + f2 * 32;
        ao = 195 + blade * 55;
        h = 0.4 + blade * 0.45 + f1 * 0.15;
      } else if (type === 'forestSoil') {
        const pebble = f2 > 0.72 ? 0.3 : 0;
        r = 78 + f1 * 38 + pebble * 24;
        g = 64 + f1 * 30 + pebble * 20;
        b = 50 + f1 * 24 + pebble * 18;
        rough = 225 + f2 * 28;
        ao = 185 + f1 * 65;
        h = f1 * 0.6 + pebble + f2 * 0.25;
      } else if (type === 'ancientWood') {
        const grain = Math.sin((u * 12 + f1 * 2.2) * Math.PI * 2) * 0.5 + 0.5;
        const plankSeam = (u * 4) % 1 < 0.04;
        const tone = plankSeam ? 0.45 : 0.8 + grain * 0.35;
        r = (92 + f2 * 24) * tone;
        g = (62 + f2 * 18) * tone;
        b = (38 + f2 * 12) * tone;
        rough = plankSeam ? 245 : 195 + grain * 35;
        ao = plankSeam ? 130 : 210 + grain * 40;
        h = plankSeam ? 0.15 : 0.5 + grain * 0.4;
      } else if (type === 'weatheredMetal') {
        const streak = tileableFbm(u * 2, v * 0.5, 8, 3, 121);
        const edgeWear = f2 > 0.68 ? 28 : 0;
        r = 128 + streak * 45 + edgeWear;
        g = 136 + streak * 45 + edgeWear;
        b = 152 + streak * 48 + edgeWear;
        rough = 72 + f2 * 65;
        ao = 220 + streak * 35;
        h = 0.5 + streak * 0.35;
        if (mImg) {
          const met = clampByte(195 + edgeWear + streak * 35);
          mImg.data[idx] = met;
          mImg.data[idx + 1] = met;
          mImg.data[idx + 2] = met;
          mImg.data[idx + 3] = 255;
        }
      } else if (type === 'characterCloth') {
        const weaveX = Math.sin(u * size * 0.45) * 0.5 + 0.5;
        const weaveY = Math.sin(v * size * 0.45) * 0.5 + 0.5;
        const weave = (weaveX + weaveY) * 0.5;
        r = 46 + weave * 22 + f1 * 18;
        g = 64 + weave * 26 + f1 * 20;
        b = 98 + weave * 30 + f1 * 24;
        rough = 195 + weave * 40;
        ao = 215 + weave * 35;
        h = 0.45 + weave * 0.4;
      } else if (type === 'waterNormal') {
        const w1 = Math.sin((u * 4 + v * 2 + f1 * 0.4) * Math.PI * 2);
        const w2 = Math.cos((v * 5 - u * 3 + f2 * 0.35) * Math.PI * 2);
        r = 20;
        g = 110;
        b = 165;
        rough = 24;
        ao = 255;
        h = 0.5 + (w1 + w2) * 0.25;
      } else if (type === 'brokenConcrete') {
        // Cracked urban concrete slabs with exposed aggregate & weathered fissures
        const slabU = (u * 3) % 1;
        const slabV = (v * 3) % 1;
        const slabSeam = slabU < 0.035 || slabU > 0.965 || slabV < 0.035 || slabV > 0.965;
        const crackNoise = Math.abs(tileableFbm(u, v, 7, 3, 149) - 0.5);
        const fissure = crackNoise < 0.028;
        const aggregate = f2 > 0.7 ? 16 : 0;
        const base = slabSeam ? 42 : fissure ? 54 : 88 + f1 * 34 + f2 * 18 + aggregate;
        r = base * 0.96;
        g = base * 0.98;
        b = base * 1.03;
        rough = slabSeam || fissure ? 245 : 198 + f2 * 44;
        ao = slabSeam ? 115 : fissure ? 135 : 205 + f1 * 45;
        h = slabSeam ? 0.14 : fissure ? 0.25 : 0.62 + f1 * 0.24 + (aggregate > 0 ? 0.1 : 0);
      } else if (type === 'celestialMarble') {
        // Luminous sanctuary ivory marble interlaced with inlaid golden veins
        const veinWave = Math.abs(Math.sin((u * 3 + v * 2 + f1 * 2.8) * Math.PI * 2));
        const isVein = veinWave < 0.085;
        const mMix = isVein ? 1 - veinWave / 0.085 : 0;
        const base = 206 + f1 * 28 + f2 * 12;
        r = base * (1 - mMix) + 236 * mMix;
        g = (base * 0.98) * (1 - mMix) + 188 * mMix;
        b = (base * 0.92) * (1 - mMix) + 74 * mMix;
        rough = isVein ? 68 + f2 * 25 : 108 + f2 * 36;
        ao = 225 + f1 * 28;
        h = isVein ? 0.58 + f2 * 0.1 : 0.72 + f1 * 0.18;
        if (mImg) {
          const met = clampByte(isVein ? 175 + mMix * 65 : 14);
          mImg.data[idx] = met;
          mImg.data[idx + 1] = met;
          mImg.data[idx + 2] = met;
          mImg.data[idx + 3] = 255;
        }
      }

      aImg.data[idx] = clampByte(r);
      aImg.data[idx + 1] = clampByte(g);
      aImg.data[idx + 2] = clampByte(b);
      aImg.data[idx + 3] = 255;

      const rByte = clampByte(rough);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      const aoByte = clampByte(ao);
      oImg.data[idx] = aoByte;
      oImg.data[idx + 1] = aoByte;
      oImg.data[idx + 2] = aoByte;
      oImg.data[idx + 3] = 255;

      heightField[y * size + x] = h;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  oCtx.putImageData(oImg, 0, 0);
  if (metalCanvas && mImg) {
    metalCanvas.getContext('2d').putImageData(mImg, 0, 0);
  }

  const normalStrength = type === 'waterNormal' ? 1.8 : type === 'grassTerrain' ? 1.6 : 2.6;
  const normalCanvas = buildNormalMapFromHeight(heightField, size, normalStrength);

  return { albedoCanvas, normalCanvas, roughCanvas, aoCanvas, metalCanvas };
}

/**
 * Retrieve cached PBR CanvasTexture maps for a surface preset.
 */
export function getPBRTextureSet(type, { resolution = 256, repeatX = 1, repeatY = 1, anisotropy = 4 } = {}) {
  if (typeof document === 'undefined') {
    return {};
  }

  const size = resolution >= 512 ? 512 : 256;
  const key = `${type}_${size}_${repeatX}_${repeatY}`;

  if (TEXTURE_CACHE.has(key)) {
    const cached = TEXTURE_CACHE.get(key);
    for (const tex of Object.values(cached)) {
      if (tex && tex.isTexture) {
        tex.anisotropy = anisotropy;
      }
    }
    return cached;
  }

  const baseKey = `${type}_${size}`;
  let baseMaps = BASE_CANVAS_CACHE.get(baseKey);
  if (!baseMaps) {
    baseMaps = createMapsForPreset(type, size);
    BASE_CANVAS_CACHE.set(baseKey, baseMaps);
  }
  const { albedoCanvas, normalCanvas, roughCanvas, aoCanvas, metalCanvas } = baseMaps;

  const maps = {
    map: configureTexture(albedoCanvas, { isColor: true, repeatX, repeatY, anisotropy }),
    normalMap: configureTexture(normalCanvas, { isColor: false, repeatX, repeatY, anisotropy }),
    roughnessMap: configureTexture(roughCanvas, { isColor: false, repeatX, repeatY, anisotropy }),
    aoMap: configureTexture(aoCanvas, { isColor: false, repeatX, repeatY, anisotropy })
  };

  if (metalCanvas) {
    maps.metalnessMap = configureTexture(metalCanvas, { isColor: false, repeatX, repeatY, anisotropy });
  }

  TEXTURE_CACHE.set(key, maps);
  return maps;
}

export function validateTextureSet(maps = {}) {
  const issues = [];
  if (maps.map && maps.map.isTexture && maps.map.colorSpace !== THREE.SRGBColorSpace) {
    issues.push('Albedo map must use SRGBColorSpace');
  }
  const linearChannels = ['normalMap', 'roughnessMap', 'aoMap', 'metalnessMap'];
  for (const ch of linearChannels) {
    const tex = maps[ch];
    if (tex && tex.isTexture && tex.colorSpace !== THREE.NoColorSpace) {
      issues.push(`${ch} must use NoColorSpace`);
    }
    if (tex && tex.isTexture && !tex.generateMipmaps) {
      issues.push(`${ch} should enable mipmaps`);
    }
  }
  return { valid: issues.length === 0, issues };
}

export function disposePBRTextureCache() {
  for (const set of TEXTURE_CACHE.values()) {
    for (const tex of Object.values(set)) {
      if (tex && typeof tex.dispose === 'function') {
        tex.dispose();
      }
    }
  }
  TEXTURE_CACHE.clear();
  BASE_CANVAS_CACHE.clear();
}

export default {
  getPBRTextureSet,
  validateTextureSet,
  disposePBRTextureCache
};
