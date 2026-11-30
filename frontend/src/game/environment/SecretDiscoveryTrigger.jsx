import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import GameState from '../engine/GameState';
import SideMissionManager from '../systems/SideMissionManager';

/**
 * Secret Discovery Environmental Trigger
 * Detects player crossing into hidden alcoves, rooms, or secret switches.
 */
export default function SecretDiscoveryTrigger({
  id,
  position = [0, 1, 0],
  radius = 2.4,
  title = 'Secret Chamber'
}) {
  const [triggered, setTriggered] = useState(false);

  useFrame(() => {
    if (triggered) return;

    const playerPos = GameState.getState().player.position;
    if (!playerPos) return;

    const dx = position[0] - playerPos[0];
    const dy = position[1] - playerPos[1];
    const dz = position[2] - playerPos[2];
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (dist <= radius) {
      setTriggered(true);
      SideMissionManager.discoverSecret(id);
    }
  });

  return (
    <group position={position}>
      {/* Subtle Ancient Floor Inscription Glyphs */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]}>
        <ringGeometry args={[0.6, 1.2, 32]} />
        <meshBasicMaterial
          color={triggered ? '#10B981' : '#F5B942'}
          transparent
          opacity={triggered ? 0.45 : 0.25}
        />
      </mesh>
    </group>
  );
}
