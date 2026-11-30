import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';

/**
 * AERVYN: Echoes of Time - Unified Ambient & Temporal Particle Engine
 * Renders atmospheric dust motes, timeline rift embers, and reverse chronal particles.
 * Reacts to Time Freeze (freezes positions) and Time Rewind (inverts velocities).
 */
export default function TemporalParticles({
  count = 200,
  radius = 50,
  color = '#70B8FF',
  size = 0.12,
  speed = 0.4
}) {
  const pointsRef = useRef();
  const graphics = useGraphicsSettings();

  // Scale particle count dynamically with graphics presets
  const actualCount = Math.round(count * graphics.particleDensity);

  const [positions, velocities, baseColor] = useMemo(() => {
    const pos = new Float32Array(actualCount * 3);
    const vel = new Float32Array(actualCount * 3);
    const c = new THREE.Color(color);

    for (let i = 0; i < actualCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * radius;
      pos[i * 3 + 1] = Math.random() * 15 + 0.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * radius;

      vel[i * 3] = (Math.random() - 0.5) * 0.15 * speed;
      vel[i * 3 + 1] = (Math.random() * 0.2 + 0.05) * speed;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.15 * speed;
    }

    return [pos, vel, c];
  }, [actualCount, radius, color, speed]);

  const stateRef = useRef({
    isFrozen: false,
    isRewinding: false
  });

  useEffect(() => {
    const handleFreezeStart = () => { stateRef.current.isFrozen = true; };
    const handleFreezeEnd = () => { stateRef.current.isFrozen = false; };
    const handleRewindStart = () => { stateRef.current.isRewinding = true; };
    const handleRewindEnd = () => { stateRef.current.isRewinding = false; };

    window.addEventListener('aervyn:time-freeze-start', handleFreezeStart);
    window.addEventListener('aervyn:time-freeze-end', handleFreezeEnd);
    window.addEventListener('aervyn:time-rewind-start', handleRewindStart);
    window.addEventListener('aervyn:time-rewind-end', handleRewindEnd);

    return () => {
      window.removeEventListener('aervyn:time-freeze-start', handleFreezeStart);
      window.removeEventListener('aervyn:time-freeze-end', handleFreezeEnd);
      window.removeEventListener('aervyn:time-rewind-start', handleRewindStart);
      window.removeEventListener('aervyn:time-rewind-end', handleRewindEnd);
    };
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current || stateRef.current.isFrozen) return;

    const posArray = pointsRef.current.geometry.attributes.position.array;
    const direction = stateRef.current.isRewinding ? -1.8 : 1.0;
    const dt = delta * direction;

    for (let i = 0; i < actualCount; i++) {
      posArray[i * 3] += velocities[i * 3] * dt;
      posArray[i * 3 + 1] += velocities[i * 3 + 1] * dt;
      posArray[i * 3 + 2] += velocities[i * 3 + 2] * dt;

      // Wrap around boundary bounds
      if (posArray[i * 3 + 1] > 18) {
        posArray[i * 3 + 1] = 0.5;
      } else if (posArray[i * 3 + 1] < 0.2) {
        posArray[i * 3 + 1] = 17.5;
      }
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={actualCount}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={size}
        color={baseColor}
        transparent={true}
        opacity={0.7}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}
