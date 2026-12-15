import { useEffect, useState } from 'react';
import { Stars, Sky, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import WeatherSystem from './WeatherSystem';

/**
 * Reusable Atmospheric Sky, IBL Environment Reflections, Fog & Weather Rig
 * Supports bright daylight outdoor exploration (World 1) with procedural Lightformer IBL
 * and reactive Epoch Shifting (Present mist vs 1240 AD Golden Dawn).
 */
export default function GameEnvironment({
  mode = 'daylight', // 'daylight' | 'cosmic'
  backgroundColor = '#84ADD0',
  fogNear = 24,
  baseFogFar = 96,
  sunPosition = [34, 24, 22],
  weatherType = 'dust',
  weatherIntensity = 0.65,
  weatherArea = 70,
  weatherHeight = 16,
  showStars = false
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

  const isPastDaylight = mode === 'daylight' && epoch === 'past';
  const activeBg = isPastDaylight ? '#C9A978' : backgroundColor;
  const fogFar = Math.round(baseFogFar * (graphics.fogFarOffset || 1) * (isPastDaylight ? 1.12 : 1));
  const envResolution = graphics.quality === 'low' ? 64 : 128;

  return (
    <group>
      <color attach="background" args={[activeBg]} />
      <fog attach="fog" args={[activeBg, fogNear, fogFar]} />

      {/* Atmospheric Daylight Sky or Cosmic Sky Dome */}
      {mode === 'daylight' ? (
        <Sky
          distance={450}
          sunPosition={isPastDaylight ? [28, 18, 26] : sunPosition}
          inclination={isPastDaylight ? 0.45 : 0.49}
          azimuth={0.22}
          turbidity={isPastDaylight ? 7.5 : 5.5}
          rayleigh={isPastDaylight ? 2.1 : 1.6}
          mieCoefficient={0.005}
          mieDirectionalG={0.82}
        />
      ) : (
        <mesh scale={[-1, 1, 1]}>
          <sphereGeometry args={[125, 24, 16]} />
          <meshBasicMaterial color="#0B132B" side={THREE.BackSide} fog={false} />
        </mesh>
      )}

      {/* Offline-Safe Procedural PBR Environment Map (IBL) */}
      <Environment resolution={envResolution} frames={1}>
        <Lightformer
          form="ring"
          intensity={mode === 'daylight' ? 2.2 : 1.0}
          color={mode === 'daylight' ? '#FFF5DC' : '#38BDF8'}
          position={sunPosition}
          scale={[18, 18, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={mode === 'daylight' ? 1.4 : 0.7}
          color={mode === 'daylight' ? '#93C5FD' : '#1E3A8A'}
          position={[0, 20, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[45, 45, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.55}
          color={mode === 'daylight' ? '#364A3E' : '#0F172A'}
          position={[0, -10, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[50, 50, 1]}
        />
      </Environment>

      {showStars && (
        <Stars
          radius={95}
          depth={55}
          count={graphics.starCount}
          factor={4}
          saturation={0.6}
          fade
          speed={1.0}
        />
      )}

      {weatherType && (
        <WeatherSystem
          type={weatherType}
          intensity={weatherIntensity}
          areaSize={weatherArea}
          height={weatherHeight}
        />
      )}
    </group>
  );
}
