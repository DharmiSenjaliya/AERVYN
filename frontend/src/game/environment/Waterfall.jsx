import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import SpatialAudioSource from '../audio/SpatialAudioSource';

/**
 * AERVYN: Echoes of Time - Flowing Cliffside Waterfall
 * Features animated vertical flow UV translation, splash spray particles,
 * and foam basin.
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

  const sprayCount = graphics.isMobile ? 30 : 70;

  const [sprayPositions, sprayVelocities] = useMemo(() => {
    const pos = new Float32Array(sprayCount * 3);
    const vel = new Float32Array(sprayCount * 3);

    for (let i = 0; i < sprayCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * width;
      pos[i * 3 + 1] = Math.random() * 0.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 1.5;

      vel[i * 3] = (Math.random() - 0.5) * 0.8;
      vel[i * 3 + 1] = Math.random() * 1.2 + 0.4;
      vel[i * 3 + 2] = Math.random() * 0.8 + 0.2;
    }

    return [pos, vel];
  }, [sprayCount, width]);

  useFrame((state, delta) => {
    // 1. Vertical ripple translation
    if (waterMeshRef.current) {
      waterMeshRef.current.material.opacity = 0.75 + Math.sin(state.clock.elapsedTime * 6) * 0.1;
    }

    // 2. Mist spray dynamics at waterfall base
    if (sprayParticlesRef.current) {
      const posArray = sprayParticlesRef.current.geometry.attributes.position.array;
      for (let i = 0; i < sprayCount; i++) {
        posArray[i * 3] += sprayVelocities[i * 3] * delta;
        posArray[i * 3 + 1] += sprayVelocities[i * 3 + 1] * delta;
        posArray[i * 3 + 2] += sprayVelocities[i * 3 + 2] * delta;

        // Reset if spray rises too high
        if (posArray[i * 3 + 1] > 2.0) {
          posArray[i * 3] = (Math.random() - 0.5) * width;
          posArray[i * 3 + 1] = 0.1;
          posArray[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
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
          color={color}
          roughness={0.2}
          metalness={0.6}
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
