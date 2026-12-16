import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import { usePBRMaterialProps } from '../materials/PBRMaterialLibrary';

/**
 * AERVYN: Echoes of Time - World 2 City Environment Details
 * Asphalt rain puddles with specular PBR reflections, instanced broken concrete slabs,
 * weathered metal utility poles, and flickering emergency hazard beacons.
 */
export default function CityEnvironmentDetails() {
  const beaconRef = useRef();
  const debrisRef = useRef();
  const graphics = useGraphicsSettings();
  const concreteMat = usePBRMaterialProps('brokenConcrete', [1, 1]);
  const metalMat = usePBRMaterialProps('weatheredMetal', [1, 2]);
  const puddleMat = usePBRMaterialProps('waterNormal', [2, 2], {
    color: '#0A101D',
    roughness: 0.08,
    metalness: 0.92,
    transparent: true,
    opacity: 0.88
  });

  // Rain Puddle coordinates on the highway / street
  const puddles = useMemo(() => [
    { pos: [-2.5, 0.03, 8], scale: [3.2, 1, 2.4] },
    { pos: [3.0, 0.03, 2], scale: [2.8, 1, 3.6] },
    { pos: [-1.8, 0.03, -5], scale: [3.5, 1, 2.6] },
    { pos: [2.2, 0.03, -12], scale: [4.0, 1, 2.8] }
  ], []);

  // Broken concrete slabs & road debris
  const debrisSlabs = useMemo(() => [
    { pos: [-4.2, 0.25, 6], scale: [1.8, 0.35, 1.4], rot: [0.15, 0.4, -0.1] },
    { pos: [4.5, 0.2, 4], scale: [1.6, 0.3, 1.8], rot: [-0.1, 0.8, 0.15] },
    { pos: [-3.8, 0.3, -3], scale: [2.2, 0.4, 1.6], rot: [0.2, -0.5, 0.1] },
    { pos: [4.0, 0.25, -9], scale: [1.9, 0.35, 2.0], rot: [-0.15, 0.3, -0.2] }
  ], []);

  useEffect(() => {
    if (!debrisRef.current) return;
    const dummy = new THREE.Object3D();
    debrisSlabs.forEach((s, i) => {
      dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
      dummy.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
      dummy.scale.set(s.scale[0], s.scale[1], s.scale[2]);
      dummy.updateMatrix();
      debrisRef.current.setMatrixAt(i, dummy.matrix);
    });
    debrisRef.current.instanceMatrix.needsUpdate = true;
  }, [debrisSlabs]);

  useFrame((state) => {
    // Flickering emergency beacon pulse
    if (beaconRef.current) {
      const flicker = Math.sin(state.clock.elapsedTime * 8) > 0.2 ? 1.0 : 0.2;
      beaconRef.current.intensity = flicker * 1.5;
    }
  });

  return (
    <group>
      {/* 1. Reflective Wet Asphalt Rain Puddles */}
      {puddles.map((p, idx) => (
        <mesh
          key={`puddle-${idx}`}
          position={p.pos}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={p.scale}
        >
          <circleGeometry args={[1, 24]} />
          <meshStandardMaterial {...puddleMat} />
        </mesh>
      ))}

      {/* 2. Instanced Cracked Concrete Debris Slabs */}
      <instancedMesh
        ref={debrisRef}
        args={[null, null, debrisSlabs.length]}
        castShadow={graphics.shadows}
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial {...concreteMat} color="#2B3242" />
      </instancedMesh>

      {/* 3. Weathered Utility Poles & Crossbars */}
      {[-6, 6].map((x, idx) => (
        <group key={`cable-pole-${idx}`} position={[x, 0, 0]}>
          {/* Utility Pole */}
          <mesh position={[0, 4, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.25, 8, 8]} />
            <meshStandardMaterial {...metalMat} color="#262C3B" roughness={0.78} metalness={0.55} />
          </mesh>
          {/* Crossbar */}
          <mesh position={[idx === 0 ? 0.8 : -0.8, 7.8, 0]}>
            <boxGeometry args={[2.0, 0.2, 0.2]} />
            <meshStandardMaterial {...metalMat} color="#1E2330" roughness={0.8} metalness={0.55} />
          </mesh>
        </group>
      ))}

      {/* 4. Damaged Terminal Warning Beacons */}
      {[[-3.5, 1.2, 3], [3.5, 1.2, -7]].map((pos, idx) => (
        <group key={`beacon-${idx}`} position={pos}>
          {/* Beacon Base Stand */}
          <mesh position={[0, -0.6, 0]}>
            <cylinderGeometry args={[0.2, 0.3, 1.2, 8]} />
            <meshStandardMaterial {...metalMat} color="#252C3A" roughness={0.75} metalness={0.62} />
          </mesh>
          {/* Emissive Warning Lens */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.35, 12]} />
            <meshBasicMaterial color="#EF4444" />
          </mesh>
          {/* Local Light on High/Medium */}
          {graphics.shadows && (
            <pointLight
              ref={idx === 0 ? beaconRef : null}
              color="#EF4444"
              intensity={1.2}
              distance={6}
              decay={2}
            />
          )}
        </group>
      ))}
    </group>
  );
}
