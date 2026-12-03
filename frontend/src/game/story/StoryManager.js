/**
 * AERVYN: Echoes of Time - Master Story Manager
 * Central hub coordinating narrative chapters, character interactions,
 * dialogue trees, cutscenes, lore codex unlocks, and backend synchronization.
 */

import StoryState from './StoryState';
import ChapterManager from './ChapterManager';
import DialogueManager from './DialogueManager';
import CharacterManager from './CharacterManager';
import LoreManager from './LoreManager';
import GameState from '../engine/GameState';

class StoryManagerSystem {
  constructor() {
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;

    StoryState.init();

    // Listen for gameplay triggers that progress narrative
    window.addEventListener('aervyn:story-trigger', this.handleStoryTrigger.bind(this));
    window.addEventListener('aervyn:dialogue-start', () => {
      GameState.setState({ isDialogueActive: true });
    });
    window.addEventListener('aervyn:dialogue-end', () => {
      GameState.setState({ isDialogueActive: false });
    });

    this.initialized = true;
  }

  handleStoryTrigger(e) {
    const { triggerType, id, data } = e.detail;

    switch (triggerType) {
      case 'npc_interaction': {
        const dialogueId = CharacterManager.getAvailableDialogue(id);
        if (dialogueId) {
          DialogueManager.startDialogue(dialogueId);
        }
        break;
      }

      case 'area_entered':
        if (data?.flag) {
          StoryState.setFlag(data.flag);
        }
        if (data?.loreId) {
          LoreManager.unlockEntry(data.loreId);
        }
        break;

      case 'chapter_advance':
        if (id) {
          ChapterManager.advanceTo(id);
        }
        break;

      default:
        break;
    }
  }

  // Check if player has unlocked a specific ending
  getUnlockedEndings() {
    const state = GameState.getState();
    return {
      endingA: state.endingSelected === 'restore' || StoryState.hasFlag('chose_ending_a'),
      endingB: state.endingSelected === 'new_timeline' || StoryState.hasFlag('chose_ending_b')
    };
  }
}

export const StoryManager = new StoryManagerSystem();
export default StoryManager;
