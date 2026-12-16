import { useRef, useEffect, useState, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, CapsuleCollider, useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import CharacterController from './CharacterController';
import PhysicsPlayerController from './PhysicsPlayerController';
import CharacterAnimationMixer from './CharacterAnimationMixer';
import DesktopControls from '../controls/DesktopControls';
import GamepadManager from '../controls/GamepadManager';
import GameState from '../engine/GameState';
import InteractionSystem from '../systems/InteractionSystem';
import AudioSystem from '../systems/AudioSystem';
import CombatManager from '../combat/CombatManager';
import TutorialManager from '../systems/TutorialManager';
import CollisionSystem from '../systems/CollisionSystem';
import { usePBRMaterialProps } from '../materials/PBRMaterialLibrary';
import ProductionModel from '../assets/ProductionModel';
import { getAssetUrl } from '../assets/ProductionAssetRegistry';

function gatherMovementInput(mobileInput) {
  const desktopInput = DesktopControls.getMovementVector();
  const gpInput = GamepadManager.getMovementVector();
  let forward = desktopInput.forward;
  let right = desktopInput.right;
  let sprint = desktopInput.sprint;
  let jump = desktopInput.jump;

  if (gpInput.forward !== 0 || gpInput.right !== 0) {
    forward = gpInput.forward;
    right = gpInput.right;
  }
  if (gpInput.sprint) sprint = true;
  if (gpInput.jump) jump = true;

  if (mobileInput) {
    if (mobileInput.x !== 0 || mobileInput.y !== 0) {
      forward = mobileInput.y;
      right = mobileInput.x;
    }
    if (mobileInput.sprint) sprint = true;
    if (mobileInput.jump) jump = true;
  }

  return { forward, right, sprint, jump };
}

/**
 * Shared 3D Character Visual Rig + 14-State THREE.AnimationMixer Driver
 */
function PlayerRigContent({
  visualRootRef,
  modelUrl,
  isAttacking,
  isHeavyAttacking,
  isBlocking,
  isDodgingVisual,
  isHitReacting,
  isDead,
  animStateRef,
  isMovingRef,
  deltaRef
}) {
  const chronoCoreRef = useRef();
  const visorRef = useRef();
  const shieldAuraRef = useRef();
  const mixerRef = useRef(null);
  const [externalClips, setExternalClips] = useState(null);
  const metalArmorMat = usePBRMaterialProps('weatheredMetal', [1, 1]);
  const clothMat = usePBRMaterialProps('characterCloth', [1, 1]);

  const handleClipsLoaded = useCallback((clips) => {
    setExternalClips(clips);
  }, []);

  useEffect(() => {
    const root = visualRootRef.current;
    if (!root) return undefined;
    const animController = new CharacterAnimationMixer(root, externalClips);
    mixerRef.current = animController;
    return () => {
      animController.dispose();
      mixerRef.current = null;
    };
  }, [visualRootRef, externalClips]);

  useFrame((state, rawDelta) => {
    if (GameState.getState().currentScene !== 'playing') return;
    const delta = Math.min(rawDelta, 0.05);
    const time = state.clock.elapsedTime;

    // Drive real 14-state THREE.AnimationMixer clip crossfades
    const desiredState = isDead
      ? 'death'
      : isHitReacting
      ? 'hit'
      : isHeavyAttacking
      ? 'heavy_attack'
      : isAttacking
      ? 'attack'
      : isDodgingVisual
      ? 'dodge'
      : isBlocking
      ? 'block'
      : animStateRef.current || 'idle';

    if (mixerRef.current) {
      mixerRef.current.update(deltaRef.current || delta, desiredState);
    }

    if (chronoCoreRef.current) {
      chronoCoreRef.current.rotation.z += delta * (isMovingRef.current ? 3.5 : 1.2);
    }
    if (visorRef.current) {
      visorRef.current.material.emissiveIntensity = 2.0 + Math.sin(time * 3.5) * 0.5;
    }
    if (isBlocking && shieldAuraRef.current) {
      shieldAuraRef.current.rotation.z += delta * 1.8;
    }
  });

  const proceduralRig = (
    <>
      {/* --- TORSO & CHEST ARMOR (Named for AnimationMixer Track Binding) --- */}
      <group name="Torso" position={[0, 0.85, 0]}>
        {isBlocking && (
          <group ref={shieldAuraRef} position={[0, 0.42, 0.48]}>
            <mesh rotation={[0, 0, Math.PI / 6]}>
              <circleGeometry args={[0.7, 6]} />
              <meshStandardMaterial
                color="#00D9FF"
                emissive="#00D9FF"
                emissiveIntensity={1.8}
                transparent
                opacity={0.55}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 0, 0.02]}>
              <ringGeometry args={[0.28, 0.35, 24]} />
              <meshStandardMaterial
                color="#F5B942"
                emissive="#F5B942"
                emissiveIntensity={2.4}
                side={THREE.DoubleSide}
              />
            </mesh>
            <pointLight color="#00D9FF" intensity={6} distance={4} />
          </group>
        )}

        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.55, 0.34]} />
          <meshStandardMaterial {...metalArmorMat} color="#1b2b4a" roughness={0.34} metalness={0.82} envMapIntensity={1.35} />
        </mesh>

        <mesh position={[0, 0.38, 0.18]}>
          <circleGeometry args={[0.1, 16]} />
          <meshStandardMaterial
            color="#00D9FF"
            emissive="#00D9FF"
            emissiveIntensity={2.0}
            side={THREE.DoubleSide}
          />
        </mesh>

        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.54, 0.2, 0.3]} />
          <meshStandardMaterial {...clothMat} color="#28354f" roughness={0.68} metalness={0.28} />
        </mesh>

        {/* --- HEAD & HELMET --- */}
        <group position={[0, 0.82, 0]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[0.24, 16, 16]} />
            <meshStandardMaterial {...metalArmorMat} color="#172440" roughness={0.28} metalness={0.88} envMapIntensity={1.45} />
          </mesh>
          <mesh ref={visorRef} position={[0, 0.02, 0.18]}>
            <boxGeometry args={[0.28, 0.07, 0.12]} />
            <meshStandardMaterial color="#00D9FF" emissive="#00D9FF" emissiveIntensity={2.5} />
          </mesh>
          <mesh position={[0, 0.24, -0.05]} castShadow>
            <boxGeometry args={[0.06, 0.12, 0.32]} />
            <meshStandardMaterial {...metalArmorMat} color="#F5B942" roughness={0.25} metalness={0.86} envMapIntensity={1.4} />
          </mesh>
        </group>

        {/* --- CHRONO DEVICE BACKPACK --- */}
        <group position={[0, 0.35, -0.25]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.44, 0.18]} />
            <meshStandardMaterial {...metalArmorMat} color="#23314f" roughness={0.38} metalness={0.8} envMapIntensity={1.3} />
          </mesh>
          <mesh ref={chronoCoreRef} position={[0, 0, -0.1]}>
            <torusGeometry args={[0.12, 0.025, 8, 24]} />
            <meshStandardMaterial
              {...metalArmorMat}
              color="#F5B942"
              emissive="#D48800"
              emissiveIntensity={1.0}
              metalness={0.9}
            />
          </mesh>
          <pointLight color="#00D9FF" intensity={14} distance={8} position={[0, 0, 0.2]} />
        </group>

        <mesh name="Cape" position={[0, 0.55, -0.2]} rotation={[0.15, 0, 0]} castShadow>
          <planeGeometry args={[0.55, 0.9]} />
          <meshStandardMaterial {...clothMat} color="#213559" roughness={0.86} metalness={0.06} side={THREE.DoubleSide} />
        </mesh>

        {/* --- ARMS --- */}
        <group name="LeftArm" position={[-0.42, 0.5, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.07, 0.55, 12]} />
            <meshStandardMaterial {...clothMat} color="#1e7de0" roughness={0.62} metalness={0.22} />
          </mesh>
          <mesh position={[0, -0.45, 0]} castShadow>
            <boxGeometry args={[0.12, 0.16, 0.12]} />
            <meshStandardMaterial {...metalArmorMat} color="#1b2b4a" roughness={0.3} metalness={0.88} />
          </mesh>
        </group>

        <group name="RightArm" position={[0.42, 0.5, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.07, 0.55, 12]} />
            <meshStandardMaterial {...clothMat} color="#1e7de0" roughness={0.62} metalness={0.22} />
          </mesh>
          <mesh position={[0, -0.45, 0]} castShadow>
            <boxGeometry args={[0.12, 0.16, 0.12]} />
            <meshStandardMaterial {...metalArmorMat} color="#1b2b4a" roughness={0.3} metalness={0.88} />
          </mesh>

          {isAttacking && (
            <group>
              <mesh position={[0, -0.65, 0.35]} rotation={[0.4, 0, 0]}>
                <boxGeometry args={[isHeavyAttacking ? 0.14 : 0.08, isHeavyAttacking ? 1.1 : 0.8, isHeavyAttacking ? 0.35 : 0.25]} />
                <meshStandardMaterial
                  color={isHeavyAttacking ? '#F5B942' : '#00D9FF'}
                  emissive={isHeavyAttacking ? '#F59E0B' : '#7047FF'}
                  emissiveIntensity={isHeavyAttacking ? 4.2 : 3.5}
                  roughness={0.1}
                />
              </mesh>
              <mesh position={[0.2, -0.3, 0.6]} rotation={[0, 0.3, -0.4]}>
                <ringGeometry args={[isHeavyAttacking ? 0.9 : 0.7, isHeavyAttacking ? 1.85 : 1.3, 24, 1, 0, Math.PI * (isHeavyAttacking ? 1.15 : 0.8)]} />
                <meshBasicMaterial
                  color={isHeavyAttacking ? '#F5B942' : '#00D9FF'}
                  side={THREE.DoubleSide}
                  transparent
                  opacity={0.88}
                />
              </mesh>
            </group>
          )}
        </group>
      </group>

      {/* --- LEGS --- */}
      <group name="LeftLeg" position={[-0.18, 0.8, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.09, 0.8, 12]} />
          <meshStandardMaterial {...clothMat} color="#1a2642" roughness={0.72} metalness={0.18} />
        </mesh>
        <mesh position={[0, -0.78, 0.05]} castShadow>
          <boxGeometry args={[0.16, 0.14, 0.28]} />
          <meshStandardMaterial {...metalArmorMat} color="#2c3a54" roughness={0.48} metalness={0.65} />
        </mesh>
      </group>

      <group name="RightLeg" position={[0.18, 0.8, 0]}>
        <mesh position={[0, -0.4, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.09, 0.8, 12]} />
          <meshStandardMaterial {...clothMat} color="#1a2642" roughness={0.72} metalness={0.18} />
        </mesh>
        <mesh position={[0, -0.78, 0.05]} castShadow>
          <boxGeometry args={[0.16, 0.14, 0.28]} />
          <meshStandardMaterial {...metalArmorMat} color="#2c3a54" roughness={0.48} metalness={0.65} />
        </mesh>
      </group>

      {isDodgingVisual && (
        <group position={[0, 0.12, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.25, 1.15, 24]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={3.2}
              transparent
              opacity={0.65}
              side={THREE.DoubleSide}
            />
          </mesh>
          <pointLight color="#38BDF8" intensity={8} distance={5} />
        </group>
      )}
    </>
  );

  const resolvedModelUrl = getAssetUrl('hero_protagonist', modelUrl);

  return (
    <group ref={visualRootRef}>
      <ProductionModel
        assetKey="hero_protagonist"
        modelUrl={resolvedModelUrl}
        onClipsLoaded={handleClipsLoaded}
        fallback={proceduralRig}
      />
    </group>
  );
}

/**
 * Rapier Physics-Driven Player Character (World 1)
 */
function RapierPlayerCharacter({ playerRef, mobileInput, modelUrl }) {
  const rigidBodyRef = useRef();
  const visualRootRef = useRef();
  const contactShadowRef = useRef();
  const controller = useRef(new PhysicsPlayerController());
  const animStateRef = useRef('idle');
  const isMovingRef = useRef(false);
  const deltaRef = useRef(1 / 60);
  const { world, rapier } = useRapier();

  const [isAttacking, setIsAttacking] = useState(false);
  const [isHeavyAttacking, setIsHeavyAttacking] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);
  const [isDodgingVisual, setIsDodgingVisual] = useState(false);
  const [isHitReacting, setIsHitReacting] = useState(false);
  const [isDead, setIsDead] = useState(() => (GameState.getState().player?.health ?? 100) <= 0);

  useEffect(() => {
    const handleInteractEvent = () => controller.current.triggerInteractAnimation();
    const handleDamageEvent = () => {
      setIsHitReacting(true);
      setTimeout(() => setIsHitReacting(false), 280);
    };
    const unsubHealth = GameState.subscribe((state) => {
      setIsDead((state.player?.health ?? 100) <= 0);
    });
    const handleAttackEvent = () => {
      const posArr = GameState.state.player.position || [0, 0, 21.5];
      const fired = CombatManager.triggerAttack(
        { x: posArr[0], y: posArr[1], z: posArr[2] },
        controller.current.characterRotation
      );
      if (fired) {
        setIsAttacking(true);
        setTimeout(() => setIsAttacking(false), 260);
      }
    };
    const handleHeavyAttackEvent = () => {
      const posArr = GameState.state.player.position || [0, 0, 21.5];
      const fired = CombatManager.triggerHeavyAttack(
        { x: posArr[0], y: posArr[1], z: posArr[2] },
        controller.current.characterRotation
      );
      if (fired) {
        setIsAttacking(true);
        setIsHeavyAttacking(true);
        setTimeout(() => {
          setIsAttacking(false);
          setIsHeavyAttacking(false);
        }, 420);
      }
    };
    const handleBlockStart = () => {
      setIsBlocking(true);
      GameState.setPlayerBlocking(true);
      AudioSystem.playPlayerBlock();
    };
    const handleBlockEnd = () => {
      setIsBlocking(false);
      GameState.setPlayerBlocking(false);
    };
    const handleDodgeEvent = () => {
      const didDodge = controller.current.triggerDodge(visualRootRef.current);
      if (didDodge) {
        setIsDodgingVisual(true);
        setTimeout(() => setIsDodgingVisual(false), 320);
      }
    };
    const handleSyncSpawn = () => {
      if (!rigidBodyRef.current) return;
      const p = GameState.getState().player?.position || [0, 0.35, 21.5];
      rigidBodyRef.current.setTranslation({ x: p[0], y: Math.max(0.35, p[1] + 0.3), z: p[2] }, true);
      rigidBodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    };
    const handleKnockback = (e) => {
      const { dirX = 0, dirZ = 1, strength = 6.0, lift = 2.0 } = e.detail || {};
      controller.current.applyKnockback(dirX, dirZ, strength, lift);
    };

    window.addEventListener('aervyn:player-interact', handleInteractEvent);
    window.addEventListener('aervyn:player-attack', handleAttackEvent);
    window.addEventListener('aervyn:player-heavy-attack', handleHeavyAttackEvent);
    window.addEventListener('aervyn:combat-block-start', handleBlockStart);
    window.addEventListener('aervyn:combat-block-end', handleBlockEnd);
    window.addEventListener('aervyn:player-dodge', handleDodgeEvent);
    window.addEventListener('aervyn:player-damage', handleDamageEvent);
    window.addEventListener('aervyn:player-knockback', handleKnockback);
    window.addEventListener('aervyn:progress-loaded', handleSyncSpawn);
    window.addEventListener('aervyn:respawn-player', handleSyncSpawn);

    return () => {
      unsubHealth();
      window.removeEventListener('aervyn:player-interact', handleInteractEvent);
      window.removeEventListener('aervyn:player-attack', handleAttackEvent);
      window.removeEventListener('aervyn:player-heavy-attack', handleHeavyAttackEvent);
      window.removeEventListener('aervyn:combat-block-start', handleBlockStart);
      window.removeEventListener('aervyn:combat-block-end', handleBlockEnd);
      window.removeEventListener('aervyn:player-dodge', handleDodgeEvent);
      window.removeEventListener('aervyn:player-damage', handleDamageEvent);
      window.removeEventListener('aervyn:player-knockback', handleKnockback);
      window.removeEventListener('aervyn:progress-loaded', handleSyncSpawn);
      window.removeEventListener('aervyn:respawn-player', handleSyncSpawn);
    };
  }, []);

  useFrame((_, rawDelta) => {
    if (!rigidBodyRef.current) return;
    if (GameState.getState().currentScene !== 'playing') return;

    const delta = Math.min(rawDelta, 0.05);
    deltaRef.current = delta;

    const input = gatherMovementInput(mobileInput);
    const wasGrounded = controller.current.isGrounded;

    const nextAnim = controller.current.update(
      rigidBodyRef.current,
      visualRootRef.current,
      input,
      delta,
      { world, rapier }
    );
    animStateRef.current = nextAnim;

    if (!wasGrounded && controller.current.isGrounded) {
      GamepadManager.vibrate({ duration: 60, weakMagnitude: 0.2, strongMagnitude: 0.15 });
    }

    const pos = rigidBodyRef.current.translation();
    InteractionSystem.update([pos.x, pos.y, pos.z]);

    if (contactShadowRef.current) {
      const groundY = controller.current.isGrounded
        ? pos.y
        : CollisionSystem.getGroundHeight(pos.x, pos.z, pos.y);
      const heightAbove = Math.max(0, Math.min(4.5, pos.y - groundY));
      contactShadowRef.current.position.y = -heightAbove + 0.025;
      contactShadowRef.current.scale.setScalar(1 + heightAbove * 0.12);
      contactShadowRef.current.material.opacity = Math.max(0.08, 0.44 - heightAbove * 0.11);
    }

    const isMoving = input.forward !== 0 || input.right !== 0;
    isMovingRef.current = isMoving;

    TutorialManager.trackFrame({
      playerPos: [pos.x, pos.y, pos.z],
      isMoving,
      isSprinting: input.sprint && isMoving,
      isGrounded: controller.current.isGrounded,
      jump: input.jump
    });

    if (isMoving && GameState.getState().mission.currentStep === 1) {
      GameState.advanceStep(2);
    }
    if ((input.sprint || input.jump) && GameState.getState().mission.currentStep === 2) {
      GameState.advanceStep(3);
    }
    if (
      GameState.getState().worldId === 'world_1' &&
      GameState.getState().mission.currentStep === 3 &&
      Math.hypot(pos.x, pos.z) <= 5.2
    ) {
      GameState.advanceStep(4);
    }
  });

  const [spawnPos] = useState(() => GameState.getState().player?.position || [0, 0.4, 21.5]);

  return (
    <RigidBody
      ref={rigidBodyRef}
      name="player_rigid_body"
      type="dynamic"
      position={[spawnPos[0], Math.max(0.35, spawnPos[1] + 0.3), spawnPos[2]]}
      colliders={false}
      enabledRotations={[false, false, false]}
      mass={1.5}
      linearDamping={0.3}
      ccd={true}
    >
      <CapsuleCollider args={[0.52, 0.38]} position={[0, 0.9, 0]} friction={0.12} restitution={0} />
      <group ref={playerRef}>
        <mesh ref={contactShadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
          <circleGeometry args={[0.52, 24]} />
          <meshBasicMaterial color="#050814" transparent opacity={0.44} depthWrite={false} />
        </mesh>
        <PlayerRigContent
          visualRootRef={visualRootRef}
          modelUrl={modelUrl}
          isAttacking={isAttacking}
          isHeavyAttacking={isHeavyAttacking}
          isBlocking={isBlocking}
          isDodgingVisual={isDodgingVisual}
          isHitReacting={isHitReacting}
          isDead={isDead}
          animStateRef={animStateRef}
          isMovingRef={isMovingRef}
          deltaRef={deltaRef}
        />
      </group>
    </RigidBody>
  );
}

/**
 * Kinematic Fallback Player Character (Worlds 2, 3, and 4)
 */
function KinematicPlayerCharacter({ playerRef, mobileInput, modelUrl }) {
  const visualRootRef = useRef();
  const controller = useRef(new CharacterController());
  const animStateRef = useRef('idle');
  const isMovingRef = useRef(false);
  const deltaRef = useRef(1 / 60);

  const [isAttacking, setIsAttacking] = useState(false);
  const [isHeavyAttacking, setIsHeavyAttacking] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);
  const [isDodgingVisual, setIsDodgingVisual] = useState(false);
  const [isHitReacting, setIsHitReacting] = useState(false);
  const [isDead, setIsDead] = useState(() => (GameState.getState().player?.health ?? 100) <= 0);

  useEffect(() => {
    const handleInteractEvent = () => controller.current.triggerInteractAnimation();
    const handleDamageEvent = () => {
      setIsHitReacting(true);
      setTimeout(() => setIsHitReacting(false), 280);
    };
    const unsubHealth = GameState.subscribe((state) => {
      setIsDead((state.player?.health ?? 100) <= 0);
    });
    const handleAttackEvent = () => {
      const fired = CombatManager.triggerAttack(
        playerRef.current?.position,
        playerRef.current?.rotation?.y || 0
      );
      if (fired) {
        setIsAttacking(true);
        setTimeout(() => setIsAttacking(false), 260);
      }
    };
    const handleHeavyAttackEvent = () => {
      const fired = CombatManager.triggerHeavyAttack(
        playerRef.current?.position,
        playerRef.current?.rotation?.y || 0
      );
      if (fired) {
        setIsAttacking(true);
        setIsHeavyAttacking(true);
        setTimeout(() => {
          setIsAttacking(false);
          setIsHeavyAttacking(false);
        }, 420);
      }
    };
    const handleBlockStart = () => {
      setIsBlocking(true);
      GameState.setPlayerBlocking(true);
      AudioSystem.playPlayerBlock();
    };
    const handleBlockEnd = () => {
      setIsBlocking(false);
      GameState.setPlayerBlocking(false);
    };
    const handleDodgeEvent = () => {
      const didDodge = controller.current.triggerDodge(playerRef.current);
      if (didDodge) {
        setIsDodgingVisual(true);
        setTimeout(() => setIsDodgingVisual(false), 340);
      }
    };

    window.addEventListener('aervyn:player-interact', handleInteractEvent);
    window.addEventListener('aervyn:player-attack', handleAttackEvent);
    window.addEventListener('aervyn:player-heavy-attack', handleHeavyAttackEvent);
    window.addEventListener('aervyn:combat-block-start', handleBlockStart);
    window.addEventListener('aervyn:combat-block-end', handleBlockEnd);
    window.addEventListener('aervyn:player-dodge', handleDodgeEvent);
    window.addEventListener('aervyn:player-damage', handleDamageEvent);

    return () => {
      unsubHealth();
      window.removeEventListener('aervyn:player-interact', handleInteractEvent);
      window.removeEventListener('aervyn:player-attack', handleAttackEvent);
      window.removeEventListener('aervyn:player-heavy-attack', handleHeavyAttackEvent);
      window.removeEventListener('aervyn:combat-block-start', handleBlockStart);
      window.removeEventListener('aervyn:combat-block-end', handleBlockEnd);
      window.removeEventListener('aervyn:player-dodge', handleDodgeEvent);
      window.removeEventListener('aervyn:player-damage', handleDamageEvent);
    };
  }, [playerRef]);

  useFrame((_, rawDelta) => {
    if (!playerRef.current) return;
    if (GameState.getState().currentScene !== 'playing') return;

    const delta = Math.min(rawDelta, 0.05);
    deltaRef.current = delta;

    const input = gatherMovementInput(mobileInput);
    const wasGrounded = controller.current.isGrounded;
    controller.current.update(playerRef.current, input, delta);
    if (!wasGrounded && controller.current.isGrounded) {
      GamepadManager.vibrate({ duration: 60, weakMagnitude: 0.2, strongMagnitude: 0.15 });
    }

    const pos = playerRef.current.position;
    InteractionSystem.update([pos.x, pos.y, pos.z]);

    const isMoving = input.forward !== 0 || input.right !== 0;
    isMovingRef.current = isMoving;
    animStateRef.current = GameState.state.player.animation || 'idle';

    TutorialManager.trackFrame({
      playerPos: [pos.x, pos.y, pos.z],
      isMoving,
      isSprinting: input.sprint && isMoving,
      isGrounded: controller.current.isGrounded,
      jump: input.jump
    });
    if (isMoving && GameState.getState().mission.currentStep === 1) {
      GameState.advanceStep(2);
    }
    if ((input.sprint || input.jump) && GameState.getState().mission.currentStep === 2) {
      GameState.advanceStep(3);
    }
  });

  return (
    <group ref={playerRef} position={[0, 0, 6]}>
      <PlayerRigContent
        visualRootRef={visualRootRef}
        modelUrl={modelUrl}
        isAttacking={isAttacking}
        isHeavyAttacking={isHeavyAttacking}
        isBlocking={isBlocking}
        isDodgingVisual={isDodgingVisual}
        isHitReacting={isHitReacting}
        isDead={isDead}
        animStateRef={animStateRef}
        isMovingRef={isMovingRef}
        deltaRef={deltaRef}
      />
    </group>
  );
}

export default function PlayerCharacter({
  playerRef,
  mobileInput = null,
  modelUrl = null,
  physicsMode = 'rapier'
}) {
  if (physicsMode === 'rapier') {
    return (
      <RapierPlayerCharacter
        playerRef={playerRef}
        mobileInput={mobileInput}
        modelUrl={modelUrl}
      />
    );
  }
  return (
    <KinematicPlayerCharacter
      playerRef={playerRef}
      mobileInput={mobileInput}
      modelUrl={modelUrl}
    />
  );
}
