/**
 * AERVYN: Echoes of Time - Centralized AudioContext Delegation Bridge
 * Routes AudioProvider React state, volume sliders, mute toggles, and UI/portal/time-shift cues
 * directly through the single centralized AudioSystem, AudioMixer, and AudioSettings pipeline.
 */

import AudioSystem from '../systems/AudioSystem';
import AudioSettings from './AudioSettings';

export function normalizeUnitVolume(val, fallback = 0.8) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  if (n > 1) return Math.max(0, Math.min(1, n / 100));
  return Math.max(0, Math.min(1, n));
}

export function toPercentVolume(val, fallbackPct = 80) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallbackPct;
  const scaled = n <= 1 ? n * 100 : n;
  return Math.max(0, Math.min(100, Math.round(scaled)));
}

export function createAudioContextBridge() {
  const snap = AudioSettings.getSettings();
  return {
    snapshot: {
      muted: Boolean(snap.muted),
      masterVolume: normalizeUnitVolume(snap.masterVolume, 0.8),
      sfxVolume: normalizeUnitVolume(snap.sfxVolume, 0.8),
      musicVolume: normalizeUnitVolume(snap.musicVolume, 0.6),
      ambientVolume: normalizeUnitVolume(snap.ambientVolume, 0.7)
    },
    setMuted: (muted) => {
      AudioSettings.update({ muted: Boolean(muted) });
    },
    toggleMute: () => {
      const curr = AudioSettings.getSettings();
      AudioSettings.update({ muted: !curr.muted });
    },
    setMasterVolume: (vol) => {
      AudioSettings.update({ masterVolume: toPercentVolume(vol, 80) });
    },
    setSfxVolume: (vol) => {
      AudioSettings.update({ sfxVolume: toPercentVolume(vol, 80) });
    },
    setMusicVolume: (vol) => {
      AudioSettings.update({ musicVolume: toPercentVolume(vol, 60) });
    },
    setAmbientVolume: (vol) => {
      AudioSettings.update({ ambientVolume: toPercentVolume(vol, 70) });
    },
    pause: () => AudioSystem.pause(),
    resume: () => AudioSystem.resume(),
    setMusicState: (state = 'EXPLORATION', fade = 1.0) => AudioSystem.setMusicState(state, fade),
    playClick: () => {
      AudioSystem.init();
      AudioSystem.playUIClick();
    },
    playPortal: () => {
      AudioSystem.init();
      AudioSystem.playPortalActivate();
    },
    playTimeShift: (toEpoch = 'past') => {
      AudioSystem.init();
      AudioSystem.playTimeShift(toEpoch);
    },
    playSuccess: () => {
      AudioSystem.init();
      AudioSystem.playUISuccess();
    },
    playLevelUp: () => {
      AudioSystem.init();
      AudioSystem.playVictory();
    }
  };
}
