/**
 * AERVYN: Echoes of Time - Chapter Progression Manager
 * Coordinates overarching campaign chapters, progression gates,
 * and narrative arc summaries across all 4 worlds and dual endings.
 */

import StoryState from './StoryState';
import GameState from '../engine/GameState';

export const CHAPTERS = {
  PROLOGUE: {
    id: 'PROLOGUE',
    number: 0,
    title: 'The Temporal Awakening',
    worldId: 'world_1',
    description: 'Awaken in the ancient ruins of Aervyn as the first temporal currents stir.',
    requiredFlags: []
  },
  THE_LOST_KINGDOM: {
    id: 'THE_LOST_KINGDOM',
    number: 1,
    title: 'The Lost Kingdom',
    worldId: 'world_1',
    description: 'Explore the citadel of antiquity, meet the Last Archivist, and breach the ancient temporal gate.',
    requiredFlags: ['awakened_in_ruins']
  },
  THE_BROKEN_PRESENT: {
    id: 'THE_BROKEN_PRESENT',
    number: 2,
    title: 'The Broken Present',
    worldId: 'world_2',
    description: 'Investigate the shattered metropolis of 2026, assist the Signal Survivor, and stabilize the central Time Core.',
    requiredFlags: ['cleared_world_1']
  },
  THE_FRACTURED_FUTURE: {
    id: 'THE_FRACTURED_FUTURE',
    number: 3,
    title: 'The Fractured Future',
    worldId: 'world_3',
    description: 'Traverse the floating sky islands at the end of time, hear the Future Witness, and confront THE CHRONARCH.',
    requiredFlags: ['cleared_world_2']
  },
  THE_LAST_TIMELINE: {
    id: 'THE_LAST_TIMELINE',
    number: 4,
    title: 'The Last Timeline (Zero Horizon)',
    worldId: 'world_final',
    description: 'Stand at the singularity outside linear time, harmonize the Continuum Matrix, and decide the fate of existence.',
    requiredFlags: ['chronarch_defeated']
  },
  ENDING_A: {
    id: 'ENDING_A',
    number: 5,
    title: 'Ending A: Restore the Timeline',
    worldId: 'world_final',
    description: 'Sacrifice your connection to time to anchor and restore all three epochs to their intended historical sequence.',
    requiredFlags: ['chose_ending_a']
  },
  ENDING_B: {
    id: 'ENDING_B',
    number: 6,
    title: 'Ending B: Create a New Timeline',
    worldId: 'world_final',
    description: 'Merge all fractured continuums into an unwritten future, freeing reality from predestined loops.',
    requiredFlags: ['chose_ending_b']
  }
};

class ChapterManagerSystem {
  getCurrentChapter() {
    const chapterId = StoryState.activeChapter || 'PROLOGUE';
    return CHAPTERS[chapterId] || CHAPTERS.PROLOGUE;
  }

  canAdvanceTo(chapterId) {
    const target = CHAPTERS[chapterId];
    if (!target) return false;
    return target.requiredFlags.every((flag) => StoryState.hasFlag(flag));
  }

  advanceTo(chapterId) {
    const target = CHAPTERS[chapterId];
    if (!target) return false;

    StoryState.setChapter(chapterId);
    GameState.setState({ currentChapter: chapterId });
    return true;
  }
}

export const ChapterManager = new ChapterManagerSystem();
export default ChapterManager;
