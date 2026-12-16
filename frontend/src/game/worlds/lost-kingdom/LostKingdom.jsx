import CastleRuins from './environment/CastleRuins';
import ForestTerrain from './environment/ForestTerrain';
import ForestVegetation from './environment/ForestVegetation';
import UndergroundRuins from './environment/UndergroundRuins';
import WorldEpochZone from './environment/WorldEpochZone';
import TimePortal from './environment/TimePortal';
import AncientEnvironmentDetails from '../../environment/AncientEnvironmentDetails';
import WaterStream from '../../environment/WaterStream';
import Waterfall from '../../environment/Waterfall';
import SpatialAudioSource from '../../audio/SpatialAudioSource';
import ChronoKeystone from './objects/ChronoKeystone';
import EnergyFragment from './objects/EnergyFragment';
import AncientDoor from './objects/AncientDoor';
import PuzzleMechanism from './objects/PuzzleMechanism';
import SymbolSequencePuzzle from '../../puzzles/SymbolSequencePuzzle';
import HiddenTempleDoor from '../../puzzles/HiddenTempleDoor';
import CheckpointStone from './objects/CheckpointStone';
import EncounterManager from '../../enemies/EncounterManager';
import SanctumBossEntity from '../../enemies/SanctumBossEntity';
import TemporalObject from '../../puzzles/TemporalObject';
import TemporalBridgeVault from '../../puzzles/TemporalBridgeVault';
import NPCEntity from '../../npcs/NPCEntity';
import StoryTrigger from '../../story/StoryTrigger';
import CollectiblePickup from '../../collectibles/CollectiblePickup';
import SecretDiscoveryTrigger from '../../environment/SecretDiscoveryTrigger';
import TutorialBeacon3D from './objects/TutorialBeacon3D';
import DestinationMarker3D from './objects/DestinationMarker3D';
import PressurePlateMechanism from './objects/PressurePlateMechanism';

/**
 * World 1: The Lost Kingdom - Full 3D Environment Assembler
 * Assembles castle ruins, forest mountains, interactive keystones, 3 energy fragments,
 * ancient gate, chrono puzzle, and time portal.
 */
export default function LostKingdom() {
  return (
    <group>
      {/* 1. Static Architecture, Terrain & Subterranean Underground Ruins */}
      <CastleRuins />
      <ForestTerrain />
      <ForestVegetation />
      <UndergroundRuins />
      <WorldEpochZone />
      <AncientEnvironmentDetails />
      <TutorialBeacon3D />
      <DestinationMarker3D />

      {/* East Cliffside Waterfall & Flowing River Stream */}
      <Waterfall position={[14, 8, -6]} height={10} width={3.2} color="#38BDF8" />
      <WaterStream position={[14, 0, 4]} width={3.6} length={20} flowSpeed={0.9} />

      {/* 3D Positional Spatial Environmental Audio Emitters */}
      <SpatialAudioSource position={[-18, 3.5, 16]} maxDistance={24} type="birds" baseVolume={0.08} />
      <SpatialAudioSource position={[17, 3.5, 16]} maxDistance={24} type="birds" baseVolume={0.08} />
      <SpatialAudioSource position={[0, 4.0, -6]} maxDistance={26} type="wind_ruins" baseVolume={0.1} />
      <SpatialAudioSource position={[0, 1.5, -24]} maxDistance={16} type="mechanism" baseVolume={0.11} />
      <SpatialAudioSource position={[38, -1.0, -16]} maxDistance={16} type="crypt_crystal" baseVolume={0.12} />

      {/* 2. Step 3 & 4: Chrono Keystone Pedestal & First Echo Story Trigger */}
      <ChronoKeystone position={[0, 0, 0]} />
      <StoryTrigger
        triggerId="w1_echo"
        position={[0, 0, 0]}
        radius={3.2}
        cutsceneId="cutscene_w1_echo"
        visualRune={true}
      />

      {/* 3. Original NPC: Eloria — The Last Archivist */}
      <NPCEntity
        npcId="archivist_eloria"
        position={[-5, 0, 2]}
      />

      {/* 4. Steps 5 & 6: Three Temporal Energy Fragments */}
      {/* Fragment 1: West Colonnade Ruins (beyond Challenge C: Fallen Stone Obstacle) */}
      <EnergyFragment
        id="fragment_antiquity"
        name="Fragment of Antiquity"
        position={[-12, 1.2, 3]}
      />

      {/* Fragment 2: East Cliff Sanctuary (atop Challenge B: Ancient Mountain Path slopes) */}
      <EnergyFragment
        id="fragment_resonance"
        name="Fragment of Resonance"
        position={[17, 4.1, -6]}
      />

      {/* Fragment 3: Deep Ruins Archway */}
      <EnergyFragment
        id="fragment_eternity"
        name="Fragment of Eternity"
        position={[-4, 1.2, -12]}
      />

      {/* 4. Checkpoint Obelisks (Bridge Landing + Courtyard Nexus) */}
      <CheckpointStone
        id="courtyard_bridge_landing"
        name="Courtyard Bridge Landing"
        position={[0, 0, 9.5]}
      />
      <CheckpointStone
        id="courtyard_midpoint"
        name="Courtyard Nexus"
        position={[0, 0, -8]}
      />

      {/* 5. Early Courtyard Vanguard + Main Courtyard Combat Encounter */}
      <EncounterManager
        encounterId="w1_bridge_vanguard"
        worldId="lost_kingdom"
        encounterTitle="Bridge Vanguard Scout"
        triggerPosition={[0, 0, 8.8]}
        triggerRadius={5.2}
        xpReward={80}
        enemies={[
          { id: 'w1_vanguard_1', type: 'temporal_guardian', position: [2.2, 0, 7.0] }
        ]}
      />

      <EncounterManager
        encounterId="w1_courtyard_sentinels"
        worldId="lost_kingdom"
        encounterTitle="Courtyard Guardians"
        triggerPosition={[-3, 0, -10]}
        triggerRadius={10.0}
        xpReward={150}
        enemies={[
          { id: 'w1_guard_1', type: 'temporal_guardian', position: [-4.5, 0, -11] },
          { id: 'w1_skirmish_1', type: 'chrono_skirmisher', position: [-1.5, 0, -11] },
          { id: 'w1_sentinel_1', type: 'ruined_sentinel', position: [-3.0, 0, -13] }
        ]}
      />

      {/* 5b. Underground Ruins Skirmisher Ambush + Subterranean Checkpoint */}
      <CheckpointStone
        id="underground_crypt_entry"
        name="Underground Crypt Landing"
        position={[35.5, -2.8, -11.5]}
      />
      <EncounterManager
        encounterId="w1_underground_ambush"
        worldId="lost_kingdom"
        encounterTitle="Crypt Shadow Ambush"
        triggerPosition={[38.0, -2.8, -15.5]}
        triggerRadius={7.5}
        xpReward={180}
        enemies={[
          { id: 'w1_crypt_skirm_1', type: 'chrono_skirmisher', position: [36.2, -2.8, -14.2] },
          { id: 'w1_crypt_skirm_2', type: 'chrono_skirmisher', position: [39.8, -2.8, -17.5] }
        ]}
      />

      {/* 5c. Puzzle 1 (Courtyard Ancient Symbol Sequence) & Puzzle 3 (Hidden Temple Door) */}
      <SymbolSequencePuzzle />
      <HiddenTempleDoor />

      {/* 6. Real Time Manipulation: Ancient Timeline Dial & Collapsible Sanctum Bridge */}
      <TemporalObject
        puzzleKey="w1_past_dial"
        position={[-9.5, 0, -4]}
        title="Ancient Timeline Dial"
        initialState="present"
        targetState="past"
      />
      <TemporalBridgeVault
        puzzleKey="w1_past_dial"
        restoreState="past"
        position={[-11.5, 0, -4]}
        direction={-1}
        title="Shattered Courtyard Bridge"
      />
      <CollectiblePickup
        id="col_w1_temporal_vault"
        category="ancient_relic"
        name="Temporal Relic: Sunstone Aegis"
        position={[-16.2, 1.1, -4]}
        xpReward={120}
      />

      {/* 7. Step 7: Challenge D (Ancient Pressure Plate) & Ancient Stone Gateway */}
      <PressurePlateMechanism position={[0, 0, -14.8]} />
      <AncientDoor position={[0, 0, -18]} />

      {/* 7b. World 1 Sanctum Boss Encounter: Aethelgard Warden */}
      <SanctumBossEntity
        bossId="w1_warden_boss"
        title="AETHELGARD WARDEN"
        subtitle="Keeper of the Lost Seal"
        worldId="world_1"
        position={[0, 0, -21]}
        maxHealth={180}
        xpReward={350}
        rewardAbilityId="temporal_slow"
        activationRadius={9.5}
        theme="gold"
        unlockCondition={(s) => !!s.objects?.doorUnlocked}
      />

      {/* 8. Step 8: Chrono Alignment Mechanism Puzzle */}
      <PuzzleMechanism position={[0, 0, -24]} />

      {/* 9. Steps 9 & 10: Central Time Portal */}
      <TimePortal position={[0, 5, -31]} />

      {/* 10. World 1 Collectibles (Shards, Memories, Relics) */}
      <CollectiblePickup
        id="col_w1_shard_01"
        category="chrono_shard"
        name="Chrono Shard: Sunken Fountain"
        position={[7, 1.0, 5]}
        xpReward={30}
      />
      <CollectiblePickup
        id="col_w1_shard_02"
        category="chrono_shard"
        name="Chrono Shard: Old Watchtower"
        position={[-9, 2.5, -4]}
        xpReward={30}
      />
      <CollectiblePickup
        id="col_w1_shard_03"
        category="chrono_shard"
        name="Chrono Shard: Royal Garden"
        position={[5, 1.0, -10]}
        xpReward={30}
      />
      <CollectiblePickup
        id="col_w1_shard_04"
        category="chrono_shard"
        name="Chrono Shard: Cloister Arch"
        position={[-6, 1.2, -15]}
        xpReward={30}
      />
      <CollectiblePickup
        id="col_w1_mem_01"
        category="memory_fragment"
        name="Memory Fragment: Coronation Echo"
        position={[1.8, 1.0, 7.6]}
        xpReward={50}
      />
      <CollectiblePickup
        id="col_w1_relic_01"
        category="ancient_relic"
        name="Ancient Relic: Aethelgard Sigil"
        position={[8, 1.5, -14]}
        xpReward={75}
      />

      {/* 11. World 1 Environmental Secrets */}
      <SecretDiscoveryTrigger
        id="sec_w1_hidden_alcove"
        position={[15, 0.8, -5]}
        radius={2.8}
        title="Hidden Waterfall Alcove"
      />
      <SecretDiscoveryTrigger
        id="sec_w1_vault_chamber"
        position={[-12, 0.5, 6]}
        radius={3.0}
        title="Sunken Crypt Entrance"
      />
    </group>
  );
}
