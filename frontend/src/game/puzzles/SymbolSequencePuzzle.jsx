import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody } from '@react-three/rapier';
import GameState from '../engine/GameState';
import InteractionSystem from '../systems/InteractionSystem';
import AudioSystem from '../systems/AudioSystem';
import StoryState from '../story/StoryState';
import CombatManager from '../combat/CombatManager';
import { evaluateSymbolActivation } from './SymbolSequenceLogic';
import { usePBRMaterialProps } from '../materials/PBRMaterialLibrary';

const MONOLITHS = [
  { id: 'sun', label: 'Solar Rune (Dawn)', pos: [-13.5, 0, -8.5], color: '#F5B942' },
  { id: 'wave', label: 'Tidal Rune (Wave)', pos: [13.5, 0, -10.5], color: '#00D9FF' },
  { id: 'crown', label: 'Sovereign Rune (Crown)', pos: [5.5, 0, -12.0], color: '#A855F7' }
];

const RESET_POS = [-13.5, 0, -13.5];

/**
 * Puzzle 1: Ancient Symbol Sequence (SUN -> WAVE -> CROWN)
 * Clues reside in the Underground Ruins tablet & 1240 AD Past Shrine rather than spoiling immediately.
 * Incorrect activation triggers failure feedback and resets sequence cleanly.
 */
export default function SymbolSequencePuzzle() {
  const stoneMat = usePBRMaterialProps('mossyStone', [1, 2]);
  const [activated, setActivated] = useState(() =>
    GameState.getState().puzzleStates?.w1_symbol_sequence === 'solved' ? ['sun', 'wave', 'crown'] : []
  );
  const [solved, setSolved] = useState(
    () => GameState.getState().puzzleStates?.w1_symbol_sequence === 'solved'
  );
  const [errorFlash, setErrorFlash] = useState(false);

  const activatedRef = useRef(activated);
  const solvedRef = useRef(solved);
  const glyphRefs = useRef({});

  useEffect(() => {
    activatedRef.current = activated;
    solvedRef.current = solved;
  }, [activated, solved]);

  useEffect(() => {
    if (solved) return;

    MONOLITHS.forEach((m) => {
      InteractionSystem.register(`symbol_monolith_${m.id}`, {
        position: m.pos,
        radius: 2.8,
        promptText: activated.includes(m.id) ? `${m.label} Lit` : `Chant ${m.label} [E]`,
        onInteract: () => {
          if (solvedRef.current) return;
          const result = evaluateSymbolActivation(activatedRef.current, m.id);

          if (result.status === 'already_active') return;

          if (result.status === 'error_reset') {
            activatedRef.current = [];
            setActivated([]);
            setErrorFlash(true);
            AudioSystem.playWarning?.();
            setTimeout(() => setErrorFlash(false), 900);
            if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('aervyn:notify', {
                  detail: {
                    type: 'warning',
                    title: 'DISSONANT RUNE SEQUENCE',
                    message: 'Incorrect symbol order — Seek clues in the East Underground Tablet or 1240 AD Shrine.',
                    duration: 3800
                  }
                })
              );
            }
            return;
          }

          activatedRef.current = result.activated;
          setActivated(result.activated);
          AudioSystem.playPuzzleDial?.();

          if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('aervyn:vfx-artifact', {
                detail: { position: [m.pos[0], 1.8, m.pos[2]], color: m.color }
              })
            );
          }

          if (result.status === 'solved') {
            solvedRef.current = true;
            setSolved(true);
            AudioSystem.playCollect?.();
            GameState.setPuzzleState('w1_symbol_sequence', 'solved');
            GameState.addExperience(120);
            StoryState.setFlag?.('solved_symbol_sequence');
            StoryState.unlockLore?.('lore_symbol_covenant');

            CombatManager.spawnDamageFloater([m.pos[0], 2.5, m.pos[2]], 'COVENANT SEAL ALIGNED +120 XP', '#F5B942');

            if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('aervyn:symbol-sequence-solved', { detail: { puzzleId: 'w1_symbol_sequence' } })
              );
              window.dispatchEvent(
                new CustomEvent('aervyn:notify', {
                  detail: {
                    type: 'success',
                    title: 'ANCIENT SYMBOL SEQUENCE SOLVED',
                    message: 'The Covenant Seal resonates beneath the East Crypt Hidden Door (+120 XP)!',
                    duration: 4500
                  }
                })
              );
            }

            MONOLITHS.forEach((item) => InteractionSystem.unregister(`symbol_monolith_${item.id}`));
            InteractionSystem.unregister('symbol_sequence_reset');
          }
        }
      });
    });

    InteractionSystem.register('symbol_sequence_reset', {
      position: RESET_POS,
      radius: 2.5,
      promptText: 'Reset Symbol Monoliths [E]',
      onInteract: () => {
        if (solvedRef.current) return;
        activatedRef.current = [];
        setActivated([]);
        AudioSystem.playInteract?.();
      }
    });

    return () => {
      MONOLITHS.forEach((m) => InteractionSystem.unregister(`symbol_monolith_${m.id}`));
      InteractionSystem.unregister('symbol_sequence_reset');
    };
  }, [activated, solved]);

  useFrame((state, delta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    MONOLITHS.forEach((m, idx) => {
      const mesh = glyphRefs.current[m.id];
      if (!mesh) return;
      const isLit = activated.includes(m.id);
      mesh.rotation.y += delta * (solved ? 2.4 : isLit ? 1.8 : 0.6);
      mesh.position.y = 2.0 + Math.sin(state.clock.elapsedTime * 2.5 + idx) * 0.08;
    });
  });

  return (
    <group>
      {MONOLITHS.map((m) => {
        const isLit = activated.includes(m.id);
        const activeColor = errorFlash ? '#EF4444' : isLit ? m.color : '#475569';
        return (
          <group key={m.id} position={m.pos}>
            <RigidBody type="fixed" colliders="cuboid">
              <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.05, 1.7, 1.05]} />
                <meshStandardMaterial {...stoneMat} color="#7d7669" roughness={0.86} />
              </mesh>
            </RigidBody>

            {/* Floating Distinct Emblem Geometry (Sun Sphere / Wave Ring / Crown Octahedron) */}
            <mesh
              ref={(el) => {
                glyphRefs.current[m.id] = el;
              }}
              position={[0, 2.0, 0]}
              castShadow
            >
              {m.id === 'sun' && <sphereGeometry args={[0.26, 16, 16]} />}
              {m.id === 'wave' && <torusGeometry args={[0.25, 0.08, 10, 20]} />}
              {m.id === 'crown' && <octahedronGeometry args={[0.3, 0]} />}
              <meshStandardMaterial
                color={activeColor}
                emissive={activeColor}
                emissiveIntensity={errorFlash ? 2.5 : isLit || solved ? 2.1 : 0.35}
                roughness={0.25}
                metalness={0.75}
              />
            </mesh>

            {(isLit || errorFlash || solved) && (
              <pointLight color={activeColor} intensity={10} distance={7} position={[0, 2.2, 0]} />
            )}
          </group>
        );
      })}

      {/* Sequence Reset Stone Pillar */}
      <RigidBody type="fixed" colliders="cuboid" position={RESET_POS}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.35, 0.48, 1.1, 8]} />
          <meshStandardMaterial {...stoneMat} color="#6b655c" roughness={0.88} />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[0.28, 0.28, 0.28]} />
          <meshStandardMaterial
            color="#EF4444"
            emissive="#B91C1C"
            emissiveIntensity={solved ? 0.1 : 0.8}
          />
        </mesh>
      </RigidBody>
    </group>
  );
}
