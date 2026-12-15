import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import GameDebugStore from './GameDebugStore';
import CollisionSystem from '../systems/CollisionSystem';
import GameState from '../engine/GameState';

/**
 * Inside-PhysicsWorld Debug Visualizer (DEV-ONLY)
 * Renders AABB spatial collision wireframes + real-time player ground raycast probe
 * alongside Rapier's native collider debug wireframes, and polls live body/collider counts.
 */
export default function CollisionDebugVisualizer() {
  const { world } = useRapier();
  const [debugState, setDebugState] = useState(() => ({
    enabled: GameDebugStore.enabled,
    showColliders: GameDebugStore.showPhysicsColliders
  }));
  const [boxes, setBoxes] = useState([]);
  const pollAccumRef = useRef(0);
  const rayLineRef = useRef();

  const rayPositions = useMemo(() => new Float32Array([0, 0.9, 0, 0, -0.4, 0]), []);

  useEffect(() => {
    if (!GameDebugStore.isDev) return undefined;
    const unsub = GameDebugStore.subscribe((snap) => {
      setDebugState({
        enabled: snap.enabled,
        showColliders: snap.showPhysicsColliders
      });
    });
    return unsub;
  }, []);

  useFrame((_, rawDelta) => {
    if (!GameDebugStore.isDev) return;
    if (!debugState.enabled && !debugState.showColliders) return;

    // Update ground detection ray indicator beneath player
    if (debugState.showColliders && rayLineRef.current) {
      const pPos = GameState.state.player?.position || [0, 0, 0];
      const posAttr = rayLineRef.current.geometry.attributes.position;
      posAttr.setXYZ(0, pPos[0], pPos[1] + 0.9, pPos[2]);
      posAttr.setXYZ(1, pPos[0], pPos[1] - 0.35, pPos[2]);
      posAttr.needsUpdate = true;
      rayLineRef.current.material.color.set(GameState.state.player?.isGrounded ? '#10B981' : '#EF4444');
    }

    pollAccumRef.current += rawDelta;
    if (pollAccumRef.current >= 0.3) {
      pollAccumRef.current = 0;
      const bodiesCount = world?.bodies?.len ? world.bodies.len() : 0;
      const collidersCount = world?.colliders?.len ? world.colliders.len() : 0;
      const aabbs = CollisionSystem.colliders || [];

      GameDebugStore.updateMetrics({
        bodiesCount,
        collidersCount,
        staticAabbCount: aabbs.length
      });

      if (debugState.showColliders) {
        setBoxes(aabbs.map((c) => ({ ...c })));
      }
    }
  });

  if (!GameDebugStore.isDev || !debugState.showColliders) {
    return null;
  }

  return (
    <group>
      {/* Static CollisionSystem AABB Wireframes */}
      {boxes.map((b) => {
        const sx = Math.max(0.05, b.maxX - b.minX);
        const sy = Math.max(0.05, (b.maxY ?? 10) - (b.minY ?? 0));
        const sz = Math.max(0.05, b.maxZ - b.minZ);
        const cx = (b.minX + b.maxX) / 2;
        const cy = ((b.minY ?? 0) + (b.maxY ?? 10)) / 2;
        const cz = (b.minZ + b.maxZ) / 2;
        return (
          <mesh key={b.id} position={[cx, cy, cz]}>
            <boxGeometry args={[sx, sy, sz]} />
            <meshBasicMaterial color="#00D9FF" wireframe transparent opacity={0.45} />
          </mesh>
        );
      })}

      {/* Live Player Ground Detection Raycast Line */}
      <line ref={rayLineRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[rayPositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={THREE.Color.NAMES ? '#10B981' : '#10B981'} />
      </line>
    </group>
  );
}
