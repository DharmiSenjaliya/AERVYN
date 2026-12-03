# AERVYN: ECHOES OF TIME — Commercial Release Notes (`v1.1.2 / v1.2.0-framework`)

**Release Date:** December 3, 2026  
**Commercial Readiness Status:** **`READY WITH DOCUMENTED LIMITATIONS`**

## What Is Included in This Delivery
- Full **v1.1.2** commercial core release (4-World 3D Campaign, Dual Endings, Chronarch Boss + Boss Trials, 4-Slot Cloud Saves + NG+ Slot 4 Story Sync, Live Ops + Token Ledger, Real-Data Analytics, Social Hub, Private Buyer Demo Room, White-Label Studio, Commercial License Governance).
- Modular **v1.2.0-framework** Content Expansion Architecture (`content_modules`, `expansion_worlds`, `expansion_missions`, `expansion_entities`, Entitlements, Isolated Admin Preview, Versioning/Rollback) gated off by default behind disabled feature flags (`false`) until future DLC production.
- Post-audit stabilization (`docs/FINAL_FIX_MATRIX.md`): resolved `StoryController` Slot 4 NG+ & ending-flag guards (`FIX-01`, `FIX-02`), `AudioSystem` duplicate method & `StoryManager` switch scope (`FIX-03`), Three.js/React 19 ref & TDZ hook fixes (`FIX-04`, `FIX-05`), `cross-spawn` patch (`npm audit --omit=dev` -> `0` vulnerabilities, `FIX-06`), verified Edge & Chrome `/demo` + `/play` WebGL (`FIX-07`), and `143/143` passing PHPUnit tests (`1,765` assertions).

See `DOCUMENTATION/KNOWN_ISSUES.md` and `docs/FINAL_RELEASE_BLOCKER_REPORT.md` for all disclosed environment, license, and hardware-test boundaries.
