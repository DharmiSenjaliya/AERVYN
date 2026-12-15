import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import GameState from '../engine/GameState';
import SideMissionManager from '../systems/SideMissionManager';
import InteractionSystem from '../systems/InteractionSystem';

/**
 * Procedural 3D Collectible Pickup Component
 * Features floating bob, continuous axial rotation, category-specific geometry,
 * dynamic proximity [E] interaction prompts, and audio/particle pickup cues.
 */
export default function CollectiblePickup({
  id,
  category = 'chrono_shard',
  position = [0, 1, 0],
  name = 'Temporal Artifact',
  xpReward = 30
}) {
  const meshRef = useRef();
  const ringRef = useRef();
  const burstRef = useRef();
  const collectingProgressRef = useRef(0);
  const [isCollected, setIsCollected] = useState(() => Boolean(SideMissionManager.collectedIds?.has(id)));
  const [isCollecting, setIsCollecting] = useState(false);

  useFrame((state, delta) => {
    if (isCollected || !meshRef.current) return;
    if (GameState.getState().currentScene !== 'playing') return;

    if (isCollecting) {
      collectingProgressRef.current += delta * 2.2;
      const p = collectingProgressRef.current;
      meshRef.current.position.y = position[1] + p * 1.4;
      meshRef.current.rotation.y += delta * 12;
      const scale = Math.max(0.01, 1 - p * 0.7);
      meshRef.current.scale.set(scale, scale, scale);
      if (burstRef.current) {
        const ringScale = 1 + p * 3.2;
        burstRef.current.scale.set(ringScale, ringScale, ringScale);
        burstRef.current.material.opacity = Math.max(0, 0.85 - p);
      }
      if (p >= 1) {
        setIsCollected(true);
      }
      return;
    }

    // Smooth floating bob and axial rotation
    const t = state.clock.getElapsedTime();
    meshRef.current.position.y = position[1] + Math.sin(t * 2.2 + position[0]) * 0.15;
    meshRef.current.rotation.y += delta * 1.5;
    if (ringRef.current) {
      ringRef.current.rotation.x += delta * 0.8;
      ringRef.current.rotation.z += delta * 1.2;
    }
  });

  // Register unified InteractionSystem handler (supports Keyboard [E], Gamepad X/Square, & Mobile Touch)
  useEffect(() => {
    if (isCollected || isCollecting) {
      InteractionSystem.unregister(`collect_${id}`);
      return undefined;
    }

    InteractionSystem.register(`collect_${id}`, {
      position,
      radius: 2.3,
      promptText: `Collect ${name}`,
      onInteract: () => {
        collectingProgressRef.current = 0;
        setIsCollecting(true);
        SideMissionManager.collectItem(id, xpReward, name);
        InteractionSystem.unregister(`collect_${id}`);
      }
    });

    return () => InteractionSystem.unregister(`collect_${id}`);
  }, [isCollected, isCollecting, id, position, name, xpReward]);

  if (isCollected) return null;

  // Category Colors & Geometries
  const isShard = category === 'chrono_shard';
  const isMemory = category === 'memory_fragment';
  const isRelic = category === 'ancient_relic' || category === 'future_record' || category === 'secret_artifact';

  const mainColor = isMemory ? '#C084FC' : isRelic ? '#F5B942' : '#00D9FF';

  return (
    <group position={[position[0], 0, position[2]]}>
      <group ref={meshRef} position={[0, position[1], 0]}>
        {/* Core Geometry */}
        {isShard && (
          <mesh castShadow>
            <octahedronGeometry args={[0.35, 0]} />
            <meshStandardMaterial
              color="#00D9FF"
              emissive="#00A3FF"
              emissiveIntensity={1.2}
              roughness={0.2}
              metalness={0.8}
            />
          </mesh>
        )}

        {isMemory && (
          <mesh castShadow>
            <icosahedronGeometry args={[0.32, 0]} />
            <meshStandardMaterial
              color="#C084FC"
              emissive="#9333EA"
              emissiveIntensity={1.4}
              roughness={0.15}
              metalness={0.6}
            />
          </mesh>
        )}

        {isRelic && (
          <mesh castShadow>
            <torusKnotGeometry args={[0.22, 0.08, 64, 16]} />
            <meshStandardMaterial
              color="#F5B942"
              emissive="#D97706"
              emissiveIntensity={1.3}
              roughness={0.25}
              metalness={0.9}
            />
          </mesh>
        )}

        {/* Orbiting Ring */}
        <mesh ref={ringRef}>
          <torusGeometry args={[0.5, 0.02, 16, 32]} />
          <meshBasicMaterial color={mainColor} transparent opacity={0.65} />
        </mesh>

        {/* Collection Burst Halo */}
        {isCollecting && (
          <mesh ref={burstRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.4, 0.65, 32]} />
            <meshBasicMaterial color={mainColor} transparent opacity={0.85} />
          </mesh>
        )}

        {/* Point Light Glow */}
        <pointLight color={mainColor} intensity={1.5} distance={4.5} />
      </group>
    </group>
  );
}
