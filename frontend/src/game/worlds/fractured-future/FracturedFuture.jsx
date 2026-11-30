import React from 'react';
import FloatingIslands from './environment/FloatingIslands';
import TimeStorm from './environment/TimeStorm';
import FloatingDebrisField from '../../environment/FloatingDebrisField';
import EnergyBridge from '../../environment/EnergyBridge';
import TimeLabyrinth from './environment/TimeLabyrinth';
import ResearchSpire from './environment/ResearchSpire';
import BossArena from './environment/BossArena';
import ChronoBeacon from './objects/ChronoBeacon';
import PhaseBridgeTerminal from './objects/PhaseBridgeTerminal';
import ChronoShard from './objects/ChronoShard';
import LabyrinthSwitch from './objects/LabyrinthSwitch';
import ArchiveTerminal from './objects/ArchiveTerminal';
import TimelineEngine from './objects/TimelineEngine';
import ChronarchBoss from './boss/ChronarchBoss';
import EncounterManager from '../../enemies/EncounterManager';
import NPCEntity from '../../npcs/NPCEntity';
import StoryTrigger from '../../story/StoryTrigger';
import CollectiblePickup from '../../collectibles/CollectiblePickup';
import SecretDiscoveryTrigger from '../../environment/SecretDiscoveryTrigger';

/**
 * World 3: The Fractured Future — Master 3D Assembler
 * Integrates floating celestial islands, atmospheric storm, 7 mission objectives, and the Chronarch boss encounter.
 */
export default function FracturedFuture({ playerRef }) {
  return (
    <group>
      {/* 1. Atmospheric Time Storm & Sky Nebula */}
      <TimeStorm />

      {/* Dynamic Floating Crystalline Debris Field */}
      <FloatingDebrisField count={18} center={[0, 8, -25]} spread={[40, 14, 50]} />

      {/* Luminous Energy Phase Bridge */}
      <EnergyBridge position={[0, 4.8, -16]} width={3.4} length={14} color="#00D9FF" />

      {/* 2. Floating Celestial Islands & Skywalk Bridges */}
      <FloatingIslands />

      {/* World 3 Arrival Story Trigger */}
      <StoryTrigger
        triggerId="w3_intro"
        position={[0, 5, 20]}
        radius={5.0}
        cutsceneId="cutscene_w3_intro"
      />

      {/* Original NPC: Orion — The Future Witness */}
      <NPCEntity
        npcId="witness_orion"
        position={[12, 5, 10]}
      />

      {/* 3. Mission 1: Arrival at the End of Time — Chrono Beacon */}
      <ChronoBeacon />

      {/* 4. Mission 2: The Fallen Sky City — Phase Bridge Terminal */}
      <PhaseBridgeTerminal />

      {/* 5. Mission 3: The Three Chrono Shards */}
      {/* A. Genesis Shard (West Overlook Island) */}
      <ChronoShard
        id="shard_genesis"
        name="Chrono Shard of Genesis"
        position={[16, 5, 12]}
        color="#F5B942"
        emissive="#D48800"
      />
      {/* B. Flux Shard (East Anomaly Island) */}
      <ChronoShard
        id="shard_flux"
        name="Chrono Shard of Flux"
        position={[-18, 4, -14]}
        color="#C084FC"
        emissive="#7047FF"
      />
      {/* C. Singularity Shard (Deep Bastion Island) */}
      <ChronoShard
        id="shard_singularity"
        name="Chrono Shard of Singularity"
        position={[16, 3, -18]}
        color="#00D9FF"
        emissive="#00D9FF"
      />

      {/* 6. Mission 4: The Time Labyrinth Structure & 3 Switches */}
      <TimeLabyrinth />
      <LabyrinthSwitch
        switchKey="alpha"
        label="Resonator Switch Alpha"
        position={[-8, 2, -26]}
        color="#F5B942"
      />
      <LabyrinthSwitch
        switchKey="beta"
        label="Resonator Switch Beta"
        position={[8, 2, -26]}
        color="#00D9FF"
      />
      <LabyrinthSwitch
        switchKey="gamma"
        label="Resonator Switch Gamma"
        position={[0, 2, -35]}
        color="#C084FC"
      />

      {/* 7. Mission 5: Central Research Spire & Archive Terminal */}
      <ResearchSpire />
      <ArchiveTerminal />

      {/* 8. Spire Vanguard Combat Encounter */}
      <EncounterManager
        encounterId="w3_spire_guardians"
        worldId="fractured_future"
        encounterTitle="Research Spire Vanguard"
        triggerPosition={[0, 2, -45]}
        triggerRadius={12.0}
        xpReward={250}
        enemies={[
          { id: 'w3_hunter_1', type: 'chrono_hunter', position: [-4, 2, -47] },
          { id: 'w3_hunter_2', type: 'chrono_hunter', position: [4, 2, -47] },
          { id: 'w3_warden_1', type: 'future_warden', position: [0, 2, -50] }
        ]}
      />

      {/* 9. Mission 6: The Final Confrontation — Arena & The Chronarch Boss */}
      <BossArena />
      <ChronarchBoss playerRef={playerRef} />

      {/* 10. Mission 7: The Fractured Future — Master Timeline Engine Dais */}
      <TimelineEngine />

      {/* 11. World 3 Collectibles */}
      <CollectiblePickup
        id="col_w3_shard_01"
        category="chrono_shard"
        name="Chrono Shard: Spire Pinnacle"
        position={[0, 16.5, -30]}
        xpReward={40}
      />
      <CollectiblePickup
        id="col_w3_shard_02"
        category="chrono_shard"
        name="Chrono Shard: Labyrinth Core"
        position={[-12, 5.2, -6]}
        xpReward={40}
      />
      <CollectiblePickup
        id="col_w3_shard_03"
        category="chrono_shard"
        name="Chrono Shard: Nebula Verge"
        position={[18, 5.2, 5]}
        xpReward={40}
      />
      <CollectiblePickup
        id="col_w3_mem_01"
        category="memory_fragment"
        name="Memory Fragment: The Final Warning"
        position={[2, 5.2, 14]}
        xpReward={60}
      />
      <CollectiblePickup
        id="col_w3_rec_01"
        category="future_record"
        name="Future Record: The Chronarch Genesis"
        position={[-6, 12.5, -28]}
        xpReward={90}
      />

      {/* 12. World 3 Environmental Secrets */}
      <SecretDiscoveryTrigger
        id="sec_w3_floating_shrine"
        position={[22, 6.0, -18]}
        radius={3.2}
        title="Floating Celestial Shrine"
      />
      <SecretDiscoveryTrigger
        id="sec_w3_spire_apex"
        position={[0, 18.0, -32]}
        radius={3.5}
        title="Spire Upper Perch"
      />
    </group>
  );
}
