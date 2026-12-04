/**
 * AERVYN: Echoes of Time — Supported Languages & Locale Registry
 * Metadata only; actual translation payloads live in per-locale JSON chunks loaded lazily.
 */

export const SUPPORTED_LANGUAGES = [
  {
    code: 'gu',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    direction: 'ltr',
    intlLocale: 'gu-IN',
    isDefault: true,
    coverageNote: 'Primary Default Language (ગુજરાતી UI, HUD & Subtitles)'
  },
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    direction: 'ltr',
    intlLocale: 'en-US',
    isDefault: false,
    coverageNote: 'Reference & Fallback Language'
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    direction: 'ltr',
    intlLocale: 'hi-IN',
    isDefault: false,
    coverageNote: 'Core UI + Starter Story & Subtitles (Draft/Review)'
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    direction: 'ltr',
    intlLocale: 'es-ES',
    isDefault: false,
    coverageNote: 'Core UI + Starter Story & Subtitles (Draft/Review)'
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    direction: 'ltr',
    intlLocale: 'fr-FR',
    isDefault: false,
    coverageNote: 'Core UI + Starter Story & Subtitles (Draft/Review)'
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    direction: 'ltr',
    intlLocale: 'de-DE',
    isDefault: false,
    coverageNote: 'Core UI + Starter Story & Subtitles (Draft/Review)'
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    direction: 'ltr',
    intlLocale: 'ja-JP',
    isDefault: false,
    coverageNote: 'Core UI + Starter Story & Subtitles (Draft/Review)'
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    direction: 'ltr',
    intlLocale: 'pt-BR',
    isDefault: false,
    coverageNote: 'Core UI + Starter Story & Subtitles (Draft/Review)'
  },
  {
    code: 'ar',
    name: 'Arabic (RTL)',
    nativeName: 'العربية',
    direction: 'rtl',
    intlLocale: 'ar-SA',
    isDefault: false,
    coverageNote: 'RTL Layout & Core UI Starter (Draft/Review)'
  }
];

export const LOCALE_LOADERS = {
  en: () => import('./locales/en.json'),
  gu: () => import('./locales/gu.json'),
  hi: () => import('./locales/hi.json'),
  es: () => import('./locales/es.json'),
  fr: () => import('./locales/fr.json'),
  de: () => import('./locales/de.json'),
  ja: () => import('./locales/ja.json'),
  pt: () => import('./locales/pt.json'),
  ar: () => import('./locales/ar.json')
};

export function getLanguageMeta(code) {
  const clean = String(code || 'en').toLowerCase().trim();
  return SUPPORTED_LANGUAGES.find((item) => item.code === clean) || SUPPORTED_LANGUAGES[0];
}
