import { useEffect, useRef, useState, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import CombatManager from '../combat/CombatManager';
import GamepadManager from '../controls/GamepadManager';
import api from '../../services/api';

/**
 * Reusable Functional 3D Sanctum Boss Encounter (World 1 & World 2 Boss Fights).
 * Supports awakening proximity condition, radial shockwave slams, cleave telegraphs,
 * vulnerability overload windows, Time Slow / Time Freeze synergy, pause freezing, and persistent rewards.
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
  theme = 'gold', // 'gold' | 'quantum'
  unlockCondition = () => true,
  onDefeated = null
}) {
  const bossRef = useRef();
  const haloRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();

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
      [posRef.current.x, 2.8, posRef.current.z],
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
      [posRef.current.x, 2.5, posRef.current.z],
      vulnRef.current ? `${dmg}! CRIT` : `${dmg}`,
      vulnRef.current ? '#00D9FF' : palette.accent
    );

    if (nextHp > 0 && nextHp <= maxHealth * 0.5 && phaseRef.current === 1) {
      phaseRef.current = 2;
      GameState.setState({
        boss: { ...GameState.state.boss, phase: 2 }
      });
      CombatManager.spawnDamageFloater(
        [posRef.current.x, 3.1, posRef.current.z],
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

  useFrame((state, delta) => {
    if (defeatedRef.current || !bossRef.current) return;
    const gs = GameState.getState();
    if (gs.currentScene !== 'playing') return;

    const pPos = gs.player.position || [0, 0, 0];
    const dist = Math.hypot(pPos[0] - posRef.current.x, pPos[2] - posRef.current.z);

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
      if (Math.abs(dist - r) <= 0.85 && pPos[1] < 0.85) {
        GameState.damagePlayer(16);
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

    // Move closer if far outside cleave reach and not overloaded
    if (!vulnRef.current && !telegraphRef.current && dist > 3.1 && dist < 14) {
      const moveSpeed = 2.4 * pace;
      posRef.current.x += Math.sin(faceAngle) * moveSpeed * delta;
      posRef.current.z += Math.cos(faceAngle) * moveSpeed * delta;
      bossRef.current.position.x = posRef.current.x;
      bossRef.current.position.z = posRef.current.z;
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
        // Resolve telegraphed attack
        const mode = telegraphRef.current;
        telegraphRef.current = null;
        setTelegraphMode(null);

        if (mode === 'slam') {
          if (dist <= 4.8 && pPos[1] < 1.2) {
            GameState.damagePlayer(18);
          }
          AudioSystem.playEnemyAttack?.();
        } else if (mode === 'cleave') {
          if (dist <= 3.3) {
            GameState.damagePlayer(15);
          }
          AudioSystem.playEnemyAttack?.();
        } else if (mode === 'barrage') {
          barrageTimerRef.current = 0.5;
          AudioSystem.playPortalActivate?.();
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
        stateTimerRef.current = nextAttack === 'slam' ? 0.95 : nextAttack === 'barrage' ? 0.85 : 0.6;
      }
    }

    // Arm anticipation animation
    if (leftArmRef.current && rightArmRef.current) {
      const raised = telegraphRef.current ? -1.45 : vulnRef.current ? 0.4 : -0.15 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
      leftArmRef.current.rotation.x = raised;
      rightArmRef.current.rotation.x = raised;
    }
  });

  if (defeated) return null;

  const coreColor = hurtFlash ? '#FFFFFF' : isVulnerable ? palette.vuln : palette.accent;
  const hpFraction = Math.max(0, hp / maxHealth);

  return (
    <group ref={bossRef} position={position}>
      {/* Floating Overhead World-Space HP Bar */}
      {activated && (
        <group position={[0, 3.3, 0]}>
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

      {/* Boss Armored Hull */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <boxGeometry args={[1.2, 1.55, 0.85]} />
        <meshStandardMaterial color={hurtFlash ? '#FFFFFF' : palette.hull} metalness={0.75} roughness={0.28} />
      </mesh>
      {/* Chest Chrono Core */}
      <mesh position={[0, 1.65, 0.45]}>
        <octahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color={coreColor} emissive={coreColor} emissiveIntensity={isVulnerable ? 3.2 : 1.8} />
      </mesh>
      {/* Head Crest */}
      <mesh position={[0, 2.58, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.36, 0.48, 8]} />
        <meshStandardMaterial color={palette.hull} metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Rotating Solar Halo Behind Boss */}
      <mesh ref={haloRef} position={[0, 1.9, -0.5]}>
        <torusGeometry args={[1.15, 0.08, 12, 36]} />
        <meshStandardMaterial color={coreColor} emissive={coreColor} emissiveIntensity={1.9} metalness={0.9} roughness={0.15} />
      </mesh>
      {/* Twin Blade Arms */}
      <group ref={leftArmRef} position={[-0.85, 1.9, 0.1]}>
        <mesh position={[0, -0.55, 0.25]}>
          <boxGeometry args={[0.22, 1.15, 0.26]} />
          <meshStandardMaterial color={palette.accent} metalness={0.8} roughness={0.25} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.85, 1.9, 0.1]}>
        <mesh position={[0, -0.55, 0.25]}>
          <boxGeometry args={[0.22, 1.15, 0.26]} />
          <meshStandardMaterial color={palette.accent} metalness={0.8} roughness={0.25} />
        </mesh>
      </group>
      <pointLight color={coreColor} intensity={activated ? 12 : 4} distance={9} position={[0, 1.9, 0.6]} />
    </group>
  );
}
