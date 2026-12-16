import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CylinderCollider } from '@react-three/rapier';
import * as THREE from 'three';
import GameState from '../../../engine/GameState';
import useGraphicsSettings from '../../../engine/useGraphicsSettings';
import usePBRMaterialProps from '../../../materials/PBRMaterialLibrary';

const seeded = (seed) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Contoured Forest Terrain Elevation, 360-Degree Mountain Horizon,
 * PBR-Textured Trees, Shrubs, and Atmospheric Spores
 */
export default function ForestTerrain() {
  const particlesRef = useRef();
  const trunkInstRef = useRef();
  const lowerCanopyInstRef = useRef();
  const upperCanopyInstRef = useRef();
  const shrubInstRef = useRef();
  const graphics = useGraphicsSettings();

  const grassProps = usePBRMaterialProps('grassTerrain', [22, 22]);
  const woodProps = usePBRMaterialProps('ancientWood', [1, 2]);
  const mountainProps = usePBRMaterialProps('mossyStone', [6, 4]);

  // Displaced terrain geometry creating natural surrounding hills while keeping courtyard & chasm clear
  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(190, 190, 48, 48);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      // Keep central courtyard, bridge chasm & East Underground Ruins pit unobstructed
      const insidePlayableX = Math.abs(x) < 28;
      const insidePlayableZ = z > -38 && z < 28;
      const insideCryptPit = x >= 26 && x <= 46 && z >= -28 && z <= -4;
      if (insideCryptPit) {
        pos.setY(i, -3.85);
      } else if (insidePlayableX && insidePlayableZ) {
        pos.setY(i, -0.52);
      } else {
        const edgeDist = Math.max(0, Math.max(Math.abs(x) - 28, Math.max(-38 - z, z - 28)));
        const hill =
          Math.sin(x * 0.08) * Math.cos(z * 0.08) * 2.4 +
          Math.sin(x * 0.16 + 1.2) * 1.1 +
          Math.min(7.5, edgeDist * 0.14);
        pos.setY(i, Math.max(-0.4, hill));
      }
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const particleCount = Math.round(160 * (graphics.particleDensity || 1));
  const [positions, phases] = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const ph = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (seeded(i * 4 + 1) - 0.5) * 64;
      pos[i * 3 + 1] = seeded(i * 4 + 2) * 12 + 0.5;
      pos[i * 3 + 2] = (seeded(i * 4 + 3) - 0.5) * 68;
      ph[i] = seeded(i * 4 + 4) * Math.PI * 2;
    }
    return [pos, ph];
  }, [particleCount]);

  useFrame((state) => {
    if (GameState.getState().currentScene !== 'playing') return;
    if (particlesRef.current) {
      const posArr = particlesRef.current.geometry.attributes.position.array;
      const t = state.clock.elapsedTime;
      for (let i = 0; i < particleCount; i++) {
        posArr[i * 3 + 1] += Math.sin(t + phases[i]) * 0.004;
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  const treeLocations = useMemo(
    () => [
      [-20, -10, 1.0], [-22, -4, 1.15], [-24, 6, 0.95], [-18, 14, 1.1], [-21, 20, 1.2],
      [-29, -20, 1.3], [-31, -8, 1.15], [-30, 12, 1.25], [-25, -28, 1.1],
      [20, -10, 1.05], [22, -4, 1.2], [24, 6, 0.9], [18, 14, 1.1], [21, 20, 1.15],
      [47, -20, 1.25], [47, -4, 1.1], [30, 12, 1.2], [25, -28, 1.15],
      [-15, 27, 1.1], [-8, 29, 0.95], [8, 29, 1.0], [15, 27, 1.15],
      [-14, -40, 1.3], [14, -40, 1.25]
    ],
    []
  );

  const shrubs = useMemo(
    () => [
      [-15, 8, 1.1], [-17, -2, 0.9], [-14, -14, 1.2], [15, 9, 1.0],
      [17, -3, 1.15], [13, -15, 0.95], [-11, 22, 1.1], [11, 22, 1.05],
      [-18, -24, 1.2], [18, -24, 1.1]
    ],
    []
  );

  // Batch tree trunks, canopies, and shrubs into 4 GPU instancedMesh draw calls
  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (trunkInstRef.current && lowerCanopyInstRef.current && upperCanopyInstRef.current) {
      treeLocations.forEach(([x, z, scale], i) => {
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(scale, scale, scale);

        dummy.position.set(x, 2 * scale, z);
        dummy.updateMatrix();
        trunkInstRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 4.8 * scale, z);
        dummy.updateMatrix();
        lowerCanopyInstRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 7.2 * scale, z);
        dummy.updateMatrix();
        upperCanopyInstRef.current.setMatrixAt(i, dummy.matrix);
      });
      trunkInstRef.current.instanceMatrix.needsUpdate = true;
      lowerCanopyInstRef.current.instanceMatrix.needsUpdate = true;
      upperCanopyInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (shrubInstRef.current) {
      shrubs.forEach(([x, z, s], i) => {
        dummy.position.set(x, 0.35 * s, z);
        dummy.rotation.set(0, (i * 0.7) % (Math.PI * 2), 0);
        dummy.scale.set(1.2 * s, 0.7 * s, 1.1 * s);
        dummy.updateMatrix();
        shrubInstRef.current.setMatrixAt(i, dummy.matrix);
      });
      shrubInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [treeLocations, shrubs]);

  const mountains = useMemo(
    () => [
      { pos: [-48, 19, -62], args: [30, 42, 7], rotY: -0.2 },
      { pos: [0, 24, -70], args: [36, 52, 7], rotY: 0.1 },
      { pos: [48, 19, -62], args: [30, 42, 7], rotY: 0.25 },
      { pos: [-64, 18, -10], args: [28, 38, 6], rotY: 0.4 },
      { pos: [64, 18, -10], args: [28, 38, 6], rotY: -0.4 },
      { pos: [-50, 16, 48], args: [26, 34, 6], rotY: 0.3 },
      { pos: [50, 16, 48], args: [26, 34, 6], rotY: -0.3 },
      { pos: [0, 19, 64], args: [32, 38, 7], rotY: 0.15 }
    ],
    []
  );

  return (
    <group>
      {/* Natural Elevated Grass & Forest Terrain */}
      <mesh geometry={terrainGeometry} position={[0, 0, -5]} receiveShadow>
        <meshStandardMaterial {...grassProps} color="#6D8C67" />
      </mesh>

      {/* Distant Mountain Horizon Peaks */}
      {mountains.map((m, i) => (
        <mesh key={`mtn-${i}`} position={m.pos} rotation={[0, m.rotY, 0]} receiveShadow>
          <coneGeometry args={m.args} />
          <meshStandardMaterial {...mountainProps} color="#54657A" />
        </mesh>
      ))}

      {/* Pine Trees: Physical Rapier Trunk Colliders + GPU Instanced Visuals */}
      {treeLocations.map(([x, z, scale], i) => (
        <RigidBody key={`tree-${i}`} type="fixed" position={[x, 0, z]} colliders={false}>
          <CylinderCollider args={[2.5 * scale, 0.52 * scale]} position={[0, 2.5 * scale, 0]} />
        </RigidBody>
      ))}
      <instancedMesh ref={trunkInstRef} args={[null, null, treeLocations.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.5, 4, 8]} />
        <meshStandardMaterial {...woodProps} color="#8B6B4F" />
      </instancedMesh>
      <instancedMesh ref={lowerCanopyInstRef} args={[null, null, treeLocations.length]} castShadow receiveShadow>
        <coneGeometry args={[2.5, 4, 8]} />
        <meshStandardMaterial color="#25543E" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={upperCanopyInstRef} args={[null, null, treeLocations.length]} castShadow receiveShadow>
        <coneGeometry args={[1.8, 3.5, 8]} />
        <meshStandardMaterial color="#2E674C" roughness={0.84} />
      </instancedMesh>

      {/* Forest Shrubs: Physical Rapier Colliders + GPU Instanced Visuals */}
      {shrubs.map(([x, z, s], i) => (
        <RigidBody key={`shrub-${i}`} type="fixed" colliders="cuboid" position={[x, 0.35 * s, z]}>
          <mesh visible={false} scale={[1.2 * s, 0.7 * s, 1.1 * s]}>
            <boxGeometry args={[1.1, 1.1, 1.1]} />
          </mesh>
        </RigidBody>
      ))}
      <instancedMesh ref={shrubInstRef} args={[null, null, shrubs.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color="#2E5F42" roughness={0.9} />
      </instancedMesh>

      {/* Sunlight Pollen & Firefly Motes */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.14}
          color="#FDE68A"
          transparent={true}
          opacity={0.65}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
