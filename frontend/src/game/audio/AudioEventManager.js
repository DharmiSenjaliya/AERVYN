/**
 * AERVYN: Echoes of Time - Gameplay Audio Event Bridge
 * Coordinates reactive music states, biome ambience profiles, combat impact SFX,
 * time-travel audio distortions, and pause/exit lifecycle cleanly outside React UI.
 */

import GameState from '../engine/GameState';
import AudioMixer from './AudioMixer';
import MusicManager from './MusicManager';
import AmbientManager from './AmbientManager';
import SFXManager from './SFXManager';

class AudioEventManagerSystem {
  constructor() {
    this.initialized = false;
    this.activeEncounterCount = 0;
    this.lastDamageTime = 0;
    this.timeTravelTimer = null;
    this.unsubGameState = null;
  }

  init() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    window.addEventListener('aervyn:combat-attack', this.onCombatAttack);
    window.addEventListener('aervyn:epoch-changed', this.onEpochChanged);
    window.addEventListener('aervyn:encounter-start', this.onEncounterStart);
    window.addEventListener('aervyn:encounter-complete', this.onEncounterComplete);
    window.addEventListener('aervyn:symbol-sequence-solved', this.onMysterySolved);
    window.addEventListener('aervyn:puzzle-solved', this.onMysterySolved);
    window.addEventListener('aervyn:hidden-door-opened', this.onHiddenDoorOpened);
    window.addEventListener('aervyn:player-damage', this.onPlayerDamage);
    window.addEventListener('aervyn:artifact-collected', this.onArtifactCollected);

    this.unsubGameState = GameState.subscribe((state) => {
      this.syncMusicAndAmbienceFromState(state);
    });
  }

  destroy() {
    if (!this.initialized || typeof window === 'undefined') return;
    this.initialized = false;

    if (this.timeTravelTimer) {
      clearTimeout(this.timeTravelTimer);
      this.timeTravelTimer = null;
    }

    window.removeEventListener('aervyn:combat-attack', this.onCombatAttack);
    window.removeEventListener('aervyn:epoch-changed', this.onEpochChanged);
    window.removeEventListener('aervyn:encounter-start', this.onEncounterStart);
    window.removeEventListener('aervyn:encounter-complete', this.onEncounterComplete);
    window.removeEventListener('aervyn:symbol-sequence-solved', this.onMysterySolved);
    window.removeEventListener('aervyn:puzzle-solved', this.onMysterySolved);
    window.removeEventListener('aervyn:hidden-door-opened', this.onHiddenDoorOpened);
    window.removeEventListener('aervyn:player-damage', this.onPlayerDamage);
    window.removeEventListener('aervyn:artifact-collected', this.onArtifactCollected);

    if (this.unsubGameState) {
      this.unsubGameState();
      this.unsubGameState = null;
    }

    MusicManager.stop(0.3);
    AmbientManager.stopAmbience(0.3);
  }

  onCombatAttack = (e) => {
    const isHeavy = e.detail?.type === 'heavy';
    SFXManager.playPlayerAttack(isHeavy);
  };

  onEpochChanged = (e) => {
    const targetEpoch = e.detail?.epoch || 'present';
    SFXManager.playTimeShift(targetEpoch);
    AmbientManager.setZoneProfile(targetEpoch === 'past' ? 'past' : 'outdoor');
    MusicManager.setState('TIME_TRAVEL', 0.45);

    if (this.timeTravelTimer) clearTimeout(this.timeTravelTimer);
    this.timeTravelTimer = setTimeout(() => {
      if (GameState.getState().currentScene === 'playing') {
        this.syncMusicAndAmbienceFromState(GameState.getState());
      }
    }, 2600);
  };

  onEncounterStart = () => {
    this.activeEncounterCount += 1;
    MusicManager.setState('COMBAT', 0.65);
  };

  onEncounterComplete = () => {
    this.activeEncounterCount = Math.max(0, this.activeEncounterCount - 1);
    SFXManager.playEnemyDefeat();
    if (this.activeEncounterCount === 0 && GameState.getState().currentScene === 'playing') {
      this.syncMusicAndAmbienceFromState(GameState.getState());
    }
  };

  onMysterySolved = () => {
    SFXManager.playPuzzleSuccess();
    MusicManager.setState('MYSTERY', 0.8);
    setTimeout(() => {
      if (GameState.getState().currentScene === 'playing') {
        this.syncMusicAndAmbienceFromState(GameState.getState());
      }
    }, 3200);
  };

  onHiddenDoorOpened = () => {
    SFXManager.playDoorOpen();
  };

  onArtifactCollected = () => {
    SFXManager.playCollect();
  };

  onPlayerDamage = () => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastDamageTime < 180) return;
    this.lastDamageTime = now;
    SFXManager.playPlayerDamage();
  };

  syncMusicAndAmbienceFromState(state) {
    if (!state) return;

    const scene = state.currentScene;

    if (scene === 'paused') {
      MusicManager.stop(0.25);
      AmbientManager.stopAmbience(0.25);
      AudioMixer.suspend();
      return;
    }

    if (scene === 'menu') {
      this.activeEncounterCount = 0;
      AmbientManager.stopAmbience(0.4);
      if (AudioMixer.unlocked) {
        AudioMixer.resume();
        MusicManager.start('MAIN_MENU');
      } else {
        MusicManager.stop(0.3);
      }
      return;
    }

    if (scene === 'victory') {
      AmbientManager.stopAmbience(0.6);
      MusicManager.start('VICTORY');
      return;
    }

    if (scene === 'gameover') {
      AmbientManager.stopAmbience(0.4);
      SFXManager.playPlayerDefeat();
      MusicManager.start('DEFEAT');
      return;
    }

    if (scene === 'playing') {
      AudioMixer.resume();
      AmbientManager.startWorldAmbience(state.worldId || 'world_1');

      const pos = state.player?.position || [0, 0, 0];
      const inUndergroundOrSanctum = (pos[0] > 28 && pos[1] < -0.5) || pos[2] < -18;
      const inPast = state.currentEpoch === 'past';

      AmbientManager.setZoneProfile(inUndergroundOrSanctum ? 'temple' : inPast ? 'past' : 'outdoor');

      if (state.boss?.active) {
        const phaseState = state.boss.phase >= 2 ? 'BOSS_PHASE_2' : 'BOSS_PHASE_1';
        MusicManager.start(phaseState);
      } else if (this.activeEncounterCount > 0) {
        MusicManager.start('COMBAT');
      } else if (inUndergroundOrSanctum) {
        MusicManager.start('ANCIENT_TEMPLE');
      } else {
        MusicManager.start('EXPLORATION');
      }
    }
  }
}

export const AudioEventManager = new AudioEventManagerSystem();
export default AudioEventManager;
