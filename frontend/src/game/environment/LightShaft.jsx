import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';

/**
 * AERVYN: Echoes of Time - Lightweight Volumetric Light Shaft (God-Ray)
 * Efficient translucent conical geometry with soft sine alpha breathing.
 * Degrades gracefully or hides on LOW graphics settings.
 */
export default function LightShaft({
  position = [0, 8, 0],
  rotation = [0.35, 0, -0.2],
  topRadius = 0.5,
  bottomRadius = 4.0,
  height = 14,
  color = '#FFF3D0',
  intensity = 0.35
}) {
  const meshRef = useRef();
  const graphics = useGraphicsSettings();

  useFrame((state) => {
    if (meshRef.current) {
      // Gentle subtle dust breathing
      meshRef.current.material.opacity =
        intensity * (0.85 + Math.sin(state.clock.elapsedTime * 1.5) * 0.15);
    }
  });

  // Automatically skip rendering on LOW preset
  if (!graphics.lightShafts) return null;

  return (
    <group position={position} rotation={rotation}>
      <mesh ref={meshRef}>
        <cylinderGeometry
          args={[topRadius, bottomRadius, height, 16, 1, true]}
        />
        <meshBasicMaterial
          color={color}
          transparent={true}
          opacity={intensity}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
