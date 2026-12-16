import { useEffect } from 'react';
import { RigidBody } from '@react-three/rapier';
import GameState from '../../../engine/GameState';
import InteractionSystem from '../../../systems/InteractionSystem';
import CollisionSystem from '../../../systems/CollisionSystem';
import AudioSystem from '../../../systems/AudioSystem';
import StoryState from '../../../story/StoryState';
import { usePBRMaterialProps } from '../../../materials/PBRMaterialLibrary';

/**
 * Playable Subterranean Level Area: Underground Ruins & Chronolith Crypt
 * Connected via the East Courtyard Archway (x: 27.5, z: -12) down stepped stone stairs to y = -2.8.
 * Houses the Carved Symbol Clue Tablet, subterranean crystals, Skirmisher ambush,
 * and Hidden Temple Door puzzle chamber.
 */
export default function UndergroundRuins() {
  const cryptStoneMat = usePBRMaterialProps('ancientStone', [4, 4]);
  const cryptMossMat = usePBRMaterialProps('mossyStone', [3, 2]);
  const cryptMetalMat = usePBRMaterialProps('weatheredMetal', [1, 1]);

  useEffect(() => {
    CollisionSystem.registerBoxCollider('crypt_wall_east', 42.5, 44.5, -26, -7, -3.5, 3.5);
    CollisionSystem.registerBoxCollider('crypt_wall_south', 32.0, 44.5, -8.5, -6.5, -3.5, 3.5);
    CollisionSystem.registerBoxCollider('crypt_wall_north', 32.0, 44.5, -26.5, -24.5, -3.5, 3.5);
    CollisionSystem.registerBoxCollider('crypt_wall_west_north', 32.2, 33.4, -25.8, -14.5, -3.5, 3.5);
    CollisionSystem.registerBoxCollider('crypt_wall_west_south', 32.2, 33.4, -9.5, -6.5, -3.5, 3.5);

    InteractionSystem.register('crypt_clue_tablet', {
      position: [34.2, -2.8, -14.8],
      radius: 2.8,
      promptText: 'Read Engraved Chronolith Tablet [E]',
      onInteract: () => {
        AudioSystem.playInteract?.();
        StoryState.unlockLore?.('lore_underground_crypt');
        StoryState.setFlag?.('read_underground_clue');
        GameState.setInteractionPrompt({
          id: 'crypt_clue_text',
          text: 'Inscription: "Dawn (SUN) awakens Tides (WAVE) before Sovereign (CROWN)" — Secret mechanism sleeps behind East Wall'
        });
        if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('aervyn:notify', {
              detail: {
                type: 'info',
                title: 'ENGRAVED TABLET DECODED',
                message: 'Symbol Order Engraved: 1. SUN  ->  2. WAVE  ->  3. CROWN',
                duration: 5000
              }
            })
          );
        }
      }
    });

    return () => {
      CollisionSystem.unregisterCollider('crypt_wall_east');
      CollisionSystem.unregisterCollider('crypt_wall_south');
      CollisionSystem.unregisterCollider('crypt_wall_north');
      CollisionSystem.unregisterCollider('crypt_wall_west_north');
      CollisionSystem.unregisterCollider('crypt_wall_west_south');
      InteractionSystem.unregister('crypt_clue_tablet');
    };
  }, []);

  return (
    <group>
      {/* Top Entry Threshold Platform (bridges East Archway at x=28 to Staircase) */}
      <RigidBody type="fixed" colliders="cuboid" friction={0.9}>
        <mesh position={[28.4, -0.25, -12]} receiveShadow castShadow>
          <boxGeometry args={[2.0, 0.5, 6.4]} />
          <meshStandardMaterial {...cryptStoneMat} color="#7d776c" roughness={0.88} />
        </mesh>
      </RigidBody>

      {/* Descending Underground Stone Staircase (y = 0 -> y = -2.8) */}
      <RigidBody type="fixed" colliders="cuboid" friction={0.95}>
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
          <mesh
            key={`crypt_step_${idx}`}
            position={[29.5 + idx * 0.65, -0.35 * (idx + 1) - 0.18, -12]}
            receiveShadow
            castShadow
          >
            <boxGeometry args={[0.75, 0.38, 5.2]} />
            <meshStandardMaterial {...cryptMossMat} color="#726d63" roughness={0.86} />
          </mesh>
        ))}
      </RigidBody>

      {/* Subterranean Crypt Chamber Main Floor (y = -2.8) */}
      <RigidBody type="fixed" colliders="cuboid" friction={0.88}>
        <mesh position={[38.2, -3.2, -16.2]} receiveShadow>
          <boxGeometry args={[11.6, 0.8, 19.6]} />
          <meshStandardMaterial {...cryptStoneMat} color="#5e5b54" roughness={0.88} />
        </mesh>
      </RigidBody>

      {/* Subterranean Chamber Outer Walls */}
      <RigidBody type="fixed" colliders="cuboid">
        {/* West Wall North of Stairs */}
        <mesh position={[32.8, -0.2, -19.8]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 5.6, 10.6]} />
          <meshStandardMaterial {...cryptMossMat} color="#68645c" roughness={0.92} />
        </mesh>
        {/* East Chamber Wall */}
        <mesh position={[43.5, -0.2, -16.2]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 5.6, 19.6]} />
          <meshStandardMaterial {...cryptMossMat} color="#68645c" roughness={0.92} />
        </mesh>
        {/* South Chamber Wall */}
        <mesh position={[38.2, -0.2, -7.2]} castShadow receiveShadow>
          <boxGeometry args={[11.6, 5.6, 1.4]} />
          <meshStandardMaterial {...cryptMossMat} color="#68645c" roughness={0.92} />
        </mesh>
        {/* North Hidden Relic Alcove Back Wall */}
        <mesh position={[38.2, -0.2, -25.6]} castShadow receiveShadow>
          <boxGeometry args={[11.6, 5.6, 1.4]} />
          <meshStandardMaterial {...cryptMossMat} color="#68645c" roughness={0.92} />
        </mesh>
        {/* Vaulted Stone Ceiling (y = 2.6, creates true indoor underground cavern) */}
        <mesh position={[38.2, 2.6, -16.2]} castShadow receiveShadow>
          <boxGeometry args={[12.2, 0.7, 20.2]} />
          <meshStandardMaterial {...cryptStoneMat} color="#4d4a44" roughness={0.95} />
        </mesh>
      </RigidBody>

      {/* Hidden Relic Room Side Framing Walls around Hidden Temple Door (at z = -21.2) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[34.4, -0.4, -21.2]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 5.0, 1.1]} />
          <meshStandardMaterial {...cryptStoneMat} color="#767066" roughness={0.88} />
        </mesh>
        <mesh position={[41.6, -0.4, -21.2]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 5.0, 1.1]} />
          <meshStandardMaterial {...cryptStoneMat} color="#767066" roughness={0.88} />
        </mesh>
      </RigidBody>

      {/* Engraved Clue Tablet (Decodes Symbol Sequence) */}
      <RigidBody type="fixed" colliders="cuboid" position={[34.2, -2.15, -14.8]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.1, 1.35, 0.55]} />
          <meshStandardMaterial {...cryptStoneMat} color="#8a8275" roughness={0.8} />
        </mesh>
        <mesh position={[0.57, 0.15, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.42, 0.75]} />
          <meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={1.6} />
        </mesh>
      </RigidBody>

      {/* Subterranean Glowing Crystal Lamps */}
      {[
        [34.0, -1.0, -10.0],
        [42.2, -1.0, -13.0],
        [34.0, -1.0, -19.2],
        [42.2, -1.0, -19.2],
        [38.0, -1.0, -23.5]
      ].map(([lx, ly, lz], idx) => (
        <group key={`crypt_lamp_${idx}`} position={[lx, ly, lz]}>
          <mesh>
            <octahedronGeometry args={[0.22, 0]} />
            <meshStandardMaterial
              {...cryptMetalMat}
              color={idx === 4 ? '#F5B942' : '#38BDF8'}
              emissive={idx === 4 ? '#F5B942' : '#00D9FF'}
              emissiveIntensity={2.2}
            />
          </mesh>
          <pointLight
            color={idx === 4 ? '#F5B942' : '#38BDF8'}
            intensity={9}
            distance={10}
            decay={2}
          />
        </group>
      ))}
    </group>
  );
}
