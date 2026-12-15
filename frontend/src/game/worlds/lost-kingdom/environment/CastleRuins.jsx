import { useEffect } from 'react';
import { RigidBody } from '@react-three/rapier';
import CollisionSystem from '../../../systems/CollisionSystem';
import { usePBRMaterialProps } from '../../../materials/PBRMaterialLibrary';

/**
 * World 1: Castle Ruins & Physical Challenge Architecture
 * - Rapier fixed colliders for all stone walls, colonnades, steps, dais, and ground slabs
 * - Physically Based Rendering (PBR) stone, mossy limestone, soil, wood, and water surfaces
 * - Challenge A: Broken Stone Bridge with physical jumping gaps & dynamic rubble
 * - Challenge B: Ancient Mountain Path with real walkable 3D slopes & elevated sanctuary
 * - Challenge C: Fallen Stone Obstacle blocking direct west colonnade path with playable detour
 */
export default function CastleRuins() {
  const courtyardStoneMat = usePBRMaterialProps('ancientStone', [10, 9]);
  const wallStoneMat = usePBRMaterialProps('ancientStone', [6, 2]);
  const bridgeStoneMat = usePBRMaterialProps('ancientStone', [2, 1]);
  const mossyRuinMat = usePBRMaterialProps('mossyStone', [2, 2]);
  const pathwayMat = usePBRMaterialProps('forestSoil', [1.5, 8]);
  const woodPropMat = usePBRMaterialProps('ancientWood', [1, 2]);
  const waterSurfaceMat = usePBRMaterialProps('waterNormal', [8, 2]);

  useEffect(() => {
    // Keep CollisionSystem AABB registry synced for camera ray guard & cross-system checks
    CollisionSystem.clear();
    CollisionSystem.registerBoxCollider('wall_north', -28, 28, -36, -34, 0, 10);
    CollisionSystem.registerBoxCollider('wall_south_left', -28, -4.5, 20, 22, 0, 6);
    CollisionSystem.registerBoxCollider('wall_south_right', 4.5, 28, 20, 22, 0, 6);
    CollisionSystem.registerBoxCollider('wall_west', -28, -26, -36, 22, 0, 10);
    CollisionSystem.registerBoxCollider('wall_east_north', 26, 28, -36, -15.5, 0, 10);
    CollisionSystem.registerBoxCollider('wall_east_south', 26, 28, -8.5, 22, 0, 10);

    [-10, -6, -2, 2].forEach((z, i) => {
      CollisionSystem.registerBoxCollider(`col_left_${i}`, -9, -7, z - 1, z + 1, 0, 7.6);
      CollisionSystem.registerBoxCollider(`col_right_${i}`, 7, 9, z - 1, z + 1, 0, 7.6);
    });

    CollisionSystem.registerBoxCollider('chrono_pedestal', -0.95, 0.95, -0.95, 0.95, 0, 1.5);
    CollisionSystem.registerBoxCollider('gate_wall_left', -26, -3.5, -19, -17, 0, 8);
    CollisionSystem.registerBoxCollider('gate_wall_right', 3.5, 26, -19, -17, 0, 8);
    CollisionSystem.registerBoxCollider('fallen_stone_obstacle', -10.4, -7.8, 1.4, 4.6, 0, 2.4);

    return () => CollisionSystem.clear();
  }, []);

  return (
    <group>
      {/* --- 1. COURTYARD MAIN FLOOR (z: -36 to 11) --- */}
      <RigidBody type="fixed" colliders="cuboid" friction={0.8} restitution={0}>
        <mesh position={[0, -0.5, -12.5]} receiveShadow>
          <boxGeometry args={[56, 1.0, 47]} />
          <meshStandardMaterial {...courtyardStoneMat} color="#9c9588" roughness={0.86} metalness={0.08} />
        </mesh>
      </RigidBody>

      {/* --- SOUTHERN BRIDGE APPROACH LANDING (z: 19.2 to 27) --- */}
      <RigidBody type="fixed" colliders="cuboid" friction={0.85}>
        <mesh position={[0, -0.35, 23.1]} receiveShadow castShadow>
          <boxGeometry args={[18, 1.0, 7.8]} />
          <meshStandardMaterial {...mossyRuinMat} color="#9e9788" roughness={0.85} metalness={0.08} />
        </mesh>
        {/* Low perimeter curbs keeping spawn deck safe */}
        <mesh position={[-8.6, 0.55, 23.1]} castShadow receiveShadow>
          <boxGeometry args={[0.8, 0.9, 7.8]} />
          <meshStandardMaterial {...bridgeStoneMat} color="#857f73" roughness={0.86} />
        </mesh>
        <mesh position={[8.6, 0.55, 23.1]} castShadow receiveShadow>
          <boxGeometry args={[0.8, 0.9, 7.8]} />
          <meshStandardMaterial {...bridgeStoneMat} color="#857f73" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.55, 26.6]} castShadow receiveShadow>
          <boxGeometry args={[18, 0.9, 0.8]} />
          <meshStandardMaterial {...bridgeStoneMat} color="#857f73" roughness={0.86} />
        </mesh>
      </RigidBody>

      {/* Ancient Wooden Approach Posts & Supply Crates (PBR Wood) */}
      <RigidBody type="fixed" colliders="cuboid" position={[-6.8, 0, 22.8]}>
        <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.22, 1.9, 10]} />
          <meshStandardMaterial {...woodPropMat} color="#9e7f5a" roughness={0.84} />
        </mesh>
        <mesh position={[0.75, 0.42, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[0.84, 0.84, 0.84]} />
          <meshStandardMaterial {...woodPropMat} color="#8c6f4d" roughness={0.88} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[6.8, 0, 22.8]}>
        <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.22, 1.9, 10]} />
          <meshStandardMaterial {...woodPropMat} color="#9e7f5a" roughness={0.84} />
        </mesh>
        <mesh position={[-0.75, 0.36, 0.3]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.72, 0.72]} />
          <meshStandardMaterial {...woodPropMat} color="#8c6f4d" roughness={0.88} />
        </mesh>
      </RigidBody>

      {/* --- MYSTICAL CHASM STREAM BELOW BROKEN BRIDGE (visual only, reflective sunlit water) --- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.6, 15.1]} receiveShadow>
        <planeGeometry args={[68, 9.2]} />
        <meshStandardMaterial
          normalMap={waterSurfaceMat.normalMap}
          color="#175978"
          emissive="#072c44"
          emissiveIntensity={0.35}
          roughness={0.12}
          metalness={0.82}
          envMapIntensity={1.9}
        />
      </mesh>
      <pointLight color="#38BDF8" intensity={10} distance={14} position={[0, -0.4, 15.1]} />

      {/* --- CHALLENGE A: BROKEN STONE BRIDGE (3 Physical Spans with Jumping Gaps) --- */}
      <group>
        {/* South Span (z: 17.5 to 19.4) */}
        <RigidBody type="fixed" colliders="cuboid" friction={0.9}>
          <mesh position={[0, 0.0, 18.45]} receiveShadow castShadow>
            <boxGeometry args={[7.0, 0.4, 1.9]} />
            <meshStandardMaterial {...bridgeStoneMat} color="#aba395" roughness={0.78} metalness={0.12} />
          </mesh>
          <mesh position={[-3.6, 0.45, 18.45]} castShadow receiveShadow>
            <boxGeometry args={[0.5, 0.65, 1.9]} />
            <meshStandardMaterial {...mossyRuinMat} color="#8d877a" roughness={0.84} />
          </mesh>
          <mesh position={[3.6, 0.45, 18.45]} castShadow receiveShadow>
            <boxGeometry args={[0.5, 0.65, 1.9]} />
            <meshStandardMaterial {...mossyRuinMat} color="#8d877a" roughness={0.84} />
          </mesh>
        </RigidBody>

        {/* Middle Broken Island Span (z: 13.7 to 15.8) */}
        <RigidBody type="fixed" colliders="cuboid" friction={0.9}>
          <mesh position={[0.3, 0.04, 14.75]} receiveShadow castShadow>
            <boxGeometry args={[5.8, 0.4, 2.1]} />
            <meshStandardMaterial {...mossyRuinMat} color="#a39b8d" roughness={0.8} metalness={0.1} />
          </mesh>
        </RigidBody>

        {/* North Span Connecting to Courtyard (z: 10.9 to 12.2) */}
        <RigidBody type="fixed" colliders="cuboid" friction={0.9}>
          <mesh position={[-0.2, 0.0, 11.55]} receiveShadow castShadow>
            <boxGeometry args={[6.8, 0.4, 1.4]} />
            <meshStandardMaterial {...bridgeStoneMat} color="#aba395" roughness={0.78} metalness={0.12} />
          </mesh>
        </RigidBody>

        {/* Dynamic Physics Bridge Rubble Stones */}
        <RigidBody type="dynamic" colliders="cuboid" mass={12} position={[-2.1, 0.65, 18.1]} friction={0.8}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.65, 0.45, 0.65]} />
            <meshStandardMaterial {...mossyRuinMat} color="#968f80" roughness={0.9} />
          </mesh>
        </RigidBody>
        <RigidBody type="dynamic" colliders="cuboid" mass={12} position={[2.2, 0.65, 14.5]} friction={0.8}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.42, 0.6]} />
            <meshStandardMaterial {...mossyRuinMat} color="#968f80" roughness={0.9} />
          </mesh>
        </RigidBody>
      </group>

      {/* --- CENTRAL RUNIC PATHWAY --- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -5]} receiveShadow>
        <planeGeometry args={[5.5, 30]} />
        <meshStandardMaterial {...pathwayMat} color="#827a6a" roughness={0.82} metalness={0.1} />
      </mesh>
      {[-8, -4, 0, 4, 8].map((z, idx) => (
        <mesh key={`runic_${idx}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, z]}>
          <planeGeometry args={[4.2, 0.12]} />
          <meshBasicMaterial color="#00D9FF" transparent={true} opacity={0.65} />
        </mesh>
      ))}

      {/* --- CHALLENGE B: ANCIENT MOUNTAIN PATH (Walkable Slopes & Elevated Cliff Sanctuary) --- */}
      <group>
        {/* Lower Sloped Stone Ramp (climbs +X from x=10.2 to x=15.4, y=0 to y=1.55) */}
        <RigidBody type="fixed" colliders="cuboid" friction={1.0} position={[12.8, 0.72, 1.5]} rotation={[0, 0, 0.29]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[5.6, 0.4, 3.6]} />
            <meshStandardMaterial {...bridgeStoneMat} color="#9a9384" roughness={0.86} />
          </mesh>
        </RigidBody>

        {/* Uneven Mid-Cliff Rocky Terrace */}
        <RigidBody type="fixed" colliders="cuboid" friction={0.95} position={[16.8, 0.78, 0.2]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[3.8, 1.6, 4.4]} />
            <meshStandardMaterial {...mossyRuinMat} color="#848274" roughness={0.9} />
          </mesh>
        </RigidBody>

        {/* Upper Mountain Slope Ramp (climbs -Z from terrace y=1.58 to sanctuary y=3.0) */}
        <RigidBody type="fixed" colliders="cuboid" friction={1.0} position={[17.0, 2.22, -2.5]} rotation={[0.31, 0, 0]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[3.4, 0.4, 4.4]} />
            <meshStandardMaterial {...bridgeStoneMat} color="#9f9789" roughness={0.85} />
          </mesh>
        </RigidBody>

        {/* Elevated Cliff Sanctuary Platform (top at y = 3.0) */}
        <RigidBody type="fixed" colliders="cuboid" friction={0.9} position={[17.0, 1.48, -6.0]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[5.8, 3.0, 4.6]} />
            <meshStandardMaterial {...mossyRuinMat} color="#989182" roughness={0.82} />
          </mesh>
        </RigidBody>

        {/* Sanctuary Guiding Lanterns */}
        <mesh position={[14.5, 3.5, -7.8]} castShadow>
          <cylinderGeometry args={[0.25, 0.35, 1.1, 8]} />
          <meshStandardMaterial {...bridgeStoneMat} color="#787266" roughness={0.85} />
        </mesh>
        <pointLight color="#00D9FF" intensity={10} distance={9} position={[14.5, 4.3, -7.8]} />
      </group>

      {/* --- CHALLENGE C: FALLEN STONE OBSTACLE (Physical Blockade + Navigable Flanking Route) --- */}
      <group>
        {/* Massive Fallen Obelisk Pillar blocking direct West path at x=-9, z=3 */}
        <RigidBody type="fixed" colliders="cuboid" friction={0.9} position={[-9.1, 1.0, 3.0]} rotation={[0.12, 0.25, 0.08]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.3, 2.2, 3.4]} />
            <meshStandardMaterial {...mossyRuinMat} color="#8c8679" roughness={0.9} />
          </mesh>
        </RigidBody>

        {/* Flanking Ruin Stepping Ledge (allows climbing/jumping route around obstacle) */}
        <RigidBody type="fixed" colliders="cuboid" friction={0.9} position={[-9.2, 0.38, 5.4]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.0, 0.76, 1.5]} />
            <meshStandardMaterial {...bridgeStoneMat} color="#969083" roughness={0.88} />
          </mesh>
        </RigidBody>

        {/* Dynamic Pushable Ruin Blocks near West Ruins */}
        <RigidBody type="dynamic" colliders="cuboid" mass={18} position={[-10.8, 0.55, 0.2]} friction={0.75}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.95, 0.95, 0.95]} />
            <meshStandardMaterial {...bridgeStoneMat} color="#a49d90" roughness={0.84} />
          </mesh>
        </RigidBody>
      </group>

      {/* --- COLONNADES (Pillars & Lintels with Fixed Colliders) --- */}
      {[-10, -6, -2, 2].map((z, idx) => (
        <RigidBody key={`col_west_${idx}`} type="fixed" colliders="cuboid">
          <group position={[-8, 0, z]}>
            <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.75, 0.85, 7, 16]} />
              <meshStandardMaterial {...mossyRuinMat} color="#a8a092" roughness={0.86} />
            </mesh>
            <mesh position={[0, 7.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.8, 0.5, 1.8]} />
              <meshStandardMaterial {...bridgeStoneMat} color="#b5ad9e" roughness={0.78} />
            </mesh>
          </group>
        </RigidBody>
      ))}

      {[-10, -6, -2, 2].map((z, idx) => (
        <RigidBody key={`col_east_${idx}`} type="fixed" colliders="cuboid">
          <group position={[8, 0, z]}>
            <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.75, 0.85, 7, 16]} />
              <meshStandardMaterial {...mossyRuinMat} color="#a8a092" roughness={0.86} />
            </mesh>
            <mesh position={[0, 7.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.8, 0.5, 1.8]} />
              <meshStandardMaterial {...bridgeStoneMat} color="#b5ad9e" roughness={0.78} />
            </mesh>
          </group>
        </RigidBody>
      ))}

      <mesh position={[-8, 7.6, -4]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.6, 15]} />
        <meshStandardMaterial {...bridgeStoneMat} color="#9e9689" roughness={0.86} />
      </mesh>
      <mesh position={[8, 7.6, -4]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.6, 15]} />
        <meshStandardMaterial {...bridgeStoneMat} color="#9e9689" roughness={0.86} />
      </mesh>

      {/* --- OUTER COURTYARD PERIMETER WALLS (Physical Boundary Colliders) --- */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, 4, -35.5]} castShadow receiveShadow>
          <boxGeometry args={[56, 8, 2]} />
          <meshStandardMaterial {...wallStoneMat} color="#8a8376" roughness={0.9} />
        </mesh>
        <mesh position={[-27.5, 4, -7]} castShadow receiveShadow>
          <boxGeometry args={[2, 8, 58]} />
          <meshStandardMaterial {...wallStoneMat} color="#8a8376" roughness={0.9} />
        </mesh>
        {/* East Perimeter Wall Split for Underground Ruins Archway at z = -15.5..-8.5 */}
        <mesh position={[27.5, 4, -25.75]} castShadow receiveShadow>
          <boxGeometry args={[2, 8, 20.5]} />
          <meshStandardMaterial {...wallStoneMat} color="#8a8376" roughness={0.9} />
        </mesh>
        <mesh position={[27.5, 4, 6.75]} castShadow receiveShadow>
          <boxGeometry args={[2, 8, 30.5]} />
          <meshStandardMaterial {...wallStoneMat} color="#8a8376" roughness={0.9} />
        </mesh>
        <mesh position={[27.5, 6.3, -12]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 3.4, 7.2]} />
          <meshStandardMaterial {...bridgeStoneMat} color="#a49c8e" roughness={0.82} />
        </mesh>
      </RigidBody>

      {/* --- INNER SANCTUM DIVIDER WALL & PARTIAL ROOF BEAMS (Indoor/Outdoor Lighting Contrast) --- */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-15, 4, -18]} castShadow receiveShadow>
          <boxGeometry args={[23, 8, 2]} />
          <meshStandardMaterial {...wallStoneMat} color="#928a7d" roughness={0.88} />
        </mesh>
        <mesh position={[15, 4, -18]} castShadow receiveShadow>
          <boxGeometry args={[23, 8, 2]} />
          <meshStandardMaterial {...wallStoneMat} color="#928a7d" roughness={0.88} />
        </mesh>
        <mesh position={[0, 7.5, -18]} castShadow receiveShadow>
          <boxGeometry args={[7.2, 2.5, 2.4]} />
          <meshStandardMaterial {...bridgeStoneMat} color="#a49c8e" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* Sanctum Partial Ceiling Beams casting dramatic shadows inside */}
      {[-23, -28, -32.5].map((beamZ, idx) => (
        <mesh key={`sanctum_beam_${idx}`} position={[0, 8.35, beamZ]} castShadow receiveShadow>
          <boxGeometry args={[26, 0.85, 1.5]} />
          <meshStandardMaterial {...woodPropMat} color="#6f5a44" roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[-11.5, 8.75, -26.5]} castShadow receiveShadow>
        <boxGeometry args={[11, 0.6, 13]} />
        <meshStandardMaterial {...wallStoneMat} color="#7c7569" roughness={0.92} />
      </mesh>
      <mesh position={[11.5, 8.75, -26.5]} castShadow receiveShadow>
        <boxGeometry args={[11, 0.6, 13]} />
        <meshStandardMaterial {...wallStoneMat} color="#7c7569" roughness={0.92} />
      </mesh>

      {/* --- RUNIC GLYPH STONES & BRAZIERS --- */}
      {[-4.5, 4.5].map((x, i) => (
        <RigidBody key={i} type="fixed" colliders="cuboid">
          <group position={[x, 0, -16]}>
            <mesh position={[0, 1, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.45, 0.55, 2, 8]} />
              <meshStandardMaterial {...mossyRuinMat} color="#6f757a" roughness={0.78} metalness={0.35} />
            </mesh>
            <mesh position={[0, 2.2, 0]}>
              <sphereGeometry args={[0.22, 8, 8]} />
              <meshBasicMaterial color="#00D9FF" />
            </mesh>
            <pointLight color="#00D9FF" intensity={15} distance={10} position={[0, 2.3, 0]} />
          </group>
        </RigidBody>
      ))}

      {/* --- STEPS LEADING TO TIME PORTAL DAIS (Physical Walkable Steps) --- */}
      <RigidBody type="fixed" colliders="cuboid" friction={0.9}>
        {[0, 1, 2].map((stepIdx) => (
          <mesh key={`step_${stepIdx}`} position={[0, 0.15 * (stepIdx + 1), -27 - stepIdx * 0.8]} receiveShadow castShadow>
            <boxGeometry args={[6.5, 0.3, 0.8]} />
            <meshStandardMaterial {...bridgeStoneMat} color="#979084" roughness={0.8} />
          </mesh>
        ))}
      </RigidBody>

      {/* --- SOUTHERN ENTRY ARCHWAY --- */}
      <RigidBody type="fixed" colliders="cuboid">
        <group position={[0, 0, 20]}>
          <mesh position={[-4.5, 3.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.4, 6.4, 1.6]} />
            <meshStandardMaterial {...mossyRuinMat} color="#968f82" roughness={0.88} />
          </mesh>
          <mesh position={[4.5, 3.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.4, 6.4, 1.6]} />
            <meshStandardMaterial {...mossyRuinMat} color="#968f82" roughness={0.88} />
          </mesh>
          <mesh position={[0, 6.7, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.2, 1.1, 1.8]} />
            <meshStandardMaterial {...bridgeStoneMat} color="#a8a092" roughness={0.82} />
          </mesh>
        </group>
      </RigidBody>
    </group>
  );
}
