/**
 * AERVYN: Echoes of Time - Centralized Story State
 * Tracks narrative flags, active chapter, dialogue history,
 * character relationship/affinity values, and codex discoveries.
 */

import GameState from '../engine/GameState';
import api from '../../services/api';

class StoryStateManager {
  constructor() {
    this.activeChapter = 'PROLOGUE';
    this.storyFlags = new Set();
    this.completedDialogues = new Set();
    this.characterRelationships = {};
    this.unlockedLore = new Set([
      'prologue_origin',
      'lore_ancient_kingdom',
      'artifact_keystone',
      'artifact_energy_fragments',
      'char_traveler',
      'char_archivist'
    ]);
    this.subscribers = new Set();
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;

    // Hydrate initial story state from GameState if available
    const state = GameState.getState();
    if (state.storyFlags) {
      this.storyFlags = new Set(state.storyFlags);
    }
    if (state.unlockedLore) {
      this.unlockedLore = new Set([...this.unlockedLore, ...state.unlockedLore]);
    }
    if (state.characterRelationships) {
      this.characterRelationships = { ...state.characterRelationships };
    }
    if (state.activeChapter) {
      this.activeChapter = state.activeChapter;
    }

    this.initialized = true;
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    const snapshot = this.getSnapshot();
    for (const sub of this.subscribers) {
      sub(snapshot);
    }
  }

  getSnapshot() {
    return {
      activeChapter: this.activeChapter,
      storyFlags: Array.from(this.storyFlags),
      completedDialogues: Array.from(this.completedDialogues),
      characterRelationships: { ...this.characterRelationships },
      unlockedLore: Array.from(this.unlockedLore)
    };
  }

  // Set a narrative flag
  setFlag(flag) {
    if (!this.storyFlags.has(flag)) {
      this.storyFlags.add(flag);
      this.syncToGameState();
      this.notify();
      window.dispatchEvent(new CustomEvent('aervyn:story-flag-added', { detail: { flag } }));
    }
  }

  hasFlag(flag) {
    return this.storyFlags.has(flag);
  }

  removeFlag(flag) {
    if (this.storyFlags.has(flag)) {
      this.storyFlags.delete(flag);
      this.syncToGameState();
      this.notify();
    }
  }

  // Track relationship/rapport state with characters
  modifyRelationship(characterId, delta = 1) {
    const current = this.characterRelationships[characterId] || 0;
    this.characterRelationships[characterId] = current + delta;
    this.syncToGameState();
    this.notify();
  }

  getRelationship(characterId) {
    return this.characterRelationships[characterId] || 0;
  }

  // Mark dialogue node as completed
  recordDialogueCompleted(dialogueId) {
    this.completedDialogues.add(dialogueId);
    this.notify();
  }

  isDialogueCompleted(dialogueId) {
    return this.completedDialogues.has(dialogueId);
  }

  // Set Active Chapter
  setChapter(chapterKey) {
    if (this.activeChapter !== chapterKey) {
      this.activeChapter = chapterKey;
      this.syncToGameState();
      this.notify();
      window.dispatchEvent(new CustomEvent('aervyn:chapter-changed', { detail: { chapter: chapterKey } }));
    }
  }

  // Unlock Lore Codex entry
  unlockLore(loreId) {
    if (!this.unlockedLore.has(loreId)) {
      this.unlockedLore.add(loreId);
      this.syncToGameState();
      this.notify();
      window.dispatchEvent(new CustomEvent('aervyn:lore-unlocked', { detail: { loreId } }));
    }
  }

  isLoreUnlocked(loreId) {
    return this.unlockedLore.has(loreId);
  }

  syncToGameState() {
    GameState.setState({
      storyFlags: Array.from(this.storyFlags),
      unlockedLore: Array.from(this.unlockedLore),
      characterRelationships: { ...this.characterRelationships },
      activeChapter: this.activeChapter
    });
  }

  // Synchronize story progression to backend
  async syncToBackend() {
    try {
      const payload = {
        save_slot: GameState.getState().saveSlot || 1,
        active_chapter: this.activeChapter,
        story_flags: Array.from(this.storyFlags),
        unlocked_lore: Array.from(this.unlockedLore),
        character_relationships: this.characterRelationships
      };

      await api.post('/game/story/save-state', payload);
    } catch (e) {
      console.warn('[StoryState] Backend sync error:', e.message);
    }
  }
}

export const StoryState = new StoryStateManager();
export default StoryState;
