import { useRef, useState, useEffect, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CapsuleCollider, useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import { ENEMY_TYPES } from './EnemyDefinitions';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import CombatManager from '../combat/CombatManager';
import ProductionModel from '../assets/ProductionModel';
import { EntityAnimationDriver } from '../characters/CharacterAnimationMixer';
import { usePBRMaterialProps } from '../materials/PBRMaterialLibrary';
import {
  resolveEnemyStep,
  detectEntityGroundY,
  resolveEntityContainmentBounds
} from './EnemyCollisionHelper';

/**
 * AERVYN: Echoes of Time - Reusable 3D Enemy Entity
 * Modular AI State Machine: IDLE -> PATROL -> ALERT -> CHASE -> TELEGRAPH -> ATTACK -> STAGGER -> DEAD
 * Supports production GLB/Draco models with EntityAnimationDriver (`idle`, `patrol`, `chase`, `attack`, `hit`, `death`)
 * plus distinct archetype fallback silhouettes and kinematic Rapier + CollisionSystem bounds.
 */
export default function EnemyEntity({
  id,
  type = 'temporal_guardian',
  initialPosition = [0, 0, 0],
  patrolRadius = 5.0,
  bounds = null,
  modelUrl = null,
  onDefeated
}) {
  const config = ENEMY_TYPES[type] || ENEMY_TYPES.temporal_guardian;
  const { world, rapier } = useRapier();
  const metalMat = usePBRMaterialProps('weatheredMetal', [1, 1]);

  const enemyBodyRef = useRef();
  const enemyRef = useRef();
  const hpBarFillRef = useRef();
  const meshGroupRef = useRef();
  const externalDriverRef = useRef(null);
  const aiStateRef = useRef('idle');

  const scaleFactor = Math.max(0.85, config.scale?.[0] || 1.0);
  const collisionRadius = 0.52 * scaleFactor;
  const containmentBounds = resolveEntityContainmentBounds(initialPosition, bounds);

  const [currentHp, setCurrentHp] = useState(config.maxHealth);
  const [aiState, setAiState] = useState('idle');
  const [isHitFlashing, setIsHitFlashing] = useState(false);
  const [isTelegraphing, setIsTelegraphing] = useState(false);
  const [isDead, setIsDead] = useState(false);

  const handleModelReady = useCallback((clonedScene, clips) => {
    if (externalDriverRef.current) {
      externalDriverRef.current.dispose();
    }
    if (clonedScene && Array.isArray(clips) && clips.length > 0) {
      externalDriverRef.current = new EntityAnimationDriver(clonedScene, clips);
    }
  }, []);

  useEffect(() => {
    aiStateRef.current = aiState;
  }, [aiState]);

  useEffect(() => {
    return () => {
      if (externalDriverRef.current) {
        externalDriverRef.current.dispose();
        externalDriverRef.current = null;
      }
    };
  }, []);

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

    // Collision-safe Knockback away from player
    const playerPos = GameState.state.player.position || [0, 0, 0];
    const dirX = currentPosRef.current.x - playerPos[0];
    const dirZ = currentPosRef.current.z - playerPos[2];
    const len = Math.sqrt(dirX * dirX + dirZ * dirZ) || 1;
    const knocked = resolveEnemyStep({
      currX: currentPosRef.current.x,
      currZ: currentPosRef.current.z,
      deltaX: (dirX / len) * knockback * 0.4,
      deltaZ: (dirZ / len) * knockback * 0.4,
      radius: collisionRadius,
      y: currentPosRef.current.y,
      playerPos,
      minPlayerSeparation: 1.0,
      bounds: containmentBounds,
      respectPlayerStandoff: false
    });
    currentPosRef.current.x = knocked.x;
    currentPosRef.current.z = knocked.z;
    if (enemyBodyRef.current) {
      enemyBodyRef.current.setNextKinematicTranslation({
        x: knocked.x,
        y: currentPosRef.current.y,
        z: knocked.z
      });
    }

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
  }, [config.armorMitigation, id, onDefeated, collisionRadius, containmentBounds]);

  // Subscribe to Combat and Ability Events
  useEffect(() => {
    // 1. Player Basic & Heavy Chrono Strike Hit Check
    const handlePlayerAttack = (e) => {
      if (isDead) return;
      const attack = e.detail;
      const dist = Math.hypot(
        currentPosRef.current.x - attack.position[0],
        currentPosRef.current.z - attack.position[2]
      );

      if (dist <= (attack.range || 3.4)) {
        applyDamage(attack.damage || 22, attack.knockback || 2.5, Boolean(attack.breaksArmor));
      }
    };

    // 2. Ability: Time Pulse AoE
    const handleTimePulse = (e) => {
      if (isDead) return;
      const { position, radius, damage } = e.detail;
      const dist = Math.hypot(
        currentPosRef.current.x - position[0],
        currentPosRef.current.z - position[2]
      );

      if (dist <= radius) {
        applyDamage(damage || 28, 4.0);
      }
    };

    // 3. Ability: Temporal Slow
    const handleTemporalSlow = (e) => {
      if (isDead) return;
      const { position, radius, duration } = e.detail;
      const dist = Math.hypot(
        currentPosRef.current.x - position[0],
        currentPosRef.current.z - position[2]
      );

      if (dist <= radius) {
        slowTimerRef.current = duration || 5.5;
      }
    };

    // 4. Ability: Time Freeze
    const handleTimeFreeze = (e) => {
      if (isDead) return;
      const { position, radius, duration } = e.detail;
      const dist = Math.hypot(
        currentPosRef.current.x - position[0],
        currentPosRef.current.z - position[2]
      );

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

  // AI & Collision-Aware Locomotion Frame Loop
  useFrame((state, rawDelta) => {
    if (!enemyRef.current || isDead) return;
    if (GameState.getState().currentScene !== 'playing') return;

    const delta = Math.min(rawDelta, 0.05);
    const time = state.clock.elapsedTime;
    const playerPos = GameState.state.player.position || [0, 0, 0];
    const currX = currentPosRef.current.x;
    const currY = currentPosRef.current.y;
    const currZ = currentPosRef.current.z;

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

    const distToPlayer = Math.hypot(playerPos[0] - currX, playerPos[2] - currZ);
    const speedMult = slowTimerRef.current > 0 ? 0.35 : 1.0;
    const effectiveSpeed = config.speed * speedMult;
    const rapierCtx = { world, rapier, selfBody: enemyBodyRef.current };
    const playerStopDist = Math.max(1.15, Math.min(config.attackRadius * 0.78, 1.55));

    // 1. Telegraph Attack State
    if (isTelegraphing) {
      telegraphTimerRef.current -= delta;
      const targetAngle = Math.atan2(playerPos[0] - currX, playerPos[2] - currZ);
      enemyRef.current.rotation.y = targetAngle;

      if (telegraphTimerRef.current <= 0) {
        setIsTelegraphing(false);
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
        const targetAngle = Math.atan2(playerPos[0] - currX, playerPos[2] - currZ);
        enemyRef.current.rotation.y = targetAngle;
      }
    } else if (distToPlayer <= config.aggroRadius) {
      // 3. Chase Player smoothly along collision-resolved path (stops before pushing player capsule)
      setAiState('chase');
      const targetAngle = Math.atan2(playerPos[0] - currX, playerPos[2] - currZ);
      enemyRef.current.rotation.y = targetAngle;

      const step = resolveEnemyStep({
        currX,
        currZ,
        deltaX: Math.sin(targetAngle) * effectiveSpeed * delta,
        deltaZ: Math.cos(targetAngle) * effectiveSpeed * delta,
        radius: collisionRadius,
        y: currY,
        playerPos,
        minPlayerSeparation: playerStopDist,
        bounds: containmentBounds,
        rapierCtx,
        respectPlayerStandoff: true
      });
      currentPosRef.current.x = step.x;
      currentPosRef.current.z = step.z;
    } else {
      // 4. Idle / Patrol Waypoints inside valid collision bounds
      if (patrolWaitRef.current > 0) {
        patrolWaitRef.current -= delta;
        setAiState('idle');
      } else {
        setAiState('patrol');
        const distToTarget = Math.hypot(
          patrolTargetRef.current.x - currX,
          patrolTargetRef.current.z - currZ
        );

        if (distToTarget < 0.6) {
          patrolWaitRef.current = 1.5 + Math.random() * 2.0;
          const angle = Math.random() * Math.PI * 2;
          const dist = Math.random() * patrolRadius;
          const safeTarget = resolveEnemyStep({
            currX: spawnOriginRef.current.x,
            currZ: spawnOriginRef.current.z,
            deltaX: Math.sin(angle) * dist,
            deltaZ: Math.cos(angle) * dist,
            radius: collisionRadius,
            y: spawnOriginRef.current.y,
            bounds: containmentBounds,
            respectPlayerStandoff: false
          });
          patrolTargetRef.current.set(safeTarget.x, spawnOriginRef.current.y, safeTarget.z);
        } else {
          const pAngle = Math.atan2(
            patrolTargetRef.current.x - currX,
            patrolTargetRef.current.z - currZ
          );
          enemyRef.current.rotation.y = pAngle;
          const step = resolveEnemyStep({
            currX,
            currZ,
            deltaX: Math.sin(pAngle) * (effectiveSpeed * 0.5) * delta,
            deltaZ: Math.cos(pAngle) * (effectiveSpeed * 0.5) * delta,
            radius: collisionRadius,
            y: currY,
            playerPos,
            minPlayerSeparation: playerStopDist,
            bounds: containmentBounds,
            rapierCtx,
            respectPlayerStandoff: true
          });
          // If blocked against obstacle, pick a fresh patrol target on next cycle
          if (Math.hypot(step.x - currX, step.z - currZ) < 0.002) {
            patrolWaitRef.current = 0.8;
            patrolTargetRef.current.set(currX, currY, currZ);
          } else {
            currentPosRef.current.x = step.x;
            currentPosRef.current.z = step.z;
          }
        }
      }
    }

    // Track ground height smoothly without sudden teleporting
    const groundY = detectEntityGroundY(
      rapierCtx,
      currentPosRef.current.x,
      currentPosRef.current.y,
      currentPosRef.current.z
    );
    currentPosRef.current.y = THREE.MathUtils.lerp(currentPosRef.current.y, groundY, Math.min(1, delta * 12));

    // Apply Kinematic RigidBody Pose
    if (enemyBodyRef.current) {
      enemyBodyRef.current.setNextKinematicTranslation({
        x: currentPosRef.current.x,
        y: currentPosRef.current.y,
        z: currentPosRef.current.z
      });
    } else {
      enemyRef.current.position.set(
        currentPosRef.current.x,
        currentPosRef.current.y,
        currentPosRef.current.z
      );
    }

    // Drive External GLB AnimationMixer if present
    if (externalDriverRef.current && externalDriverRef.current.hasActions()) {
      const mappedState = isDead
        ? 'death'
        : isHitFlashing || staggerTimerRef.current > 0
        ? 'hit'
        : isTelegraphing
        ? 'attack'
        : aiStateRef.current;
      externalDriverRef.current.update(delta, mappedState);
    }

    // Floating/breathing idle animation (with distinct lunge lean when telegraphing)
    if (meshGroupRef.current) {
      meshGroupRef.current.position.y = 0.1 + Math.sin(time * 2.5) * 0.05;
      meshGroupRef.current.rotation.x = isTelegraphing ? -0.18 : 0;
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
  const meshType = config.meshType || 'humanoid_sentinel';

  const proceduralEnemyFallback = (
    <>
      {/* Main Chassis / Torso (Distinct silhouette per enemy archetype) */}
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry
          args={
            meshType === 'heavy_golem' || meshType === 'heavy_warden'
              ? [0.92, 0.85, 0.58]
              : meshType === 'hover_drone'
              ? [0.52, 0.36, 0.52]
              : [0.65, 0.7, 0.45]
          }
        />
        <meshStandardMaterial
          {...metalMat}
          color={primaryMatColor}
          emissive={emissiveColor}
          emissiveIntensity={isHitFlashing ? 2.5 : 0.42}
          metalness={0.75}
          roughness={0.3}
        />
      </mesh>

      {/* Distinct Archetype Pauldrons / Rotor Ring / Crest */}
      {(meshType === 'heavy_golem' || meshType === 'heavy_warden') && (
        <>
          <mesh position={[-0.58, 1.38, 0]} castShadow>
            <boxGeometry args={[0.35, 0.35, 0.48]} />
            <meshStandardMaterial {...metalMat} color="#1E293B" />
          </mesh>
          <mesh position={[0.58, 1.38, 0]} castShadow>
            <boxGeometry args={[0.35, 0.35, 0.48]} />
            <meshStandardMaterial {...metalMat} color="#1E293B" />
          </mesh>
        </>
      )}
      {meshType === 'agile_skirmisher' && (
        <>
          <mesh position={[-0.2, 1.78, -0.05]} rotation={[0, 0, 0.35]} castShadow>
            <coneGeometry args={[0.07, 0.32, 6]} />
            <meshStandardMaterial color={emissiveColor} emissive={emissiveColor} emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[0.2, 1.78, -0.05]} rotation={[0, 0, -0.35]} castShadow>
            <coneGeometry args={[0.07, 0.32, 6]} />
            <meshStandardMaterial color={emissiveColor} emissive={emissiveColor} emissiveIntensity={1.6} />
          </mesh>
        </>
      )}
      {meshType === 'hover_drone' && (
        <mesh position={[0, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.55, 0.045, 8, 24]} />
          <meshStandardMaterial color={emissiveColor} emissive={emissiveColor} emissiveIntensity={1.4} />
        </mesh>
      )}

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
      {meshType !== 'hover_drone' && (
        <mesh position={[0, 1.62, 0]} castShadow>
          <sphereGeometry args={[0.22, 12, 12]} />
          <meshStandardMaterial {...metalMat} color="#090E17" metalness={0.82} roughness={0.22} />
        </mesh>
      )}

      {/* Left Arm / Weapon Pod */}
      <mesh position={[-0.48, 1.05, meshType === 'agile_skirmisher' ? 0.12 : 0]} castShadow>
        <cylinderGeometry
          args={meshType === 'agile_skirmisher' ? [0.05, 0.02, 0.82, 8] : [0.08, 0.08, 0.6, 8]}
        />
        <meshStandardMaterial {...metalMat} color={primaryMatColor} metalness={0.8} />
      </mesh>

      {/* Right Arm / Weapon Blade */}
      <mesh position={[0.48, 1.05, meshType === 'agile_skirmisher' ? 0.12 : 0]} castShadow>
        <cylinderGeometry
          args={meshType === 'agile_skirmisher' ? [0.05, 0.02, 0.82, 8] : [0.08, 0.08, 0.6, 8]}
        />
        <meshStandardMaterial {...metalMat} color={primaryMatColor} metalness={0.8} />
      </mesh>

      {/* Ambient Glow */}
      <pointLight color={emissiveColor} intensity={4} distance={4} position={[0, 1.2, 0]} />
    </>
  );

  return (
    <RigidBody
      ref={enemyBodyRef}
      type="kinematicPosition"
      position={initialPosition}
      colliders={false}
    >
      <CapsuleCollider args={[0.45, 0.34 * scaleFactor]} position={[0, 0.85, 0]} friction={0.2} restitution={0} />
      <group ref={enemyRef} scale={config.scale}>
        {/* --- FLOATING BILLBOARD HEALTH BAR --- */}
        <group position={[0, 2.3, 0]}>
          <mesh>
            <planeGeometry args={[0.84, 0.1]} />
            <meshBasicMaterial color="#0A0F1D" transparent opacity={0.8} side={THREE.DoubleSide} />
          </mesh>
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

        {/* --- ENEMY 3D MODEL OR DISTINCT PROCEDURAL SILHOUETTE FALLBACK --- */}
        <group ref={meshGroupRef}>
          <ProductionModel
            assetKey={`enemy_${type}`}
            modelUrl={modelUrl}
            onModelReady={handleModelReady}
            fallback={proceduralEnemyFallback}
            lodDistance={75}
          />
        </group>
      </group>
    </RigidBody>
  );
}
