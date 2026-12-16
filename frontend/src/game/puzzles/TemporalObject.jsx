import { useState, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CylinderCollider } from '@react-three/rapier';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import InteractionSystem from '../systems/InteractionSystem';
import CombatManager from '../combat/CombatManager';
import CollisionSystem from '../systems/CollisionSystem';

/**
 * AERVYN: Echoes of Time - Reusable Temporal Puzzle Object
 * Interactive mechanism that shifts between Past (Golden Era), Present (Ruin),
 * and Future (Holographic) states to solve spatial timeline puzzles.
 */
export default function TemporalObject({
  puzzleKey = 'chrono_mechanism',
  position = [0, 0, 0],
  title = 'Timeline Alignment Dial',
  initialState = 'present',
  targetState = 'past',
  onSolved
}) {
  const [currentState, setCurrentState] = useState(
    GameState.getState().puzzleStates?.[puzzleKey] || initialState
  );
  const [isSolved, setIsSolved] = useState(currentState === targetState);

  const gearRef = useRef();
  const ringRef = useRef();

  // Register cleanly with InteractionSystem object config (supports Keyboard [E], Gamepad X/Square, & Touch Interact)
  useEffect(() => {
    const shiftFn = () => {
      const states = ['present', 'past', 'future'];
      const nextIdx = (states.indexOf(currentState) + 1) % states.length;
      const nextState = states[nextIdx];

      setCurrentState(nextState);
      GameState.setPuzzleState(puzzleKey, nextState);
      AudioSystem.playPuzzleDial?.();

      const solved = nextState === targetState;
      if (solved && !isSolved) {
        setIsSolved(true);
        AudioSystem.playPortalActivate?.();
        CombatManager.spawnDamageFloater(
          [position[0], position[1] + 2.0, position[2]],
          'TIMELINE ALIGNED',
          '#F5B942'
        );
        if (onSolved) onSolved();
      }
    };

    CollisionSystem.registerBoxCollider(
      `temporal_obj_${puzzleKey}`,
      position[0] - 0.95,
      position[0] + 0.95,
      position[2] - 0.95,
      position[2] + 0.95,
      position[1],
      position[1] + 1.6
    );

    InteractionSystem.register(puzzleKey, {
      position,
      radius: 3.2,
      promptText: `Shift ${title} [${currentState.toUpperCase()}] [E]`,
      onInteract: shiftFn
    });

    return () => {
      CollisionSystem.unregisterCollider(`temporal_obj_${puzzleKey}`);
      InteractionSystem.unregister(puzzleKey);
    };
  }, [currentState, puzzleKey, position, title, isSolved, targetState, onSolved]);

  useFrame((state, delta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    if (gearRef.current) {
      const speed = currentState === 'future' ? 2.5 : currentState === 'past' ? 1.0 : 0.2;
      gearRef.current.rotation.y += delta * speed;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.8;
    }
  });

  // State Visual Palette
  const stateConfig = {
    past: {
      color: '#F5B942',
      emissive: '#D97706',
      metalness: 0.9,
      roughness: 0.2,
      label: 'PAST: INTACT'
    },
    present: {
      color: '#475569',
      emissive: '#1E293B',
      metalness: 0.3,
      roughness: 0.8,
      label: 'PRESENT: DECAYED'
    },
    future: {
      color: '#00D9FF',
      emissive: '#0284C7',
      metalness: 0.7,
      roughness: 0.1,
      label: 'FUTURE: SYNTHESIZED'
    }
  }[currentState] || {
    color: '#475569',
    emissive: '#1E293B',
    metalness: 0.3,
    roughness: 0.8,
    label: 'UNKNOWN'
  };

  return (
    <group position={position}>
      {/* Solid Pedestal Base Collider */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.45, 0.95]} position={[0, 0.45, 0]} />
        <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.8, 1.0, 0.8, 16]} />
          <meshStandardMaterial color="#0F172A" roughness={0.6} metalness={0.5} />
        </mesh>
      </RigidBody>

      {/* Rotating State Indicator Ring */}
      <mesh ref={ringRef} position={[0, 1.1, 0]} rotation={[Math.PI / 4, 0, 0]}>
        <torusGeometry args={[0.65, 0.06, 12, 32]} />
        <meshStandardMaterial
          color={stateConfig.color}
          emissive={stateConfig.emissive}
          emissiveIntensity={isSolved ? 3.5 : 1.8}
        />
      </mesh>

      {/* Central Chrono Core Mechanism */}
      <group ref={gearRef} position={[0, 1.1, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.45, 0.45, 0.45]} />
          <meshStandardMaterial
            color={stateConfig.color}
            emissive={stateConfig.emissive}
            emissiveIntensity={isSolved ? 4.0 : 1.2}
            metalness={stateConfig.metalness}
            roughness={stateConfig.roughness}
          />
        </mesh>
      </group>

      {/* Timeline Aura Glow */}
      <pointLight
        color={stateConfig.color}
        intensity={isSolved ? 14 : 8}
        distance={6}
        position={[0, 1.2, 0]}
      />
    </group>
  );
}
