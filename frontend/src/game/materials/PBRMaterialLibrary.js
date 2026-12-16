/**
 * AERVYN: Echoes of Time - PBR Material Library Hook
 * Provides cached PBR texture props (albedo, normalMap, roughnessMap, aoMap, metalnessMap)
 * scaled automatically by GraphicsQualityManager's textureResolution and anisotropy.
 */

import { useMemo } from 'react';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import { getPBRTextureSet } from './PBRTextureGenerator';

const MATERIAL_DEFAULTS = {
  ancientStone: { color: '#D6DFEA', roughness: 0.86, metalness: 0.08, normalScale: 0.85, aoMapIntensity: 0.75 },
  mossyStone: { color: '#DCE7DD', roughness: 0.9, metalness: 0.05, normalScale: 0.95, aoMapIntensity: 0.8 },
  grassTerrain: { color: '#D7E8D0', roughness: 0.92, metalness: 0.02, normalScale: 0.65, aoMapIntensity: 0.65 },
  forestSoil: { color: '#DFD2C2', roughness: 0.94, metalness: 0.03, normalScale: 0.85, aoMapIntensity: 0.7 },
  ancientWood: { color: '#DFC9B0', roughness: 0.85, metalness: 0.04, normalScale: 0.85, aoMapIntensity: 0.75 },
  weatheredMetal: { color: '#E2E8F0', roughness: 0.36, metalness: 0.84, normalScale: 0.55, aoMapIntensity: 0.6 },
  characterCloth: { color: '#CAD8EE', roughness: 0.82, metalness: 0.08, normalScale: 0.5, aoMapIntensity: 0.65 },
  waterNormal: { color: '#1E6F9F', roughness: 0.12, metalness: 0.78, normalScale: 0.6, aoMapIntensity: 0.2 },
  brokenConcrete: { color: '#CBD5E1', roughness: 0.9, metalness: 0.05, normalScale: 0.9, aoMapIntensity: 0.82 },
  celestialMarble: { color: '#FAF6EB', roughness: 0.42, metalness: 0.28, normalScale: 0.62, aoMapIntensity: 0.55 }
};

export function usePBRMaterialProps(type = 'ancientStone', [repeatX = 1, repeatY = 1] = [1, 1], overrides = {}) {
  const graphics = useGraphicsSettings();
  const resolution = graphics.textureResolution || (graphics.quality === 'low' ? 256 : 512);
  const anisotropy = graphics.anisotropy || 4;
  const color = overrides.color;
  const roughness = overrides.roughness;
  const metalness = overrides.metalness;
  const normalScaleVal = overrides.normalScale;
  const envMapIntensity = overrides.envMapIntensity;

  return useMemo(() => {
    const preset = MATERIAL_DEFAULTS[type] || MATERIAL_DEFAULTS.ancientStone;
    const maps = getPBRTextureSet(type, {
      resolution,
      repeatX,
      repeatY,
      anisotropy
    });

    const ns = normalScaleVal ?? preset.normalScale;

    const props = {
      color: color ?? preset.color,
      roughness: roughness ?? preset.roughness,
      metalness: metalness ?? preset.metalness,
      envMapIntensity: envMapIntensity ?? 1.0,
      aoMapIntensity: preset.aoMapIntensity
    };

    if (maps.map) props.map = maps.map;
    if (maps.normalMap) {
      props.normalMap = maps.normalMap;
      props.normalScale = new THREE.Vector2(ns, ns);
    }
    if (maps.roughnessMap) props.roughnessMap = maps.roughnessMap;
    if (maps.aoMap) props.aoMap = maps.aoMap;
    if (maps.metalnessMap) props.metalnessMap = maps.metalnessMap;

    return props;
  }, [type, resolution, repeatX, repeatY, anisotropy, color, roughness, metalness, normalScaleVal, envMapIntensity]);
}

export default usePBRMaterialProps;
