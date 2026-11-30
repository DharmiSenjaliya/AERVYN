import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import useGraphicsSettings from '../engine/useGraphicsSettings';

/**
 * AERVYN: Echoes of Time - Floating Debris Field
 * Suspended crystalline monoliths and fractured structural fragments
 * with subtle independent harmonic sinusoidal vertical oscillation.
 */
export default function FloatingDebrisField({
  count = 14,
  center = [0, 6, -30],
  spread = [36, 12, 45]
}) {
  const groupRef = useRef();
  const graphics = useGraphicsSettings();

  const actualCount = Math.round(count * graphics.environmentDetail);

  const debris = useMemo(() => {
    const items = [];
    for (let i = 0; i < actualCount; i++) {
      items.push({
        basePos: [
          center[0] + (Math.random() - 0.5) * spread[0],
          center[1] + (Math.random() - 0.5) * spread[1],
          center[2] + (Math.random() - 0.5) * spread[2]
        ],
        scale: [
          0.8 + Math.random() * 1.6,
          0.6 + Math.random() * 2.2,
          0.8 + Math.random() * 1.6
        ],
        rot: [
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        ],
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 0.8,
        amplitude: 0.25 + Math.random() * 0.35,
        isCrystal: i % 3 === 0
      });
    }
    return items;
  }, [actualCount, center, spread]);

  const pieceRefs = useRef([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < debris.length; i++) {
      const mesh = pieceRefs.current[i];
      if (mesh) {
        mesh.position.y = debris[i].basePos[1] + Math.sin(t * debris[i].speed + debris[i].phase) * debris[i].amplitude;
        mesh.rotation.y += 0.002;
      }
    }
  });

  return (
    <group ref={groupRef}>
      {debris.map((d, idx) => (
        <mesh
          key={`debris-${idx}`}
          ref={(el) => (pieceRefs.current[idx] = el)}
          position={d.basePos}
          rotation={d.rot}
          scale={d.scale}
          castShadow={graphics.shadows}
          receiveShadow
        >
          {d.isCrystal ? (
            <octahedronGeometry args={[1, 0]} />
          ) : (
            <dodecahedronGeometry args={[1, 0]} />
          )}
          <meshStandardMaterial
            color={d.isCrystal ? '#00D9FF' : '#1A182E'}
            emissive={d.isCrystal ? '#0088CC' : '#0B0918'}
            emissiveIntensity={d.isCrystal ? 0.45 : 0.1}
            roughness={d.isCrystal ? 0.15 : 0.8}
            metalness={d.isCrystal ? 0.9 : 0.3}
          />
        </mesh>
      ))}
    </group>
  );
}
