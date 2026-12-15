import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import GameState from '../../../engine/GameState';
import AudioSystem from '../../../systems/AudioSystem';
import InteractionSystem from '../../../systems/InteractionSystem';
import CollisionSystem from '../../../systems/CollisionSystem';
import { usePBRMaterialProps } from '../../../materials/PBRMaterialLibrary';

/**
 * Challenge D: Ancient Physical Pressure Plate Mechanism
 * - Uses a Rapier CuboidCollider sensor to detect the player or the dynamic counterweight block
 * - Physically depresses under weight, illuminates the floor energy conduit, and unseals the Ancient Stone Gate
 */
export default function PressurePlateMechanism({ position = [0, 0, -14.8] }) {
  const plateStoneMat = usePBRMaterialProps('ancientStone', [1, 1]);
  const plateMetalMat = usePBRMaterialProps('weatheredMetal', [1, 1]);
  const padRef = useRef();
  const overlapCountRef = useRef(0);
  const [isPressed, setIsPressed] = useState(false);

  const tryActivateGate = () => {
    const state = GameState.getState();
    const fragments = state.inventory?.fragmentsCollected || 0;

    if (fragments >= 3 && !state.objects?.doorUnlocked) {
      AudioSystem.playDoorOpen();
      GameState.setState({
        objects: { ...state.objects, doorUnlocked: true }
      });
      GameState.advanceStep(8);
      CollisionSystem.registerBoxCollider('ancient_door_barrier', 0, 0, 0, 0);
      InteractionSystem.unregister('ancient_door');
      if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('aervyn:vfx-gate-open', {
            detail: { position: [0, 2.0, -18] }
          })
        );
        window.dispatchEvent(
          new CustomEvent('aervyn:notify', {
            detail: {
              type: 'success',
              title: 'ANCIENT GATE UNSEALED',
              message: 'Pressure mechanism channeled your fragments into the runic lock.',
              duration: 3500
            }
          })
        );
      }
    } else if (fragments < 3 && !state.objects?.doorUnlocked) {
      GameState.setInteractionPrompt({
        id: 'pressure_plate_need_fragments',
        text: `Pressure Plate Engaged — Gather 3 Energy Fragments (${fragments}/3)`
      });
    }
  };

  const handleIntersectionEnter = () => {
    overlapCountRef.current += 1;
    if (!isPressed) {
      setIsPressed(true);
      AudioSystem.playPressurePlate?.();
    }
    tryActivateGate();
  };

  const handleIntersectionExit = () => {
    overlapCountRef.current = Math.max(0, overlapCountRef.current - 1);
    if (overlapCountRef.current === 0) {
      setIsPressed(false);
    }
  };

  useFrame((_, rawDelta) => {
    if (!padRef.current || GameState.getState().currentScene !== 'playing') return;
    const delta = Math.min(rawDelta, 0.05);
    const targetY = isPressed ? 0.045 : 0.14;
    padRef.current.position.y += (targetY - padRef.current.position.y) * Math.min(1, 12 * delta);
  });

  const activeColor = isPressed ? '#10B981' : '#F5B942';

  return (
    <group>
      {/* Pressure Plate Base & Physical Weight Sensor */}
      <group position={position}>
        {/* Outer Stone Frame */}
        <RigidBody type="fixed" colliders="cuboid">
          <mesh position={[0, 0.04, 0]} receiveShadow>
            <boxGeometry args={[2.8, 0.08, 2.8]} />
            <meshStandardMaterial {...plateStoneMat} color="#80796d" roughness={0.84} />
          </mesh>
        </RigidBody>

        {/* Sensor Collider detecting Player Capsule or Dynamic Counterweight Stone */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider
            sensor
            args={[1.15, 0.4, 1.15]}
            position={[0, 0.35, 0]}
            onIntersectionEnter={handleIntersectionEnter}
            onIntersectionExit={handleIntersectionExit}
          />
        </RigidBody>

        {/* Depressing Stone Pad */}
        <mesh ref={padRef} position={[0, 0.14, 0]} receiveShadow castShadow>
          <boxGeometry args={[2.1, 0.12, 2.1]} />
          <meshStandardMaterial
            {...plateMetalMat}
            color="#6f747d"
            emissive={activeColor}
            emissiveIntensity={isPressed ? 0.95 : 0.35}
            roughness={0.55}
            metalness={0.55}
          />
        </mesh>

        {/* Runic Conduit Line connecting Plate to Ancient Stone Gate */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, -1.7]}>
          <planeGeometry args={[0.26, 2.6]} />
          <meshBasicMaterial color={activeColor} transparent opacity={isPressed ? 0.95 : 0.45} />
        </mesh>

        <pointLight color={activeColor} intensity={isPressed ? 10 : 4} distance={6} position={[0, 0.9, 0]} />
      </group>

      {/* Pushable Ancient Counterweight Stone (Dynamic RigidBody) */}
      <RigidBody
        type="dynamic"
        colliders="cuboid"
        mass={16}
        position={[2.5, 0.55, -13.4]}
        friction={0.75}
        linearDamping={1.2}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.92, 0.92]} />
          <meshStandardMaterial
            {...plateStoneMat}
            color="#968f82"
            emissive="#F5B942"
            emissiveIntensity={0.18}
            roughness={0.75}
            metalness={0.25}
          />
        </mesh>
      </RigidBody>
    </group>
  );
}
