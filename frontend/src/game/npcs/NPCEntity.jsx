import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import CharacterManager, { NPC_DEFINITIONS } from '../story/CharacterManager';
import DialogueManager from '../story/DialogueManager';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import InteractionSystem from '../systems/InteractionSystem';

/**
 * AERVYN: Echoes of Time - Reusable 3D NPC Entity
 * Renders original narrative characters with distinct attire,
 * procedural breathing/talking animations, spatial billboarding,
 * and seamless proximity dialogue triggers.
 */
export default function NPCEntity({
  npcId = 'archivist_eloria',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  interactionRadius = 3.5
}) {
  const config = NPC_DEFINITIONS[npcId] || NPC_DEFINITIONS.archivist_eloria;

  const npcGroupRef = useRef();
  const headRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const auraRef = useRef();

  const [isNear, setIsNear] = useState(false);
  const [isTalking, setIsTalking] = useState(false);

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
  }, [npcId, position, interactionRadius]);

  const triggerTalk = () => {
    setIsTalking(true);
    CharacterManager.setState(npcId, 'talking');
    AudioSystem.playInteract?.();

    const dialogueId = CharacterManager.getAvailableDialogue(npcId);
    if (dialogueId) {
      DialogueManager.startDialogue(dialogueId, () => {
        setIsTalking(false);
        CharacterManager.setState(npcId, config.defaultState);
      });
    }
  };

  useFrame((state, delta) => {
    if (!npcGroupRef.current) return;

    const time = state.clock.elapsedTime;
    const playerPos = GameState.state.player.position || [0, 0, 0];
    const dist = Math.hypot(playerPos[0] - position[0], playerPos[2] - position[2]);

    const playerClose = dist <= interactionRadius;
    if (playerClose !== isNear) {
      setIsNear(playerClose);
    }

    // 1. Face Player smoothly when in proximity
    if (playerClose || isTalking) {
      const targetAngle = Math.atan2(playerPos[0] - position[0], playerPos[2] - position[2]);
      let diff = targetAngle - npcGroupRef.current.rotation.y;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      npcGroupRef.current.rotation.y += diff * 4 * delta;
    }

    // 2. Procedural Idle & Talking Animation
    const breathe = Math.sin(time * 2.0) * 0.03;
    if (headRef.current) {
      headRef.current.position.y = 1.6 + breathe;
      if (isTalking) {
        headRef.current.rotation.x = Math.sin(time * 6.0) * 0.08;
      } else {
        headRef.current.rotation.x = 0;
      }
    }

    // Gesturing arms while speaking
    if (rightArmRef.current) {
      if (isTalking) {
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

  return (
    <group position={position} rotation={rotation}>
      {/* --- CHARACTER MESH GROUP --- */}
      <group ref={npcGroupRef}>
        {/* Robe / Lower Body */}
        <mesh position={[0, 0.7, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.44, 1.4, 16]} />
          <meshStandardMaterial color="#0B132B" roughness={0.7} metalness={0.2} />
        </mesh>

        {/* Torso & Scholar Cowl */}
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[0.54, 0.55, 0.32]} />
          <meshStandardMaterial color="#1C2541" roughness={0.6} metalness={0.4} />
        </mesh>

        {/* Temporal Mantle Trim */}
        <mesh position={[0, 1.45, 0]}>
          <boxGeometry args={[0.58, 0.12, 0.36]} />
          <meshStandardMaterial
            color={primaryColor}
            emissive={primaryColor}
            emissiveIntensity={1.2}
          />
        </mesh>

        {/* Head & Hood */}
        <group ref={headRef} position={[0, 1.6, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.22, 16, 16]} />
            <meshStandardMaterial color="#1C2541" roughness={0.5} />
          </mesh>

          {/* Luminous Temporal Visor / Mask */}
          <mesh position={[0, 0.02, 0.18]}>
            <boxGeometry args={[0.24, 0.08, 0.08]} />
            <meshStandardMaterial
              color={primaryColor}
              emissive={primaryColor}
              emissiveIntensity={2.5}
            />
          </mesh>
        </group>

        {/* Left Arm (Relaxed) */}
        <group ref={leftArmRef} position={[-0.34, 1.3, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.06, 0.55, 12]} />
            <meshStandardMaterial color="#0B132B" roughness={0.6} />
          </mesh>
        </group>

        {/* Right Arm (Gesturing / Keypad Hand) */}
        <group ref={rightArmRef} position={[0.34, 1.3, 0]}>
          <mesh position={[0, -0.28, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.06, 0.55, 12]} />
            <meshStandardMaterial color="#0B132B" roughness={0.6} />
          </mesh>

          {/* Hand Chrono Talisman Focus */}
          <mesh position={[0, -0.58, 0.05]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial
              color={primaryColor}
              emissive={primaryColor}
              emissiveIntensity={2.0}
            />
          </mesh>
        </group>

        {/* Ambient NPC Light */}
        <pointLight color={primaryColor} intensity={6} distance={5} position={[0, 1.5, 0.4]} />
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
