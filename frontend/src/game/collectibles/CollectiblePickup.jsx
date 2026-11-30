import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GameState from '../engine/GameState';
import SideMissionManager from '../systems/SideMissionManager';
import AudioSystem from '../systems/AudioSystem';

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
  const [isCollected, setIsCollected] = useState(false);
  const [inRange, setInRange] = useState(false);

  useEffect(() => {
    // Check if already in collected IDs set
    if (SideMissionManager.collectedIds?.has(id)) {
      setIsCollected(true);
    }
  }, [id]);

  useFrame((state, delta) => {
    if (isCollected || !meshRef.current) return;

    // Smooth floating bob and axial rotation
    const t = state.clock.getElapsedTime();
    meshRef.current.position.y = position[1] + Math.sin(t * 2.2 + position[0]) * 0.15;
    meshRef.current.rotation.y += delta * 1.5;
    if (ringRef.current) {
      ringRef.current.rotation.x += delta * 0.8;
      ringRef.current.rotation.z += delta * 1.2;
    }

    // Distance check to player position
    const playerPos = GameState.getState().player.position;
    if (playerPos) {
      const dx = position[0] - playerPos[0];
      const dy = position[1] - playerPos[1];
      const dz = position[2] - playerPos[2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      setInRange(dist < 2.6);
    }
  });

  // Handle [E] keypress to collect
  useEffect(() => {
    if (!inRange || isCollected) return;

    const handleKeyDown = (e) => {
      if ((e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey) {
        setIsCollected(true);
        SideMissionManager.collectItem(id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inRange, isCollected, id]);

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

        {/* Point Light Glow */}
        <pointLight color={mainColor} intensity={1.5} distance={4.5} />
      </group>

      {/* Proximity Interaction Prompt */}
      {inRange && (
        <mesh position={[0, position[1] + 0.75, 0]}>
          <planeGeometry args={[1.4, 0.4]} />
          <meshBasicMaterial color="#0A192F" transparent opacity={0.85} depthTest={false} />
        </mesh>
      )}
    </group>
  );
}
