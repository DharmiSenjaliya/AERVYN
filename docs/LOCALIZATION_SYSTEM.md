# AERVYN: ECHOES OF TIME — GLOBAL LOCALIZATION SYSTEM MANUAL

> **Product:** AERVYN: ECHOES OF TIME  
> **Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
> **Updated:** 2026-12-04  

---

## 1. Overview

AERVYN implements a modular, lazy-loaded internationalization (`i18n`) architecture across the React 19 frontend, Three.js HUD/overlay layer, and Laravel 12 backend so buyers and international players can switch languages dynamically without reloading the 3D WebGL scene.

### Supported Language Packs

| Code | Language | Native Name | Direction | Intl Tag | Current Scope & Honest Status |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `gu` | Gujarati | ગુજરાતી | LTR | `gu-IN` | **Primary Default Language (`gu`)** — UI, Nav, Auth, Dashboard, HUD, Menus, Settings & Starter Story/Subtitles (`published`) |
| `en` | English | English | LTR | `en-US` | **Secondary / Universal Reference Fallback** (`published`) |
| `hi` | Hindi | हिन्दी | LTR | `hi-IN` | **Core UI + Starter Story & Subtitles Pack** (Starter / Pending Human Review) |
| `es` | Spanish | Español | LTR | `es-ES` | **Core UI + Starter Story & Subtitles Pack** (Starter / Pending Human Review) |
| `fr` | French | Français | LTR | `fr-FR` | **Core UI + Starter Story & Subtitles Pack** (Starter / Pending Human Review) |
| `de` | German | Deutsch | LTR | `de-DE` | **Core UI + Starter Story & Subtitles Pack** (Starter / Pending Human Review) |
| `ja` | Japanese | 日本語 | LTR | `ja-JP` | **Core UI + Starter Story & Subtitles Pack** (Starter / Pending Human Review) |
| `pt` | Portuguese | Português | LTR | `pt-BR` | **Core UI + Starter Story & Subtitles Pack** (Starter / Pending Human Review) |
| `ar` | Arabic (RTL Preview) | العربية | RTL | `ar-SA` | **RTL Layout & Core UI Starter** (Optional RTL readiness preview, Draft / Pending Review) |

---

## 2. Architecture & Lazy Chunk Splitting

### Frontend Runtime (`frontend/src/i18n/` & `frontend/src/context/I18nContext.jsx`)
- **Per-Locale Dynamic Import:** Only `en.json` baseline is guaranteed synchronously for instant fallback; non-English packs (`gu.json`, `hi.json`, `es.json`, `fr.json`, `de.json`, `ja.json`, `pt.json`, `ar.json`) are loaded lazily on demand via `LOCALE_LOADERS` (`import('./locales/<code>.json')`), producing isolated Vite build chunks.
- **Zero WebGL Reload on Language Switch:** Switching UI or subtitle language updates React Context (`I18nContext`) and non-React HUD helpers (`I18nStore`) cleanly without remounting `@react-three/fiber`'s `<Canvas>`.
- **Separate UI vs Subtitle Language:** Players can run UI controls in English while rendering dialogue/cutscene subtitles in Gujarati or Hindi (or vice versa) via `preferred_locale` and `subtitle_locale`.
- **Automatic Safe English Fallback:** Missing keys, incomplete regional packs, or disabled/unknown language requests resolve automatically:
  1. Approved/Published backend DB override (`translation_entries`) for active language
  2. Active lazy locale JSON bundle (`locales/${lang}.json`)
  3. English source bundle (`locales/en.json`)
  4. Optional developer fallback string passed to `t(key, fallback)`
- **RTL & Multi-Script Typography (`theme.css`):** `applyDocumentLocale()` sets `document.documentElement.lang` and `dir` (`ltr` or `rtl`) dynamically, pairing script-safe font stacks (`Noto Sans Gujarati`, `Noto Sans Devanagari`, `Noto Sans JP`, `Noto Sans Arabic`, `Nirmala UI`) while keeping Three.js `<canvas>` containers `.aervyn-ltr-preserve` safe from unwanted mirroring.
- **Locale-Aware Formatting (`formatting.js`):** Numbers, percentages, decimals, and dates use `Intl.NumberFormat` and `Intl.DateTimeFormat` with the active `intlLocale`.

### Backend Localization Layer (`backend/app/Http/Controllers/LocalizationController.php`)
- **Database Tables (`2026_12_04_300001_create_localization_and_accessibility_tables.php`):**
  - `languages` — enabled languages, native names, LTR/RTL direction, default flag, fallback code, sort order, honest coverage notes.
  - `translation_entries` — server-managed translation catalog indexed by `(language_code, translation_key)`, supporting workflow states (`draft`, `pending_review`, `approved`, `published`), reviewer metadata, and timestamps.
  - `users` columns — `preferred_locale`, `subtitle_locale`, `accessibility_preferences` (JSON).
- **Public API Endpoints:**
  - `GET /api/localization/config` — lists enabled languages, default language, and catalog statistics.
  - `GET /api/localization/bundle/{code}` — returns `approved`/`published` server overrides for the requested code, or falls back cleanly to the active default language (`fallback_used: true`).
- **Authenticated Player Endpoints:**
  - `GET /api/player/preferences` — retrieves player's persisted UI locale, subtitle locale, and accessibility preferences.
  - `PUT /api/player/preferences` — validates and persists player preferences cleanly across sessions and devices.
