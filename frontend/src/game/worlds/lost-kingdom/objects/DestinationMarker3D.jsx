import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GameState from '../../../engine/GameState';
import TutorialManager from '../../../systems/TutorialManager';
import { getActiveWorld1Destination } from '../missionDestinations';

/**
 * 3D Destination Waypoint Beacon for World 1 ("The Forgotten Awakening")
 * Guides the player toward the active objective with a subtle light beam and ground halo.
 */
export default function DestinationMarker3D() {
  const [tutActive, setTutActive] = useState(() => TutorialManager.getSnapshot().active);
  const [dest, setDest] = useState(() => getActiveWorld1Destination(GameState.getState()));
  const ringRef = useRef();
  const crystalRef = useRef();

  useEffect(() => {
    const unsubTut = TutorialManager.subscribe((snap) => {
      setTutActive(Boolean(snap.active));
    });
    const unsubGame = GameState.subscribe((state) => {
      setDest(getActiveWorld1Destination(state));
    });
    return () => {
      unsubTut();
      unsubGame();
    };
  }, []);

  useFrame((state, delta) => {
    if (tutActive || !dest) return;
    if (GameState.getState().currentScene !== 'playing') return;

    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 1.1;
      const pulse = 1 + Math.sin(t * 2.8) * 0.08;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 1.8;
      crystalRef.current.position.y = 3.2 + Math.sin(t * 2.4) * 0.25;
    }
  });

  if (tutActive || !dest) return null;

  const [x, y, z] = dest.position;
  const color = dest.color || '#F5B942';

  return (
    <group position={[x, y + 0.06, z]}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.3, 1.6, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 4.5, 0]}>
        <cylinderGeometry args={[0.16, 0.55, 9, 16, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={crystalRef} position={[0, 3.2, 0]}>
        <octahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.0} roughness={0.2} metalness={0.8} />
      </mesh>
    </group>
  );
}
