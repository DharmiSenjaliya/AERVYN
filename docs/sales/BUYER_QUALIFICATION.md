# AERVYN: ECHOES OF TIME — Buyer Qualification & Scoring Guide

## 1. Ten Core Qualification Questions

Captured through `/#inquiry`, `/buyer-demo`, and admin discovery calls (`buyer_inquiries` schema without sensitive personal fields):

1. What type of organization are you? (`game_studio`, `publisher`, `white_label_buyer`, `licensing_buyer`, `dev_company`, `investor_partner`)
2. What commercial goal are you looking for? (`inquiry_type` & `interested_package`)
3. Do you require editable source code delivery? (`customization_scope.requirements_checklist`)
4. Do you require white-label branding configuration? (`white_label` flag / scope)
5. Do you require new custom feature or content development? (`customization_scope`)
6. Where do you intend to host/deploy? (`hosting_preference`: `vps`, `managed_hosting`, `private_infra`)
7. Do you require post-delivery deployment or maintenance support? (`customization_scope`)
8. What is your target launch or acquisition timeline? (`expected_timeline`)
9. What is your role in the decision process? (`decision_maker_status`: `decision_maker`, `evaluator`, `influencer`)
10. Are additional worlds, localization, or integrations required? (`project_requirements` + `customization_scope`)

---

## 2. Explainable Sales Qualification Score (0–100)

Computed transparently server-side via `BuyerInquiry::computeQualificationScore()` and labeled **Sales Qualification Score** (never presented as a revenue guarantee):

| Factor | Max Points | Basis |
|---|---:|---|
| **Business Relevance** | 20 | Organization name provided (+12) + recognized B2B buyer type (+8) |
| **Budget Indication** | 15 | Stated range `$25k+` (+15) / smaller or stated range (+10) / empty (0) |
| **Expected Timeline** | 15 | Immediate / 1–3 months (+15) / 3–6 months (+10) / exploratory (+5) |
| **Package Interest** | 15 | Source / White-Label / Commercial License / Custom (+15) / Customization or Technical (+10) |
| **Customization Clarity** | 15 | Structured checklist/scope categories (+15) or detailed requirements text (+9 / +4) |
| **Decision-Maker Status** | 10 | Decision Maker (+10) / Evaluator or Influencer (+6) |
| **Demo Engagement** | 10 | Valid linked demo session (`demo_session_id`) or completed demo stage (+10) / scheduled (+5) |
