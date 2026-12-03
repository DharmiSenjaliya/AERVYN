# AERVYN: ECHOES OF TIME — Buyer Support & Portal Guide

> **Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
> **Buyer Support Portal:** `/player/support` (available after authentication in the Player & Portal Navigation)

---

## 1. Submitting a Commercial Support Ticket

1. Log in to your AERVYN deployment and open **Support** (`/player/support`).
2. Fill out the **Submit Support Request** form:
   - **Subject:** Concise summary of the technical, deployment, API, or white-label question.
   - **Category:** Choose from `Installation`, `Deployment`, `Gameplay`, `Admin`, `API`, `Database`, `Performance`, `Security`, `White-label`, `Customization`, `Billing/Commercial`, `Documentation`, or `Other`.
   - **Priority:** Select `P0` (Critical Outage) through `P3` (Low / How-To).
   - **Company / Organization (Optional):** Your studio or licensee name.
   - **Description:** Include exact steps to reproduce, environment (`local`, `staging`, `production`), PHP/Node/MySQL version, and expected vs actual behavior.
   - **Safe Attachment (Optional):** Upload logs/screenshots/archives (`txt`, `log`, `json`, `png`, `jpg`, `jpeg`, `pdf`, `zip`, `csv` up to 5 MB). Executable scripts, SVG, and raw HTML files are rejected for security.

---

## 2. Tracking Progress, Replying & Reopening

- **Strict Account Isolation:** You can view and update only tickets created under your account. Internal engineering notes added by operators are strictly never exposed in buyer payloads.
- **Replies:** Open any ticket thread to add follow-up diagnostic details. When an operator posts a reply, you will also receive a portal notification.
- **Close / Reopen:** Mark a resolved ticket as `CLOSED` once verified, or click **Reopen Ticket** if the same issue recurs cleanly on the thread.
