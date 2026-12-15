import { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody } from '@react-three/rapier';
import GameState from '../../../engine/GameState';
import InteractionSystem from '../../../systems/InteractionSystem';
import AudioSystem from '../../../systems/AudioSystem';
import { usePBRMaterialProps } from '../../../materials/PBRMaterialLibrary';
import { INITIAL_COUPLED_DIALS, rotateCoupledDials } from '../../../puzzles/SymbolSequenceLogic';

/**
 * Puzzle 2: Time Alignment Mechanism (Coupled 3-Ring Conduit Puzzle)
 * Step 8 in The Forgotten Awakening:
 * Align all 3 ring notches straight up (0° Zenith) to channel power into the Time Portal.
 * - Left Rune: Rotates Outer + Middle rings (+90° coupled)
 * - Center Plinth: Rotates Middle + Inner rings (+90° coupled)
 * - Right Glyph: Resets rings back to initial misalignment
 */
const degToRad = (deg) => (deg * Math.PI) / 180;

export default function PuzzleMechanism({ position = [0, 0, -24] }) {
  const consoleStoneMat = usePBRMaterialProps('ancientStone', [1, 1]);
  const dial1Ref = useRef();
  const dial2Ref = useRef();
  const dial3Ref = useRef();

  const [dials, setDials] = useState([...INITIAL_COUPLED_DIALS]);
  const [solved, setSolved] = useState(() => Boolean(GameState.getState().objects?.puzzleSolved));
  const dialsRef = useRef([...INITIAL_COUPLED_DIALS]);
  const solvedRef = useRef(solved);

  useEffect(() => {
    dialsRef.current = dials;
    solvedRef.current = solved;
  }, [dials, solved]);

  useEffect(() => {
    if (solved) return;

    const triggerCoupledGroup = (groupIdx) => {
      if (solvedRef.current) return;
      AudioSystem.playPuzzleDial();

      const res = rotateCoupledDials(dialsRef.current, groupIdx);
      dialsRef.current = res.dials;
      setDials(res.dials);

      if (res.solved) {
        solvedRef.current = true;
        setSolved(true);
        AudioSystem.playCollect();
        GameState.setState({
          objects: {
            ...GameState.getState().objects,
            puzzleSolved: true,
            puzzleDials: [0, 0, 0]
          }
        });
        GameState.advanceStep(9);
        if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
          window.dispatchEvent(new CustomEvent('aervyn:puzzle-solved', { detail: { puzzleId: 'puzzle_console' } }));
          window.dispatchEvent(
            new CustomEvent('aervyn:vfx-artifact', {
              detail: { position: [position[0], position[1] + 2.0, position[2]], color: '#00D9FF' }
            })
          );
        }
        InteractionSystem.unregister('puzzle_console');
        InteractionSystem.unregister('puzzle_outer_conduit');
        InteractionSystem.unregister('puzzle_reset_glyph');
      }
    };

    InteractionSystem.register('puzzle_outer_conduit', {
      position: [position[0] - 1.5, position[1], position[2]],
      radius: 2.2,
      promptText: 'Shift Outer + Mid Rings [E]',
      onInteract: () => triggerCoupledGroup(0)
    });

    InteractionSystem.register('puzzle_console', {
      position,
      radius: 2.3,
      promptText: 'Shift Mid + Inner Rings [E]',
      onInteract: () => triggerCoupledGroup(1)
    });

    InteractionSystem.register('puzzle_reset_glyph', {
      position: [position[0] + 1.5, position[1], position[2]],
      radius: 2.1,
      promptText: 'Reset Chrono Dials [E]',
      onInteract: () => {
        if (solvedRef.current) return;
        dialsRef.current = [...INITIAL_COUPLED_DIALS];
        setDials([...INITIAL_COUPLED_DIALS]);
        AudioSystem.playInteract?.();
      }
    });

    return () => {
      InteractionSystem.unregister('puzzle_console');
      InteractionSystem.unregister('puzzle_outer_conduit');
      InteractionSystem.unregister('puzzle_reset_glyph');
    };
  }, [position, solved]);

  useFrame((_, delta) => {
    if (dial1Ref.current) {
      dial1Ref.current.rotation.z += (degToRad(dials[0]) - dial1Ref.current.rotation.z) * 10 * delta;
    }
    if (dial2Ref.current) {
      dial2Ref.current.rotation.z += (degToRad(dials[1]) - dial2Ref.current.rotation.z) * 10 * delta;
    }
    if (dial3Ref.current) {
      dial3Ref.current.rotation.z += (degToRad(dials[2]) - dial3Ref.current.rotation.z) * 10 * delta;
    }
  });

  return (
    <group position={position}>
      {/* Main Physical Stone Console Plinth */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 1.5, 1.5]} />
          <meshStandardMaterial {...consoleStoneMat} color="#8a8478" roughness={0.78} metalness={0.15} />
        </mesh>
      </RigidBody>

      {/* Side Conduit Nodes: Left (Outer+Mid) & Right (Reset) */}
      <mesh position={[-1.5, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.35, 1.0, 10]} />
        <meshStandardMaterial {...consoleStoneMat} color="#767066" roughness={0.82} />
      </mesh>
      <mesh position={[-1.5, 1.1, 0]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color="#168CFF" emissive="#168CFF" emissiveIntensity={1.6} />
      </mesh>

      <mesh position={[1.5, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.35, 1.0, 10]} />
        <meshStandardMaterial {...consoleStoneMat} color="#767066" roughness={0.82} />
      </mesh>
      <mesh position={[1.5, 1.1, 0]}>
        <boxGeometry args={[0.22, 0.22, 0.22]} />
        <meshStandardMaterial color="#EF4444" emissive="#B91C1C" emissiveIntensity={solved ? 0.1 : 1.1} />
      </mesh>

      {/* Tilted Dial Faceplate with 0° Zenith Target Indicator */}
      <group position={[0, 1.55, 0]} rotation={[-Math.PI / 4, 0, 0]}>
        {/* Golden 0-Degree Zenith Alignment Marker */}
        <mesh position={[0, 1.02, 0.04]}>
          <boxGeometry args={[0.12, 0.18, 0.05]} />
          <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={solved ? 2.8 : 1.5} />
        </mesh>

        {/* Dial 1 - Outer Ring + Alignment Tick */}
        <group ref={dial1Ref}>
          <mesh>
            <ringGeometry args={[0.7, 0.9, 24]} />
            <meshStandardMaterial
              color="#168CFF"
              emissive={dials[0] === 0 ? '#10B981' : '#0052CC'}
              emissiveIntensity={dials[0] === 0 ? 2.0 : 0.8}
            />
          </mesh>
          <mesh position={[0, 0.8, 0.03]}>
            <boxGeometry args={[0.09, 0.2, 0.04]} />
            <meshBasicMaterial color={dials[0] === 0 ? '#10B981' : '#F5B942'} />
          </mesh>
        </group>

        {/* Dial 2 - Middle Ring + Alignment Tick */}
        <group ref={dial2Ref}>
          <mesh>
            <ringGeometry args={[0.45, 0.65, 24]} />
            <meshStandardMaterial
              color="#7047FF"
              emissive={dials[1] === 0 ? '#10B981' : '#4520A8'}
              emissiveIntensity={dials[1] === 0 ? 2.0 : 0.8}
            />
          </mesh>
          <mesh position={[0, 0.55, 0.03]}>
            <boxGeometry args={[0.08, 0.18, 0.04]} />
            <meshBasicMaterial color={dials[1] === 0 ? '#10B981' : '#F5B942'} />
          </mesh>
        </group>

        {/* Dial 3 - Inner Ring + Alignment Tick */}
        <group ref={dial3Ref}>
          <mesh>
            <ringGeometry args={[0.2, 0.4, 24]} />
            <meshStandardMaterial
              color="#F5B942"
              emissive={dials[2] === 0 ? '#10B981' : '#B87800'}
              emissiveIntensity={dials[2] === 0 ? 2.0 : 0.8}
            />
          </mesh>
          <mesh position={[0, 0.3, 0.03]}>
            <boxGeometry args={[0.07, 0.16, 0.04]} />
            <meshBasicMaterial color={dials[2] === 0 ? '#10B981' : '#F5B942'} />
          </mesh>
        </group>

        {/* Center Keystone Alignment Socket */}
        <mesh position={[0, 0, 0.05]}>
          <circleGeometry args={[0.16, 16]} />
          <meshBasicMaterial color={solved ? '#10B981' : '#555555'} />
        </mesh>
      </group>

      {/* Mechanism Illumination */}
      <pointLight
        color={solved ? '#00D9FF' : '#F5B942'}
        intensity={solved ? 25 : 8}
        distance={6}
        position={[0, 2, 0]}
      />
    </group>
  );
}
