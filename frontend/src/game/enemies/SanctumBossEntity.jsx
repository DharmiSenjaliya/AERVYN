import { useEffect, useRef, useState, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CapsuleCollider, useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import CombatManager from '../combat/CombatManager';
import GamepadManager from '../controls/GamepadManager';
import api from '../../services/api';
import ProductionModel from '../assets/ProductionModel';
import { EntityAnimationDriver } from '../characters/CharacterAnimationMixer';
import { usePBRMaterialProps } from '../materials/PBRMaterialLibrary';
import {
  resolveBossStep,
  detectEntityGroundY,
  computeBossKnockback
} from './EnemyCollisionHelper';

/**
 * Reusable Functional 3D Sanctum Boss Encounter (World 1 & World 2 Boss Fights).
 * Supports awakening proximity condition, radial shockwave slams, cleave telegraphs,
 * barrage waves, Phase II enrage, production GLB asset slots (`EntityAnimationDriver`),
 * Rapier kinematic collision, arena boundary clamp, ground detection, and bounded knockback.
 */
export default function SanctumBossEntity({
  bossId = 'w1_warden_boss',
  title = 'AETHELGARD WARDEN',
  subtitle = 'Keeper of the Lost Seal',
  worldId = 'world_1',
  position = [0, 0, -21],
  maxHealth = 180,
  xpReward = 350,
  rewardAbilityId = 'temporal_slow',
  activationRadius = 9.5,
  maxArenaRadius = 10.5,
  theme = 'gold', // 'gold' | 'quantum'
  modelUrl = null,
  unlockCondition = () => true,
  onDefeated = null
}) {
  const { world, rapier } = useRapier();
  const metalMat = usePBRMaterialProps('weatheredMetal', [1, 1]);
  const bossBodyRef = useRef();
  const bossRef = useRef();
  const haloRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const externalDriverRef = useRef(null);

  const [hp, setHp] = useState(maxHealth);
  const [activated, setActivated] = useState(false);
  const [defeated, setDefeated] = useState(() =>
    (GameState.getState().defeatedEncounters || []).includes(bossId)
  );
  const [telegraphMode, setTelegraphMode] = useState(null); // null | 'slam' | 'cleave'
  const [isVulnerable, setIsVulnerable] = useState(false);
  const [hurtFlash, setHurtFlash] = useState(false);

  const hpRef = useRef(maxHealth);
  const defeatedRef = useRef(defeated);
  const activatedRef = useRef(false);
  const vulnRef = useRef(false);
  const telegraphRef = useRef(null);
  const stateTimerRef = useRef(1.8);
  const cycleCountRef = useRef(0);
  const slowUntilRef = useRef(0);
  const freezeUntilRef = useRef(0);
  const posRef = useRef(new THREE.Vector3(...position));
  const phaseRef = useRef(1);
  const barrageTimerRef = useRef(0);
  const barrageRingRef = useRef();

  const palette = theme === 'quantum'
    ? { hull: '#1E1B4B', accent: '#A855F7', danger: '#EF4444', vuln: '#00D9FF' }
    : { hull: '#1E293B', accent: '#F5B942', danger: '#EF4444', vuln: '#00D9FF' };

  const bossAssetKey = bossId.includes('omega') ? 'boss_omega_sentinel' : 'boss_aethelgard_warden';

  const handleModelReady = useCallback((clonedScene, clips) => {
    if (externalDriverRef.current) {
      externalDriverRef.current.dispose();
    }
    if (clonedScene && Array.isArray(clips) && clips.length > 0) {
      externalDriverRef.current = new EntityAnimationDriver(clonedScene, clips);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (externalDriverRef.current) {
        externalDriverRef.current.dispose();
        externalDriverRef.current = null;
      }
    };
  }, []);

  const handleDefeat = useCallback(async () => {
    if (defeatedRef.current) return;
    defeatedRef.current = true;
    setDefeated(true);
    setTelegraphMode(null);
    setIsVulnerable(false);
    GameState.setBossActive(false);
    GameState.setBossVulnerable(false);
    GameState.recordDefeatedEncounter(bossId);
    GameState.addExperience(xpReward);
    AudioSystem.playBossDefeat?.();
    GamepadManager.vibrate({ duration: 280, weakMagnitude: 0.7, strongMagnitude: 0.85 });

    CombatManager.spawnDamageFloater(
      [posRef.current.x, posRef.current.y + 2.8, posRef.current.z],
      `BOSS DEFEATED +${xpReward} XP`,
      '#F5B942'
    );

    if (rewardAbilityId) {
      GameState.unlockAbility(rewardAbilityId);
      api.post('/game/ability/unlock', {
        ability_id: rewardAbilityId,
        world_id: worldId,
        save_slot: GameState.getState().saveSlot || 1
      }).catch(() => {});
    }

    api.post('/game/combat/encounter-complete', {
      encounter_id: bossId,
      world_id: worldId,
      xp_earned: xpReward,
      save_slot: GameState.getState().saveSlot || 1
    }).catch(() => {});

    window.dispatchEvent(
      new CustomEvent('aervyn:notify', {
        detail: {
          type: 'success',
          title: `${title} DEFEATED`,
          message: rewardAbilityId
            ? `Unlocked Chrono Ability & earned +${xpReward} XP!`
            : `Sanctum unsealed (+${xpReward} XP).`,
          duration: 4500
        }
      })
    );

    if (onDefeated) onDefeated();
  }, [bossId, xpReward, rewardAbilityId, worldId, title, onDefeated]);

  const applyBossDamage = useCallback((rawAmount) => {
    if (defeatedRef.current || !activatedRef.current) return;
    const dmg = vulnRef.current ? Math.round(rawAmount * 1.85) : rawAmount;
    const nextHp = Math.max(0, hpRef.current - dmg);
    hpRef.current = nextHp;
    setHp(nextHp);
    GameState.setBossHealth(Math.round((nextHp / maxHealth) * 100));

    setHurtFlash(true);
    setTimeout(() => setHurtFlash(false), 140);
    AudioSystem.playBossHurt?.();
    GamepadManager.vibrate({ duration: 90, weakMagnitude: 0.4, strongMagnitude: 0.35 });
    CombatManager.spawnDamageFloater(
      [posRef.current.x, posRef.current.y + 2.5, posRef.current.z],
      vulnRef.current ? `${dmg}! CRIT` : `${dmg}`,
      vulnRef.current ? '#00D9FF' : palette.accent
    );

    if (nextHp > 0 && nextHp <= maxHealth * 0.5 && phaseRef.current === 1) {
      phaseRef.current = 2;
      GameState.setState({
        boss: { ...GameState.state.boss, phase: 2 }
      });
      CombatManager.spawnDamageFloater(
        [posRef.current.x, posRef.current.y + 3.1, posRef.current.z],
        'PHASE II: TEMPORAL FURY',
        '#EF4444'
      );
      AudioSystem.playPortalActivate?.();
    }

    if (nextHp <= 0) {
      handleDefeat();
    }
  }, [maxHealth, palette.accent, handleDefeat]);

  useEffect(() => {
    const onAttack = (e) => {
      if (defeatedRef.current || !activatedRef.current || GameState.getState().currentScene !== 'playing') return;
      const pPos = e.detail?.position || GameState.state.player.position || [0, 0, 0];
      const dist = Math.hypot(pPos[0] - posRef.current.x, pPos[2] - posRef.current.z);
      if (dist <= (e.detail?.range || 3.6) + 1.2) {
        applyBossDamage(e.detail?.damage || 22);
      }
    };

    const onPulse = (e) => {
      if (defeatedRef.current || !activatedRef.current) return;
      const { position: pPos, radius, damage } = e.detail;
      const dist = Math.hypot(pPos[0] - posRef.current.x, pPos[2] - posRef.current.z);
      if (dist <= radius + 1.0) {
        applyBossDamage(damage || 28);
      }
    };

    const onSlow = (e) => {
      const { position: pPos, radius, duration } = e.detail;
      if (Math.hypot(pPos[0] - posRef.current.x, pPos[2] - posRef.current.z) <= radius + 1.5) {
        slowUntilRef.current = performance.now() + (duration || 5.5) * 1000;
      }
    };

    const onFreeze = (e) => {
      const { position: pPos, radius, duration } = e.detail;
      if (Math.hypot(pPos[0] - posRef.current.x, pPos[2] - posRef.current.z) <= radius + 1.5) {
        freezeUntilRef.current = performance.now() + (duration || 4.0) * 1000;
      }
    };

    window.addEventListener('aervyn:combat-attack', onAttack);
    window.addEventListener('aervyn:ability-time-pulse', onPulse);
    window.addEventListener('aervyn:ability-temporal-slow', onSlow);
    window.addEventListener('aervyn:ability-time-freeze', onFreeze);

    return () => {
      window.removeEventListener('aervyn:combat-attack', onAttack);
      window.removeEventListener('aervyn:ability-time-pulse', onPulse);
      window.removeEventListener('aervyn:ability-temporal-slow', onSlow);
      window.removeEventListener('aervyn:ability-time-freeze', onFreeze);
      if (activatedRef.current && !defeatedRef.current) {
        GameState.setBossActive(false);
      }
    };
  }, [applyBossDamage]);

  useFrame((state, rawDelta) => {
    if (defeatedRef.current || !bossRef.current) return;
    const gs = GameState.getState();
    if (gs.currentScene !== 'playing') return;

    const delta = Math.min(rawDelta, 0.05);
    const pPos = gs.player.position || [0, 0, 0];
    const dist = Math.hypot(pPos[0] - posRef.current.x, pPos[2] - posRef.current.z);
    const verticalOffset = Math.abs((pPos[1] || 0) - posRef.current.y);
    const rapierCtx = { world, rapier, selfBody: bossBodyRef.current };

    // Awakening gate check
    if (!activatedRef.current) {
      if (unlockCondition(gs) && dist <= activationRadius) {
        activatedRef.current = true;
        setActivated(true);
        GameState.setBossActive(true, title, subtitle);
        GameState.setBossHealth(100);
        AudioSystem.playPortalActivate?.();
      }
      return;
    }

    const nowMs = performance.now();
    if (nowMs < freezeUntilRef.current) {
      return; // Time Frozen
    }
    const phaseMult = phaseRef.current === 2 ? 1.28 : 1.0;
    const pace = (nowMs < slowUntilRef.current ? 0.35 : 1.0) * phaseMult;

    if (barrageTimerRef.current > 0 && barrageRingRef.current) {
      barrageTimerRef.current += delta * 6.5;
      const r = barrageTimerRef.current;
      barrageRingRef.current.scale.set(r, r, 1);
      if (Math.abs(dist - r) <= 0.85 && (pPos[1] || 0) < posRef.current.y + 0.9) {
        GameState.damagePlayer(16);
        const kb = computeBossKnockback(
          [posRef.current.x, posRef.current.y, posRef.current.z],
          pPos,
          'barrage'
        );
        window.dispatchEvent(new CustomEvent('aervyn:player-knockback', { detail: kb }));
      }
      if (r >= 6.8) {
        barrageTimerRef.current = 0;
        barrageRingRef.current.scale.set(0.01, 0.01, 1);
      }
    }

    // Spin halo crest & face player
    if (haloRef.current) {
      haloRef.current.rotation.z += delta * (vulnRef.current ? 4.2 : 1.6) * pace;
    }
    const faceAngle = Math.atan2(pPos[0] - posRef.current.x, pPos[2] - posRef.current.z);
    bossRef.current.rotation.y = faceAngle;

    // Move closer with arena boundary + pillar/wall collision guard & Rapier ground detection
    if (!vulnRef.current && !telegraphRef.current && dist > 3.1 && dist < 14) {
      const moveSpeed = 2.4 * pace;
      const stepped = resolveBossStep({
        currX: posRef.current.x,
        currZ: posRef.current.z,
        deltaX: Math.sin(faceAngle) * moveSpeed * delta,
        deltaZ: Math.cos(faceAngle) * moveSpeed * delta,
        radius: 0.85,
        y: posRef.current.y,
        anchorX: position[0],
        anchorZ: position[2],
        maxArenaRadius,
        playerPos: pPos,
        minPlayerSeparation: 1.75,
        rapierCtx
      });
      posRef.current.x = stepped.x;
      posRef.current.z = stepped.z;
    }

    const groundY = detectEntityGroundY(
      rapierCtx,
      posRef.current.x,
      posRef.current.y,
      posRef.current.z
    );
    posRef.current.y = THREE.MathUtils.lerp(posRef.current.y, groundY, Math.min(1, delta * 12));

    if (bossBodyRef.current) {
      bossBodyRef.current.setNextKinematicTranslation({
        x: posRef.current.x,
        y: posRef.current.y,
        z: posRef.current.z
      });
    } else {
      bossRef.current.position.set(posRef.current.x, posRef.current.y, posRef.current.z);
    }

    // Combat state timer
    stateTimerRef.current -= delta * pace;
    if (stateTimerRef.current <= 0) {
      if (vulnRef.current) {
        vulnRef.current = false;
        setIsVulnerable(false);
        GameState.setBossVulnerable(false);
        stateTimerRef.current = 1.6;
      } else if (telegraphRef.current) {
        // Resolve telegraphed attack with vertical + horizontal hitbox accuracy
        const mode = telegraphRef.current;
        telegraphRef.current = null;
        setTelegraphMode(null);

        if (mode === 'slam') {
          if (dist <= 4.8 && (pPos[1] || 0) < posRef.current.y + 1.25) {
            GameState.damagePlayer(18);
            const kb = computeBossKnockback(
              [posRef.current.x, posRef.current.y, posRef.current.z],
              pPos,
              'slam'
            );
            window.dispatchEvent(new CustomEvent('aervyn:player-knockback', { detail: kb }));
          }
          AudioSystem.playBossAttack?.();
        } else if (mode === 'cleave') {
          if (dist <= 3.3 && verticalOffset < 1.8) {
            GameState.damagePlayer(15);
            const kb = computeBossKnockback(
              [posRef.current.x, posRef.current.y, posRef.current.z],
              pPos,
              'cleave'
            );
            window.dispatchEvent(new CustomEvent('aervyn:player-knockback', { detail: kb }));
          }
          AudioSystem.playBossAttack?.();
        } else if (mode === 'barrage') {
          barrageTimerRef.current = 0.5;
          AudioSystem.playBossTelegraph?.();
        }

        cycleCountRef.current += 1;
        if (cycleCountRef.current % 3 === 0) {
          // Enter Vulnerability Overload window
          vulnRef.current = true;
          setIsVulnerable(true);
          GameState.setBossVulnerable(true);
          stateTimerRef.current = phaseRef.current === 2 ? 2.4 : 3.0;
        } else {
          stateTimerRef.current = phaseRef.current === 2 ? 1.25 : 1.7;
        }
      } else {
        // Cycle across 3 distinct boss attack patterns: slam, cleave, and temporal barrage wave
        const patternIdx = cycleCountRef.current % 3;
        const nextAttack = patternIdx === 2 ? 'barrage' : dist > 3.4 ? 'slam' : 'cleave';
        telegraphRef.current = nextAttack;
        setTelegraphMode(nextAttack);
        AudioSystem.playBossTelegraph?.();
        stateTimerRef.current = nextAttack === 'slam' ? 0.95 : nextAttack === 'barrage' ? 0.85 : 0.6;
      }
    }

    // External GLB AnimationMixer crossfades (idle, chase, slam, cleave, barrage, hit, death)
    if (externalDriverRef.current && externalDriverRef.current.hasActions()) {
      const bossAnim = defeatedRef.current
        ? 'death'
        : hurtFlash
        ? 'hit'
        : telegraphRef.current
        ? telegraphRef.current
        : phaseRef.current === 2 && vulnRef.current
        ? 'enrage'
        : !vulnRef.current && dist > 3.1 && dist < 14
        ? 'chase'
        : 'idle';
      externalDriverRef.current.update(delta, bossAnim);
    }

    // Arm anticipation animation (Fallback Rig)
    if (leftArmRef.current && rightArmRef.current) {
      const raised = telegraphRef.current ? -1.45 : vulnRef.current ? 0.4 : -0.15 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
      leftArmRef.current.rotation.x = raised;
      rightArmRef.current.rotation.x = raised;
    }
  });

  if (defeated) return null;

  const coreColor = hurtFlash ? '#FFFFFF' : isVulnerable ? palette.vuln : palette.accent;
  const hpFraction = Math.max(0, hp / maxHealth);

  const proceduralBossFallback = (
    <>
      {/* Boss Armored Hull + Towering Pauldrons */}
      <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.25, 1.55, 0.85]} />
        <meshStandardMaterial {...metalMat} color={hurtFlash ? '#FFFFFF' : palette.hull} metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[-0.86, 2.08, 0]} castShadow>
        <boxGeometry args={[0.52, 0.45, 0.72]} />
        <meshStandardMaterial {...metalMat} color={palette.accent} metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh position={[0.86, 2.08, 0]} castShadow>
        <boxGeometry args={[0.52, 0.45, 0.72]} />
        <meshStandardMaterial {...metalMat} color={palette.accent} metalness={0.85} roughness={0.24} />
      </mesh>
      {/* Chest Chrono Core */}
      <mesh position={[0, 1.65, 0.45]}>
        <octahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color={coreColor} emissive={coreColor} emissiveIntensity={isVulnerable ? 3.2 : 1.8} />
      </mesh>
      {/* Sovereign Head Crest + Horns */}
      <mesh position={[0, 2.58, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.36, 0.48, 8]} />
        <meshStandardMaterial {...metalMat} color={palette.hull} metalness={0.85} roughness={0.2} />
      </mesh>
      {[-0.28, 0.28].map((x, idx) => (
        <mesh key={idx} position={[x, 2.95, 0]} rotation={[0, 0, x > 0 ? -0.35 : 0.35]} castShadow>
          <coneGeometry args={[0.08, 0.44, 6]} />
          <meshStandardMaterial {...metalMat} color={palette.accent} metalness={0.9} />
        </mesh>
      ))}
      {/* Rotating Solar Halo Behind Boss */}
      <mesh ref={haloRef} position={[0, 1.9, -0.5]}>
        <torusGeometry args={[1.22, 0.08, 12, 36]} />
        <meshStandardMaterial color={coreColor} emissive={coreColor} emissiveIntensity={1.9} metalness={0.9} roughness={0.15} />
      </mesh>
      {/* Twin Blade Arms */}
      <group ref={leftArmRef} position={[-0.88, 1.9, 0.1]}>
        <mesh position={[0, -0.58, 0.25]} castShadow>
          <boxGeometry args={[0.24, 1.25, 0.28]} />
          <meshStandardMaterial {...metalMat} color={palette.accent} metalness={0.82} roughness={0.25} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.88, 1.9, 0.1]}>
        <mesh position={[0, -0.58, 0.25]} castShadow>
          <boxGeometry args={[0.24, 1.25, 0.28]} />
          <meshStandardMaterial {...metalMat} color={palette.accent} metalness={0.82} roughness={0.25} />
        </mesh>
      </group>
      <pointLight color={coreColor} intensity={activated ? 12 : 4} distance={9} position={[0, 1.9, 0.6]} />
    </>
  );

  return (
    <RigidBody
      ref={bossBodyRef}
      type="kinematicPosition"
      position={position}
      colliders={false}
    >
      <CapsuleCollider args={[1.05, 0.72]} position={[0, 1.8, 0]} friction={0.2} restitution={0} />
      <group ref={bossRef}>
        {/* Floating Overhead World-Space HP Bar */}
        {activated && (
          <group position={[0, 3.4, 0]}>
            <mesh>
              <planeGeometry args={[1.6, 0.14]} />
              <meshBasicMaterial color="#050814" transparent opacity={0.85} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[-(1 - hpFraction) * 0.76, 0, 0.01]} scale={[Math.max(0.01, hpFraction), 1, 1]}>
              <planeGeometry args={[1.52, 0.09]} />
              <meshBasicMaterial color={coreColor} side={THREE.DoubleSide} />
            </mesh>
          </group>
        )}

        {/* Telegraph Warning Ring */}
        {telegraphMode && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
            <ringGeometry
              args={[
                telegraphMode === 'barrage' ? 5.6 : telegraphMode === 'slam' ? 4.3 : 2.8,
                telegraphMode === 'barrage' ? 6.2 : telegraphMode === 'slam' ? 4.8 : 3.3,
                32
              ]}
            />
            <meshBasicMaterial
              color={telegraphMode === 'barrage' ? '#F5B942' : palette.danger}
              transparent
              opacity={0.62}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {/* Expanding Temporal Barrage Shockwave Ring */}
        <mesh ref={barrageRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]} scale={[0.01, 0.01, 1]}>
          <ringGeometry args={[0.82, 1.05, 36]} />
          <meshBasicMaterial color="#F5B942" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>

        <ProductionModel
          assetKey={bossAssetKey}
          modelUrl={modelUrl}
          onModelReady={handleModelReady}
          fallback={proceduralBossFallback}
          lodDistance={90}
        />
      </group>
    </RigidBody>
  );
}
