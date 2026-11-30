import React from 'react';
import ZeroHorizon from './environment/ZeroHorizon';
import SynchronizationMatrix from './objects/SynchronizationMatrix';
import PrimordialCore from './objects/PrimordialCore';
import EncounterManager from '../../enemies/EncounterManager';
import NPCEntity from '../../npcs/NPCEntity';
import StoryTrigger from '../../story/StoryTrigger';
import CollectiblePickup from '../../collectibles/CollectiblePickup';
import SecretDiscoveryTrigger from '../../environment/SecretDiscoveryTrigger';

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

      {/* Zero Horizon Arrival Story Trigger */}
      <StoryTrigger
        triggerId="w4_intro"
        position={[0, 0, 10]}
        radius={5.0}
        cutsceneId="cutscene_final_chapter"
      />

      {/* Original NPC: Aethel — The Chronologist */}
      <NPCEntity
        npcId="chronologist_aethel"
        position={[0, 0, -8]}
      />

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

      {/* 5. World Final Collectibles */}
      <CollectiblePickup
        id="col_wf_secret_01"
        category="secret_artifact"
        name="Secret Artifact: The Primeval Monolith"
        position={[0, 3.5, -28]}
        xpReward={150}
      />

      {/* 6. World Final Environmental Secrets */}
      <SecretDiscoveryTrigger
        id="sec_wf_chronarch_vault"
        position={[0, 1.0, 18]}
        radius={3.5}
        title="Zero Point Void Sanctuary"
      />
      <SecretDiscoveryTrigger
        id="sec_wf_sanctuary_apex"
        position={[0, 8.0, -32]}
        radius={4.0}
        title="The Ascendant Horizon"
      />
    </group>
  );
}
