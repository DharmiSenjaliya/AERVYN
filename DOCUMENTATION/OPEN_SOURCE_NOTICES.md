# AERVYN: ECHOES OF TIME — Open Source & Third-Party Software Notices

**Product Version:** `1.1.2`  
This notice file compiles copyright and license obligations for third-party libraries bundled or referenced by **AERVYN: ECHOES OF TIME**. Seller does not claim copyright ownership over any upstream library listed below.

---

## 1. Core MIT Licensed Software
The following direct packages (and MIT-licensed transitive dependencies listed in `composer.lock` / `package-lock.json`) are governed by the **MIT License**:

- **Laravel Framework & Sanctum & Tinker** — Copyright © Taylor Otwell & Laravel Contributors (`MIT`)
- **React & React DOM** — Copyright © Meta Platforms, Inc. and affiliates (`MIT`)
- **React Router DOM** — Copyright © Remix Software Inc. & Contributors (`MIT`)
- **Three.js** — Copyright © 2010–2026 Three.js Authors (`MIT`)
- **@react-three/fiber & @react-three/drei** — Copyright © Poimandres Contributors (`MIT`)
- **Axios** — Copyright © Matt Zabriskie & Contributors (`MIT`)
- **Vite & @vitejs/plugin-react** — Copyright © Evan You & Vite Contributors (`MIT`)
- **webgl-constants (v1.1.1)** — Copyright © 2019 Tim van Scherpenzeel (`MIT`, verified from bundled `LICENSE` file)

> *Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, subject to the condition that the copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.*

---

## 2. ISC Licensed Software
- **Lucide React (`lucide-react` v1.80+)** — Copyright © Lucide Contributors (`ISC License`)

> *Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.*

---

## 3. BSD-3-Clause Licensed Software (Including Dual-Licensed Elections)
- **nette/schema (`v1.4.0`) & nette/utils (`v4.1.6`)** — Elected under **`BSD-3-Clause`** (upstream dual/multi-license `BSD-3-Clause OR GPL-2.0-only OR GPL-3.0-only`)
- **PHPUnit / Mockery / Symfony & Composer BSD-3-Clause dependencies** — Governed by **`BSD-3-Clause`** (requires preservation of copyright notice and disclaimer on redistribution; dev dependencies need not be deployed to production).

---

## 4. GreenSock Animation Platform (`gsap` v3.15.1) — Proprietary "No-Charge" Standard License
- **Package:** `gsap@3.15.1`
- **Owner:** Webflow, Inc. / GreenSock
- **License URL:** `https://gsap.com/standard-license`
- **Notice:** GSAP is **not** open-source MIT software. While Webflow made GSAP free including bonus plugins for most commercial/personal projects, redistribution of standalone GSAP tools, competing visual builders, or specific restricted uses remain subject to GreenSock/Webflow's Standard License terms. Buyers must review `https://gsap.com/standard-license` for their planned distribution model.

---

## 5. Build-Time Only Non-MIT Packages (Not Shipped in Runtime JS Bundle)
- **lightningcss (`MPL-2.0`)** — Used solely by Vite CSS bundler during `npm run build`.
- **caniuse-lite (`CC-BY-4.0`)** — Browser compatibility table used at build time only.
