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
    this.toggleBlockActive = false;

    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);
    this.onMouseMove = this.handleMouseMove.bind(this);
    this.onMouseDown = this.handleMouseDown.bind(this);
    this.onMouseUp = this.handleMouseUp.bind(this);
    this.onContextMenu = this.handleContextMenu.bind(this);
  }

  init() {
    if (this.initialized) return;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    this.initialized = true;
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    this.initialized = false;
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
      dodge: custom.dodge || 'q',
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
    // Do not intercept while user is typing or capturing a keybind
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
      return;
    }

    // Start ambient background on first keystroke & switch active input indicator
    InputDeviceManager.setActiveDevice(INPUT_DEVICES.KEYBOARD);
    GamepadManager.reportTelemetry('INPUT_DEVICE_ACTIVE', 'keyboard_mouse');
    AudioSystem.startAmbience();

    // Only capture while actively playing or paused
    if (GameState.getState().currentScene !== 'playing') {
      if (e.key === 'Escape' && GameState.getState().currentScene === 'paused') {
        GameState.setScene('playing');
      }
      return;
    }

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
      GameState.setScene('paused');
    }
  }

  handleMouseDown(e) {
    if (GameState.getState().currentScene !== 'playing') return;

    // Don't trigger if clicking on HUD buttons or modals
    if (e.target.closest('button') || e.target.closest('.glass-panel') || e.target.closest('input')) {
      return;
    }

    if (e.button === 0) {
      // Primary Attack (Left click)
      window.dispatchEvent(new CustomEvent('aervyn:player-attack'));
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
    if (GameState.getState().currentScene === 'playing') {
      const settings = GameState.getState().settings || {};
      const sensitivity = settings.mouseSensitivity || 1.0;
      const invertSign = settings.invertY ? -1 : 1;
      this.mouseDelta.x += e.movementX * 0.002 * sensitivity;
      this.mouseDelta.y += e.movementY * 0.002 * sensitivity * invertSign;
    }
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
