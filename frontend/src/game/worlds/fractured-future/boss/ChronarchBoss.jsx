import { useRef, useState, useEffect, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GameState from '../../../engine/GameState';
import AudioSystem from '../../../systems/AudioSystem';
import CombatManager from '../../../combat/CombatManager';
import CutsceneManager from '../../../story/CutsceneManager';
import StoryState from '../../../story/StoryState';
import TemporalVFXManager from '../../../vfx/TemporalVFXManager';
import ProductionModel from '../../../assets/ProductionModel';
import { EntityAnimationDriver } from '../../../characters/CharacterAnimationMixer';

/**
 * World 3 Final Boss: THE CHRONARCH
 * Architect of Temporal Stasis
 * Features:
 * - Supports production GLB asset (`boss_chronarch`) via EntityAnimationDriver
 *   with distinct towering celestial fallback geometry
 * - 3 Combat Phases with distinct telegraphs, projectile barrages, and 4s vulnerability windows
 */
export default function ChronarchBoss({ playerRef, modelUrl = null }) {
  const bossGroupRef = useRef();
  const coreRef = useRef();
  const leftWingRef = useRef();
  const rightWingRef = useRef();
  const externalDriverRef = useRef(null);

  const [bossState, setBossState] = useState(GameState.getState().boss);
  const [shockwaveActive, setShockwaveActive] = useState(false);
  const [shockwaveScale, setShockwaveScale] = useState(0.1);
  const [telegraphWarning, setTelegraphWarning] = useState(false);
  const [isVulnerable, setIsVulnerable] = useState(false);
  const [isHurtFlash, setIsHurtFlash] = useState(false);
  const [projectiles, setProjectiles] = useState([]);

  // Attack timer refs & reusable world-position vector
  const attackTimer = useRef(0);
  const windowTimer = useRef(0);
  const lastDamageTime = useRef(0);
  const shockwaveScaleRef = useRef(0.1);
  const isDyingRef = useRef(false);
  const hasTriggeredIntroRef = useRef(false);
  const bossWorldPosRef = useRef(new THREE.Vector3(0, 4.2, -64));
  const playerWorldPosVecRef = useRef(new THREE.Vector3());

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

  const getPlayerWorldPos = useCallback(() => {
    if (playerRef?.current && typeof playerRef.current.getWorldPosition === 'function') {
      playerRef.current.getWorldPosition(playerWorldPosVecRef.current);
      return playerWorldPosVecRef.current;
    }
    const gsPos = GameState.state.player?.position || [0, 0, 0];
    playerWorldPosVecRef.current.set(gsPos[0] || 0, gsPos[1] || 0, gsPos[2] || 0);
    return playerWorldPosVecRef.current;
  }, [playerRef]);

  const getBossWorldPos = () => {
    if (bossGroupRef.current) {
      bossGroupRef.current.getWorldPosition(bossWorldPosRef.current);
    }
    return bossWorldPosRef.current;
  };

  useEffect(() => {
    const unsub = GameState.subscribe((state) => {
      setBossState({ ...state.boss });
    });

    // Player attack event listener (both generic and combat manager events)
    const handlePlayerAttack = (e) => {
      if (!bossGroupRef.current) return;
      if (!GameState.getState().boss.active || isDyingRef.current || CutsceneManager.isPlaying()) return;

      const playerPos = getPlayerWorldPos();
      const bossWorldPos = getBossWorldPos();
      const horizontalDist = Math.hypot(playerPos.x - bossWorldPos.x, playerPos.z - bossWorldPos.z);

      // Attack connects if player is within 6.5m horizontally of the hovering boss and core is vulnerable
      if (horizontalDist <= 6.5 && isVulnerable) {
        AudioSystem.playBossHurt();
        setIsHurtFlash(true);
        setTimeout(() => setIsHurtFlash(false), 200);

        const damageAmount = e.detail?.damage ? Math.round(e.detail.damage * 1.2) : 18;
        CombatManager.spawnDamageFloater(
          [bossWorldPos.x, bossWorldPos.y + 1.8, bossWorldPos.z],
          damageAmount,
          '#F5B942'
        );
        TemporalVFXManager.triggerCombatImpact(
          [bossWorldPos.x, bossWorldPos.y + 1.8, bossWorldPos.z],
          'chrono',
          damageAmount
        );

        GameState.damageBoss(damageAmount);
      }
    };

    const handleTimePulse = (e) => {
      if (!bossGroupRef.current) return;
      if (!GameState.getState().boss.active || isDyingRef.current || CutsceneManager.isPlaying()) return;
      const origin = e.detail?.position || [0, 0, 0];
      const radius = e.detail?.radius || 7.5;
      const bossWorldPos = getBossWorldPos();
      const dist = Math.hypot((origin[0] || 0) - bossWorldPos.x, (origin[2] || 0) - bossWorldPos.z);
      if (dist <= radius + 2.0) {
        const pulseDmg = isVulnerable ? e.detail?.damage || 28 : 10;
        AudioSystem.playBossHurt();
        setIsHurtFlash(true);
        setTimeout(() => setIsHurtFlash(false), 200);
        CombatManager.spawnDamageFloater(
          [bossWorldPos.x, bossWorldPos.y + 2.0, bossWorldPos.z],
          pulseDmg,
          '#00D9FF'
        );
        GameState.damageBoss(pulseDmg);
      }
    };

    window.addEventListener('aervyn:player-attack', handlePlayerAttack);
    window.addEventListener('aervyn:combat-attack', handlePlayerAttack);
    window.addEventListener('aervyn:ability-time-pulse', handleTimePulse);

    return () => {
      unsub();
      window.removeEventListener('aervyn:player-attack', handlePlayerAttack);
      window.removeEventListener('aervyn:combat-attack', handlePlayerAttack);
      window.removeEventListener('aervyn:ability-time-pulse', handleTimePulse);
    };
  }, [isVulnerable, getPlayerWorldPos]);

  useFrame((state, delta) => {
    if (!bossState.active || !bossGroupRef.current) return;
    if (GameState.getState().currentScene !== 'playing') return;

    // Reset stale defeat flags when re-entering via Replay Boss Trial
    if (bossState.health > 0 && isDyingRef.current) {
      isDyingRef.current = false;
      hasTriggeredIntroRef.current = false;
      attackTimer.current = 0;
      windowTimer.current = 0;
      bossGroupRef.current.scale.set(1, 1, 1);
    }

    const bossWorldPos = getBossWorldPos();
    const isHardcore = GameState.getState().bossDifficulty === 'hardcore';
    const paceMult = isHardcore ? 1.28 : 1.0;

    // Check Boss Intro Cutscene Trigger (world-space coordinates)
    if (!hasTriggeredIntroRef.current) {
      const pPos = getPlayerWorldPos();
      const dist = Math.hypot(pPos.x - bossWorldPos.x, pPos.z - bossWorldPos.z);

      if (dist <= 18.0) {
        hasTriggeredIntroRef.current = true;
        if (!StoryState.hasFlag('chronarch_confronted')) {
          CutsceneManager.playCutscene('cutscene_chronarch_intro');
        }
      }
    }

    // Suspend combat timers while cutscene is running
    if (CutsceneManager.isPlaying()) return;

    const time = state.clock.elapsedTime;
    attackTimer.current += delta;

    // Check Defeat Sequence
    if (bossState.health <= 0 && !isDyingRef.current) {
      isDyingRef.current = true;
      setIsVulnerable(false);
      GameState.setBossVulnerable(false);
      setTelegraphWarning(false);
      setShockwaveActive(false);
      setProjectiles([]);
      AudioSystem.playCollect?.();
      TemporalVFXManager.triggerTimeEcho([0, 4.2, -64], 3.0, '#EF4444');
      CutsceneManager.playCutscene('cutscene_chronarch_defeat', () => {
        GameState.setBossActive(false);
      });
      return;
    }

    if (isDyingRef.current) {
      // Defeat dissolution animation
      bossGroupRef.current.position.y += delta * 1.5;
      bossGroupRef.current.scale.multiplyScalar(Math.max(0, 1 - delta * 0.8));
      return;
    }

    // 1. Natural Hover & Wing Flap Animation
    bossGroupRef.current.position.y = 4.2 + Math.sin(time * 2.5) * 0.35;

    if (coreRef.current) {
      coreRef.current.rotation.z += delta * (isVulnerable ? 4.5 : 1.5);
    }
    if (leftWingRef.current && rightWingRef.current) {
      const wingFlap = Math.sin(time * 3.0) * 0.25;
      leftWingRef.current.rotation.y = 0.3 + wingFlap;
      rightWingRef.current.rotation.y = -0.3 - wingFlap;
    }

    // 2. Face Player during combat
    const pPosWorld = getPlayerWorldPos();
    bossGroupRef.current.lookAt(pPosWorld.x, bossGroupRef.current.position.y, pPosWorld.z);

    // 3. Boss Combat Phase Attack Cycles
    const phase = bossState.phase;
    const telegraphAt = 4.2 / paceMult;
    const strikeAt = 5.6 / paceMult;
    const vulnDuration = isHardcore ? 3.8 : 4.4;
    const projSpeed = isHardcore ? 15.0 : 12.0;

    // A. Telegraph Warning (clear 1.4s cue before attack)
    if (attackTimer.current > telegraphAt && !telegraphWarning && !isVulnerable) {
      setTelegraphWarning(true);
      AudioSystem.playBossTelegraph();
    }

    // B. Attack Execution Cycle
    if (attackTimer.current > strikeAt && !isVulnerable) {
      setTelegraphWarning(false);
      attackTimer.current = 0;

      // Primary Ground Shockwave
      shockwaveScaleRef.current = 0.2;
      setShockwaveActive(true);
      setShockwaveScale(0.2);
      AudioSystem.playBossAttack();

      // In Phase 2 & 3: Spawn Projectile Barrage towards player (local coords inside [0,0,-64] arena group)
      if (phase >= 2) {
        const localPos = bossGroupRef.current.position;
        const pPos = getPlayerWorldPos();
        const dir = new THREE.Vector3().subVectors(pPos, bossWorldPos).normalize();

        const count = phase === 3 ? 4 : 2;
        const newProjectiles = [];
        for (let i = 0; i < count; i++) {
          const spreadAngle = (i - (count - 1) / 2) * 0.24;
          const projDir = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spreadAngle);
          newProjectiles.push({
            id: `${Date.now()}-${i}`,
            position: [localPos.x, localPos.y + 0.5, localPos.z],
            velocity: [projDir.x * projSpeed, 0, projDir.z * projSpeed],
            life: 3.2
          });
        }
        setProjectiles(newProjectiles);
      }

      // Open Vulnerability Window after attack
      setIsVulnerable(true);
      GameState.setBossVulnerable(true);
      windowTimer.current = 0;

      // Floater prompt at world boss coordinates
      CombatManager.spawnDamageFloater(
        [bossWorldPos.x, bossWorldPos.y + 2.5, bossWorldPos.z],
        'CORE EXPOSED!',
        '#00D9FF'
      );
    }

    // C. Update Active Projectiles (arena origin [0, 0, -64] -> world XZ offset)
    if (projectiles.length > 0) {
      setProjectiles((prev) =>
        prev
          .map((p) => {
            const nextPos = [
              p.position[0] + p.velocity[0] * delta,
              p.position[1],
              p.position[2] + p.velocity[2] * delta
            ];
            const nextLife = p.life - delta;

            // Check collision with player in world coordinates
            const pPos = getPlayerWorldPos();
            const worldProjX = nextPos[0];
            const worldProjZ = nextPos[2] - 64;
            const dist = Math.hypot(pPos.x - worldProjX, pPos.z - worldProjZ);
            if (dist < 1.2) {
              GameState.damagePlayer(isHardcore ? 16 : 12);
              return null;
            }

            return nextLife > 0 ? { ...p, position: nextPos, life: nextLife } : null;
          })
          .filter(Boolean)
      );
    }

    // D. Handle Active Shockwave Expansion & Player Damage Collision (world space)
    if (shockwaveActive) {
      const nextWave = shockwaveScaleRef.current + delta * (isHardcore ? 14 : 12);
      if (nextWave > 15) {
        shockwaveScaleRef.current = 0.1;
        setShockwaveActive(false);
        setShockwaveScale(0.1);
      } else {
        shockwaveScaleRef.current = nextWave;
        setShockwaveScale(nextWave);
      }

      const pPos = getPlayerWorldPos();
      const dist = Math.hypot(pPos.x - bossWorldPos.x, pPos.z - bossWorldPos.z);

      // Player takes damage if inside expanding ring and not jumped high
      if (Math.abs(dist - shockwaveScaleRef.current) < 1.3 && pPos.y < 2.5) {
        const now = performance.now();
        if (now - lastDamageTime.current > 1200) {
          lastDamageTime.current = now;
          GameState.damagePlayer(isHardcore ? 21 : 16);
        }
      }
    }

    // E. Handle External GLTF Boss Clip Sync + Vulnerability Window Timeout
    if (externalDriverRef.current && externalDriverRef.current.hasActions()) {
      const chronarchClip = isDyingRef.current
        ? 'death'
        : isHurtFlash
        ? 'hit'
        : shockwaveActive
        ? 'shockwave'
        : telegraphWarning
        ? 'telegraph'
        : isVulnerable
        ? 'vulnerable'
        : 'idle';
      externalDriverRef.current.update(delta, chronarchClip);
    }

    if (isVulnerable) {
      windowTimer.current += delta;
      if (windowTimer.current > vulnDuration) {
        setIsVulnerable(false);
        GameState.setBossVulnerable(false);
        attackTimer.current = 0;
      }
    }
  });

  if (!bossState.active) return null;

  const phaseColor = bossState.phase === 3 ? '#EF4444' : bossState.phase === 2 ? '#C084FC' : '#7047FF';

  const proceduralChronarchFallback = (
    <>
      {/* Upper Armored Torso */}
      <mesh castShadow>
        <boxGeometry args={[1.6, 2.2, 1.0]} />
        <meshStandardMaterial
          color={isHurtFlash ? '#FFFFFF' : '#0a0e1c'}
          roughness={0.25}
          metalness={0.9}
        />
      </mesh>

      {/* Chrono Energy Core Chest Inset */}
      <group ref={coreRef} position={[0, 0.2, 0.52]}>
        <mesh>
          <torusGeometry args={[0.42, 0.08, 8, 24]} />
          <meshStandardMaterial
            color={isVulnerable ? '#00D9FF' : phaseColor}
            emissive={isVulnerable ? '#00D9FF' : phaseColor}
            emissiveIntensity={isVulnerable ? 4.5 : 2.5}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.26, 16, 16]} />
          <meshStandardMaterial
            color="#FFFFFF"
            emissive={isVulnerable ? '#00D9FF' : '#F5B942'}
            emissiveIntensity={3.5}
          />
        </mesh>
      </group>

      {/* Celestial Crown & Visor Head */}
      <group position={[0, 1.5, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.7, 0.8, 0.7]} />
          <meshStandardMaterial color="#0c1326" roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.38]}>
          <planeGeometry args={[0.55, 0.12]} />
          <meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={4.0} />
        </mesh>
        {[-0.35, 0.35].map((x, i) => (
          <mesh key={i} position={[x, 0.55, 0]} rotation={[0, 0, x > 0 ? -0.3 : 0.3]}>
            <coneGeometry args={[0.1, 0.6, 6]} />
            <meshStandardMaterial color="#F5B942" metalness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Heavy Shoulder Pauldrons */}
      {[-1.15, 1.15].map((x, i) => (
        <mesh key={i} position={[x, 0.85, 0]} castShadow>
          <boxGeometry args={[0.8, 0.6, 0.8]} />
          <meshStandardMaterial color="#141d38" roughness={0.3} metalness={0.8} />
        </mesh>
      ))}

      {/* Massive Holographic Wing Blades */}
      <group ref={leftWingRef} position={[-1.2, 0.8, -0.4]}>
        <mesh position={[-1.6, 1.2, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[3.2, 0.15, 0.6]} />
          <meshStandardMaterial
            color={isVulnerable ? '#00D9FF' : '#7047FF'}
            emissive={isVulnerable ? '#00D9FF' : '#7047FF'}
            emissiveIntensity={3.0}
            transparent
            opacity={0.85}
          />
        </mesh>
      </group>

      <group ref={rightWingRef} position={[1.2, 0.8, -0.4]}>
        <mesh position={[1.6, 1.2, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[3.2, 0.15, 0.6]} />
          <meshStandardMaterial
            color={isVulnerable ? '#00D9FF' : '#7047FF'}
            emissive={isVulnerable ? '#00D9FF' : '#7047FF'}
            emissiveIntensity={3.0}
            transparent
            opacity={0.85}
          />
        </mesh>
      </group>

      {/* Floating Tasset Robes / Lower Body */}
      <mesh position={[0, -1.6, 0]}>
        <coneGeometry args={[0.9, 1.8, 8, 1, true]} />
        <meshStandardMaterial
          color="#090d1a"
          roughness={0.5}
          metalness={0.7}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Boss Dynamic Ambient Aura Light */}
      <pointLight
        color={isVulnerable ? '#00D9FF' : phaseColor}
        intensity={isVulnerable ? 25 : 18}
        distance={15}
      />
    </>
  );

  return (
    <group position={[0, 0, -64]}>
      {/* =========================================================================
          THE CHRONARCH 3D ENTITY
      ========================================================================= */}
      <group ref={bossGroupRef} position={[0, 4.2, 0]}>
        <ProductionModel
          assetKey="boss_chronarch"
          modelUrl={modelUrl}
          onModelReady={handleModelReady}
          fallback={proceduralChronarchFallback}
          lodDistance={100}
        />
      </group>

      {/* =========================================================================
          TELEGRAPH WARNING GROUND RING (Shown right before attack)
      ========================================================================= */}
      {telegraphWarning && (
        <mesh position={[0, 2.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[6.5, 7.2, 32]} />
          <meshBasicMaterial color="#EF4444" transparent opacity={0.7} />
        </mesh>
      )}

      {/* =========================================================================
          EXPANDING GROUND SHOCKWAVE HAZARD
      ========================================================================= */}
      {shockwaveActive && (
        <mesh position={[0, 2.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[shockwaveScale - 0.4, shockwaveScale, 36]} />
          <meshBasicMaterial
            color={phaseColor}
            transparent
            opacity={Math.max(0, 1 - shockwaveScale / 14)}
          />
        </mesh>
      )}

      {/* =========================================================================
          PHASE 2 & 3 ENERGY PROJECTILES
      ========================================================================= */}
      {projectiles.map((p) => (
        <group key={p.id} position={p.position}>
          <mesh>
            <sphereGeometry args={[0.35, 12, 12]} />
            <meshStandardMaterial
              color={phaseColor}
              emissive={phaseColor}
              emissiveIntensity={3.5}
            />
          </mesh>
          <pointLight color={phaseColor} intensity={6} distance={4} />
        </group>
      ))}
    </group>
  );
}
