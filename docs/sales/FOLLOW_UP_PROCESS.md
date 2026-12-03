# AERVYN: ECHOES OF TIME — Sales Follow-Up & Pipeline Process

## Pipeline Stages
`NEW` &rarr; `CONTACTED` &rarr; `QUALIFIED` &rarr; `DEMO SCHEDULED` &rarr; `DEMO COMPLETED` &rarr; `PROPOSAL SENT` &rarr; `NEGOTIATION` &rarr; `WON` / `LOST` / `ON HOLD` / `ARCHIVED`

*(Leads are never marked `WON` automatically upon inquiry submission.)*

---

## Follow-Up Tracking Fields (`/admin/inquiries`)
- **Next Contact Date (`follow_up_date`):** Scheduled outreach date counted in Active Follow-ups KPI.
- **Last Contact Timestamp (`last_contacted_at`):** Updated automatically on outreach/pipeline progression.
- **Follow-Up Plan (`follow_up_notes`):** Concrete action items for engineering or commercial review.
- **Milestone Dates:** `demo_scheduled_at`, `proposal_sent_at`, and `decision_date`.
- **Activity History (`status_history`):** Immutable audit trail of status transitions and admin owner (`assigned_admin_id`).

*Compliance Note:* Automated marketing emails are not sent; all buyer follow-ups occur manually through recorded consent channels (`email`, `video_call`, `phone`).

## Post-WON Commercial Handover Flow
`Commercial Agreement` &rarr; `Payment / Contract Confirmation` &rarr; `Clean Package Preparation` &rarr; `Buyer Installation` &rarr; `Acceptance Testing` &rarr; `Final Handover` &rarr; `Contracted Support`
