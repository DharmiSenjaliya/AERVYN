import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider, CylinderCollider } from '@react-three/rapier';
import * as THREE from 'three';
import GameState from '../engine/GameState';
import CollisionSystem from '../systems/CollisionSystem';
import InteractionSystem from '../systems/InteractionSystem';

/**
 * Real Time Manipulation Environmental Bridge & Vault Platform.
 * Reads puzzleStates[puzzleKey]: when shifted to `restoreState` ('past' or 'future'),
 * physically elevates shattered bridge slabs into a solid causeway and clears the chasm collider.
 */
export default function TemporalBridgeVault({
  puzzleKey = 'w1_past_dial',
  restoreState = 'past',
  position = [-11.5, 0, -7],
  direction = -1, // -1 builds bridge toward -X, +1 builds bridge toward +X
  title = 'Collapsed Sanctum Causeway'
}) {
  const [timelineState, setTimelineState] = useState(
    () => GameState.getState().puzzleStates?.[puzzleKey] || 'present'
  );
  const slabBodiesRef = useRef([]);
  const slabEulerRef = useRef(new THREE.Euler());
  const slabQuatRef = useRef(new THREE.Quaternion());
  const progressRef = useRef(timelineState === restoreState ? 1 : 0);

  const isRestored = timelineState === restoreState;
  const isBlueprintPreview = timelineState === 'future' && restoreState === 'past';
  const barrierId = `temporal_rift_${puzzleKey}`;

  useEffect(() => {
    const syncState = (state) => {
      const next = state.puzzleStates?.[puzzleKey] || 'present';
      setTimelineState(next);
    };
    const unsub = GameState.subscribe(syncState);
    return unsub;
  }, [puzzleKey]);

  useEffect(() => {
    // Solid barrier stops walking across the collapsed chasm until timeline is restored
    if (isRestored) {
      CollisionSystem.unregisterCollider(barrierId);
      InteractionSystem.unregister(`${barrierId}_hint`);
    } else {
      const edgeX = position[0] + direction * 0.4;
      CollisionSystem.registerBoxCollider(
        barrierId,
        Math.min(edgeX - 0.6, edgeX + 0.6),
        Math.max(edgeX - 0.6, edgeX + 0.6),
        position[2] - 2.2,
        position[2] + 2.2
      );
      InteractionSystem.register(`${barrierId}_hint`, {
        position: [position[0] - direction * 1.1, position[1], position[2]],
        radius: 2.3,
        promptText: `${title}: Shift Nearby Dial to ${restoreState.toUpperCase()}`,
        onInteract: () => {
          GameState.setInteractionPrompt({
            id: `${barrierId}_msg`,
            text: `Use Nearby Timeline Dial [E] -> ${restoreState.toUpperCase()}`
          });
        }
      });
    }

    return () => {
      CollisionSystem.unregisterCollider(barrierId);
      InteractionSystem.unregister(`${barrierId}_hint`);
    };
  }, [isRestored, barrierId, position, direction, title, restoreState]);

  useFrame((_, rawDelta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    const delta = Math.min(rawDelta, 0.05);
    const target = isRestored ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, Math.min(1, delta * 4.5));

    const p = progressRef.current;
    slabBodiesRef.current.forEach((body, idx) => {
      if (!body) return;
      const collapsedY = -0.85 - (idx % 2) * 0.25;
      const restoredY = 0.04;
      const worldX = position[0] + direction * (0.4 + idx * 1.15);
      const worldY = position[1] + THREE.MathUtils.lerp(collapsedY, restoredY, p);
      const worldZ = position[2];
      body.setNextKinematicTranslation({ x: worldX, y: worldY, z: worldZ });

      slabEulerRef.current.set(
        THREE.MathUtils.lerp(idx % 2 === 0 ? -0.15 : 0.14, 0, p),
        0,
        THREE.MathUtils.lerp((idx % 2 === 0 ? 1 : -1) * 0.22, 0, p)
      );
      slabQuatRef.current.setFromEuler(slabEulerRef.current);
      body.setNextKinematicRotation({
        x: slabQuatRef.current.x,
        y: slabQuatRef.current.y,
        z: slabQuatRef.current.z,
        w: slabQuatRef.current.w
      });
    });
  });

  const accentColor = restoreState === 'past' ? '#F5B942' : '#00D9FF';
  const vaultX = direction * 4.7;

  return (
    <group position={position}>
      {/* Fractured Chasm Void Strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[direction * 1.6, -0.35, 0]}>
        <planeGeometry args={[3.4, 5.2]} />
        <meshBasicMaterial color="#02040a" />
      </mesh>

      {/* 3 Kinematic Rapier Bridge Slabs spanning the Chasm */}
      {[0, 1, 2].map((idx) => (
        <RigidBody
          key={idx}
          ref={(el) => {
            slabBodiesRef.current[idx] = el;
          }}
          type="kinematicPosition"
          position={[position[0] + direction * (0.4 + idx * 1.15), position[1] + (isRestored ? 0.04 : -0.85), position[2]]}
          colliders={false}
          friction={0.9}
        >
          <CuboidCollider args={[0.525, 0.11, 1.25]} />
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.22, 2.5]} />
            <meshStandardMaterial
              color={isRestored ? '#1E293B' : isBlueprintPreview ? '#00D9FF' : '#292524'}
              emissive={isRestored ? accentColor : isBlueprintPreview ? '#00D9FF' : '#000000'}
              emissiveIntensity={isRestored ? 0.45 : isBlueprintPreview ? 0.85 : 0}
              transparent={isBlueprintPreview}
              opacity={isBlueprintPreview ? 0.45 : 1}
              roughness={0.55}
              metalness={0.45}
            />
          </mesh>
        </RigidBody>
      ))}

      {/* Luminous Energy Guide Rails (Active when Restored) */}
      {isRestored && (
        <>
          <mesh position={[direction * 1.55, 0.55, -1.25]}>
            <boxGeometry args={[3.4, 0.08, 0.08]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.8} />
          </mesh>
          <mesh position={[direction * 1.55, 0.55, 1.25]}>
            <boxGeometry args={[3.4, 0.08, 0.08]} />
            <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.8} />
          </mesh>
        </>
      )}

      {/* Ancient Sanctum Vault Platform across the Rift (Fixed Rapier Surface) */}
      <RigidBody type="fixed" colliders={false} position={[vaultX, 0, 0]} friction={0.85}>
        <CylinderCollider args={[0.175, 2.65]} position={[0, -0.05, 0]} />
        <mesh position={[0, -0.05, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[2.5, 2.8, 0.35, 16]} />
          <meshStandardMaterial color="#162038" roughness={0.65} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.6, 2.0, 24]} />
          <meshBasicMaterial color={accentColor} transparent opacity={isRestored ? 0.85 : 0.2} side={THREE.DoubleSide} />
        </mesh>
        <pointLight color={accentColor} intensity={isRestored ? 12 : 3} distance={8} position={[0, 1.8, 0]} />
      </RigidBody>
    </group>
  );
}
