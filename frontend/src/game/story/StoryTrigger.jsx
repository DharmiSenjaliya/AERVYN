import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GameState from '../engine/GameState';
import StoryState from './StoryState';
import CutsceneManager from './CutsceneManager';
import DialogueManager from './DialogueManager';
import LoreManager from './LoreManager';

/**
 * AERVYN: Echoes of Time - Reusable 3D Spatial Story Trigger
 * Proximity volume that triggers cinematic cutscenes, dialogues,
 * story flags, or lore unlocks when entered by the player.
 */
export default function StoryTrigger({
  triggerId,
  position = [0, 0, 0],
  radius = 3.5,
  cutsceneId = null,
  dialogueId = null,
  flagToSet = null,
  loreToUnlock = null,
  once = true,
  visualRune = false
}) {
  const [triggered, setTriggered] = useState(
    once && triggerId ? StoryState.hasFlag(`trigger_${triggerId}`) : false
  );

  const runeRef = useRef();

  useFrame((state, delta) => {
    if (triggered) return;

    const playerPos = GameState.state.player.position || [0, 0, 0];
    const dist = Math.hypot(
      playerPos[0] - position[0],
      playerPos[2] - position[2]
    );

    if (dist <= radius) {
      setTriggered(true);
      if (once && triggerId) {
        StoryState.setFlag(`trigger_${triggerId}`);
      }

      if (flagToSet) {
        StoryState.setFlag(flagToSet);
      }

      if (loreToUnlock) {
        LoreManager.unlockEntry(loreToUnlock);
      }

      if (cutsceneId) {
        CutsceneManager.playCutscene(cutsceneId);
      } else if (dialogueId) {
        DialogueManager.startDialogue(dialogueId);
      }
    }

    if (visualRune && runeRef.current) {
      runeRef.current.rotation.z += delta * 0.5;
    }
  });

  if (triggered && !visualRune) return null;

  return (
    <group position={position}>
      {visualRune && !triggered && (
        <group position={[0, 0.05, 0]}>
          <mesh ref={runeRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[radius * 0.8, radius, 32]} />
            <meshBasicMaterial
              color="#00D9FF"
              transparent
              opacity={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
          <pointLight color="#00D9FF" intensity={3} distance={radius * 1.5} />
        </group>
      )}
    </group>
  );
}
