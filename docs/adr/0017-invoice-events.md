# 0017: Invoice events (booked, corrected, late)

- Status: accepted
- Date: 2026-12-18
- Amends: ADR 0002 (adds one GET path)
- Depends on: portal API shape, checked 2026-12-18 (`pending-invoices`: `pendingInvoices[]` with `yearMonth`, `isDataComplete`, a net `amount`; `transactions` as in ADR 0008)

## Context

- A member only learns that an invoice exists by opening the portal. The communities bill at different times: the energy community around the 17th to 21st of the next month, the citizen community sometimes months late (October 2026 was still open on 2026-12-18).
- The integration already reads `billing/transactions` every run (ADR 0008). A new row there *is* the invoice, with its amount, month, community and direction.
- Telegram, mobile push and mail are the member's choice: Home Assistant automations already cover them.

## Decision

- One **event entity** per entry on the service device (`event.<service>_invoice`) with the types `invoice_booked`, `invoice_corrected` and `invoice_overdue`. Attributes: `community`, `month` (`YYYY-MM`), `direction`, `amount` (EUR, + paid to the member) and `days_overdue`. The integration sends no notification itself.
- `invoice_booked` and `invoice_corrected`: a row of `billing/transactions` for a selected community that was not there before (energy rows are booked, `Energierechnungskorrektur` rows are corrected). Rows are recognised by a short hash of community, date, kind, month and amount.
- `invoice_overdue`: `billing/pending-invoices` lists a month with complete data, more than 25 days after its end, and a selected community that has billed an earlier month has no row for it. Once per community and month; the marker goes when the invoice arrives.
- The first run after an install or update only learns the existing rows, so no old invoice is announced (a month already late still is).
- **`GET billing/pending-invoices` joins the whitelist.** It is read-only and only used here; a change in its shape never fails or flags a run (the request is skipped). The month amounts are not stored or shown.
- Stored state is value-free: hashes of seen rows (at most 1000) and `<slug>|<YYYY-MM>` markers.

## Consequences

- Automations can trigger on the entity and send the message wherever the member wants it.
- "Late" is a heuristic from the member's own history: a community that never billed before is never called late.
- A rebill that changes an amount shows as a new row (corrected or booked), because the amount is part of the hash.
