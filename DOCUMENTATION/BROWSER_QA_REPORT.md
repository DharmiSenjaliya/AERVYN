# AERVYN: ECHOES OF TIME — Browser & Desktop QA Report

**Release Candidate:** `1.0.0-rc.1`  
**Audit Date:** December 1, 2026

---

## 1. Desktop & Route Verification Summary (Headless Chrome 1366x768, 1440x900, 1920x1080)

| Browser / Platform | Routes Checked | WebGL Canvas & Renderer | Console Errors | Overflow (`px`) | Status |
|---|---|---|---|---|---|
| **Chrome (Windows 11 Headless ANGLE SwiftShader)** | `/`, `/product`, `/demo`, `/trailer`, `/presentation`, `/buyer-demo`, `/login`, `/register`, `/admin/login`, `/player/dashboard`, `/launcher`, `/play` | Verified (`hasCanvas: true`, `WebKit WebGL` context active on `/demo` & `/play`) | `0` runtime exceptions / console errors | `0px` | **VERIFIED** |
| **Microsoft Edge (Chromium Engine)** | Not separately executed (Chromium-based, binary present locally) | — | — | — | **COMPATIBLE BY ARCHITECTURE** |
| **Mozilla Firefox / Apple Safari / Mobile Chrome** | Not directly executed in Windows headless CLI | Requires WebGL 2.0 + Web Audio API (code verified standard APIs) | — | — | **NOT TESTED IN SANDBOX** |

---

## 2. Route Guard & Recovery Verification (Chrome CDP Live Test)
- **Unauthenticated Route Guards:** Navigating directly to `/player/dashboard` redirected to `/login`; navigating directly to `/admin/dashboard` redirected to `/admin/login`.
- **Privilege Escalation Guard:** Authenticated player navigating to `/admin/dashboard` redirected to `/admin/login`.
- **Global Network Error Toast Recovery:** Simulated `aervyn:api-error` (`503`) event displayed the recovery banner with accessible **Retry**, **Launcher**, and **Dashboard** controls.
- **Version Display Verification:** `/product` rendered centralized Release Candidate identifier `1.0.0-rc.1` dynamically from `appConfig.js`.
