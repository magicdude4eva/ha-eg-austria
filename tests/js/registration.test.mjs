// Strategy registration in the browser (#52, #61), with stand-ins for
// `customElements` and `window`. Own file: node runs each test file in its
// own process, so the module is loaded fresh with these globals.

import assert from "node:assert/strict";
import { test } from "node:test";

const defined = new Map();
globalThis.HTMLElement = class {};
globalThis.customElements = {
  get: (tag) => defined.get(tag),
  define: (tag, cls) => defined.set(tag, cls),
};
globalThis.window = globalThis;

await import("../../custom_components/eg_austria/frontend/eg-austria-dashboard.js");

test("registers the element and the Add dashboard entry", () => {
  const cls = defined.get("ll-strategy-dashboard-eg-austria");
  assert.equal(typeof cls.generate, "function");
  assert.deepEqual(
    window.customStrategies.map((s) => [s.type, s.strategyType]),
    [["eg-austria", "dashboard"]]
  );
  for (const tag of [
    "eg-austria-overview-card",
    "eg-austria-community-card",
    "eg-austria-status-card",
    "eg-austria-row-card",
    "eg-austria-chart-card",
    "eg-austria-period-card",
  ]) {
    assert.equal(typeof defined.get(tag).prototype.setConfig, "function", tag);
  }
  // The old period card only says that it was replaced (#121).
  const Old = defined.get("eg-austria-period-card");
  const old = new Old();
  old.attachShadow = function () {
    this.shadowRoot = { innerHTML: "" };
  };
  old.setConfig({ donuts: [] });
  old.hass = { locale: { language: "de" } };
  assert.match(old.shadowRoot.innerHTML, /Übersichtskarte ersetzt/);
});

test("row card: one child per card, configured, hass passed on, two per row in CSS", () => {
  const made = [];
  globalThis.document = {
    createElement: (tag) => {
      const el = { tag, setConfig(c) { this.config = c; } };
      made.push(el);
      return el;
    },
  };
  const grid = { children: [], appendChild(el) { this.children.push(el); } };
  const Row = defined.get("eg-austria-row-card");
  const row = new Row();
  row.attachShadow = function () {
    let html = "";
    this.shadowRoot = {
      get innerHTML() { return html; },
      set innerHTML(v) { html = v; },
      querySelector: () => grid,
    };
  };
  row.hass = { early: true };
  row.setConfig({ cards: [{ type: "custom:eg-austria-community-card", name: "A" }, { type: "custom:eg-austria-community-card", name: "B" }] });
  assert.deepEqual(made.map((e) => [e.tag, e.config.name, e.hass.early]), [
    ["eg-austria-community-card", "A", true],
    ["eg-austria-community-card", "B", true],
  ]);
  assert.equal(grid.children.length, 2);
  const later = { later: true };
  row.hass = later;
  assert.ok(made.every((e) => e.hass === later));
  assert.match(row.shadowRoot.innerHTML, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(row.shadowRoot.innerHTML, /@container \(max-width:640px\)/);
  assert.equal(row.getCardSize(), 2);
  delete globalThis.document;
});

test("row card: with HA's card helpers, core cards too, and a rebuild swaps the child", async () => {
  const listeners = [];
  const make = (config) => ({
    config,
    addEventListener: (name, fn) => listeners.push([name, fn]),
    replaceWith(next) { this.replacedBy = next; },
  });
  globalThis.window = { loadCardHelpers: async () => ({ createCardElement: make }) };
  const grid = { children: [], appendChild(el) { this.children.push(el); } };
  const Row = defined.get("eg-austria-row-card");
  const row = new Row();
  row.attachShadow = function () {
    this.shadowRoot = { innerHTML: "", querySelector: () => grid };
  };
  row.hass = { h: 1 };
  await row.setConfig({ cards: [{ type: "statistics-graph", title: "A" }] });
  assert.equal(grid.children.length, 1);
  const [first] = grid.children;
  assert.deepEqual([first.config.type, first.hass.h], ["statistics-graph", 1]);
  const [[name, rebuild]] = listeners;
  assert.equal(name, "ll-rebuild");
  rebuild({ stopPropagation() {} });
  assert.ok(first.replacedBy && first.replacedBy !== first);
  assert.equal(first.replacedBy.hass.h, 1);
  delete globalThis.window;
});

test("row card: a rejected card helper falls back to plain elements", async () => {
  const made = [];
  globalThis.document = {
    createElement: (tag) => {
      const el = { tag, setConfig(c) { this.config = c; } };
      made.push(el);
      return el;
    },
  };
  globalThis.window = {
    loadCardHelpers: async () => {
      throw new Error("helper broke");
    },
  };
  const grid = { children: [], appendChild(el) { this.children.push(el); } };
  const Row = defined.get("eg-austria-row-card");
  const row = new Row();
  row.attachShadow = function () {
    this.shadowRoot = { innerHTML: "", querySelector: () => grid };
  };
  row.hass = { h: 1 };
  await row.setConfig({ cards: [{ type: "custom:eg-austria-community-card", name: "A" }] });
  assert.equal(grid.children.length, 1);
  assert.deepEqual([made[0].tag, made[0].config.name], [
    "eg-austria-community-card",
    "A",
  ]);
  delete globalThis.document;
  delete globalThis.window;
});

test("getCreateSuggestions pre-fills title and icon", async () => {
  const cls = defined.get("ll-strategy-dashboard-eg-austria");
  assert.deepEqual(await cls.getCreateSuggestions({ locale: { language: "de" } }), {
    title: "Energiegemeinschaft",
    icon: "mdi:home-group",
  });
});
