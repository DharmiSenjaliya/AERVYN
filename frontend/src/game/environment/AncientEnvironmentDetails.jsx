import React, { useMemo } from 'react';
import useGraphicsSettings from '../engine/useGraphicsSettings';

/**
 * AERVYN: Echoes of Time - World 1 Environment Details
 * Prefabs for mossy stone boulders, broken columns, runic pavers, and braziers.
 * Scales density automatically with graphics settings.
 */
export default function AncientEnvironmentDetails() {
  const graphics = useGraphicsSettings();

  // Deterministic scatter locations for stones and broken ruins
  const stoneClusters = useMemo(() => [
    { pos: [-6, 0.3, 4], scale: [0.8, 0.6, 0.7], rot: [0.2, 0.8, 0.1] },
    { pos: [7, 0.4, 2], scale: [1.1, 0.7, 0.9], rot: [-0.1, 0.5, 0.2] },
    { pos: [-10, 0.35, -6], scale: [0.9, 0.5, 0.8], rot: [0.3, -0.4, 0.1] },
    { pos: [11, 0.5, -8], scale: [1.2, 0.8, 1.0], rot: [0.1, 1.2, -0.2] },
    { pos: [-4, 0.25, -14], scale: [0.7, 0.4, 0.6], rot: [-0.2, 0.3, 0.4] },
    { pos: [8, 0.3, -16], scale: [0.85, 0.55, 0.75], rot: [0.4, -0.6, 0.2] },
  ], []);

  const fallenColumns = useMemo(() => [
    { pos: [-7.5, 0.4, 1.5], rot: [0, 0.4, Math.PI / 2], len: 3.2, rad: 0.45 },
    { pos: [8.5, 0.4, -4.5], rot: [0, -0.6, Math.PI / 2], len: 2.8, rad: 0.42 },
    { pos: [-5.0, 0.4, -16.0], rot: [0, 0.8, Math.PI / 2], len: 3.5, rad: 0.48 }
  ], []);

  // Runic floor flagstones
  const runicPavers = useMemo(() => [
    { pos: [0, 0.02, 3], scale: [1.4, 0.04, 1.4] },
    { pos: [0, 0.02, -2], scale: [1.6, 0.04, 1.6] },
    { pos: [0, 0.02, -7], scale: [1.4, 0.04, 1.4] },
    { pos: [0, 0.02, -12], scale: [1.8, 0.04, 1.8] }
  ], []);

  return (
    <group>
      {/* 1. Mossy Stone Clusters */}
      {stoneClusters.map((stone, idx) => (
        <group key={`stone-${idx}`} position={stone.pos} rotation={stone.rot} scale={stone.scale}>
          <mesh castShadow receiveShadow>
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color="#2D3748"
              roughness={0.92}
              metalness={0.1}
            />
          </mesh>
          {/* Mossy Green Top Accent */}
          <mesh position={[0, 0.4, 0]} scale={[0.85, 0.3, 0.85]}>
            <sphereGeometry args={[0.9, 8, 8]} />
            <meshStandardMaterial
              color="#22543D"
              roughness={0.98}
              metalness={0.05}
            />
          </mesh>
        </group>
      ))}

      {/* 2. Fallen Classical Columns */}
      {fallenColumns.map((col, idx) => (
        <group key={`column-${idx}`} position={col.pos} rotation={col.rot}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[col.rad, col.rad * 1.05, col.len, 12]} />
            <meshStandardMaterial
              color="#3A3F51"
              roughness={0.88}
              metalness={0.15}
            />
          </mesh>
          {/* Cracked Fractured Capital Block */}
          <mesh position={[0, col.len / 2 + 0.2, 0]} castShadow>
            <boxGeometry args={[col.rad * 2.4, 0.4, col.rad * 2.4]} />
            <meshStandardMaterial color="#2B3042" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 3. Ancient Runic Flagstones with Subtle Gold Inlay */}
      {runicPavers.map((paver, idx) => (
        <group key={`paver-${idx}`} position={paver.pos}>
          <mesh receiveShadow>
            <boxGeometry args={paver.scale} />
            <meshStandardMaterial color="#1E2333" roughness={0.85} />
          </mesh>
          {/* Subtle Golden Runic Center Inlay */}
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.3, 0.42, 16]} />
            <meshBasicMaterial
              color="#F5B942"
              transparent={true}
              opacity={0.35}
            />
          </mesh>
        </group>
      ))}

      {/* 4. Ceremonial Braziers with Ambient Heat Light */}
      {[[-4, 0, -2], [4, 0, -2], [-4, 0, -14], [4, 0, -14]].map((pos, idx) => (
        <group key={`brazier-${idx}`} position={pos}>
          {/* Stone Pedestal */}
          <mesh position={[0, 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.45, 1.2, 8]} />
            <meshStandardMaterial color="#222736" roughness={0.9} />
          </mesh>
          {/* Bronze Basin */}
          <mesh position={[0, 1.25, 0]} castShadow>
            <cylinderGeometry args={[0.6, 0.35, 0.35, 12]} />
            <meshStandardMaterial color="#854D0E" roughness={0.6} metalness={0.8} />
          </mesh>
          {/* Emissive Flame Core */}
          <mesh position={[0, 1.5, 0]}>
            <octahedronGeometry args={[0.22, 0]} />
            <meshBasicMaterial color="#F59E0B" />
          </mesh>
          {/* Local Warm Point Light on High/Medium */}
          {graphics.shadows && (
            <pointLight
              position={[0, 1.6, 0]}
              color="#F59E0B"
              intensity={0.6}
              distance={6}
              decay={2}
            />
          )}
        </group>
      ))}
    </group>
  );
}
