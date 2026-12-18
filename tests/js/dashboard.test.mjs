// Dashboard strategy (#52, #61): `node --test "tests/js/*.test.mjs"` (Node 22+).
// Synthetic entry data only.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildDashboard,
  buildView,
  collectionKey,
  createSuggestions,
  generate,
  seedDefaultPeriod,
} from "../../custom_components/eg_austria/frontend/eg-austria-dashboard.js";

// Core cards plus the cards this script defines.
const KNOWN_CARDS = new Set([
  "energy-date-selection",
  "custom:eg-austria-status-card",
  "heading",
  "markdown",
  "statistics-graph",
  "custom:eg-austria-overview-card",
  "custom:eg-austria-community-card",
  "custom:eg-austria-row-card",
  "custom:eg-austria-chart-card",
  "custom:eg-austria-day-card",
  "custom:eg-austria-trend-card",
]);

const S = (q) => `eg_austria:home_${q}`;
const COMPLETE = "sensor.eg_austria_home_data_complete_until";

const entry = (overrides = {}) => ({
  entry_id: "entry1",
  title: "EG Austria Home",
  site: "home",
  communities: [
    { slug: "beg", name: "Example BEG" },
    { slug: "eeg", name: "Example EEG" },
  ],
  statistics: Object.fromEntries(
    [
      "consumption",
      "generation",
      "consumption_from_community",
      "generation_to_community",
      "consumption_from_supplier",
      "generation_to_surplus",
    ].map((q) => [q, S(q)])
  ),
  community_statistics: {
    beg: {
      consumption_from_community: S("beg_consumption_from_community"),
      generation_to_community: S("beg_generation_to_community"),
    },
    eeg: { generation_to_community: S("eeg_generation_to_community") },
  },
  sources: { feed_in: null, grid_consumption: null, pv: null },
  entities: {
    data_complete_until: COMPLETE,
    meter_data_until: "sensor.eg_austria_home_meter_data_until",
    last_run_status: "sensor.eg_austria_home_last_run_status",
    last_import: "sensor.eg_austria_home_last_import",
    token_expires: "sensor.eg_austria_home_token_expires",
  },
  ...overrides,
});

const hass = (language, complete = "2026-11-06") => ({
  locale: { language },
  states: { [COMPLETE]: { state: complete } },
});
const EN = hass("en");
const DE = hass("de-AT");

const cards = (view) =>
  view.sections.flatMap((s) => s.cards).flatMap((c) => (c.cards ? [c, ...c.cards] : [c]));
// The community cards, inside the row card that follows the overview card.
const communityOf = (view) => view.sections[0].cards[4].cards;
// Every chart is our own chart card now (#121).
const graphs = (view) => cards(view).filter((c) => c.type === "custom:eg-austria-chart-card");
const titles = (view) => graphs(view).map((c) => c.title);
const headings = (view) =>
  view.sections.map((s) => (s.cards[0].type === "heading" ? s.cards[0].heading : null));

const COLLECTION = "energy_eg_austria_home_dashboard";

test("known cards only, sections view per entry", () => {
  const view = buildView(entry(), EN);
  assert.equal(view.type, "sections");
  assert.equal(view.path, "home");
  assert.equal(view.title, "EG Austria Home");
  assert.equal(view.max_columns, 4);
  for (const card of cards(view)) {
    assert.ok(KNOWN_CARDS.has(card.type), card.type);
    if (card.collection_key) assert.equal(card.collection_key, COLLECTION);
  }
});

test("layout: status row and picker with own cards, picked charts, 12 months, typical day", () => {
  const view = buildView(entry(), EN);
  assert.deepEqual(
    view.sections.map((s) => s.column_span),
    [4, 4, 4, 4]
  );
  assert.deepEqual(headings(view), [null, null, null, "Last 12 months"]);
  assert.deepEqual(
    view.sections[0].cards.map((c) => [c.type, c.grid_options.columns]),
    [
      ["markdown", "full"],
      ["custom:eg-austria-status-card", "full"],
      ["energy-date-selection", "full"],
      ["custom:eg-austria-overview-card", "full"],
      ["custom:eg-austria-row-card", "full"],
    ]
  );
});

test("delay banner: both dates as templates, meter part optional", () => {
  const view = buildView(entry(), EN);
  const banner = view.sections[0].cards[0];
  assert.equal(banner.text_only, true);
  assert.match(banner.content, /<ha-alert alert-type="info">/);
  assert.match(banner.content, /states\('sensor\.eg_austria_home_data_complete_until'\)/);
  assert.match(banner.content, /states\('sensor\.eg_austria_home_meter_data_until'\)/);
  assert.match(banner.content, /strftime\('%-d %b %Y'\)/);
  const { meter_data_until: _, ...rest } = entry().entities;
  const noMeter = buildView(entry({ entities: rest }), DE).sections[0].cards[0];
  assert.doesNotMatch(noMeter.content, /meter_data_until/);
  assert.match(noMeter.content, /strftime\('%-d\.%-m\.%Y'\)/);
});

test("status row: short names, Last run and token marked, Energy dashboard link", () => {
  const view = buildView(entry(), EN);
  const status = view.sections[0].cards[1];
  assert.equal(status.title, "Import status");
  assert.deepEqual(
    status.items.map((i) => [i.name, i.kind || null]),
    [
      ["Data complete until", null],
      ["Meter data until", null],
      ["Last run", "run"],
      ["Last import", null],
      ["Token expires", "token"],
    ]
  );
  assert.equal(status.items[2].entity, "sensor.eg_austria_home_last_run_status");
  assert.deepEqual(status.link, { name: "Energy dashboard", url: "/energy" });
  assert.equal(buildView(entry(), DE).sections[0].cards[1].title, "Importstatus");
});

test("overview card: splits from the statistics, cut at Data complete until", () => {
  const view = buildView(entry(), EN);
  const card = view.sections[0].cards[3];
  assert.equal(card.collection_key, COLLECTION);
  assert.equal(card.complete_until, COMPLETE);
  assert.deepEqual(card.text, {
    total: "Total",
    until: "so far, until {date}",
    noData: "No community data for this period yet.",
    info: "Totals for the picked period, counted up to Data complete until, so all numbers cover the same days. Each tile shows the communities' part, its share of the total and the previous period; hover a row for the previous period and the best day.",
    best: "Best day {date}: {kwh}",
    ofTotal: "of {value} in total",
  });
  // Without € statistics only import and feed-in.
  assert.deepEqual(
    card.flows.map((f) => [f.title, f.unit, f.say, f.info.split(":")[0]]),
    [
      ["Import", "kwh", "Communities covered {pct} of your import", "Import"],
      ["Feed-in", "kwh", "Communities took {pct} of your feed-in", "Feed-in"],
    ]
  );
  const [imp, feed] = card.flows;
  assert.deepEqual(imp.parts, [
    {
      name: "Example BEG",
      statistic: S("beg_consumption_from_community"),
      color: "#2f7fd1",
      share: true,
      settle: [{ slug: "beg", direction: "consumption" }],
    },
    { name: "Supplier", statistic: S("consumption_from_supplier"), color: "#9aa3ad" },
  ]);
  assert.deepEqual(
    feed.parts.map((p) => [p.name, p.color, Boolean(p.share)]),
    [
      ["Example BEG", "#2f7fd1", true],
      ["Example EEG", "#2aa876", true],
      ["Surplus buyer", "#e0a030", false],
    ]
  );
  // Small tiles: total consumption only (no PV source, no €).
  assert.deepEqual(card.tiles, [
    {
      title: "Total consumption",
      unit: "kwh",
      statistic: S("consumption"),
      part: S("consumption_from_community"),
      say: "{pct} from communities",
    },
  ]);
  // PV tile only with a PV source: used yourself = PV minus metered feed-in.
  const pv = buildView(
    entry({ sources: { feed_in: null, grid_consumption: null, pv: "sensor.pv" } }),
    EN
  ).sections[0].cards[3].tiles[1];
  assert.deepEqual(pv, {
    title: "PV production",
    unit: "kwh",
    statistic: "sensor.pv",
    part: "sensor.pv",
    partMinus: S("generation"),
    say: "{pct} used yourself",
    info: "PV: production minus metered feed-in is what you used yourself.",
  });
  // No community statistics: no split has a share, so neither card.
  const none = buildView(entry({ community_statistics: {} }), EN);
  assert.ok(!cards(none).some((c) => /overview/.test(c.type)));
});

test("community cards: fed in and drawn as a share of all feed-in and import", () => {
  const view = buildView(entry(), EN);
  const [beg, eeg] = communityOf(view);
  // Inside the row card, without grid options of their own.
  assert.equal(beg.grid_options, undefined);
  assert.equal(beg.name, "Example BEG");
  assert.equal(beg.color, "#2f7fd1");
  assert.equal(beg.collection_key, COLLECTION);
  assert.equal(beg.complete_until, COMPLETE);
  assert.match(beg.text.info, /^kWh this community took from your feed-in/);
  assert.deepEqual(beg.rows, [
    {
      statistic: S("beg_generation_to_community"),
      name: "Fed in",
      total: S("generation"),
      of: "{pct} of your feed-in",
    },
    {
      statistic: S("beg_consumption_from_community"),
      name: "Drawn",
      total: S("consumption"),
      of: "{pct} of your import",
    },
  ]);
  // EEG has no import statistic here.
  assert.deepEqual(
    eeg.rows.map((r) => r.name),
    ["Fed in"]
  );
  assert.equal(eeg.color, "#2aa876");
  // Three communities: all in the row card (its CSS lets the odd last one span the row).
  const three = buildView(
    entry({
      communities: [...entry().communities, { slug: "x", name: "Example X" }],
      community_statistics: {
        ...entry().community_statistics,
        x: { generation_to_community: S("x_generation_to_community") },
      },
    }),
    EN
  );
  assert.deepEqual(
    communityOf(three).map((c) => c.name),
    ["Example BEG", "Example EEG", "Example X"]
  );
});

test("charts: our split chart for the picked period and the last 12 months, fixed colours", () => {
  const view = buildView(entry(), EN);
  const charts = cards(view).filter((c) => c.type === "custom:eg-austria-chart-card");
  assert.deepEqual(
    charts.map((c) => c.title),
    ["Where the feed-in went", "Where the import came from", "Where the feed-in went", "Where the import came from"]
  );
  const [pickedFeedIn, pickedImport, monthly] = charts;
  assert.equal(pickedFeedIn.collection_key, COLLECTION);
  assert.equal(pickedFeedIn.months, undefined);
  assert.equal(pickedFeedIn.complete_until, COMPLETE);
  // Charts sit in row cards, without grid options of their own.
  assert.equal(pickedFeedIn.grid_options, undefined);
  assert.equal(monthly.months, 12);
  assert.equal(monthly.collection_key, undefined);
  assert.deepEqual(monthly.parts, [
    { statistic: S("beg_generation_to_community"), name: "Example BEG", color: "#2f7fd1", share: true },
    { statistic: S("eeg_generation_to_community"), name: "Example EEG", color: "#2aa876", share: true },
    { statistic: S("generation_to_surplus"), name: "Surplus buyer", color: "#e0a030", share: false },
  ]);
  // The meter total is not a part: it fills the days after the cutoff.
  assert.equal(monthly.total, S("generation"));
  assert.equal(pickedImport.total, S("consumption"));
  assert.equal(pickedFeedIn.text.say, "{pct} to communities");
  assert.equal(pickedImport.text.say, "{pct} from communities");
  // A community without the statistic is left out.
  assert.deepEqual(
    pickedImport.parts.map((p) => [p.name, p.color]),
    [
      ["Example BEG", "#2f7fd1"],
      ["Supplier", "#9aa3ad"],
    ]
  );
  // No core statistics-graph left for the splits.
  assert.ok(!cards(view).some((c) => c.type === "statistics-graph"));
});

test("a single chart still sits in a row card (its CSS spans the row)", () => {
  const view = buildView(
    entry({
      statistics: { generation_to_surplus: S("generation_to_surplus") },
      community_statistics: {},
    }),
    EN
  );
  const row = view.sections[1].cards[0];
  assert.equal(row.type, "custom:eg-austria-row-card");
  assert.deepEqual(row.grid_options, { columns: "full" });
  assert.deepEqual(row.cards.map((c) => c.title), ["Where the feed-in went"]);
});

test("source cards only for sources that are set; meter check follows the picker", () => {
  assert.ok(!titles(buildView(entry(), EN)).some((t) => t.startsWith("PV")));
  const view = buildView(
    entry({
      sources: { feed_in: "sensor.inverter_feed_in", grid_consumption: null, pv: "sensor.pv" },
    }),
    EN
  );
  assert.equal(headings(view).at(-1), "Your own sources");
  const pv = graphs(view).find((c) => c.title === "PV production, feed-in and communities");
  // Bars side by side by month, no cutoff, no difference line.
  assert.deepEqual([pv.group, pv.months, pv.compare, pv.total], [true, 12, undefined, undefined]);
  assert.equal(pv.grid_options, undefined);
  assert.deepEqual(
    pv.parts.map((p) => p.color),
    ["#f2c94c", "#6c757f", "#2f7fd1"]
  );
  const check = graphs(view).find((c) => c.title === "Metered vs your feed-in source");
  assert.deepEqual([check.group, check.compare, check.collection_key], [true, true, COLLECTION]);
  assert.equal(check.text.diff, "Your source vs metered: {pct}");
  assert.deepEqual(
    check.parts.map((p) => [p.statistic, p.color]),
    [
      [S("generation"), "#0b8fd6"],
      ["sensor.inverter_feed_in", "#7c5cd6"],
    ]
  );
  assert.ok(!titles(view).includes("Metered vs your grid consumption source"));
});

test("German labels", () => {
  const view = buildView(entry(), DE);
  assert.ok(cards(view).some((c) => c.title === "Wohin die Einspeisung ging" && c.text.by.month === "pro Monat"));
  const [, , , period] = view.sections[0].cards;
  const [beg] = communityOf(view);
  assert.equal(period.flows[0].title, "Bezug");
  assert.equal(period.tiles[0].title, "Gesamtverbrauch");
  assert.equal(period.text.until, "bisher, bis {date}");
  assert.equal(headings(view)[3], "Letzte 12 Monate");
  assert.equal(beg.rows[0].name, "Eingespeist");
  assert.equal(beg.rows[0].of, "{pct} deiner Einspeisung");
});

test("sections without content are left out", () => {
  const view = buildView(
    entry({ statistics: {}, community_statistics: {}, entities: {} }),
    EN
  );
  // The status row (only the Energy dashboard link) and the picker are left.
  assert.deepEqual(
    view.sections.map((s) => s.cards.map((c) => c.type)),
    [["custom:eg-austria-status-card", "energy-date-selection"]]
  );
});

test("default period: This month is seeded once, never overwritten", () => {
  const store = new Map();
  const storage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };
  assert.equal(collectionKey(entry()), COLLECTION);
  seedDefaultPeriod(COLLECTION, storage);
  assert.deepEqual([...store], [["energy-default-period-_energy_eg_austria_home_dashboard", "this_month"]]);
  store.set("energy-default-period-_energy_eg_austria_home_dashboard", "this_year");
  seedDefaultPeriod(COLLECTION, storage);
  assert.equal(store.get("energy-default-period-_energy_eg_austria_home_dashboard"), "this_year");
  // Blocked storage doesn't break the dashboard.
  seedDefaultPeriod(COLLECTION, {
    getItem: () => {
      throw new Error("blocked");
    },
  });
  // No storage at all (node): nothing happens.
  seedDefaultPeriod(COLLECTION);
});

test("Add dashboard suggestions follow the profile language", () => {
  assert.deepEqual(createSuggestions(EN), {
    title: "Energy community",
    icon: "mdi:home-group",
  });
  assert.equal(createSuggestions(DE).title, "Energiegemeinschaft");
  assert.equal(createSuggestions(hass("fr")).title, "Energy community");
  assert.equal(createSuggestions(undefined).title, "Energy community");
});

test("one view per entry, entry_id filter, empty state", () => {
  const two = [entry(), entry({ entry_id: "entry2", site: "cabin", title: "Cabin" })];
  assert.deepEqual(
    buildDashboard(two, {}, EN).views.map((v) => v.path),
    ["home", "cabin"]
  );
  assert.deepEqual(
    buildDashboard(two, { entry_id: "entry2" }, EN).views.map((v) => v.path),
    ["cabin"]
  );
  const empty = buildDashboard([], {}, EN);
  assert.equal(empty.views[0].cards[0].type, "markdown");
});

test("no loaded entry while Home Assistant starts", () => {
  const content = (state, language = "en") =>
    buildDashboard([], {}, { ...hass(language), config: { state } }).views[0].cards[0].content;
  for (const state of ["NOT_RUNNING", "STARTING"]) {
    assert.match(content(state), /still starting/);
    assert.match(content(state, "de"), /startet noch/);
  }
  assert.match(content("RUNNING"), /Set up the integration first/);
  const starting = { ...EN, config: { state: "STARTING" } };
  assert.deepEqual(
    buildDashboard([entry()], {}, starting).views.map((v) => v.path),
    buildDashboard([entry()], {}, EN).views.map((v) => v.path),
  );
  const other = buildDashboard([entry()], { entry_id: "missing" }, starting);
  assert.match(other.views[0].cards[0].content, /still starting/);
});

test("generate before the integration is set up", async () => {
  const run = (state, code) =>
    generate({}, { ...EN, config: { state }, callWS: async () => { throw { code }; } });
  const dashboard = await run("NOT_RUNNING", "unknown_command");
  assert.match(dashboard.views[0].cards[0].content, /still starting/);
  await assert.rejects(run("RUNNING", "unknown_command"), { code: "unknown_command" });
  await assert.rejects(run("STARTING", "unknown_error"), { code: "unknown_error" });
});

test("generate asks the websocket command", async () => {
  const calls = [];
  const h = {
    ...EN,
    callWS: async (msg) => {
      calls.push(msg);
      return { entries: [entry()] };
    },
  };
  const dashboard = await generate({}, h);
  assert.deepEqual(calls, [{ type: "eg_austria/dashboard_config" }]);
  assert.equal(dashboard.views.length, 1);
});

// --- € (#75) ---------------------------------------------------------------

const moneyEntry = () => {
  const base = entry();
  return entry({
    statistics: {
      ...base.statistics,
      feed_in_eur: S("feed_in_eur"),
      consumption_eur: S("consumption_eur"),
      surplus_eur: S("surplus_eur"),
      feed_in_total_eur: S("feed_in_total_eur"),
      import_savings_eur: S("import_savings_eur"),
      supplier_eur: S("supplier_eur"),
    },
    community_statistics: {
      beg: {
        ...base.community_statistics.beg,
        feed_in_eur: S("beg_feed_in_eur"),
        consumption_eur: S("beg_consumption_eur"),
        import_savings_eur: S("beg_import_savings_eur"),
      },
      eeg: { ...base.community_statistics.eeg, feed_in_eur: S("eeg_feed_in_eur") },
    },
    settled: {
      beg: { generation: ["2026-09"], consumption: ["2026-09"] },
      eeg: { generation: [], consumption: [] },
    },
  });
};

test("€: cost and income splits, balance and savings tiles, settled months", () => {
  const card = buildView(moneyEntry(), EN).sections[0].cards[3];
  assert.deepEqual(card.settled, moneyEntry().settled);
  assert.equal(card.text.provisional, "provisional");
  assert.match(card.text.moneyInfo, /^€: community amounts are provisional/);
  assert.match(card.text.moneyInfo, /prices Zero kWh at the standard rate/);
  assert.deepEqual(
    card.flows.map((f) => [f.title, f.unit]),
    [
      ["Import", "kwh"],
      ["Feed-in", "kwh"],
      ["Cost", "eur"],
      ["Income", "eur"],
    ]
  );
  const [, , cost, income] = card.flows;
  // Cost: BEG's € (EEG has none here), the rest is the supplier's energy cost.
  assert.deepEqual(cost.parts, [
    {
      name: "Example BEG",
      statistic: S("beg_consumption_eur"),
      color: "#2f7fd1",
      share: true,
      settle: [{ slug: "beg", direction: "consumption" }],
    },
    { name: "Supplier", statistic: S("supplier_eur"), color: "#9aa3ad" },
  ]);
  // Income: both communities, the rest is the surplus income.
  assert.deepEqual(
    income.parts.map((p) => [p.statistic, p.settle]),
    [
      [S("beg_feed_in_eur"), [{ slug: "beg", direction: "generation" }]],
      [S("eeg_feed_in_eur"), [{ slug: "eeg", direction: "generation" }]],
      [S("surplus_eur"), undefined],
    ]
  );
  assert.deepEqual(
    card.tiles.map((t) => [t.title, t.statistic, t.minus, t.signed]),
    [
      ["Total consumption", S("consumption"), undefined, undefined],
      ["Community balance", S("feed_in_eur"), S("consumption_eur"), true],
      ["Saved vs supplier", S("import_savings_eur"), undefined, true],
    ]
  );
  assert.deepEqual(card.tiles[1].settle, [
    { slug: "beg", direction: "generation" },
    { slug: "eeg", direction: "generation" },
    { slug: "beg", direction: "consumption" },
    { slug: "eeg", direction: "consumption" },
  ]);
  assert.match(card.tiles[1].info, /^Community balance: what the communities paid you/);
  // Without a surplus or supplier price: communities only, no rest.
  const plain = moneyEntry();
  delete plain.statistics.surplus_eur;
  delete plain.statistics.supplier_eur;
  const [, , plainCost, plainIncome] = buildView(plain, EN).sections[0].cards[3].flows;
  assert.equal(plainCost.parts.length, 1);
  assert.equal(plainIncome.parts.length, 2);
});

test("€: community cards get € per row, savings and settled months", () => {
  const [beg, eeg] = communityOf(buildView(moneyEntry(), DE));
  assert.deepEqual(beg.rows[0].settle, [{ slug: "beg", direction: "generation" }]);
  assert.equal(beg.rows[0].money, S("beg_feed_in_eur"));
  assert.equal(beg.rows[1].money, S("beg_consumption_eur"));
  assert.equal(beg.rows[1].saved, S("beg_import_savings_eur"));
  assert.equal(beg.text.saved, "Gespart");
  assert.equal(beg.text.settled, "abgerechnet");
  assert.deepEqual(beg.settled, moneyEntry().settled);
  assert.equal(eeg.rows[0].money, S("eeg_feed_in_eur"));
  // No € statistics: cards as before (no settled map, no € texts).
  const [old] = communityOf(buildView(entry(), EN));
  assert.equal(old.settled, undefined);
  assert.equal(old.text.moneyInfo, undefined);
  assert.equal(buildView(entry(), EN).sections[0].cards[3].settled, undefined);
});
