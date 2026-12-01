# AERVYN: ECHOES OF TIME — Commercial Licensing Architecture
**Product:** AERVYN: ECHOES OF TIME  
**Version:** 1.1.2  
**Business Model:** One-Time Complete-Game Sale / Commercial Licensing Deal (Non-SaaS)

---

## 1. Architectural Principles

1. **No Automatic Copyright Transfer Without Written Assignment:** Purchasing access or deploying a licensed copy does not automatically transfer underlying copyright unless explicitly executed under Model 1 (*Full Source-Code Ownership Transfer*).
2. **Server-Side Governance, Zero Intrusive DRM:** Commercial buyer records are stored privately in `commercial_licenses` and `commercial_license_audit_logs` via [`AdminLicenseController`](file:///E:/AERVYN/backend/app/Http/Controllers/Admin/AdminLicenseController.php) (`/api/admin/licenses/*`), strictly protected by `auth:sanctum` and `admin` middleware.
3. **Offline & Self-Hosted Continuity:** Neither the game runtime (`/play`), player portal (`/player/*`), nor white-label endpoint (`/api/config/branding`) phones home to an external license server. Offline or air-gapped buyer installations remain 100% operational if any external verification host is unreachable.
4. **White-Label Separation:** Branding (`game_settings` category `branding`) alters visual presentation only and cannot elevate privileges, expose secrets, or alter core game logic.

---

## 2. The Five Supported Commercial Models

### Model 1: Full Source-Code Ownership Transfer (`full_ownership`)
- **What the buyer receives:** Complete clean source repository (`backend/`, `frontend/`, `deployment/`, `scripts/`, migrations, seeders, test suite), Seller's original custom code and studio-owned branding assets (including `aervyn-logo.png` & in-engine captures), plus handover documentation.
- **Rights included:** Perpetual worldwide commercial exploitation, modification, publishing, branding replacement or retention, and derivative works of Seller-created custom assets per executed IP Assignment.
- **Source code included:** Yes (full unminified Laravel 12 & React 19 / Three.js source).
- **Modification permitted:** Yes, unlimited.
- **Redistribution or resale permitted:** Yes, subject to third-party open-source/commercial license terms.
- **Exclusivity:** Exclusive to buyer upon full payment and signed IP assignment (Seller retains no right to resell Seller-authored custom codebase unless explicitly carved out in writing).
- **Third-party restrictions remaining:** Open-source libraries remain owned by upstream authors under MIT, ISC, BSD-3-Clause, BSD-2-Clause, Apache-2.0, 0BSD, BlueOak-1.0.0; build/dev tools use MPL-2.0/CC-BY-4.0; **GSAP** (`^3.15.1`) remains subject to GreenSock/Webflow Standard terms; **`webgl-constants@1.1.1`** lacks an SPDX field and requires buyer verification; unused Vite template assets (`hero.png`, `react.svg`, `vite.svg`, `favicon.svg`, `icons.svg`) are excluded from Seller IP ownership.
- **Support & maintenance:** Handover & installation acceptance support window included as negotiated; ongoing feature work excluded unless separately contracted.

### Model 2: Non-Exclusive Commercial License (`non_exclusive`)
- **What the buyer receives:** Clean source package (or configured build per schedule) + deployment documentation + white-label configuration capability.
- **Rights included:** Non-exclusive commercial right to host, deploy (up to `permitted_deployments`), operate, and monetize under agreed channels.
- **Source code included:** Yes (to build, configure, and host internally).
- **Modification permitted:** Yes, for buyer's permitted deployment and permitted customization.
- **Redistribution or resale permitted:** **No** — buyer may not resell, sublicense, open-source, or distribute standalone AERVYN source code or clones to third parties.
- **Exclusivity:** No — Seller retains copyright ownership and may sell/license AERVYN to other buyers.
- **Third-party restrictions remaining:** Same upstream OSS notices + GSAP commercial restrictions + template exclusion rules apply.
- **Support & maintenance:** Acceptance-period installation verification included; long-term patches/upgrades excluded unless contracted.

### Model 3: Exclusive Commercial License (`exclusive`)
- **What the buyer receives:** Full clean source package, documentation, and contractual exclusivity guarantee within agreed territory/vertical/term.
- **Rights included:** Exclusive right to publish, market, and commercialize AERVYN (and custom rebranded editions if permitted) within the defined scope.
- **Source code included:** Yes.
- **Modification permitted:** Yes.
- **Redistribution or resale permitted:** Restricted to agreed publishing/distribution channels; no standalone source-code resale unless explicitly transferred.
- **Exclusivity:** Exclusive within the negotiated territory/timeframe/vertical (while underlying copyright remains with Seller unless upgraded to Model 1).
- **Third-party restrictions remaining:** Same upstream dependency & template/flagged-item rules apply.
- **Support & maintenance:** Negotiated launch/handover window included; bespoke SLAs excluded unless contracted.

### Model 4: White-Label Commercial License (`white_label`)
- **What the buyer receives:** Turnkey deployable bundle + `/admin/branding` white-label configuration suite (custom name, tagline, logo, favicon, colors, footer, landing metadata) + buyer deployment documentation.
- **Rights included:** Commercial operation under buyer's brand identity across `permitted_deployments` instances.
- **Source code included:** **No** (compiled deployable package or restricted config deployment; unless upgraded).
- **Modification permitted:** Configuration-level only via White-Label & CMS panels (no core game engine or backend redistribution).
- **Redistribution or resale permitted:** **No** — cannot redistribute/resell code, assets, or sub-licensed instances.
- **Exclusivity:** Non-exclusive unless negotiated otherwise.
- **Third-party restrictions remaining:** Official `aervyn-logo.png` remains Seller property when white-label defaults are restored; GSAP/OSS terms apply to buyer's commercial distribution.
- **Support & maintenance:** Setup & branding onboarding verification; custom engineering excluded.

### Model 5: Custom Negotiated Arrangement (`custom`)
- **What the buyer receives:** Tailored deliverable matrix documented in the executed License Schedule (`agreement_reference`).
- **Rights included / Source / Modification / Redistribution / Exclusivity:** Controlled explicitly per signed Agreement Schedule and mirrored in `commercial_licenses` flags (`source_code_included`, `white_label_permitted`, `redistribution_permitted`, `exclusivity_granted`, `permitted_deployments`).
- **Third-party restrictions remaining:** Identical third-party disclosures (`DEPENDENCY_LICENSE_MANIFEST.md`, `THIRD_PARTY_ASSET_LICENSE_AUDIT.md`) apply without exception.
- **Support & maintenance:** Governed strictly by executed SOW/Agreement milestone schedule.

---

## 3. Admin License Management & Verification Behavior
- **Location:** Admin Panel → **Licensing & Handover** (`/admin/licensing`)
- **Security Controls:** Protected behind `auth:sanctum` + `admin` middleware; non-admins receive `403`, guests receive `401`. CSV export sanitizes spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) and excludes private `internal_notes`.
- **Unavailability Handling:** No remote phone-home check is embedded in player or game runtime routes; therefore external license-registry unavailability never breaks a legitimate offline or self-hosted buyer deployment.
