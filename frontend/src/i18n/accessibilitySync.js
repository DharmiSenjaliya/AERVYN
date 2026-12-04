/**
 * Applies accessibility preferences and locale attributes safely to the DOM and GameState
 * without remounting WebGL/Three.js canvases.
 */

export const GAME_SETTINGS_STORAGE_KEY = 'aervyn_game_settings_v2';
export const LOCALE_STORAGE_KEY = 'aervyn_locale_v1';
export const SUBTITLE_LOCALE_STORAGE_KEY = 'aervyn_subtitle_locale_v1';

export const DEFAULT_KEYBINDINGS = {
  forward: 'w',
  backward: 's',
  left: 'a',
  right: 'd',
  jump: ' ',
  sprint: 'Shift',
  interact: 'e',
  attack: 'f',
  dodge: 'q',
  inventory: 'i',
  journal: 'j'
};

export const DEFAULT_ACCESSIBILITY_PREFS = {
  textScale: 1.0,
  highContrast: false,
  reducedMotion: false,
  cameraShake: true,
  screenEffectsIntensity: 'full',
  subtitles: true,
  subtitleSize: 'medium',
  subtitleBackground: 'subtle',
  subtitleDurationMin: 2.5,
  subtitleShowSpeaker: true,
  mouseSensitivity: 1.0,
  mobileSensitivity: 1.0,
  invertY: false,
  toggleSprint: false,
  toggleBlock: false,
  keybindings: { ...DEFAULT_KEYBINDINGS }
};

export function readStoredGameSettings() {
  try {
    const raw = localStorage.getItem(GAME_SETTINGS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function writeStoredGameSettings(partial) {
  try {
    const current = readStoredGameSettings();
    const merged = {
      ...current,
      ...partial,
      keybindings: {
        ...DEFAULT_KEYBINDINGS,
        ...(current.keybindings || {}),
        ...(partial.keybindings || {})
      }
    };
    localStorage.setItem(GAME_SETTINGS_STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return partial;
  }
}

export function applyDocumentLocale({ code = 'en', direction = 'ltr' } = {}) {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  html.lang = code || 'en';
  html.dir = direction === 'rtl' ? 'rtl' : 'ltr';
  html.dataset.locale = code || 'en';
}

export function applyAccessibilityToDocument(prefs = {}) {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;

  const scaleMap = { small: 0.9, normal: 1.0, large: 1.15, xl: 1.3 };
  let scale = Number(prefs.textScale);
  if (Number.isNaN(scale)) {
    scale = scaleMap[prefs.uiScale] || 1.0;
  }
  scale = Math.max(0.85, Math.min(1.4, scale));
  html.style.setProperty('--aervyn-text-scale', String(scale));
  html.dataset.textScale = String(scale);

  const highContrast = Boolean(prefs.highContrast);
  html.classList.toggle('aervyn-high-contrast', highContrast);

  const systemReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reducedMotion = Boolean(prefs.reducedMotion ?? systemReducedMotion);
  html.classList.toggle('aervyn-reduced-motion', reducedMotion);

  const effectsIntensity = prefs.screenEffectsIntensity || (reducedMotion ? 'reduced' : 'full');
  html.dataset.screenEffects = effectsIntensity;
}
