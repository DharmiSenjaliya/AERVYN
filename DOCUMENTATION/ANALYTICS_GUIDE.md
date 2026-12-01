# AERVYN: ECHOES OF TIME — Minimum-Data Analytics & Privacy Guide (`v1.1.0`)

**Product:** AERVYN: ECHOES OF TIME  
**Service:** `App\Services\TelemetryService` + `AdminAnalyticsController` + `AnalyticsPage.jsx`

---

## 1. Minimum-Data Privacy Architecture
`TelemetryService` strictly enforces an allowlist of **26 operational event names** and **14 non-sensitive metadata keys**. Any attempt to submit unallowlisted metadata keys (`password`, `token`, `email`, `ip`, `secret`, messages, or personal info) is automatically stripped prior to persistence, and analytics ingestion never throws blocking exceptions into gameplay.

## 2. Collected Event Categories
- **Account Lifecycle:** `ACCOUNT_REGISTERED`, `LOGIN`
- **Campaign & Gameplay Funnel:** `GAME_STARTED`, `GAME_RESUMED`, `WORLD_STARTED`, `WORLD_COMPLETED`, `MISSION_STARTED`, `MISSION_COMPLETED`, `SIDE_MISSION_COMPLETED`, `COLLECTIBLE_FOUND`, `PUZZLE_COMPLETED`, `BOSS_STARTED`, `BOSS_DEFEATED`, `ENDING_A_COMPLETED`, `ENDING_B_COMPLETED`
- **Session & Persistence Reliability:** `GAME_SESSION_STARTED`, `GAME_SESSION_ENDED`, `SAVE_CREATED`, `SAVE_FAILED`, `SAVE_CONFLICT`, `CLIENT_ERROR`
- **Commercial Showcase Funnel:** `DEMO_STARTED`, `DEMO_COMPLETED`, `DEMO_TOUR_VIEWED`, `PACKAGE_VIEWED`, `BUYER_INQUIRY_CREATED`

## 3. Honesty & Feature Toggle Compliance
- Admins can toggle analytics tracking cleanly via `feature_analytics` in Admin Feature Flags.
- Analytics charts display real database counts (`0` / `"No records"` when empty) and surface a low-sample notice (`has_sufficient_data`) whenever volume is too small to draw statistically reliable conclusions.
