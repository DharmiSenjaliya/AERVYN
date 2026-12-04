import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { SUPPORTED_LANGUAGES, LOCALE_LOADERS, getLanguageMeta } from '../i18n/supportedLanguages';
import enLocale from '../i18n/locales/en.json';
import guLocale from '../i18n/locales/gu.json';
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

const localeChunkCache = { en: enLocale, gu: guLocale };
const serverOverrideCache = {};

async function loadLocalePack(code) {
  const clean = String(code || 'gu').toLowerCase().trim();
  if (!localeChunkCache[clean]) {
    const loader = LOCALE_LOADERS[clean];
    if (loader) {
      try {
        const mod = await loader();
        localeChunkCache[clean] = mod?.default || mod || {};
      } catch {
        localeChunkCache[clean] = {};
      }
    } else {
      localeChunkCache[clean] = {};
    }
  }

  if (!serverOverrideCache[clean]) {
    try {
      const res = await api.get(`/localization/bundle/${clean}`);
      serverOverrideCache[clean] = res.data?.data?.overrides || {};
    } catch {
      serverOverrideCache[clean] = {};
    }
  }

  return {
    bundle: localeChunkCache[clean],
    overrides: serverOverrideCache[clean]
  };
}

function readInitialLocale(storageKey, fallback = 'en') {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? saved.toLowerCase().trim() : fallback;
  } catch {
    return fallback;
  }
}

export function I18nProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const [language, setLanguageState] = useState(() => readInitialLocale(LOCALE_STORAGE_KEY, 'gu'));
  const [subtitleLanguage, setSubtitleLanguageState] = useState(() =>
    readInitialLocale(SUBTITLE_LOCALE_STORAGE_KEY, readInitialLocale(LOCALE_STORAGE_KEY, 'gu'))
  );
  const [availableLanguages, setAvailableLanguages] = useState(() => SUPPORTED_LANGUAGES);
  const [defaultLanguage, setDefaultLanguage] = useState('gu');
  const [uiBundle, setUiBundle] = useState(() => {
    const init = readInitialLocale(LOCALE_STORAGE_KEY, 'gu');
    return init === 'en' ? enLocale : guLocale;
  });
  const [subtitleBundle, setSubtitleBundle] = useState(() => {
    const initSub = readInitialLocale(SUBTITLE_LOCALE_STORAGE_KEY, readInitialLocale(LOCALE_STORAGE_KEY, 'gu'));
    return initSub === 'en' ? enLocale : guLocale;
  });
  const [uiOverrides, setUiOverrides] = useState({});
  const [subtitleOverrides, setSubtitleOverrides] = useState({});
  const [loadingLocale, setLoadingLocale] = useState(false);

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

  // Apply DOM attributes & sync GameState whenever language/accessibility changes
  useEffect(() => {
    const meta = getLanguageMeta(language);
    applyDocumentLocale({ code: language, direction: meta.direction });
    applyAccessibilityToDocument(accessibility);

    const currentSettings = GameState.getState().settings || {};
    GameState.setState({
      settings: {
        ...currentSettings,
        ...accessibility,
        uiLanguage: language,
        subtitleLanguage
      }
    });
  }, [language, subtitleLanguage, accessibility]);

  // Fetch enabled languages from backend config cleanly
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get('/localization/config');
        if (!active) return;
        const data = res.data?.data;
        if (data?.languages?.length) {
          setAvailableLanguages(
            data.languages.map((item) => ({
              code: item.code,
              name: item.name,
              nativeName: item.native_name,
              direction: item.direction || 'ltr',
              intlLocale: getLanguageMeta(item.code).intlLocale,
              isDefault: Boolean(item.is_default),
              coverageNote: item.translation_coverage_note,
              catalogStats: item.catalog_stats
            }))
          );
          if (data.default_language) {
            setDefaultLanguage(data.default_language);
          }
        }
      } catch {
        // Keep local supported catalog if API unavailable
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Load active UI + subtitle locale bundles lazily
  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingLocale(true);
      const [uiRes, subRes] = await Promise.all([
        loadLocalePack(language),
        subtitleLanguage === language ? Promise.resolve(null) : loadLocalePack(subtitleLanguage)
      ]);
      if (!active) return;

      const resolvedUiBundle = uiRes.bundle || enLocale;
      const resolvedUiOverrides = uiRes.overrides || {};
      const resolvedSubBundle = subRes ? subRes.bundle : resolvedUiBundle;
      const resolvedSubOverrides = subRes ? subRes.overrides : resolvedUiOverrides;

      setUiBundle(resolvedUiBundle);
      setUiOverrides(resolvedUiOverrides);
      setSubtitleBundle(resolvedSubBundle);
      setSubtitleOverrides(resolvedSubOverrides);

      I18nStore.setBundles({
        language,
        subtitleLanguage,
        uiBundle: resolvedUiBundle,
        subtitleBundle: resolvedSubBundle,
        uiOverrides: resolvedUiOverrides,
        subtitleOverrides: resolvedSubOverrides
      });
      setLoadingLocale(false);
    })();
    return () => {
      active = false;
    };
  }, [language, subtitleLanguage]);

  // Hydrate persisted player preferences upon login
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    (async () => {
      try {
        const res = await api.get('/player/preferences');
        if (!active) return;
        const data = res.data?.data;
        if (data?.preferred_locale) {
          setLanguageState(data.preferred_locale);
          try {
            localStorage.setItem(LOCALE_STORAGE_KEY, data.preferred_locale);
          } catch {
            // ignore storage errors
          }
        }
        if (data?.subtitle_locale) {
          setSubtitleLanguageState(data.subtitle_locale);
          try {
            localStorage.setItem(SUBTITLE_LOCALE_STORAGE_KEY, data.subtitle_locale);
          } catch {
            // ignore storage errors
          }
        }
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

  const setLanguage = useCallback(
    async (nextCode, syncSubtitleIfMatched = true) => {
      const clean = String(nextCode || defaultLanguage || 'en').toLowerCase().trim();
      const shouldSyncSub = syncSubtitleIfMatched && subtitleLanguage === language;

      setLanguageState(clean);
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, clean);
      } catch {
        // ignore
      }

      const payload = { preferred_locale: clean };
      if (shouldSyncSub) {
        setSubtitleLanguageState(clean);
        payload.subtitle_locale = clean;
        try {
          localStorage.setItem(SUBTITLE_LOCALE_STORAGE_KEY, clean);
        } catch {
          // ignore
        }
      }

      await persistToBackend(payload);
    },
    [defaultLanguage, language, subtitleLanguage, persistToBackend]
  );

  const setSubtitleLanguage = useCallback(
    async (nextCode) => {
      const clean = String(nextCode || language || 'en').toLowerCase().trim();
      setSubtitleLanguageState(clean);
      try {
        localStorage.setItem(SUBTITLE_LOCALE_STORAGE_KEY, clean);
      } catch {
        // ignore
      }
      await persistToBackend({ subtitle_locale: clean });
    },
    [language, persistToBackend]
  );

  const restoreDefaultLanguage = useCallback(async () => {
    const def = defaultLanguage || 'en';
    setLanguageState(def);
    setSubtitleLanguageState(def);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, def);
      localStorage.setItem(SUBTITLE_LOCALE_STORAGE_KEY, def);
    } catch {
      // ignore
    }
    await persistToBackend({ preferred_locale: def, subtitle_locale: def });
  }, [defaultLanguage, persistToBackend]);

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
