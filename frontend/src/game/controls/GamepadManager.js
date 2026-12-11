/**
 * AERVYN: Echoes of Time - Browser Gamepad API Controller & Haptics Manager
 * Unified polling, multi-controller tracking, configurable mapping, deadzones,
 * disconnect/visibility safety, haptic feedback, and menu navigation dispatch.
 */

import GameState from '../engine/GameState';
import InteractionSystem from '../systems/InteractionSystem';
import ChronoAbilityManager, { CHRONO_ABILITIES } from '../abilities/ChronoAbilityManager';
import InputDeviceManager, { INPUT_DEVICES, CONTROLLER_LAYOUTS } from './InputDeviceManager';
import api from '../../services/api';

export const DEFAULT_GAMEPAD_CONFIG = {
  enabled: true,
  moveSensitivity: 1.0,
  moveDeadzone: 0.16,
  cameraSensitivity: 2.3,
  cameraDeadzone: 0.15,
  cameraSpeedLimit: 4.5,
  invertX: false,
  invertY: false,
  vibrationEnabled: true,
  preferredControllerIndex: null,
  mappings: {
    jump: 0,       // A / Cross
    dodge: 1,      // B / Circle
    interact: 2,   // X / Square
    inventory: 3,  // Y / Triangle
    prevAbility: 4,// LB / L1
    nextAbility: 5,// RB / R1
    block: 6,      // LT / L2
    attack: 7,     // RT / R2
    journal: 8,    // Select / View
    pause: 9,      // Start / Menu
    sprint: 10,    // L3 (Left Stick Click)
    useAbility: 11 // R3 (Right Stick Click)
  }
};

export const STANDARD_BUTTON_NAMES = {
  0: { xbox: 'A', playstation: 'Cross (✕)', nintendo: 'B', generic: 'Button 0' },
  1: { xbox: 'B', playstation: 'Circle (○)', nintendo: 'A', generic: 'Button 1' },
  2: { xbox: 'X', playstation: 'Square (□)', nintendo: 'Y', generic: 'Button 2' },
  3: { xbox: 'Y', playstation: 'Triangle (△)', nintendo: 'X', generic: 'Button 3' },
  4: { xbox: 'LB', playstation: 'L1', nintendo: 'L', generic: 'Left Bumper' },
  5: { xbox: 'RB', playstation: 'R1', nintendo: 'R', generic: 'Right Bumper' },
  6: { xbox: 'LT', playstation: 'L2', nintendo: 'ZL', generic: 'Left Trigger' },
  7: { xbox: 'RT', playstation: 'R2', nintendo: 'ZR', generic: 'Right Trigger' },
  8: { xbox: 'View / Back', playstation: 'Create / Share', nintendo: 'Minus', generic: 'Select / View' },
  9: { xbox: 'Menu / Start', playstation: 'Options', nintendo: 'Plus', generic: 'Start / Menu' },
  10: { xbox: 'L3 (Stick)', playstation: 'L3', nintendo: 'L3', generic: 'Left Stick Click' },
  11: { xbox: 'R3 (Stick)', playstation: 'R3', nintendo: 'R3', generic: 'Right Stick Click' },
  12: { xbox: 'D-Pad Up', playstation: 'D-Pad Up', nintendo: 'D-Pad Up', generic: 'D-Pad Up' },
  13: { xbox: 'D-Pad Down', playstation: 'D-Pad Down', nintendo: 'D-Pad Down', generic: 'D-Pad Down' },
  14: { xbox: 'D-Pad Left', playstation: 'D-Pad Left', nintendo: 'D-Pad Left', generic: 'D-Pad Left' },
  15: { xbox: 'D-Pad Right', playstation: 'D-Pad Right', nintendo: 'D-Pad Right', generic: 'D-Pad Right' }
};

export function detectControllerLayout(gamepad) {
  if (!gamepad) return CONTROLLER_LAYOUTS.GENERIC;
  const id = String(gamepad.id || '').toLowerCase();
  if (/xbox|xinput|045e|microsoft|360|one controller|series x|series s/.test(id)) {
    return CONTROLLER_LAYOUTS.XBOX;
  }
  if (/nintendo|switch|pro controller|joy-con|057e/.test(id)) {
    return CONTROLLER_LAYOUTS.NINTENDO;
  }
  if (/dualshock|dualsense|playstation|sony|054c|ps4|ps5/.test(id) || /^wireless controller\b/.test(id)) {
    return CONTROLLER_LAYOUTS.PLAYSTATION;
  }
  return CONTROLLER_LAYOUTS.GENERIC;
}

export function applyRadialDeadzone(x, y, deadzone = 0.16) {
  const dz = Math.max(0.02, Math.min(0.6, deadzone));
  const mag = Math.sqrt(x * x + y * y);
  if (mag <= dz) {
    return { x: 0, y: 0, magnitude: 0 };
  }
  const scaledMag = Math.min(1, (mag - dz) / (1 - dz));
  const nx = (x / mag) * scaledMag;
  const ny = (y / mag) * scaledMag;
  return { x: nx, y: ny, magnitude: scaledMag };
}

class GamepadManagerSystem {
  constructor() {
    this.initialized = false;
    this.rafId = null;
    this.activeGamepadIndex = null;
    this.prevButtonsByIndex = new Map();
    this.movementVector = { forward: 0, right: 0, sprint: false, jump: false };
    this.lookAxis = { x: 0, y: 0 };
    this.isBlocking = false;
    this.sprintToggled = false;
    this.selectedAbilityIndex = 0;
    this.lastHapticAt = 0;
    this.lastNavMoveAt = 0;
    this.telemetryReportedSessions = new Set();
    this.testSubscribers = new Set();
    this.buttonCaptureCallback = null;
  }

  getConfig() {
    const stored = GameState.getState()?.settings?.gamepad || {};
    return {
      ...DEFAULT_GAMEPAD_CONFIG,
      ...stored,
      mappings: {
        ...DEFAULT_GAMEPAD_CONFIG.mappings,
        ...(stored.mappings || {})
      }
    };
  }

  updateConfig(partial) {
    const current = this.getConfig();
    const next = {
      ...current,
      ...partial,
      mappings: {
        ...current.mappings,
        ...(partial.mappings || {})
      }
    };

    const currentSettings = GameState.getState()?.settings || {};
    GameState.setState({
      settings: {
        ...currentSettings,
        gamepad: next
      }
    });

    try {
      const raw = localStorage.getItem('aervyn_game_settings_v2');
      const parsed = raw ? JSON.parse(raw) : {};
      parsed.gamepad = next;
      localStorage.setItem('aervyn_game_settings_v2', JSON.stringify(parsed));
    } catch {
      // Ignore storage failures
    }

    if (next.enabled === false) {
      this.resetLiveInputs();
    }

    return next;
  }

  isSupported() {
    return typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function';
  }

  init() {
    if (typeof window === 'undefined' || this.initialized) return;
    this.initialized = true;
    InputDeviceManager.init();

    this._onConnected = (e) => {
      const gp = e.gamepad;
      this.syncConnectedList();
      if (this.activeGamepadIndex === null && gp) {
        this.activeGamepadIndex = gp.index;
      }
      this.emitNotification({
        type: 'success',
        title: 'CONTROLLER CONNECTED',
        message: `${this.sanitizeName(gp?.id)} ready (${InputDeviceManager.getLayoutDisplayName(detectControllerLayout(gp))}).`
      });
      this.reportTelemetry('CONTROLLER_CONNECTED', detectControllerLayout(gp));
    };

    this._onDisconnected = (e) => {
      const gp = e.gamepad;
      this.prevButtonsByIndex.delete(gp?.index);
      if (gp && this.activeGamepadIndex === gp.index) {
        this.activeGamepadIndex = null;
        this.resetLiveInputs();
      }
      this.syncConnectedList();
      this.emitNotification({
        type: 'warning',
        title: 'CONTROLLER DISCONNECTED',
        message: `${this.sanitizeName(gp?.id)} disconnected. Movement safely halted.`
      });
      if (this.getConnectedGamepads().length === 0) {
        InputDeviceManager.setActiveDevice(INPUT_DEVICES.KEYBOARD);
      }
    };

    this._onVisibilityOrBlur = () => {
      if (document.hidden || !document.hasFocus()) {
        this.resetLiveInputs();
      }
    };

    this._onDamage = () => this.vibrate({ duration: 190, weakMagnitude: 0.45, strongMagnitude: 0.65 });
    this._onAttackHit = () => this.vibrate({ duration: 90, weakMagnitude: 0.35, strongMagnitude: 0.25 });
    this._onPuzzleSolved = () => this.vibrate({ duration: 140, weakMagnitude: 0.5, strongMagnitude: 0.2 });

    window.addEventListener('gamepadconnected', this._onConnected);
    window.addEventListener('gamepaddisconnected', this._onDisconnected);
    window.addEventListener('blur', this._onVisibilityOrBlur);
    document.addEventListener('visibilitychange', this._onVisibilityOrBlur);
    window.addEventListener('aervyn:combat-attack', this._onAttackHit);
    window.addEventListener('aervyn:puzzle-solved', this._onPuzzleSolved);
    window.addEventListener('aervyn:player-damaged', this._onDamage);

    this.syncConnectedList();
    this.startLoop();
  }

  destroy() {
    if (typeof window === 'undefined' || !this.initialized) return;
    this.initialized = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('gamepadconnected', this._onConnected);
    window.removeEventListener('gamepaddisconnected', this._onDisconnected);
    window.removeEventListener('blur', this._onVisibilityOrBlur);
    document.removeEventListener('visibilitychange', this._onVisibilityOrBlur);
    window.removeEventListener('aervyn:combat-attack', this._onAttackHit);
    window.removeEventListener('aervyn:puzzle-solved', this._onPuzzleSolved);
    window.removeEventListener('aervyn:player-damaged', this._onDamage);
    this.resetLiveInputs();
  }

  sanitizeName(rawId) {
    if (!rawId) return 'Game Controller';
    return String(rawId).replace(/\s*\(STANDARD GAMEPAD.*?\)/i, '').slice(0, 42).trim() || 'Game Controller';
  }

  getConnectedGamepads() {
    if (!this.isSupported()) return [];
    try {
      const pads = navigator.getGamepads();
      if (!pads) return [];
      const list = [];
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) {
          list.push(pads[i]);
        }
      }
      return list;
    } catch {
      this.reportTelemetry('CONTROLLER_CONNECTION_FAILED', 'generic');
      return [];
    }
  }

  syncConnectedList() {
    const pads = this.getConnectedGamepads();
    const cfg = this.getConfig();

    if (cfg.preferredControllerIndex !== null && pads.some((p) => p.index === cfg.preferredControllerIndex)) {
      this.activeGamepadIndex = cfg.preferredControllerIndex;
    } else if (this.activeGamepadIndex === null || !pads.some((p) => p.index === this.activeGamepadIndex)) {
      this.activeGamepadIndex = pads.length > 0 ? pads[0].index : null;
    }

    const activePad = pads.find((p) => p.index === this.activeGamepadIndex) || pads[0] || null;
    const layout = detectControllerLayout(activePad);
    const vibSupported = Boolean(activePad?.vibrationActuator && typeof activePad.vibrationActuator.playEffect === 'function');

    InputDeviceManager.setControllerStatus({
      supported: this.isSupported(),
      connectedCount: pads.length,
      activeIndex: activePad ? activePad.index : null,
      activeName: activePad ? this.sanitizeName(activePad.id) : null,
      layout,
      vibrationSupported: vibSupported,
      controllers: pads.map((p) => ({
        index: p.index,
        name: this.sanitizeName(p.id),
        layout: detectControllerLayout(p),
        buttons: p.buttons?.length || 0,
        axes: p.axes?.length || 0,
        vibrationSupported: Boolean(p.vibrationActuator && typeof p.vibrationActuator.playEffect === 'function')
      }))
    });
  }

  resetLiveInputs() {
    this.movementVector = { forward: 0, right: 0, sprint: false, jump: false };
    this.lookAxis = { x: 0, y: 0 };
    this.sprintToggled = false;
    if (this.isBlocking) {
      this.isBlocking = false;
      window.dispatchEvent(new CustomEvent('aervyn:combat-block-end'));
    }
  }

  startLoop() {
    if (this.rafId !== null) return;
    const tick = () => {
      if (!this.initialized) return;
      this.pollOnce();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  subscribeTestInput(cb) {
    this.testSubscribers.add(cb);
    return () => this.testSubscribers.delete(cb);
  }

  startButtonCapture(callback) {
    this.buttonCaptureCallback = callback;
  }

  cancelButtonCapture() {
    this.buttonCaptureCallback = null;
  }

  isButtonPressed(btn) {
    if (!btn) return false;
    return Boolean(btn.pressed || (typeof btn.value === 'number' && btn.value > 0.35));
  }

  pollOnce() {
    if (typeof document !== 'undefined' && document.hidden) return;
    const cfg = this.getConfig();
    if (!cfg.enabled || !this.isSupported()) {
      return;
    }

    const pads = this.getConnectedGamepads();
    if (pads.length !== InputDeviceManager.controllerStatus.connectedCount) {
      this.syncConnectedList();
    }
    if (pads.length === 0) {
      return;
    }

    // Auto-select any controller receiving fresh input when active is idle
    let activePad = pads.find((p) => p.index === this.activeGamepadIndex) || pads[0];
    if (pads.length > 1 && cfg.preferredControllerIndex === null) {
      for (const candidate of pads) {
        const anyBtn = candidate.buttons?.some((b) => this.isButtonPressed(b));
        const anyStick = candidate.axes?.some((a) => Math.abs(a) > 0.35);
        if (anyBtn || anyStick) {
          if (candidate.index !== activePad.index) {
            this.activeGamepadIndex = candidate.index;
            activePad = candidate;
            this.syncConnectedList();
          }
          break;
        }
      }
    }

    if (!activePad) return;

    const prevBtns = this.prevButtonsByIndex.get(activePad.index) || [];
    const curBtns = (activePad.buttons || []).map((b) => this.isButtonPressed(b));
    const justPressed = (idx) => Boolean(curBtns[idx] && !prevBtns[idx]);
    const justReleased = (idx) => Boolean(!curBtns[idx] && prevBtns[idx]);

    // Check raw activity for active device switching
    const rawAxes = activePad.axes || [0, 0, 0, 0];
    const leftStick = applyRadialDeadzone(rawAxes[0] || 0, rawAxes[1] || 0, cfg.moveDeadzone);
    const rightStick = applyRadialDeadzone(rawAxes[2] || 0, rawAxes[3] || 0, cfg.cameraDeadzone);
    const hasButtonActivity = curBtns.some(Boolean);
    const hasStickActivity = leftStick.magnitude > 0 || rightStick.magnitude > 0;

    if (hasButtonActivity || hasStickActivity) {
      InputDeviceManager.setActiveDevice(INPUT_DEVICES.GAMEPAD);
      this.reportTelemetry('INPUT_DEVICE_ACTIVE', detectControllerLayout(activePad));
    }

    // Emit live tester snapshot only when tester UI is subscribed
    if (this.testSubscribers.size > 0) {
      const testSnap = {
        index: activePad.index,
        name: this.sanitizeName(activePad.id),
        layout: detectControllerLayout(activePad),
        leftStick,
        rightStick,
        lt: Number(activePad.buttons?.[6]?.value || 0),
        rt: Number(activePad.buttons?.[7]?.value || 0),
        pressedIndices: curBtns.reduce((acc, v, i) => (v ? [...acc, i] : acc), [])
      };
      for (const cb of this.testSubscribers) {
        try {
          cb(testSnap);
        } catch {
          // ignore
        }
      }
    }

    // Handle controller remapping capture in Settings
    if (this.buttonCaptureCallback) {
      for (let i = 0; i < curBtns.length; i++) {
        if (justPressed(i) && i < 16) {
          const cb = this.buttonCaptureCallback;
          this.buttonCaptureCallback = null;
          this.prevButtonsByIndex.set(activePad.index, curBtns);
          cb(i);
          return;
        }
      }
      this.prevButtonsByIndex.set(activePad.index, curBtns);
      return;
    }

    const map = cfg.mappings;
    const gameState = GameState.getState();
    const isPlayingScene = gameState.currentScene === 'playing';
    const hasActiveOverlay = this.hasInteractiveOverlayOpen();

    // Update movement & camera axes ONLY during active unobstructed gameplay
    if (isPlayingScene && !hasActiveOverlay) {
      const moveSens = Math.max(0.3, Math.min(2.0, cfg.moveSensitivity || 1.0));
      this.movementVector.right = Math.max(-1, Math.min(1, leftStick.x * moveSens));
      this.movementVector.forward = Math.max(-1, Math.min(1, -leftStick.y * moveSens));

      if (justPressed(map.sprint)) {
        this.sprintToggled = !this.sprintToggled;
      }
      this.movementVector.sprint = this.sprintToggled || Boolean(curBtns[map.sprint]);
      this.movementVector.jump = Boolean(curBtns[map.jump]);

      if (justPressed(map.jump)) {
        if (gameState.mission?.currentStep === 2) {
          GameState.advanceStep(3);
        }
      }

      const camSens = Math.max(0.4, Math.min(5.0, cfg.cameraSensitivity || 2.3));
      const limit = Math.max(1.0, Math.min(8.0, cfg.cameraSpeedLimit || 4.5));
      const signX = cfg.invertX ? -1 : 1;
      const signY = cfg.invertY ? -1 : 1;
      this.lookAxis.x = Math.max(-limit, Math.min(limit, rightStick.x * camSens * signX));
      this.lookAxis.y = Math.max(-limit, Math.min(limit, rightStick.y * camSens * signY));

      // Combat & Contextual Gameplay Actions
      if (justPressed(map.interact)) {
        InteractionSystem.trigger();
      }
      if (justPressed(map.attack)) {
        window.dispatchEvent(new CustomEvent('aervyn:player-attack'));
      }
      if (justPressed(map.dodge)) {
        window.dispatchEvent(new CustomEvent('aervyn:player-dodge'));
      }
      if (curBtns[map.block] && !this.isBlocking) {
        this.isBlocking = true;
        window.dispatchEvent(new CustomEvent('aervyn:combat-block-start'));
      } else if (!curBtns[map.block] && this.isBlocking) {
        this.isBlocking = false;
        window.dispatchEvent(new CustomEvent('aervyn:combat-block-end'));
      }
      if (justPressed(map.inventory)) {
        window.dispatchEvent(new CustomEvent('aervyn:toggle-inventory'));
      }
      if (justPressed(map.journal)) {
        window.dispatchEvent(new CustomEvent('aervyn:toggle-journal'));
      }
      if (justPressed(map.prevAbility)) {
        this.cycleAbility(-1);
      }
      if (justPressed(map.nextAbility)) {
        this.cycleAbility(1);
      }
      if (justPressed(map.useAbility)) {
        this.triggerSelectedAbility();
      }
      if (justPressed(map.pause)) {
        GameState.setScene('paused');
      }
    } else {
      // Zero movement/look while in menus, overlays, dialogue, or paused
      this.movementVector.forward = 0;
      this.movementVector.right = 0;
      this.movementVector.jump = false;
      this.lookAxis.x = 0;
      this.lookAxis.y = 0;
      if (this.isBlocking) {
        this.isBlocking = false;
        window.dispatchEvent(new CustomEvent('aervyn:combat-block-end'));
      }

      // Start / Pause toggles back to gameplay cleanly when paused without sub-modals
      if (justPressed(map.pause) && gameState.currentScene === 'paused' && !this.hasModalElementOpen()) {
        GameState.setScene('playing');
      } else if (this.testSubscribers.size === 0) {
        this.processMenuNavigation(curBtns, justPressed, leftStick, map);
      }
    }

    // D-Pad up shortcut triggers active ability during unobstructed gameplay
    if (isPlayingScene && !hasActiveOverlay && justPressed(12)) {
      this.triggerSelectedAbility();
    }

    // Store released check cleanly
    void justReleased;
    this.prevButtonsByIndex.set(activePad.index, curBtns);
  }

  hasModalElementOpen() {
    if (typeof document === 'undefined') return false;
    return Boolean(document.querySelector('[role="dialog"], .aervyn-modal-surface'));
  }

  hasInteractiveOverlayOpen() {
    if (typeof document === 'undefined') return false;
    const state = GameState.getState();
    if (state.activeDialogue || state.activeCutscene) return true;
    return this.hasModalElementOpen() || Boolean(document.querySelector('[data-gamepad-overlay="true"]'));
  }

  processMenuNavigation(curBtns, justPressed, leftStick, map) {
    if (typeof document === 'undefined') return;
    const now = performance.now();

    // Determine navigation direction from D-Pad or Left Stick
    let dir = null;
    if (justPressed(12)) dir = 'up';
    else if (justPressed(13)) dir = 'down';
    else if (justPressed(14)) dir = 'left';
    else if (justPressed(15)) dir = 'right';
    else if (now - this.lastNavMoveAt > 240) {
      if (leftStick.y < -0.55) dir = 'up';
      else if (leftStick.y > 0.55) dir = 'down';
      else if (leftStick.x < -0.55) dir = 'left';
      else if (leftStick.x > 0.55) dir = 'right';
    }

    if (dir) {
      this.lastNavMoveAt = now;
      window.dispatchEvent(new CustomEvent('aervyn:gamepad-nav', { detail: { direction: dir } }));
    }

    // A / Cross confirms focused item
    if (justPressed(map.jump)) {
      window.dispatchEvent(new CustomEvent('aervyn:gamepad-confirm'));
    }

    // B / Circle backs out cleanly
    if (justPressed(map.dodge)) {
      window.dispatchEvent(new CustomEvent('aervyn:gamepad-cancel'));
    }
  }

  getUnlockedAbilityIds() {
    const unlocked = GameState.getState()?.unlockedAbilities || ['time_pulse', 'chrono_dash'];
    return Object.keys(CHRONO_ABILITIES).filter((id) => id !== 'chrono_dash' && unlocked.includes(id));
  }

  cycleAbility(delta) {
    const ids = this.getUnlockedAbilityIds();
    if (ids.length === 0) return;
    this.selectedAbilityIndex = (this.selectedAbilityIndex + delta + ids.length) % ids.length;
    const activeId = ids[this.selectedAbilityIndex];
    GameState.setState({ selectedAbilityId: activeId });
    window.dispatchEvent(new CustomEvent('aervyn:ability-selected', { detail: { abilityId: activeId } }));
  }

  triggerSelectedAbility() {
    const ids = this.getUnlockedAbilityIds();
    if (ids.length === 0) return;
    const safeIdx = this.selectedAbilityIndex % ids.length;
    const abilityId = ids[safeIdx];
    const fired = ChronoAbilityManager.triggerAbility(abilityId);
    if (fired) {
      this.vibrate({ duration: 120, weakMagnitude: 0.4, strongMagnitude: 0.3 });
    }
  }

  getMovementVector() {
    return this.movementVector;
  }

  consumeLookDelta(delta = 0.016) {
    const dx = this.lookAxis.x * delta;
    const dy = this.lookAxis.y * delta;
    return { x: dx, y: dy };
  }

  vibrate({ duration = 120, weakMagnitude = 0.35, strongMagnitude = 0.35 } = {}) {
    const cfg = this.getConfig();
    if (!cfg.enabled || !cfg.vibrationEnabled) return false;
    const now = performance.now();
    if (now - this.lastHapticAt < 140) return false;

    const pads = this.getConnectedGamepads();
    const activePad = pads.find((p) => p.index === this.activeGamepadIndex);
    const actuator = activePad?.vibrationActuator;
    if (!actuator || typeof actuator.playEffect !== 'function') return false;

    this.lastHapticAt = now;
    try {
      actuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: Math.min(450, Math.max(40, duration)),
        weakMagnitude: Math.min(1, Math.max(0, weakMagnitude)),
        strongMagnitude: Math.min(1, Math.max(0, strongMagnitude))
      }).catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  emitNotification(detail) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('aervyn:notify', { detail }));
    }
  }

  async reportTelemetry(eventName, layoutFamily = 'generic') {
    const key = `${eventName}:${layoutFamily}`;
    if (this.telemetryReportedSessions.has(key)) return;
    this.telemetryReportedSessions.add(key);

    try {
      const deviceType = eventName === 'INPUT_DEVICE_ACTIVE'
        ? (InputDeviceManager.activeDevice === INPUT_DEVICES.GAMEPAD ? 'gamepad' : InputDeviceManager.activeDevice === INPUT_DEVICES.TOUCH ? 'touchscreen' : 'keyboard_mouse')
        : 'gamepad';
      await api.post('/analytics/event', {
        event_name: eventName,
        metadata: {
          device_type: deviceType,
          layout_family: String(layoutFamily || 'generic').slice(0, 24)
        }
      });
    } catch {
      // Telemetry is strictly non-blocking
    }
  }
}

export const GamepadManager = new GamepadManagerSystem();
export default GamepadManager;
