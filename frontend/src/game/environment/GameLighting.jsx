import { useEffect, useState } from 'react';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import LightShaft from './LightShaft';

/**
 * Complete Atmospheric 3D Lighting Rig
 * - Hemisphere sky/ground daylight bounce
 * - Warm dynamic directional sunlight with PCFSoftShadowMap cascades
 * - Cool atmospheric fill light
 * - Indoor Inner Sanctum lighting contrast (z < -18)
 */
export default function GameLighting({
  ambientIntensity = 0.55,
  ambientColor = '#CBD5E1',
  hemiSkyColor = '#BAE6FD',
  hemiGroundColor = '#2F3E35',
  hemiIntensity = 0.78,
  sunPosition = [34, 28, 22],
  sunIntensity = 2.15,
  sunColor = '#FFF3D6',
  fillPosition = [-22, 18, -14],
  fillIntensity = 0.52,
  fillColor = '#7DD3FC',
  shadowBounds = 38,
  shafts = null,
  enableSanctumContrast = true
}) {
  const graphics = useGraphicsSettings();
  const [epoch, setEpoch] = useState('present');

  useEffect(() => {
    const onEpochChanged = (e) => {
      if (e.detail?.epoch) setEpoch(e.detail.epoch);
    };
    window.addEventListener('aervyn:epoch-changed', onEpochChanged);
    return () => window.removeEventListener('aervyn:epoch-changed', onEpochChanged);
  }, []);

  const isPast = epoch === 'past';
  const activeSunColor = isPast ? '#FFE3A8' : sunColor;
  const activeSunIntensity = isPast ? sunIntensity * 1.15 : sunIntensity;
  const activeFillColor = isPast ? '#FDE68A' : fillColor;

  return (
    <group>
      {/* Sky / Forest Floor Hemisphere Bounce */}
      <hemisphereLight args={[isPast ? '#FDE68A' : hemiSkyColor, hemiGroundColor, hemiIntensity]} />

      {/* Soft Ambient Fill */}
      <ambientLight intensity={ambientIntensity} color={ambientColor} />

      {/* Primary Sunlight Directional Key Light with Soft Shadow Map */}
      <directionalLight
        position={sunPosition}
        intensity={activeSunIntensity}
        color={activeSunColor}
        castShadow={graphics.shadows}
        shadow-mapSize-width={graphics.shadowMapSize}
        shadow-mapSize-height={graphics.shadowMapSize}
        shadow-camera-near={0.5}
        shadow-camera-far={120}
        shadow-camera-left={-shadowBounds}
        shadow-camera-right={shadowBounds}
        shadow-camera-top={shadowBounds}
        shadow-camera-bottom={-shadowBounds}
        shadow-bias={graphics.shadowBias}
        shadow-normalBias={graphics.shadowNormalBias ?? 0.025}
      />

      {/* Cool Sky Shadow Fill Directional Light */}
      <directionalLight
        position={fillPosition}
        intensity={fillIntensity}
        color={activeFillColor}
      />

      {/* Indoor Sanctum Atmospheric Contrast Lighting (behind Ancient Stone Gateway z < -18) */}
      {enableSanctumContrast && (
        <group position={[0, 0, -25]}>
          <pointLight color="#38BDF8" intensity={14} distance={22} decay={1.6} position={[-4, 5.5, 1]} />
          <pointLight color="#F59E0B" intensity={12} distance={18} decay={1.6} position={[4, 4.5, 2]} />
          <pointLight color="#818CF8" intensity={16} distance={24} decay={1.5} position={[0, 6.2, -5]} />
        </group>
      )}

      {/* Volumetric Sunlight Shafts */}
      {graphics.lightShafts &&
        Array.isArray(shafts) &&
        shafts.map((shaft, idx) => (
          <LightShaft
            key={`shaft-${idx}`}
            position={shaft.position}
            rotation={shaft.rotation}
            intensity={shaft.intensity ?? 0.22}
          />
        ))}
    </group>
  );
}
