"""Invoice events: booked, corrected, late (issue #126, ADR 0017).

Pure logic, no Home Assistant imports. Each run reads ``billing/transactions``
(already needed for the settlement) and ``billing/pending-invoices`` and
compares them with what the last run saw:

* ``invoice_booked``: a new invoice or credit row for a selected community;
* ``invoice_corrected``: a new correction row (rebill or reversal);
* ``invoice_overdue``: the portal lists a month with complete data as not
  invoiced, it is more than ``OVERDUE_AFTER_DAYS`` after the month's end,
  and a community that was billing before has no row for it. Once per
  community and month.

The first run only learns what is already booked, so an update or a fresh
install never replays old invoices. What is stored is value-free: a short
hash per booked row, and ``<slug>|<YYYY-MM>`` per late month announced.
"""

from __future__ import annotations

from calendar import monthrange
from collections.abc import Collection, Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import date
from hashlib import sha256
from typing import Final

from .models import PendingInvoice, Transaction
from .settlement import _KIND, _norm, billed_month

EVENT_BOOKED: Final = "invoice_booked"
EVENT_CORRECTED: Final = "invoice_corrected"
EVENT_OVERDUE: Final = "invoice_overdue"
EVENT_TYPES: Final = [EVENT_BOOKED, EVENT_CORRECTED, EVENT_OVERDUE]

# The communities invoiced a month between day 17 and 21 of the next month,
# the late ones after about two months. Waiting 25 days after the month's end
# calls a normal one on time and the late ones late.
OVERDUE_AFTER_DAYS: Final = 25
# Booked rows remembered (value-free hashes); the portal lists them all.
SEEN_LIMIT: Final = 1000


@dataclass(frozen=True, slots=True)
class InvoiceEvent:
    """One event for the event entity."""

    type: str
    community: str  # display name
    month: str  # YYYY-MM
    direction: str | None = None  # consumption | generation (booked rows)
    amount: float | None = None  # EUR, + paid to the member
    days_overdue: int | None = None

    def attributes(self) -> dict[str, str | float | int]:
        """Return the event data without empty values."""

        data: dict[str, str | float | int | None] = {
            "community": self.community,
            "month": self.month,
            "direction": self.direction,
            "amount": self.amount,
            "days_overdue": self.days_overdue,
        }
        return {k: v for k, v in data.items() if v is not None}


@dataclass(frozen=True, slots=True)
class Detection:
    """What a run found and the state to store for the next one."""

    events: tuple[InvoiceEvent, ...]
    seen: tuple[str, ...]
    notified: tuple[str, ...]


def _hash(*parts: object) -> str:
    return sha256("|".join(str(p) for p in parts).encode()).hexdigest()[:12]


def _month_text(year: int, month: int) -> str:
    return f"{year:04d}-{month:02d}"


def detect(
    transactions: Iterable[Transaction],
    names: Mapping[str, str],
    seen: Collection[str] | None,
    pending: Sequence[PendingInvoice] | None,
    notified: Collection[str],
    today: date,
) -> Detection:
    """Compare this run's rows with the stored state.

    ``names`` maps community slug to portal name. ``seen`` is None until the
    first run has learnt the booked rows (no events then); ``pending`` is None
    when that request was skipped (the late-invoice state is kept as it was).
    """

    by_name = {_norm(name): slug for slug, name in names.items() if name}
    rows: list[tuple[str, str, str, int, int, int]] = []  # hash, slug, kind, ...
    for tx in sorted(transactions, key=lambda t: t.date):
        slug = by_name.get(_norm(tx.community_name))
        parsed = billed_month(tx.description)
        if slug is None or parsed is None:
            continue  # other communities, deposits, fees
        kind, (year, month) = parsed
        cents = round(tx.amount * 100)
        key = _hash(slug, tx.date.isoformat(), kind, year, month, cents)
        rows.append((key, slug, kind, year, month, cents))

    known = set(seen or ())
    events: list[InvoiceEvent] = []
    fresh: list[str] = []
    for key, slug, kind, year, month, cents in rows:
        if key in known:
            continue
        known.add(key)
        fresh.append(key)
        if seen is None:
            continue
        direction = _KIND.get(kind)
        events.append(
            InvoiceEvent(
                type=EVENT_BOOKED if direction is not None else EVENT_CORRECTED,
                community=names[slug],
                month=_month_text(year, month),
                direction=direction.name.lower() if direction is not None else None,
                amount=cents / 100,
            )
        )
    stored = tuple([*(seen or ()), *fresh][-SEEN_LIMIT:])

    if pending is None:
        return Detection(tuple(events), stored, tuple(notified))

    # Invoiced months per community, and where each community started billing.
    billed = {
        (slug, (year, month)) for _, slug, kind, year, month, _ in rows if kind in _KIND
    }
    started: dict[str, tuple[int, int]] = {}
    for _, slug, kind, year, month, _ in rows:
        if kind in _KIND:
            started[slug] = min(started.get(slug, (year, month)), (year, month))
    late: set[str] = set()
    for item in pending:
        if not item.data_complete:
            continue
        month_end = date(item.year, item.month, monthrange(item.year, item.month)[1])
        days = (today - month_end).days
        if days <= OVERDUE_AFTER_DAYS:
            continue
        for slug in names:
            if slug not in started or (item.year, item.month) <= started[slug]:
                continue
            if (slug, (item.year, item.month)) in billed:
                continue
            marker = f"{slug}|{_month_text(item.year, item.month)}"
            late.add(marker)
            if marker not in notified:
                events.append(
                    InvoiceEvent(
                        type=EVENT_OVERDUE,
                        community=names[slug],
                        month=_month_text(item.year, item.month),
                        days_overdue=days,
                    )
                )
    return Detection(tuple(events), stored, tuple(sorted(late)))
