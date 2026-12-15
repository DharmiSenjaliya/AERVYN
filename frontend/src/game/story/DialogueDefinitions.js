/**
 * AERVYN: Echoes of Time - Branching Dialogue Definitions
 * Original character dialogue trees with branching choices, audio blip keys,
 * emotion portraits, prerequisite flags, and consequences.
 */

export const DIALOGUE_DATABASE = {
  // =========================================================================
  // WORLD 1: THE LAST ARCHIVIST — ELORIA
  // =========================================================================
  eloria_intro: {
    id: 'eloria_intro',
    npcId: 'archivist_eloria',
    speaker: 'Eloria',
    title: 'The Last Archivist',
    color: '#F5B942',
    nodes: {
      root: {
        text: 'Step carefully, traveler. The stones of this courtyard have slumbered for eight centuries... yet your footsteps wake temporal echoes long thought silent.',
        emotion: 'solemn',
        choices: [
          {
            id: 'c1_who',
            text: 'Who are you, and what destroyed this kingdom?',
            nextNode: 'truth_node',
            consequence: { flag: 'discovered_kingdom_truth', rapport: 1 }
          },
          {
            id: 'c1_portal',
            text: 'I seek the central portal ahead. How is it opened?',
            nextNode: 'portal_node',
            consequence: { rapport: 1 }
          },
          {
            id: 'c1_duty',
            text: 'I carry the Chrono Keystone. I will restore this continuum.',
            nextNode: 'duty_node',
            consequence: { flag: 'accepted_timeline_duty', rapport: 2 }
          }
        ]
      },
      truth_node: {
        text: 'It was not war or famine that broke these arches. It was time itself. Our scholars drew too deeply from the subterranean Chrono currents. When the Keystone fractured, our kingdom was sealed away to prevent reality from unraveling.',
        emotion: 'sorrow',
        loreUnlock: 'lore_ancient_kingdom',
        choices: [
          {
            id: 'c1_portal_followup',
            text: 'Where are the fragments needed to break the seal?',
            nextNode: 'portal_node'
          }
        ]
      },
      portal_node: {
        text: 'Three resonant Energy Fragments lie scattered across the colonnades and cliff overlooks. Also investigate the East Underground Crypt below the archway, and once you hold the Keystone, press [T] to glimpse 1240 AD in the Past Epoch.',
        emotion: 'instructive',
        choices: [
          {
            id: 'c1_finish',
            text: 'I understand. I will find the fragments.',
            nextNode: 'close_node'
          }
        ]
      },
      duty_node: {
        text: 'You speak with the resolve of the ancient Wardens. The Keystone chosen well. But be warned: the timelines beyond this gate are far more fractured than this peaceful ruin.',
        emotion: 'hopeful',
        loreUnlock: 'prologue_origin',
        choices: [
          {
            id: 'c1_finish',
            text: 'I am ready. Guide me.',
            nextNode: 'portal_node'
          }
        ]
      },
      close_node: {
        text: 'May the continuum preserve your steps. Return to me once the fragments sing together.',
        emotion: 'calm',
        isEnd: true
      }
    }
  },

  eloria_post_fragments: {
    id: 'eloria_post_fragments',
    npcId: 'archivist_eloria',
    speaker: 'Eloria',
    title: 'The Last Archivist',
    color: '#F5B942',
    nodes: {
      root: {
        text: 'I hear their resonance! The three fragments are united once more in your pouch. The gate ahead will yield to their harmonic tone.',
        emotion: 'proud',
        choices: [
          {
            id: 'c_farewell',
            text: 'Thank you, Eloria. What lies beyond the portal?',
            nextNode: 'warning_node'
          }
        ]
      },
      warning_node: {
        text: 'A world of steel and glass, torn apart by modern hands trying to tame what they could not comprehend. Tread with vigilance, Traveler.',
        emotion: 'serious',
        isEnd: true
      }
    }
  },

  // =========================================================================
  // WORLD 2: THE SIGNAL SURVIVOR — KAEL
  // =========================================================================
  kael_intro: {
    id: 'kael_intro',
    npcId: 'survivor_kael',
    speaker: 'Kael',
    title: 'The Signal Survivor',
    color: '#00D9FF',
    nodes: {
      root: {
        text: 'Hold it right there! Don’t move! ...Wait. You’re not one of those warped patrol drones. Where did you come from? Your gear looks like ancient clockwork.',
        emotion: 'alert',
        choices: [
          {
            id: 'k1_origin',
            text: 'I came through the portal from Antiquity. What happened to this city?',
            nextNode: 'cataclysm_node',
            consequence: { flag: 'learned_about_broken_present', rapport: 1 }
          },
          {
            id: 'k1_sabotage',
            text: 'Who breached this underground lab bulkhead?',
            nextNode: 'sabotage_node',
            consequence: { flag: 'learned_about_chronarch', rapport: 1 }
          }
        ]
      },
      cataclysm_node: {
        text: 'This was New Aethel in 2026. The world’s first quantum chronometer facility. Three months ago, a feedback surge shattered the spacetime grid. Towers froze in mid-collapse. Anyone caught in the shockwaves vanished or turned into anomaly apparitions.',
        emotion: 'troubled',
        loreUnlock: 'lore_broken_metropolis',
        choices: [
          {
            id: 'k1_repair',
            text: 'Can the central Time Core still be stabilized?',
            nextNode: 'repair_node'
          }
        ]
      },
      sabotage_node: {
        text: 'The breach wasn’t internal. A signal bled backward through the continuum from Timeline III. An entity called THE CHRONARCH overrode our safeguards, harvesting our energy to build its own sanctuary at the end of time.',
        emotion: 'fearful',
        loreUnlock: 'lore_chronarch',
        choices: [
          {
            id: 'k1_repair_from_sabotage',
            text: 'Then I must repair the Time Core and follow this signal.',
            nextNode: 'repair_node'
          }
        ]
      },
      repair_node: {
        text: 'You will need three Quantum Energy Cores scattered across the highway, research annex, and elevated train platform. Insert them into the central reactor to forge a gateway into the future.',
        emotion: 'determined',
        choices: [
          {
            id: 'k1_close',
            text: 'Stay safe, Kael. I will bring the cores.',
            nextNode: 'close_node',
            consequence: { flag: 'saved_survivor' }
          }
        ]
      },
      close_node: {
        text: 'Take this decrypter frequency. Watch the electric anomaly fields on the streets—they’ll tear through you unless you phase-shift quickly.',
        emotion: 'calm',
        isEnd: true
      }
    }
  },

  // =========================================================================
  // WORLD 3: THE FUTURE WITNESS — ORION
  // =========================================================================
  orion_intro: {
    id: 'orion_intro',
    npcId: 'witness_orion',
    speaker: 'Orion',
    title: 'The Future Witness',
    color: '#C084FC',
    nodes: {
      root: {
        text: 'You have finally arrived at the edge of the void. Look out across these drifting spires. This is the Year 3140... the last breath of the universe.',
        emotion: 'contemplative',
        choices: [
          {
            id: 'o1_chronarch_truth',
            text: 'Why does the Chronarch seek to freeze all of time?',
            nextNode: 'chronarch_truth_node',
            consequence: { flag: 'understood_chronarch', rapport: 1 }
          },
          {
            id: 'o1_weakness',
            text: 'How can I penetrate his celestial defenses?',
            nextNode: 'tactics_node',
            consequence: { rapport: 1 }
          }
        ]
      },
      chronarch_truth_node: {
        text: 'He does not crave ruin, Traveler. He watched the cosmos suffer heat death, entropy, and endless tragedies. He believes that absolute stasis is mercy—that a universe suspended in crystal stillness is spared from death.',
        emotion: 'sorrow',
        choices: [
          {
            id: 'o1_refute',
            text: 'A frozen world is a graveyard. History must flow forward.',
            nextNode: 'moral_forward_node',
            consequence: { flag: 'opposed_stasis', rapport: 2 }
          },
          {
            id: 'o1_understand',
            text: 'Perhaps he was driven mad by witnessing the end of everything.',
            nextNode: 'tactics_node',
            consequence: { flag: 'pities_chronarch' }
          }
        ]
      },
      moral_forward_node: {
        text: 'I prayed you would say that. True existence requires change, even if change brings pain. You carry the warmth of living history in your Keystone.',
        emotion: 'inspired',
        choices: [
          {
            id: 'o1_to_tactics',
            text: 'Tell me how to defeat him.',
            nextNode: 'tactics_node'
          }
        ]
      },
      tactics_node: {
        text: 'His energy armor is invulnerable during flight. But when he unleashes his ground shockwaves, his central Chrono Core overheats, exposing him for four seconds. Jump over his shockwave, then strike with all your might!',
        emotion: 'tactical',
        choices: [
          {
            id: 'o1_close',
            text: 'Four seconds is all I need. Watch the horizon, Orion.',
            nextNode: 'close_node'
          }
        ]
      },
      close_node: {
        text: 'Take down the three resonator switches in the Labyrinth to unlock his Spire. The timeline remembers you, Wanderer.',
        emotion: 'solemn',
        isEnd: true
      }
    }
  },

  // =========================================================================
  // WORLD 3 CLIMAX: THE CHRONARCH CONFRONTATION
  // =========================================================================
  chronarch_encounter: {
    id: 'chronarch_encounter',
    npcId: 'the_chronarch',
    speaker: 'The Chronarch',
    title: 'Architect of Temporal Stasis',
    color: '#EF4444',
    nodes: {
      root: {
        text: 'You have crossed three dying worlds to stand before me, bearer of the Keystone. Do you not see the futility of your pilgrimage? Time is an agonizing decay.',
        emotion: 'majestic',
        choices: [
          {
            id: 'ch1_free',
            text: 'Stillness is not salvation. The worlds deserve their future.',
            nextNode: 'clash_node',
            consequence: { flag: 'defied_chronarch' }
          },
          {
            id: 'ch1_why',
            text: 'Why condemn everyone to an eternity of frozen solitude?',
            nextNode: 'philosophy_node'
          }
        ]
      },
      philosophy_node: {
        text: 'In stasis, no child starves. No empire crumbles. No tears fall across ruined graves. I offer an immortal portrait of existence, untouched by entropy.',
        emotion: 'tragic',
        choices: [
          {
            id: 'ch1_reject',
            text: 'A portrait has no heartbeat. I will shatter your cage!',
            nextNode: 'clash_node'
          }
        ]
      },
      clash_node: {
        text: 'Then let the continuum judge between us! If your living warmth can withstand the cold of eternity, prove it upon this arena!',
        emotion: 'wrathful',
        isEnd: true
      }
    }
  },

  // =========================================================================
  // FINAL CHAPTER: THE CHRONOLOGIST — AETHEL (AT ZERO HORIZON)
  // =========================================================================
  aethel_judgment: {
    id: 'aethel_judgment',
    npcId: 'chronologist_aethel',
    speaker: 'Aethel',
    title: 'The Chronologist',
    color: '#38BDF8',
    nodes: {
      root: {
        text: 'Welcome, Traveler, to the Zero Horizon. Here, at the primordial nexus where time was first conceived, all three epochs mirror your reflection.',
        emotion: 'transcendent',
        choices: [
          {
            id: 'ae_matrix',
            text: 'The Chronarch has fallen. What must be done with the Primordial Core?',
            nextNode: 'decision_node'
          }
        ]
      },
      decision_node: {
        text: 'Two paths lie open to you. In the first, you may bind the three timelines back into their historical order—sacrificing your own presence in time to preserve history. In the second, you may shatter the old continuum and weave an entirely new, unwritten future.',
        emotion: 'reverent',
        loreUnlock: 'lore_primordial_core',
        choices: [
          {
            id: 'ae_ending_a_hint',
            text: 'Tell me of the Restoration.',
            nextNode: 'ending_a_info'
          },
          {
            id: 'ae_ending_b_hint',
            text: 'Tell me of the New Continuum.',
            nextNode: 'ending_b_info'
          }
        ]
      },
      ending_a_info: {
        text: 'The past, present, and future will heal. The people of antiquity, modern 2026, and the far horizon will live their natural lives. But your name will fade into legend.',
        emotion: 'solemn',
        choices: [
          {
            id: 'ae_proceed',
            text: 'I understand my responsibility.',
            nextNode: 'close_node'
          }
        ]
      },
      ending_b_info: {
        text: 'All three epochs merge into a single, vibrant, unpredictable reality. No loops. No predetermined falls. An uncharted horizon where destiny is newly forged.',
        emotion: 'hopeful',
        choices: [
          {
            id: 'ae_proceed',
            text: 'I understand my responsibility.',
            nextNode: 'close_node'
          }
        ]
      },
      close_node: {
        text: 'Approach the Primordial Core when you are ready. The choice belongs to you alone.',
        emotion: 'calm',
        isEnd: true
      }
    }
  }
};

export default DIALOGUE_DATABASE;
