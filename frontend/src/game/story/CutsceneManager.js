/**
 * AERVYN: Echoes of Time - Cinematic Cutscene Manager
 * Data-driven cutscene definitions for world introductions, narrative reveals,
 * boss confrontations, and dual campaign endings with camera choreography.
 */

import CinematicCamera from '../camera/CinematicCamera';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import StoryState from './StoryState';

export const CUTSCENE_REGISTRY = {
  // =========================================================================
  // WORLD 1: THE LOST KINGDOM
  // =========================================================================
  cutscene_w1_intro: {
    id: 'cutscene_w1_intro',
    title: 'THE LOST KINGDOM',
    subtitle: 'Year -840 • Antiquity',
    shots: [
      {
        duration: 3.2,
        cameraPosition: [0, 16, 28],
        targetPosition: [0, 4, -10],
        lerpSpeed: 2.0,
        subtitles: 'Beyond the veil of linear time, the ancient citadel of Aervyn rests in eternal stillness.'
      },
      {
        duration: 3.5,
        cameraPosition: [12, 6, -15],
        targetPosition: [0, 2, -24],
        lerpSpeed: 2.8,
        subtitles: 'Its gates remain sealed by three resonant Energy Fragments, awaiting an attuned bearer.'
      },
      {
        duration: 3.0,
        cameraPosition: [0, 4, 12],
        targetPosition: [0, 1.4, 6],
        lerpSpeed: 3.2,
        subtitles: 'Awaken, Traveler. The continuum calls for your guidance.'
      }
    ],
    completionFlag: 'awakened_in_ruins'
  },

  cutscene_w1_echo: {
    id: 'cutscene_w1_echo',
    title: 'THE FIRST ECHO',
    subtitle: 'Temporal Memory',
    shots: [
      {
        duration: 3.5,
        cameraPosition: [-4, 3, 4],
        targetPosition: [0, 1.2, 0],
        lerpSpeed: 3.0,
        subtitles: 'The Chrono Keystone hums... A spectral memory of the ancient council flickers into view.'
      },
      {
        duration: 4.0,
        cameraPosition: [0, 2.5, -2],
        targetPosition: [0, 1.2, 0],
        shake: 0.15,
        lerpSpeed: 2.5,
        subtitles: '"We did not fall to war. We sealed ourselves to preserve existence from the fracture."'
      }
    ],
    completionFlag: 'witnessed_first_echo',
    loreUnlock: 'mystery_first_echo'
  },

  // =========================================================================
  // WORLD 2: THE BROKEN PRESENT
  // =========================================================================
  cutscene_w2_intro: {
    id: 'cutscene_w2_intro',
    title: 'THE BROKEN PRESENT',
    subtitle: 'Year 2026 • Shattered Metropolis',
    shots: [
      {
        duration: 3.4,
        cameraPosition: [0, 22, 25],
        targetPosition: [0, 6, -20],
        lerpSpeed: 1.8,
        subtitles: 'Emerging through the portal, the world of 2026 is suspended mid-cataclysm.'
      },
      {
        duration: 3.6,
        cameraPosition: [-10, 8, 2],
        targetPosition: [0, 4, -18],
        lerpSpeed: 2.5,
        subtitles: 'Glass skyscrapers hang frozen in mid-air as temporal anomaly fields crackle below.'
      },
      {
        duration: 3.2,
        cameraPosition: [0, 3, 11],
        targetPosition: [0, 1.4, 7],
        lerpSpeed: 3.2,
        subtitles: 'A faint transmission bleeds from the underground lab. A survivor still lives.'
      }
    ],
    completionFlag: 'arrived_in_broken_present'
  },

  // =========================================================================
  // WORLD 3: THE FRACTURED FUTURE
  // =========================================================================
  cutscene_w3_intro: {
    id: 'cutscene_w3_intro',
    title: 'THE FRACTURED FUTURE',
    subtitle: 'Year 3140 • The End of Time',
    shots: [
      {
        duration: 3.6,
        cameraPosition: [0, 24, 28],
        targetPosition: [0, 8, -40],
        lerpSpeed: 1.5,
        subtitles: 'You step into the twilight of the universe. Floating islands drift above an endless cosmic abyss.'
      },
      {
        duration: 3.8,
        cameraPosition: [-16, 12, -20],
        targetPosition: [0, 10, -64],
        lerpSpeed: 2.2,
        subtitles: 'At the heart of the storm stands the Research Spire—throne of THE CHRONARCH.'
      }
    ],
    completionFlag: 'arrived_in_fractured_future'
  },

  // =========================================================================
  // WORLD 3 CLIMAX: CHRONARCH BOSS INTRO
  // =========================================================================
  cutscene_chronarch_intro: {
    id: 'cutscene_chronarch_intro',
    title: 'THE CHRONARCH',
    subtitle: 'Architect of Temporal Stasis',
    shots: [
      {
        duration: 3.5,
        cameraPosition: [0, 8, -48],
        targetPosition: [0, 6, -64],
        lerpSpeed: 2.0,
        subtitles: 'The air turns arctic. Temporal energy gathers into a towering celestial figure.'
      },
      {
        duration: 4.2,
        cameraPosition: [3, 5, -60],
        targetPosition: [0, 5, -64],
        lerpSpeed: 2.8,
        subtitles: '"Why do you struggle for living history, Wanderer? Entropy will consume everything you love."'
      },
      {
        duration: 3.5,
        cameraPosition: [0, 4, -58],
        targetPosition: [0, 4.5, -64],
        shake: 0.25,
        lerpSpeed: 3.5,
        subtitles: '"Accept the beauty of stasis... or be dismantled upon this arena!"'
      }
    ],
    completionFlag: 'chronarch_confronted'
  },

  // =========================================================================
  // WORLD 3 CLIMAX: CHRONARCH DEFEAT
  // =========================================================================
  cutscene_chronarch_defeat: {
    id: 'cutscene_chronarch_defeat',
    title: 'STASIS COLLAPSE',
    subtitle: 'The Gateway to the Singularity',
    shots: [
      {
        duration: 3.5,
        cameraPosition: [0, 6, -58],
        targetPosition: [0, 4, -64],
        shake: 0.35,
        lerpSpeed: 2.5,
        subtitles: 'The Chronarch’s celestial core implodes into radiant stardust.'
      },
      {
        duration: 4.0,
        cameraPosition: [0, 10, -50],
        targetPosition: [0, 5, -64],
        lerpSpeed: 2.0,
        subtitles: '"You have chosen the pain of time... Now witness what lies beyond the horizon."'
      }
    ],
    completionFlag: 'chronarch_defeated',
    loreUnlock: 'lore_chronarch_origin'
  },

  // =========================================================================
  // FINAL CHAPTER: THE ZERO HORIZON
  // =========================================================================
  cutscene_final_chapter: {
    id: 'cutscene_final_chapter',
    title: 'THE ZERO HORIZON',
    subtitle: 'Singularity • Outside Linear Time',
    shots: [
      {
        duration: 3.8,
        cameraPosition: [0, 14, 18],
        targetPosition: [0, 2, -15],
        lerpSpeed: 1.6,
        subtitles: 'You stand at the primordial nexus. Antiquity, Present, and Future mirror beneath your feet.'
      },
      {
        duration: 4.0,
        cameraPosition: [0, 5, -5],
        targetPosition: [0, 3, -18],
        lerpSpeed: 2.5,
        subtitles: 'The Primordial Chrono Core pulses with infinite possibilities, awaiting your decree.'
      }
    ],
    completionFlag: 'entered_zero_horizon'
  },

  // =========================================================================
  // DUAL CAMPAIGN ENDINGS
  // =========================================================================
  cutscene_ending_a: {
    id: 'cutscene_ending_a',
    title: 'DESTINY I: THE GREAT RESTORATION',
    subtitle: 'Sacrifice of the Time Traveler',
    shots: [
      {
        duration: 4.2,
        cameraPosition: [0, 6, -10],
        targetPosition: [0, 3, -20],
        lerpSpeed: 1.8,
        subtitles: 'You channel your vital resonance into the Primordial Core, realigning all three epochs.'
      },
      {
        duration: 4.5,
        cameraPosition: [0, 18, 10],
        targetPosition: [0, 0, 0],
        lerpSpeed: 1.2,
        subtitles: 'The lost citadel breathes. The 2026 metropolis heals. The future horizon dawns in peace.'
      },
      {
        duration: 4.0,
        cameraPosition: [0, 2, 2],
        targetPosition: [0, 1.2, 0],
        lerpSpeed: 2.0,
        subtitles: 'Your physical form disperses into gentle starlight. The timeline remembers you forever.'
      }
    ],
    completionFlag: 'chose_ending_a',
    loreUnlock: 'ending_restoration_lore'
  },

  cutscene_ending_b: {
    id: 'cutscene_ending_b',
    title: 'DESTINY II: THE UNWRITTEN CONTINUUM',
    subtitle: 'The Dawn of Infinite Futures',
    shots: [
      {
        duration: 4.2,
        cameraPosition: [0, 6, -10],
        targetPosition: [0, 3, -20],
        lerpSpeed: 1.8,
        subtitles: 'You shatter the cyclical constraints of causality, fusing the three eras into one vibrant reality.'
      },
      {
        duration: 4.5,
        cameraPosition: [0, 18, 10],
        targetPosition: [0, 0, 0],
        lerpSpeed: 1.2,
        subtitles: 'Ancient stone, modern skyscrapers, and celestial sky islands merge into an uncharted world.'
      },
      {
        duration: 4.0,
        cameraPosition: [0, 3, 2],
        targetPosition: [0, 1.4, 0],
        lerpSpeed: 2.0,
        subtitles: 'No loops. No preordained tragedy. The future is truly unwritten.'
      }
    ],
    completionFlag: 'chose_ending_b',
    loreUnlock: 'ending_new_continuum_lore'
  }
};

class CutsceneManagerSystem {
  constructor() {
    this.activeCutscene = null;
    this.currentSubtitles = '';
    this.subscribers = new Set();
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    for (const sub of this.subscribers) {
      sub({
        isPlaying: Boolean(this.activeCutscene),
        cutscene: this.activeCutscene,
        subtitles: this.currentSubtitles
      });
    }
  }

  isPlaying() {
    return Boolean(this.activeCutscene);
  }

  getCurrentCutscene() {
    return this.activeCutscene;
  }

  playCutscene(cutsceneId, onComplete = null) {
    const cutscene = CUTSCENE_REGISTRY[cutsceneId];
    if (!cutscene) {
      console.warn(`[CutsceneManager] Cutscene '${cutsceneId}' not found.`);
      if (onComplete) onComplete();
      return false;
    }

    this.activeCutscene = cutscene;
    this.currentSubtitles = cutscene.shots[0]?.subtitles || '';

    // Pause player locomotion during cutscene
    GameState.setState({ isCutsceneActive: true });
    AudioSystem.startAmbience?.();

    // Subscribe to camera shot changes to update subtitles
    const unsubCam = CinematicCamera.subscribe(({ shot }) => {
      if (shot?.subtitles) {
        this.currentSubtitles = shot.subtitles;
        this.notify();
      }
    });

    // Start camera sequence
    CinematicCamera.startSequence(cutscene.shots, () => {
      unsubCam();
      this.finishCutscene(cutscene, onComplete);
    });

    this.notify();
    return true;
  }

  skipCutscene() {
    if (!this.activeCutscene) return;
    CinematicCamera.skipSequence();
  }

  finishCutscene(cutscene, onComplete) {
    // Award story flag & lore
    if (cutscene.completionFlag) {
      StoryState.setFlag(cutscene.completionFlag);
    }
    if (cutscene.loreUnlock) {
      StoryState.unlockLore(cutscene.loreUnlock);
    }

    this.activeCutscene = null;
    this.currentSubtitles = '';

    GameState.setState({ isCutsceneActive: false });
    this.notify();

    if (onComplete) {
      onComplete();
    }
  }
}

export const CutsceneManager = new CutsceneManagerSystem();
export default CutsceneManager;
