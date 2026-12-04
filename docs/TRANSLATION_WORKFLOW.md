# AERVYN: ECHOES OF TIME — TRANSLATION WORKFLOW & BUYER EXPANSION GUIDE

> **Audience:** Localization Teams, Studio Administrators, White-Label Buyers  
> **Updated:** 2026-12-04  

---

## 1. Admin Console (`/admin/localization`)

Administrators with `game_manager`, `admin`, or `super_admin` privileges manage all product languages and translation entries from `/admin/localization` (`AdminLocalizationPage.jsx`, backed by `AdminLocalizationController.php`):

1. **Enable / Disable Languages:** Toggle any non-default language on or off via `PUT /api/admin/localization/languages/{code}`. Disabling the currently active default language is blocked (`422`) until another language is marked default.
2. **Set Default Language:** Switch the platform default language to any enabled language (`is_default: true`).
3. **Missing Key Detection:** Compare every active language against the English reference catalog (`status=missing` filter & per-language missing count).
4. **Live Preview:** Click **Preview** on any language card to immediately preview typography, layout, and RTL direction inside the live app, and click **Restore Preview to English** when done.

---

## 2. Translation Approval Lifecycle

Every server-managed translation entry moves through an explicit governance pipeline (enforced in `AdminLocalizationController`):

```text
Missing (no entry or blank) -> Draft -> Pending Review -> Approved -> Published
```

- **`draft`**: Initial starter or machine-assisted text awaiting review. **Not** served to live players as an override.
- **`pending_review`**: Ready for native linguist or QA reviewer sign-off.
- **`approved`**: Linguist-approved (records `reviewer_id` and `reviewed_at`). Eligible for bundle delivery.
- **`published`**: Live-approved override delivered in `GET /api/localization/bundle/{code}`.

Empty translations cannot be approved or published (enforced server-side with HTTP `422`). Every language toggle, default switch, and translation edit/approval writes an audit record to `admin_activity_logs`.

---

## 3. Adding a New Language Pack (Buyer White-Label Guide)

1. **Add Locale JSON:** Copy `frontend/src/i18n/locales/en.json` to `frontend/src/i18n/locales/<new_code>.json` and translate module sections (`common`, `nav`, `menu`, `gameHud`, `story`, `subtitles`, `settings`, `accessibility`, `notifications`, `victory`). Preserve original proper nouns (`Aervyn`, `Eloria`, `Kael`, `Echo-9`, `Chronarch`) and placeholder tokens (`{current}`, `{total}`, `{key}`, `{language}`).
2. **Register Metadata:** Add the language entry to `SUPPORTED_LANGUAGES` and `LOCALE_LOADERS` in `frontend/src/i18n/supportedLanguages.js`.
3. **Register in Backend:** Add the language row in `languages` (via migration/seeder or `Language::defaultDefinitions()`). Set `direction: 'rtl'` if the target script is right-to-left.
4. **Review & Publish:** Use `/admin/localization` to audit missing keys and move key story/subtitle entries through `approved` -> `published`.
