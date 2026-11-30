import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createWaterMaterial } from '../vfx/TemporalShaders';
import useGraphicsSettings from '../engine/useGraphicsSettings';

/**
 * AERVYN: Echoes of Time - Animated River / Water Stream
 * Features procedural sinusoidal surface waves, shoreline riverbed stones,
 * flow direction, foam edges, and graphics preset scaling.
 */
export default function WaterStream({
  position = [0, 0, 0],
  width = 5,
  length = 24,
  flowSpeed = 1.0,
  color = '#0E3A5A',
  deepColor = '#061826',
  foamColor = '#70B8FF'
}) {
  const meshRef = useRef();
  const graphics = useGraphicsSettings();

  const waterMaterial = useMemo(() => {
    return createWaterMaterial({
      color,
      deepColor,
      foamColor,
      flowSpeed,
      opacity: graphics.waterDetail === 'simple' ? 0.9 : 0.8
    });
  }, [color, deepColor, foamColor, flowSpeed, graphics.waterDetail]);

  useFrame((state) => {
    if (meshRef.current && waterMaterial.uniforms) {
      waterMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  // Shoreline decorative river stones
  const shoreStones = useMemo(() => {
    const stones = [];
    const count = graphics.environmentDetail > 0.8 ? 16 : 8;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const z = (Math.random() - 0.5) * (length * 0.9);
      const x = (side * width * 0.5) + (Math.random() - 0.5) * 0.6;
      stones.push({
        pos: [x, 0.15, z],
        scale: [0.3 + Math.random() * 0.35, 0.2 + Math.random() * 0.2, 0.3 + Math.random() * 0.35],
        rot: [Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4]
      });
    }
    return stones;
  }, [width, length, graphics.environmentDetail]);

  return (
    <group position={position}>
      {/* 1. River Bed Depressed Channel */}
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <boxGeometry args={[width + 0.8, 0.5, length]} />
        <meshStandardMaterial color="#1a1c23" roughness={0.95} />
      </mesh>

      {/* 2. Animated Flowing Water Surface */}
      <mesh
        ref={meshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.05, 0]}
        material={waterMaterial}
      >
        <planeGeometry
          args={[
            width,
            length,
            graphics.waterDetail === 'full' ? 32 : 16,
            graphics.waterDetail === 'full' ? 48 : 24
          ]}
        />
      </mesh>

      {/* 3. Riverbed Shoreline Pebbles */}
      {shoreStones.map((s, idx) => (
        <mesh
          key={idx}
          position={s.pos}
          rotation={s.rot}
          scale={s.scale}
          receiveShadow
        >
          <dodecahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial color="#2a303c" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
