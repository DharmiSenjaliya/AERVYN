/**
 * AERVYN: Echoes of Time - Advanced Game Save & Persistence System
 * Multi-slot Cloud Save (Slots 1, 2, 3), offline local queueing,
 * auto-reconnect synchronization, and session recovery telemetry.
 */

import api from '../../services/api';
import GameState from '../engine/GameState';

class SaveSystemManager {
  constructor() {
    this.autoSaveInterval = null;
    this.heartbeatInterval = null;
    this.lastSavedTimestamp = Date.now();
    this.lastRevisions = {};
    this.activeSlot = (() => {
      try {
        const stored = localStorage.getItem('aervyn_active_save_slot');
        const parsed = parseInt(stored, 10);
        return parsed >= 1 && parsed <= 4 ? parsed : 1;
      } catch {
        return 1;
      }
    })();

    // Listen to network status & browser tab lifecycle for safe auto-sync
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.flushOfflineQueue();
      });
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && GameState.getState().currentScene === 'playing') {
          this.saveProgress();
        }
      });
    }
  }

  getRevisionKey(slot, worldId) {
    return `${slot}_${worldId || 'world_1'}`;
  }

  async trackEvent(eventName, metadata = {}) {
    try {
      const state = GameState.getState();
      await api.post('/analytics/event', {
        event_name: eventName,
        world_id: state.worldId || null,
        save_slot: this.activeSlot,
        metadata
      });
    } catch {
      // Non-blocking analytics
    }
  }

  // Active Save Slot Getter and Setter
  getSlot() {
    return this.activeSlot;
  }

  setSlot(slot) {
    const s = Math.max(1, Math.min(4, parseInt(slot, 10) || 1));
    this.activeSlot = s;
    try {
      localStorage.setItem('aervyn_active_save_slot', s.toString());
    } catch {}
    GameState.setSaveSlot(s);
    return s;
  }

  // Emit reactive save status events to HUD and Launcher
  notifySaveStatus(status, details = {}) {
    GameState.setSaveStatus(status, details);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:save-status', {
          detail: { status, slot: this.activeSlot, timestamp: Date.now(), ...details }
        })
      );
    }
  }

  // Hydrate game progress from Laravel API or localStorage fallback
  async loadProgress(worldId = null, slot = null) {
    const targetSlot = slot ? this.setSlot(slot) : this.activeSlot;
    const activeWorld = worldId || GameState.getState().worldId || 'world_1';

    try {
      const res = await api.get(`/game/state?world=${activeWorld}&slot=${targetSlot}`);
      if (res.data?.progress) {
        const p = res.data.progress;
        const cfg = GameState.worldConfigs?.[activeWorld] || GameState.worldConfigs?.world_1;
        GameState.setState({
          worldId: activeWorld,
          worldName: cfg?.name || GameState.getState().worldName,
          saveSlot: targetSlot,
          mission: {
            ...(cfg?.mission || GameState.getState().mission),
            currentStep: p.current_step || 1,
            completedObjectives: p.completed_objectives || [],
            currentObjective:
              cfg?.mission?.stepDescriptions?.[p.current_step || 1] ||
              GameState.getState().mission.stepDescriptions[p.current_step || 1] ||
              GameState.getState().mission.currentObjective
          },
          inventory: {
            ...GameState.getState().inventory,
            items: p.inventory || [],
            fragmentsCollected: (p.inventory || []).filter((i) => i.type === 'fragment').length,
            quantumCoresCollected: (p.inventory || []).filter((i) => i.type === 'quantum_core').length,
            chronoShardsCollected: (p.inventory || []).filter((i) => i.type === 'chrono_shard').length
          },
          checkpoint: {
            id: p.checkpoint_id || cfg?.checkpoint?.id || 'courtyard_start',
            name: 'Last Saved Checkpoint',
            position: p.checkpoint_position
              ? [p.checkpoint_position.x, p.checkpoint_position.y, p.checkpoint_position.z]
              : (cfg?.spawn || [0, 1, 6])
          },
          player: {
            ...GameState.getState().player,
            position: p.checkpoint_position
              ? [p.checkpoint_position.x, p.checkpoint_position.y, p.checkpoint_position.z]
              : (cfg?.spawn || GameState.getState().player.position)
          },
          playtimeSeconds: p.playtime_seconds || 0,
          endingSelected: p.ending_selected || null,
          campaignCompleted: !!p.campaign_completed,
          storyJournal: p.story_journal || GameState.getState().storyJournal,
          unlockedAbilities: p.unlocked_abilities || ['time_pulse', 'chrono_dash'],
          combatStats: p.combat_stats || { enemiesDefeated: 0, encountersCleared: 0, damageDealt: 0 },
          puzzleStates: p.puzzle_states || {},
          defeatedEncounters: p.defeated_encounters || [],
          activeChapter: p.active_chapter || GameState.getState().activeChapter,
          storyFlags: p.story_flags || GameState.getState().storyFlags || [],
          unlockedLore: p.unlocked_lore || GameState.getState().unlockedLore || [],
          dialogueState: p.dialogue_state || GameState.getState().dialogueState || {},
          characterRelationships: p.character_relationships || GameState.getState().characterRelationships || {}
        });

        const rev = Number(res.data.save_revision || p.save_revision || 1);
        this.lastRevisions[this.getRevisionKey(targetSlot, p.world_id || activeWorld)] = rev;
        this.notifySaveStatus('saved', { cloud: true });
        return res.data;
      }
    } catch (err) {
      console.warn(`Cloud save sync unavailable for Slot ${targetSlot}. Loading local backup:`, err.message);

      // Local storage fallback for this slot & world
      const cached =
        localStorage.getItem(`aervyn_game_save_slot_${targetSlot}_${activeWorld}`) ||
        localStorage.getItem(`aervyn_game_save_${activeWorld}`);

      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          GameState.setState({
            ...parsed,
            saveSlot: targetSlot
          });
          this.notifySaveStatus('offline_delayed', { cloud: false, message: 'Loaded from local cache' });
          return { status: 'offline', progress: parsed };
        } catch (e) {
          console.error('Failed to parse cached save data:', e);
        }
      }
    }
  }

  // Persist current state to Laravel backend or offline queue
  async saveProgress(customPayload = null) {
    const state = GameState.getState();
    const elapsedSeconds = Math.max(0, Math.round((Date.now() - this.lastSavedTimestamp) / 1000));
    this.lastSavedTimestamp = Date.now();
    const slot = this.activeSlot;

    this.notifySaveStatus('saving');

    const payload = customPayload || {
      world_id: state.worldId,
      save_slot: slot,
      current_step: state.mission.currentStep,
      completed_objectives: state.mission.completedObjectives,
      inventory: state.inventory.items,
      checkpoint_id: state.checkpoint.id,
      checkpoint_position: {
        x: state.player.position[0],
        y: state.player.position[1],
        z: state.player.position[2]
      },
      playtime_increment: elapsedSeconds,
      ending_selected: state.endingSelected,
      story_journal: state.storyJournal,
      campaign_completed: state.campaignCompleted,
      unlocked_abilities: state.unlockedAbilities || ['time_pulse', 'chrono_dash'],
      combat_stats: state.combatStats || { enemiesDefeated: 0, encountersCleared: 0, damageDealt: 0 },
      puzzle_states: state.puzzleStates || {},
      defeated_encounters: state.defeatedEncounters || [],
      active_chapter: state.activeChapter || 'PROLOGUE',
      story_flags: state.storyFlags || [],
      unlocked_lore: state.unlockedLore || [],
      dialogue_state: state.dialogueState || {},
      character_relationships: state.characterRelationships || {}
    };

    // Always backup locally to slot-specific key and active world key
    const localSnapshot = {
      mission: state.mission,
      inventory: state.inventory,
      checkpoint: state.checkpoint,
      playtimeSeconds: (state.playtimeSeconds || 0) + elapsedSeconds,
      endingSelected: state.endingSelected,
      campaignCompleted: state.campaignCompleted,
      storyJournal: state.storyJournal,
      savedAt: new Date().toISOString()
    };

    try {
      localStorage.setItem(`aervyn_game_save_slot_${slot}_${state.worldId}`, JSON.stringify(localSnapshot));
      localStorage.setItem(`aervyn_game_save_${state.worldId}`, JSON.stringify(localSnapshot));
    } catch (storageErr) {
      console.warn('LocalStorage quota warning:', storageErr);
    }

    const revKey = this.getRevisionKey(slot, state.worldId);
    if (!customPayload && this.lastRevisions[revKey]) {
      payload.expected_revision = this.lastRevisions[revKey];
    }

    try {
      const res = await api.post('/game/save', payload);
      if (res.data?.save_revision) {
        this.lastRevisions[revKey] = Number(res.data.save_revision);
      }
      this.notifySaveStatus('saved', { cloud: true });
      return res.data;
    } catch (err) {
      const statusCode = err?.response?.status;
      if (statusCode === 409) {
        const serverRev = Number(err?.response?.data?.server_revision || 1);
        this.lastRevisions[revKey] = serverRev;
        this.notifySaveStatus('save_conflict', {
          cloud: false,
          message: err?.response?.data?.message || 'Cloud conflict detected; server revision synced.'
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('aervyn:notify', {
              detail: {
                type: 'warning',
                title: 'SAVE REVISION SYNCED',
                message: 'Newer cloud session state detected. Synchronized revision cleanly.',
                duration: 4000
              }
            })
          );
        }
        return { status: 'conflict', server_revision: serverRev, message: err?.response?.data?.message };
      }

      const isClientRejection = statusCode && statusCode >= 400 && statusCode < 500;
      if (isClientRejection) {
        this.notifySaveStatus('save_failed', {
          cloud: false,
          message: err?.response?.data?.message || 'Save rejected by server.'
        });
        this.trackEvent('SAVE_FAILED', { status_code: statusCode });
        return { status: 'error', message: err?.response?.data?.message || 'SAVE FAILED' };
      }

      console.warn('Backend save failed; queued into offline retry sync pool:', err.message);
      this.enqueueOfflineSave(payload);
      this.trackEvent('SAVE_FAILED', { status_code: 0, reason: 'network' });
      this.notifySaveStatus('save_failed_retrying', {
        cloud: false,
        message: 'SAVE FAILED — Retrying...'
      });
      return { status: 'retrying', payload };
    }
  }

  // Save specific checkpoint reached
  async recordCheckpoint(checkpointId, name, position) {
    GameState.setCheckpoint(checkpointId, name, position);
    const slot = this.activeSlot;
    const worldId = GameState.getState().worldId || 'world_1';

    try {
      await api.post('/game/checkpoint', {
        world_id: worldId,
        save_slot: slot,
        checkpoint_id: checkpointId,
        position: { x: position[0], y: position[1], z: position[2] }
      });
      this.notifySaveStatus('saved', { cloud: true });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('aervyn:notify', {
            detail: {
              type: 'checkpoint',
              title: 'CHECKPOINT REACHED',
              message: `${name || 'Chrono Node'} [Slot ${slot}]`,
              duration: 3200
            }
          })
        );
      }
    } catch (err) {
      this.notifySaveStatus('offline_delayed', { cloud: false });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('aervyn:notify', {
            detail: {
              type: 'save',
              title: 'CHECKPOINT CACHED',
              message: `${name || 'Chrono Node'} saved locally (offline)`,
              duration: 3200
            }
          })
        );
      }
    }
  }

  // Complete World & trigger verified backend rewards (never fabricate server reward on failure)
  async completeWorld(worldIdOverride = null) {
    const slot = this.activeSlot;
    const worldId = worldIdOverride || GameState.getState().worldId || 'world_1';

    try {
      await this.saveProgress();
      const res = await api.post('/game/complete-world', {
        world_id: worldId,
        save_slot: slot
      });
      this.notifySaveStatus('saved', { cloud: true });

      if (typeof window !== 'undefined') {
        const xpAwarded = res.data?.xp_awarded ?? 0;
        window.dispatchEvent(
          new CustomEvent('aervyn:notify', {
            detail: {
              type: 'achievement',
              title: 'TIMELINE RESTORED',
              message: xpAwarded > 0
                ? `World stability achieved! +${xpAwarded} Chrono XP`
                : 'World completion synchronized with cloud.',
              duration: 4500
            }
          })
        );
      }
      return res.data;
    } catch (err) {
      const errMsg = err?.response?.data?.message || 'SAVE FAILED — Could not verify world completion with server.';
      this.notifySaveStatus('save_failed', { cloud: false, message: errMsg });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('aervyn:notify', {
            detail: {
              type: 'error',
              title: 'SAVE FAILED',
              message: errMsg,
              duration: 5000
            }
          })
        );
      }
      return {
        status: 'error',
        xp_awarded: 0,
        message: errMsg
      };
    }
  }

  // Send periodic session telemetry / heartbeat
  async sendHeartbeat() {
    const state = GameState.getState();
    if (state.currentScene !== 'playing') return;

    try {
      await api.post('/game/session/heartbeat', {
        save_slot: this.activeSlot,
        world_id: state.worldId,
        checkpoint_id: state.checkpoint.id,
        playtime_increment: 20
      });
    } catch {
      // Non-blocking telemetry
    }
  }

  // Queue save for offline auto-sync
  enqueueOfflineSave(payload) {
    try {
      const rawQueue = localStorage.getItem('aervyn_offline_sync_queue');
      const queue = rawQueue ? JSON.parse(rawQueue) : [];
      queue.push({ payload, queuedAt: Date.now() });
      localStorage.setItem('aervyn_offline_sync_queue', JSON.stringify(queue.slice(-10))); // keep max 10
    } catch (e) {
      console.warn('Failed to enqueue offline save:', e);
    }
  }

  // Auto-flush queued offline saves once connection is restored
  async flushOfflineQueue() {
    try {
      const rawQueue = localStorage.getItem('aervyn_offline_sync_queue');
      if (!rawQueue) return;
      const queue = JSON.parse(rawQueue);
      if (!Array.isArray(queue) || queue.length === 0) return;

      console.info(`[SaveSystem] Flushing ${queue.length} offline saves to cloud...`);
      for (const item of queue) {
        if (item?.payload) {
          await api.post('/game/save', item.payload);
        }
      }

      localStorage.removeItem('aervyn_offline_sync_queue');
      this.notifySaveStatus('saved', { cloud: true, message: 'All offline saves synchronized!' });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('aervyn:notify', {
            detail: {
              type: 'save',
              title: 'CLOUD SYNC COMPLETE',
              message: 'Offline saves synchronized successfully with server.',
              duration: 3500
            }
          })
        );
      }
    } catch (e) {
      console.warn('Could not flush offline queue yet:', e.message);
    }
  }

  // Check if player has an interrupted session to recover
  async checkRecoverableSession() {
    try {
      const res = await api.get('/game/session/recover');
      return res.data;
    } catch (e) {
      return { status: 'error', has_recoverable_session: false };
    }
  }

  // Fetch all 3 save slots overview
  async fetchSaveSlots() {
    try {
      const res = await api.get('/game/slots');
      return res.data;
    } catch (e) {
      console.warn('Failed to fetch save slots from backend; building local summary:', e.message);
      return {
        status: 'offline',
        slots: [1, 2, 3].map((slotNum) => ({
          slot_number: slotNum,
          has_save: !!localStorage.getItem(`aervyn_game_save_slot_${slotNum}_world_1`),
          active_world: 'world_1',
          active_world_title: 'World 1: The Lost Kingdom',
          current_mission: 'Awakening the Keystone',
          current_checkpoint: 'courtyard_start',
          total_playtime_seconds: 0,
          total_playtime_formatted: '0h 00m',
          completion_percentage: 0,
          campaign_completed: false
        })),
        active_slot: this.activeSlot
      };
    }
  }

  // Copy save slot
  async copySaveSlot(sourceSlot, targetSlot) {
    const res = await api.post(`/game/slots/${sourceSlot}/copy`, {
      target_slot: targetSlot
    });
    return res.data;
  }

  // Delete / Reset save slot
  async deleteSaveSlot(slot) {
    try {
      localStorage.removeItem(`aervyn_game_save_slot_${slot}_world_1`);
      localStorage.removeItem(`aervyn_game_save_slot_${slot}_world_2`);
      localStorage.removeItem(`aervyn_game_save_slot_${slot}_world_3`);
      localStorage.removeItem(`aervyn_game_save_slot_${slot}_world_final`);
    } catch {}

    const res = await api.delete(`/game/slots/${slot}`);
    return res.data;
  }

  // Start periodic auto-save and heartbeat telemetry
  startAutoSave(intervalMs = 25000) {
    this.stopAutoSave();
    this.autoSaveInterval = setInterval(() => {
      if (GameState.getState().currentScene === 'playing') {
        this.saveProgress();
      }
    }, intervalMs);

    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat();
    }, 20000);
  }

  stopAutoSave() {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
    }
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }
}

export const SaveSystem = new SaveSystemManager();
export default SaveSystem;
