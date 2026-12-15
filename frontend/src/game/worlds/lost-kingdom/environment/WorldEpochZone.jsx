import { useEffect, useState } from 'react';
import { RigidBody } from '@react-three/rapier';
import EpochManager, { EPOCHS } from '../../../systems/EpochManager';
import GameState from '../../../engine/GameState';
import InteractionSystem from '../../../systems/InteractionSystem';
import AudioSystem from '../../../systems/AudioSystem';
import StoryState from '../../../story/StoryState';
import CollectiblePickup from '../../../collectibles/CollectiblePickup';
import { usePBRMaterialProps } from '../../../materials/PBRMaterialLibrary';

/**
 * Playable World 1 Epoch Zone (Signature AERVYN Present <-> Past 1240 AD Shift)
 * - In PRESENT: Collapsed East Skyway gap, mossy rubble blocking Past Shrine alcove (-15.5, 5), ruined banners.
 * - In PAST (1240 AD): Intact Golden Sanctuary Skyway bridging Cliff Sanctuary toward Inner Sanctum Balcony,
 *   lit ceremonial torches, unlocked West Past Shrine with Sunstone Artifact, and intact Covenant Obelisk clue.
 */
export default function WorldEpochZone() {
  const [epoch, setEpoch] = useState(() => EpochManager.getEpoch());
  const goldMetalMat = usePBRMaterialProps('weatheredMetal', [1, 1]);
  const marbleStoneMat = usePBRMaterialProps('ancientStone', [2, 2]);
  const rubbleMat = usePBRMaterialProps('mossyStone', [2, 1]);

  useEffect(() => {
    EpochManager.init();
    const unsub = EpochManager.subscribe((nextEpoch) => {
      setEpoch(nextEpoch);
    });
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    if (epoch === EPOCHS.PAST) {
      InteractionSystem.register('past_covenant_obelisk', {
        position: [-15.5, 0, 5.0],
        radius: 2.8,
        promptText: 'Inspect 1240 AD Sunstone Shrine [E]',
        onInteract: () => {
          AudioSystem.playInteract?.();
          StoryState.setFlag?.('inspected_past_shrine');
          StoryState.unlockLore?.('lore_epoch_shift');
          GameState.setInteractionPrompt({
            id: 'past_shrine_lore',
            text: '1240 AD Shrine: "Three Seals — SUN, WAVE, CROWN — guard the subterranean Chronolith."'
          });
        }
      });
    } else {
      InteractionSystem.unregister('past_covenant_obelisk');
    }

    return () => {
      InteractionSystem.unregister('past_covenant_obelisk');
    };
  }, [epoch]);

  const isPast = epoch === EPOCHS.PAST;

  return (
    <group>
      {/* 1. PRESENT vs PAST: West Courtyard Past Shrine Alcove (-15.5, 0, 5.0) */}
      {!isPast ? (
        /* PRESENT: Collapsed Mossy Rubble Seals the Ancient Shrine */
        <RigidBody type="fixed" colliders="cuboid" position={[-15.5, 0.9, 5.0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[3.4, 1.8, 3.2]} />
            <meshStandardMaterial {...rubbleMat} color="#6b7268" roughness={0.94} />
          </mesh>
          <mesh position={[0.4, 1.1, 0.2]} rotation={[0.2, 0.5, 0.1]} castShadow>
            <dodecahedronGeometry args={[0.9, 0]} />
            <meshStandardMaterial {...rubbleMat} color="#586655" roughness={0.96} />
          </mesh>
        </RigidBody>
      ) : (
        /* PAST (1240 AD): Intact Golden Shrine Plinth + Secret Chronicle Artifact */
        <group>
          <RigidBody type="fixed" colliders="cuboid" position={[-15.5, 0.55, 5.0]}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.75, 0.95, 1.1, 16]} />
              <meshStandardMaterial {...marbleStoneMat} color="#d6cfc0" roughness={0.45} metalness={0.15} />
            </mesh>
            <mesh position={[0, 0.65, 0]} castShadow>
              <boxGeometry args={[1.2, 0.25, 1.2]} />
              <meshStandardMaterial {...goldMetalMat} color="#F5B942" roughness={0.25} metalness={0.88} />
            </mesh>
          </RigidBody>
          <pointLight color="#F5B942" intensity={12} distance={8} position={[-15.5, 2.2, 5.0]} />

          <CollectiblePickup
            id="col_w1_past_epoch_crown"
            category="ancient_relic"
            name="1240 AD Relic: Crown of Dawn"
            position={[-13.5, 1.1, 5.0]}
            xpReward={140}
          />
        </group>
      )}

      {/* 2. PRESENT vs PAST: Elevated East Sanctuary Skyway (y = 2.85, x = 16.5, z = -8.5..-16) */}
      {isPast ? (
        /* PAST (1240 AD): Intact Solid Skyway & Golden Platform */
        <group>
          <RigidBody type="fixed" colliders="cuboid" friction={0.95}>
            <mesh position={[17.0, 2.85, -11.4]} receiveShadow castShadow>
              <boxGeometry args={[3.4, 0.32, 6.2]} />
              <meshStandardMaterial
                {...marbleStoneMat}
                color="#d4cbb8"
                emissive="#D97706"
                emissiveIntensity={0.25}
                roughness={0.45}
              />
            </mesh>
            <mesh position={[14.5, 2.85, -14.8]} receiveShadow castShadow>
              <boxGeometry args={[5.4, 0.34, 3.2]} />
              <meshStandardMaterial
                {...marbleStoneMat}
                color="#e2dac8"
                emissive="#F5B942"
                emissiveIntensity={0.35}
                roughness={0.38}
              />
            </mesh>
          </RigidBody>
          <CollectiblePickup
            id="col_w1_past_skyway_shard"
            category="chrono_shard"
            name="Temporal Shard: Golden Skyway"
            position={[13.2, 3.8, -14.8]}
            xpReward={110}
          />
        </group>
      ) : (
        /* PRESENT: Shattered Skyway Pillars Hanging Broken Below Walkable Height */
        <group>
          <mesh position={[17.0, -0.2, -11.2]} rotation={[0.25, 0.1, 0.18]} castShadow>
            <boxGeometry args={[1.6, 0.4, 2.2]} />
            <meshStandardMaterial {...rubbleMat} color="#7c7568" roughness={0.9} />
          </mesh>
          <mesh position={[14.8, -0.3, -14.8]} rotation={[-0.18, 0.3, -0.2]} castShadow>
            <boxGeometry args={[2.1, 0.4, 1.8]} />
            <meshStandardMaterial {...rubbleMat} color="#7c7568" roughness={0.9} />
          </mesh>
        </group>
      )}

      {/* 3. PAST CEREMONIAL COLONNADE BANNERS & GOLDEN BRAZIER FLAMES */}
      {isPast &&
        [-10, -2, 2].map((zPos, i) => (
          <group key={`past_banner_${i}`}>
            {[-6.95, 6.95].map((xPos, sideIdx) => (
              <group key={`side_${sideIdx}`} position={[xPos, 4.3, zPos]}>
                <mesh>
                  <planeGeometry args={[0.85, 2.6]} />
                  <meshStandardMaterial
                    color="#B45309"
                    emissive="#F5B942"
                    emissiveIntensity={0.45}
                    roughness={0.5}
                    side={2}
                  />
                </mesh>
                <pointLight color="#F5B942" intensity={6} distance={7} position={[0, -0.5, 0]} />
              </group>
            ))}
          </group>
        ))}
    </group>
  );
}
