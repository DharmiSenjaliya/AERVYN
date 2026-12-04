import enLocale from './locales/en.json';
import guLocale from './locales/gu.json';
import { formatLocalizedDate, formatLocalizedDateTime, formatLocalizedNumber, formatLocalizedDecimal, formatLocalizedPercent } from './formatting';
import { getLanguageMeta } from './supportedLanguages';

function getNestedValue(obj, path) {
  if (!obj || !path) return undefined;
  if (typeof obj[path] === 'string') return obj[path];
  const parts = String(path).split('.');
  let cur = obj;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in cur) {
      cur = cur[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

function interpolate(str, params) {
  if (!params || typeof params !== 'object' || typeof str !== 'string') return str;
  return str.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, token) =>
    token in params && params[token] !== undefined && params[token] !== null
      ? String(params[token])
      : match
  );
}

class I18nRuntimeStore {
  constructor() {
    this.language = 'gu';
    this.subtitleLanguage = 'gu';
    this.direction = 'ltr';
    this.uiBundle = guLocale;
    this.subtitleBundle = guLocale;
    this.uiOverrides = {};
    this.subtitleOverrides = {};
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) {
      try {
        fn(snap);
      } catch {
        // Ignore subscriber error
      }
    }
  }

  getSnapshot() {
    return {
      language: this.language,
      subtitleLanguage: this.subtitleLanguage,
      direction: this.direction
    };
  }

  setBundles({ language, subtitleLanguage, uiBundle, subtitleBundle, uiOverrides, subtitleOverrides }) {
    if (language) {
      this.language = language;
      this.direction = getLanguageMeta(language).direction;
    }
    if (subtitleLanguage) {
      this.subtitleLanguage = subtitleLanguage;
    }
    if (uiBundle) this.uiBundle = uiBundle;
    if (subtitleBundle) this.subtitleBundle = subtitleBundle;
    if (uiOverrides) this.uiOverrides = uiOverrides;
    if (subtitleOverrides) this.subtitleOverrides = subtitleOverrides;
    this.notify();
  }

  translate(key, fallbackOrParams = null, maybeParams = null) {
    let fallback = null;
    let params = null;
    if (typeof fallbackOrParams === 'string') {
      fallback = fallbackOrParams;
      params = maybeParams;
    } else if (fallbackOrParams && typeof fallbackOrParams === 'object') {
      params = fallbackOrParams;
      fallback = maybeParams && typeof maybeParams === 'string' ? maybeParams : null;
    }

    const fromOverride = this.uiOverrides?.[key];
    const fromBundle = getNestedValue(this.uiBundle, key);
    const fromEnglish = getNestedValue(enLocale, key);

    const resolved = fromOverride ?? fromBundle ?? fromEnglish ?? fallback ?? key;
    return interpolate(resolved, params);
  }

  translateSubtitle(key, fallbackText = '', params = null) {
    const fromSubOverride = key ? this.subtitleOverrides?.[key] : undefined;
    const fromSubBundle = key ? getNestedValue(this.subtitleBundle, key) : undefined;
    const fromEnglish = key ? getNestedValue(enLocale, key) : undefined;
    const resolved = fromSubOverride ?? fromSubBundle ?? fromEnglish ?? fallbackText ?? '';
    return interpolate(resolved, params);
  }

  formatDate(v, opts) {
    return formatLocalizedDate(v, this.language, opts);
  }
  formatDateTime(v) {
    return formatLocalizedDateTime(v, this.language);
  }
  formatNumber(v, opts) {
    return formatLocalizedNumber(v, this.language, opts);
  }
  formatDecimal(v, d) {
    return formatLocalizedDecimal(v, this.language, d);
  }
  formatPercent(v, isRatio) {
    return formatLocalizedPercent(v, this.language, isRatio);
  }
}

export const I18nStore = new I18nRuntimeStore();
export default I18nStore;
