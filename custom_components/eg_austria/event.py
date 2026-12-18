"""The invoice event entity (issue #126, ADR 0017).

One event entity per entry on the service device. Automations trigger on it
(state change, or the ``event_type`` attribute) and read the community, month,
direction and amount from its attributes. Nothing is stored here: the
coordinator decides what is new and sends it.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from homeassistant.components.event import EventEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.loader import async_get_integration

from .const import DOMAIN
from .notifications import EVENT_TYPES, InvoiceEvent
from .sensor import _device_info

if TYPE_CHECKING:
    from .coordinator import EgAustriaConfigEntry, EgAustriaCoordinator

# Updated by the coordinator; no parallel limit needed.
PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant,
    entry: EgAustriaConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the invoice event entity of an entry."""

    integration = await async_get_integration(hass, DOMAIN)
    sw_version = str(integration.version) if integration.version else None
    async_add_entities([EgInvoiceEvent(entry.runtime_data, sw_version)])


class EgInvoiceEvent(EventEntity):
    """Invoice booked, corrected or late."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_translation_key = "invoice"
    _attr_event_types = EVENT_TYPES

    def __init__(
        self, coordinator: EgAustriaCoordinator, sw_version: str | None = None
    ) -> None:
        """Attach to the entry's service device."""

        self.coordinator = coordinator
        entry = coordinator.config_entry
        self._attr_unique_id = f"{entry.entry_id}_invoice"
        self._attr_device_info = _device_info(entry, sw_version)

    async def async_added_to_hass(self) -> None:
        """Follow the coordinator's invoice signal."""

        await super().async_added_to_hass()
        self.async_on_remove(
            async_dispatcher_connect(
                self.hass, self.coordinator.invoice_signal, self._handle
            )
        )

    @callback
    def _handle(self, event: InvoiceEvent) -> None:
        self._trigger_event(event.type, event.attributes())
        self.async_write_ha_state()
