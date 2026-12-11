/**
 * AERVYN: Echoes of Time - Unified Input Device Tracker & Dynamic Button Prompt Formatter
 * Detects the last active input device ('keyboard' | 'gamepad' | 'touch') without interrupting
 * gameplay state, camera orientation, or React render loops.
 */

export const INPUT_DEVICES = {
  KEYBOARD: 'keyboard',
  GAMEPAD: 'gamepad',
  TOUCH: 'touch'
};

export const CONTROLLER_LAYOUTS = {
  XBOX: 'xbox',
  PLAYSTATION: 'playstation',
  NINTENDO: 'nintendo',
  GENERIC: 'generic'
};

const PROMPT_LABELS = {
  keyboard: {
    confirm: 'Enter / Space',
    cancel: 'ESC',
    jump: 'Space',
    dodge: 'Q',
    interact: 'E',
    inventory: 'I',
    journal: 'J',
    attack: 'F / LMB',
    block: 'RMB',
    pause: 'ESC',
    prevAbility: '1',
    nextAbility: '2',
    activateAbility: '1-4'
  },
  xbox: {
    confirm: 'A',
    cancel: 'B',
    jump: 'A',
    dodge: 'B',
    interact: 'X',
    inventory: 'Y',
    journal: 'View',
    attack: 'RT',
    block: 'LT',
    pause: 'Menu',
    prevAbility: 'LB',
    nextAbility: 'RB',
    activateAbility: 'R3'
  },
  playstation: {
    confirm: '✕',
    cancel: '○',
    jump: '✕',
    dodge: '○',
    interact: '□',
    inventory: '△',
    journal: 'Create',
    attack: 'R2',
    block: 'L2',
    pause: 'Options',
    prevAbility: 'L1',
    nextAbility: 'R1',
    activateAbility: 'R3'
  },
  nintendo: {
    confirm: 'B',
    cancel: 'A',
    jump: 'B',
    dodge: 'A',
    interact: 'Y',
    inventory: 'X',
    journal: 'Minus',
    attack: 'ZR',
    block: 'ZL',
    pause: 'Plus',
    prevAbility: 'L',
    nextAbility: 'R',
    activateAbility: 'R3'
  },
  generic: {
    confirm: 'Btn 1',
    cancel: 'Btn 2',
    jump: 'Btn 1',
    dodge: 'Btn 2',
    interact: 'Btn 3',
    inventory: 'Btn 4',
    journal: 'Select',
    attack: 'R-Trigger',
    block: 'L-Trigger',
    pause: 'Start',
    prevAbility: 'L-Bump',
    nextAbility: 'R-Bump',
    activateAbility: 'R-Stick'
  },
  touch: {
    confirm: 'Tap',
    cancel: 'Back',
    jump: 'Jump',
    dodge: 'Dash',
    interact: 'ACT',
    inventory: 'Bag',
    journal: 'Log',
    attack: 'Hit',
    block: 'Guard',
    pause: 'Pause',
    prevAbility: 'Pulse',
    nextAbility: 'Slow',
    activateAbility: 'Skill'
  }
};

class InputDeviceManagerSystem {
  constructor() {
    this.activeDevice = INPUT_DEVICES.KEYBOARD;
    this.controllerStatus = {
      supported: typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function',
      connectedCount: 0,
      activeIndex: null,
      activeName: null,
      layout: CONTROLLER_LAYOUTS.GENERIC,
      vibrationSupported: false,
      controllers: []
    };
    this.listeners = new Set();
    this._boundListeners = false;
    this._lastTelemetryDevice = null;
  }

  init() {
    if (typeof window === 'undefined' || this._boundListeners) return;
    this._boundListeners = true;

    this._onKey = () => this.setActiveDevice(INPUT_DEVICES.KEYBOARD);
    this._onMouse = (e) => {
      if (Math.abs(e.movementX || 0) > 2 || Math.abs(e.movementY || 0) > 2 || e.type === 'mousedown') {
        this.setActiveDevice(INPUT_DEVICES.KEYBOARD);
      }
    };
    this._onTouch = () => this.setActiveDevice(INPUT_DEVICES.TOUCH);

    window.addEventListener('keydown', this._onKey, { passive: true });
    window.addEventListener('mousedown', this._onMouse, { passive: true });
    window.addEventListener('mousemove', this._onMouse, { passive: true });
    window.addEventListener('touchstart', this._onTouch, { passive: true });
  }

  destroy() {
    if (typeof window === 'undefined' || !this._boundListeners) return;
    this._boundListeners = false;
    window.removeEventListener('keydown', this._onKey);
    window.removeEventListener('mousedown', this._onMouse);
    window.removeEventListener('mousemove', this._onMouse);
    window.removeEventListener('touchstart', this._onTouch);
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
        // Ignore subscriber failures cleanly
      }
    }
  }

  getSnapshot() {
    return {
      activeDevice: this.activeDevice,
      controllerStatus: {
        ...this.controllerStatus,
        controllers: [...this.controllerStatus.controllers]
      }
    };
  }

  setActiveDevice(device) {
    if (!Object.values(INPUT_DEVICES).includes(device)) return;
    if (this.activeDevice === device) return;

    this.activeDevice = device;
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.inputDevice = device;
      document.documentElement.classList.toggle('aervyn-gamepad-active', device === INPUT_DEVICES.GAMEPAD);
      if (device !== INPUT_DEVICES.GAMEPAD) {
        document.querySelectorAll('.aervyn-gamepad-focused').forEach((el) => el.classList.remove('aervyn-gamepad-focused'));
      }
    }
    this.notify();
  }

  setControllerStatus(nextStatus) {
    this.controllerStatus = {
      ...this.controllerStatus,
      ...nextStatus
    };
    this.notify();
  }

  getPromptLabel(action, keybindings = null) {
    if (this.activeDevice === INPUT_DEVICES.TOUCH) {
      return PROMPT_LABELS.touch[action] || 'Tap';
    }
    if (this.activeDevice === INPUT_DEVICES.GAMEPAD) {
      const layout = this.controllerStatus.layout || CONTROLLER_LAYOUTS.GENERIC;
      const table = PROMPT_LABELS[layout] || PROMPT_LABELS.generic;
      return table[action] || PROMPT_LABELS.generic[action] || 'Btn';
    }
    if (keybindings && action in keybindings) {
      const k = keybindings[action];
      if (k === ' ') return 'Space';
      return String(k).toUpperCase();
    }
    return PROMPT_LABELS.keyboard[action] || 'E';
  }

  /**
   * Normalizes hardcoded "[E]" or "Press E" prompt suffixes cleanly for the active input device.
   */
  formatPromptText(rawText) {
    if (!rawText) return '';
    const text = String(rawText);
    const cleaned = text.replace(/\s*\[[A-Za-z0-9]\]\s*$/g, '').trim();
    if (this.activeDevice === INPUT_DEVICES.GAMEPAD) {
      const btn = this.getPromptLabel('interact');
      return `${cleaned} (${btn})`;
    }
    if (this.activeDevice === INPUT_DEVICES.TOUCH) {
      return cleaned;
    }
    return cleaned;
  }

  getLayoutDisplayName(layout) {
    switch (layout) {
      case CONTROLLER_LAYOUTS.XBOX:
        return 'Xbox-Style Layout';
      case CONTROLLER_LAYOUTS.PLAYSTATION:
        return 'PlayStation-Style Layout';
      case CONTROLLER_LAYOUTS.NINTENDO:
        return 'Nintendo-Style Layout';
      default:
        return 'Generic Standard Layout';
    }
  }
}

export const InputDeviceManager = new InputDeviceManagerSystem();
export default InputDeviceManager;
