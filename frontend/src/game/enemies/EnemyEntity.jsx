import { useRef, useState, useEffect, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ENEMY_TYPES } from './EnemyDefinitions';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import CombatManager from '../combat/CombatManager';

/**
 * AERVYN: Echoes of Time - Reusable 3D Enemy Entity
 * Modular AI State Machine: IDLE -> PATROL -> ALERT -> CHASE -> TELEGRAPH -> ATTACK -> STAGGER -> DEAD
 * Procedural geometry, spatial hit reactions, floating HP billboard, and temporal ability responsiveness.
 */
export default function EnemyEntity({
  id,
  type = 'temporal_guardian',
  initialPosition = [0, 0, 0],
  patrolRadius = 5.0,
  onDefeated
}) {
  const config = ENEMY_TYPES[type] || ENEMY_TYPES.temporal_guardian;

  const enemyRef = useRef();
  const hpBarFillRef = useRef();
  const meshGroupRef = useRef();

  const [currentHp, setCurrentHp] = useState(config.maxHealth);
  const [aiState, setAiState] = useState('idle');
  const [isHitFlashing, setIsHitFlashing] = useState(false);
  const [isTelegraphing, setIsTelegraphing] = useState(false);
  const [isDead, setIsDead] = useState(false);

  // Refs synced immediately to prevent StrictMode or simultaneous-hit double kills
  const currentHpRef = useRef(config.maxHealth);
  const isDeadRef = useRef(false);
  const armorBrokenRef = useRef((config.armorMitigation || 0) <= 0);

  // AI Timers & Modifiers
  const cooldownRef = useRef(0);
  const telegraphTimerRef = useRef(0);
  const staggerTimerRef = useRef(0);
  const slowTimerRef = useRef(0);
  const freezeTimerRef = useRef(0);
  const spawnOriginRef = useRef(new THREE.Vector3(...initialPosition));
  const currentPosRef = useRef(new THREE.Vector3(...initialPosition));
  const patrolTargetRef = useRef(new THREE.Vector3(...initialPosition));
  const patrolWaitRef = useRef(0);

  // Apply Damage with Armor Mitigation, Heavy Armor Break, Stagger and Floater
  const applyDamage = useCallback((rawAmount, knockback = 2.0, breaksArmor = false) => {
    if (isDeadRef.current) return;

    let effectiveDamage = rawAmount;
    if (!armorBrokenRef.current && (config.armorMitigation || 0) > 0) {
      if (breaksArmor) {
        armorBrokenRef.current = true;
        effectiveDamage = Math.round(rawAmount * 1.25);
        CombatManager.spawnDamageFloater(
          [currentPosRef.current.x, currentPosRef.current.y + 2.3, currentPosRef.current.z],
          'ARMOR SHATTERED!',
          '#F5B942'
        );
      } else {
        effectiveDamage = Math.max(4, Math.round(rawAmount * (1 - config.armorMitigation)));
      }
    }

    const next = Math.max(0, currentHpRef.current - effectiveDamage);
    currentHpRef.current = next;
    setCurrentHp(next);

    // Hit Flash feedback
    setIsHitFlashing(true);
    setTimeout(() => setIsHitFlashing(false), 140);

    // Audio & Floater
    AudioSystem.playEnemyHurt();
    CombatManager.spawnDamageFloater(
      [currentPosRef.current.x, currentPosRef.current.y + 1.8, currentPosRef.current.z],
      effectiveDamage,
      breaksArmor || effectiveDamage > 28 ? '#F5B942' : '#00D9FF'
    );

    // Knockback away from player
    const playerPos = GameState.state.player.position || [0, 0, 0];
    const dirX = currentPosRef.current.x - playerPos[0];
    const dirZ = currentPosRef.current.z - playerPos[2];
    const len = Math.sqrt(dirX * dirX + dirZ * dirZ) || 1;
    currentPosRef.current.x += (dirX / len) * knockback * 0.4;
    currentPosRef.current.z += (dirZ / len) * knockback * 0.4;

    // Stagger (extended on Heavy Armor Break)
    staggerTimerRef.current = breaksArmor ? 0.85 : 0.45;
    setAiState('stagger');

    if (next <= 0) {
      isDeadRef.current = true;
      setIsDead(true);
      setAiState('dead');
      AudioSystem.playEnemyDefeat?.();
      GameState.recordEnemyDefeated(1);
      setTimeout(() => {
        if (onDefeated) onDefeated(id);
      }, 600);
    }
  }, [config.armorMitigation, id, onDefeated]);

  // Subscribe to Combat and Ability Events
  useEffect(() => {
    // 1. Player Basic & Heavy Chrono Strike Hit Check
    const handlePlayerAttack = (e) => {
      if (isDead || !enemyRef.current) return;
      const attack = e.detail;
      const enemyPos = enemyRef.current.position;
      const dist = enemyPos.distanceTo(new THREE.Vector3(...attack.position));

      if (dist <= (attack.range || 3.4)) {
        applyDamage(attack.damage || 22, attack.knockback || 2.5, Boolean(attack.breaksArmor));
      }
    };

    // 2. Ability: Time Pulse AoE
    const handleTimePulse = (e) => {
      if (isDead || !enemyRef.current) return;
      const { position, radius, damage } = e.detail;
      const enemyPos = enemyRef.current.position;
      const dist = enemyPos.distanceTo(new THREE.Vector3(...position));

      if (dist <= radius) {
        applyDamage(damage || 28, 4.0);
      }
    };

    // 3. Ability: Temporal Slow
    const handleTemporalSlow = (e) => {
      if (isDead || !enemyRef.current) return;
      const { position, radius, duration } = e.detail;
      const enemyPos = enemyRef.current.position;
      const dist = enemyPos.distanceTo(new THREE.Vector3(...position));

      if (dist <= radius) {
        slowTimerRef.current = duration || 5.5;
      }
    };

    // 4. Ability: Time Freeze
    const handleTimeFreeze = (e) => {
      if (isDead || !enemyRef.current) return;
      const { position, radius, duration } = e.detail;
      const enemyPos = enemyRef.current.position;
      const dist = enemyPos.distanceTo(new THREE.Vector3(...position));

      if (dist <= radius) {
        freezeTimerRef.current = duration || 4.0;
      }
    };

    window.addEventListener('aervyn:combat-attack', handlePlayerAttack);
    window.addEventListener('aervyn:ability-time-pulse', handleTimePulse);
    window.addEventListener('aervyn:ability-temporal-slow', handleTemporalSlow);
    window.addEventListener('aervyn:ability-time-freeze', handleTimeFreeze);

    return () => {
      window.removeEventListener('aervyn:combat-attack', handlePlayerAttack);
      window.removeEventListener('aervyn:ability-time-pulse', handleTimePulse);
      window.removeEventListener('aervyn:ability-temporal-slow', handleTemporalSlow);
      window.removeEventListener('aervyn:ability-time-freeze', handleTimeFreeze);
    };
  }, [isDead, applyDamage]);

  // AI & Locomotion Frame Loop
  useFrame((state, delta) => {
    if (!enemyRef.current || isDead) return;
    if (GameState.getState().currentScene !== 'playing') return;

    const time = state.clock.elapsedTime;
    const playerPos = GameState.state.player.position || [0, 0, 0];
    const enemyPos = enemyRef.current.position;

    // Countdown Status Effects
    if (freezeTimerRef.current > 0) {
      freezeTimerRef.current -= delta;
      return; // Completely frozen in temporal stasis
    }

    if (slowTimerRef.current > 0) {
      slowTimerRef.current -= delta;
    }

    if (cooldownRef.current > 0) {
      cooldownRef.current -= delta;
    }

    // Stagger Recovery
    if (staggerTimerRef.current > 0) {
      staggerTimerRef.current -= delta;
      if (staggerTimerRef.current <= 0 && aiState === 'stagger') {
        setAiState('chase');
      }
      return;
    }

    const distToPlayer = Math.hypot(playerPos[0] - enemyPos.x, playerPos[2] - enemyPos.z);
    const speedMult = slowTimerRef.current > 0 ? 0.35 : 1.0;
    const effectiveSpeed = config.speed * speedMult;

    // 1. Telegraph Attack State
    if (isTelegraphing) {
      telegraphTimerRef.current -= delta;
      // Look at player during windup
      const targetAngle = Math.atan2(playerPos[0] - enemyPos.x, playerPos[2] - enemyPos.z);
      enemyRef.current.rotation.y = targetAngle;

      if (telegraphTimerRef.current <= 0) {
        setIsTelegraphing(false);
        // Execute attack hit if still within range
        if (distToPlayer <= config.attackRadius * 1.25) {
          GameState.damagePlayer(config.damage);
        }
        cooldownRef.current = config.attackCooldown;
        setAiState(distToPlayer <= config.aggroRadius ? 'chase' : 'idle');
      }
      return;
    }

    // 2. Proximity Combat Triggers (agile skirmishers lunge quickly with shorter windup)
    if (distToPlayer <= config.attackRadius) {
      if (cooldownRef.current <= 0) {
        setIsTelegraphing(true);
        telegraphTimerRef.current = config.meshType === 'agile_skirmisher' ? 0.26 : 0.42;
        setAiState('telegraph');
        AudioSystem.playEnemyAttack();
      } else {
        // Face player while waiting for cooldown
        const targetAngle = Math.atan2(playerPos[0] - enemyPos.x, playerPos[2] - enemyPos.z);
        enemyRef.current.rotation.y = targetAngle;
      }
    } else if (distToPlayer <= config.aggroRadius) {
      // 3. Chase Player
      setAiState('chase');
      const targetAngle = Math.atan2(playerPos[0] - enemyPos.x, playerPos[2] - enemyPos.z);
      enemyRef.current.rotation.y = targetAngle;

      const dirX = Math.sin(targetAngle);
      const dirZ = Math.cos(targetAngle);

      currentPosRef.current.x += dirX * effectiveSpeed * delta;
      currentPosRef.current.z += dirZ * effectiveSpeed * delta;
    } else {
      // 4. Idle / Patrol Waypoints
      if (patrolWaitRef.current > 0) {
        patrolWaitRef.current -= delta;
        setAiState('idle');
      } else {
        setAiState('patrol');
        const distToTarget = Math.hypot(
          patrolTargetRef.current.x - enemyPos.x,
          patrolTargetRef.current.z - enemyPos.z
        );

        if (distToTarget < 0.6) {
          // Pick new patrol waypoint within radius
          patrolWaitRef.current = 1.5 + Math.random() * 2.0;
          const angle = Math.random() * Math.PI * 2;
          const dist = Math.random() * patrolRadius;
          patrolTargetRef.current.set(
            spawnOriginRef.current.x + Math.sin(angle) * dist,
            spawnOriginRef.current.y,
            spawnOriginRef.current.z + Math.cos(angle) * dist
          );
        } else {
          const pAngle = Math.atan2(
            patrolTargetRef.current.x - enemyPos.x,
            patrolTargetRef.current.z - enemyPos.z
          );
          enemyRef.current.rotation.y = pAngle;
          currentPosRef.current.x += Math.sin(pAngle) * (effectiveSpeed * 0.5) * delta;
          currentPosRef.current.z += Math.cos(pAngle) * (effectiveSpeed * 0.5) * delta;
        }
      }
    }

    // Apply Position
    enemyRef.current.position.x = currentPosRef.current.x;
    enemyRef.current.position.z = currentPosRef.current.z;

    // Floating/breathing idle animation
    if (meshGroupRef.current) {
      meshGroupRef.current.position.y = 0.1 + Math.sin(time * 2.5) * 0.05;
    }

    // Update HP Billboard scale
    if (hpBarFillRef.current) {
      const ratio = currentHp / config.maxHealth;
      hpBarFillRef.current.scale.x = Math.max(0.001, ratio);
      hpBarFillRef.current.position.x = -(1 - ratio) * 0.4;
    }
  });

  if (isDead) {
    return null;
  }

  const primaryMatColor = isHitFlashing ? '#FFFFFF' : config.primaryColor;
  const emissiveColor = isHitFlashing ? '#FFFFFF' : config.emissiveColor;

  return (
    <group ref={enemyRef} position={initialPosition} scale={config.scale}>
      {/* --- FLOATING BILLBOARD HEALTH BAR --- */}
      <group position={[0, 2.3, 0]}>
        {/* Background Track */}
        <mesh>
          <planeGeometry args={[0.84, 0.1]} />
          <meshBasicMaterial color="#0A0F1D" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
        {/* Health Fill */}
        <mesh ref={hpBarFillRef} position={[0, 0, 0.01]}>
          <planeGeometry args={[0.8, 0.08]} />
          <meshBasicMaterial color={config.emissiveColor} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* --- TELEGRAPH DANGER CIRCLE ON GROUND --- */}
      {isTelegraphing && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[config.attackRadius * 0.8, config.attackRadius, 24]} />
          <meshBasicMaterial color="#EF4444" transparent opacity={0.65} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* --- BASE TEMPORAL AURA RING --- */}
      {!isDead && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.65, 16]} />
          <meshBasicMaterial
            color={emissiveColor}
            transparent
            opacity={0.35}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* --- ENEMY 3D PROCEDURAL MESH --- */}
      <group ref={meshGroupRef}>
        {/* Main Chassis / Torso */}
        <mesh position={[0, 1.1, 0]} castShadow>
          <boxGeometry args={[0.65, 0.7, 0.45]} />
          <meshStandardMaterial
            color={primaryMatColor}
            emissive={emissiveColor}
            emissiveIntensity={isHitFlashing ? 2.5 : 0.4}
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>

        {/* Temporal Eye / Visor Core */}
        <mesh position={[0, 1.25, 0.24]}>
          <boxGeometry args={[0.35, 0.12, 0.05]} />
          <meshStandardMaterial
            color={emissiveColor}
            emissive={emissiveColor}
            emissiveIntensity={2.5}
          />
        </mesh>

        {/* Head Unit */}
        <mesh position={[0, 1.62, 0]} castShadow>
          <sphereGeometry args={[0.22, 12, 12]} />
          <meshStandardMaterial color="#090E17" metalness={0.8} roughness={0.2} />
        </mesh>

        {/* Left Arm / Weapon Pod */}
        <mesh position={[-0.48, 1.05, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.6, 8]} />
          <meshStandardMaterial color={primaryMatColor} metalness={0.8} />
        </mesh>

        {/* Right Arm / Weapon Blade */}
        <mesh position={[0.48, 1.05, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.6, 8]} />
          <meshStandardMaterial color={primaryMatColor} metalness={0.8} />
        </mesh>

        {/* Ambient Glow */}
        <pointLight color={emissiveColor} intensity={4} distance={4} position={[0, 1.2, 0]} />
      </group>
    </group>
  );
}
