/**
 * AERVYN: Echoes of Time - Side Mission, Collectibles & Replayability Manager
 * Coordinates side quests, collectible pickups, secret discoveries,
 * world completion statistics, mission/boss replays, and New Game+.
 */

import api from '../../services/api';
import GameState from '../engine/GameState';
import AudioSystem from './AudioSystem';
import { showGameNotification } from '../ui/NotificationSystem';

class SideMissionManagerSystem {
  constructor() {
    this.sideMissions = [];
    this.activeSideMission = null;
    this.collectibles = [];
    this.collectedIds = new Set();
    this.discoveredSecrets = new Set();
    this.worldCompletion = null;
    this.challenges = [];
    this.subscribers = new Set();
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;

    const slot = GameState.getState().saveSlot || 1;
    // Load cached collectibles scoped per save slot
    try {
      const cached = localStorage.getItem(`aervyn_collected_items_cache_slot_${slot}`);
      if (cached) {
        this.collectedIds = new Set(JSON.parse(cached));
      }
    } catch {
      // ignore storage quota errors
    }

    // Seed built-in World 1 Side Missions so exploration & puzzles grant progression online or offline
    if (this.sideMissions.length === 0) {
      this.sideMissions = [
        {
          id: 'sm_w1_crypt_seal',
          world_id: 'world_1',
          title: 'Echoes Beneath the Stone',
          description: 'Explore the East Underground Ruins, solve the Courtyard Symbol Sequence, and unseal the Hidden Temple Door.',
          type: 'puzzle',
          objectives: [
            { label: 'Clear the Crypt Shadow Ambush', completed: false },
            { label: 'Align the 3 Ancient Symbol Monoliths', completed: false },
            { label: 'Open the Hidden Temple Door', completed: false }
          ],
          current_objective_index: 0,
          status: 'active',
          xp_reward: 200
        },
        {
          id: 'sm_w1_epoch_relic',
          world_id: 'world_1',
          title: 'Memory of 1240 AD',
          description: 'Use the Chrono Keystone [T] to shift into the Past Epoch and recover the intact Golden Skyway shard.',
          type: 'exploration',
          objectives: [
            { label: 'Shift Timeline Epoch into 1240 AD Past', completed: false },
            { label: 'Collect Golden Skyway Shard in 1240 AD', completed: false }
          ],
          current_objective_index: 0,
          status: 'available',
          xp_reward: 160
        }
      ];
      this.activeSideMission = this.sideMissions[0];
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('aervyn:symbol-sequence-solved', () => this.completeLocalObjective('sm_w1_crypt_seal', 1));
      window.addEventListener('aervyn:hidden-door-opened', () => this.completeLocalObjective('sm_w1_crypt_seal', 2));
      window.addEventListener('aervyn:encounter-complete', (e) => {
        if (e.detail?.encounterId === 'w1_underground_ambush') {
          this.completeLocalObjective('sm_w1_crypt_seal', 0);
        }
      });
      window.addEventListener('aervyn:epoch-changed', (e) => {
        if (e.detail?.epoch === 'past') {
          this.completeLocalObjective('sm_w1_epoch_relic', 0);
        }
      });
      window.addEventListener('aervyn:artifact-collected', (e) => {
        if (e.detail?.id === 'col_w1_past_skyway_shard') {
          this.completeLocalObjective('sm_w1_epoch_relic', 1);
        }
      });
    }
  }

  completeLocalObjective(missionId, objectiveIndex) {
    const mission = this.sideMissions.find((m) => m.id === missionId);
    if (!mission || mission.status === 'completed') return null;

    if (Array.isArray(mission.objectives) && mission.objectives[objectiveIndex]) {
      mission.objectives[objectiveIndex] = { ...mission.objectives[objectiveIndex], completed: true };
      const allDone = mission.objectives.every((obj) => obj.completed);
      mission.current_objective_index = mission.objectives.filter((obj) => obj.completed).length;
      if (allDone) {
        mission.status = 'completed';
        GameState.addExperience(mission.xp_reward || 150);
        AudioSystem.playUISuccess?.();
        showGameNotification({
          type: 'achievement',
          title: 'SIDE MISSION COMPLETED',
          message: `${mission.title} (+${mission.xp_reward || 150} XP)`,
          duration: 4200
        });
      } else {
        mission.status = 'active';
      }
      this.activeSideMission = this.sideMissions.find((m) => m.status === 'active') || this.sideMissions[0];
      this.notify();
    }
    return mission;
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
      sideMissions: this.sideMissions,
      activeSideMission: this.activeSideMission,
      collectibles: this.collectibles,
      collectedCount: this.collectedIds.size,
      discoveredSecretsCount: this.discoveredSecrets.size,
      worldCompletion: this.worldCompletion,
      challenges: this.challenges
    };
  }

  // --- 1. SIDE MISSIONS ---

  async fetchSideMissions(worldId = null) {
    if (!localStorage.getItem('aervyn_token')) return this.sideMissions;
    const activeWorld = worldId || GameState.getState().worldId || 'world_1';
    const slot = GameState.getState().saveSlot || 1;

    try {
      const res = await api.get(`/game/side-missions?world_id=${activeWorld}&slot=${slot}`);
      if (res.data?.side_missions) {
        this.sideMissions = res.data.side_missions;
        this.activeSideMission = this.sideMissions.find((m) => m.status === 'active') || null;
        this.notify();
        return this.sideMissions;
      }
    } catch (err) {
      console.warn('Using offline side missions:', err.message);
    }
    return this.sideMissions;
  }

  async startMission(missionId) {
    const slot = GameState.getState().saveSlot || 1;
    try {
      const res = await api.post(`/game/side-missions/${missionId}/start`, { slot });
      if (res.data?.success) {
        AudioSystem.playInteract?.();
        showGameNotification({
          type: 'mission',
          title: 'SIDE MISSION ACTIVATED',
          message: res.data.side_mission?.title || 'New objective available.',
          duration: 3500
        });

        await this.fetchSideMissions();
        return res.data;
      }
    } catch (err) {
      showGameNotification({
        type: 'error',
        title: 'MISSION ERROR',
        message: err.userFriendlyMessage || 'Could not activate mission.',
        duration: 3000
      });
    }
  }

  async advanceObjective(missionId, objectiveIndex) {
    const slot = GameState.getState().saveSlot || 1;
    try {
      const res = await api.post(`/game/side-missions/${missionId}/objective`, {
        slot,
        objective_index: objectiveIndex
      });

      if (res.data?.is_all_objectives_completed) {
        return this.completeMission(missionId);
      } else {
        AudioSystem.playAbilityReveal?.();
        showGameNotification({
          type: 'mission',
          title: 'OBJECTIVE UPDATED',
          message: 'Side quest progress recorded.',
          duration: 3000
        });
        await this.fetchSideMissions();
      }
      return res.data;
    } catch (err) {
      console.warn('Objective update error:', err);
    }
  }

  async completeMission(missionId) {
    const slot = GameState.getState().saveSlot || 1;
    try {
      const res = await api.post(`/game/side-missions/${missionId}/complete`, { slot });
      if (res.data?.success) {
        AudioSystem.playUISuccess?.();
        showGameNotification({
          type: 'achievement',
          title: 'SIDE MISSION COMPLETED',
          message: `${res.data.message} (+${res.data.xp_awarded} XP)`,
          duration: 4500
        });

        await this.fetchSideMissions();
        this.fetchWorldCompletion();
        return res.data;
      }
    } catch (err) {
      console.warn('Complete side mission failed:', err);
    }
  }

  // --- 2. COLLECTIBLES ---

  async fetchCollectibles(worldId = null) {
    if (!localStorage.getItem('aervyn_token')) return { collectibles: this.collectibles };
    const activeWorld = worldId || GameState.getState().worldId || 'world_1';
    const slot = GameState.getState().saveSlot || 1;

    try {
      const res = await api.get(`/game/collectibles?world_id=${activeWorld}&slot=${slot}`);
      if (res.data?.collectibles) {
        this.collectibles = res.data.collectibles;
        const collected = res.data.collectibles.filter((c) => c.is_collected).map((c) => c.id);
        this.collectedIds = new Set(collected);
        try {
          localStorage.setItem(`aervyn_collected_items_cache_slot_${slot}`, JSON.stringify(collected));
        } catch {
          // ignore
        }
        this.notify();
        return res.data;
      }
    } catch (err) {
      console.warn('Using offline collectibles:', err);
    }
    return { collectibles: this.collectibles };
  }

  async collectItem(collectibleId, fallbackXp = 35, fallbackName = 'Temporal Relic') {
    if (this.collectedIds.has(collectibleId)) return { already_collected: true };

    const slot = GameState.getState().saveSlot || 1;
    const markCollectedLocally = (itemName, xpAmount, isCloud = false) => {
      this.collectedIds.add(collectibleId);
      try {
        localStorage.setItem(`aervyn_collected_items_cache_slot_${slot}`, JSON.stringify(Array.from(this.collectedIds)));
      } catch {
        // ignore
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('aervyn:artifact-collected', {
            detail: { id: collectibleId, name: itemName, xp: xpAmount, cloud: isCloud }
          })
        );
      }
    };

    if (!localStorage.getItem('aervyn_token')) {
      markCollectedLocally(fallbackName, fallbackXp, false);
      GameState.addExperience(fallbackXp);
      AudioSystem.playCollect?.();
      AudioSystem.playUISuccess?.();
      showGameNotification({
        type: 'checkpoint',
        title: 'ARTIFACT DISCOVERED',
        message: `${fallbackName} (+${fallbackXp} Local XP)`,
        duration: 3200
      });
      this.notify();
      return { success: true, local: true };
    }

    try {
      const res = await api.post(`/game/collectibles/${collectibleId}/collect`, { slot });
      if (res.data?.success) {
        const item = res.data.collectible;
        markCollectedLocally(item?.name || fallbackName, res.data.xp_awarded ?? fallbackXp, true);
        AudioSystem.playCollect?.();
        AudioSystem.playUISuccess?.();

        showGameNotification({
          type: item?.category === 'memory_fragment' ? 'story' : 'checkpoint',
          title: 'COLLECTIBLE DISCOVERED',
          message: `${item?.name || fallbackName} (+${res.data.xp_awarded} XP)`,
          duration: 3500
        });

        this.notify();
        this.fetchWorldCompletion();
        return res.data;
      }
    } catch {
      // Offline / Custom World Vault fallback so pickup always rewards gameplay safely
      markCollectedLocally(fallbackName, fallbackXp, false);
      GameState.addExperience(fallbackXp);
      AudioSystem.playCollect?.();
      AudioSystem.playUISuccess?.();
      showGameNotification({
        type: 'checkpoint',
        title: 'ARTIFACT DISCOVERED',
        message: `${fallbackName} (+${fallbackXp} XP)`,
        duration: 3200
      });
      this.notify();
      return { success: true, offline: true };
    }
  }

  // --- 3. SECRETS ---

  async discoverSecret(secretId) {
    if (this.discoveredSecrets.has(secretId)) return { already_discovered: true };

    const slot = GameState.getState().saveSlot || 1;
    try {
      const res = await api.post(`/game/secrets/${secretId}/discover`, { slot });
      if (res.data?.success && !res.data.already_discovered) {
        this.discoveredSecrets.add(secretId);
        AudioSystem.playEndingDecision?.();

        showGameNotification({
          type: 'achievement',
          title: 'SECRET DISCOVERED',
          message: `${res.data.secret?.title || 'Hidden Area'} (+${res.data.xp_awarded} XP)`,
          duration: 4500
        });

        this.notify();
        this.fetchWorldCompletion();
        return res.data;
      }
    } catch (err) {
      console.warn('Secret discovery error:', err);
    }
  }

  // --- 4. WORLD COMPLETION & REPLAY ---

  async fetchWorldCompletion() {
    const slot = GameState.getState().saveSlot || 1;
    try {
      const res = await api.get(`/game/world-completion?slot=${slot}`);
      if (res.data?.worlds) {
        this.worldCompletion = res.data;
        this.notify();
        return res.data;
      }
    } catch (err) {
      console.warn('World completion fetch error:', err);
    }
    return this.worldCompletion;
  }

  async fetchReplaySummary() {
    const slot = GameState.getState().saveSlot || 1;
    try {
      const res = await api.get(`/game/replay/summary?slot=${slot}`);
      return res.data;
    } catch (err) {
      console.warn('Replay summary fetch error:', err);
      return null;
    }
  }

  async fetchChallenges(worldId = null) {
    const activeWorld = worldId || GameState.getState().worldId || 'world_1';
    const slot = GameState.getState().saveSlot || 1;
    try {
      const res = await api.get(`/game/challenges?world_id=${activeWorld}&slot=${slot}`);
      if (res.data?.challenges) {
        this.challenges = res.data.challenges;
        this.notify();
        return this.challenges;
      }
    } catch (err) {
      console.warn('Challenges fetch error:', err);
    }
    return this.challenges;
  }

  async submitChallengeAttempt(challengeId, score) {
    const slot = GameState.getState().saveSlot || 1;
    try {
      const res = await api.post(`/game/challenges/${challengeId}/submit`, { slot, score });
      if (res.data?.is_successful) {
        AudioSystem.playUISuccess?.();
        showGameNotification({
          type: 'achievement',
          title: 'CHALLENGE CLEARED!',
          message: `Score: ${score} - Rewards Unlocked! (+${res.data.xp_awarded || 100} XP)`,
          duration: 4000
        });
      } else {
        AudioSystem.playUIError?.();
        showGameNotification({
          type: 'warning',
          title: 'CHALLENGE FAILED',
          message: 'Target metric not reached. Retry to beat target.',
          duration: 3000
        });
      }
      await this.fetchChallenges();
      return res.data;
    } catch (err) {
      console.warn('Challenge submit error:', err);
    }
  }

  // --- 5. NEW GAME+ ---

  async fetchNGPlusStatus() {
    try {
      const res = await api.get('/game/ng-plus/status');
      return res.data;
    } catch {
      return { is_eligible: false };
    }
  }

  async startNewGamePlus(sourceSlot = 1) {
    try {
      const res = await api.post('/game/ng-plus/start', { source_slot: sourceSlot });
      if (res.data?.success) {
        AudioSystem.playEndingDecision?.();
        showGameNotification({
          type: 'achievement',
          title: 'NEW GAME+ AWAKENED',
          message: `Cycle ${res.data.ng_plus?.cycle || 1} initiated. Welcome to the enhanced fracture!`,
          duration: 5000
        });
        return res.data;
      }
    } catch (err) {
      showGameNotification({
        type: 'error',
        title: 'NEW GAME+ LOCKED',
        message: err.userFriendlyMessage || 'Complete the campaign to unlock New Game+.',
        duration: 3500
      });
      throw err;
    }
  }
}

export const SideMissionManager = new SideMissionManagerSystem();
export default SideMissionManager;
