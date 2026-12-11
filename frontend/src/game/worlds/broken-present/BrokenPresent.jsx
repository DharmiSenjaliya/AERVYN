import DestroyedCity from './environment/DestroyedCity';
import UndergroundLab from './environment/UndergroundLab';
import TimeAnomalyZone from './environment/TimeAnomalyZone';
import CityEnvironmentDetails from '../../environment/CityEnvironmentDetails';
import ElectricalArc from '../../vfx/ElectricalArc';
import CityTerminal from './objects/CityTerminal';
import CommRelay from './objects/CommRelay';
import QuantumEnergyCore from './objects/QuantumEnergyCore';
import LabBulkhead from './objects/LabBulkhead';
import PhaseAlignmentPuzzle from './objects/PhaseAlignmentPuzzle';
import CentralTimeCore from './objects/CentralTimeCore';
import TimelineGateway from './objects/TimelineGateway';
import SecurityDrone from './hazards/SecurityDrone';
import TemporalAnomalyField from './hazards/TemporalAnomalyField';
import CheckpointStone from '../lost-kingdom/objects/CheckpointStone';
import EncounterManager from '../../enemies/EncounterManager';
import SanctumBossEntity from '../../enemies/SanctumBossEntity';
import TemporalObject from '../../puzzles/TemporalObject';
import TemporalBridgeVault from '../../puzzles/TemporalBridgeVault';
import TemporalHazardField from '../../hazards/TemporalHazardField';
import NPCEntity from '../../npcs/NPCEntity';
import StoryTrigger from '../../story/StoryTrigger';
import CollectiblePickup from '../../collectibles/CollectiblePickup';
import SecretDiscoveryTrigger from '../../environment/SecretDiscoveryTrigger';

/**
 * World 2: The Broken Present - Master 3D Environment Assembler
 * Assembles destroyed futuristic metropolis, underground laboratory, time distortion zones,
 * 7-mission story progression, security drone hazards, and the Central Time Core.
 */
export default function BrokenPresent() {
  return (
    <group>
      {/* 1. Environment & Architecture */}
      <DestroyedCity />
      <CityEnvironmentDetails />
      <UndergroundLab position={[0, 0, -28]} />
      <TimeAnomalyZone position={[0, 0, -10]} />

      {/* Damaged Electrical Conduits & Sparks */}
      <ElectricalArc start={[-4.5, 1.8, 6]} end={[-3.5, 0.4, 6]} sparkColor="#00D9FF" frequency={2.8} />
      <ElectricalArc start={[4.2, 1.6, -8]} end={[3.6, 0.3, -8]} sparkColor="#38BDF8" frequency={3.2} />

      {/* World 2 Opening Story Trigger */}
      <StoryTrigger
        triggerId="w2_intro"
        position={[0, 0, 8]}
        radius={4.5}
        cutsceneId="cutscene_w2_intro"
      />

      {/* Original NPC: Kael — The Signal Survivor */}
      <NPCEntity
        npcId="survivor_kael"
        position={[-3, 0, -17]}
      />

      {/* 2. Mission 1: City Access Terminal */}
      <CityTerminal position={[0, 0, 7]} />

      {/* 3. Mission 2: Lost Signal Comm Relay Station */}
      <CommRelay position={[-12, 0, -4]} />

      {/* 4. Mission 3: 3 Quantum Energy Cores */}
      {/* Core 1: Alpha Core on Ruined Highway */}
      <QuantumEnergyCore
        id="core_alpha"
        name="Alpha Quantum Core"
        position={[12, 1.2, 2]}
      />

      {/* Core 2: Beta Core in Research Annex */}
      <QuantumEnergyCore
        id="core_beta"
        name="Beta Quantum Core"
        position={[-8, 1.2, -14]}
      />

      {/* Core 3: Gamma Core on Elevated Platform */}
      <QuantumEnergyCore
        id="core_gamma"
        name="Gamma Quantum Core"
        position={[10, 2.0, -12]}
      />

      {/* 5. Highway Checkpoint Nexus */}
      <CheckpointStone
        id="highway_checkpoint"
        name="Highway Checkpoint Nexus"
        position={[0, 0, 4]}
      />

      {/* 6. Mission 4: Underground Lab Armored Bulkhead */}
      <LabBulkhead position={[0, 0, -20]} />

      {/* 7. Combat Encounter: Bulkhead Breach */}
      <EncounterManager
        encounterId="w2_bulkhead_drones"
        worldId="broken_present"
        encounterTitle="Bulkhead Anomaly Breach"
        triggerPosition={[0, 0, -18]}
        triggerRadius={11.0}
        xpReward={200}
        enemies={[
          { id: 'w2_drone_1', type: 'time_warped_drone', position: [-3, 0, -19] },
          { id: 'w2_drone_2', type: 'time_warped_drone', position: [3, 0, -19] },
          { id: 'w2_anomaly_1', type: 'anomaly_entity', position: [0, 0, -21] }
        ]}
      />

      {/* 8. Mission 5: Phase Alignment Environmental Puzzle */}
      <PhaseAlignmentPuzzle position={[0, 0, -28]} />

      {/* 9. Dynamic Hazard Field & Time-Shifted Quantum Conduit Vault */}
      <TemporalHazardField position={[6, 0, -6]} radius={3.2} />
      <TemporalObject
        puzzleKey="w2_reactor_conduit"
        position={[8.5, 0, -6]}
        title="Quantum Conduit Synchronizer"
        initialState="present"
        targetState="future"
      />
      <TemporalBridgeVault
        puzzleKey="w2_reactor_conduit"
        restoreState="future"
        position={[11.5, 0, -6]}
        direction={1}
        title="Damaged Overpass Span"
      />
      <CollectiblePickup
        id="col_w2_conduit_core"
        category="secret_artifact"
        name="Zero-Point Conduit Shard"
        position={[16.2, 1.1, -6]}
        xpReward={140}
      />

      {/* 9b. World 2 Boss Encounter: Omega Sentinel MK-II */}
      <SanctumBossEntity
        bossId="w2_omega_boss"
        title="OMEGA SENTINEL MK-II"
        subtitle="Sub-Level Reactor Guardian"
        worldId="world_2"
        position={[0, 0, -32]}
        maxHealth={240}
        xpReward={500}
        rewardAbilityId="time_freeze"
        activationRadius={9.5}
        theme="quantum"
        unlockCondition={(s) => !!s.objects?.phasePuzzleSolved}
      />

      {/* 10. Mission 6: Central Time Core Reactor */}
      <CentralTimeCore position={[0, 4.5, -36]} />

      {/* 11. Mission 7: Stabilized Timeline Gateway Portal */}
      <TimelineGateway position={[0, 4.5, -42]} />

      {/* 12. Environmental Threats & Hazards */}
      {/* Patrol Drone on Highway */}
      <SecurityDrone startPos={[-4, 3.2, 8]} endPos={[4, 3.2, 8]} speed={1.6} />

      {/* Temporal Anomaly Electric Field */}
      <TemporalAnomalyField position={[-5, 0, -2]} radius={2.8} />

      {/* 13. World 2 Collectibles */}
      <CollectiblePickup
        id="col_w2_shard_01"
        category="chrono_shard"
        name="Chrono Shard: Ruined Overpass"
        position={[-8, 3.2, 2]}
        xpReward={35}
      />
      <CollectiblePickup
        id="col_w2_shard_02"
        category="chrono_shard"
        name="Chrono Shard: Sublevel Generator"
        position={[11, 0.8, -12]}
        xpReward={35}
      />
      <CollectiblePickup
        id="col_w2_shard_03"
        category="chrono_shard"
        name="Chrono Shard: Collapsed Highway"
        position={[-5, 1.2, -22]}
        xpReward={35}
      />
      <CollectiblePickup
        id="col_w2_mem_01"
        category="memory_fragment"
        name="Memory Fragment: The Evacuation Order"
        position={[4, 1.0, 9]}
        xpReward={55}
      />
      <CollectiblePickup
        id="col_w2_relic_01"
        category="ancient_relic"
        name="Ancient Relic: Prototype Chrono-Core"
        position={[-10, 1.2, -15]}
        xpReward={80}
      />

      {/* 14. World 2 Environmental Secrets */}
      <SecretDiscoveryTrigger
        id="sec_w2_collapsed_bunker"
        position={[14, 0.5, 3]}
        radius={3.0}
        title="Subway Station Alpha"
      />
      <SecretDiscoveryTrigger
        id="sec_w2_vent_duct"
        position={[-14, 1.0, -18]}
        radius={3.0}
        title="Secure Research Vault"
      />
    </group>
  );
}
