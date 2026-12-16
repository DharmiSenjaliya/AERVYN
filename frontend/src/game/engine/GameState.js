/**
 * AERVYN: Echoes of Time - Multi-World Game State Manager
 * Reactive state store supporting World 1 (The Lost Kingdom) and World 2 (The Broken Present),
 * dynamic mission tracking, inventory, health/damage system, and backend persistence.
 */

import AudioSystem from '../systems/AudioSystem';

class GameStateManager {
  constructor() {
    this.listeners = new Set();
    this.worldConfigs = {
      world_1: {
        id: 'world_1',
        name: 'World 1: The Lost Kingdom',
        spawn: [0, 0.3, 21.5],
        checkpoint: { id: 'south_bridge_approach', name: 'Broken Bridge Approach', position: [0, 0.3, 21.5] },
        mission: {
          id: 'mission_1',
          title: 'The Forgotten Awakening',
          currentStep: 1,
          totalSteps: 10,
          currentObjective: 'Enter the ancient world and explore the Forgotten Courtyard.',
          completedObjectives: [],
          stepDescriptions: {
            1: 'Enter the ancient world: Move with [W/A/S/D] or Joystick to explore the Forgotten Courtyard.',
            2: 'Explore the surroundings: Sprint with [Shift] and Jump with [Space].',
            3: 'Investigate the Ancient Pedestal at the heart of the stone ruins.',
            4: 'Interact [E] with the Chrono Keystone on the ancient pedestal.',
            5: 'Explore the ruins to collect 3 Temporal Energy Fragments (0/3).',
            6: 'Collect the remaining Temporal Energy Fragments to unseal the gateway.',
            7: 'Find the Ancient Stone Gateway and channel the fragments into the runic lock [E].',
            8: 'Enter the Inner Sanctum and align the Chrono Alignment Mechanism [E].',
            9: 'Reach the marked Time Portal Dais destination and awaken the gateway [E].',
            10: 'Step into the marked Active Time Portal to complete The Forgotten Awakening!'
          }
        }
      },
      world_2: {
        id: 'world_2',
        name: 'World 2: The Broken Present',
        spawn: [0, 0, 12],
        checkpoint: { id: 'highway_overlook', name: 'Shattered Highway Overlook', position: [0, 0, 12] },
        mission: {
          id: 'mission_2',
          title: 'The Broken Present',
          currentStep: 1,
          totalSteps: 7,
          currentObjective: 'Mission 1: Arrival in the Broken City — Locate the damaged city access terminal.',
          completedObjectives: [],
          stepDescriptions: {
            1: 'Mission 1: Arrival in the Broken City — Locate and interact [E] with the damaged access terminal.',
            2: 'Mission 2: The Lost Signal — Locate the communication relay station and activate emergency power.',
            3: 'Mission 3: Energy Recovery — Explore the ruins to recover 3 Quantum Energy Cores (0/3).',
            4: 'Mission 4: The Underground Lab — Unlock the security bulkhead and enter the subterranean research lab.',
            5: 'Mission 5: The Time Anomaly — Navigate the temporal distortion zone and align the phase prisms.',
            6: 'Mission 6: Repair the Time Core — Install all 3 Energy Cores into the Central Time Core reactor [E].',
            7: 'Mission 7: World Completion — Step through the stabilized temporal gateway!'
          }
        }
      },
      world_3: {
        id: 'world_3',
        name: 'World 3: The Fractured Future',
        spawn: [0, 2, 24],
        checkpoint: { id: 'end_of_time_landing', name: 'Landing Sky Island', position: [0, 2, 24] },
        mission: {
          id: 'mission_3',
          title: 'The Fractured Future',
          currentStep: 1,
          totalSteps: 7,
          currentObjective: 'Mission 1: Arrival at the End of Time — Locate and calibrate the Chrono Beacon [E].',
          completedObjectives: [],
          stepDescriptions: {
            1: 'Mission 1: Arrival at the End of Time — Locate and calibrate the Chrono Beacon [E].',
            2: 'Mission 2: The Fallen Sky City — Cross the sky bridge and activate the Phase Bridge Terminal [E].',
            3: 'Mission 3: The Three Chrono Shards — Recover 3 Chrono Shards across the floating islands (0/3).',
            4: 'Mission 4: The Time Labyrinth — Solve the 3 temporal resonator switches to open the Spire Gate.',
            5: 'Mission 5: The Chronarch\'s Secret — Access the Chrono Archive Terminal inside the Research Spire.',
            6: 'Mission 6: The Final Confrontation — Defeat THE CHRONARCH in the Timeline Engine Arena!',
            7: 'Mission 7: The Fractured Future — Restore the Master Timeline Engine to seal the cosmic fracture!'
          }
        }
      },
      world_final: {
        id: 'world_final',
        name: 'World 4: The Last Timeline',
        spawn: [0, 2, 20],
        checkpoint: { id: 'zero_horizon_arrival', name: 'Zero Horizon Sanctum', position: [0, 2, 20] },
        mission: {
          id: 'mission_final',
          title: 'The Last Timeline',
          currentStep: 1,
          totalSteps: 4,
          currentObjective: 'Step 1: The Zero Horizon — Cross the celestial bridge toward the Primordial Chrono Core.',
          completedObjectives: [],
          stepDescriptions: {
            1: 'Step 1: The Zero Horizon — Cross the celestial bridge toward the Primordial Chrono Core.',
            2: 'Step 2: Continuum Synchronization — Align the 3 Epoch Keystones (Antiquity, Quantum, Singularity) [E].',
            3: 'Step 3: The Nexus Decision — Harmonize the Primordial Core and choose the fate of reality [E].',
            4: 'Step 4: Epilogue — Witness the destiny of Aervyn.'
          }
        }
      }
    };

    const initialWorld = 'world_1';
    const cfg = this.worldConfigs[initialWorld];

    this.state = {
      currentScene: 'menu',
      worldId: cfg.id,
      worldName: cfg.name,

      player: {
        position: [...cfg.spawn],
        rotation: 0,
        health: 100,
        maxHealth: 100,
        stamina: 100,
        maxStamina: 100,
        chronoEnergy: 100,
        maxChronoEnergy: 100,
        isGrounded: true,
        isSprinting: false,
        isMoving: false,
        isInvulnerable: false,
        isBlocking: false,
        animation: 'idle'
      },

      unlockedAbilities: ['time_pulse', 'chrono_dash'],
      combatStats: {
        enemiesDefeated: 0,
        encountersCleared: 0,
        damageDealt: 0
      },
      puzzleStates: {},
      defeatedEncounters: [],

      mission: { ...cfg.mission },

      inventory: {
        items: [],
        fragmentsCollected: 0,
        hasKeystone: false,
        quantumCoresCollected: 0,
        chronoShardsCollected: 0
      },

      boss: {
        active: false,
        name: 'THE CHRONARCH',
        subtitle: 'Architect of Temporal Stasis',
        health: 100,
        maxHealth: 100,
        phase: 1,
        isVulnerable: false
      },

      objects: {
        // World 1
        doorUnlocked: false,
        puzzleSolved: false,
        puzzleDials: [45, 180, 270],
        portalActive: false,
        portalCharging: false,

        // World 2
        terminalHacked: false,
        commRelayActivated: false,
        labBulkheadUnlocked: false,
        phasePuzzleSolved: false,
        timeCoreRepaired: false,
        world2GatewayActive: false,

        // World 3
        beaconCalibrated: false,
        phaseBridgeActive: false,
        labyrinthSwitches: { alpha: false, beta: false, gamma: false },
        labyrinthSolved: false,
        archiveTerminalAccessed: false,
        bossArenaUnlocked: false,
        bossDefeated: false,
        timelineEngineRestored: false,

        // World Final (The Last Timeline)
        synchronizationMatrix: {
          antiquity: false,
          quantum: false,
          singularity: false,
          solved: false
        },
        primordialCoreStabilized: false
      },

      endingSelected: null,
      campaignCompleted: false,
      storyJournal: [
        'prologue_origin',
        'lore_time_energy',
        'lore_ancient_kingdom'
      ],
      activeDialogue: null,

      checkpoint: { ...cfg.checkpoint },
      interactionPrompt: null,
      playtimeSeconds: 0,
      sessionXp: 0,
      tutorialCompleted: false,
      damageFlash: false,
      saveSlot: 1,
      saveStatus: 'idle', // 'idle' | 'saving' | 'saved' | 'local_guest' | 'offline_delayed' | 'save_failed_retrying' | 'save_failed' | 'save_conflict'
      saveErrorMessage: '',
      saveRetrySeconds: 0,
      lastSavedTime: null,

      settings: (() => {
        const base = {
          masterVolume: 0.8,
          musicVolume: 0.6,
          sfxVolume: 0.8,
          ambienceVolume: 0.7,
          voiceVolume: 0.85,
          uiVolume: 0.75,
          mouseSensitivity: 1.0,
          mobileSensitivity: 1.0,
          invertY: false,
          toggleSprint: false,
          toggleBlock: false,
          cameraShake: true,
          screenEffectsIntensity: 'full',
          graphicsQuality: 'high',
          cameraDistance: 7.0,
          subtitles: true,
          subtitleSize: 'medium',
          subtitleBackground: 'subtle',
          subtitleDurationMin: 2.5,
          subtitleShowSpeaker: true,
          highContrast: false,
          reducedMotion: false,
          textScale: 1.0,
          uiLanguage: 'gu',
          subtitleLanguage: 'gu',
          keybindings: {
            forward: 'w',
            backward: 's',
            left: 'a',
            right: 'd',
            jump: ' ',
            sprint: 'Shift',
            interact: 'e',
            attack: 'f',
            dodge: 'q',
            inventory: 'i',
            journal: 'j'
          }
        };
        try {
          const raw = localStorage.getItem('aervyn_game_settings_v2');
          if (raw) {
            const parsed = JSON.parse(raw);
            return {
              ...base,
              ...parsed,
              masterVolume: parsed.masterVolume !== undefined ? parsed.masterVolume / 100 : base.masterVolume,
              musicVolume: parsed.musicVolume !== undefined ? parsed.musicVolume / 100 : base.musicVolume,
              sfxVolume: parsed.sfxVolume !== undefined ? parsed.sfxVolume / 100 : base.sfxVolume,
              ambienceVolume: (parsed.ambienceVolume !== undefined ? parsed.ambienceVolume : parsed.ambientVolume) !== undefined
                ? (parsed.ambienceVolume !== undefined ? parsed.ambienceVolume : parsed.ambientVolume) / 100
                : base.ambienceVolume,
              voiceVolume: parsed.voiceVolume !== undefined ? parsed.voiceVolume / 100 : base.voiceVolume,
              uiVolume: parsed.uiVolume !== undefined ? parsed.uiVolume / 100 : base.uiVolume
            };
          }
        } catch {
          /* ignore */
        }
        return base;
      })()
    };
  }

  getState() {
    return this.state;
  }

  setState(updates) {
    this.state = {
      ...this.state,
      ...updates
    };
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  // Switch Active World (world_1 or world_2)
  setWorld(worldId) {
    const cfg = this.worldConfigs[worldId] || this.worldConfigs.world_1;
    this.setState({
      worldId: cfg.id,
      worldName: cfg.name,
      player: {
        ...this.state.player,
        position: [...cfg.spawn],
        health: 100
      },
      mission: {
        ...cfg.mission,
        currentStep: 1,
        currentObjective: cfg.mission.stepDescriptions[1],
        completedObjectives: []
      },
      checkpoint: { ...cfg.checkpoint },
      interactionPrompt: null
    });
  }

  setInteractionPrompt(prompt) {
    if (JSON.stringify(this.state.interactionPrompt) !== JSON.stringify(prompt)) {
      this.state.interactionPrompt = prompt;
      this.notify();
    }
  }

  // Add session/local XP safely for offline or reward notifications
  addExperience(amount = 0) {
    const delta = Math.max(0, Number(amount) || 0);
    if (delta <= 0) return this.state.sessionXp || 0;
    const next = (this.state.sessionXp || 0) + delta;
    this.setState({ sessionXp: next });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('aervyn:xp-gained', { detail: { amount: delta, total: next } }));
    }
    return next;
  }

  // Add Chrono Energy
  addChronoEnergy(amount) {
    const current = this.state.player.chronoEnergy;
    const max = this.state.player.maxChronoEnergy || 100;
    const next = Math.min(max, current + amount);
    if (next !== current) {
      this.state.player.chronoEnergy = next;
      this.notify();
    }
  }

  // Consume Chrono Energy
  consumeChronoEnergy(amount) {
    const current = this.state.player.chronoEnergy;
    const next = Math.max(0, current - amount);
    this.state.player.chronoEnergy = next;
    this.notify();
    return next;
  }

  // Set Player Invulnerability
  setPlayerInvulnerable(invulnerable, durationMs = 0) {
    this.state.player.isInvulnerable = invulnerable;
    this.notify();
    if (invulnerable && durationMs > 0) {
      setTimeout(() => {
        this.state.player.isInvulnerable = false;
        this.notify();
      }, durationMs);
    }
  }

  // Set Player Blocking state
  setPlayerBlocking(isBlocking) {
    this.state.player.isBlocking = isBlocking;
    this.notify();
  }

  // Heal player
  healPlayer(amount) {
    const max = this.state.player.maxHealth || 100;
    this.state.player.health = Math.min(max, this.state.player.health + amount);
    this.notify();
  }

  // Damage player with blocking reduction and invulnerability guard
  damagePlayer(amount) {
    if (this.state.player.isInvulnerable) return;

    let finalAmount = amount;
    if (this.state.player.isBlocking) {
      finalAmount = Math.round(amount * 0.2); // 80% damage reduction while blocking!
      AudioSystem.playPlayerBlock?.();
    } else if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('aervyn:player-damage', { detail: { amount: finalAmount } }));
    }

    const currentHealth = this.state.player.health;
    const newHealth = Math.max(0, currentHealth - finalAmount);

    this.setState({
      damageFlash: true,
      player: {
        ...this.state.player,
        health: newHealth
      }
    });

    setTimeout(() => {
      this.setState({ damageFlash: false });
    }, 220);

    if (typeof window !== 'undefined' && finalAmount > 0) {
      window.dispatchEvent(new CustomEvent('aervyn:player-damaged', { detail: { amount: finalAmount } }));
    }

    if (newHealth <= 0) {
      this.setScene('gameover');
    }
  }

  setUnlockedAbilities(abilities) {
    this.setState({ unlockedAbilities: abilities });
  }

  recordEnemyDefeated(count = 1) {
    const stats = this.state.combatStats || { enemiesDefeated: 0, encountersCleared: 0, damageDealt: 0 };
    stats.enemiesDefeated += count;
    this.setState({ combatStats: { ...stats } });
  }

  recordDefeatedEncounter(encounterId) {
    const current = this.state.defeatedEncounters || [];
    if (!current.includes(encounterId)) {
      const stats = this.state.combatStats || { enemiesDefeated: 0, encountersCleared: 0, damageDealt: 0 };
      stats.encountersCleared = (stats.encountersCleared || 0) + 1;
      this.setState({
        defeatedEncounters: [...current, encounterId],
        combatStats: { ...stats }
      });
    }
  }

  setPuzzleState(puzzleKey, val) {
    const states = { ...this.state.puzzleStates, [puzzleKey]: val };
    this.setState({ puzzleStates: states });
  }

  // World 1: Collect Energy Fragment
  collectFragment(fragmentId, name) {
    const existing = this.state.inventory.items.find((item) => item.id === fragmentId);
    if (!existing) {
      const items = [...this.state.inventory.items, { id: fragmentId, name, type: 'fragment' }];
      const count = items.filter((i) => i.type === 'fragment').length;

      this.setState({
        inventory: {
          ...this.state.inventory,
          items,
          fragmentsCollected: count
        }
      });

      if (count >= 3 && this.state.mission.currentStep <= 6) {
        this.advanceStep(7);
      } else if (count > 0 && this.state.mission.currentStep === 5) {
        this.state.mission.currentObjective = `Search the ruins to collect 3 Temporal Energy Fragments (${count}/3).`;
        this.notify();
      }
    }
  }

  // World 2: Collect Quantum Energy Core
  collectQuantumCore(coreId, name) {
    const existing = this.state.inventory.items.find((item) => item.id === coreId);
    if (!existing) {
      const items = [...this.state.inventory.items, { id: coreId, name, type: 'quantum_core' }];
      const count = items.filter((i) => i.type === 'quantum_core').length;

      this.setState({
        inventory: {
          ...this.state.inventory,
          items,
          quantumCoresCollected: count
        }
      });

      if (count >= 3 && this.state.mission.currentStep === 3) {
        this.advanceStep(4);
      } else if (count > 0 && this.state.mission.currentStep === 3) {
        this.state.mission.currentObjective = `Mission 3: Energy Recovery — Recover 3 Quantum Energy Cores (${count}/3).`;
        this.notify();
      }
    }
  }

  // World 3: Collect Chrono Shard
  collectChronoShard(shardId, name) {
    const existing = this.state.inventory.items.find((item) => item.id === shardId);
    if (!existing) {
      const items = [...this.state.inventory.items, { id: shardId, name, type: 'chrono_shard' }];
      const count = items.filter((i) => i.type === 'chrono_shard').length;

      this.setState({
        inventory: {
          ...this.state.inventory,
          items,
          chronoShardsCollected: count
        }
      });

      if (count >= 3 && this.state.mission.currentStep === 3) {
        this.advanceStep(4);
      } else if (count > 0 && this.state.mission.currentStep === 3) {
        this.state.mission.currentObjective = `Mission 3: The Three Chrono Shards — Recover 3 Chrono Shards (${count}/3).`;
        this.notify();
      }
    }
  }

  // World 3: Labyrinth Switch Toggle
  setLabyrinthSwitch(switchKey, active = true) {
    const updatedSwitches = {
      ...this.state.objects.labyrinthSwitches,
      [switchKey]: active
    };
    const allActive = updatedSwitches.alpha && updatedSwitches.beta && updatedSwitches.gamma;

    this.setState({
      objects: {
        ...this.state.objects,
        labyrinthSwitches: updatedSwitches,
        labyrinthSolved: allActive
      }
    });

    if (allActive && this.state.mission.currentStep === 4) {
      this.advanceStep(5);
    }
  }

  // World 3: Boss Combat State
  setBossActive(active = true) {
    this.setState({
      boss: {
        ...this.state.boss,
        active
      }
    });
  }

  setBossVulnerable(isVulnerable = true) {
    this.setState({
      boss: {
        ...this.state.boss,
        isVulnerable
      }
    });
  }

  damageBoss(amount) {
    if (!this.state.boss.active) return;
    const currentHp = this.state.boss.health;
    const newHp = Math.max(0, currentHp - amount);

    let nextPhase = 1;
    if (newHp <= 30) nextPhase = 3;
    else if (newHp <= 65) nextPhase = 2;

    this.setState({
      boss: {
        ...this.state.boss,
        health: newHp,
        phase: nextPhase
      }
    });

    if (newHp <= 0) {
      this.setState({
        boss: {
          ...this.state.boss,
          health: 0,
          active: true
        },
        objects: {
          ...this.state.objects,
          bossDefeated: true
        }
      });
      AudioSystem.playVictory();
      this.advanceStep(7);
    }
  }

  // Advance step for current active mission
  advanceStep(stepNumber) {
    if (stepNumber > this.state.mission.currentStep) {
      const stepDesc = this.state.mission.stepDescriptions[stepNumber] || '';
      const completed = [...this.state.mission.completedObjectives, this.state.mission.currentStep];

      this.setState({
        mission: {
          ...this.state.mission,
          currentStep: stepNumber,
          currentObjective: stepDesc,
          completedObjectives: completed
        }
      });

      if (stepNumber >= 2 && stepDesc && typeof window !== 'undefined') {
        AudioSystem.playUISuccess?.();
        window.dispatchEvent(
          new CustomEvent('aervyn:objective-updated', {
            detail: { step: stepNumber, text: stepDesc }
          })
        );
      }
    }
  }

  setCheckpoint(id, name, position) {
    this.setState({
      checkpoint: { id, name, position }
    });
  }

  // World 4: Continuum Synchronization Matrix Keystone Alignment
  alignEpochKeystone(epochKey) {
    if (!['antiquity', 'quantum', 'singularity'].includes(epochKey)) return;

    const currentMatrix = this.state.objects.synchronizationMatrix || {};
    if (currentMatrix[epochKey]) return; // Already aligned

    const updated = {
      ...currentMatrix,
      [epochKey]: true
    };
    const allSolved = updated.antiquity && updated.quantum && updated.singularity;
    updated.solved = allSolved;

    this.setState({
      objects: {
        ...this.state.objects,
        synchronizationMatrix: updated
      }
    });

    // Journal Unlock based on Keystone
    const journalMap = {
      antiquity: 'artifact_antiquity_keystone',
      quantum: 'artifact_quantum_flux',
      singularity: 'artifact_singularity_shard'
    };
    if (journalMap[epochKey]) {
      this.unlockJournalEntry(journalMap[epochKey]);
    }

    if (allSolved) {
      AudioSystem.playMatrixComplete();
      this.unlockJournalEntry('lore_primordial_core');
      this.advanceStep(3);
    } else {
      AudioSystem.playMatrixAlign();
    }
  }

  // World 4: Choose Temporal Ending (Ending A or Ending B)
  setEnding(endingKey) {
    if (!['ending_a', 'ending_b'].includes(endingKey)) return;

    AudioSystem.playEndingDecision();
    this.unlockJournalEntry(`destiny_${endingKey}`);

    this.setState({
      endingSelected: endingKey,
      campaignCompleted: true,
      objects: {
        ...this.state.objects,
        primordialCoreStabilized: true
      }
    });

    this.advanceStep(4);
  }

  // Story Journal System
  unlockJournalEntry(entryId) {
    if (!entryId) return;
    const current = this.state.storyJournal || [];
    if (!current.includes(entryId)) {
      this.setState({
        storyJournal: [...current, entryId]
      });
    }
  }

  // Cinematic Dialogue System
  startDialogue(dialogue) {
    this.setState({
      activeDialogue: dialogue
    });
  }

  closeDialogue() {
    this.setState({
      activeDialogue: null
    });
  }

  setScene(scene) {
    this.setState({ currentScene: scene });
  }

  reset() {
    const cfg = this.worldConfigs[this.state.worldId] || this.worldConfigs.world_1;
    this.setState({
      currentScene: 'playing',
      player: {
        ...this.state.player,
        position: [...cfg.spawn],
        health: 100,
        stamina: 100,
        chronoEnergy: 100
      },
      mission: {
        ...cfg.mission,
        currentStep: 1,
        currentObjective: cfg.mission.stepDescriptions[1],
        completedObjectives: []
      },
      inventory: {
        items: [],
        fragmentsCollected: 0,
        hasKeystone: false,
        quantumCoresCollected: 0,
        chronoShardsCollected: 0
      },
      boss: {
        active: false,
        name: 'THE CHRONARCH',
        subtitle: 'Architect of Temporal Stasis',
        health: 100,
        maxHealth: 100,
        phase: 1,
        isVulnerable: false
      },
      objects: {
        doorUnlocked: false,
        puzzleSolved: false,
        puzzleDials: [45, 180, 270],
        portalActive: false,
        portalCharging: false,
        terminalHacked: false,
        commRelayActivated: false,
        labBulkheadUnlocked: false,
        phasePuzzleSolved: false,
        timeCoreRepaired: false,
        world2GatewayActive: false,
        beaconCalibrated: false,
        phaseBridgeActive: false,
        labyrinthSwitches: { alpha: false, beta: false, gamma: false },
        labyrinthSolved: false,
        archiveTerminalAccessed: false,
        bossArenaUnlocked: false,
        bossDefeated: false,
        timelineEngineRestored: false,
        synchronizationMatrix: { antiquity: false, quantum: false, singularity: false, solved: false },
        primordialCoreStabilized: false
      },
      endingSelected: null,
      campaignCompleted: false,
      activeDialogue: null,
      interactionPrompt: null
    });
  }

  setSaveSlot(slot) {
    this.setState({ saveSlot: Math.max(1, Math.min(4, parseInt(slot, 10) || 1)) });
  }

  setSaveStatus(status, details = {}) {
    this.setState({
      saveStatus: status,
      lastSavedTime: status === 'saved' ? Date.now() : this.state.lastSavedTime,
      ...details
    });
  }
}

export const GameState = new GameStateManager();
export default GameState;
