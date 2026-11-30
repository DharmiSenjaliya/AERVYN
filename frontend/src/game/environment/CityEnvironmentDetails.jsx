import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';

/**
 * AERVYN: Echoes of Time - World 2 City Environment Details
 * Asphalt rain puddles with specular reflections, broken concrete slabs,
 * swaying high-voltage cables, and flickering emergency hazard beacons.
 */
export default function CityEnvironmentDetails() {
  const beaconRef = useRef();
  const graphics = useGraphicsSettings();

  // Rain Puddle coordinates on the highway / street
  const puddles = useMemo(() => [
    { pos: [-2.5, 0.03, 8], scale: [3.2, 1, 2.4] },
    { pos: [3.0, 0.03, 2], scale: [2.8, 1, 3.6] },
    { pos: [-1.8, 0.03, -5], scale: [3.5, 1, 2.6] },
    { pos: [2.2, 0.03, -12], scale: [4.0, 1, 2.8] }
  ], []);

  // Broken concrete slabs & road debris
  const debrisSlabs = useMemo(() => [
    { pos: [-4.2, 0.25, 6], scale: [1.8, 0.35, 1.4], rot: [0.15, 0.4, -0.1] },
    { pos: [4.5, 0.2, 4], scale: [1.6, 0.3, 1.8], rot: [-0.1, 0.8, 0.15] },
    { pos: [-3.8, 0.3, -3], scale: [2.2, 0.4, 1.6], rot: [0.2, -0.5, 0.1] },
    { pos: [4.0, 0.25, -9], scale: [1.9, 0.35, 2.0], rot: [-0.15, 0.3, -0.2] }
  ], []);

  useFrame((state) => {
    // Flickering emergency beacon pulse
    if (beaconRef.current) {
      const flicker = Math.sin(state.clock.elapsedTime * 8) > 0.2 ? 1.0 : 0.2;
      beaconRef.current.intensity = flicker * 1.5;
    }
  });

  return (
    <group>
      {/* 1. Reflective Wet Asphalt Rain Puddles */}
      {puddles.map((p, idx) => (
        <mesh
          key={`puddle-${idx}`}
          position={p.pos}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={p.scale}
        >
          <circleGeometry args={[1, 24]} />
          <meshStandardMaterial
            color="#0A101D"
            roughness={0.08}
            metalness={0.92}
            transparent={true}
            opacity={0.88}
          />
        </mesh>
      ))}

      {/* 2. Cracked Concrete Debris Slabs */}
      {debrisSlabs.map((s, idx) => (
        <mesh
          key={`slab-${idx}`}
          position={s.pos}
          rotation={s.rot}
          scale={s.scale}
          castShadow={graphics.shadows}
          receiveShadow
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color="#1F2430"
            roughness={0.94}
            metalness={0.1}
          />
        </mesh>
      ))}

      {/* 3. Swaying High-Voltage Overhead Cables */}
      {[-6, 6].map((x, idx) => (
        <group key={`cable-pole-${idx}`} position={[x, 0, 0]}>
          {/* Utility Pole */}
          <mesh position={[0, 4, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.25, 8, 8]} />
            <meshStandardMaterial color="#1E232F" roughness={0.9} />
          </mesh>
          {/* Crossbar */}
          <mesh position={[idx === 0 ? 0.8 : -0.8, 7.8, 0]}>
            <boxGeometry args={[2.0, 0.2, 0.2]} />
            <meshStandardMaterial color="#171A23" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 4. Damaged Terminal Warning Beacons */}
      {[[-3.5, 1.2, 3], [3.5, 1.2, -7]].map((pos, idx) => (
        <group key={`beacon-${idx}`} position={pos}>
          {/* Beacon Base Stand */}
          <mesh position={[0, -0.6, 0]}>
            <cylinderGeometry args={[0.2, 0.3, 1.2, 8]} />
            <meshStandardMaterial color="#1E232F" roughness={0.9} />
          </mesh>
          {/* Emissive Warning Lens */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.35, 12]} />
            <meshBasicMaterial color="#EF4444" />
          </mesh>
          {/* Local Light on High/Medium */}
          {graphics.shadows && (
            <pointLight
              ref={idx === 0 ? beaconRef : null}
              color="#EF4444"
              intensity={1.2}
              distance={6}
              decay={2}
            />
          )}
        </group>
      ))}
    </group>
  );
}
