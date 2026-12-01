# AERVYN: ECHOES OF TIME — Admin Support Workflow (`v1.1.0`)

**Modules:** `/admin/feedback` (`AdminFeedbackController`) & `/admin/inquiries` (`AdminInquiryController`)

---

## 1. Feedback & Bug Ticket Triage (`/admin/feedback`)
1. Filter incoming tickets by `Status` (`new`, `under_review`, `in_progress`, `resolved`, `closed`, `duplicate`, `rejected`), `Category`, `Priority` (`critical`, `high`, `medium`, `low`), or keyword search.
2. Inspect reporter category, description, and sanitized `device_info`.
3. Update ticket `status`, assign `priority`, link related tracking code in `known_bug_ref` (e.g., `BUG-24`), and record non-sensitive investigation notes.
4. Every triage update records an entry in `admin_activity_logs` (`update_feedback`).

## 2. B2B Buyer Lead Management (`/admin/inquiries`)
- Track commercial inquiries across stages: `new` -> `contacted` -> `discussion` -> `demo_sent` -> `negotiation` -> `won` / `lost`.
- Each CRM save automatically records `assigned_admin_id`, updates `last_contacted_at` when outreach begins, appends a JSON audit entry in `status_history`, and emits `BUYER_LEAD_UPDATED` to `admin_activity_logs`.
- Export leads safely to CSV via `/admin/inquiries` (`EXPORT_BUYER_LEADS`).
