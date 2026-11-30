import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';

/**
 * AERVYN: Echoes of Time - Reusable Temporal Hazard Field
 * Dynamic ground anomaly with telegraph phase, active damage surge,
 * and susceptibility to Temporal Slow and Time Freeze abilities.
 */
export default function TemporalHazardField({
  position = [0, 0, 0],
  radius = 3.5,
  damage = 14,
  pulseInterval = 4.0
}) {
  const meshRef = useRef();
  const warningRingRef = useRef();

  const [phase, setPhase] = useState('dormant'); // dormant -> warning -> active
  const timerRef = useRef(0);
  const lastDamageRef = useRef(0);
  const isSlowedRef = useRef(false);
  const isFrozenRef = useRef(false);

  // Listen to abilities that affect hazards
  useEffect(() => {
    const handleSlow = (e) => {
      const { position: pPos, radius: pRad, duration } = e.detail;
      const dist = Math.hypot(pPos[0] - position[0], pPos[2] - position[2]);
      if (dist <= pRad) {
        isSlowedRef.current = true;
        setTimeout(() => {
          isSlowedRef.current = false;
        }, (duration || 5.5) * 1000);
      }
    };

    const handleFreeze = (e) => {
      const { position: pPos, radius: pRad, duration } = e.detail;
      const dist = Math.hypot(pPos[0] - position[0], pPos[2] - position[2]);
      if (dist <= pRad) {
        isFrozenRef.current = true;
        setTimeout(() => {
          isFrozenRef.current = false;
        }, (duration || 4.0) * 1000);
      }
    };

    window.addEventListener('aervyn:ability-temporal-slow', handleSlow);
    window.addEventListener('aervyn:ability-time-freeze', handleFreeze);

    return () => {
      window.removeEventListener('aervyn:ability-temporal-slow', handleSlow);
      window.removeEventListener('aervyn:ability-time-freeze', handleFreeze);
    };
  }, [position]);

  useFrame((state, delta) => {
    if (isFrozenRef.current) return;

    const timeScale = isSlowedRef.current ? 0.35 : 1.0;
    timerRef.current += delta * timeScale;

    const cycleTime = timerRef.current % pulseInterval;

    if (cycleTime < pulseInterval * 0.5) {
      if (phase !== 'dormant') setPhase('dormant');
    } else if (cycleTime < pulseInterval * 0.75) {
      if (phase !== 'warning') setPhase('warning');
    } else {
      if (phase !== 'active') setPhase('active');

      // Check player proximity damage
      const playerPos = GameState.state.player.position || [0, 0, 0];
      const dist = Math.hypot(playerPos[0] - position[0], playerPos[2] - position[2]);

      if (dist <= radius && playerPos[1] < 1.5) {
        const now = performance.now();
        if (now - lastDamageRef.current > 800) {
          lastDamageRef.current = now;
          AudioSystem.playPlayerHurt?.();
          GameState.damagePlayer(damage);
        }
      }
    }

    if (meshRef.current) {
      meshRef.current.rotation.z += delta * (phase === 'active' ? 3.0 : 0.8) * timeScale;
    }
  });

  const color = phase === 'active' ? '#EF4444' : phase === 'warning' ? '#F5B942' : '#7047FF';
  const emissiveIntensity = phase === 'active' ? 3.5 : phase === 'warning' ? 2.0 : 0.8;

  return (
    <group position={position}>
      {/* Ground Anomaly Disc */}
      <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.3, radius, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={phase === 'active' ? 0.75 : phase === 'warning' ? 0.45 : 0.25}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Warning Perimeter Ring */}
      {phase === 'warning' && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <ringGeometry args={[radius * 0.95, radius, 32]} />
          <meshBasicMaterial color="#EF4444" transparent opacity={0.8} />
        </mesh>
      )}

      {/* Dynamic Hazard Light */}
      <pointLight
        color={color}
        intensity={phase === 'active' ? 14 : 4}
        distance={radius * 2}
        position={[0, 0.6, 0]}
      />
    </group>
  );
}
