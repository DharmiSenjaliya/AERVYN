import { useRef, useState, useEffect, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import CharacterManager, { NPC_DEFINITIONS } from '../story/CharacterManager';
import DialogueManager from '../story/DialogueManager';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import InteractionSystem from '../systems/InteractionSystem';
import ProductionModel from '../assets/ProductionModel';
import { EntityAnimationDriver } from '../characters/CharacterAnimationMixer';
import { usePBRMaterialProps } from '../materials/PBRMaterialLibrary';

/**
 * AERVYN: Echoes of Time - Reusable 3D NPC Entity
 * Renders Eloria, Kael, Orion, and Aethel with production GLB asset support
 * (idle, talk, walk, interact via EntityAnimationDriver) + distinct PBR silhouettes.
 */
export default function NPCEntity({
  npcId = 'archivist_eloria',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  interactionRadius = 3.5,
  modelUrl = null
}) {
  const config = NPC_DEFINITIONS[npcId] || NPC_DEFINITIONS.archivist_eloria;
  const clothMat = usePBRMaterialProps('characterCloth', [1, 1]);
  const metalMat = usePBRMaterialProps('weatheredMetal', [1, 1]);

  const npcGroupRef = useRef();
  const headRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const auraRef = useRef();
  const externalDriverRef = useRef(null);

  const [isNear, setIsNear] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const interactAnimTimerRef = useRef(0);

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

  const triggerTalk = useCallback(() => {
    setIsTalking(true);
    interactAnimTimerRef.current = 0.65;
    CharacterManager.setState(npcId, 'talking');
    AudioSystem.playInteract?.();

    const dialogueId = CharacterManager.getAvailableDialogue(npcId);
    if (dialogueId) {
      DialogueManager.startDialogue(dialogueId, () => {
        setIsTalking(false);
        CharacterManager.setState(npcId, config.defaultState);
      });
    }
  }, [npcId, config.defaultState]);

  // Register with InteractionSystem
  useEffect(() => {
    const handleInteract = () => {
      const playerPos = GameState.state.player.position || [0, 0, 0];
      const dist = Math.hypot(playerPos[0] - position[0], playerPos[2] - position[2]);

      if (dist <= interactionRadius && !GameState.getState().isDialogueActive) {
        triggerTalk();
      }
    };

    const handleDialogueEnd = (e) => {
      if (e.detail?.treeId) {
        setIsTalking(false);
        CharacterManager.setState(npcId, config.defaultState);
      }
    };

    InteractionSystem.register(npcId, position, interactionRadius, `[E] Speak with ${config.name}`);
    window.addEventListener('aervyn:player-interact', handleInteract);
    window.addEventListener('aervyn:dialogue-end', handleDialogueEnd);

    return () => {
      InteractionSystem.unregister(npcId);
      window.removeEventListener('aervyn:player-interact', handleInteract);
      window.removeEventListener('aervyn:dialogue-end', handleDialogueEnd);
    };
  }, [npcId, position, interactionRadius, config.name, config.defaultState, triggerTalk]);

  useFrame((state, rawDelta) => {
    if (!npcGroupRef.current) return;
    if (GameState.getState().currentScene !== 'playing') return;

    const delta = Math.min(rawDelta, 0.05);
    const time = state.clock.elapsedTime;
    const playerPos = GameState.state.player.position || [0, 0, 0];
    const dist = Math.hypot(playerPos[0] - position[0], playerPos[2] - position[2]);

    const playerClose = dist <= interactionRadius;
    if (playerClose !== isNear) {
      setIsNear(playerClose);
    }
    if (interactAnimTimerRef.current > 0) {
      interactAnimTimerRef.current = Math.max(0, interactAnimTimerRef.current - delta);
    }

    // 1. Face Player smoothly when in proximity
    if (playerClose || isTalking) {
      const targetAngle = Math.atan2(playerPos[0] - position[0], playerPos[2] - position[2]);
      let diff = targetAngle - npcGroupRef.current.rotation.y;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      npcGroupRef.current.rotation.y += diff * 4 * delta;
    }

    // Drive External GLB AnimationMixer if present
    if (externalDriverRef.current && externalDriverRef.current.hasActions()) {
      const npcAnimState =
        interactAnimTimerRef.current > 0 ? 'interact' : isTalking ? 'talk' : 'idle';
      externalDriverRef.current.update(delta, npcAnimState);
    }

    // 2. Procedural Idle, Talking & Interact Animation (Fallback Rig)
    const breathe = Math.sin(time * 2.0) * 0.03;
    if (headRef.current) {
      headRef.current.position.y = 1.6 + breathe;
      if (isTalking) {
        headRef.current.rotation.x = Math.sin(time * 6.0) * 0.08;
      } else if (interactAnimTimerRef.current > 0) {
        headRef.current.rotation.x = 0.22;
      } else {
        headRef.current.rotation.x = 0;
      }
    }

    if (rightArmRef.current) {
      if (interactAnimTimerRef.current > 0) {
        rightArmRef.current.rotation.x = -1.15;
        rightArmRef.current.rotation.z = 0.25;
      } else if (isTalking) {
        rightArmRef.current.rotation.x = -0.8 + Math.sin(time * 4.0) * 0.25;
        rightArmRef.current.rotation.z = 0.3 + Math.cos(time * 3.5) * 0.15;
      } else {
        rightArmRef.current.rotation.x = -breathe;
        rightArmRef.current.rotation.z = 0.1;
      }
    }

    if (auraRef.current) {
      auraRef.current.rotation.y += delta * 0.8;
    }
  });

  const primaryColor = config.color || '#F5B942';
  const robeTone =
    config.meshType === 'scholar_archivist'
      ? '#1B2848'
      : config.meshType === 'engineer_survivor'
      ? '#1A2436'
      : config.meshType === 'celestial_witness'
      ? '#21183C'
      : '#0E1730';

  const proceduralFallbackNpc = (
    <>
      {/* Robe / Lower Attire */}
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <cylinderGeometry
          args={[
            config.meshType === 'engineer_survivor' ? 0.24 : 0.26,
            config.meshType === 'engineer_survivor' ? 0.32 : 0.44,
            1.4,
            16
          ]}
        />
        <meshStandardMaterial {...clothMat} color={robeTone} roughness={0.72} metalness={0.18} />
      </mesh>

      {/* Distinct Torso & Mantle */}
      <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.54, 0.55, 0.32]} />
        <meshStandardMaterial {...clothMat} color={robeTone} roughness={0.62} metalness={0.32} />
      </mesh>
      <mesh position={[0, 1.45, 0]} castShadow>
        <boxGeometry args={[0.6, 0.14, 0.38]} />
        <meshStandardMaterial
          {...metalMat}
          color={primaryColor}
          emissive={primaryColor}
          emissiveIntensity={0.85}
        />
      </mesh>

      {/* Character-Specific Silhouette Accessory */}
      {config.meshType === 'scholar_archivist' && (
        <mesh position={[0.38, 1.12, 0.28]} rotation={[0.3, -0.4, 0.1]} castShadow>
          <boxGeometry args={[0.24, 0.32, 0.06]} />
          <meshStandardMaterial color="#92400E" emissive="#F5B942" emissiveIntensity={0.35} roughness={0.5} />
        </mesh>
      )}
      {config.meshType === 'engineer_survivor' && (
        <mesh position={[0, 1.25, -0.22]} castShadow>
          <boxGeometry args={[0.36, 0.42, 0.18]} />
          <meshStandardMaterial {...metalMat} color="#0F172A" />
        </mesh>
      )}
      {(config.meshType === 'celestial_witness' || config.meshType === 'chronologist_aethel') && (
        <mesh position={[0, 1.55, -0.22]} rotation={[0.1, 0, 0]}>
          <torusGeometry args={[0.45, 0.035, 8, 28]} />
          <meshStandardMaterial color={primaryColor} emissive={primaryColor} emissiveIntensity={1.6} />
        </mesh>
      )}

      {/* Head & Character Crest/Visor */}
      <group ref={headRef} position={[0, 1.6, 0]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshStandardMaterial {...clothMat} color="#1C2541" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.02, 0.18]}>
          <boxGeometry args={[0.24, 0.08, 0.08]} />
          <meshStandardMaterial color={primaryColor} emissive={primaryColor} emissiveIntensity={2.5} />
        </mesh>
      </group>

      {/* Left Arm */}
      <group ref={leftArmRef} position={[-0.34, 1.3, 0]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.06, 0.55, 12]} />
          <meshStandardMaterial {...clothMat} color={robeTone} roughness={0.6} />
        </mesh>
      </group>

      {/* Right Arm + Talisman Focus */}
      <group ref={rightArmRef} position={[0.34, 1.3, 0]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.06, 0.55, 12]} />
          <meshStandardMaterial {...clothMat} color={robeTone} roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.58, 0.05]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color={primaryColor} emissive={primaryColor} emissiveIntensity={2.0} />
        </mesh>
      </group>

      <pointLight color={primaryColor} intensity={6} distance={5} position={[0, 1.5, 0.4]} />
    </>
  );

  return (
    <group position={position} rotation={rotation}>
      <group ref={npcGroupRef}>
        <ProductionModel
          assetKey={`npc_${npcId}`}
          modelUrl={modelUrl}
          onModelReady={handleModelReady}
          fallback={proceduralFallbackNpc}
          lodDistance={70}
        />
      </group>

      {/* --- GROUND RUNIC RESONANCE AURA --- */}
      <group ref={auraRef} position={[0, 0.03, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.8, 0.95, 24]} />
          <meshBasicMaterial
            color={primaryColor}
            transparent
            opacity={isNear ? 0.8 : 0.3}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}
