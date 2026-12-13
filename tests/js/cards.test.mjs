// The cards that follow the date picker (#61, #121). Synthetic numbers only.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  clipPeriod,
  communityCardIds,
  completeCutoff,
  currentMonth,
  fetchDaily,
  fetchTotals,
  previousPeriod,
  segmentDetail,
  settlementState,
  infoIcon,
  flowCardIds,
  overviewCardIds,
  periodTitle,
  pickerCard,
  pickerCollection,
  periodMonths,
  renderCommunityCard,
  renderFlowCard,
  renderOverviewCard,
  renderStatusCard,
  statusElement,
} from "../../custom_components/eg_austria/frontend/eg-austria-dashboard.js";

const TEXT = {
  info: "Totals & more.",
  best: "Best day {date}: {kwh}",
  total: "Total",
  until: "so far, until {date}",
  noData: "No community data for this period yet.",
  ofTotal: "of {value} in total",
};
const PERIOD = {
  collection_key: "energy_eg_austria_home_dashboard",
  complete_until: "sensor.complete",
  text: TEXT,
  flows: [
    {
      title: "Import",
      unit: "kwh",
      info: "Import: from each community.",
      say: "Communities covered {pct} of your import",
      parts: [
        { name: "A & B", statistic: "s:a_in", color: "#2f7fd1", share: true },
        { name: "Supplier", statistic: "s:supplier", color: "#9aa3ad" },
      ],
    },
  ],
  tiles: [
    {
      title: "Total consumption",
      unit: "kwh",
      statistic: "s:cons",
      part: "s:a_in",
      say: "{pct} from communities",
    },
    {
      title: "PV production",
      unit: "kwh",
      statistic: "s:pv",
      part: "s:pv",
      partMinus: "s:gen",
      say: "{pct} used yourself",
      info: "PV: production minus feed-in.",
    },
  ],
};
// The PV self-consumed part the row details know (PV minus feed-in).
const PV_PART = { name: "Self-consumed", statistic: "s:pv", subtract: "s:gen" };
const COMMUNITY = {
  collection_key: "energy_eg_austria_home_dashboard",
  complete_until: "sensor.complete",
  name: "Example <BEG>",
  color: "#2f7fd1",
  text: TEXT,
  rows: [
    { statistic: "s:a_out", name: "Fed in", total: "s:gen", of: "{pct} of your feed-in" },
    { statistic: "s:a_in", name: "Drawn", total: null, of: "{pct} of your import" },
  ],
};
const TOTALS = { "s:a_in": 25, "s:supplier": 75, "s:cons": 100, "s:pv": 200, "s:gen": 150, "s:a_out": 30 };

const october = { start: new Date(2030, 9, 1), end: new Date(2030, 9, 31, 23, 59, 59, 999) };

test("period title always has the year", () => {
  assert.equal(periodTitle(october.start, october.end, "en"), "October 2030");
  assert.equal(
    periodTitle(new Date(2030, 0, 1), new Date(2030, 11, 31, 23, 59, 59, 999), "en"),
    "2030"
  );
  assert.equal(
    periodTitle(new Date(2030, 9, 5), new Date(2030, 9, 5, 23, 59, 59, 999), "en"),
    "Oct 5, 2030"
  );
  assert.equal(
    periodTitle(new Date(2030, 9, 5), new Date(2030, 9, 11, 23, 59, 59, 999), "en"),
    "Oct 5, 2030 – Oct 11, 2030"
  );
});

test("cutoff: the day after Data complete until, cut only inside the period", () => {
  const hass = { states: { "sensor.complete": { state: "2030-10-06" } } };
  const cutoff = completeCutoff(hass, "sensor.complete");
  assert.deepEqual(cutoff, new Date(2030, 9, 7));
  assert.equal(completeCutoff({ states: { x: { state: "unknown" } } }, "x"), null);
  assert.equal(completeCutoff(hass, null), null);
  const cut = clipPeriod(october, cutoff);
  assert.deepEqual([cut.until, cut.clipped, cut.empty], [cutoff, true, false]);
  const done = clipPeriod({ start: new Date(2030, 8, 1), end: new Date(2030, 9, 1) }, cutoff);
  assert.deepEqual([done.until, done.clipped], [new Date(2030, 9, 1), false]);
  assert.equal(clipPeriod({ start: new Date(2030, 10, 1), end: new Date(2030, 11, 1) }, cutoff).empty, true);
  // An open end counts to tomorrow.
  const open = clipPeriod({ start: october.start }, null, new Date(2030, 9, 20, 15));
  assert.deepEqual(open.until, new Date(2030, 9, 21));
  assert.deepEqual(currentMonth(new Date(2030, 1, 14)), {
    start: new Date(2030, 1, 1),
    end: new Date(2030, 2, 1),
  });
});

test("overview card: community part, share, total, rest, small tiles, names escaped", () => {
  const period = clipPeriod(october, new Date(2030, 9, 7));
  const html = renderOverviewCard(PERIOD, TOTALS, period, "en");
  // No title (it sits under the picker), only how far the data goes.
  assert.doesNotMatch(html, /<h2>|October 2030/);
  assert.match(html, /So far, until Oct 6/);
  assert.doesNotMatch(renderOverviewCard(PERIOD, TOTALS, clipPeriod(october, null), "en"), /until/);
  // Import: the communities' 25 of 100 kWh is the big number, 25 % its share.
  assert.match(html, /<span class="pct" title="Communities covered 25\.0 % of your import">25\.0 %<\/span>/);
  assert.match(html, /<div class="big">25\.0 kWh<\/div><div class="sub">of 100\.0 kWh in total<\/div>/);
  // One bar segment and one row per part.
  assert.match(html, /<i style="width:25\.0%;background:#2f7fd1" title="A &amp; B: 25\.0 kWh"><\/i><i style="width:75\.0%;background:#9aa3ad"/);
  assert.match(html, /<span class="name">A &amp; B<\/span><span class="v">25\.0 kWh<\/span>/);
  assert.match(html, /<span class="name">Supplier<\/span><span class="v">75\.0 kWh<\/span>/);
  // Small tiles: consumption 100, 25 % from communities; PV 200, 50 used (25 %).
  assert.match(html, /<div class="tile small"><div class="th"><span class="name">Total consumption<\/span><\/div><div class="big">100\.0 kWh<\/div><div class="sub">25\.0 % from communities<\/div>/);
  assert.match(html, /<div class="big">200\.0 kWh<\/div><div class="sub">25\.0 % used yourself<\/div>/);
  // A missing statistic leaves its part or tile out instead of breaking the card.
  const partial = renderOverviewCard(PERIOD, { ...TOTALS, "s:supplier": null, "s:pv": null }, period, "en");
  assert.match(partial, /title="Communities covered 100\.0 % of your import"/);
  assert.doesNotMatch(partial, /PV production/);
  const empty = renderOverviewCard(PERIOD, {}, { ...period, empty: true }, "en");
  assert.match(empty, /No community data for this period yet\./);
  assert.deepEqual(overviewCardIds(PERIOD), ["s:a_in", "s:supplier", "s:cons", "s:a_in", "s:pv", "s:pv", "s:gen"]);
});

test("info icon: native tooltip, or ha-tooltip once the frontend has it", () => {
  const html = renderOverviewCard(PERIOD, TOTALS, clipPeriod(october, null), "en");
  assert.match(html, /<ha-svg-icon id="info" path="M11,9H13V7H11/);
  assert.match(html, /title="Totals &amp; more\.\n\nImport: from each community\.\n\nPV: production minus feed-in\."/);
  assert.match(renderCommunityCard(COMMUNITY, TOTALS, clipPeriod(october, null), "en"), /title="Totals &amp; more\."/);
  assert.equal(infoIcon([null, ""]), "");
  globalThis.customElements = { get: (tag) => (tag === "ha-tooltip" ? class {} : undefined) };
  try {
    const rich = infoIcon(["A & B", "C"]);
    assert.match(rich, /<ha-tooltip for="info" placement="left">A &amp; B<br><br>C<\/ha-tooltip>/);
    assert.doesNotMatch(rich, /title=/);
  } finally {
    delete globalThis.customElements;
  }
});

test("community card: kWh, share of the total, bar width", () => {
  const period = clipPeriod(october, null);
  const html = renderCommunityCard(COMMUNITY, TOTALS, period, "en");
  assert.match(html, /<h2>Example &lt;BEG&gt;<\/h2>/);
  assert.match(html, /October 2030/);
  assert.doesNotMatch(html, /so far/);
  assert.match(html, /30\.0 kWh/);
  assert.match(html, /20\.0 % of your feed-in/);
  assert.match(html, /width:20\.0%;background:#2f7fd1/);
  // Without a total there is no share.
  assert.doesNotMatch(html, /of your import/);
  assert.deepEqual(communityCardIds(COMMUNITY), ["s:a_out", "s:gen", "s:a_in"]);
});

test("totals: change over the period in kWh, failures become null", async () => {
  const calls = [];
  const hass = {
    callWS: async (msg) => {
      calls.push(msg);
      if (msg.statistic_id === "s:bad") throw new Error("unknown");
      return msg.statistic_id === "s:none" ? {} : { change: 12.5 };
    },
  };
  const start = new Date(Date.UTC(2030, 9, 1));
  const end = new Date(Date.UTC(2030, 9, 7));
  const totals = await fetchTotals(hass, ["s:a", "s:a", "s:bad", "s:none"], start, end);
  assert.deepEqual(totals, { "s:a": 12.5, "s:bad": null, "s:none": null });
  assert.deepEqual(calls[0], {
    type: "recorder/statistic_during_period",
    statistic_id: "s:a",
    fixed_period: { start_time: "2030-10-01T00:00:00.000Z", end_time: "2030-10-07T00:00:00.000Z" },
    types: ["change"],
    units: { energy: "kWh" },
  });
});

// A stand-in for HTMLElement with a shadow root.
class FakeElement {
  attachShadow() {
    this.shadowRoot = { innerHTML: "" };
    return this.shadowRoot;
  }
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test("card follows the picker's collection and stops when removed", async () => {
  let notify = null;
  let unsubscribed = false;
  const collection = {
    start: october.start,
    end: october.end,
    subscribe(cb) {
      notify = cb;
      return () => {
        unsubscribed = true;
      };
    },
  };
  const asked = [];
  const hass = {
    locale: { language: "en" },
    states: {},
    connection: { _energy_eg_austria_home_dashboard: collection },
    callWS: async (msg) => {
      asked.push(msg.fixed_period.start_time);
      return { change: TOTALS[msg.statistic_id] };
    },
  };
  assert.equal(pickerCollection(hass, "energy_eg_austria_home_dashboard"), collection);
  const Card = pickerCard(FakeElement, renderCommunityCard, communityCardIds, 2);
  const card = new Card();
  card.setConfig(COMMUNITY);
  card.hass = hass;
  card.connectedCallback();
  await settle();
  assert.match(card.shadowRoot.innerHTML, /October 2030/);
  assert.equal(card.getCardSize(), 2);
  // Same period again: no new requests.
  const before = asked.length;
  card.hass = { ...hass };
  await settle();
  assert.equal(asked.length, before);
  // The picker steps back a month.
  collection.start = new Date(2030, 8, 1);
  collection.end = new Date(2030, 8, 30, 23, 59, 59, 999);
  notify();
  await settle();
  assert.match(card.shadowRoot.innerHTML, /September 2030/);
  card.disconnectedCallback();
  assert.equal(unsubscribed, true);
});

test("card without a picker collection shows the current month", async () => {
  const hass = {
    locale: { language: "en" },
    states: {},
    connection: {},
    callWS: async () => ({ change: 1 }),
  };
  const Card = pickerCard(FakeElement, renderCommunityCard, communityCardIds, 2);
  const card = new Card();
  card.setConfig(COMMUNITY);
  card.hass = hass;
  card.connectedCallback();
  await settle();
  const now = new Date();
  const month = now.toLocaleDateString("en", { month: "long", year: "numeric" });
  assert.match(card.shadowRoot.innerHTML, new RegExp(`<span class="meta">${month}</span>`));
  card.disconnectedCallback();
});

const STATUS = {
  title: "Import status",
  items: [
    { entity: "sensor.complete", name: "Data complete until" },
    { entity: "sensor.run", name: "Last run", kind: "run" },
    { entity: "sensor.token", name: "Token expires", kind: "token" },
    { entity: "sensor.missing", name: "Meter data until" },
  ],
  link: { name: "Energy dashboard", url: "/energy" },
};
const statusHass = (run, token) => ({
  states: {
    "sensor.complete": { state: "2030-10-06" },
    "sensor.run": { state: run },
    "sensor.token": { state: token },
  },
  formatEntityState: (s) => (s.state === "ok" ? "OK" : `fmt:${s.state}`),
});
const NOW = new Date(Date.UTC(2030, 9, 20));

test("status row: values formatted by HA, Last run and token in colour", () => {
  const html = renderStatusCard(STATUS, statusHass("ok", "2031-10-20T10:00:00+00:00"), NOW);
  assert.match(html, /<span class="title">Import status<\/span>/);
  assert.match(html, /Data complete until<\/span><span class="value">fmt:2030-10-06/);
  assert.match(html, /background:var\(--success-color, #43a047\)"><\/span>OK/);
  // Token expires as HA formats the timestamp (a date), no colour while far off.
  assert.match(html, /<span class="value">fmt:2031-10-20T10:00:00\+00:00/);
  assert.match(html, /data-entity="sensor\.missing"><span class="label">Meter data until<\/span><span class="value">–/);
  assert.match(html, /<a class="link" href="\/energy">Energy dashboard ›<\/a>/);
  const bad = renderStatusCard(STATUS, statusHass("auth_failed", "2030-10-25T00:00:00+00:00"), NOW);
  assert.match(bad, /background:var\(--error-color, #db4437\)"><\/span>fmt:auth_failed/);
  assert.match(bad, /style="color:var\(--warning-color, #ffa600\)">fmt:2030-10-25/);
  const late = renderStatusCard(STATUS, statusHass("partial", "2030-10-01T00:00:00+00:00"), NOW);
  assert.match(late, /background:var\(--warning-color, #ffa600\)"><\/span>fmt:partial/);
  assert.match(late, /style="color:var\(--error-color, #db4437\)">fmt:2030-10-01/);
  // Without formatEntityState: the raw state.
  assert.match(renderStatusCard(STATUS, { states: { "sensor.run": { state: "ok" } } }, NOW), /<\/span>ok<\/span>/);
});

test("status element renders only when its entities change, opens more-info", () => {
  const events = [];
  class Base extends FakeElement {
    dispatchEvent(ev) {
      events.push(ev);
    }
  }
  const Card = statusElement(Base);
  const card = new Card();
  card.setConfig(STATUS);
  const hass = statusHass("ok", "2031-10-20T10:00:00+00:00");
  card.hass = hass;
  const first = card.shadowRoot.innerHTML;
  assert.match(first, /Import status/);
  card.shadowRoot.innerHTML = "kept";
  card.hass = { ...hass, states: { ...hass.states, "sensor.other": { state: "x" } } };
  assert.equal(card.shadowRoot.innerHTML, "kept");
  card.hass = statusHass("partial", "2031-10-20T10:00:00+00:00");
  assert.match(card.shadowRoot.innerHTML, /fmt:partial/);
  assert.equal(card.getCardSize(), 1);
  card._click({ target: { closest: (sel) => (sel === ".item" ? { dataset: { entity: "sensor.run" } } : null) } });
  assert.equal(events[0].type, "hass-more-info");
  assert.deepEqual(events[0].detail, { entityId: "sensor.run" });
});

test("previous period: month, year, cut month, days", () => {
  const month = previousPeriod(clipPeriod(october, null), "en");
  assert.deepEqual([month.start, month.until, month.label], [new Date(2030, 8, 1), new Date(2030, 9, 1), "September 2030"]);
  const year = previousPeriod(
    clipPeriod({ start: new Date(2030, 0, 1), end: new Date(2030, 11, 31, 23, 59, 59, 999) }, null),
    "en"
  );
  assert.equal(year.label, "2029");
  // Month so far until 6 Oct: the same days of September.
  const cut = previousPeriod(clipPeriod(october, new Date(2030, 9, 7)), "en");
  assert.deepEqual([cut.start, cut.until], [new Date(2030, 8, 1), new Date(2030, 8, 7)]);
  assert.equal(cut.label, "Sep 1, 2030 – Sep 6, 2030");
  // 31 March cut: 28 February at most.
  const march = previousPeriod(
    clipPeriod({ start: new Date(2030, 2, 1), end: new Date(2030, 2, 31, 23, 59, 59, 999) }, new Date(2030, 2, 31)),
    "en"
  );
  assert.deepEqual(march.until, new Date(2030, 1, 28));
  // A week: the seven days before.
  const week = previousPeriod(
    clipPeriod({ start: new Date(2030, 9, 7), end: new Date(2030, 9, 13, 23, 59, 59, 999) }, null),
    "en"
  );
  assert.deepEqual([week.start, week.until], [new Date(2030, 8, 30), new Date(2030, 9, 6, 23, 59, 59, 999)]);
});

test("daily values: one request for all ids, failures become empty", async () => {
  const calls = [];
  const hass = {
    callWS: async (msg) => {
      calls.push(msg);
      return { "s:a": [] };
    },
  };
  const start = new Date(Date.UTC(2030, 9, 1));
  const end = new Date(Date.UTC(2030, 9, 7));
  assert.deepEqual(await fetchDaily(hass, ["s:a", "s:a", "s:b"], start, end), { "s:a": [] });
  assert.deepEqual(calls[0], {
    type: "recorder/statistics_during_period",
    start_time: "2030-10-01T00:00:00.000Z",
    end_time: "2030-10-07T00:00:00.000Z",
    statistic_ids: ["s:a", "s:b"],
    period: "day",
    types: ["change"],
    units: { energy: "kWh" },
  });
  assert.deepEqual(await fetchDaily({ callWS: async () => { throw new Error("x"); } }, ["s:a"], start, end), {});
});

const day = (d) => +new Date(2030, 9, d);
const EXTRA = {
  previous: { totals: { "s:a_in": 50, "s:pv": 180, "s:gen": 100 }, label: "September 2030" },
  daily: {
    "s:a_in": [
      { start: day(1), change: 3 },
      { start: day(2), change: 9.25 },
      { start: day(7), change: 99 },
    ],
    "s:pv": [
      { start: day(1), change: 40 },
      { start: day(2), change: 30 },
    ],
    "s:gen": [
      { start: day(1), change: 25 },
      { start: day(2), change: 28 },
    ],
  },
  until: new Date(2030, 9, 7),
};

test("segment detail: previous period with change, best day before the cut", () => {
  const part = PERIOD.flows[0].parts[0];
  assert.equal(
    segmentDetail(part, 25, EXTRA, "en", TEXT),
    "September 2030: 50.0 kWh (-50 %)\nBest day Oct 2: 9.3 kWh"
  );
  // PV self-consumed per day: PV minus feed-in (15 on the 1st, 2 on the 2nd).
  assert.equal(segmentDetail(PV_PART, 50, EXTRA, "en", TEXT), "September 2030: 80.0 kWh (-38 %)\nBest day Oct 1: 15.0 kWh");
  // Nothing before: no change; nothing at all: empty.
  assert.equal(
    segmentDetail(part, 25, { previous: { totals: { "s:a_in": 0 }, label: "Sep" } }, "en", TEXT),
    "Sep: 0.0 kWh"
  );
  assert.equal(segmentDetail(part, 25, {}, "en", TEXT), "");
});

test("overview card: rows carry the details, the previous period under the total", () => {
  const period = clipPeriod(october, new Date(2030, 9, 7));
  const html = renderOverviewCard(PERIOD, TOTALS, period, "en", EXTRA);
  assert.match(
    html,
    /<div class="line" title="September 2030: 50\.0 kWh \(-50 %\)\nBest day Oct 2: 9\.3 kWh"><span class="dot"/
  );
  assert.match(html, /<div class="prev">September 2030: 50\.0 kWh \(-50 %\)<\/div>/);
  // Without details yet: no tooltip, no previous line.
  const first = renderOverviewCard(PERIOD, TOTALS, period, "en");
  assert.doesNotMatch(first, /class="line" title=|class="prev"/);
});

test("overview card element: second render with previous period and best day", async () => {
  const asked = [];
  const hass = {
    locale: { language: "en" },
    states: {},
    connection: {
      _energy_eg_austria_home_dashboard: { start: october.start, end: october.end, subscribe: () => () => {} },
    },
    callWS: async (msg) => {
      asked.push(msg.type);
      if (msg.type === "recorder/statistics_during_period") return EXTRA.daily;
      const sept = msg.fixed_period.start_time.startsWith("2030-08-31") || msg.fixed_period.start_time.startsWith("2030-09-01");
      return { change: sept ? EXTRA.previous.totals[msg.statistic_id] ?? 0 : TOTALS[msg.statistic_id] };
    },
  };
  const Card = pickerCard(FakeElement, renderOverviewCard, overviewCardIds, 6, true);
  const card = new Card();
  card.setConfig(PERIOD);
  card.hass = hass;
  card.connectedCallback();
  await settle();
  await settle();
  assert.ok(asked.includes("recorder/statistics_during_period"));
  assert.match(card.shadowRoot.innerHTML, /class="line" title="September 2030: 50\.0 kWh/);
  card.disconnectedCallback();
});

// --- € (#75) ---------------------------------------------------------------

const MONEY_TEXT = {
  ...TEXT,
  settled: "settled",
  provisional: "provisional",
  partlySettled: "partly settled",
  saved: "Saved",
  moneyInfo: "€: provisional until settled.",
};
const SETTLED = {
  a: { generation: ["2030-09", "2030-10"], consumption: ["2030-09"] },
  b: { generation: ["2030-09"], consumption: [] },
};
const MONEY_PERIOD = {
  ...PERIOD,
  settled: SETTLED,
  text: MONEY_TEXT,
  flows: [
    PERIOD.flows[0],
    {
      title: "Cost",
      unit: "eur",
      say: "Communities were {pct} of your energy cost",
      parts: [
        { name: "A", statistic: "s:a_cost", color: "#2f7fd1", share: true, settle: [{ slug: "a", direction: "consumption" }] },
        { name: "Supplier", statistic: "s:supplier_eur", color: "#9aa3ad" },
      ],
    },
    {
      title: "Income",
      unit: "eur",
      say: "Communities paid {pct} of your feed-in income",
      parts: [
        { name: "A", statistic: "s:a_income", color: "#2f7fd1", share: true, settle: [{ slug: "a", direction: "generation" }] },
        { name: "B", statistic: "s:b_income", color: "#2aa876", share: true, settle: [{ slug: "b", direction: "generation" }] },
        { name: "Surplus buyer", statistic: "s:surplus_eur", color: "#e0a030" },
      ],
    },
  ],
  tiles: [
    {
      title: "Community balance",
      unit: "eur",
      statistic: "s:income",
      minus: "s:cost",
      signed: true,
      say: "income minus cost",
      settle: [
        { slug: "a", direction: "generation" },
        { slug: "a", direction: "consumption" },
      ],
    },
    {
      title: "Saved vs supplier",
      unit: "eur",
      statistic: "s:saved",
      signed: true,
      say: "energy only",
      settle: [{ slug: "a", direction: "consumption" }],
    },
  ],
};
const MONEY_TOTALS = {
  ...TOTALS,
  "s:surplus": 120,
  "s:cost": 2.5,
  "s:saved": 0.56,
  "s:a_cost": 2.5,
  "s:income": 4.1,
  "s:a_income": 1.2,
  "s:b_income": 0.4,
  "s:supplier_eur": 7.5,
  "s:surplus_eur": 2.9,
};

test("settlement state: all, some or none of the community months", () => {
  const oct = clipPeriod(october, null);
  assert.deepEqual(periodMonths(oct), ["2030-10"]);
  const year = clipPeriod({ start: new Date(2030, 0, 1), end: new Date(2031, 0, 1) }, new Date(2030, 10, 7));
  assert.equal(periodMonths(year).length, 11);
  const a = [{ slug: "a", direction: "generation" }];
  const ab = [...a, { slug: "b", direction: "generation" }];
  assert.equal(settlementState(a, SETTLED, oct), "settled");
  assert.equal(settlementState(ab, SETTLED, oct), "partly");
  assert.equal(settlementState([{ slug: "b", direction: "consumption" }], SETTLED, oct), "provisional");
  // A cut month 1-6 Oct is still October.
  assert.equal(settlementState(a, SETTLED, clipPeriod(october, new Date(2030, 9, 7))), "settled");
  assert.equal(settlementState(undefined, SETTLED, oct), null);
  assert.equal(settlementState(a, undefined, oct), null);
  assert.equal(settlementState(a, {}, oct), "provisional");
});

test("overview card: cost and income tiles, balance and savings, settled or provisional", () => {
  const period = clipPeriod(october, null);
  const html = renderOverviewCard(MONEY_PERIOD, MONEY_TOTALS, period, "en");
  // Cost, October: A's consumption not settled → provisional, in italics.
  assert.match(html, /<div class="big provisional">€2\.50<\/div><div class="sub">of €10\.00 in total<\/div>/);
  assert.match(html, /title="Communities were 25\.0 % of your energy cost">25\.0 %/);
  assert.match(html, /<div class="money provisional">provisional<\/div>/);
  // Income: A settled, B not → partly settled; 1.60 of 4.50.
  assert.match(html, /<div class="big provisional">€1\.60<\/div><div class="sub">of €4\.50 in total<\/div>/);
  assert.match(html, /<div class="money provisional">partly settled<\/div>/);
  // € rows have no kWh details.
  assert.match(html, /<div class="line"><span class="dot" style="background:#e0a030"><\/span><span class="name">Surplus buyer<\/span><span class="v">€2\.90<\/span>/);
  // Balance 4.10 − 2.50, signed; savings signed too.
  assert.match(html, /<div class="big provisional">\+€1\.60<\/div><div class="sub">income minus cost<\/div>/);
  assert.match(html, /<div class="big provisional">\+€0\.56<\/div>/);
  // A negative balance in the error colour.
  const neg = renderOverviewCard(MONEY_PERIOD, { ...MONEY_TOTALS, "s:cost": 6 }, period, "en");
  assert.match(neg, /<div class="big neg provisional">-€1\.90<\/div>/);
  // September: all of A settled.
  const sept = renderOverviewCard(
    MONEY_PERIOD,
    MONEY_TOTALS,
    clipPeriod({ start: new Date(2030, 8, 1), end: new Date(2030, 9, 1) }, null),
    "en"
  );
  assert.match(sept, /<div class="money">settled<\/div>/);
  assert.match(html, /€: provisional until settled\./);
  // No € totals yet: the money tiles and markers stay out.
  const kwhOnly = renderOverviewCard(MONEY_PERIOD, TOTALS, period, "en").split("</style>")[1];
  assert.doesNotMatch(kwhOnly, /class="money|€\d|>Cost<|>Income</);
  assert.doesNotMatch(renderFlowCard(MONEY_PERIOD, TOTALS, period, "en"), />Cost<|>Income</);
  assert.deepEqual(overviewCardIds(MONEY_PERIOD), [
    "s:a_in",
    "s:supplier",
    "s:a_cost",
    "s:supplier_eur",
    "s:a_income",
    "s:b_income",
    "s:surplus_eur",
    "s:income",
    "s:cost",
    "s:saved",
  ]);
  // German number format.
  assert.match(renderOverviewCard(MONEY_PERIOD, MONEY_TOTALS, period, "de"), /2,50\s€/);
});

test("flow card: one long bar per split, communities' part and share, every part listed", () => {
  const config = { ...MONEY_PERIOD, title: "Energy and money flows" };
  const period = clipPeriod(october, new Date(2030, 9, 7));
  const html = renderFlowCard(config, MONEY_TOTALS, period, "en");
  assert.match(html, /<h2>Energy and money flows<\/h2><span class="meta">October 2030 · so far, until Oct 6<\/span>/);
  assert.match(html, /<span class="value" title="Communities covered 25\.0 % of your import">25\.0 kWh · 25\.0 %<\/span>/);
  assert.match(html, /<span class="value provisional" title="Communities were 25\.0 % of your energy cost">€2\.50 · 25\.0 %<\/span>/);
  assert.match(html, /<span><span class="dot" style="background:#2aa876"><\/span>B €0\.40<\/span>/);
  assert.match(html, /<span>of €4\.50 in total<\/span>/);
  assert.match(renderFlowCard(config, {}, { ...period, empty: true }, "en"), /No community data/);
  assert.deepEqual(flowCardIds(config), ["s:a_in", "s:supplier", "s:a_cost", "s:supplier_eur", "s:a_income", "s:b_income", "s:surplus_eur"]);
});

test("community card: € per row, savings, marker next to the period", () => {
  const config = {
    ...COMMUNITY,
    name: "A",
    settled: SETTLED,
    text: MONEY_TEXT,
    rows: [
      { ...COMMUNITY.rows[0], money: "s:a_income", settle: [{ slug: "a", direction: "generation" }] },
      {
        ...COMMUNITY.rows[1],
        money: "s:a_cost",
        saved: "s:saved",
        settle: [{ slug: "a", direction: "consumption" }],
      },
    ],
  };
  const period = clipPeriod(october, null);
  const html = renderCommunityCard(config, MONEY_TOTALS, period, "en");
  assert.match(html, /October 2030 · partly settled/);
  assert.match(html, /30\.0 kWh<\/span><span class="eur">€1\.20<\/span>/);
  assert.match(html, /25\.0 kWh<\/span><span class="eur provisional">€2\.50<\/span>/);
  assert.match(html, /<span class="money">Saved €0\.56<\/span>/);
  const sept = renderCommunityCard(
    config,
    MONEY_TOTALS,
    clipPeriod({ start: new Date(2030, 8, 1), end: new Date(2030, 9, 1) }, null),
    "en"
  );
  assert.match(sept, /September 2030 · settled/);
  assert.deepEqual(communityCardIds(config), ["s:a_out", "s:gen", "s:a_income", "s:a_in", "s:a_cost", "s:saved"]);
  // Without € statistics nothing changes.
  const body = renderCommunityCard(COMMUNITY, TOTALS, period, "en").split("</style>")[1];
  assert.doesNotMatch(body, /class="eur|settled|provisional/);
});

test("layout: tiles in a grid, community rows share columns", () => {
  const period = clipPeriod(october, null);
  const html = renderOverviewCard(MONEY_PERIOD, MONEY_TOTALS, period, "en");
  assert.match(html, /\.tiles\{display:grid;grid-template-columns:repeat\(auto-fit,minmax\(150px,1fr\)\)/);
  assert.match(html, /<div class="tiles"><div class="tile">/);
  assert.match(html, /<div class="tiles"><div class="tile small">/);
  const card = renderCommunityCard(COMMUNITY, TOTALS, period, "en");
  // A row without € or share keeps empty cells, so the kWh stay in one column.
  assert.match(card, /<div class="rows"><div class="bar">/);
  assert.match(card, /25\.0 kWh<\/span><span><\/span><span class="of"><\/span>/);
});
