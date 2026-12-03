# AERVYN: ECHOES OF TIME — Commercial Proposal & Estimate Process

Handled directly inside Admin Panel (`/admin/inquiries` &rarr; **Proposals & Estimates** tab) backed by `/api/admin/proposals`.

---

## 1. Preparing a Proposal Draft
1. Click **Proposal** on any qualified lead row (or **New Proposal Draft**).
2. Confirm buyer company, contact, email, `package_tier` (`core_source`, `commercial_license`, `white_label`, `custom_development`), and `license_model`.
3. Fill in the **Configurable Commercial Estimate Components** (`base_package`, `white_label`, `customization`, `deployment`, `support`, `maintenance`) with actual negotiated amounts—zero hardcoded or fabricated market pricing.
4. Complete the 6 **Scope Separation** buckets (*Included*, *Configuration*, *Customization*, *Third-Party Integration*, *New Content*, *Post-Delivery Support*) to prevent accidental scope creep.
5. Every saved proposal includes the non-binding clause:
   > *"Commercial terms are subject to final agreement between the parties."*

## 2. Proposal Status Workflow
Tracked states: `draft` &rarr; `sent` &rarr; `viewed` &rarr; `negotiation` &rarr; `accepted` / `rejected` / `expired`.
- Marking `sent` sets `sent_at` automatically and transitions eligible linked leads to `proposal_sent`.
- `viewed` is only updated manually by admins when confirmation exists (never auto-claimed).
- Every creation, edit, and status change is recorded in `admin_activity_logs`.
