import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider, CylinderCollider } from '@react-three/rapier';
import * as THREE from 'three';
import GameState from '../../../engine/GameState';
import CollisionSystem from '../../../systems/CollisionSystem';

/**
 * World 3: The Time Labyrinth (Mission 4 Puzzle Area)
 * Features:
 * - Solid Rapier maze platforms from z = -22 to z = -36 plus Hub approach bridge
 * - Kinematic Rapier moving energy bridge gliding between center and north switch
 * - Fixed Rapier forcefield barrier guarding Research Spire until solved
 */
export default function TimeLabyrinth() {
  const movingPlatformBodyRef = useRef();
  const forcefieldRef = useRef();
  const [labyrinthSolved, setLabyrinthSolved] = React.useState(
    GameState.getState().objects.labyrinthSolved
  );

  useEffect(() => {
    const unsub = GameState.subscribe((state) => {
      setLabyrinthSolved(state.objects.labyrinthSolved);
    });

    // Register forcefield collider initially if not yet solved
    if (!GameState.getState().objects.labyrinthSolved) {
      CollisionSystem.registerCollider('labyrinth_forcefield_door', {
        min: [-4, 0, -38.5],
        max: [4, 8, -37.5]
      });
    }

    return () => {
      unsub();
      CollisionSystem.unregisterCollider('labyrinth_forcefield_door');
    };
  }, []);

  useEffect(() => {
    if (labyrinthSolved) {
      CollisionSystem.unregisterCollider('labyrinth_forcefield_door');
    }
  }, [labyrinthSolved]);

  useFrame((state) => {
    if (GameState.getState().currentScene !== 'playing') return;
    const time = state.clock.elapsedTime;

    // Animate kinematic Rapier energy platform across the chasm
    if (movingPlatformBodyRef.current) {
      movingPlatformBodyRef.current.setNextKinematicTranslation({
        x: Math.sin(time * 0.9) * 4.2,
        y: 2 - 0.15,
        z: -28 - 3.5
      });
    }

    // Forcefield pulse
    if (forcefieldRef.current && !labyrinthSolved) {
      forcefieldRef.current.material.opacity = 0.55 + Math.sin(time * 4) * 0.2;
    }
  });

  return (
    <group position={[0, 2, -28]}>
      {/* Approach Causeway linking Central Ruins Hub (z=-18) to Labyrinth Entry (z=-24) */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, -0.2, 7.2]} friction={0.9}>
        <mesh receiveShadow>
          <boxGeometry args={[3.6, 0.36, 7.2]} />
          <meshStandardMaterial color="#131e38" roughness={0.4} metalness={0.7} />
        </mesh>
      </RigidBody>

      {/* =========================================================================
          1. LABYRINTH ENTRY PROMENADE & CENTRAL PEDESTAL
      ========================================================================= */}
      {/* Central Maze Hub Platform */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, -0.2, 0]} friction={0.9}>
        <mesh receiveShadow>
          <boxGeometry args={[8, 0.4, 8]} />
          <meshStandardMaterial color="#111933" roughness={0.4} metalness={0.7} />
        </mesh>
      </RigidBody>

      {/* Hexagonal Maze Floor Circuit Inset */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.5, 3.2, 6]} />
        <meshStandardMaterial
          color={labyrinthSolved ? '#00D9FF' : '#7047FF'}
          emissive={labyrinthSolved ? '#00D9FF' : '#7047FF'}
          emissiveIntensity={2.0}
        />
      </mesh>

      {/* =========================================================================
          2. LEFT WING (SWITCH ALPHA PLATFORM) [x = -8, z = 2]
      ========================================================================= */}
      <group position={[-8, 0, 2]}>
        <RigidBody type="fixed" colliders={false} friction={0.9}>
          <CylinderCollider args={[0.2, 3]} position={[0, -0.2, 0]} />
        </RigidBody>
        <mesh position={[0, -0.2, 0]} receiveShadow>
          <cylinderGeometry args={[3, 3, 0.4, 6]} />
          <meshStandardMaterial color="#0e162a" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.2, 2.6, 6]} />
          <meshStandardMaterial color="#F5B942" emissive="#F5B942" emissiveIntensity={1.5} />
        </mesh>
      </group>

      {/* Fixed Bridge to Left Wing */}
      <RigidBody type="fixed" colliders="cuboid" position={[-4, -0.2, 1]} rotation={[0, 0.25, 0]} friction={0.9}>
        <mesh receiveShadow>
          <boxGeometry args={[3.5, 0.35, 1.8]} />
          <meshStandardMaterial color="#131e38" roughness={0.5} metalness={0.6} />
        </mesh>
      </RigidBody>

      {/* =========================================================================
          3. RIGHT WING (SWITCH BETA PLATFORM) [x = 8, z = 2]
      ========================================================================= */}
      <group position={[8, 0, 2]}>
        <RigidBody type="fixed" colliders={false} friction={0.9}>
          <CylinderCollider args={[0.2, 3]} position={[0, -0.2, 0]} />
        </RigidBody>
        <mesh position={[0, -0.2, 0]} receiveShadow>
          <cylinderGeometry args={[3, 3, 0.4, 6]} />
          <meshStandardMaterial color="#0e162a" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.2, 2.6, 6]} />
          <meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={1.5} />
        </mesh>
      </group>

      {/* Fixed Bridge to Right Wing */}
      <RigidBody type="fixed" colliders="cuboid" position={[4, -0.2, 1]} rotation={[0, -0.25, 0]} friction={0.9}>
        <mesh receiveShadow>
          <boxGeometry args={[3.5, 0.35, 1.8]} />
          <meshStandardMaterial color="#131e38" roughness={0.5} metalness={0.6} />
        </mesh>
      </RigidBody>

      {/* =========================================================================
          4. NORTH WING (SWITCH GAMMA PLATFORM) [x = 0, z = -7]
      ========================================================================= */}
      <group position={[0, 0, -7]}>
        <RigidBody type="fixed" colliders={false} friction={0.9}>
          <CylinderCollider args={[0.2, 3.2]} position={[0, -0.2, 0]} />
        </RigidBody>
        <mesh position={[0, -0.2, 0]} receiveShadow>
          <cylinderGeometry args={[3.2, 3.2, 0.4, 6]} />
          <meshStandardMaterial color="#0e162a" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.4, 2.8, 6]} />
          <meshStandardMaterial color="#C084FC" emissive="#7047FF" emissiveIntensity={2.0} />
        </mesh>
      </group>

      {/* Moving Kinematic Energy Bridge linking center to north wing */}
      <RigidBody
        ref={movingPlatformBodyRef}
        type="kinematicPosition"
        position={[0, 2 - 0.15, -28 - 3.5]}
        colliders={false}
        friction={0.95}
      >
        <CuboidCollider args={[1.35, 0.16, 1.5]} />
        <mesh receiveShadow>
          <boxGeometry args={[2.7, 0.32, 3.0]} />
          <meshStandardMaterial
            color="#162242"
            emissive="#00D9FF"
            emissiveIntensity={0.6}
            roughness={0.3}
            metalness={0.8}
          />
        </mesh>
      </RigidBody>

      {/* =========================================================================
          5. SPIRE BARRIER FORCEFIELD GATEWAY (z = -10 relative to group)
      ========================================================================= */}
      <group position={[0, 0, -10]}>
        {/* Gateway Flanking Monoliths */}
        {[-3, 3].map((x, i) => (
          <RigidBody key={i} type="fixed" colliders="cuboid" position={[x, 3, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.2, 6, 1.2]} />
              <meshStandardMaterial color="#0c1224" roughness={0.3} metalness={0.8} />
            </mesh>
          </RigidBody>
        ))}

        {/* Overhead Lintel Beam */}
        <RigidBody type="fixed" colliders="cuboid" position={[0, 5.5, 0]}>
          <mesh castShadow>
            <boxGeometry args={[6.5, 1, 1.2]} />
            <meshStandardMaterial color="#0c1224" roughness={0.3} metalness={0.8} />
          </mesh>
        </RigidBody>

        {/* Reactive Forcefield Membrane (Solid Rapier barrier until solved) */}
        {!labyrinthSolved && (
          <RigidBody type="fixed" colliders={false} position={[0, 2.5, 0]}>
            <CuboidCollider args={[2.4, 2.5, 0.25]} />
            <mesh ref={forcefieldRef}>
              <planeGeometry args={[4.8, 5]} />
              <meshBasicMaterial
                color="#7047FF"
                transparent
                opacity={0.65}
                side={THREE.DoubleSide}
              />
            </mesh>
          </RigidBody>
        )}
      </group>
    </group>
  );
}
