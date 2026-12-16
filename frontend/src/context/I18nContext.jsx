import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { SUPPORTED_LANGUAGES, LOCALE_LOADERS, getLanguageMeta } from '../i18n/supportedLanguages';
import enLocale from '../i18n/locales/en.json';
import I18nStore from '../i18n/I18nStore';
import {
  DEFAULT_ACCESSIBILITY_PREFS,
  LOCALE_STORAGE_KEY,
  SUBTITLE_LOCALE_STORAGE_KEY,
  readStoredGameSettings,
  writeStoredGameSettings,
  applyDocumentLocale,
  applyAccessibilityToDocument
} from '../i18n/accessibilitySync';
import {
  formatLocalizedDate,
  formatLocalizedDateTime,
  formatLocalizedNumber,
  formatLocalizedDecimal,
  formatLocalizedPercent
} from '../i18n/formatting';
import GameState from '../game/engine/GameState';

const I18nContext = createContext(null);

const localeChunkCache = { en: enLocale };
const serverOverrideCache = {};

async function loadLocalePack() {
  const clean = 'en';
  if (!localeChunkCache[clean]) {
    const loader = LOCALE_LOADERS[clean];
    if (loader) {
      try {
        const mod = await loader();
        localeChunkCache[clean] = mod?.default || mod || {};
      } catch {
        localeChunkCache[clean] = enLocale;
      }
    } else {
      localeChunkCache[clean] = enLocale;
    }
  }

  return {
    bundle: localeChunkCache[clean],
    overrides: serverOverrideCache[clean] || {}
  };
}

export function I18nProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const [language, setLanguageState] = useState('en');
  const [subtitleLanguage, setSubtitleLanguageState] = useState('en');
  const [availableLanguages] = useState(() => SUPPORTED_LANGUAGES.filter((l) => l.code === 'en'));
  const [defaultLanguage] = useState('en');
  const [uiOverrides, setUiOverrides] = useState({});
  const [subtitleOverrides, setSubtitleOverrides] = useState({});
  const uiBundle = enLocale;
  const subtitleBundle = enLocale;
  const loadingLocale = false;

  const [accessibility, setAccessibility] = useState(() => {
    const stored = readStoredGameSettings();
    return {
      ...DEFAULT_ACCESSIBILITY_PREFS,
      ...stored,
      keybindings: {
        ...DEFAULT_ACCESSIBILITY_PREFS.keybindings,
        ...(stored.keybindings || {})
      }
    };
  });

  // Apply English DOM attributes & sync GameState (clear any legacy non-English locale storage)
  useEffect(() => {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
      localStorage.setItem(SUBTITLE_LOCALE_STORAGE_KEY, 'en');
    } catch {
      // ignore
    }
    const meta = getLanguageMeta('en');
    applyDocumentLocale({ code: 'en', direction: meta.direction });
    applyAccessibilityToDocument(accessibility);

    const currentSettings = GameState.getState().settings || {};
    GameState.setState({
      settings: {
        ...currentSettings,
        ...accessibility,
        uiLanguage: 'en',
        subtitleLanguage: 'en'
      }
    });
  }, [accessibility]);

  // Keep local English bundle synced cleanly with I18nStore
  useEffect(() => {
    I18nStore.setBundles({
      language: 'en',
      subtitleLanguage: 'en',
      uiBundle: enLocale,
      subtitleBundle: enLocale,
      uiOverrides: {},
      subtitleOverrides: {}
    });
  }, []);

  // Hydrate persisted player accessibility preferences upon login (keep English locale)
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    (async () => {
      try {
        const res = await api.get('/player/preferences');
        if (!active) return;
        const data = res.data?.data;
        if (data?.accessibility_preferences) {
          const merged = writeStoredGameSettings(data.accessibility_preferences);
          setAccessibility((prev) => ({ ...prev, ...merged }));
        }
      } catch {
        // Keep guest/local preferences if profile fetch fails
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const persistToBackend = useCallback(
    async (payload) => {
      if (!isAuthenticated) return;
      try {
        await api.put('/player/preferences', payload);
      } catch {
        // Local storage remains authoritative offline fallback
      }
    },
    [isAuthenticated]
  );

  const setLanguage = useCallback(async () => {
    setLanguageState('en');
    setSubtitleLanguageState('en');
  }, []);

  const setSubtitleLanguage = useCallback(async () => {
    setSubtitleLanguageState('en');
  }, []);

  const restoreDefaultLanguage = useCallback(async () => {
    setLanguageState('en');
    setSubtitleLanguageState('en');
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
      localStorage.setItem(SUBTITLE_LOCALE_STORAGE_KEY, 'en');
    } catch {
      // ignore
    }
    await persistToBackend({ preferred_locale: 'en', subtitle_locale: 'en' });
  }, [persistToBackend]);

  const updateAccessibility = useCallback(
    async (partial) => {
      const nextMerged = writeStoredGameSettings(partial);
      setAccessibility((prev) => ({
        ...prev,
        ...nextMerged,
        keybindings: {
          ...(prev.keybindings || DEFAULT_ACCESSIBILITY_PREFS.keybindings),
          ...(partial.keybindings || {})
        }
      }));
      await persistToBackend({ accessibility_preferences: partial });
    },
    [persistToBackend]
  );

  const refreshServerBundle = useCallback(async (code) => {
    const clean = String(code || language).toLowerCase().trim();
    delete serverOverrideCache[clean];
    const res = await loadLocalePack(clean);
    if (clean === language) {
      setUiOverrides(res.overrides || {});
    }
    if (clean === subtitleLanguage) {
      setSubtitleOverrides(res.overrides || {});
    }
  }, [language, subtitleLanguage]);

  const t = useCallback(
    (key, fallbackOrParams = null, maybeParams = null) => {
      // Touch reactive bundles so components re-render when bundles update
      void uiBundle;
      void uiOverrides;
      return I18nStore.translate(key, fallbackOrParams, maybeParams);
    },
    [uiBundle, uiOverrides]
  );

  const tSubtitle = useCallback(
    (key, fallbackText = '', params = null) => {
      void subtitleBundle;
      void subtitleOverrides;
      return I18nStore.translateSubtitle(key, fallbackText, params);
    },
    [subtitleBundle, subtitleOverrides]
  );

  const direction = useMemo(() => {
    const found = availableLanguages.find((l) => l.code === language);
    return found?.direction || getLanguageMeta(language).direction || 'ltr';
  }, [availableLanguages, language]);

  const value = useMemo(
    () => ({
      language,
      subtitleLanguage,
      direction,
      defaultLanguage,
      languages: availableLanguages,
      loadingLocale,
      accessibility,
      t,
      tSubtitle,
      setLanguage,
      setSubtitleLanguage,
      restoreDefaultLanguage,
      updateAccessibility,
      refreshServerBundle,
      formatDate: (v, opts) => formatLocalizedDate(v, language, opts),
      formatDateTime: (v) => formatLocalizedDateTime(v, language),
      formatNumber: (v, opts) => formatLocalizedNumber(v, language, opts),
      formatDecimal: (v, d) => formatLocalizedDecimal(v, language, d),
      formatPercent: (v, isRatio) => formatLocalizedPercent(v, language, isRatio)
    }),
    [
      language,
      subtitleLanguage,
      direction,
      defaultLanguage,
      availableLanguages,
      loadingLocale,
      accessibility,
      t,
      tSubtitle,
      setLanguage,
      setSubtitleLanguage,
      restoreDefaultLanguage,
      updateAccessibility,
      refreshServerBundle
    ]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      language: 'en',
      subtitleLanguage: 'en',
      direction: 'ltr',
      defaultLanguage: 'en',
      languages: SUPPORTED_LANGUAGES,
      loadingLocale: false,
      accessibility: DEFAULT_ACCESSIBILITY_PREFS,
      t: (k, fb) => I18nStore.translate(k, fb),
      tSubtitle: (k, fb) => I18nStore.translateSubtitle(k, fb),
      setLanguage: () => {},
      setSubtitleLanguage: () => {},
      restoreDefaultLanguage: () => {},
      updateAccessibility: () => {},
      refreshServerBundle: () => {},
      formatDate: (v, o) => formatLocalizedDate(v, 'en', o),
      formatDateTime: (v) => formatLocalizedDateTime(v, 'en'),
      formatNumber: (v, o) => formatLocalizedNumber(v, 'en', o),
      formatDecimal: (v, d) => formatLocalizedDecimal(v, 'en', d),
      formatPercent: (v, r) => formatLocalizedPercent(v, 'en', r)
    };
  }
  return ctx;
}

export default I18nContext;
