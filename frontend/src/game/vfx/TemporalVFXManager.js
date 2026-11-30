/**
 * AERVYN: Echoes of Time - Temporal VFX Orchestrator
 * Coordinates visual events: Time Echo, Time Rewind, Time Freeze,
 * Combat Sparks, Portal Surges, and Screen Vignettes.
 */

import AudioSystem from '../systems/AudioSystem';

class TemporalVFXManagerSystem {
  constructor() {
    this.activeEffects = new Set();
    this.isFrozen = false;
    this.isRewinding = false;
    this.isEchoActive = false;
  }

  // 1. Signature Time Echo Effect
  triggerTimeEcho(position = [0, 1, 0], duration = 2.2, color = '#38BDF8') {
    this.isEchoActive = true;
    AudioSystem.playInteract?.();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:time-echo-start', {
          detail: { position, duration, color }
        })
      );
    }

    setTimeout(() => {
      this.isEchoActive = false;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('aervyn:time-echo-end'));
      }
    }, duration * 1000);
  }

  // 2. Signature Time Rewind Effect
  triggerTimeRewind(targetPosition = [0, 1, 0], duration = 1.8) {
    this.isRewinding = true;
    AudioSystem.playAbilityRecall?.();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:time-rewind-start', {
          detail: { targetPosition, duration }
        })
      );
    }

    setTimeout(() => {
      this.isRewinding = false;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('aervyn:time-rewind-end'));
      }
    }, duration * 1000);
  }

  // 3. Signature Time Freeze Effect
  triggerTimeFreeze(duration = 4.0) {
    this.isFrozen = true;
    AudioSystem.playAbilityFreeze?.();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:time-freeze-start', {
          detail: { duration }
        })
      );
    }

    setTimeout(() => {
      this.isFrozen = false;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('aervyn:time-freeze-end'));
      }
    }, duration * 1000);
  }

  // 4. Combat Sparks & Impact Flash
  triggerCombatImpact(position = [0, 1, 0], type = 'chrono', damage = 20) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:vfx-combat-impact', {
          detail: { position, type, damage, timestamp: performance.now() }
        })
      );
    }
  }

  // 5. Portal Energy Surge
  triggerPortalSurge(position = [0, 5, -31], intensity = 1.0) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:vfx-portal-surge', {
          detail: { position, intensity, timestamp: performance.now() }
        })
      );
    }
  }
}

export const TemporalVFXManager = new TemporalVFXManagerSystem();
export default TemporalVFXManager;
