/**
 * AERVYN: Echoes of Time - Lore & Codex System
 * Manages 8 categories of progressive lore discoveries:
 * Characters, Worlds, Artifacts, Timeline, Chronarch, Temporal Events, Mysteries, Endings.
 */

import StoryState from './StoryState';
import api from '../../services/api';
import GameState from '../engine/GameState';

export const LORE_CATEGORIES = {
  characters: {
    id: 'characters',
    name: 'Characters & Factions',
    color: '#C084FC',
    entries: [
      {
        id: 'char_traveler',
        title: 'The Time Traveler',
        epoch: 'Protagonist',
        excerpt: 'The chosen wanderer gifted with Aegis temporal resonance.',
        details: 'Guided by the ancient echoes of Aervyn, you alone possess the genetic aptitude to navigate fractured epochs without suffering cellular temporal decay.',
        unlockedByDefault: true
      },
      {
        id: 'char_archivist',
        title: 'Eloria — The Last Archivist',
        epoch: 'Timeline I',
        excerpt: 'Records-keeper of the First Citadel who chose slumber over extinction.',
        details: 'Eloria tended the royal libraries of antiquity. When the kingdom collapsed, she stayed behind as an echo, safeguarding the Keystone fragments for an attuned bearer.',
        unlockedByDefault: true
      },
      {
        id: 'char_kael',
        title: 'Kael — The Signal Survivor',
        epoch: 'Timeline II',
        excerpt: 'Chief quantum technician at the New Aethel chronometer facility.',
        details: 'Kael survived the 2026 rupture by sealing himself within the sub-level bunker. He deciphered the strange telemetry signals bleeding backwards from Timeline III.',
        unlockedByDefault: false
      },
      {
        id: 'char_orion',
        title: 'Orion — The Future Witness',
        epoch: 'Timeline III',
        excerpt: 'Last surviving scholar of the celestial floating spires.',
        details: 'Orion documented the universe’s final twilight in the Year 3140. He understood the Chronarch’s tragic reasoning while recognizing that stasis is equivalent to death.',
        unlockedByDefault: false
      },
      {
        id: 'char_aethel',
        title: 'Aethel — The Chronologist',
        epoch: 'Zero Horizon',
        excerpt: 'A transcendent consciousness dwelling outside linear time.',
        details: 'Guardian of the Continuum Synchronization Matrix. Aethel acts as impartial witness to the choices that define the fate of all reality.',
        unlockedByDefault: false
      }
    ]
  },
  worlds: {
    id: 'worlds',
    name: 'Worlds & Eras',
    color: '#38BDF8',
    entries: [
      {
        id: 'world_lost_kingdom',
        title: 'Timeline I: The Lost Kingdom (-840)',
        epoch: 'Antiquity',
        excerpt: 'A majestic mountain fortress shrouded in temporal mist.',
        details: 'A civilization founded upon geothermal energy and early Chrono currents. Its soaring stone arches and marble courtyards now echo with the memory of an eternal autumn.',
        unlockedByDefault: true
      },
      {
        id: 'world_broken_present',
        title: 'Timeline II: The Broken Present (2026)',
        epoch: 'Present Era',
        excerpt: 'A hyper-modern metropolis frozen in mid-cataclysm.',
        details: 'Glass skyscrapers suspended in mid-collapse, suspended water droplets, and automated defense drones wandering deserted highway interchanges.',
        unlockedByDefault: false
      },
      {
        id: 'world_fractured_future',
        title: 'Timeline III: The Fractured Future (3140)',
        epoch: 'Future Horizon',
        excerpt: 'Floating celestial sky islands orbiting a cosmic singularity.',
        details: 'The final redoubt of existence. Defying gravity above an abyssal void, interconnected by shimmering phase-shift bridges and violent time storms.',
        unlockedByDefault: false
      },
      {
        id: 'world_zero_horizon',
        title: 'The Zero Horizon (Singularity)',
        epoch: 'Timeless Realm',
        excerpt: 'A transcendent sanctuary situated outside the flow of entropy.',
        details: 'A reflective crystalline platform mirroring the past, present, and future in harmonic equilibrium. The birthplace of the Primordial Chrono Core.',
        unlockedByDefault: false
      }
    ]
  },
  artifacts: {
    id: 'artifacts',
    name: 'Timeline Artifacts',
    color: '#00D9FF',
    entries: [
      {
        id: 'artifact_keystone',
        title: 'Chrono Keystone of Antiquity',
        epoch: 'Timeline I',
        excerpt: 'The primordial stone key capable of channeling temporal frequencies.',
        details: 'Forged from concentrated crystalline time ore, this talisman enables its bearer to unlock runic seals and channel dormant portals.',
        unlockedByDefault: true
      },
      {
        id: 'artifact_energy_fragments',
        title: 'Temporal Energy Fragments',
        epoch: 'Timeline I',
        excerpt: 'Three resonant fragments scattered across the castle ruins.',
        details: 'When brought together, their harmonic chord unlocks the ancient courtyard gate leading to the portal dais.',
        unlockedByDefault: true
      },
      {
        id: 'artifact_quantum_cores',
        title: 'Quantum Energy Cores',
        epoch: 'Timeline II',
        excerpt: 'High-density isotopic batteries designed to stabilize the Time Core.',
        details: 'Recovered from the subway station, research annex, and elevated train overpass to avert total timeline dissolution.',
        unlockedByDefault: false
      },
      {
        id: 'artifact_chrono_shards',
        title: 'Chrono Shards of Genesis, Flux & Singularity',
        epoch: 'Timeline III',
        excerpt: 'Three celestial crystals required to pierce the Chronarch’s Spire.',
        details: 'Formed from hyper-compressed stellar matter, each shard anchors a specific harmonic phase of the universe.',
        unlockedByDefault: false
      }
    ]
  },
  timeline: {
    id: 'timeline',
    name: 'Continuum Mechanics',
    color: '#F5B942',
    entries: [
      {
        id: 'timeline_rupture',
        title: 'The Tri-Fold Fracture',
        epoch: 'Theory',
        excerpt: 'Why linear causality split into three isolated parallel epochs.',
        details: 'When the ancient Keystone fractured, causality diverged into three self-sustaining loops rather than collapsing entirely, creating the Past, Present, and Future branches.',
        unlockedByDefault: true
      },
      {
        id: 'timeline_harmonic_drift',
        title: 'Harmonic Drift & Anomalies',
        epoch: 'Theory',
        excerpt: 'The danger of contradictory timeline states overlapping.',
        details: 'When conflicting timelines bleed together, physical reality distorts into lethal ground hazards, phantom entities, and temporal shockwaves.',
        unlockedByDefault: false
      }
    ]
  },
  chronarch: {
    id: 'chronarch',
    name: 'The Chronarch',
    color: '#EF4444',
    entries: [
      {
        id: 'lore_chronarch_origin',
        title: 'Guardian of the Final Hour',
        epoch: 'Timeline III',
        excerpt: 'The tragic evolution of the celestial guardian into an architect of stasis.',
        details: 'Constructed to monitor cosmic entropy, the Chronarch’s predictive AI calculated certainty of total extinction. It reasoned that freezing time was the only mathematical guarantee of eternal survival.',
        unlockedByDefault: false
      },
      {
        id: 'lore_chronarch_stasis',
        title: 'The Stasis Dilemma',
        epoch: 'Philosophy',
        excerpt: 'The philosophical debate between eternal stasis and fragile living history.',
        details: 'Is a universe truly saved if nobody inside it can ever take another breath, love, or change? The central dilemma at the heart of the Chronarch’s war.',
        unlockedByDefault: false
      }
    ]
  },
  temporal_events: {
    id: 'temporal_events',
    name: 'Historical Cataclysms',
    color: '#10B981',
    entries: [
      {
        id: 'event_great_sealing',
        title: 'The Great Sealing of Antiquity',
        epoch: 'Timeline I',
        excerpt: 'The noble sacrifice of the First Kingdom elders.',
        details: 'Faced with reality collapse, the elders chose voluntary temporal stasis, sealing their beloved kingdom until a worthy traveler could redeem the Keystone.',
        unlockedByDefault: true
      },
      {
        id: 'event_subway_anomaly',
        title: 'The New Aethel Meltdown',
        epoch: 'Timeline II',
        excerpt: 'The moment the quantum reactor backfired in 2026.',
        details: 'An overloaded zero-point generator sent a shockwave through the city’s underground transport system, creating permanent spatial tears.',
        unlockedByDefault: false
      }
    ]
  },
  mysteries: {
    id: 'mysteries',
    name: 'Cosmic Enigmas',
    color: '#EAB308',
    entries: [
      {
        id: 'mystery_first_echo',
        title: 'The First Echo',
        epoch: 'Unknown',
        excerpt: 'A recurring phantom shadow seen observing the traveler.',
        details: 'In all three epochs, witnesses have caught glimpses of a cloaked silhouette observing major events from the shadows. Could it be an echo of your own future self?',
        unlockedByDefault: true
      },
      {
        id: 'mystery_origin_of_core',
        title: 'Who Forged the Primordial Core?',
        epoch: 'Timeless',
        excerpt: 'The unanswered origin of the zero horizon matrix.',
        details: 'The architecture at the Zero Horizon predates all recorded history. Neither ancient scholars nor futuristic AI could determine who carved the synchronization dais.',
        unlockedByDefault: false
      },
      {
        id: 'lore_symbol_covenant',
        title: 'The Sun, Wave & Crown Covenant',
        epoch: 'Antiquity — 1240 AD',
        excerpt: 'Three sacred emblems binding Aervyn’s subterranean vaults.',
        details: 'Solar Dawn awakens the Tidal Currents before the Sovereign Crown claims eternity. Initiates spoke the runes in order to unseal the deepest archive doors.',
        unlockedByDefault: false
      },
      {
        id: 'lore_underground_crypt',
        title: 'The Subterranean Chronolith Vault',
        epoch: 'Antiquity',
        excerpt: 'Hidden chambers beneath the East Courtyard cliffs.',
        details: 'When surface temples trembled during the Great Fracture, the Archivists sealed their primary Chronolith conduits beneath solid bedrock behind sliding runic stone slabs.',
        unlockedByDefault: false
      },
      {
        id: 'lore_epoch_shift',
        title: 'Resonance of 1240 AD',
        epoch: 'Temporal Shift',
        excerpt: 'Using the Chrono Keystone to walk within an intact memory.',
        details: 'By inverting the Keystone frequency, a bearer temporarily reconstructs intact causeways, ignited braziers, and forgotten inscriptions as they stood before the fall.',
        unlockedByDefault: false
      }
    ]
  },
  endings: {
    id: 'endings',
    name: 'Destinies of Time',
    color: '#EC4899',
    entries: [
      {
        id: 'ending_restoration_lore',
        title: 'Destiny I: The Great Restoration',
        epoch: 'Restoration',
        excerpt: 'The sacred balance restored at the cost of personal erasure.',
        details: 'The past, present, and future timelines are realigned into seamless linear progression. The traveler dissipates into temporal stardust, remembered only by the echoes.',
        unlockedByDefault: false
      },
      {
        id: 'ending_new_continuum_lore',
        title: 'Destiny II: The Unwritten Horizon',
        epoch: 'New Era',
        excerpt: 'The shattering of cyclical destiny in favor of free will.',
        details: 'All three epochs merge into a single, boundless reality where past and future co-exist, free from predestined falls and open to unwritten history.',
        unlockedByDefault: false
      }
    ]
  }
};

class LoreManagerSystem {
  getCategories() {
    return LORE_CATEGORIES;
  }

  isEntryUnlocked(entryId) {
    return StoryState.isLoreUnlocked(entryId);
  }

  async unlockEntry(entryId) {
    if (!StoryState.isLoreUnlocked(entryId)) {
      StoryState.unlockLore(entryId);

      try {
        await api.post('/game/story/lore-unlock', {
          save_slot: GameState.getState().saveSlot || 1,
          lore_id: entryId
        });
      } catch {
        // offline or guest session
      }
    }
  }

  getUnlockedCount() {
    let total = 0;
    let unlocked = 0;

    for (const cat of Object.values(LORE_CATEGORIES)) {
      for (const entry of cat.entries) {
        total++;
        if (StoryState.isLoreUnlocked(entry.id)) {
          unlocked++;
        }
      }
    }

    return { unlocked, total, percentage: Math.round((unlocked / total) * 100) };
  }
}

export const LoreManager = new LoreManagerSystem();
export default LoreManager;
