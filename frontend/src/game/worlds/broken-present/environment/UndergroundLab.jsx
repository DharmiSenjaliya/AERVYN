import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CuboidCollider, CylinderCollider } from '@react-three/rapier';
import * as THREE from 'three';
import CollisionSystem from '../../../systems/CollisionSystem';

/**
 * Underground Research Laboratory Environment
 * Subterranean chamber holding quantum computers, server banks,
 * holographic data tables, and high-voltage conduit channels with Rapier colliders.
 */
export default function UndergroundLab({ position = [0, 0, -26] }) {
  const holoTableRef = useRef();

  useEffect(() => {
    const [px, py, pz] = position;
    CollisionSystem.registerBoxCollider('lab_wall_north', px - 13, px + 13, pz - 10.6, pz - 9.4, py, py + 8);
    CollisionSystem.registerBoxCollider('lab_wall_west', px - 13.6, px - 12.4, pz - 10, pz + 10, py, py + 8);
    CollisionSystem.registerBoxCollider('lab_wall_east', px + 12.4, px + 13.6, pz - 10, pz + 10, py, py + 8);
    CollisionSystem.registerBoxCollider('lab_holo_table', px - 2.4, px + 2.4, pz - 2.4, pz + 2.4, py, py + 2.2);

    return () => {
      CollisionSystem.unregisterCollider('lab_wall_north');
      CollisionSystem.unregisterCollider('lab_wall_west');
      CollisionSystem.unregisterCollider('lab_wall_east');
      CollisionSystem.unregisterCollider('lab_holo_table');
    };
  }, [position]);

  useFrame((_, delta) => {
    if (holoTableRef.current) {
      holoTableRef.current.rotation.y += delta * 0.8;
    }
  });

  return (
    <group position={position}>
      {/* Bunker Flooring Plate (Solid Rapier Slab) */}
      <RigidBody type="fixed" colliders={false} friction={0.85}>
        <CuboidCollider args={[13, 0.25, 10]} position={[0, -0.26, 0]} />
      </RigidBody>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[26, 20]} />
        <meshStandardMaterial color="#0a0f1d" roughness={0.5} metalness={0.7} />
      </mesh>

      {/* Lab Perimeter Enclosure Walls */}
      {/* Back Wall */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, 4, -10]}>
        <mesh receiveShadow>
          <boxGeometry args={[26, 8, 1]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.5} />
        </mesh>
      </RigidBody>
      {/* West Wall */}
      <RigidBody type="fixed" colliders="cuboid" position={[-13, 4, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[1, 8, 20]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.5} />
        </mesh>
      </RigidBody>
      {/* East Wall */}
      <RigidBody type="fixed" colliders="cuboid" position={[13, 4, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[1, 8, 20]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.5} />
        </mesh>
      </RigidBody>

      {/* --- SERVER RACKS (West Side) --- */}
      {[-6, -3, 0, 3, 6].map((z, idx) => (
        <RigidBody key={`server_${idx}`} type="fixed" colliders="cuboid" position={[-11.5, 2.5, z]}>
          <mesh castShadow>
            <boxGeometry args={[1.2, 5, 2]} />
            <meshStandardMaterial color="#0b101c" roughness={0.3} metalness={0.9} />
          </mesh>
          {/* LED Indicator Strips */}
          <mesh position={[0.61, 0, 0]}>
            <planeGeometry args={[0.05, 4.4]} />
            <meshBasicMaterial color={idx % 2 === 0 ? '#00D9FF' : '#7047FF'} />
          </mesh>
        </RigidBody>
      ))}

      {/* --- HIGH-VOLTAGE CONDUIT PIPES (Ceiling) --- */}
      {[-4, 0, 4].map((x) => (
        <mesh key={`pipe_${x}`} position={[x, 7.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 20, 16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.8} />
        </mesh>
      ))}

      {/* --- CENTRAL HOLOGRAPHIC PROJECTION TABLE --- */}
      <group position={[0, 0, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.5, 2.4]} position={[0, 0.5, 0]} />
          {/* Table Base */}
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[2.2, 2.6, 1.0, 24]} />
            <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.8} />
          </mesh>
        </RigidBody>

        {/* Holo Projector Glass Inset */}
        <mesh position={[0, 1.02, 0]}>
          <circleGeometry args={[2.0, 24]} />
          <meshBasicMaterial color="#00D9FF" opacity={0.7} transparent={true} side={THREE.DoubleSide} />
        </mesh>

        {/* Floating Rotating Hologram (Temporal Map Wireframe) */}
        <mesh ref={holoTableRef} position={[0, 2.2, 0]}>
          <dodecahedronGeometry args={[0.9, 0]} />
          <meshBasicMaterial color="#00D9FF" wireframe={true} />
        </mesh>

        <pointLight color="#00D9FF" intensity={20} distance={12} position={[0, 2.5, 0]} />
      </group>
    </group>
  );
}
