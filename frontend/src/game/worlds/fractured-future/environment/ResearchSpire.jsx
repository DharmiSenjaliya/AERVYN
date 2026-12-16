import { useEffect } from 'react';
import { RigidBody, CylinderCollider } from '@react-three/rapier';
import * as THREE from 'three';
import CollisionSystem from '../../../systems/CollisionSystem';

/**
 * World 3: Central Research Spire (Mission 5 Narrative Chamber)
 * Features:
 * - Monumental futuristic research tower with Rapier foundation & interior colliders
 * - Interior sanctum holding the Master Chrono Archive Terminal
 * - Portal archway leading through to the Boss Arena dais
 */
export default function ResearchSpire() {
  useEffect(() => {
    CollisionSystem.registerBoxCollider('spire_col_west', -4.5, -3.5, -44.5, -43.5, 1.5, 8);
    CollisionSystem.registerBoxCollider('spire_col_east', 3.5, 4.5, -44.5, -43.5, 1.5, 8);
    CollisionSystem.registerBoxCollider('spire_arch_west', -3.0, -2.0, -51.5, -50.5, 1.5, 7);
    CollisionSystem.registerBoxCollider('spire_arch_east', 2.0, 3.0, -51.5, -50.5, 1.5, 7);

    return () => {
      CollisionSystem.unregisterCollider('spire_col_west');
      CollisionSystem.unregisterCollider('spire_col_east');
      CollisionSystem.unregisterCollider('spire_arch_west');
      CollisionSystem.unregisterCollider('spire_arch_east');
    };
  }, []);

  return (
    <group position={[0, 2, -44]}>
      {/* =========================================================================
          1. SPIRE FOUNDATION & SANCTUM FLOOR
      ========================================================================= */}
      <RigidBody type="fixed" colliders={false} friction={0.85}>
        <CylinderCollider args={[0.3, 8.7]} position={[0, -0.2, 0]} />
      </RigidBody>
      {/* Octagonal Foundation Base */}
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <cylinderGeometry args={[8.5, 9, 0.6, 8]} />
        <meshStandardMaterial color="#0c1224" roughness={0.4} metalness={0.7} />
      </mesh>

      {/* Sanctum Floor Circuit Ring */}
      <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[6.5, 7.2, 8]} />
        <meshStandardMaterial color="#C084FC" emissive="#7047FF" emissiveIntensity={2.2} />
      </mesh>

      {/* =========================================================================
          2. SOARING SPIRE WALLS & ARCHITECTURAL ARCHES
      ========================================================================= */}
      {/* Main Spire Tower Shaft (Hexagonal hollow tower rising 36m) */}
      <mesh position={[0, 18, 0]} castShadow>
        <cylinderGeometry args={[6.5, 8.5, 36, 6, 1, true]} />
        <meshStandardMaterial
          color="#090e1f"
          roughness={0.3}
          metalness={0.85}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Exterior Vertical Neon Energy Fissures on Tower Faces */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i * Math.PI) / 3;
        const x = Math.sin(angle) * 7.4;
        const z = Math.cos(angle) * 7.4;
        return (
          <mesh key={i} position={[x, 18, z]} rotation={[0, angle, 0]}>
            <planeGeometry args={[0.3, 32]} />
            <meshStandardMaterial
              color="#00D9FF"
              emissive="#00D9FF"
              emissiveIntensity={3.0}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}

      {/* =========================================================================
          3. INTERIOR HOLOGRAPHIC DATA COLUMNS & AMBIENT GLOW
      ========================================================================= */}
      {[-4, 4].map((x, i) => (
        <RigidBody key={i} type="fixed" colliders={false} position={[x, 3, 0]}>
          <CylinderCollider args={[3, 0.45]} />
          <mesh castShadow>
            <cylinderGeometry args={[0.35, 0.35, 6, 12]} />
            <meshStandardMaterial color="#162340" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 5.2, 12]} />
            <meshBasicMaterial color="#00D9FF" transparent opacity={0.35} />
          </mesh>
        </RigidBody>
      ))}

      {/* Internal Atmospheric Sanctum Lighting */}
      <pointLight position={[0, 5, 0]} color="#C084FC" intensity={18} distance={22} />
      <pointLight position={[0, 2, -3]} color="#00D9FF" intensity={12} distance={15} />

      {/* Gateway Arch Leading to Boss Dais at North (z = -7 relative to spire) */}
      <group position={[0, 0, -7]}>
        {[-2.5, 2.5].map((x, i) => (
          <RigidBody key={i} type="fixed" colliders="cuboid" position={[x, 2.5, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.8, 5, 0.8]} />
              <meshStandardMaterial color="#0c1224" roughness={0.3} metalness={0.8} />
            </mesh>
          </RigidBody>
        ))}
        <RigidBody type="fixed" colliders="cuboid" position={[0, 4.8, 0]}>
          <mesh castShadow>
            <boxGeometry args={[5.2, 0.8, 0.8]} />
            <meshStandardMaterial color="#0c1224" roughness={0.3} metalness={0.8} />
          </mesh>
        </RigidBody>
      </group>
    </group>
  );
}
