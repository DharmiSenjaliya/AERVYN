/**
 * AERVYN: Echoes of Time - World Epoch Shifting System
 * Signature time-travel mechanic toggling active environment geometry, Rapier colliders,
 * puzzle clues, lighting, and collectibles between PRESENT (Ruined) and PAST (1240 AD Peak).
 */

import GameState from '../engine/GameState';
import AudioSystem from './AudioSystem';
import CollisionSystem from './CollisionSystem';

export const EPOCHS = {
  PRESENT: 'present',
  PAST: 'past'
};

class EpochManagerSystem {
  constructor() {
    this.currentEpoch = 'present';
    this.lastShiftTime = 0;
    this.shiftCooldownMs = 1100;
    this.subscribers = new Set();
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;
    if (typeof window !== 'undefined') {
      window.addEventListener('aervyn:epoch-shift-request', this.handleShiftRequest);
    }
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('aervyn:epoch-shift-request', this.handleShiftRequest);
    }
    this.initialized = false;
  }

  handleShiftRequest = () => {
    this.toggleEpoch();
  };

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify(prevEpoch) {
    for (const sub of this.subscribers) {
      sub(this.currentEpoch, prevEpoch);
    }
  }

  getEpoch() {
    return this.currentEpoch;
  }

  /**
   * Safety check preventing invalid physics traps across epochs.
   */
  validateSafeShift(playerPos = [0, 0, 0], targetEpoch = 'past') {
    const px = playerPos[0] ?? 0;
    const py = playerPos[1] ?? 0;
    const pz = playerPos[2] ?? 0;

    // Cannot return to Present while standing mid-chasm atop the Past Skyway Bridge
    if (targetEpoch === EPOCHS.PRESENT && px >= 12.0 && px <= 19.8 && pz <= -8.4 && pz >= -16.8 && py > 1.8) {
      return {
        safe: false,
        reason: 'Step onto solid Cliff Sanctuary or Stone Courtyard before returning to Present.'
      };
    }

    // Prevent shifting into Past if standing directly inside the Past Shrine Pillar core
    if (targetEpoch === EPOCHS.PAST && Math.hypot(px - -15.5, pz - 5.0) < 1.35) {
      return {
        safe: false,
        reason: 'Step clear of the Past Shrine Sanctuary plinth before shifting epochs.'
      };
    }

    return { safe: true, reason: null };
  }

  toggleEpoch(options = {}) {
    const nextEpoch = this.currentEpoch === EPOCHS.PRESENT ? EPOCHS.PAST : EPOCHS.PRESENT;
    return this.shiftTo(nextEpoch, options);
  }

  shiftTo(targetEpoch, { bypassKeystone = false, bypassCooldown = false } = {}) {
    if (targetEpoch !== EPOCHS.PRESENT && targetEpoch !== EPOCHS.PAST) {
      return { ok: false, reason: 'Invalid target epoch.' };
    }
    if (targetEpoch === this.currentEpoch) {
      return { ok: true, epoch: this.currentEpoch };
    }

    const state = GameState.getState();
    if (!bypassKeystone && state.worldId === 'world_1' && !state.inventory?.hasKeystone) {
      this.notifyBlocked('Retrieve the Chrono Keystone first to manipulate time.');
      return { ok: false, reason: 'Chrono Keystone required.' };
    }

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!bypassCooldown && now - this.lastShiftTime < this.shiftCooldownMs) {
      return { ok: false, reason: 'Chrono Keystone recharging.' };
    }

    const playerPos = state.player?.position || [0, 0, 0];
    const safety = this.validateSafeShift(playerPos, targetEpoch);
    if (!safety.safe) {
      this.notifyBlocked(safety.reason);
      return { ok: false, reason: safety.reason };
    }

    const prevEpoch = this.currentEpoch;
    this.currentEpoch = targetEpoch;
    this.lastShiftTime = now;

    // Keep spatial CollisionSystem boundaries aligned with the active epoch
    if (targetEpoch === EPOCHS.PAST) {
      CollisionSystem.unregisterCollider('present_shrine_rubble');
      CollisionSystem.registerBoxCollider('past_skyway_bridge', 12.2, 19.6, -16.4, -8.3, 2.8, 3.3);
    } else {
      CollisionSystem.unregisterCollider('past_skyway_bridge');
      CollisionSystem.registerBoxCollider('present_shrine_rubble', -17.5, -13.5, 3.2, 6.8, 0, 2.5);
    }

    AudioSystem.playPortalActivate?.();
    GameState.setState({
      currentEpoch: targetEpoch,
      puzzleStates: {
        ...GameState.getState().puzzleStates,
        world_1_epoch: targetEpoch
      }
    });

    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:epoch-changed', {
          detail: { epoch: targetEpoch, prevEpoch }
        })
      );
      window.dispatchEvent(
        new CustomEvent('aervyn:vfx-gate-open', {
          detail: { position: [playerPos[0], (playerPos[1] || 0) + 1.1, playerPos[2]] }
        })
      );
      window.dispatchEvent(
        new CustomEvent('aervyn:notify', {
          detail: {
            type: 'info',
            title: targetEpoch === EPOCHS.PAST ? 'EPOCH SHIFT: 1240 AD (PAST)' : 'EPOCH SHIFT: PRESENT DAY',
            message:
              targetEpoch === EPOCHS.PAST
                ? 'Shattered bridges & ancient glyphs manifest at the Kingdom’s zenith.'
                : 'Returned to the forgotten ruins of the Present timeline.',
            duration: 3200
          }
        })
      );
    }

    this.notify(prevEpoch);
    return { ok: true, epoch: targetEpoch };
  }

  notifyBlocked(message) {
    if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:notify', {
          detail: {
            type: 'warning',
            title: 'TEMPORAL SHIFT BLOCKED',
            message,
            duration: 2800
          }
        })
      );
    }
  }

  reset() {
    this.currentEpoch = EPOCHS.PRESENT;
    this.lastShiftTime = 0;
    CollisionSystem.unregisterCollider('past_skyway_bridge');
    CollisionSystem.unregisterCollider('present_shrine_rubble');
  }
}

export const EpochManager = new EpochManagerSystem();
export default EpochManager;
