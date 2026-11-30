/**
 * AERVYN: Echoes of Time - Dialogue Engine & Flow Manager
 * Controls active dialogue tree navigation, branching choices,
 * story consequence processing, voice/audio blips, and UI synchronization.
 */

import { DIALOGUE_DATABASE } from './DialogueDefinitions';
import StoryState from './StoryState';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import api from '../../services/api';

class DialogueManagerSystem {
  constructor() {
    this.activeDialogue = null;
    this.currentNodeId = null;
    this.history = [];
    this.onCompleteCallback = null;
    this.subscribers = new Set();
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    const payload = this.getSnapshot();
    for (const sub of this.subscribers) {
      sub(payload);
    }
  }

  getSnapshot() {
    if (!this.activeDialogue || !this.currentNodeId) return null;

    const node = this.activeDialogue.nodes[this.currentNodeId];
    return {
      treeId: this.activeDialogue.id,
      npcId: this.activeDialogue.npcId,
      speaker: this.activeDialogue.speaker,
      title: this.activeDialogue.title,
      color: this.activeDialogue.color,
      nodeId: this.currentNodeId,
      text: node?.text || '',
      emotion: node?.emotion || 'neutral',
      choices: node?.choices || [],
      isEnd: Boolean(node?.isEnd),
      history: [...this.history]
    };
  }

  // Start a structured dialogue sequence
  startDialogue(treeId, onComplete = null) {
    const tree = DIALOGUE_DATABASE[treeId];
    if (!tree) {
      console.warn(`[DialogueManager] Dialogue tree '${treeId}' not found.`);
      return false;
    }

    this.activeDialogue = tree;
    this.currentNodeId = 'root';
    this.history = [];
    this.onCompleteCallback = onComplete;

    // Trigger dialogue camera transition & pause player locomotion
    GameState.setState({ isDialogueActive: true });
    window.dispatchEvent(
      new CustomEvent('aervyn:dialogue-start', {
        detail: {
          treeId,
          npcId: tree.npcId,
          speaker: tree.speaker
        }
      })
    );

    // Process immediate lore unlocks if root node specifies any
    const rootNode = tree.nodes['root'];
    if (rootNode?.loreUnlock) {
      StoryState.unlockLore(rootNode.loreUnlock);
    }

    AudioSystem.playInteract?.();
    this.notify();
    return true;
  }

  // Select a branching dialogue choice
  async selectChoice(choiceId) {
    if (!this.activeDialogue || !this.currentNodeId) return;

    const currentNode = this.activeDialogue.nodes[this.currentNodeId];
    const choice = currentNode?.choices?.find((c) => c.id === choiceId);
    if (!choice) return;

    // 1. Record choice in dialogue history
    this.history.push({
      speaker: 'Player',
      text: choice.text,
      choiceId
    });

    // 2. Execute Consequences (Story Flags, Rapport, Lore)
    if (choice.consequence) {
      const { flag, rapport } = choice.consequence;
      if (flag) {
        StoryState.setFlag(flag);
      }
      if (rapport && this.activeDialogue.npcId) {
        StoryState.modifyRelationship(this.activeDialogue.npcId, rapport);
      }

      // Sync choice to backend for safe server-side validation
      try {
        api.post('/game/story/dialogue-choice', {
          save_slot: GameState.getState().saveSlot || 1,
          dialogue_id: this.activeDialogue.id,
          choice_id: choice.id,
          flag_awarded: flag || null,
          npc_id: this.activeDialogue.npcId
        }).catch(() => {});
      } catch {}
    }

    // 3. Advance to next node or close
    if (choice.nextNode) {
      this.currentNodeId = choice.nextNode;
      const nextNode = this.activeDialogue.nodes[this.currentNodeId];

      if (nextNode?.loreUnlock) {
        StoryState.unlockLore(nextNode.loreUnlock);
      }

      AudioSystem.playDialogueBlip?.();
      this.notify();
    } else {
      this.closeDialogue();
    }
  }

  // Close dialogue and return control to player
  closeDialogue() {
    if (!this.activeDialogue) return;

    const completedTreeId = this.activeDialogue.id;
    StoryState.recordDialogueCompleted(completedTreeId);

    if (this.onCompleteCallback) {
      this.onCompleteCallback();
      this.onCompleteCallback = null;
    }

    this.activeDialogue = null;
    this.currentNodeId = null;
    this.history = [];

    GameState.setState({ isDialogueActive: false });
    window.dispatchEvent(
      new CustomEvent('aervyn:dialogue-end', {
        detail: { treeId: completedTreeId }
      })
    );

    this.notify();
  }
}

export const DialogueManager = new DialogueManagerSystem();
export default DialogueManager;
