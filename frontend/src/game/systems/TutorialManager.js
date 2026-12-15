/**
 * AERVYN: Echoes of Time - Beginner-Friendly Interactive Tutorial Manager
 * Guides first-time players step-by-step through real 3D gameplay actions:
 * 1. Activate Controls (Click / Tap)
 * 2. Move with W/A/S/D or Virtual Joystick toward a glowing 3D beacon
 * 3. Rotate Camera with Mouse or Touch Swipe
 * 4. Jump with Space or Touch Jump button
 * 5. Sprint with Shift + W or Touch Sprint toward an ancient structure
 * 6. Approach & Collect the glowing Memory Fragment with E / ACT
 * 7. Open Pause Menu with ESC / Pause icon for Help & Cloud/Local Save
 */

import GameState from '../engine/GameState';
import AudioSystem from './AudioSystem';
import SideMissionManager from './SideMissionManager';
import SaveSystem from './SaveSystem';

const STORAGE_KEY_PREFIX = 'aervyn_tutorial_state_v1_';

export const TUTORIAL_STEPS = [
  {
    id: 'focus',
    keyVisual: 'focus',
    mobileHighlight: 'focus',
    desktopTitle: 'Activate Game Controls',
    desktopHint: 'Click anywhere on the 3D world to lock in keyboard & mouse controls.',
    mobileTitle: 'Activate Touch Controls',
    mobileHint: 'Tap anywhere on the screen to begin your journey.',
    objectiveLabel: 'Click or tap the game view'
  },
  {
    id: 'move',
    keyVisual: 'wasd',
    mobileHighlight: 'move',
    desktopTitle: 'Move Explorer',
    desktopHint: 'Hold W A S D (or Arrow keys) to walk to the glowing courtyard marker.',
    mobileTitle: 'Walk Around',
    mobileHint: 'Drag the Left Joystick to walk toward the glowing marker.',
    objectiveLabel: 'Reach the Bridge Entrance',
    targetPosition: [0, 0.25, 18.4],
    targetRadius: 2.0,
    beaconColor: '#00D9FF'
  },
  {
    id: 'camera',
    keyVisual: 'mouse',
    mobileHighlight: 'camera',
    desktopTitle: 'Look Around',
    desktopHint: 'Move your Mouse left, right, or up to rotate the camera.',
    mobileTitle: 'Rotate Camera',
    mobileHint: 'Swipe on the right side of the screen to look around.',
    objectiveLabel: 'Rotate camera view'
  },
  {
    id: 'jump',
    keyVisual: 'space',
    mobileHighlight: 'jump',
    desktopTitle: 'Jump',
    desktopHint: 'Press SPACE to leap into the air over ancient stone.',
    mobileTitle: 'Jump',
    mobileHint: 'Tap the blue ▲ button on the right to jump.',
    objectiveLabel: 'Perform a jump'
  },
  {
    id: 'sprint',
    keyVisual: 'shift',
    mobileHighlight: 'sprint',
    desktopTitle: 'Sprint to Ancient Ruins',
    desktopHint: 'Hold SHIFT + W to run to the glowing ancient colonnade.',
    mobileTitle: 'Sprint to Ruins',
    mobileHint: 'Tap ⚡ Sprint, then move to the glowing ancient colonnade.',
    objectiveLabel: 'Cross Bridge to Courtyard Beacon',
    targetPosition: [0, 0.05, 4.2],
    targetRadius: 2.4,
    beaconColor: '#38BDF8'
  },
  {
    id: 'interact',
    keyVisual: 'e',
    mobileHighlight: 'interact',
    desktopTitle: 'Collect Memory Fragment',
    desktopHint: 'Walk close to the glowing purple artifact, then press E to collect it.',
    mobileTitle: 'Collect Memory Fragment',
    mobileHint: 'Walk to the glowing artifact and tap gold ACT to collect it.',
    objectiveLabel: 'Collect Memory Fragment: Coronation Echo',
    targetPosition: [1.8, 1.0, 7.6],
    targetRadius: 2.4,
    beaconColor: '#C084FC'
  },
  {
    id: 'pause',
    keyVisual: 'esc',
    mobileHighlight: 'pause',
    desktopTitle: 'Pause & Controls Help',
    desktopHint: 'Press ESC anytime to open Pause Menu, Controls Help, or Save.',
    mobileTitle: 'Pause & Help',
    mobileHint: 'Tap ❚❚ at top-right anytime for Controls Help and Save.',
    objectiveLabel: 'Press ESC or tap Pause to finish guide'
  }
];

class TutorialManagerService {
  constructor() {
    this.active = false;
    this.completed = false;
    this.skipped = false;
    this.isReplay = false;
    this.stepIndex = 0;
    this.transitioning = false;
    this.completedStepBanner = null;
    this.distanceToTarget = null;
    this.cameraAccumulatedRad = 0;
    this.sprintUsedThisStep = false;
    this.jumpTriggeredThisStep = false;
    this.hasLeftGroundForJump = false;
    this.dynamicTarget = null;
    this.listeners = new Set();
    this._transitionTimeout = null;
    this._lastBroadcastDist = null;
    this._initializedListeners = false;
  }

  getStorageKey() {
    try {
      const rawUser = localStorage.getItem('aervyn_user');
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        if (parsed?.id) return `${STORAGE_KEY_PREFIX}user_${parsed.id}`;
      }
    } catch {
      // ignore parse errors
    }
    return `${STORAGE_KEY_PREFIX}guest`;
  }

  readStoredStatus() {
    try {
      const raw = localStorage.getItem(this.getStorageKey());
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  writeStoredStatus(data) {
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify({
        completed: Boolean(data.completed),
        skipped: Boolean(data.skipped),
        updatedAt: new Date().toISOString()
      }));
    } catch {
      // ignore storage quota errors
    }
  }

  subscribe(callback) {
    this.listeners.add(callback);
    callback(this.getSnapshot());
    return () => this.listeners.delete(callback);
  }

  notify() {
    const snap = this.getSnapshot();
    for (const cb of this.listeners) {
      try {
        cb(snap);
      } catch {
        // ignore listener failure
      }
    }
  }

  getCurrentStep() {
    if (!this.active) return null;
    return TUTORIAL_STEPS[this.stepIndex] || null;
  }

  getActiveTarget() {
    const step = this.getCurrentStep();
    if (!step) return null;

    if (step.id === 'interact') {
      if (this.dynamicTarget) return this.dynamicTarget;

      // If first memory fragment isn't collected yet, guide directly to it
      if (!SideMissionManager.collectedIds?.has('col_w1_mem_01')) {
        return {
          position: [1.8, 1.0, 7.6],
          radius: 2.4,
          color: '#C084FC',
          label: 'Memory Fragment: Coronation Echo'
        };
      }
      // Fallback target for replay when Coronation Echo was already collected
      if (!GameState.getState().inventory?.hasKeystone) {
        return {
          position: [0, 1.2, 0],
          radius: 2.5,
          color: '#F5B942',
          label: 'Chrono Keystone Pedestal'
        };
      }
      return {
        position: [-12, 1.2, 3],
        radius: 2.4,
        color: '#00D9FF',
        label: 'Fragment of Antiquity'
      };
    }

    if (step.targetPosition) {
      return {
        position: step.targetPosition,
        radius: step.targetRadius || 2.0,
        color: step.beaconColor || '#00D9FF',
        label: step.objectiveLabel
      };
    }

    return null;
  }

  getSnapshot() {
    const step = this.getCurrentStep();
    const target = this.getActiveTarget();
    return {
      active: this.active,
      completed: this.completed,
      skipped: this.skipped,
      isReplay: this.isReplay,
      stepIndex: this.stepIndex,
      totalSteps: TUTORIAL_STEPS.length,
      step,
      target,
      distanceToTarget: this.distanceToTarget,
      transitioning: this.transitioning,
      completedStepBanner: this.completedStepBanner
    };
  }

  /**
   * Bind global events once (artifact collection, progress load sync)
   */
  init() {
    if (typeof window === 'undefined' || this._initializedListeners) return;
    this._initializedListeners = true;

    window.addEventListener('aervyn:artifact-collected', (e) => {
      if (!this.active || this.transitioning) return;
      const step = this.getCurrentStep();
      if (step?.id === 'interact') {
        this.completeCurrentStep(`Collected ${e.detail?.name || 'Artifact'}!`);
      }
    });

    window.addEventListener('aervyn:player-interact', () => {
      if (!this.active || this.transitioning) return;
      const step = this.getCurrentStep();
      if (step?.id === 'interact' && this.isReplay) {
        // In replay mode, interacting near the target counts even if collectibles were already collected earlier
        const target = this.getActiveTarget();
        const pos = GameState.getState().player?.position || [0, 0, 6];
        if (target) {
          const dist = Math.hypot(pos[0] - target.position[0], pos[2] - target.position[2]);
          if (dist <= (target.radius || 2.5) + 0.6) {
            this.completeCurrentStep('Interaction Verified!');
          }
        }
      }
    });

    window.addEventListener('aervyn:progress-loaded', (e) => {
      this.syncFromProgress(e.detail?.progress);
    });
  }

  syncFromProgress(progress) {
    if (!progress) return;
    const flags = Array.isArray(progress.story_flags) ? progress.story_flags : [];
    const hasProgress =
      flags.includes('tutorial_completed') ||
      Number(progress.current_step || 1) >= 3 ||
      (Array.isArray(progress.inventory) && progress.inventory.length > 0) ||
      Number(progress.playtime_seconds || 0) > 120;

    if (hasProgress && !this.isReplay) {
      this.completed = true;
      this.active = false;
      this.writeStoredStatus({ completed: true, skipped: false });
      this.notify();
    }
  }

  shouldAutoStart(state = GameState.getState()) {
    if (this.active || this.completed || this.skipped) return false;
    if (state.worldId !== 'world_1') return false;

    const stored = this.readStoredStatus();
    if (stored?.completed || stored?.skipped) {
      this.completed = Boolean(stored.completed);
      this.skipped = Boolean(stored.skipped);
      return false;
    }

    const flags = Array.isArray(state.storyFlags) ? state.storyFlags : [];
    const hasExistingProgress =
      flags.includes('tutorial_completed') ||
      (state.mission?.currentStep || 1) >= 3 ||
      (state.inventory?.items?.length || 0) > 0 ||
      (state.playtimeSeconds || 0) > 120;

    if (hasExistingProgress) {
      this.completed = true;
      this.writeStoredStatus({ completed: true, skipped: false });
      return false;
    }

    return true;
  }

  startIfEligible() {
    this.init();
    const state = GameState.getState();
    if (this.shouldAutoStart(state)) {
      this.start(false);
    } else {
      this.notify();
    }
  }

  start(isReplay = false) {
    this.init();
    if (this._transitionTimeout) {
      clearTimeout(this._transitionTimeout);
      this._transitionTimeout = null;
    }

    this.active = true;
    this.isReplay = isReplay;
    this.stepIndex = 0;
    this.transitioning = false;
    this.completedStepBanner = null;
    this.distanceToTarget = null;
    this._lastBroadcastDist = null;
    this.cameraAccumulatedRad = 0;
    this.sprintUsedThisStep = false;
    this.jumpTriggeredThisStep = false;
    this.hasLeftGroundForJump = false;
    this.dynamicTarget = null;

    this.notify();
  }

  replayTutorial() {
    const state = GameState.getState();
    if (state.worldId !== 'world_1') {
      GameState.setWorld('world_1');
    }
    this.start(true);
    if (state.currentScene === 'paused') {
      GameState.setScene('playing');
    }
  }

  resetStepTrackers() {
    this.cameraAccumulatedRad = 0;
    this.sprintUsedThisStep = false;
    this.jumpTriggeredThisStep = false;
    this.hasLeftGroundForJump = false;
    this.distanceToTarget = null;
    this._lastBroadcastDist = null;
  }

  completeCurrentStep(feedbackLabel = null) {
    if (!this.active || this.transitioning) return;
    const current = this.getCurrentStep();
    if (!current) return;

    this.transitioning = true;
    this.completedStepBanner = feedbackLabel || `${current.desktopTitle} — Done!`;
    AudioSystem.playUISuccess?.();
    this.notify();

    if (this._transitionTimeout) clearTimeout(this._transitionTimeout);
    this._transitionTimeout = setTimeout(() => {
      this._transitionTimeout = null;
      this.completedStepBanner = null;
      this.transitioning = false;
      this.resetStepTrackers();

      if (this.stepIndex + 1 >= TUTORIAL_STEPS.length) {
        this.finishTutorial(false);
      } else {
        this.stepIndex += 1;
        this.notify();
      }
    }, 950);
  }

  finishTutorial(wasSkipped = false) {
    if (this._transitionTimeout) {
      clearTimeout(this._transitionTimeout);
      this._transitionTimeout = null;
    }

    this.active = false;
    this.transitioning = false;
    this.completedStepBanner = null;
    this.completed = !wasSkipped;
    this.skipped = wasSkipped;

    this.writeStoredStatus({ completed: !wasSkipped, skipped: wasSkipped });

    // Record completion safely inside storyFlags without mutating existing campaign step/inventory
    const state = GameState.getState();
    const currentFlags = Array.isArray(state.storyFlags) ? state.storyFlags : [];
    const nextFlags = currentFlags.includes('tutorial_completed')
      ? currentFlags
      : [...currentFlags, 'tutorial_completed'];

    GameState.setState({
      tutorialCompleted: true,
      storyFlags: nextFlags
    });

    if (!wasSkipped && !this.isReplay) {
      SaveSystem.saveProgress();
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:notify', {
          detail: {
            type: wasSkipped ? 'info' : 'achievement',
            title: wasSkipped ? 'TUTORIAL SKIPPED' : 'TRAINING COMPLETE',
            message: wasSkipped
              ? 'Replay anytime from Settings or Pause Menu.'
              : 'All core controls mastered! Approach the Chrono Keystone pedestal to continue.',
            duration: 4200
          }
        })
      );
    }

    this.isReplay = false;
    this.notify();
  }

  // --- LIVE RUNTIME INPUT HOOKS (called from PlayerCharacter / Camera / GameEngine) ---

  recordFocusActivated() {
    if (!this.active || this.transitioning) return;
    if (this.getCurrentStep()?.id === 'focus') {
      this.completeCurrentStep('Controls Active!');
    }
  }

  trackCameraDelta(deltaRadians) {
    if (!this.active || this.transitioning) return;
    if (this.getCurrentStep()?.id !== 'camera') return;

    this.cameraAccumulatedRad += Math.abs(deltaRadians || 0);
    if (this.cameraAccumulatedRad >= 0.45) {
      this.completeCurrentStep('Camera Ready!');
    }
  }

  trackFrame({ playerPos, isMoving, isSprinting, isGrounded, jump }) {
    if (!this.active || this.transitioning || !playerPos) return;
    const step = this.getCurrentStep();
    if (!step) return;

    // Update target distance cleanly (quantized to 0.2m so React isn't spammed every frame)
    const target = this.getActiveTarget();
    if (target) {
      const dist = Math.hypot(playerPos[0] - target.position[0], playerPos[2] - target.position[2]);
      const rounded = Math.round(dist * 5) / 5;
      if (this._lastBroadcastDist === null || Math.abs(rounded - this._lastBroadcastDist) >= 0.2) {
        this._lastBroadcastDist = rounded;
        this.distanceToTarget = rounded;
        this.notify();
      }

      if (step.id === 'move' && isMoving && dist <= (target.radius || 2.0)) {
        this.completeCurrentStep('Courtyard Marker Reached!');
        return;
      }

      if (step.id === 'sprint') {
        if (isSprinting) this.sprintUsedThisStep = true;
        if (this.sprintUsedThisStep && dist <= (target.radius || 2.2)) {
          this.completeCurrentStep('Ancient Colonnade Reached!');
          return;
        }
      }
    }

    if (step.id === 'jump') {
      if (jump) this.jumpTriggeredThisStep = true;
      if (!isGrounded) this.hasLeftGroundForJump = true;
      if (this.hasLeftGroundForJump || (this.jumpTriggeredThisStep && !isGrounded)) {
        this.completeCurrentStep('Jump Mastered!');
      }
    }
  }

  trackSceneChange(sceneName) {
    if (!this.active || this.transitioning) return;
    if (sceneName === 'paused' && this.getCurrentStep()?.id === 'pause') {
      this.completeCurrentStep('Pause Menu & Help Ready!');
    }
  }
}

export const TutorialManager = new TutorialManagerService();
export default TutorialManager;
