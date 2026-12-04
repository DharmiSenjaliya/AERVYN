# AERVYN: ECHOES OF TIME — GLOBAL READINESS & HONEST SCOPE REPORT

> **Product:** AERVYN: ECHOES OF TIME  
> **Assessment Date:** 2026-12-04  

---

## 1. Summary of Verified Capabilities

1. **Multi-Language Lazy Architecture (`en` + `gu`, `hi`, `es`, `fr`, `de`, `ja`, `pt`, `ar`):**
   - Modular JSON chunks per locale (`src/i18n/locales/*.json`) loaded asynchronously on language switch via dynamic `import()` without reloading the 3D WebGL scene.
   - Automatic English (`en`) fallback for missing keys, plus `Intl` locale-aware number, percent, decimal, and date formatting (`formatting.js`).
   - Full `dir="rtl"` HTML support and multi-script font stacks verified in CSS (`theme.css`).

2. **Real Player Persistence (Guest + Authenticated):**
   - Guest selections persist immediately via `localStorage` (`aervyn_locale_v1`, `aervyn_subtitle_locale_v1`, `aervyn_game_settings_v2`).
   - Logged-in players persist language, subtitle language, audio channels, remapped keybindings, and accessibility preferences on the backend via `GET/PUT /api/player/preferences`.

3. **Real Accessibility Enforcement:**
   - Verified wiring across `CinematicCamera.js` (`cameraShake` + `reducedMotion`), `ThirdPersonCamera.jsx` (`invertY` + `mobileSensitivity`), `DesktopControls.js` (11 remappable keys + `toggleSprint` + `toggleBlock`), `TemporalScreenEffects.jsx` (`screenEffectsIntensity`), `CutsceneOverlay.jsx` & `DialogueOverlay.jsx` (subtitle toggles, sizes, backdrop contrast, speaker badge control), and DOM accessibility CSS variables/classes (`--aervyn-text-scale`, `.aervyn-high-contrast`, `.aervyn-reduced-motion`).

4. **Admin Localization Governance (`/admin/localization`):**
   - Least-privilege RBAC (`game_manager`, `admin`, `super_admin`) to enable/disable languages, configure default language, filter missing keys vs English source, and manage `draft -> pending_review -> approved -> published` translation review states with activity log auditing.

---

## 2. Honest Translation Completeness & Commercial Disclosures

To preserve complete commercial integrity for buyers and QA teams:
- **Gujarati (`gu`)** is configured as the **Primary Default Language** (`is_default: true`, `<html lang="gu">`, default `preferred_locale` and `subtitle_locale`), covering primary public hero/navigation/footer, auth screens, player dashboard/profile, game HUD, pause menu, settings, accessibility labels, and starter story/subtitle keys (`published`).
- **English (`en`)** acts as the complete native fallback reference across all modules and deeper codex/lore entries.
- Deep long-form lore codex paragraphs, extended branching NPC sub-nodes beyond the starter lines, and secondary portal admin descriptions retain clean **English fallback** until reviewed and published by a native translator via `/admin/localization` or extended in `locales/<code >.json`.
- Original character names (`Aervyn`, `Eloria`, `Kael`, `Echo-9`, `The Chronarch`) remain consistent across all languages.

---

## 3. Recommended Buyer Go-Live Steps for Specific Regional Markets

1. Run native linguist QA on your target release language(s) in `/admin/localization` and promote key story/subtitle entries from `pending_review` -> `approved` -> `published`.
2. Verify any custom white-label branding strings in `/admin/branding` and `/admin/product-content` match the buyer's primary target locale.
3. For right-to-left (Arabic/Hebrew) commercial deployments, audit custom marketing landing banners under `/admin/localization` live preview before enabling `ar` as default.
