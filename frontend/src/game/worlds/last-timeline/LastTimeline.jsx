import React from 'react';
import ZeroHorizon from './environment/ZeroHorizon';
import SynchronizationMatrix from './objects/SynchronizationMatrix';
import PrimordialCore from './objects/PrimordialCore';
import EncounterManager from '../../enemies/EncounterManager';

/**
 * World 4: The Last Timeline (The Zero Horizon) — Master 3D Assembler
 * Transcendent celestial sanctuary outside linear time.
 * Integrates the Zero Horizon environmental nexus, Continuum Synchronization Matrix,
 * and the Primordial Chrono Core.
 */
export default function LastTimeline({ playerRef }) {
  return (
    <group>
      {/* 1. Transcendent Celestial Sanctuary Environment */}
      <ZeroHorizon />

      {/* 2. Primordial Trial Combat Encounter */}
      <EncounterManager
        encounterId="w4_primordial_trial"
        worldId="last_timeline"
        encounterTitle="Primordial Trial of Time"
        triggerPosition={[0, 0, -14]}
        triggerRadius={12.0}
        xpReward={400}
        enemies={[
          { id: 'w4_sentinel_1', type: 'primordial_sentinel', position: [-4, 0, -16] },
          { id: 'w4_sentinel_2', type: 'primordial_sentinel', position: [4, 0, -16] }
        ]}
      />

      {/* 3. Step 2: Continuum Synchronization Matrix Puzzle */}
      <SynchronizationMatrix />

      {/* 4. Step 3 & 4: Primordial Chrono Core & The Nexus Decision */}
      <PrimordialCore />
    </group>
  );
}
