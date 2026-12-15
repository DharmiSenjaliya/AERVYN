import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import GameState from '../engine/GameState';
import SpatialAudioSource from '../audio/SpatialAudioSource';
import { usePBRMaterialProps } from '../materials/PBRMaterialLibrary';

const seeded = (seed) => {
  const x = Math.sin(seed * 19.37 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * AERVYN: Echoes of Time - Flowing Cliffside Waterfall
 * Features animated vertical flow, PBR water normal reflections,
 * splash spray particles, and foam basin.
 */
export default function Waterfall({
  position = [0, 6, 0],
  height = 12,
  width = 3.5,
  color = '#38BDF8'
}) {
  const waterMeshRef = useRef();
  const sprayParticlesRef = useRef();
  const graphics = useGraphicsSettings();
  const waterMat = usePBRMaterialProps('waterNormal', [1, 3]);

  const sprayCount = graphics.isMobile ? 30 : 70;

  const [sprayPositions, sprayVelocities] = useMemo(() => {
    const pos = new Float32Array(sprayCount * 3);
    const vel = new Float32Array(sprayCount * 3);

    for (let i = 0; i < sprayCount; i++) {
      pos[i * 3] = (seeded(i * 6 + 1) - 0.5) * width;
      pos[i * 3 + 1] = seeded(i * 6 + 2) * 0.8;
      pos[i * 3 + 2] = (seeded(i * 6 + 3) - 0.5) * 1.5;

      vel[i * 3] = (seeded(i * 6 + 4) - 0.5) * 0.8;
      vel[i * 3 + 1] = seeded(i * 6 + 5) * 1.2 + 0.4;
      vel[i * 3 + 2] = seeded(i * 6 + 6) * 0.8 + 0.2;
    }

    return [pos, vel];
  }, [sprayCount, width]);

  useFrame((state, rawDelta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    const delta = Math.min(rawDelta, 0.05);

    if (waterMeshRef.current?.material?.normalMap) {
      waterMeshRef.current.material.normalMap.offset.y -= delta * 0.65;
    }

    // 1. Vertical ripple translation
    if (waterMeshRef.current) {
      waterMeshRef.current.material.opacity = 0.78 + Math.sin(state.clock.elapsedTime * 6) * 0.08;
    }

    // 2. Mist spray dynamics at waterfall base
    if (sprayParticlesRef.current) {
      const posArray = sprayParticlesRef.current.geometry.attributes.position.array;
      for (let i = 0; i < sprayCount; i++) {
        posArray[i * 3] += sprayVelocities[i * 3] * delta;
        posArray[i * 3 + 1] += sprayVelocities[i * 3 + 1] * delta;
        posArray[i * 3 + 2] += sprayVelocities[i * 3 + 2] * delta;

        if (posArray[i * 3 + 1] > 2.0) {
          posArray[i * 3] = (seeded(i * 5 + Math.floor(state.clock.elapsedTime * 10)) - 0.5) * width;
          posArray[i * 3 + 1] = 0.1;
          posArray[i * 3 + 2] = (seeded(i * 7 + Math.floor(state.clock.elapsedTime * 10)) - 0.5) * 1.2;
        }
      }
      sprayParticlesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group position={position}>
      {/* 1. Waterfall Vertical Water Sheet */}
      <mesh ref={waterMeshRef} position={[0, -height / 2, 0]}>
        <planeGeometry args={[width, height, 12, 24]} />
        <meshStandardMaterial
          normalMap={waterMat.normalMap}
          color={color}
          roughness={0.14}
          metalness={0.68}
          envMapIntensity={1.6}
          transparent={true}
          opacity={0.8}
          emissive={color}
          emissiveIntensity={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Splash Basin Pool */}
      <mesh position={[0, -height + 0.1, 1.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[width * 0.9, 24]} />
        <meshStandardMaterial
          color="#0C4A6E"
          roughness={0.15}
          metalness={0.8}
          transparent={true}
          opacity={0.85}
        />
      </mesh>

      {/* 3. Foam Impact Ring */}
      <mesh position={[0, -height + 0.15, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[width * 0.3, width * 0.7, 24]} />
        <meshBasicMaterial
          color="#BAE6FD"
          transparent={true}
          opacity={0.5}
        />
      </mesh>

      {/* 4. Mist Spray Particles at Base */}
      <points ref={sprayParticlesRef} position={[0, -height, 0.5]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={sprayCount}
            array={sprayPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.18}
          color="#E0F2FE"
          transparent={true}
          opacity={0.6}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* 5. Spatial Audio Source (Waterfall Rush) */}
      <SpatialAudioSource position={position} maxDistance={28} type="waterfall" baseVolume={0.14} />
    </group>
  );
}
