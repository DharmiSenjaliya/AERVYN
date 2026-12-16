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
    this.retryTimeout = null;
    this.retryAttempt = 0;
    this.isFlushing = false;
    this.inFlightSavePromise = null;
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

    // Listen to network status & browser tab lifecycle for safe auto-sync (cleanup prior HMR listeners)
    if (typeof window !== 'undefined' && typeof window.__aervynSaveSystemCleanup === 'function') {
      window.__aervynSaveSystemCleanup();
    }

    const handleOnline = () => {
      this.flushOfflineQueue();
    };
    const handleVisibility = () => {
      if (document.hidden && GameState.getState().currentScene === 'playing') {
        this.saveProgress();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    if (typeof window !== 'undefined') {
      window.__aervynSaveSystemCleanup = () => {
        this.stopAutoSave();
        window.removeEventListener('online', handleOnline);
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', handleVisibility);
        }
      };
    }
  }

  hasAuthToken() {
    try {
      return Boolean(localStorage.getItem('aervyn_token'));
    } catch {
      return false;
    }
  }

  getRevisionKey(slot, worldId) {
    return `${slot}_${worldId || 'world_1'}`;
  }

  clearRetryTimer() {
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
      this.retryTimeout = null;
    }
  }

  scheduleRetry() {
    if (typeof window === 'undefined' || !this.hasAuthToken()) return;
    this.clearRetryTimer();
    const backoffSeconds = [4, 8, 15, 25];
    const delaySec = backoffSeconds[Math.min(this.retryAttempt, backoffSeconds.length - 1)];
    this.retryAttempt = Math.min(this.retryAttempt + 1, backoffSeconds.length);

    this.notifySaveStatus('save_failed_retrying', {
      cloud: false,
      saveRetrySeconds: delaySec,
      saveErrorMessage: `SAVE FAILED — Retrying in ${delaySec}s...`
    });

    this.retryTimeout = setTimeout(() => {
      this.retryTimeout = null;
      if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        this.flushOfflineQueue();
      } else {
        this.scheduleRetry();
      }
    }, delaySec * 1000);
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
    } catch {
      /* ignore */
    }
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

    const applyLocalCache = (statusMode = 'offline_delayed', msg = 'Loaded from local cache') => {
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
          this.notifySaveStatus(statusMode, { cloud: false, saveErrorMessage: msg });
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('aervyn:progress-loaded', { detail: { progress: parsed, cloud: false } }));
          }
          return { status: statusMode === 'local_guest' ? 'local' : 'offline', progress: parsed };
        } catch (e) {
          console.error('Failed to parse cached save data:', e);
        }
      }
      if (statusMode === 'local_guest') {
        this.notifySaveStatus('local_guest', { cloud: false, saveErrorMessage: 'Guest Mode (Local Save)' });
      }
      return null;
    };

    if (!this.hasAuthToken()) {
      return applyLocalCache('local_guest', 'Guest Mode (Local Save)');
    }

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
        this.notifySaveStatus('saved', { cloud: true, saveErrorMessage: '' });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('aervyn:progress-loaded', { detail: { progress: p, cloud: true } }));
        }
        return res.data;
      }
    } catch (err) {
      console.warn(`Cloud save sync unavailable for Slot ${targetSlot}. Loading local backup:`, err.message);
      return applyLocalCache('offline_delayed', 'Loaded from local cache');
    }
  }

  // Persist current state to Laravel backend or offline queue (single-flight lock prevents revision races)
  async saveProgress(customPayload = null) {
    if (this.inFlightSavePromise && !customPayload) {
      return this.inFlightSavePromise;
    }

    const runSave = async () => {
      const state = GameState.getState();
      const rawElapsed = Math.max(0, Math.round((Date.now() - this.lastSavedTimestamp) / 1000));
      const elapsedSeconds = Math.min(3600, rawElapsed);
      this.lastSavedTimestamp = Date.now();
      const slot = this.activeSlot;

      this.notifySaveStatus('saving', { saveErrorMessage: '' });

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
        player: state.player,
        playtimeSeconds: (state.playtimeSeconds || 0) + elapsedSeconds,
        endingSelected: state.endingSelected,
        campaignCompleted: state.campaignCompleted,
        storyJournal: state.storyJournal,
        storyFlags: state.storyFlags || [],
        puzzleStates: state.puzzleStates || {},
        unlockedAbilities: state.unlockedAbilities || ['time_pulse', 'chrono_dash'],
        savedAt: new Date().toISOString()
      };

      try {
        localStorage.setItem(`aervyn_game_save_slot_${slot}_${state.worldId}`, JSON.stringify(localSnapshot));
        localStorage.setItem(`aervyn_game_save_${state.worldId}`, JSON.stringify(localSnapshot));
      } catch (storageErr) {
        console.warn('LocalStorage quota warning:', storageErr);
      }

      // Guest / unauthenticated mode: persist cleanly to local storage without spamming 401 server saves
      if (!this.hasAuthToken()) {
        this.clearRetryTimer();
        this.notifySaveStatus('local_guest', {
          cloud: false,
          saveRetrySeconds: 0,
          saveErrorMessage: 'Saved Locally (Guest)'
        });
        return { status: 'local', cloud: false, slot };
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
        this.clearRetryTimer();
        this.retryAttempt = 0;
        this.removeOfflineQueueEntry(slot, payload.world_id);
        this.notifySaveStatus('saved', { cloud: true, saveRetrySeconds: 0, saveErrorMessage: '' });
        return res.data;
      } catch (err) {
        const statusCode = err?.response?.status;
        if (statusCode === 409) {
          const serverRev = Number(err?.response?.data?.server_revision || 1);
          this.lastRevisions[revKey] = serverRev;
          this.clearRetryTimer();
          this.notifySaveStatus('save_conflict', {
            cloud: false,
            saveErrorMessage: err?.response?.data?.message || 'Cloud conflict detected; server revision synced.'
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
          this.clearRetryTimer();
          const apiErrors = err?.response?.data?.errors;
          const firstFieldError = apiErrors ? Object.values(apiErrors).flat()[0] : null;
          const errMessage =
            statusCode === 401
              ? 'Session expired — Please sign in to save to cloud.'
              : firstFieldError || err?.response?.data?.message || 'Save rejected by server.';
          this.notifySaveStatus('save_failed', {
            cloud: false,
            saveRetrySeconds: 0,
            saveErrorMessage: errMessage
          });
          this.trackEvent('SAVE_FAILED', { status_code: statusCode });
          return { status: 'error', message: errMessage };
        }

        console.warn('Backend save failed; queued into offline retry sync pool:', err.message);
        this.enqueueOfflineSave(payload);
        this.trackEvent('SAVE_FAILED', { status_code: statusCode || 0, reason: 'network' });
        this.scheduleRetry();
        return { status: 'retrying', payload };
      }
    };

    const promise = runSave().finally(() => {
      if (this.inFlightSavePromise === promise) {
        this.inFlightSavePromise = null;
      }
    });
    if (!customPayload) {
      this.inFlightSavePromise = promise;
    }
    return promise;
  }

  // Save specific checkpoint reached
  async recordCheckpoint(checkpointId, name, position) {
    GameState.setCheckpoint(checkpointId, name, position);
    const slot = this.activeSlot;
    const worldId = GameState.getState().worldId || 'world_1';

    if (!this.hasAuthToken()) {
      this.saveProgress();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('aervyn:notify', {
            detail: {
              type: 'checkpoint',
              title: 'CHECKPOINT SAVED (LOCAL)',
              message: `${name || 'Chrono Node'} [Slot ${slot}]`,
              duration: 2800
            }
          })
        );
      }
      return;
    }

    try {
      await api.post('/game/checkpoint', {
        world_id: worldId,
        save_slot: slot,
        checkpoint_id: checkpointId,
        position: { x: position[0], y: position[1], z: position[2] }
      });
      this.notifySaveStatus('saved', { cloud: true, saveErrorMessage: '' });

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
    } catch {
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
    if (state.currentScene !== 'playing' || !this.hasAuthToken()) return;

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

  getOfflineQueue() {
    try {
      const rawQueue = localStorage.getItem('aervyn_offline_sync_queue');
      const parsed = rawQueue ? JSON.parse(rawQueue) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  removeOfflineQueueEntry(slot, worldId) {
    try {
      const queue = this.getOfflineQueue().filter(
        (item) => !(item?.payload?.save_slot === slot && item?.payload?.world_id === worldId)
      );
      if (queue.length === 0) {
        localStorage.removeItem('aervyn_offline_sync_queue');
      } else {
        localStorage.setItem('aervyn_offline_sync_queue', JSON.stringify(queue));
      }
    } catch {
      // ignore storage errors
    }
  }

  // Queue coalesced latest save per slot & world for offline auto-sync
  enqueueOfflineSave(payload) {
    try {
      const queue = this.getOfflineQueue();
      const idx = queue.findIndex(
        (item) => item?.payload?.save_slot === payload.save_slot && item?.payload?.world_id === payload.world_id
      );
      if (idx >= 0) {
        const prevInc = Number(queue[idx]?.payload?.playtime_increment || 0);
        const nextInc = Math.min(3600, prevInc + Number(payload.playtime_increment || 0));
        queue[idx] = {
          payload: { ...payload, playtime_increment: nextInc },
          queuedAt: Date.now()
        };
      } else {
        queue.push({ payload, queuedAt: Date.now() });
      }
      localStorage.setItem('aervyn_offline_sync_queue', JSON.stringify(queue.slice(-8)));
    } catch (e) {
      console.warn('Failed to enqueue offline save:', e);
    }
  }

  // Auto-flush queued offline saves once connection is restored
  async flushOfflineQueue() {
    if (this.isFlushing || !this.hasAuthToken()) return;
    const queue = this.getOfflineQueue();
    if (queue.length === 0) return;

    this.isFlushing = true;
    const remaining = [];
    let syncedAny = false;
    let fatalAuth = false;

    try {
      for (const item of queue) {
        if (!item?.payload) continue;
        const slot = item.payload.save_slot || this.activeSlot;
        const worldId = item.payload.world_id || 'world_1';
        const revKey = this.getRevisionKey(slot, worldId);
        const sendPayload = {
          ...item.payload,
          expected_revision: this.lastRevisions[revKey] || item.payload.expected_revision
        };
        try {
          const res = await api.post('/game/save', sendPayload);
          if (res.data?.save_revision) {
            this.lastRevisions[revKey] = Number(res.data.save_revision);
          }
          syncedAny = true;
        } catch (err) {
          const code = err?.response?.status;
          if (code === 409) {
            const serverRev = Number(err?.response?.data?.server_revision || 1);
            this.lastRevisions[revKey] = serverRev;
            try {
              const retryRes = await api.post('/game/save', { ...sendPayload, expected_revision: serverRev });
              if (retryRes.data?.save_revision) {
                this.lastRevisions[revKey] = Number(retryRes.data.save_revision);
              }
              syncedAny = true;
              continue;
            } catch {
              remaining.push(item);
            }
          } else if (code === 401) {
            fatalAuth = true;
            remaining.push(item);
          } else if (code && code >= 400 && code < 500) {
            // Drop malformed rejected payload so it never loops endlessly
            continue;
          } else {
            remaining.push(item);
          }
        }
      }

      try {
        if (remaining.length === 0) {
          localStorage.removeItem('aervyn_offline_sync_queue');
        } else {
          localStorage.setItem('aervyn_offline_sync_queue', JSON.stringify(remaining));
        }
      } catch {
        // ignore storage errors
      }

      if (fatalAuth) {
        this.clearRetryTimer();
        this.notifySaveStatus('save_failed', {
          cloud: false,
          saveRetrySeconds: 0,
          saveErrorMessage: 'Session expired — Please sign in to sync queued saves.'
        });
      } else if (remaining.length === 0 && syncedAny) {
        this.clearRetryTimer();
        this.retryAttempt = 0;
        this.notifySaveStatus('saved', {
          cloud: true,
          saveRetrySeconds: 0,
          saveErrorMessage: ''
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('aervyn:notify', {
              detail: {
                type: 'save',
                title: 'CLOUD SYNC COMPLETE',
                message: 'Buffered saves synchronized successfully with server.',
                duration: 3200
              }
            })
          );
        }
      } else if (remaining.length > 0) {
        this.scheduleRetry();
      }
    } finally {
      this.isFlushing = false;
    }
  }

  // Check if player has an interrupted session to recover
  async checkRecoverableSession() {
    try {
      const res = await api.get('/game/session/recover');
      return res.data;
    } catch {
      return { status: 'error', has_recoverable_session: false };
    }
  }

  // Fetch all 3 save slots overview (hydrates local guest world unlocks cleanly offline)
  async fetchSaveSlots() {
    const buildLocalOverview = () => ({
      status: 'offline',
      slots: [1, 2, 3].map((slotNum) => {
        const readSlotWorld = (wid) => {
          try {
            const raw = localStorage.getItem(`aervyn_game_save_slot_${slotNum}_${wid}`);
            return raw ? JSON.parse(raw) : null;
          } catch {
            return null;
          }
        };
        const w1 = readSlotWorld('world_1');
        const w2 = readSlotWorld('world_2');
        const w3 = readSlotWorld('world_3');
        const w4 = readSlotWorld('world_final');
        const w1Done = Boolean(w1?.campaignCompleted || (w1?.mission?.currentStep || 1) >= (w1?.mission?.totalSteps || 10));
        const w2Done = Boolean(w2?.campaignCompleted || (w2?.mission?.currentStep || 1) >= (w2?.mission?.totalSteps || 8));
        const w3Done = Boolean(w3?.campaignCompleted || (w3?.mission?.currentStep || 1) >= (w3?.mission?.totalSteps || 7));
        const completedCount = [w1Done, w2Done, w3Done, Boolean(w4?.campaignCompleted)].filter(Boolean).length;
        return {
          slot_number: slotNum,
          has_save: Boolean(w1 || w2 || w3 || w4),
          active_world: w4 ? 'world_final' : w3 ? 'world_3' : w2 ? 'world_2' : 'world_1',
          active_world_title: 'World 1: The Lost Kingdom',
          current_mission: 'The Forgotten Awakening',
          current_checkpoint: w1?.checkpoint?.id || 'courtyard_start',
          total_playtime_seconds: 0,
          total_playtime_formatted: '0h 00m',
          completion_percentage: Math.round((completedCount / 4) * 100),
          campaign_completed: Boolean(w4?.campaignCompleted),
          worlds: [
            { world_id: 'world_1', unlocked: true, is_completed: w1Done },
            { world_id: 'world_2', unlocked: w1Done || Boolean(w2), is_completed: w2Done },
            { world_id: 'world_3', unlocked: w2Done || Boolean(w3), is_completed: w3Done },
            { world_id: 'world_final', unlocked: w3Done || Boolean(w4), is_completed: Boolean(w4?.campaignCompleted) }
          ]
        };
      }),
      active_slot: this.activeSlot
    });

    if (!this.hasAuthToken()) {
      return buildLocalOverview();
    }

    try {
      const res = await api.get('/game/slots');
      return res.data;
    } catch (e) {
      console.warn('Failed to fetch save slots from backend; building local summary:', e.message);
      return buildLocalOverview();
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
    } catch {
      /* ignore */
    }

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
    this.clearRetryTimer();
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
