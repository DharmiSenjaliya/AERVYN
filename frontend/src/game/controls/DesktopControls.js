/**
 * AERVYN: Echoes of Time - Desktop Input Controller
 * Captures WASD / Arrow keys, Sprint, Jump, Interaction, Inventory, and Mouse Camera.
 */

import GameState from '../engine/GameState';
import InteractionSystem from '../systems/InteractionSystem';
import AudioSystem from '../systems/AudioSystem';
import ChronoAbilityManager from '../abilities/ChronoAbilityManager';
import InputDeviceManager, { INPUT_DEVICES } from './InputDeviceManager';
import GamepadManager from './GamepadManager';
import TutorialManager from '../systems/TutorialManager';

class DesktopControlsManager {
  constructor() {
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      jump: false
    };

    this.mouseDelta = { x: 0, y: 0 };
    this.initialized = false;
    this.isRightMouseDown = false;
    this.isDragLooking = false;
    this.dragMoved = false;
    this.toggleBlockActive = false;
    this.inputBlocked = false;
    this.modalBlocked = false;

    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);
    this.onMouseMove = this.handleMouseMove.bind(this);
    this.onMouseDown = this.handleMouseDown.bind(this);
    this.onMouseUp = this.handleMouseUp.bind(this);
    this.onContextMenu = this.handleContextMenu.bind(this);
    this.onPointerLockChange = this.handlePointerLockChange.bind(this);
    this.onWindowBlur = this.handleWindowBlur.bind(this);
  }

  init() {
    if (this.initialized) return;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.initialized = true;
  }

  destroy() {
    this.exitPointerLock();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.initialized = false;
  }

  isPointerLocked() {
    return typeof document !== 'undefined' && Boolean(document.pointerLockElement);
  }

  requestPointerLock(targetEl) {
    try {
      if (!targetEl || this.isPointerLocked()) return;
      if (typeof targetEl.requestPointerLock === 'function') {
        const res = targetEl.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Gracefully fall back to drag-look if pointer lock is unavailable
    }
  }

  exitPointerLock() {
    try {
      if (typeof document !== 'undefined' && document.pointerLockElement && typeof document.exitPointerLock === 'function') {
        document.exitPointerLock();
      }
    } catch {
      // ignore
    }
  }

  handlePointerLockChange() {
    if (this.isPointerLocked()) {
      TutorialManager.recordFocusActivated();
    }
  }

  setInputBlocked(blocked, modalOpen = false) {
    this.inputBlocked = Boolean(blocked);
    this.modalBlocked = Boolean(modalOpen);
    if (this.inputBlocked) {
      this.resetInputState();
    }
  }

  resetInputState() {
    this.handleWindowBlur();
    if (this.isRightMouseDown || this.toggleBlockActive) {
      this.isRightMouseDown = false;
      this.toggleBlockActive = false;
      window.dispatchEvent(new CustomEvent('aervyn:combat-block-end'));
    }
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
  }

  handleWindowBlur() {
    // Clear stuck keys when tab loses focus
    this.keys.forward = false;
    this.keys.backward = false;
    this.keys.left = false;
    this.keys.right = false;
    this.keys.sprint = false;
    this.keys.jump = false;
    this.isDragLooking = false;
  }

  handleContextMenu(e) {
    if (GameState.getState().currentScene === 'playing') {
      e.preventDefault();
    }
  }

  getKeybindings() {
    const custom = GameState.getState()?.settings?.keybindings || {};
    return {
      forward: custom.forward || 'w',
      backward: custom.backward || 's',
      left: custom.left || 'a',
      right: custom.right || 'd',
      jump: custom.jump || ' ',
      sprint: custom.sprint || 'Shift',
      interact: custom.interact || 'e',
      attack: custom.attack || 'f',
      heavyAttack: custom.heavyAttack || 'r',
      dodge: custom.dodge || 'q',
      epochShift: custom.epochShift || 't',
      inventory: custom.inventory || 'i',
      journal: custom.journal || 'j'
    };
  }

  matchesBinding(e, boundKey) {
    if (!boundKey) return false;
    if (boundKey === ' ' && (e.key === ' ' || e.code === 'Space')) return true;
    return e.key.toLowerCase() === String(boundKey).toLowerCase();
  }

  handleKeyDown(e) {
    // Do not intercept while user is typing
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
      return;
    }

    const activeScene = GameState.getState().currentScene;
    if (e.key === 'Escape' && activeScene === 'paused' && !this.modalBlocked) {
      GameState.setScene('playing');
      return;
    }

    // Do not intercept gameplay keys while blocked by cinematic/modal or non-playing state
    if (this.inputBlocked) return;

    // Only capture while actively playing
    if (activeScene !== 'playing') {
      return;
    }

    InputDeviceManager.setActiveDevice(INPUT_DEVICES.KEYBOARD);
    GamepadManager.reportTelemetry('INPUT_DEVICE_ACTIVE', 'keyboard_mouse');
    AudioSystem.startAmbience();

    TutorialManager.recordFocusActivated();

    const binds = this.getKeybindings();
    const settings = GameState.getState()?.settings || {};

    // Prevent default browser scrolling on space or arrow keys
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) || this.matchesBinding(e, binds.jump)) {
      e.preventDefault();
    }

    if (this.matchesBinding(e, binds.forward) || e.key === 'ArrowUp') this.keys.forward = true;
    if (this.matchesBinding(e, binds.backward) || e.key === 'ArrowDown') this.keys.backward = true;
    if (this.matchesBinding(e, binds.left) || e.key === 'ArrowLeft') this.keys.left = true;
    if (this.matchesBinding(e, binds.right) || e.key === 'ArrowRight') this.keys.right = true;

    if (this.matchesBinding(e, binds.sprint)) {
      if (settings.toggleSprint) {
        if (!e.repeat) this.keys.sprint = !this.keys.sprint;
      } else {
        this.keys.sprint = true;
      }
    }

    if (this.matchesBinding(e, binds.jump)) this.keys.jump = true;

    // Interaction trigger
    if (!e.repeat && this.matchesBinding(e, binds.interact)) {
      InteractionSystem.trigger();
    }

    // Chrono Strike / Attack trigger
    if (!e.repeat && this.matchesBinding(e, binds.attack)) {
      window.dispatchEvent(new CustomEvent('aervyn:player-attack'));
    }

    // Heavy Chrono Cleave trigger [R]
    if (!e.repeat && this.matchesBinding(e, binds.heavyAttack)) {
      window.dispatchEvent(new CustomEvent('aervyn:player-heavy-attack'));
    }

    // Chrono Epoch Shift trigger [T]
    if (!e.repeat && this.matchesBinding(e, binds.epochShift)) {
      window.dispatchEvent(new CustomEvent('aervyn:epoch-shift-request'));
    }

    // Chrono Dash / Dodge trigger
    if (!e.repeat && this.matchesBinding(e, binds.dodge)) {
      window.dispatchEvent(new CustomEvent('aervyn:player-dodge'));
    }

    // Chrono Abilities [1, 2, 3, 4]
    if (e.key === '1') {
      ChronoAbilityManager.triggerAbility('time_pulse');
    } else if (e.key === '2') {
      ChronoAbilityManager.triggerAbility('temporal_slow');
    } else if (e.key === '3') {
      ChronoAbilityManager.triggerAbility('time_freeze');
    } else if (e.key === '4') {
      ChronoAbilityManager.triggerAbility('temporal_reveal');
    }

    // Inventory toggle
    if (!e.repeat && this.matchesBinding(e, binds.inventory)) {
      window.dispatchEvent(new CustomEvent('aervyn:toggle-inventory'));
    }

    // Story Journal toggle
    if (!e.repeat && this.matchesBinding(e, binds.journal)) {
      window.dispatchEvent(new CustomEvent('aervyn:toggle-journal'));
    }

    // Pause toggle [ESC]
    if (e.key === 'Escape') {
      this.exitPointerLock();
      GameState.setScene('paused');
    }
  }

  handleMouseDown(e) {
    if (this.inputBlocked || GameState.getState().currentScene !== 'playing') return;

    // Don't trigger if clicking on HUD buttons or modals
    if (e.target.closest('button') || e.target.closest('.glass-panel') || e.target.closest('input')) {
      return;
    }

    if (e.button === 0) {
      if (!this.isPointerLocked()) {
        this.isDragLooking = true;
        this.dragMoved = false;
      } else {
        window.dispatchEvent(new CustomEvent(e.shiftKey ? 'aervyn:player-heavy-attack' : 'aervyn:player-attack'));
      }
    } else if (e.button === 2) {
      // Temporal Shield Block (Right click - hold or toggle accessibility mode)
      const toggleBlock = Boolean(GameState.getState()?.settings?.toggleBlock);
      if (toggleBlock) {
        this.toggleBlockActive = !this.toggleBlockActive;
        window.dispatchEvent(
          new CustomEvent(this.toggleBlockActive ? 'aervyn:combat-block-start' : 'aervyn:combat-block-end')
        );
      } else {
        this.isRightMouseDown = true;
        window.dispatchEvent(new CustomEvent('aervyn:combat-block-start'));
      }
    }
  }

  handleMouseUp(e) {
    if (e.button === 0 && this.isDragLooking) {
      if (!this.dragMoved && GameState.getState().currentScene === 'playing') {
        window.dispatchEvent(new CustomEvent('aervyn:player-attack'));
      }
      this.isDragLooking = false;
      this.dragMoved = false;
    }
    if (e.button === 2 && this.isRightMouseDown) {
      this.isRightMouseDown = false;
      if (!GameState.getState()?.settings?.toggleBlock) {
        window.dispatchEvent(new CustomEvent('aervyn:combat-block-end'));
      }
    }
  }

  handleKeyUp(e) {
    const binds = this.getKeybindings();
    const settings = GameState.getState()?.settings || {};
    if (this.matchesBinding(e, binds.forward) || e.key === 'ArrowUp') this.keys.forward = false;
    if (this.matchesBinding(e, binds.backward) || e.key === 'ArrowDown') this.keys.backward = false;
    if (this.matchesBinding(e, binds.left) || e.key === 'ArrowLeft') this.keys.left = false;
    if (this.matchesBinding(e, binds.right) || e.key === 'ArrowRight') this.keys.right = false;
    if (this.matchesBinding(e, binds.sprint) && !settings.toggleSprint) this.keys.sprint = false;
    if (this.matchesBinding(e, binds.jump)) this.keys.jump = false;
  }

  handleMouseMove(e) {
    if (this.inputBlocked || GameState.getState().currentScene !== 'playing') return;
    if (!this.isPointerLocked() && !this.isDragLooking) return;

    if (this.isDragLooking && (Math.abs(e.movementX) > 2 || Math.abs(e.movementY) > 2)) {
      this.dragMoved = true;
    }

    const settings = GameState.getState().settings || {};
    const sensitivity = settings.mouseSensitivity || 1.0;
    const invertSign = settings.invertY ? -1 : 1;
    this.mouseDelta.x += e.movementX * 0.0024 * sensitivity;
    this.mouseDelta.y += e.movementY * 0.0024 * sensitivity * invertSign;
  }

  getMovementVector() {
    let forward = 0;
    let right = 0;

    if (this.keys.forward) forward += 1;
    if (this.keys.backward) forward -= 1;
    if (this.keys.right) right += 1;
    if (this.keys.left) right -= 1;

    return {
      forward,
      right,
      sprint: this.keys.sprint,
      jump: this.keys.jump
    };
  }

  consumeMouseDelta() {
    const delta = { ...this.mouseDelta };
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
    return delta;
  }
}

export const DesktopControls = new DesktopControlsManager();
export default DesktopControls;
