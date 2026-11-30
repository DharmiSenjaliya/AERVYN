/**
 * AERVYN: Echoes of Time - NPC & Character State Manager
 * Tracks non-player characters, world presence, behavioral states,
 * dialogue availability, and relationship affinities.
 */

import StoryState from './StoryState';

export const NPC_DEFINITIONS = {
  archivist_eloria: {
    id: 'archivist_eloria',
    name: 'Eloria',
    title: 'The Last Archivist',
    world: 'lost_kingdom',
    role: 'Ancient Records Keeper',
    color: '#F5B942',
    primaryDialogue: 'eloria_intro',
    followupDialogue: 'eloria_post_fragments',
    defaultState: 'observing',
    meshType: 'scholar_archivist'
  },
  survivor_kael: {
    id: 'survivor_kael',
    name: 'Kael',
    title: 'The Signal Survivor',
    world: 'broken_present',
    role: 'Quantum Facility Engineer',
    color: '#00D9FF',
    primaryDialogue: 'kael_intro',
    defaultState: 'worried',
    meshType: 'engineer_survivor'
  },
  witness_orion: {
    id: 'witness_orion',
    name: 'Orion',
    title: 'The Future Witness',
    world: 'fractured_future',
    role: 'Celestial Spire Observer',
    color: '#C084FC',
    primaryDialogue: 'orion_intro',
    defaultState: 'contemplative',
    meshType: 'celestial_witness'
  },
  chronologist_aethel: {
    id: 'chronologist_aethel',
    name: 'Aethel',
    title: 'The Chronologist',
    world: 'last_timeline',
    role: 'Nexus Sovereign of the Zero Horizon',
    color: '#38BDF8',
    primaryDialogue: 'aethel_judgment',
    defaultState: 'transcendent',
    meshType: 'chronologist_sage'
  },
  the_chronarch: {
    id: 'the_chronarch',
    name: 'The Chronarch',
    title: 'Architect of Temporal Stasis',
    world: 'fractured_future',
    role: 'Celestial Sovereign & Antagonist',
    color: '#EF4444',
    primaryDialogue: 'chronarch_encounter',
    defaultState: 'hostile',
    meshType: 'celestial_titan'
  }
};

class CharacterManagerSystem {
  constructor() {
    this.npcStates = {};
    for (const [id, def] of Object.entries(NPC_DEFINITIONS)) {
      this.npcStates[id] = def.defaultState;
    }
    this.subscribers = new Set();
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    for (const sub of this.subscribers) {
      sub({ ...this.npcStates });
    }
  }

  getNpc(id) {
    return NPC_DEFINITIONS[id] || null;
  }

  getState(id) {
    return this.npcStates[id] || 'idle';
  }

  setState(id, state) {
    if (this.npcStates[id] !== state) {
      this.npcStates[id] = state;
      this.notify();
    }
  }

  getAvailableDialogue(npcId) {
    const npc = this.getNpc(npcId);
    if (!npc) return null;

    if (npcId === 'archivist_eloria') {
      const hasCompletedIntro = StoryState.isDialogueCompleted('eloria_intro');
      if (hasCompletedIntro && StoryState.hasFlag('collected_all_fragments')) {
        return npc.followupDialogue;
      }
      return npc.primaryDialogue;
    }

    return npc.primaryDialogue;
  }

  getRapport(npcId) {
    return StoryState.getRelationship(npcId);
  }
}

export const CharacterManager = new CharacterManagerSystem();
export default CharacterManager;
