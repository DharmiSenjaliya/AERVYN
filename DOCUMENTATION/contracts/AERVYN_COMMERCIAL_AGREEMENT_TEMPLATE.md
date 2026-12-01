# AERVYN: ECHOES OF TIME — COMMERCIAL SALE & LICENSING AGREEMENT (DISCUSSION DRAFT)

> **IMPORTANT LEGAL NOTICE:**  
> **THIS DOCUMENT IS A COMMERCIAL DISCUSSION DRAFT TEMPLATE ONLY. IT DOES NOT CONSTITUTE LEGAL ADVICE AND IS NOT A LEGALLY VALIDATED CONTRACT.**  
> **BOTH SELLER AND BUYER MUST HAVE THIS TEMPLATE REVIEWED, CUSTOMIZED, AND APPROVED BY A QUALIFIED LAWYER IN THE APPLICABLE JURISDICTION PRIOR TO EXECUTION.**

---

## 1. Parties & Seller / Buyer Details
This Commercial Agreement ("**Agreement**") is entered into as of `[EFFECTIVE DATE]` ("**Effective Date**") by and between:

- **Seller:** `[SELLER LEGAL NAME / STUDIO ENTITY]`, located at `[SELLER REGISTERED ADDRESS]`, represented by `[AUTHORIZED SIGNATORY, TITLE]`, Email: `[SELLER EMAIL]`.
- **Buyer:** `[BUYER LEGAL NAME / COMPANY]`, located at `[BUYER REGISTERED ADDRESS]`, Registration/Tax ID: `[BUYER COMPANY REG NO.]`, represented by `[BUYER SIGNATORY, TITLE]`, Email: `[BUYER EMAIL]`.

---

## 2. Product Identification & Version
- **Official Product Title:** **AERVYN: ECHOES OF TIME**
- **Official Tagline:** *CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.*
- **Software Version Covered:** Version `[1.1.2]` (Release Package Reference: `[PACKAGE CHECKSUM / RELEASE TAG]`)
- **Architecture:** Laravel 12 + PHP 8.2+ + MySQL 8.0+ Backend REST API & React 19 + Vite 8 + Three.js / React Three Fiber + Web Audio Frontend Application.

---

## 3. Selected Commercial Licensing Model *(Select & Initial ONLY ONE)*
- `[ ]` **Option A — Full Source-Code Ownership Transfer** *(IP Assignment + Exclusive Ownership of Seller Original Code/Assets per Section 5A)*
- `[ ]` **Option B — Non-Exclusive Commercial License** *(License to Use, Modify for Deployment & Operate; Seller Retains Copyright)*
- `[ ]` **Option C — Exclusive Commercial License** *(Exclusive Commercial Exploitation Right Within Territory/Term; Seller Retains Title Unless Upgraded)*
- `[ ]` **Option D — White-Label Commercial License** *(Permitted Branding Replacement Only; No Source Redistribution; Seller Retains Core Code IP)*
- `[ ]` **Option E — Custom Negotiated Arrangement** *(Governed by Attached Schedule 1)*

**Permitted Deployment Count:** `[1 / N / Unlimited per Schedule]`  
**Territory / Channels:** `[Worldwide Web / Specified Territory]`  
**Term:** `[Perpetual / Fixed Term of X Years]`

---

## 4. Deliverables
Upon satisfaction of agreed payment milestones, Seller shall deliver to Buyer via agreed transfer method (`[Private Git / Signed Archive / Handover Portal]`):
1. Clean source/distribution archive matching Option selected in Section 3 (excluding Seller `.env` secrets, local logs, user databases, `node_modules/`, and `vendor/`).
2. Database migrations (`26` Laravel schema migrations covering game, auth, social, analytics, live-ops, and commercial licensing modules) and non-PII content seeders.
3. Configuration templates (`backend/.env.example`, `frontend/.env.example`), Nginx/Apache/Systemd/Supervisor deployment templates, and operational shell/batch scripts.
4. Complete technical, operational, third-party dependency, asset ownership, and buyer handover documentation bundle (`DOCUMENTATION/` & Buyer Handover PDFs).

---

## 5. Intellectual Property Ownership vs. License Grant (Critical Distinction)

### 5A. If Option A (Full Source-Code Ownership Transfer) is Selected:
Subject strictly to full payment of the Total Purchase Price and excluding Third-Party Components (Section 6), Seller hereby irrevocably assigns to Buyer all worldwide right, title, and interest (including copyright) in the **Seller-Authored Original Codebase, Original Artwork (`aervyn-logo.png` if included in Schedule), Custom Shaders, Audio Synthesis Code, and Documentation** created solely by Seller for AERVYN. Following Assignment, Seller shall retain no right to resell Seller-authored custom assets covered by the assignment unless expressly reserved in Schedule 1.

### 5B. If Option B, C, D, or E (Commercial License Without Ownership Transfer) is Selected:
**No transfer of copyright or underlying IP ownership occurs.** Seller grants Buyer a limited commercial license strictly in accordance with the Option checked in Section 3. All title and copyrights in **AERVYN: ECHOES OF TIME**, its architecture, and the official AERVYN trademarks remain the exclusive property of Seller.

---

## 6. Third-Party Asset & Dependency Restrictions
Buyer expressly acknowledges that **AERVYN** bundles or depends upon third-party software governed by external licenses documented in `THIRD_PARTY_ASSET_LICENSE_AUDIT.md`, `DEPENDENCY_LICENSE_MANIFEST.md`, and `OPEN_SOURCE_NOTICES.md`:
- **Open-Source Frameworks & Libraries:** Laravel, Sanctum, React, Three.js, React Three Fiber, Drei, Axios, Lucide Icons (`MIT`, `ISC`, `BSD-3-Clause`, `BSD-2-Clause`, `Apache-2.0`, `0BSD`). Seller does not claim copyright over open-source packages; Buyer inherits rights subject to preserving required license notices.
- **GSAP (`gsap@^3.15.1`):** Subject to Webflow/GreenSock's Standard License (`https://gsap.com/standard-license`). Buyer is solely responsible for verifying compliance with GSAP's licensing terms for Buyer's planned distribution or paid multi-user monetization.
- **Excluded Scaffold Leftovers:** Unused starter template files (`favicon.svg`, `icons.svg`, `react.svg`, `vite.svg`, `hero.png`) remain property of their respective authors/projects and are excluded from Seller IP warranties.

---

## 7. Permitted Modifications
- **Under Options A, B, C:** Buyer may modify source code, configure worlds/missions/Live Ops, and customize branding for permitted deployments.
- **Under Option D (White-Label):** Buyer may customize visual branding solely via `/admin/branding` and configuration settings; source modification or reverse engineering outside permitted configuration requires written upgrade.

---

## 8. Redistribution & Resale Restrictions
- Unless Option A (Full Ownership Transfer) is executed or explicit written resale rights appear in Schedule 1, Buyer **shall NOT** resell, sublicense, distribute, publish as open source, or transfer standalone AERVYN source code, database dumps, or clone templates to third parties.

---

## 9. Exclusivity *(If Applicable)*
Exclusivity applies **ONLY** if Option A or Option C is selected and paid in full. Under Option C, exclusivity is limited strictly to `[TERRITORY / MARKET / DURATION]` as specified in Schedule 1.

---

## 10. Payment & Delivery Milestones
- **Total Fee:** `[CURRENCY & AMOUNT]`
- **Milestone 1 (`[X]%` Deposit / `[AMOUNT]`):** Due upon signing; initiates clean package preparation and staging access.
- **Milestone 2 (`[Y]%` Handover / `[AMOUNT]`):** Due upon clean package delivery to Buyer repository/storage.
- **Milestone 3 (`[Z]%` Final Acceptance / `[AMOUNT]`):** Due upon Buyer signature of `AERVYN_BUYER_HANDOVER_CHECKLIST.pdf` or expiration of the Acceptance Period (whichever occurs first).

---

## 11. Acceptance & Verification Period
Buyer shall have `[10 / 14]` business days following package delivery ("**Acceptance Period**") to inspect source completeness, execute clean installation per `AERVYN_INSTALLATION_GUIDE.pdf`, and notify Seller in writing of any reproducible blocking defects preventing core operation against the documented feature set. Failure to deliver specific written notice within the Acceptance Period constitutes acceptance.

---

## 12. Support & Maintenance Terms
- **Included Handover Support:** Up to `[X]` hours of remote technical Q&A/installation onboarding during the `[14 / 30]`-day post-delivery window.
- **Excluded Services:** Ongoing hosting, DevOps monitoring, third-party SaaS fees, OS upgrades, browser WebGL policy changes, custom gameplay expansion, or bespoke integrations unless covered under a separate written maintenance agreement.

---

## 13. Warranty Limitations & Disclaimer
Software is delivered verified against Seller's documented test suite on local reference hardware (`PHP 8.2+`, `MySQL 8.0+`, `Node.js/Vite`, modern WebGL 2.0 desktop/mobile browsers). **EXCEPT FOR EXPRESS WARRANTIES IN THIS AGREEMENT, SELLER DISCLAIMS ALL IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR UNINTERRUPTED OPERATION.** Unlimited concurrent capacity, console certification, and physical thermal performance across all end-user mobile devices are not warranted unless separately tested and signed.

---

## 14. Confidentiality
Both parties agree to keep pricing, private Buyer/Seller contact data, security findings, source access credentials, and internal commercial terms confidential for `[3]` years following termination or handover, except as required by law.

---

## 15. Termination
If Buyer materially breaches payment obligations or violates source redistribution limits without cure within `[15]` business days of written notice, Seller may terminate active license rights (excluding fully paid and closed Model 1 IP transfers). Upon license termination (Models B–D), Buyer must cease commercial distribution and delete unpaid licensed copies.

---

## 16. Dispute Resolution & Applicable Jurisdiction
This Agreement shall be governed by and construed under the laws of `[APPLICABLE COUNTRY / STATE / JURISDICTION]`. Any unresolved dispute following `[15]` days of good-faith executive negotiation shall be submitted exclusively to `[COURTS OR ARBITRATION BODY IN JURISDICTION]`.

---

## 17. Signatures *(Review With Qualified Legal Counsel Before Signing)*

| **For Seller** | **For Buyer** |
| :--- | :--- |
| Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |
| Name: `[SELLER SIGNATORY NAME]` | Name: `[BUYER SIGNATORY NAME]` |
| Title: `[TITLE]` | Title: `[TITLE]` |
| Date: `[DATE]` | Date: `[DATE]` |
