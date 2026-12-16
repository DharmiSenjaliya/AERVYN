import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';

/**
 * AERVYN: Echoes of Time - Luminous Energy Bridge
 * Holographic phase bridge connecting floating islands with animated energy pulse.
 */
export default function EnergyBridge({
  position = [0, 2, -18],
  width = 3.2,
  length = 16,
  color = '#00D9FF'
}) {
  const bridgeMatRef = useRef();
  const graphics = useGraphicsSettings();

  useFrame((state) => {
    if (bridgeMatRef.current) {
      bridgeMatRef.current.opacity = 0.65 + Math.sin(state.clock.elapsedTime * 3.0) * 0.15;
    }
  });

  return (
    <group position={position}>
      {/* Fixed Rapier Bridge Deck + Guardrail Colliders */}
      <RigidBody type="fixed" colliders={false} friction={0.9}>
        <CuboidCollider args={[width / 2, 0.12, length / 2]} position={[0, -0.12, 0]} />
        <CuboidCollider args={[0.08, 0.45, length / 2]} position={[-width / 2, 0.45, 0]} />
        <CuboidCollider args={[0.08, 0.45, length / 2]} position={[width / 2, 0.45, 0]} />
      </RigidBody>

      {/* 1. Main Energy Walkway Slab */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial
          ref={bridgeMatRef}
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          roughness={0.1}
          metalness={0.8}
          transparent={true}
          opacity={0.7}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Concentric Hexagonal Floor Inlay */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width * 0.85, length]} />
        <meshBasicMaterial
          color="#A855F7"
          wireframe={true}
          transparent={true}
          opacity={0.35}
        />
      </mesh>

      {/* 3. Luminous Guardrail Beams */}
      {[-width / 2, width / 2].map((x, idx) => (
        <group key={`rail-${idx}`} position={[x, 0.45, 0]}>
          <mesh>
            <boxGeometry args={[0.12, 0.8, length]} />
            <meshStandardMaterial
              color="#00E5FF"
              emissive="#00D9FF"
              emissiveIntensity={0.6}
              roughness={0.2}
              metalness={0.8}
              transparent={true}
              opacity={0.75}
            />
          </mesh>
        </group>
      ))}

      {/* 4. Local Underlight on High/Medium */}
      {graphics.shadows && (
        <pointLight
          position={[0, 1.0, 0]}
          color={color}
          intensity={1.0}
          distance={10}
          decay={2}
        />
      )}
    </group>
  );
}
