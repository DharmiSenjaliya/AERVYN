import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';

/**
 * AERVYN: Echoes of Time - Unified Weather Engine
 * Configurable for clear, rain, mist, dust, and temporal storms.
 * Scales particle density according to graphics settings and device capacity.
 */
export default function WeatherSystem({
  type = 'rain', // 'rain' | 'mist' | 'dust' | 'temporal_storm'
  intensity = 1.0,
  areaSize = 60,
  height = 20
}) {
  const pointsRef = useRef();
  const graphics = useGraphicsSettings();

  const particleCount = Math.round(graphics.weatherParticleCount * intensity);

  const [positions, velocities, colors, size] = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const vel = new Float32Array(particleCount * 3);
    const col = new Float32Array(particleCount * 3);

    const isRain = type === 'rain';
    const isMist = type === 'mist';
    const isStorm = type === 'temporal_storm';
    const particleSize = isRain ? 0.14 : (isMist ? 0.28 : (isStorm ? 0.22 : 0.16));

    const colorA = isStorm
      ? new THREE.Color('#A855F7')
      : isRain
      ? new THREE.Color('#93C5FD')
      : new THREE.Color('#FDE68A');
    const colorB = isStorm ? new THREE.Color('#00D9FF') : new THREE.Color('#E2E8F0');

    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * areaSize;
      pos[i * 3 + 1] = Math.random() * height;
      pos[i * 3 + 2] = (Math.random() - 0.5) * areaSize;

      if (isRain) {
        vel[i * 3] = -0.5; // Wind angle
        vel[i * 3 + 1] = -14.0 - Math.random() * 6.0; // Falling speed
        vel[i * 3 + 2] = 0.2;
      } else if (isStorm) {
        vel[i * 3] = (Math.random() - 0.5) * 8.0;
        vel[i * 3 + 1] = -10.0 - Math.random() * 8.0;
        vel[i * 3 + 2] = (Math.random() - 0.5) * 8.0;
      } else {
        // Floating gentle dust / mist
        vel[i * 3] = (Math.random() - 0.5) * 0.4;
        vel[i * 3 + 1] = (Math.random() - 0.5) * 0.25;
        vel[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      }

      const lerped = colorA.clone().lerp(colorB, Math.random());
      col[i * 3] = lerped.r;
      col[i * 3 + 1] = lerped.g;
      col[i * 3 + 2] = lerped.b;
    }

    return [pos, vel, col, particleSize];
  }, [type, particleCount, areaSize, height]);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;

    const posArray = pointsRef.current.geometry.attributes.position.array;
    const isFalling = type === 'rain' || type === 'temporal_storm';

    for (let i = 0; i < particleCount; i++) {
      posArray[i * 3] += velocities[i * 3] * delta;
      posArray[i * 3 + 1] += velocities[i * 3 + 1] * delta;
      posArray[i * 3 + 2] += velocities[i * 3 + 2] * delta;

      if (isFalling) {
        if (posArray[i * 3 + 1] < 0.1) {
          posArray[i * 3 + 1] = height;
          posArray[i * 3] = (Math.random() - 0.5) * areaSize;
          posArray[i * 3 + 2] = (Math.random() - 0.5) * areaSize;
        }
      } else {
        // Floating bounds wrap
        if (posArray[i * 3 + 1] > height) posArray[i * 3 + 1] = 0.5;
        if (posArray[i * 3 + 1] < 0.5) posArray[i * 3 + 1] = height;
      }
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particleCount}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={particleCount}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={size}
        vertexColors={true}
        transparent={true}
        opacity={type === 'rain' ? 0.65 : 0.45}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}
