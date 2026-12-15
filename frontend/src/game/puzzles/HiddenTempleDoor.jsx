import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import GameState from '../engine/GameState';
import InteractionSystem from '../systems/InteractionSystem';
import CollisionSystem from '../systems/CollisionSystem';
import AudioSystem from '../systems/AudioSystem';
import StoryState from '../story/StoryState';
import CollectiblePickup from '../collectibles/CollectiblePickup';
import { usePBRMaterialProps } from '../materials/PBRMaterialLibrary';

/**
 * Puzzle 3: Hidden Temple Door inside the Underground Ruins
 * - Sealed by the Sun-Wave-Crown Covenant Lock
 * - Sliding Rapier kinematic stone door revealing the subterranean Chronolith Shrine
 */
export default function HiddenTempleDoor({
  doorPosition = [38.0, -2.8, -21.2],
  switchPosition = [34.1, -2.8, -19.8]
}) {
  const stoneMat = usePBRMaterialProps('ancientStone', [2, 2]);
  const metalMat = usePBRMaterialProps('weatheredMetal', [1, 1]);

  const doorBodyRef = useRef();
  const slideProgressRef = useRef(0);
  const [opened, setOpened] = useState(
    () => Boolean(GameState.getState().puzzleStates?.w1_hidden_door_opened)
  );
  const [symbolSolved, setSymbolSolved] = useState(
    () => GameState.getState().puzzleStates?.w1_symbol_sequence === 'solved'
  );

  useEffect(() => {
    const syncState = (s) => {
      setSymbolSolved(s.puzzleStates?.w1_symbol_sequence === 'solved');
      if (s.puzzleStates?.w1_hidden_door_opened) {
        setOpened(true);
      }
    };
    const unsub = GameState.subscribe(syncState);

    if (!GameState.getState().puzzleStates?.w1_hidden_door_opened) {
      CollisionSystem.registerBoxCollider('hidden_temple_door', 36.0, 40.0, -21.8, -20.6, -2.8, 2.0);
    }

    return () => {
      unsub();
      CollisionSystem.unregisterCollider('hidden_temple_door');
    };
  }, []);

  useEffect(() => {
    if (opened) {
      CollisionSystem.unregisterCollider('hidden_temple_door');
      InteractionSystem.unregister('hidden_door_switch');
      InteractionSystem.unregister('hidden_door_inspect');
      return;
    }

    InteractionSystem.register('hidden_door_inspect', {
      position: [doorPosition[0], doorPosition[1], doorPosition[2] + 1.2],
      radius: 2.8,
      promptText: 'Examine Sealed Hidden Temple Door [E]',
      onInteract: () => {
        AudioSystem.playInteract?.();
        GameState.setInteractionPrompt({
          id: 'hidden_door_hint',
          text: symbolSolved
            ? 'Covenant Seal Active — Pull the West Alcove Wall Mechanism to unseal the door.'
            : 'Locked: Solve the Ancient Symbol Sequence (SUN -> WAVE -> CROWN) in the Courtyard above, then pull the Wall Mechanism.'
        });
      }
    });

    InteractionSystem.register('hidden_door_switch', {
      position: switchPosition,
      radius: 2.6,
      promptText: symbolSolved ? 'Pull Concealed Temple Lever [E]' : 'Dormant Wall Seal [E]',
      onInteract: () => {
        const solvedNow = GameState.getState().puzzleStates?.w1_symbol_sequence === 'solved';
        if (!solvedNow) {
          AudioSystem.playEnemyAttack?.();
          if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('aervyn:notify', {
                detail: {
                  type: 'warning',
                  title: 'HIDDEN DOOR REMAINS SEALED',
                  message: 'Align the 3 Courtyard Symbol Monoliths (SUN -> WAVE -> CROWN) per the Engraved Tablet first.',
                  duration: 3800
                }
              })
            );
          }
          return;
        }

        setOpened(true);
        AudioSystem.playDoorOpen?.();
        CollisionSystem.unregisterCollider('hidden_temple_door');
        GameState.setPuzzleState('w1_hidden_door_opened', true);
        GameState.addExperience(150);
        StoryState.setFlag?.('opened_hidden_temple_door');

        if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('aervyn:vfx-gate-open', {
              detail: { position: [doorPosition[0], doorPosition[1] + 1.8, doorPosition[2]] }
            })
          );
          window.dispatchEvent(
            new CustomEvent('aervyn:hidden-door-opened', { detail: { doorId: 'w1_crypt_door' } })
          );
          window.dispatchEvent(
            new CustomEvent('aervyn:notify', {
              detail: {
                type: 'success',
                title: 'HIDDEN TEMPLE VAULT UNSEALED',
                message: 'Step inside the Chronolith Sanctuary to claim the ancient relic (+150 XP)!',
                duration: 4200
              }
            })
          );
        }
      }
    });

    return () => {
      InteractionSystem.unregister('hidden_door_switch');
      InteractionSystem.unregister('hidden_door_inspect');
    };
  }, [opened, symbolSolved, doorPosition, switchPosition]);

  useFrame((_, rawDelta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    const delta = Math.min(rawDelta, 0.05);
    if (opened && slideProgressRef.current < 1 && doorBodyRef.current) {
      slideProgressRef.current = Math.min(1, slideProgressRef.current + delta * 0.75);
      doorBodyRef.current.setNextKinematicTranslation({
        x: doorPosition[0] + slideProgressRef.current * 3.6,
        y: doorPosition[1] + 2.3,
        z: doorPosition[2]
      });
    }
  });

  return (
    <group>
      {/* Hidden Sliding Heavy Stone Slab */}
      <RigidBody
        ref={doorBodyRef}
        type="kinematicPosition"
        position={[doorPosition[0], doorPosition[1] + 2.3, doorPosition[2]]}
        colliders={false}
      >
        <CuboidCollider args={[1.95, 2.3, 0.45]} />
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.9, 4.6, 0.9]} />
          <meshStandardMaterial {...stoneMat} color="#7e776a" roughness={0.85} />
        </mesh>
        {!opened && (
          <mesh position={[0, 0, 0.47]}>
            <ringGeometry args={[0.48, 0.68, 24]} />
            <meshStandardMaterial
              color={symbolSolved ? '#10B981' : '#F5B942'}
              emissive={symbolSolved ? '#10B981' : '#F5B942'}
              emissiveIntensity={1.6}
            />
          </mesh>
        )}
      </RigidBody>

      {/* Concealed Wall Switch Lever */}
      <RigidBody type="fixed" colliders="cuboid" position={[switchPosition[0], switchPosition[1] + 0.95, switchPosition[2]]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.55, 1.9, 0.55]} />
          <meshStandardMaterial {...stoneMat} color="#6f6a60" roughness={0.88} />
        </mesh>
        <mesh position={[0.25, 0.25, 0]} rotation={[0, 0, opened ? -0.6 : 0.45]}>
          <boxGeometry args={[0.65, 0.14, 0.14]} />
          <meshStandardMaterial
            {...metalMat}
            color={symbolSolved ? '#10B981' : '#F5B942'}
            emissive={symbolSolved ? '#10B981' : '#D97706'}
            emissiveIntensity={1.2}
          />
        </mesh>
      </RigidBody>

      {/* Treasure Relic Behind Hidden Temple Door */}
      <CollectiblePickup
        id="col_w1_crypt_chronolith"
        category="ancient_relic"
        name="Ancient Relic: First Age Chronolith"
        position={[38.0, -1.7, -23.6]}
        xpReward={180}
      />
    </group>
  );
}
