import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GameState from '../engine/GameState';
import useGraphicsSettings from '../engine/useGraphicsSettings';

const MAX_PARTICLES = 180;

const QUALITY_SCALE = {
  low: 0.35,
  medium: 0.65,
  high: 1.0,
  ultra: 1.25
};

function createParticlePool() {
  return Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: -999,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 0,
    life: 0.6,
    size: 0.1,
    gravity: -4.0,
    color: '#d8d0c0'
  }));
}

/**
 * Pooled Instanced 3D Gameplay VFX System
 * Renders event-driven particles triggered by real gameplay actions:
 * - Jump dust (`aervyn:vfx-jump`)
 * - Landing dust ring (`aervyn:vfx-land`)
 * - Footstep dust puffs (`aervyn:vfx-footstep`)
 * - Ancient Gate activation sparks (`aervyn:vfx-gate-open`)
 * - Artifact pickup magical glow (`aervyn:vfx-artifact`)
 * - Mission completion burst (`aervyn:vfx-mission-complete`)
 */
export default function GameplayVFX() {
  const meshRef = useRef();
  const graphics = useGraphicsSettings();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  // Pre-allocated particle pool initialized cleanly inside effect
  const poolRef = useRef(null);
  const cursorRef = useRef(0);

  useEffect(() => {
    if (poolRef.current === null) {
      poolRef.current = createParticlePool();
    }
    const scaleFactor = QUALITY_SCALE[graphics.effectsQuality] ?? 1.0;

    const spawnParticle = (opts) => {
      const pool = poolRef.current;
      if (!pool) return;
      const idx = cursorRef.current % MAX_PARTICLES;
      cursorRef.current = idx + 1;
      const p = pool[idx];
      p.active = true;
      p.x = opts.x;
      p.y = opts.y;
      p.z = opts.z;
      p.vx = opts.vx;
      p.vy = opts.vy;
      p.vz = opts.vz;
      p.age = 0;
      p.life = opts.life;
      p.size = opts.size;
      p.gravity = opts.gravity;
      p.color = opts.color;
    };

    const spawnBurst = (pos, count, config) => {
      const scaledCount = Math.max(2, Math.round(count * scaleFactor));
      const [px, py, pz] = pos || [0, 0, 0];
      for (let i = 0; i < scaledCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = config.minSpeed + Math.random() * (config.maxSpeed - config.minSpeed);
        const up = config.minUp + Math.random() * (config.maxUp - config.minUp);
        spawnParticle({
          x: px + (Math.random() - 0.5) * config.spread,
          y: py + Math.random() * 0.18,
          z: pz + (Math.random() - 0.5) * config.spread,
          vx: Math.cos(angle) * speed,
          vy: up,
          vz: Math.sin(angle) * speed,
          life: config.life * (0.75 + Math.random() * 0.5),
          size: config.size * (0.7 + Math.random() * 0.6),
          gravity: config.gravity,
          color: config.colors[i % config.colors.length]
        });
      }
    };

    const onJump = (e) => {
      spawnBurst(e.detail?.position, 14, {
        spread: 0.45,
        minSpeed: 1.0,
        maxSpeed: 2.6,
        minUp: 0.8,
        maxUp: 2.2,
        life: 0.55,
        size: 0.14,
        gravity: -2.2,
        colors: ['#d6cebe', '#bfb5a2', '#e5dfd3']
      });
    };

    const onLand = (e) => {
      const intensity = Math.min(2.0, Math.max(0.7, e.detail?.intensity || 1.0));
      spawnBurst(e.detail?.position, Math.round(22 * intensity), {
        spread: 0.55,
        minSpeed: 1.8 * intensity,
        maxSpeed: 3.8 * intensity,
        minUp: 0.5,
        maxUp: 1.8 * intensity,
        life: 0.65,
        size: 0.17,
        gravity: -2.6,
        colors: ['#d6cebe', '#b8ae9c', '#94d9ff']
      });
    };

    const onFootstep = (e) => {
      const sprinting = Boolean(e.detail?.isSprinting);
      spawnBurst(e.detail?.position, sprinting ? 6 : 3, {
        spread: 0.28,
        minSpeed: 0.4,
        maxSpeed: sprinting ? 1.4 : 0.8,
        minUp: 0.35,
        maxUp: sprinting ? 0.95 : 0.6,
        life: 0.38,
        size: sprinting ? 0.1 : 0.075,
        gravity: -1.4,
        colors: ['#cbc3b4', '#dfd8c8']
      });
    };

    const onGateOpen = (e) => {
      spawnBurst(e.detail?.position, 44, {
        spread: 1.8,
        minSpeed: 2.0,
        maxSpeed: 5.5,
        minUp: 1.5,
        maxUp: 5.2,
        life: 1.15,
        size: 0.2,
        gravity: -1.2,
        colors: ['#00D9FF', '#F5B942', '#e0f7ff']
      });
    };

    const onArtifact = (e) => {
      const accent = e.detail?.color || '#00D9FF';
      spawnBurst(e.detail?.position, 32, {
        spread: 0.6,
        minSpeed: 1.2,
        maxSpeed: 4.0,
        minUp: 2.0,
        maxUp: 4.8,
        life: 0.95,
        size: 0.16,
        gravity: -0.6,
        colors: [accent, '#F5B942', '#ffffff']
      });
    };

    const onMissionComplete = (e) => {
      spawnBurst(e.detail?.position, 56, {
        spread: 2.2,
        minSpeed: 2.5,
        maxSpeed: 6.5,
        minUp: 2.8,
        maxUp: 7.0,
        life: 1.5,
        size: 0.22,
        gravity: -0.4,
        colors: ['#F5B942', '#00D9FF', '#fef3c7']
      });
    };

    window.addEventListener('aervyn:vfx-jump', onJump);
    window.addEventListener('aervyn:vfx-land', onLand);
    window.addEventListener('aervyn:vfx-footstep', onFootstep);
    window.addEventListener('aervyn:vfx-gate-open', onGateOpen);
    window.addEventListener('aervyn:vfx-artifact', onArtifact);
    window.addEventListener('aervyn:vfx-mission-complete', onMissionComplete);

    return () => {
      window.removeEventListener('aervyn:vfx-jump', onJump);
      window.removeEventListener('aervyn:vfx-land', onLand);
      window.removeEventListener('aervyn:vfx-footstep', onFootstep);
      window.removeEventListener('aervyn:vfx-gate-open', onGateOpen);
      window.removeEventListener('aervyn:vfx-artifact', onArtifact);
      window.removeEventListener('aervyn:vfx-mission-complete', onMissionComplete);
    };
  }, [graphics.effectsQuality]);

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    const pool = poolRef.current;
    if (!mesh || !pool) return;
    if (GameState.getState().currentScene !== 'playing') return;

    const delta = Math.min(rawDelta, 0.05);

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = pool[i];
      if (!p.active) {
        dummy.position.set(0, -999, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      p.age += delta;
      if (p.age >= p.life) {
        p.active = false;
        dummy.position.set(0, -999, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      p.vy += p.gravity * delta;
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.z += p.vz * delta;

      const t = p.age / p.life;
      const scale = p.size * (1 - t * 0.82);

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.age * 2.5, p.age * 3.1, 0);
      dummy.scale.setScalar(Math.max(0.001, scale));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      colorObj.set(p.color);
      mesh.setColorAt(i, colorObj);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, MAX_PARTICLES]} frustumCulled={false}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        roughness={0.55}
        metalness={0.2}
        emissive="#1e293b"
        emissiveIntensity={0.25}
      />
    </instancedMesh>
  );
}
