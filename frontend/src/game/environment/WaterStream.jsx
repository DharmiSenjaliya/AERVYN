import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createWaterMaterial } from '../vfx/TemporalShaders';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import GameState from '../engine/GameState';
import usePBRMaterialProps from '../materials/PBRMaterialLibrary';

const seeded = (seed) => {
  const x = Math.sin(seed * 23.17 + 7.9) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * AERVYN: Echoes of Time - Animated River / Water Stream
 * Features animated wave surface, PBR normal-mapped reflections, shoreline riverbed stones,
 * and graphics quality scaling.
 */
export default function WaterStream({
  position = [0, 0, 0],
  width = 5,
  length = 24,
  flowSpeed = 1.0,
  color = '#0E5A7A',
  deepColor = '#082E46',
  foamColor = '#BAE6FD'
}) {
  const meshRef = useRef();
  const reflectiveRef = useRef();
  const graphics = useGraphicsSettings();
  const stoneProps = usePBRMaterialProps('mossyStone', [1, 1]);
  const waterPBR = usePBRMaterialProps('waterNormal', [2, 6]);

  const waterMaterial = useMemo(() => {
    return createWaterMaterial({
      color,
      deepColor,
      foamColor,
      flowSpeed,
      opacity: graphics.waterDetail === 'simple' ? 0.88 : 0.76
    });
  }, [color, deepColor, foamColor, flowSpeed, graphics.waterDetail]);

  const timeRef = useRef(0);

  useFrame((_, rawDelta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    const delta = Math.min(rawDelta, 0.05);
    timeRef.current += delta;

    if (meshRef.current?.material?.uniforms?.uTime) {
      meshRef.current.material.uniforms.uTime.value = timeRef.current;
    }
    if (reflectiveRef.current?.material?.normalMap && graphics.waterDistortion) {
      reflectiveRef.current.material.normalMap.offset.y -= delta * flowSpeed * 0.25;
      reflectiveRef.current.material.normalMap.offset.x += delta * flowSpeed * 0.05;
    }
  });

  // Shoreline decorative river stones
  const shoreStones = useMemo(() => {
    const stones = [];
    const count = graphics.environmentDetail > 0.8 ? 16 : 8;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const z = (seeded(i * 4 + 1) - 0.5) * (length * 0.9);
      const x = side * width * 0.5 + (seeded(i * 4 + 2) - 0.5) * 0.6;
      stones.push({
        pos: [x, 0.15, z],
        scale: [0.3 + seeded(i * 4 + 3) * 0.35, 0.2 + seeded(i * 4 + 4) * 0.2, 0.3 + seeded(i * 4 + 5) * 0.35],
        rot: [seeded(i * 4 + 6) * 0.4, seeded(i * 4 + 7) * Math.PI, seeded(i * 4 + 8) * 0.4]
      });
    }
    return stones;
  }, [width, length, graphics.environmentDetail]);

  return (
    <group position={position}>
      {/* 1. River Bed Channel */}
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <boxGeometry args={[width + 0.8, 0.5, length]} />
        <meshStandardMaterial color="#1f2933" roughness={0.95} />
      </mesh>

      {/* 2. Reflective PBR Normal-Mapped Water Layer */}
      <mesh ref={reflectiveRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[width, length, 8, 12]} />
        <meshStandardMaterial
          color={color}
          normalMap={waterPBR.normalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughness={0.1}
          metalness={0.85}
          envMapIntensity={1.8}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* 3. Animated Flowing Wave & Foam Shader Surface */}
      <mesh
        ref={meshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.06, 0]}
        material={waterMaterial}
      >
        <planeGeometry
          args={[
            width,
            length,
            graphics.waterDetail === 'full' ? 28 : 14,
            graphics.waterDetail === 'full' ? 40 : 20
          ]}
        />
      </mesh>

      {/* 4. Riverbed Shoreline Pebbles */}
      {shoreStones.map((s, idx) => (
        <mesh key={idx} position={s.pos} rotation={s.rot} scale={s.scale} receiveShadow>
          <dodecahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial {...stoneProps} color="#5B6778" />
        </mesh>
      ))}
    </group>
  );
}
