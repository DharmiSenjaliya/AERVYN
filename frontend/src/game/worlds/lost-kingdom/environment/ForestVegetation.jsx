import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GameState from '../../../engine/GameState';
import useGraphicsSettings from '../../../engine/useGraphicsSettings';
import usePBRMaterialProps from '../../../materials/PBRMaterialLibrary';

const seeded = (seed) => {
  const x = Math.sin(seed * 31.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Instanced Forest Vegetation, Wind-Swaying Grass, Woodland Canopy & Falling Leaves
 * Uses InstancedMesh + GPU vertex wind shader for high mobile & desktop framerates.
 */
export default function ForestVegetation() {
  const grassRef = useRef();
  const distantTrunksRef = useRef();
  const distantCrownsRef = useRef();
  const pebblesRef = useRef();
  const leavesRef = useRef();
  const windTimeRef = useRef({ value: 0 });

  const graphics = useGraphicsSettings();
  const density = graphics.foliageDensity || 1.0;

  const woodProps = usePBRMaterialProps('ancientWood', [1, 2]);
  const stoneProps = usePBRMaterialProps('mossyStone', [1, 1]);

  const grassCount = Math.round(320 * density);
  const distantTreeCount = Math.round(54 * density);
  const pebbleCount = Math.round(85 * density);
  const leafCount = Math.round(70 * (graphics.particleDensity || 1));

  // Deterministic grass placements around courtyard margins, mountain flanks, and outer meadow
  const grassTransforms = useMemo(() => {
    const items = [];
    for (let i = 0; i < grassCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      let x = side * (9.5 + seeded(i * 5 + 1) * 26);
      let z = -34 + seeded(i * 5 + 2) * 62;
      // Keep clear of bridge chasm (z: 10.5..19.5, |x| < 9) & mountain cliff platform
      if (z > 10.2 && z < 19.8 && Math.abs(x) < 11) {
        x = side * (12 + seeded(i * 5 + 3) * 20);
      }
      if (x > 10 && x < 21 && z > -9 && z < 4) {
        z = -12 - seeded(i * 5 + 4) * 18;
      }
      const scale = 0.65 + seeded(i * 5 + 5) * 0.75;
      const rotY = seeded(i * 5 + 6) * Math.PI * 2;
      items.push({ x, y: 0, z, scale, rotY });
    }
    return items;
  }, [grassCount]);

  // Distant dense woodland ring (beyond courtyard walls for rich horizon depth)
  const distantTrees = useMemo(() => {
    const items = [];
    for (let i = 0; i < distantTreeCount; i++) {
      const angle = (i / distantTreeCount) * Math.PI * 2 + seeded(i + 10) * 0.14;
      const radius = 34 + seeded(i * 3 + 7) * 22;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius - 5;
      const scale = 0.95 + seeded(i * 3 + 9) * 0.65;
      items.push({ x, z, scale, rotY: seeded(i * 3 + 11) * Math.PI });
    }
    return items;
  }, [distantTreeCount]);

  // Instanced ground rocks/pebbles
  const pebbles = useMemo(() => {
    const items = [];
    for (let i = 0; i < pebbleCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (6 + seeded(i * 4 + 21) * 20);
      const z = -30 + seeded(i * 4 + 22) * 52;
      if (z > 10 && z < 20 && Math.abs(x) < 10) continue;
      items.push({
        x,
        y: 0.12,
        z,
        sx: 0.25 + seeded(i * 4 + 23) * 0.45,
        sy: 0.16 + seeded(i * 4 + 24) * 0.25,
        sz: 0.25 + seeded(i * 4 + 25) * 0.45,
        rotY: seeded(i * 4 + 26) * Math.PI
      });
    }
    return items;
  }, [pebbleCount]);

  // Falling leaves particle buffers
  const [leafPositions, leafDrifts] = useMemo(() => {
    const pos = new Float32Array(leafCount * 3);
    const drifts = new Float32Array(leafCount * 3);
    for (let i = 0; i < leafCount; i++) {
      pos[i * 3] = (seeded(i * 6 + 1) - 0.5) * 58;
      pos[i * 3 + 1] = 1 + seeded(i * 6 + 2) * 14;
      pos[i * 3 + 2] = -30 + seeded(i * 6 + 3) * 56;
      drifts[i * 3] = (seeded(i * 6 + 4) - 0.5) * 0.9;
      drifts[i * 3 + 1] = -(0.6 + seeded(i * 6 + 5) * 0.7);
      drifts[i * 3 + 2] = (seeded(i * 6 + 6) - 0.5) * 0.9;
    }
    return [pos, drifts];
  }, [leafCount]);

  // Wind-swaying instanced grass material
  const grassMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#3B6E4C',
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide
    });
    const windUniform = windTimeRef.current;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windUniform;
      shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float swayHeight = clamp(position.y, 0.0, 1.0);
        transformed.x += sin(uWindTime * 2.1 + position.z * 2.0) * 0.09 * swayHeight;
        transformed.z += cos(uWindTime * 1.6 + position.x * 2.0) * 0.06 * swayHeight;
        `
      );
    };
    return mat;
  }, []);

  // Populate InstancedMesh matrices cleanly
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (grassRef.current) {
      grassTransforms.forEach((g, idx) => {
        dummy.position.set(g.x, g.y + 0.28 * g.scale, g.z);
        dummy.rotation.set(0, g.rotY, 0);
        dummy.scale.set(g.scale, g.scale, g.scale);
        dummy.updateMatrix();
        grassRef.current.setMatrixAt(idx, dummy.matrix);
      });
      grassRef.current.instanceMatrix.needsUpdate = true;
    }

    if (distantTrunksRef.current && distantCrownsRef.current) {
      distantTrees.forEach((t, idx) => {
        dummy.position.set(t.x, 2.2 * t.scale, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.updateMatrix();
        distantTrunksRef.current.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(t.x, 5.4 * t.scale, t.z);
        dummy.updateMatrix();
        distantCrownsRef.current.setMatrixAt(idx, dummy.matrix);
      });
      distantTrunksRef.current.instanceMatrix.needsUpdate = true;
      distantCrownsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (pebblesRef.current) {
      pebbles.forEach((p, idx) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.sx, p.sy, p.sz);
        dummy.updateMatrix();
        pebblesRef.current.setMatrixAt(idx, dummy.matrix);
      });
      pebblesRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [grassTransforms, distantTrees, pebbles]);

  useEffect(() => {
    return () => {
      grassMaterial.dispose();
    };
  }, [grassMaterial]);

  useFrame((state, rawDelta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    const delta = Math.min(rawDelta, 0.05);

    if (graphics.foliageAnimation) {
      windTimeRef.current.value = state.clock.elapsedTime;
    }

    if (leavesRef.current && leafCount > 0) {
      const arr = leavesRef.current.geometry.attributes.position.array;
      const t = state.clock.elapsedTime;
      for (let i = 0; i < leafCount; i++) {
        arr[i * 3] += (leafDrifts[i * 3] + Math.sin(t + i) * 0.25) * delta;
        arr[i * 3 + 1] += leafDrifts[i * 3 + 1] * delta;
        arr[i * 3 + 2] += leafDrifts[i * 3 + 2] * delta;
        if (arr[i * 3 + 1] < 0.2) {
          arr[i * 3 + 1] = 13.5;
          arr[i * 3] = (seeded(i * 6 + 1) - 0.5) * 58;
          arr[i * 3 + 2] = -30 + seeded(i * 6 + 3) * 56;
        }
      }
      leavesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Instanced Wind-Swaying Grass Tufts */}
      {grassCount > 0 && (
        <instancedMesh
          ref={grassRef}
          args={[undefined, undefined, grassCount]}
          material={grassMaterial}
          receiveShadow
        >
          <coneGeometry args={[0.28, 0.65, 5]} />
        </instancedMesh>
      )}

      {/* Instanced Distant Woodland Trunks */}
      {distantTreeCount > 0 && (
        <instancedMesh
          ref={distantTrunksRef}
          args={[undefined, undefined, distantTreeCount]}
          castShadow={graphics.shadows}
          receiveShadow
        >
          <cylinderGeometry args={[0.32, 0.52, 4.4, 6]} />
          <meshStandardMaterial {...woodProps} color="#8D6E52" />
        </instancedMesh>
      )}

      {/* Instanced Distant Woodland Crowns */}
      {distantTreeCount > 0 && (
        <instancedMesh
          ref={distantCrownsRef}
          args={[undefined, undefined, distantTreeCount]}
          castShadow={graphics.shadows}
          receiveShadow
        >
          <coneGeometry args={[2.7, 5.4, 7]} />
          <meshStandardMaterial color="#214E3A" roughness={0.86} metalness={0.02} />
        </instancedMesh>
      )}

      {/* Instanced Forest Rocks & Pebbles */}
      {pebbles.length > 0 && (
        <instancedMesh
          ref={pebblesRef}
          args={[undefined, undefined, pebbles.length]}
          receiveShadow
        >
          <dodecahedronGeometry args={[0.8, 0]} />
          <meshStandardMaterial {...stoneProps} color="#7A8699" />
        </instancedMesh>
      )}

      {/* Falling Forest Leaves */}
      {leafCount > 0 && (
        <points ref={leavesRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[leafPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            size={0.18}
            color="#A3B18A"
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </points>
      )}
    </group>
  );
}
