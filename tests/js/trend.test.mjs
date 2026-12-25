// The trend card (#127): monthly community share with the year before.
import test from "node:test";
import assert from "node:assert/strict";

import {
  trendData,
  renderTrend,
  trendCardIds,
  buildView,
} from "../../custom_components/eg_austria/frontend/eg-austria-dashboard.js";

const IDS = { consumption: "c", consumptionCommunity: "cc", generation: "g", generationCommunity: "gc" };
const days = (from, to, change) => {
  const out = [];
  for (let d = new Date(from); d < to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    out.push({ start: +d, change: typeof change === "function" ? change(d) : change });
  }
  return out;
};
// 2029-01-16 to 2030-06-14: starts mid-month, ends mid-month.
const FROM = new Date(2029, 0, 16);
const CUTOFF = new Date(2030, 5, 15);
const stats = {
  c: days(FROM, CUTOFF, 2),
  // Share 25 % in 2029, 50 % in 2030.
  cc: days(FROM, CUTOFF, (d) => (d.getFullYear() === 2029 ? 0.5 : 1)),
  g: days(FROM, CUTOFF, 4),
  gc: days(FROM, CUTOFF, 1),
};

test("trend: twelve months ending with the month so far, shares per month", () => {
  const d = trendData(stats, IDS, CUTOFF);
  assert.equal(d.months.length, 12);
  assert.equal(d.months[11].start.getMonth(), 5, "June 2030");
  assert.equal(Math.round(d.months[11].imp.share), 50);
  assert.equal(d.months[11].imp.partial, true);
  assert.equal(d.months[10].imp.partial, false);
  assert.equal(Math.round(d.months[10].exp.share), 25);
});

test("trend: the same month a year earlier, and none before the history", () => {
  const d = trendData(stats, IDS, CUTOFF);
  const june = d.months[11];
  assert.equal(Math.round(june.prevImp.share), 25, "June 2029");
  // July 2029 is the first month with a full set of days; January 2029 is partial.
  const jan = d.months.find((m) => m.start.getFullYear() === 2030 && m.start.getMonth() === 0);
  assert.equal(jan.prevImp, null, "January 2029 began mid-month");
  const feb = d.months.find((m) => m.start.getFullYear() === 2030 && m.start.getMonth() === 1);
  assert.ok(feb.prevImp, "February 2029 is complete");
});

test("trend: a month that has just begun is left out and the window moves back", () => {
  const early = new Date(2030, 5, 4);
  const d = trendData(stats, IDS, early);
  assert.equal(d.months[11].start.getMonth(), 4, "May 2030 is the last month");
  assert.equal(d.months[11].imp.partial, false);
});

test("trend: only counts days before the cutoff", () => {
  const more = {
    ...stats,
    c: [...stats.c, ...days(CUTOFF, new Date(2030, 5, 20), 50)],
  };
  const d = trendData(more, IDS, CUTOFF);
  assert.equal(Math.round(d.months[11].imp.total), 28, "14 days of 2 kWh");
});

test("trend: no cutoff, no months", () => {
  assert.deepEqual(trendData(stats, IDS, null).months, []);
});

test("trend: a total without a positive day shows no shares", () => {
  const flat = { ...stats, c: days(FROM, CUTOFF, 0), g: days(FROM, CUTOFF, -1) };
  const d = trendData(flat, IDS, CUTOFF);
  assert.equal(d.months.length, 12);
  assert.ok(
    d.months.every((m) => m.imp === null && m.exp === null),
    "no cell without a positive day"
  );
});

const CONFIG = {
  title: "Community share by month",
  text: {
    info: "Info",
    noData: "No months yet.",
    both: "Both",
    import: "Import",
    feedIn: "Feed-in",
    subBoth: "Both shares.",
    subImport: "Share of your consumption.",
    subFeedIn: "Share of your feed-in.",
    last12: "Last 12 months",
    prev: "Same month a year earlier",
    soFar: "month so far",
  },
};

test("card: bars, rings, switch between import and feed-in", () => {
  const d = trendData(stats, IDS, CUTOFF);
  const imp = renderTrend(CONFIG, d, "imp", "en", 600);
  assert.match(imp, /Share of your consumption\./);
  assert.equal((imp.match(/class="m"/g) || []).length, 12);
  assert.equal((imp.match(/class="ring"/g) || []).length, 5, "February to June of the year before");
  assert.equal((imp.match(/class="prevline"/g) || []).length, 1, "one line through the five consecutive months");
  assert.match(imp, /data-metric="exp"/);
  assert.match(imp, /month so far/);
  const exp = renderTrend(CONFIG, d, "exp", "en", 600);
  assert.match(exp, /Share of your feed-in\./);
});

test("card: no switch with only one direction, hint without data", () => {
  const only = trendData({ c: stats.c, cc: stats.cc }, { consumption: "c", consumptionCommunity: "cc" }, CUTOFF);
  assert.doesNotMatch(renderTrend(CONFIG, only, "imp", "en", 600), /data-metric/);
  assert.match(renderTrend(CONFIG, trendData({}, IDS, CUTOFF), "imp", "en", 600), /No months yet\./);
});

test("card: ids are the configured statistics", () => {
  assert.deepEqual(trendCardIds({ consumption: "c", consumption_community: "cc", generation: null }), ["c", "cc"]);
});

const ENTRY = (statistics) => ({
  entry_id: "e1",
  title: "Home",
  site: "home",
  communities: [],
  statistics,
  community_statistics: {},
  sources: {},
  entities: { data_complete_until: "sensor.until" },
  settled: {},
});
const cardsOf = (view) =>
  view.sections.flatMap((s) => s.cards || []).flatMap((c) => (c.cards ? [c, ...c.cards] : [c]));

test("view: the trend card sits with the 12-month charts, only with statistics", () => {
  const full = buildView(
    ENTRY({ consumption: "x:c", consumption_from_community: "x:cc", generation: "x:g", generation_to_community: "x:gc" }),
    { language: "en" }
  );
  const card = cardsOf(full).find((c) => c.type === "custom:eg-austria-trend-card");
  assert.ok(card);
  assert.equal(card.consumption_community, "x:cc");
  const heading = full.sections.find((s) => s.cards.some((c) => c.type === "heading" && c.heading === "Last 12 months"));
  assert.ok(heading.cards.some((c) => c.cards && c.cards.some((x) => x.type === "custom:eg-austria-trend-card")));
  const none = buildView(ENTRY({}), { language: "en" });
  assert.equal(cardsOf(none).find((c) => c.type === "custom:eg-austria-trend-card"), undefined);
});

test("card: Both draws the two directions side by side without the year before", () => {
  const d = trendData(stats, IDS, CUTOFF);
  const html = renderTrend(CONFIG, d, "both", "en", 680);
  assert.match(html, /Both shares\./);
  assert.match(html, /data-metric="both" aria-pressed="true"/);
  assert.doesNotMatch(html, /class="ring"|class="prevline"/);
  // Two bars per month, 12 months, plus the legend items.
  assert.equal((html.match(/<rect x=/g) || []).length, 24);
  assert.match(html, /Import: 50% \(/);
  assert.match(html, /Feed-in: 25% \(/);
});

test("card: Both falls back to one direction when the other has no statistics", () => {
  const only = trendData({ c: stats.c, cc: stats.cc }, { consumption: "c", consumptionCommunity: "cc" }, CUTOFF);
  const html = renderTrend(CONFIG, only, "both", "en", 600);
  assert.match(html, /Share of your consumption\./);
  assert.doesNotMatch(html, /data-metric/);
});
