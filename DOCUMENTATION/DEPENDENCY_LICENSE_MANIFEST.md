# AERVYN: ECHOES OF TIME — Dependency License Manifest

**Product Version:** `1.1.2`  
**Verification Source:** Direct parsing of `backend/composer.lock`, `frontend/package-lock.json`, and bundled `node_modules/*/LICENSE` files on December 1, 2026.

---

## 1. Backend PHP / Composer Dependencies (`composer.lock`: 78 Runtime + 35 Dev = 113 Packages)

| License Summary | Package Count | Scope | Notes |
| :--- | :---: | :--- | :--- |
| `MIT` | 79 | Runtime & Dev | Permissive; requires retaining copyright notice |
| `BSD-3-Clause` | 31 | Runtime & Dev | Permissive (`phpunit`, `mockery`, `symfony/polyfill-*`, etc.) |
| `Apache-2.0` | 1 | Runtime | `mtdowling/jmespath` / AWS/transport utility |
| `BSD-3-Clause, GPL-2.0-only, GPL-3.0-only` (Multi-License) | 2 | Runtime | `nette/schema v1.4.0` & `nette/utils v4.1.6` — **Seller/Buyer elects `BSD-3-Clause`** |

### Direct Composer Packages (`backend/composer.json`)
- **Runtime:** `php (^8.2, PHP-3.01)`, `laravel/framework (^12.0, MIT)`, `laravel/sanctum (^4.0, MIT)`, `laravel/tinker (^2.10.1, MIT)`.
- **Dev Only (excluded cleanly with `composer install --no-dev`):** `fakerphp/faker (MIT)`, `laravel/pail (MIT)`, `laravel/pint (MIT)`, `laravel/sail (MIT)`, `mockery/mockery (BSD-3-Clause)`, `nunomaduro/collision (MIT)`, `phpunit/phpunit (BSD-3-Clause)`.

---

## 2. Frontend Node.js / NPM Dependencies (`package-lock.json`: 262 Installed Entries)

| License (SPDX / Package String) | Package Count | Runtime Included? | Action / Compliance Notes |
| :--- | :---: | :--- | :--- |
| `MIT` | 205 | Yes | Permissive; preserve license/copyright notice |
| `Apache-2.0` | 19 | Yes (transitive) | Permissive; preserve Apache-2.0 NOTICE if distributed |
| `ISC` | 11 | Yes (`lucide-react` + helpers) | Permissive; preserve copyright notice |
| `BSD-2-Clause` | 6 | Dev/Transitive | Permissive |
| `BSD-3-Clause` | 3 | Dev/Transitive | Permissive |
| `BlueOak-1.0.0` | 2 | Dev | Permissive model license |
| `0BSD` | 1 | Runtime (`tslib`) | Zero-clause BSD permissive |
| `MPL-2.0` | 12 | **Dev/Build Only** (`lightningcss*`) | Build-time CSS minifier via Vite; does not ship MPL runtime code |
| `CC-BY-4.0` | 1 | **Dev/Build Only** (`caniuse-lite`) | Browserlist database used at Vite build time only |
| `Standard 'no charge' license` | 1 | **YES (`gsap@3.15.1`)** | **NON-OSI COMMERCIAL LICENSE — SEE REVIEW NOTE BELOW** |
| `UNKNOWN` (`package.json` omission) | 1 | **YES (`webgl-constants@1.1.1`)** | **Verified on disk (`node_modules/webgl-constants/LICENSE`) as MIT (2019 Tim van Scherpenzeel)** |

### Direct NPM Runtime Packages (`frontend/package.json`)
| Package | Constraint | Actual Lock/Installed | License | Ownership & Restriction |
| :--- | :--- | :--- | :--- | :--- |
| `react` | `^19.3.1` | `19.3.x` | `MIT` | Meta Platforms, Inc. |
| `react-dom` | `^19.3.1` | `19.3.x` | `MIT` | Meta Platforms, Inc. |
| `react-router-dom` | `^7.18.7` | `7.18.x` | `MIT` | Remix Software Inc. / Shopify |
| `three` | `^0.187.0` | `0.187.x` | `MIT` | Three.js Authors |
| `@react-three/fiber` | `^9.8.2` | `9.8.x` | `MIT` | Poimandres |
| `@react-three/drei` | `^10.7.9` | `10.7.x` | `MIT` | Poimandres |
| `axios` | `^1.21.1` | `1.21.x` | `MIT` | Matt Zabriskie / Axios Contributors |
| `lucide-react` | `^1.80.0` | `1.80.x` | `ISC` | Lucide Contributors |
| `gsap` | `^3.15.1` | `3.15.1` | `Standard 'no charge' license` | **Webflow / GreenSock** — Must verify commercial terms for multi-client / paid distribution |

---

## 3. Buyer Compliance Checklist for Dependencies
1. **Production Composer Install:** Always deploy with `composer install --no-dev --optimize-autoloader` so development dependencies do not enter production `vendor/`.
2. **Preserve Notices:** Include [`OPEN_SOURCE_NOTICES.md`](OPEN_SOURCE_NOTICES.md) when distributing compiled or source bundles.
3. **GSAP Verification:** Review `https://gsap.com/standard-license` relative to buyer's monetization model (e.g., internal enterprise deployment vs paid SaaS/multi-tenant rebranding).
4. **Nette License Election:** Elect **BSD-3-Clause** (not GPL) for `nette/schema` and `nette/utils` (standard Laravel distribution practice).
