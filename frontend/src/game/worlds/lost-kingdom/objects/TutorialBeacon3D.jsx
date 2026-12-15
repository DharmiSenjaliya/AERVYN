import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import TutorialManager from '../../../systems/TutorialManager';
import GameState from '../../../engine/GameState';

/**
 * 3D In-World Tutorial Navigation Beacon
 * Renders a glowing ground ring, translucent light pillar, and floating marker
 * directly inside The Lost Kingdom when a tutorial step has a physical 3D goal.
 */
export default function TutorialBeacon3D() {
  const [snap, setSnap] = useState(() => TutorialManager.getSnapshot());
  const ringRef = useRef();
  const diamondRef = useRef();

  useEffect(() => {
    return TutorialManager.subscribe((next) => setSnap(next));
  }, []);

  useFrame((state, delta) => {
    if (!snap.active || !snap.target) return;
    if (GameState.getState().currentScene !== 'playing') return;

    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 1.4;
      const pulse = 1 + Math.sin(t * 3.5) * 0.1;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
    if (diamondRef.current) {
      diamondRef.current.rotation.y += delta * 2.2;
      diamondRef.current.position.y = 2.6 + Math.sin(t * 2.8) * 0.22;
    }
  });

  if (!snap.active || !snap.target || snap.transitioning) return null;

  const [tx, , tz] = snap.target.position;
  const color = snap.target.color || '#00D9FF';
  const radius = snap.target.radius || 2.0;

  return (
    <group position={[tx, 0.04, tz]}>
      {/* Outer Pulsing Navigation Ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.58, radius * 0.72, 36]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* Inner Ground Halo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[radius * 0.45, 28]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>

      {/* Vertical Translucent Light Beam */}
      <mesh position={[0, 3.1, 0]}>
        <cylinderGeometry args={[0.28, 0.72, 6.2, 20, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      {/* Floating Waypoint Diamond */}
      <mesh ref={diamondRef} position={[0, 2.6, 0]}>
        <octahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} roughness={0.15} metalness={0.85} />
      </mesh>

      <pointLight position={[0, 1.8, 0]} color={color} intensity={8} distance={7} />
    </group>
  );
}
