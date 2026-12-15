import { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import GameState from '../../../engine/GameState';
import InteractionSystem from '../../../systems/InteractionSystem';
import AudioSystem from '../../../systems/AudioSystem';
import CollisionSystem from '../../../systems/CollisionSystem';
import { usePBRMaterialProps } from '../../../materials/PBRMaterialLibrary';

/**
 * Ancient Stone Gate & Kinematic Rapier Door Leaves
 * Step 7 in The Forgotten Awakening:
 * Unlocks via the Ancient Pressure Plate Mechanism (Challenge D) or [E] once 3 fragments are gathered.
 */
export default function AncientDoor({ position = [0, 0, -18] }) {
  const gateStoneMat = usePBRMaterialProps('ancientStone', [1, 2]);
  const leftBodyRef = useRef();
  const rightBodyRef = useRef();
  const openAmountRef = useRef(0);

  const [unlocked, setUnlocked] = useState(() => Boolean(GameState.getState().objects?.doorUnlocked));

  useEffect(() => {
    if (!GameState.getState().objects?.doorUnlocked) {
      CollisionSystem.registerBoxCollider('ancient_door_barrier', -3.5, 3.5, -19, -17, 0, 7.2);
    }

    const unsub = GameState.subscribe((state) => {
      const isUnlocked = Boolean(state.objects?.doorUnlocked);
      setUnlocked(isUnlocked);
      if (isUnlocked) {
        CollisionSystem.registerBoxCollider('ancient_door_barrier', 0, 0, 0, 0);
      }
    });

    InteractionSystem.register('ancient_door', {
      position: [0, 0, -16],
      radius: 3.5,
      promptText: 'Inspect Ancient Stone Gateway',
      onInteract: () => {
        const state = GameState.getState();
        const fragments = state.inventory.fragmentsCollected;

        if (fragments >= 3 && !state.objects.doorUnlocked) {
          AudioSystem.playDoorOpen();
          GameState.setState({
            objects: { ...state.objects, doorUnlocked: true }
          });
          GameState.advanceStep(8);
          CollisionSystem.registerBoxCollider('ancient_door_barrier', 0, 0, 0, 0);
          InteractionSystem.unregister('ancient_door');
          if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
            window.dispatchEvent(new CustomEvent('aervyn:vfx-gate-open', { detail: { position } }));
          }
        } else if (fragments < 3) {
          GameState.setInteractionPrompt({
            id: 'door_locked',
            text: `Runic Seal Active (${fragments}/3 Fragments) — Step on Pressure Plate after gathering`
          });
        }
      }
    });

    return () => {
      unsub();
      InteractionSystem.unregister('ancient_door');
    };
  }, [position]);

  useFrame((_, rawDelta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    const delta = Math.min(rawDelta, 0.05);

    if (unlocked && openAmountRef.current < 1) {
      openAmountRef.current = Math.min(1, openAmountRef.current + delta * 0.75);
      const slide = openAmountRef.current * 2.9;

      if (leftBodyRef.current) {
        leftBodyRef.current.setNextKinematicTranslation({
          x: position[0] - 1.6 - slide,
          y: position[1] + 3.5,
          z: position[2]
        });
      }
      if (rightBodyRef.current) {
        rightBodyRef.current.setNextKinematicTranslation({
          x: position[0] + 1.6 + slide,
          y: position[1] + 3.5,
          z: position[2]
        });
      }
    }
  });

  return (
    <group>
      {/* Left Heavy Stone Door Leaf (Kinematic Rapier Collider) */}
      <RigidBody
        ref={leftBodyRef}
        type="kinematicPosition"
        position={[position[0] - 1.6, position[1] + 3.5, position[2]]}
        colliders={false}
      >
        <CuboidCollider args={[1.6, 3.5, 0.4]} />
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.2, 7, 0.8]} />
          <meshStandardMaterial {...gateStoneMat} color="#8e877a" roughness={0.82} metalness={0.12} />
        </mesh>
      </RigidBody>

      {/* Right Heavy Stone Door Leaf (Kinematic Rapier Collider) */}
      <RigidBody
        ref={rightBodyRef}
        type="kinematicPosition"
        position={[position[0] + 1.6, position[1] + 3.5, position[2]]}
        colliders={false}
      >
        <CuboidCollider args={[1.6, 3.5, 0.4]} />
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.2, 7, 0.8]} />
          <meshStandardMaterial {...gateStoneMat} color="#8e877a" roughness={0.82} metalness={0.12} />
        </mesh>
      </RigidBody>

      {/* Runic Lock Emblem at Gate Center */}
      {!unlocked && (
        <group position={[position[0], position[1] + 3.5, position[2] + 0.45]}>
          <mesh>
            <circleGeometry args={[0.6, 16]} />
            <meshStandardMaterial
              color="#00D9FF"
              emissive="#00D9FF"
              emissiveIntensity={1.5}
            />
          </mesh>
          <pointLight color="#00D9FF" intensity={12} distance={6} />
        </group>
      )}
    </group>
  );
}
