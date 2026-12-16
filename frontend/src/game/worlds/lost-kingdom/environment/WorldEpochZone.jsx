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
        /* PRESENT: Shattered Skyway, Crumbling Archway Fragments & Mossy Overgrowth */
        <group>
          <mesh position={[17.0, -0.2, -11.2]} rotation={[0.25, 0.1, 0.18]} castShadow>
            <boxGeometry args={[1.6, 0.4, 2.2]} />
            <meshStandardMaterial {...rubbleMat} color="#7c7568" roughness={0.9} />
          </mesh>
          <mesh position={[14.8, -0.3, -14.8]} rotation={[-0.18, 0.3, -0.2]} castShadow>
            <boxGeometry args={[2.1, 0.4, 1.8]} />
            <meshStandardMaterial {...rubbleMat} color="#7c7568" roughness={0.9} />
          </mesh>
          <PresentOvergrowthCluster />
        </group>
      )}

      {/* 3. PAST CEREMONIAL COLONNADE BANNERS, SANCTUARY ARCH & LIVING CANOPIES (1240 AD) */}
      {isPast && (
        <group>
          {[-10, -2, 2].map((zPos, i) => (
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
          <PastSanctuarySplendor />
        </group>
      )}
    </group>
  );
}

function PresentOvergrowthCluster() {
  const mossyMat = usePBRMaterialProps('mossyStone', [2, 2]);
  const woodMat = usePBRMaterialProps('ancientWood', [1, 1]);

  return (
    <group>
      {/* Moss-choked West Shrine ruined perimeter fragments (preserves shrine trigger volume) */}
      {[
        { pos: [-17.8, 0.55, 3.2], rot: [0.18, 0.4, 0.28], size: [0.75, 1.2, 0.75] },
        { pos: [-13.2, 0.45, 6.9], rot: [-0.22, 0.7, -0.15], size: [0.8, 0.95, 0.75] },
        { pos: [-17.4, 0.35, 6.7], rot: [0.1, -0.5, 0.35], size: [0.95, 0.7, 0.85] }
      ].map((frag, idx) => (
        <group key={`present_ruin_${idx}`} position={frag.pos} rotation={frag.rot}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={frag.size} />
            <meshStandardMaterial {...mossyMat} color="#586352" roughness={0.95} />
          </mesh>
          <mesh position={[0, frag.size[1] * 0.45, 0]}>
            <dodecahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial {...mossyMat} color="#365336" roughness={0.96} />
          </mesh>
        </group>
      ))}
      {/* Fallen withered branch across skyway edge */}
      <mesh position={[16.2, -0.15, -13.1]} rotation={[0.12, 0.65, 1.38]} castShadow>
        <cylinderGeometry args={[0.14, 0.24, 3.4, 7]} />
        <meshStandardMaterial {...woodMat} color="#4A3F35" roughness={0.92} />
      </mesh>
    </group>
  );
}

function PastSanctuarySplendor() {
  const marbleMat = usePBRMaterialProps('celestialMarble', [2, 2]);
  const goldMat = usePBRMaterialProps('weatheredMetal', [1, 1]);

  return (
    <group>
      {/* Restored Gilded Marble Sanctuary Canopy over West Shrine [-15.5, 0, 5.0] */}
      {[
        [-17.8, 2.3, 3.2],
        [-13.2, 2.3, 3.2],
        [-17.8, 2.3, 6.8],
        [-13.2, 2.3, 6.8]
      ].map((p, idx) => (
        <group key={`past_shrine_col_${idx}`} position={p}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.34, 4.6, 12]} />
            <meshStandardMaterial {...marbleMat} />
          </mesh>
          <mesh position={[0, 2.35, 0]}>
            <boxGeometry args={[0.82, 0.26, 0.82]} />
            <meshStandardMaterial {...goldMat} color="#F59E0B" metalness={0.86} roughness={0.25} />
          </mesh>
        </group>
      ))}
      {/* Pediment Ring Crown above Shrine */}
      <mesh position={[-15.5, 4.78, 5.0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[2.8, 0.24, 10, 24]} />
        <meshStandardMaterial {...marbleMat} />
      </mesh>
      <pointLight position={[-15.5, 4.1, 5.0]} color="#FDE68A" intensity={7} distance={14} decay={2} />

      {/* Living Golden-Bloom Urns along West Colonnade Edge */}
      {[
        [-7.6, 0.55, -6.0],
        [7.6, 0.55, -6.0],
        [-7.6, 0.55, 4.0],
        [7.6, 0.55, 4.0]
      ].map((p, idx) => (
        <group key={`past_bloom_${idx}`} position={p}>
          <mesh castShadow>
            <cylinderGeometry args={[0.38, 0.28, 0.9, 10]} />
            <meshStandardMaterial {...marbleMat} />
          </mesh>
          <mesh position={[0, 0.85, 0]} castShadow>
            <icosahedronGeometry args={[0.58, 1]} />
            <meshStandardMaterial
              color="#22C55E"
              emissive="#10B981"
              emissiveIntensity={0.22}
              roughness={0.62}
            />
          </mesh>
        </group>
      ))}

      {/* Active Chronal Obelisk Beacons flanking East Skyway (clear of walkable bridge deck) */}
      {[
        [19.2, 3.6, -11.4],
        [12.4, 3.6, -14.8]
      ].map((p, idx) => (
        <group key={`past_skyway_obelisk_${idx}`} position={p}>
          <mesh castShadow>
            <octahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#F59E0B"
              emissiveIntensity={0.85}
              metalness={0.6}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
