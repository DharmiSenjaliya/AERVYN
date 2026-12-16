/**
 * AERVYN: Echoes of Time - Unified Audio System Facade
 * Routes all SFX, UI cues, music states, ambience, and voice synthesis
 * through a single shared Web Audio context managed by AudioMixer.
 */

import GameState from '../engine/GameState';
import AudioMixer from '../audio/AudioMixer';
import AudioManager from '../audio/AudioManager';
import MusicManager from '../audio/MusicManager';
import AmbientManager from '../audio/AmbientManager';
import VoiceManager from '../audio/VoiceManager';
import SFXManager from '../audio/SFXManager';
import SpatialAudioManager from '../audio/SpatialAudioManager';

class AudioSystemManager {
  getContext() {
    return AudioMixer.getContext();
  }

  init() {
    AudioManager.init();
  }

  isMuted() {
    return AudioMixer.isMuted;
  }

  getMasterVolume() {
    if (AudioMixer.isMuted) return 0;
    return AudioMixer.getChannelVolume('master');
  }

  getAmbientVolume() {
    if (AudioMixer.isMuted) return 0;
    return AudioMixer.getChannelVolume('ambient');
  }

  getSfxVolume() {
    if (AudioMixer.isMuted) return 0;
    return AudioMixer.getChannelVolume('sfx');
  }

  getMusicVolume() {
    if (AudioMixer.isMuted) return 0;
    return AudioMixer.getChannelVolume('music');
  }

  pause() {
    MusicManager.stop(0.2);
    AmbientManager.stopAmbience(0.2);
    return AudioMixer.suspend();
  }

  resume() {
    return AudioMixer.resume();
  }

  createSpatialPanner(position, maxDist = 24, rolloff = 1.6) {
    const ctx = this.getContext();
    return SpatialAudioManager.createPanner(ctx, position, maxDist, rolloff);
  }

  setMuted(muted) { AudioManager.setMuted(muted); }
  setMasterVolume(vol) { AudioManager.setMasterVolume(vol); }
  setMusicVolume(vol) { AudioManager.setMusicVolume(vol); }
  setAmbientVolume(vol) { AudioManager.setAmbientVolume(vol); }
  setSfxVolume(vol) { AudioManager.setSfxVolume(vol); }
  setVoiceVolume(vol) { AudioManager.setVoiceVolume(vol); }
  setUIVolume(vol) { AudioManager.setUIVolume(vol); }

  // Adaptive Music Controls
  startMusic(state = 'EXPLORATION') { MusicManager.start(state); }
  setMusicState(state = 'EXPLORATION', fade = 1.2) {
    if (!MusicManager.isPlaying && AudioMixer.unlocked) {
      MusicManager.start(state);
    } else {
      MusicManager.setState(state, fade);
    }
  }
  stopMusic(fade = 0.6) { MusicManager.stop(fade); }

  // Environmental Ambience Controls
  startAmbience() {
    const worldId = GameState.getState().worldId || 'world_1';
    AmbientManager.startWorldAmbience(worldId);
  }
  setWorldAmbience(worldId) { AmbientManager.startWorldAmbience(worldId); }
  startWorldAmbience(worldId) { AmbientManager.startWorldAmbience(worldId); }
  stopAmbience(fade = 0.6) { AmbientManager.stopAmbience(fade); }
  stopAmbient(fade = 0.6) { AmbientManager.stopAmbience(fade); }

  // Voice & Dialogue Pipeline
  startDialogue(speaker) { VoiceManager.startDialogue(speaker); }
  stopDialogue() { VoiceManager.stopDialogue(); }
  playDialogueBlip(char) { VoiceManager.playSpeechBlip(char); }

  // UI Sound Palette
  playUIHover() { AudioManager.playUIHover(); }
  playUIClick() { AudioManager.playUIClick(); }
  playMenuBeep() { AudioManager.playUIClick(); }
  playUIBack() { AudioManager.playUIBack(); }
  playUISuccess() { AudioManager.playUISuccess(); }
  playUIError() { AudioManager.playUIError(); }
  playWarning() { SFXManager.playPuzzleFail(); }
  playCheckpointSaved() { AudioManager.playCheckpointSaved(); }

  // Player Locomotion & Combat SFX
  playFootstep(isSprinting = false, surface = true) { SFXManager.playFootstep(isSprinting, surface); }
  playJump() { SFXManager.playJump(); }
  playLanding(intensity = 0.6) { SFXManager.playLanding(intensity); }
  playPlayerAttack(isHeavy = false) { SFXManager.playPlayerAttack(isHeavy); }
  playPlayerBlock() { SFXManager.playPlayerBlock(); }
  playPlayerDodge() { SFXManager.playPlayerDodge(); }
  playPlayerHurt() { SFXManager.playPlayerDamage(); }
  playPlayerDefeat() { SFXManager.playPlayerDefeat(); }

  // Temporal Abilities & Time Travel SFX
  playAbilityTimePulse() { SFXManager.playAbilityTimePulse(); }
  playAbilityTimeFreeze() { SFXManager.playAbilityTimeFreeze(); }
  playAbilityFreeze() { SFXManager.playAbilityTimeFreeze(); }
  playAbilityTemporalSlow() { SFXManager.playAbilityTimeFreeze(); }
  playAbilityReveal() { SFXManager.playPuzzleSuccess(); }
  playAbilityRecall() { SFXManager.playAbilityRecall(); }
  playTimeShift(toEpoch = 'past') { SFXManager.playTimeShift(toEpoch); }

  // Enemy & Boss SFX
  playEnemyAttack() { SFXManager.playEnemyAlert(); }
  playEnemyHurt() { SFXManager.playEnemyHit(); }
  playEnemyDefeat() { SFXManager.playEnemyDefeat(); }
  playBossTelegraph() { SFXManager.playBossTelegraph(); }
  playBossAttack() { SFXManager.playBossAttack(); }
  playBossHurt() { SFXManager.playBossDamage(); }
  playBossDefeat() { SFXManager.playBossDefeat(); }

  // Interactions, Puzzles & World Events
  playInteract() { SFXManager.playInteract(); }
  playCollect() { SFXManager.playCollect(); }
  playShardCollect() { SFXManager.playCollect(); }
  playDoorOpen() { SFXManager.playDoorOpen(); }
  playPressurePlate() { SFXManager.playPressurePlate(); }
  playPuzzleDial() { SFXManager.playPuzzleDial(); }
  playPuzzleSolved() { SFXManager.playPuzzleSuccess(); }
  playPlatformActivate() { SFXManager.playPortalActivate(); }
  playPortalActivate() { SFXManager.playPortalActivate(); }
  playPortalTeleport() { SFXManager.playTimeShift('past'); }
  playMatrixAlign() { SFXManager.playPuzzleDial(); }
  playMatrixComplete() { SFXManager.playPuzzleSuccess(); }
  playEndingDecision() { SFXManager.playVictory(); }
  playVictory() { SFXManager.playVictory(); }
}

export const AudioSystem = new AudioSystemManager();
export default AudioSystem;
