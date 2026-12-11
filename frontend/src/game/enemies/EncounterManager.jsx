import React, { useState, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import EnemyEntity from './EnemyEntity';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import CombatManager from '../combat/CombatManager';
import api from '../../services/api';

/**
 * AERVYN: Echoes of Time - Encounter Manager
 * Proximity-triggered combat zones that spawn archetype enemies, track wave progress,
 * and validate encounter completion with backend XP awards and persistence.
 */
export default function EncounterManager({
  encounterId,
  worldId = 'lost_kingdom',
  triggerPosition = [0, 0, 0],
  triggerRadius = 12.0,
  enemies = [],
  xpReward = 150,
  encounterTitle = 'Temporal Breach'
}) {
  const [isActive, setIsActive] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [aliveEnemies, setAliveEnemies] = useState([]);
  const hasTriggeredRef = useRef(false);

  // Check if already completed in persistent state
  useEffect(() => {
    const defeated = GameState.getState().defeatedEncounters || [];
    if (defeated.includes(encounterId)) {
      setIsCompleted(true);
    } else {
      setAliveEnemies(enemies.map((e) => e.id));
    }
  }, [encounterId, enemies]);

  // Proximity activation loop
  useFrame(() => {
    if (GameState.getState().currentScene !== 'playing') return;
    if (isCompleted || isActive || hasTriggeredRef.current) return;

    const playerPos = GameState.state.player.position || [0, 0, 0];
    const dist = Math.hypot(
      playerPos[0] - triggerPosition[0],
      playerPos[2] - triggerPosition[2]
    );

    if (dist <= triggerRadius) {
      hasTriggeredRef.current = true;
      setIsActive(true);
      AudioSystem.playPortalActivate?.();

      // Broadcast UI notification
      window.dispatchEvent(
        new CustomEvent('aervyn:encounter-start', {
          detail: { encounterId, title: encounterTitle }
        })
      );
    }
  });

  // Handle individual enemy defeat
  const handleEnemyDefeated = (defeatedEnemyId) => {
    setAliveEnemies((prev) => {
      const remaining = prev.filter((id) => id !== defeatedEnemyId);

      if (remaining.length === 0) {
        // Entire encounter cleared!
        completeEncounter();
      }

      return remaining;
    });
  };

  const completeEncounter = async () => {
    setIsCompleted(true);
    setIsActive(false);

    // 1. Update Client GameState
    GameState.recordDefeatedEncounter(encounterId);
    GameState.addExperience(xpReward);
    AudioSystem.playCollect?.();

    // 2. Spawn celebratory floater
    CombatManager.spawnDamageFloater(
      [triggerPosition[0], triggerPosition[1] + 2.5, triggerPosition[2]],
      `+${xpReward} XP`,
      '#F5B942'
    );

    // 3. Notify UI
    window.dispatchEvent(
      new CustomEvent('aervyn:encounter-complete', {
        detail: { encounterId, title: encounterTitle, xpEarned: xpReward }
      })
    );

    // 4. Synchronize with Backend
    try {
      await api.post('/game/combat/encounter-complete', {
        encounter_id: encounterId,
        world_id: worldId,
        xp_earned: xpReward,
        save_slot: GameState.getState().saveSlot || 1
      });
    } catch (e) {
      console.warn(`[EncounterManager] Encounter complete backend sync error:`, e.message);
    }
  };

  if (isCompleted) {
    return null;
  }

  return (
    <group position={triggerPosition}>
      {/* Visual Proximity Marker before activation */}
      {!isActive && (
        <group position={[0, 0.05, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[triggerRadius - 0.2, triggerRadius, 32]} />
            <meshBasicMaterial
              color="#F5B942"
              transparent
              opacity={0.25}
              side={THREE.DoubleSide}
            />
          </mesh>
          <pointLight color="#F5B942" intensity={2} distance={triggerRadius} />
        </group>
      )}

      {/* Render Active Enemies */}
      {isActive &&
        enemies.map((enemy) => (
          <EnemyEntity
            key={enemy.id}
            id={enemy.id}
            type={enemy.type}
            initialPosition={enemy.position}
            patrolRadius={enemy.patrolRadius || 4.0}
            onDefeated={handleEnemyDefeated}
          />
        ))}
    </group>
  );
}
