import React, { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import SpatialAudioSource from '../audio/SpatialAudioSource';

/**
 * AERVYN: Echoes of Time - Electrical Arc & Spark VFX
 * Procedural intermittent electric discharge between damaged conduits.
 * Auto-scales spark particle counts with graphics quality.
 */
export default function ElectricalArc({
  start = [-3, 1.5, 0],
  end = [-2, 0.4, 0],
  sparkColor = '#00D9FF',
  frequency = 2.5
}) {
  const lineRef = useRef();
  const sparksRef = useRef();
  const [isActive, setIsActive] = useState(false);
  const graphics = useGraphicsSettings();

  const sparkCount = graphics.isMobile ? 12 : 28;

  const [sparkPositions, sparkVelocities] = useMemo(() => {
    const pos = new Float32Array(sparkCount * 3);
    const vel = new Float32Array(sparkCount * 3);

    for (let i = 0; i < sparkCount; i++) {
      pos[i * 3] = end[0];
      pos[i * 3 + 1] = end[1];
      pos[i * 3 + 2] = end[2];

      vel[i * 3] = (Math.random() - 0.5) * 3.5;
      vel[i * 3 + 1] = Math.random() * 3.0 + 0.5;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 3.5;
    }

    return [pos, vel];
  }, [end, sparkCount]);

  useFrame((state, delta) => {
    // Intermittent pulse timer
    const t = (state.clock.elapsedTime * frequency) % Math.PI;
    const discharge = Math.sin(t) > 0.82;

    if (discharge !== isActive) {
      setIsActive(discharge);
    }

    // Dynamic spark flight
    if (discharge && sparksRef.current) {
      const posArray = sparksRef.current.geometry.attributes.position.array;
      for (let i = 0; i < sparkCount; i++) {
        posArray[i * 3] += sparkVelocities[i * 3] * delta;
        posArray[i * 3 + 1] += sparkVelocities[i * 3 + 1] * delta - 4.5 * delta; // Gravity
        posArray[i * 3 + 2] += sparkVelocities[i * 3 + 2] * delta;

        if (posArray[i * 3 + 1] < end[1] - 0.5) {
          posArray[i * 3] = end[0];
          posArray[i * 3 + 1] = end[1];
          posArray[i * 3 + 2] = end[2];
        }
      }
      sparksRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 1. Jagged Electric Arc Core */}
      {isActive && (
        <group>
          <mesh position={[(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color={sparkColor} />
          </mesh>
          <pointLight
            position={end}
            color={sparkColor}
            intensity={1.5}
            distance={4}
            decay={2}
          />
        </group>
      )}

      {/* 2. Spark Shower Particles */}
      {isActive && (
        <points ref={sparksRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={sparkCount}
              array={sparkPositions}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            size={0.12}
            color={sparkColor}
            transparent={true}
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
      )}

      {/* Spatial Audio Mains Arc Hum */}
      <SpatialAudioSource position={start} maxDistance={16} type="electrical" baseVolume={0.09} />
    </group>
  );
}
