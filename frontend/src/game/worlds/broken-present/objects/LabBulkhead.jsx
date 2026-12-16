import { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import GameState from '../../../engine/GameState';
import InteractionSystem from '../../../systems/InteractionSystem';
import AudioSystem from '../../../systems/AudioSystem';
import CollisionSystem from '../../../systems/CollisionSystem';

/**
 * Underground Research Lab Armored Bulkhead Door (Mission 4)
 * Step 4: Channels the 3 collected Quantum Energy Cores to grant access to the subterranean lab.
 * Uses Rapier fixed doorway frame pillars + kinematic sliding door panel.
 */
export default function LabBulkhead({ position = [0, 0, -20] }) {
  const doorBodyRef = useRef();
  const openHeightRef = useRef(0);
  const [unlocked, setUnlocked] = useState(() => Boolean(GameState.getState().objects?.labBulkheadUnlocked));

  useEffect(() => {
    const [px, py, pz] = position;
    CollisionSystem.registerBoxCollider('lab_bulkhead_left_pillar', px - 4.4, px - 2.6, pz - 0.8, pz + 0.8, py, py + 7.6);
    CollisionSystem.registerBoxCollider('lab_bulkhead_right_pillar', px + 2.6, px + 4.4, pz - 0.8, pz + 0.8, py, py + 7.6);
    if (!GameState.getState().objects?.labBulkheadUnlocked) {
      CollisionSystem.registerBoxCollider('lab_bulkhead_barrier', px - 2.6, px + 2.6, pz - 0.8, pz + 0.8, py, py + 6.5);
    }

    const unsub = GameState.subscribe((state) => {
      const nextUnlocked = Boolean(state.objects.labBulkheadUnlocked);
      setUnlocked(nextUnlocked);
      if (nextUnlocked) {
        CollisionSystem.unregisterCollider('lab_bulkhead_barrier');
      }
    });

    InteractionSystem.register('lab_bulkhead', {
      position: [px, py, pz + 1.5],
      radius: 3.2,
      promptText: 'Inspect Lab Bulkhead',
      onInteract: () => {
        const state = GameState.getState();
        const cores = state.inventory.quantumCoresCollected;

        if (cores >= 3 && !state.objects.labBulkheadUnlocked) {
          AudioSystem.playDoorOpen();
          GameState.setState({
            objects: {
              ...GameState.getState().objects,
              labBulkheadUnlocked: true
            }
          });
          CollisionSystem.unregisterCollider('lab_bulkhead_barrier');
          // Advance to Mission 5: The Time Anomaly
          GameState.advanceStep(5);
          InteractionSystem.unregister('lab_bulkhead');
        } else if (cores < 3) {
          GameState.setInteractionPrompt({
            id: 'bulkhead_locked',
            text: `Bulkhead Sealed (${cores}/3 Quantum Cores)`
          });
        }
      }
    });

    return () => {
      unsub();
      CollisionSystem.unregisterCollider('lab_bulkhead_left_pillar');
      CollisionSystem.unregisterCollider('lab_bulkhead_right_pillar');
      CollisionSystem.unregisterCollider('lab_bulkhead_barrier');
      InteractionSystem.unregister('lab_bulkhead');
    };
  }, [position]);

  useFrame((_, rawDelta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    const delta = Math.min(rawDelta, 0.05);
    if (unlocked && openHeightRef.current < 6.4) {
      openHeightRef.current = Math.min(6.4, openHeightRef.current + delta * 3.5);
      if (doorBodyRef.current) {
        doorBodyRef.current.setNextKinematicTranslation({
          x: position[0],
          y: position[1] + 3.1 + openHeightRef.current,
          z: position[2]
        });
      }
    }
  });

  return (
    <group position={position}>
      {/* Left & Right Frame Pillars + Overhead Lintel (hollow doorway center!) */}
      <RigidBody type="fixed" colliders="cuboid" position={[-3.5, 3.8, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.6, 7.6, 1.4]} />
          <meshStandardMaterial color="#162035" roughness={0.5} metalness={0.7} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[3.5, 3.8, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.6, 7.6, 1.4]} />
          <meshStandardMaterial color="#162035" roughness={0.5} metalness={0.7} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[0, 6.9, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[8.6, 1.4, 1.4]} />
          <meshStandardMaterial color="#162035" roughness={0.5} metalness={0.7} />
        </mesh>
      </RigidBody>

      {/* Kinematic Sliding Armored Door Panel */}
      <RigidBody
        ref={doorBodyRef}
        type="kinematicPosition"
        position={[position[0], position[1] + 3.1 + (unlocked ? 6.4 : 0), position[2]]}
        colliders={false}
      >
        <CuboidCollider args={[2.6, 3.1, 0.4]} />
        <mesh castShadow receiveShadow>
          <boxGeometry args={[5.2, 6.2, 0.8]} />
          <meshStandardMaterial color="#0e172a" roughness={0.4} metalness={0.8} />
        </mesh>
      </RigidBody>

      {/* Biometric / Core Power Receptacle Console */}
      <group position={[3.6, 1.4, 0.8]}>
        <mesh castShadow>
          <boxGeometry args={[0.6, 1.0, 0.3]} />
          <meshStandardMaterial color="#0b101c" roughness={0.4} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0.1, 0.16]}>
          <planeGeometry args={[0.4, 0.5]} />
          <meshBasicMaterial color={unlocked ? '#10B981' : '#00D9FF'} />
        </mesh>
      </group>
    </group>
  );
}
