"""Invoice events (issue #126, ADR 0017): detection and the model."""

from __future__ import annotations

from datetime import date
from typing import Any
from unittest.mock import AsyncMock, patch

from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.dispatcher import async_dispatcher_connect
import pytest

from custom_components.eg_austria.coordinator import RunRequest
from custom_components.eg_austria.exceptions import SchemaError
from custom_components.eg_austria.importer import RunStatus, RunType
from custom_components.eg_austria.models import (
    PendingInvoice,
    parse_pending_invoices,
    parse_transactions,
)
from custom_components.eg_austria.notifications import (
    EVENT_BOOKED,
    EVENT_CORRECTED,
    EVENT_OVERDUE,
    detect,
)

from .test_coordinator import NOW, make

NAMES = {"beg": "Example BEG", "eeg": "Example EEG"}


def _raw(when: str, amount: float, text: str, community: str) -> dict[str, Any]:
    """One raw transaction row."""

    return {
        "date": f"{when}T00:00:00.000Z",
        "amount": amount,
        "description": text,
        "energyCommunityShortName": community,
    }


def rows(*items: tuple[str, float, str, str]) -> Any:
    """(date, amount, description, community) as parsed transactions."""

    return parse_transactions(
        [
            {
                "date": f"{when}T00:00:00.000Z",
                "amount": amount,
                "description": text,
                "energyCommunityShortName": community,
            }
            for when, amount, text, community in items
        ]
    )


OCT_BEG = ("2026-11-17", 1.5, "Einspeisevergütung Oktober 2026", "Example BEG")
OCT_EEG = ("2026-11-17", 0.4, "Strombezug Oktober 2026", "Example EEG")
NOV_BEG = ("2026-12-17", 2.92, "Einspeisevergütung November 2026", "Example BEG")


def test_first_run_learns_without_events() -> None:
    """Old invoices are never announced after an install or update."""

    found = detect(rows(OCT_BEG, OCT_EEG), NAMES, None, None, [], date(2026, 12, 1))
    assert found.events == ()
    assert len(found.seen) == 2


def test_new_invoice_is_announced_once() -> None:
    """A new row gives one event, and none on the next run."""

    before = detect(rows(OCT_BEG), NAMES, None, None, [], date(2026, 12, 1))
    after = detect(
        rows(OCT_BEG, NOV_BEG), NAMES, before.seen, None, [], date(2026, 12, 18)
    )
    assert [e.type for e in after.events] == [EVENT_BOOKED]
    event = after.events[0]
    assert event.attributes() == {
        "community": "Example BEG",
        "month": "2026-11",
        "direction": "generation",
        "amount": 2.92,
    }
    again = detect(
        rows(OCT_BEG, NOV_BEG), NAMES, after.seen, None, [], date(2026, 12, 19)
    )
    assert again.events == ()


def test_correction_row_is_a_corrected_event() -> None:
    """A correction row is a corrected event without a direction."""

    corr = ("2026-12-20", -0.3, "Energierechnungskorrektur Oktober 2026", "Example BEG")
    before = detect(rows(OCT_BEG), NAMES, None, None, [], date(2026, 12, 1))
    after = detect(
        rows(OCT_BEG, corr), NAMES, before.seen, None, [], date(2026, 12, 21)
    )
    assert [e.type for e in after.events] == [EVENT_CORRECTED]
    assert after.events[0].amount == -0.3
    assert "direction" not in after.events[0].attributes()


def test_other_communities_and_rows_are_ignored() -> None:
    """Rows of other communities and non-energy rows give no event."""

    other = ("2026-12-17", 9.0, "Einspeisevergütung November 2026", "Somebody else")
    fee = ("2026-12-17", -5.0, "Mitgliedsbeitrag 2026", "Example BEG")
    before = detect(rows(OCT_BEG), NAMES, None, None, [], date(2026, 12, 1))
    after = detect(
        rows(OCT_BEG, other, fee), NAMES, before.seen, None, [], date(2026, 12, 18)
    )
    assert after.events == ()


def pending(*months: tuple[int, int, bool]) -> list[PendingInvoice]:
    """Pending invoices from (year, month, data complete)."""

    return [PendingInvoice(y, m, ok) for y, m, ok in months]


def test_overdue_after_the_grace_period_once() -> None:
    """Oct is billed by EEG only; BEG started billing earlier and is late."""

    sep_beg = ("2026-10-20", 1.0, "Einspeisevergütung September 2026", "Example BEG")
    base = detect(rows(sep_beg, OCT_EEG), NAMES, None, None, [], date(2026, 11, 20))
    # 25 days after the end of October: not yet.
    early = detect(
        rows(sep_beg, OCT_EEG),
        NAMES,
        base.seen,
        pending((2026, 10, True)),
        [],
        date(2026, 11, 25),
    )
    assert early.events == ()
    late = detect(
        rows(sep_beg, OCT_EEG),
        NAMES,
        base.seen,
        pending((2026, 10, True)),
        [],
        date(2026, 12, 18),
    )
    assert [(e.type, e.community, e.month) for e in late.events] == [
        (EVENT_OVERDUE, "Example BEG", "2026-10")
    ]
    assert late.events[0].days_overdue == 48
    assert late.notified == ("beg|2026-10",)
    # Announced once: the next run has the marker.
    next_run = detect(
        rows(sep_beg, OCT_EEG),
        NAMES,
        late.seen,
        pending((2026, 10, True)),
        list(late.notified),
        date(2026, 12, 19),
    )
    assert next_run.events == ()
    assert next_run.notified == ("beg|2026-10",)


def test_overdue_needs_complete_data_and_earlier_billing() -> None:
    """Incomplete data or a month before the first invoice is not late."""

    sep_beg = ("2026-10-20", 1.0, "Einspeisevergütung September 2026", "Example BEG")
    base = detect(rows(sep_beg), NAMES, None, None, [], date(2026, 11, 20))
    incomplete = detect(
        rows(sep_beg),
        NAMES,
        base.seen,
        pending((2026, 10, False)),
        [],
        date(2026, 12, 18),
    )
    assert incomplete.events == ()
    # EEG never billed: a month before its first invoice (or no invoice at
    # all) is no reason to call it late.
    assert all(e.community != "Example EEG" for e in incomplete.events)
    older = detect(
        rows(sep_beg),
        NAMES,
        base.seen,
        pending((2026, 8, True)),
        [],
        date(2026, 12, 18),
    )
    assert older.events == ()


def test_paid_month_drops_its_marker() -> None:
    """A late month that gets its invoice is booked and its marker goes."""

    sep_beg = ("2026-10-20", 1.0, "Einspeisevergütung September 2026", "Example BEG")
    oct_beg = ("2026-12-20", 1.0, "Einspeisevergütung Oktober 2026", "Example BEG")
    base = detect(rows(sep_beg), NAMES, None, None, [], date(2026, 11, 20))
    done = detect(
        rows(sep_beg, oct_beg),
        NAMES,
        base.seen,
        pending((2026, 10, True)),
        ["beg|2026-10"],
        date(2026, 12, 21),
    )
    assert [e.type for e in done.events] == [EVENT_BOOKED]
    assert done.notified == ()


def test_skipped_pending_request_keeps_markers() -> None:
    """Without the pending request the late markers stay as they were."""

    base = detect(rows(OCT_BEG), NAMES, None, None, [], date(2026, 12, 1))
    kept = detect(
        rows(OCT_BEG), NAMES, base.seen, None, ["beg|2026-10"], date(2026, 12, 18)
    )
    assert kept.notified == ("beg|2026-10",)


def test_parse_pending_invoices() -> None:
    """The months not invoiced yet are read with their completeness."""

    raw = {
        "pendingInvoices": [
            {
                "yearMonth": "2026-10",
                "localMonthName": "Oktober",
                "year": 2026,
                "type": "x",
                "amount": -0.76,
                "isSufficient": True,
                "isDataComplete": True,
            }
        ],
        "totalAmount": -0.76,
    }
    assert parse_pending_invoices(raw) == [PendingInvoice(2026, 10, True)]
    assert parse_pending_invoices({"pendingInvoices": []}) == []


@pytest.mark.parametrize(
    "raw",
    [
        [],
        {"items": []},
        {"pendingInvoices": [{"yearMonth": "2026-13", "isDataComplete": True}]},
        {"pendingInvoices": [{"yearMonth": "2026-10", "isDataComplete": "yes"}]},
    ],
)
def test_parse_pending_invoices_checks_shape(raw: Any) -> None:
    """A wrong shape raises a schema error."""

    with pytest.raises(SchemaError):
        parse_pending_invoices(raw)


@pytest.fixture
async def env(
    hass: HomeAssistant, recorder_mock: Any, freezer: FrozenDateTimeFactory
) -> FrozenDateTimeFactory:
    """Frozen time in Vienna with a recorder."""

    freezer.move_to(NOW)
    await hass.config.async_set_time_zone("Europe/Vienna")
    return freezer


@pytest.fixture(autouse=True)
def mock_recorder_before_hass(async_test_recorder: Any) -> None:
    """Set up the recorder database before ``hass`` (see test_statistics.py)."""


async def test_run_sends_the_event_once(hass: HomeAssistant, env: Any) -> None:
    """The first run learns, a later new invoice is sent, a repeat is not."""

    coordinator, _, client = make(hass, options={"daily_window_days": 7})
    got: list[Any] = []
    async_dispatcher_connect(hass, coordinator.invoice_signal, got.append)
    client.transactions_raw = [
        _raw("2026-05-17", 1.5, "Einspeisevergütung April 2026", "Example BEG")
    ]
    with patch(
        "custom_components.eg_austria.importer.async_import_window",
        AsyncMock(return_value={}),
    ):
        first = await coordinator.async_run(RunRequest(RunType.DAILY))
        assert first is not None
        assert first.status is RunStatus.OK
        await hass.async_block_till_done()
        assert got == []
        assert coordinator.state.seen_invoices

        client.transactions_raw = [
            _raw("2026-06-08", 2.0, "Einspeisevergütung Mai 2026", "Example BEG"),
            *client.transactions_raw,
        ]
        await coordinator.async_run(RunRequest(RunType.DAILY))
        await hass.async_block_till_done()
        assert [(e.type, e.month, e.amount) for e in got] == [
            (EVENT_BOOKED, "2026-05", 2.0)
        ]
        await coordinator.async_run(RunRequest(RunType.DAILY))
        await hass.async_block_till_done()
        assert len(got) == 1


async def test_pending_invoices_failure_does_not_fail_the_run(
    hass: HomeAssistant, env: Any
) -> None:
    """A changed pending-invoices response only skips the late-invoice check."""

    coordinator, _, client = make(hass, options={"daily_window_days": 7})
    client.pending_raw = {"unexpected": True}
    with patch(
        "custom_components.eg_austria.importer.async_import_window",
        AsyncMock(return_value={}),
    ):
        summary = await coordinator.async_run(RunRequest(RunType.DAILY))
    assert summary is not None
    assert summary.status is RunStatus.OK
