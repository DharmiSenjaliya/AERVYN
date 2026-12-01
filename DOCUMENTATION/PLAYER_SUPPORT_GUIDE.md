# AERVYN: ECHOES OF TIME — Player Support Guide (`v1.1.0`)

**Issue Workflow:** `Report -> Classification -> Reproduction -> Fix -> Verification -> Resolution`

---

## 1. How Players Submit Feedback & Bug Reports
1. Sign in to your Explorer account and navigate to `/player/profile`.
2. Scroll to **Player Support & Issue Reporting** and choose the matching category:
   - `Bug Report` / `Gameplay Feedback` / `Feature Suggestion` / `Performance Issue` / `Audio Issue` / `Visual Issue` / `Account Issue` / `Other`
3. Include clear steps to reproduce (World/Chapter, controls used, and what happened). Browser viewport/platform summary is attached safely without collecting personal secrets or passwords.
4. Track your ticket's live status (`NEW`, `UNDER REVIEW`, `IN PROGRESS`, `RESOLVED`, `CLOSED`, `DUPLICATE`) directly in **My Submitted Tickets**.

## 2. Save Recovery & Temporary Network Disruptions
- Active gameplay auto-saves periodically (`25s`), flushes on browser tab backgrounding (`visibilitychange`), and queues offline writes locally until reconnection.
- If two open tabs modify the same slot concurrently, **v1.1 Save Revision Sync (`409` detection)** protects newer server saves from accidental overwrite.
