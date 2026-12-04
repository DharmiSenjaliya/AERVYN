# AERVYN: ECHOES OF TIME — Privacy Policy (DRAFT)

> **IMPORTANT LEGAL NOTICE:** This document is an **operational draft** written to reflect the actual technical behavior implemented in AERVYN: ECHOES OF TIME. It **has NOT been reviewed by external legal counsel** and **DOES NOT certify compliance** with GDPR, CCPA/CPRA, LGPD, COPPA, or any regional statute. Buyers and operators must have qualified legal counsel review and adapt this policy before commercial publication.

**Policy Version:** `1.0.0-draft`  
**Product:** `AERVYN: ECHOES OF TIME` (`CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.`)

---

## 1. Data We Collect & How It Works

### 1.1 Account & Authentication Data
- **Collected:** Username/explorer name, display name, email address, hashed password (`bcrypt`), account status flags, and last login timestamp (`users`, `personal_access_tokens`).
- **Purpose:** Creating and authenticating your account, securing Sanctum API access, and preventing unauthorized save access.

### 1.2 Gameplay Progress & Cloud Saves
- **Collected:** World progression across Slots `1–4` and New Game+, checkpoint IDs/positions, story dialogue choices, unlocked lore, inventory, achievements, collectibles, secrets, Live Ops challenges/Chrono Token ledger, and SHA-256 save recovery snapshots (`player_save_snapshots`).
- **Purpose:** Persisting progress across sessions and protecting saves from accidental corruption or resets.

### 1.3 Privacy Settings, Social Features & Optional Consents
- **Controls:** Players configure visibility in `/player/privacy` or `/social/privacy`: public profile, friend requests, activity feed, social notifications, achievements showcase, leaderboard indexing, ending display, challenge stats, optional analytics consent, and optional product update preferences.
- **Unbundled Consents:** Optional gameplay analytics (`optional_analytics`) and marketing preferences (`marketing_communications`) are **never bundled** with essential account registration and can be granted or withdrawn at any time. Consent timestamps and policy versions are logged only when an affirmative or withdrawal choice occurs (`privacy_consents`).

### 1.4 Analytics & Error Diagnostics
- **Essential Telemetry:** Registration, login, save creation/conflicts, save validation rejections, and sanitized error summaries (`application_errors`) are recorded to keep accounts and saves reliable. Passwords, bearer tokens, secrets, and payment strings are stripped via `PrivacyRedactionService`.
- **Optional Telemetry:** Gameplay pacing/funnel telemetry respects `optional_analytics` opt-out/withdrawal in `TelemetryService`.

### 1.5 Commercial Inquiries, Support Tickets & Demo Isolation
- Commercial buyer inquiries (`buyer_inquiries`, `buyer_proposals`, `commercial_licenses`) and post-sale support tickets (`support_tickets`, stored attachments in `storage/app/private/support_attachments/`) are accessible only to authorized staff and ticket owners (`internal_notes` are stripped from buyer views).
- The public `/demo` showcase uses synthetic sample data (`/api/buyer-demo/sample-data`) with zero live player data.

## 2. Your Rights & Self-Service Controls
1. **Access & Portability:** Request and download a machine-readable JSON copy of your personal data (`GET /api/privacy/overview`, `POST /api/privacy/data-requests`). Export download links expire after **72 hours**.
2. **Consent Withdrawal:** Update privacy toggles or withdraw optional consents anytime in `/player/privacy`.
3. **Account Deletion:** Request password-verified deletion (`POST /api/privacy/deletion-requests`) with a **14-day grace period** allowing cancellation before permanent execution (see `ACCOUNT_DELETION_POLICY.md`).

## 3. Sharing, Retention & Security
- No third-party ad networks or data brokers receive your data from AERVYN's core codebase.
- Retention rules (`DATA_RETENTION_POLICY.md`) govern export cleanup (`3d`), token/session pruning (`30d`), demo telemetry (`90d`), resolved error cleanup (`180d`), and telemetry user-ID unlinking (`365d`).
- Data access uses parameterized Eloquent queries, Sanctum authentication, least-privilege admin role middleware, SHA-256 checksums, and secret redaction across logs.
