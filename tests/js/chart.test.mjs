// The split chart (#121): buckets, the cutoff, legend and tooltip.
import test from "node:test";
import assert from "node:assert/strict";

import {
  chartUnit,
  chartData,
  chartTip,
  chartCardIds,
  niceStep,
  renderChart,
} from "../../custom_components/eg_austria/frontend/eg-austria-dashboard.js";

const CONFIG = {
  title: "Where the feed-in went",
  parts: [
    { statistic: "s:a", name: "Example BEG", color: "#2f7fd1", share: true },
    { statistic: "s:rest", name: "Surplus buyer", color: "#e0a030", share: false },
  ],
  total: "s:total",
  text: {
    say: "{pct} to communities",
    total: "Total",
    late: "from {date}: total only",
    noSplit: "no community split yet",
    noData: "No community data for this period yet.",
    info: "Info",
    by: { hour: "by hour", day: "by day", month: "by month" },
  },
};

const day = (m, d) => new Date(2030, m, d);
const row = (date, change) => ({ start: +date, change });

test("unit: by hour for a day, by day up to two months, else by month", () => {
  assert.equal(chartUnit(day(5, 14), day(5, 15)), "hour");
  assert.equal(chartUnit(day(5, 1), day(6, 1)), "day");
  assert.equal(chartUnit(day(0, 1), day(11, 1)), "month");
});

test("nice steps for four or five grid lines", () => {
  assert.equal(niceStep(20), 5);
  assert.equal(niceStep(35), 10);
  assert.equal(niceStep(9), 2.5);
  assert.equal(niceStep(1500), 500);
  assert.equal(niceStep(0), 1);
});

test("data: split until the cutoff, the meter total after it", () => {
  const stats = {
    "s:a": [row(day(5, 1), 2), row(day(5, 2), 1), row(day(5, 3), 9)],
    "s:rest": [row(day(5, 1), 3), row(day(5, 2), 0)],
    "s:total": [row(day(5, 1), 5), row(day(5, 2), 1), row(day(5, 3), 4), row(day(5, 4), 6)],
  };
  const data = chartData(CONFIG, stats, day(5, 1), day(6, 1), day(5, 3));
  assert.equal(data.unit, "day");
  assert.equal(data.buckets.length, 30);
  const [d1, d2, d3, d4, d5] = data.buckets;
  assert.deepEqual([d1.values, d1.late], [[2, 3], 0]);
  assert.deepEqual([d2.values, d2.late], [[1, 0], 0]);
  // A split value after the cutoff is ignored; the total fills the day.
  assert.deepEqual([d3.values, d3.late], [[null, null], 4]);
  assert.deepEqual([d4.values, d4.late], [[null, null], 6]);
  assert.deepEqual([d5.values, d5.late], [[null, null], 0]);
  assert.deepEqual(chartCardIds(CONFIG), ["s:a", "s:rest", "s:total"]);
});

test("data: rows outside every bucket are ignored", () => {
  const stats = {
    "s:a": [row(day(4, 30), 7), row(day(5, 1), 2), row(day(6, 1), 8)],
    "s:rest": [],
    "s:total": [row(day(5, 1), 5), row(day(6, 1), 3)],
  };
  const data = chartData(CONFIG, stats, day(5, 1), day(6, 1), null);
  assert.equal(data.buckets.length, 30, "June has 30 days");
  const [first, last] = [data.buckets[0], data.buckets.at(-1)];
  assert.deepEqual([first.values, first.late], [[2, null], 0]);
  assert.deepEqual([last.values, last.late], [[null, null], 0]);
});

test("data: a month bar adds its days, split and hatched part", () => {
  const stats = {
    "s:a": [row(day(4, 10), 1), row(day(5, 2), 2)],
    "s:rest": [row(day(5, 2), 3)],
    "s:total": [row(day(5, 2), 5), row(day(5, 20), 7)],
  };
  const data = chartData(CONFIG, stats, day(0, 1), day(6, 1), day(5, 15));
  assert.equal(data.unit, "month");
  assert.equal(data.buckets.length, 6);
  assert.deepEqual(data.buckets[4].values, [1, null]);
  assert.deepEqual([data.buckets[5].values, data.buckets[5].late], [[2, 3], 7]);
});

test("render: legend matches the split days, hatched days and the cut line", () => {
  const stats = {
    "s:a": [row(day(5, 1), 2), row(day(5, 2), 1)],
    "s:rest": [row(day(5, 1), 3), row(day(5, 2), 4)],
    "s:total": [row(day(5, 3), 4)],
  };
  const data = chartData(CONFIG, stats, day(5, 1), day(6, 1), day(5, 3));
  const html = renderChart(CONFIG, data, { start: day(5, 1), end: day(6, 1) }, "en", 600);
  assert.match(html, /<h2>Where the feed-in went<\/h2><span class="meta">June 2030 · by day<\/span>/);
  assert.match(html, /Example BEG <b>3\.0 kWh<\/b> 30\.0 %/);
  assert.match(html, /Surplus buyer <b>7\.0 kWh<\/b> 70\.0 %/);
  assert.match(html, /from Jun 3: total only/);
  assert.match(html, /fill="url\(#late\)"/);
  assert.match(html, /<line class="cut"/);
  assert.equal((html.match(/class="hit"/g) || []).length, 30);
  assert.match(html, /<svg width="600" height="220"/);
  // Only the hatched part: no split rows in the legend, no cut line.
  const later = chartData(CONFIG, { "s:total": [row(day(5, 5), 2)] }, day(5, 1), day(6, 1), day(4, 20));
  const only = renderChart(CONFIG, later, { start: day(5, 1), end: day(6, 1) }, "en", 600);
  assert.doesNotMatch(only, /Example BEG <b>/);
  assert.match(only, /total only/);
  assert.doesNotMatch(only, /class="cut"/);
  // Nothing at all.
  const none = renderChart(CONFIG, chartData(CONFIG, {}, day(5, 1), day(6, 1), null), { start: day(5, 1), end: day(6, 1) }, "en");
  assert.match(none, /No community data for this period yet/);
  assert.doesNotMatch(none, /<svg width/);
});

test("render: the 12-month chart shows no period, only the unit", () => {
  const data = chartData(CONFIG, { "s:a": [row(day(3, 2), 1)] }, day(0, 1), day(11, 1), null);
  const html = renderChart({ ...CONFIG, months: 12 }, data, { start: day(0, 1), end: day(11, 1) }, "en");
  assert.match(html, /<span class="meta">by month<\/span>/);
});

test("tooltip: every part, the share of the split, the hatched part; none for an empty day", () => {
  const stats = {
    "s:a": [row(day(5, 1), 1)],
    "s:rest": [row(day(5, 1), 3)],
    "s:total": [row(day(5, 3), 4)],
  };
  const data = chartData(CONFIG, stats, day(5, 1), day(6, 1), day(5, 3));
  const tip = chartTip(CONFIG, data, 0, "en");
  assert.match(tip, /<div class="t">Sat, Jun 1, 2030<\/div>/);
  assert.match(tip, /Example BEG<\/span><span class="v">1\.0 kWh/);
  assert.match(tip, /Total<\/span><span class="v">4\.0 kWh · 25\.0 % to communities/);
  const late = chartTip(CONFIG, data, 2, "en");
  assert.match(late, /no community split yet<\/span><span class="v">4\.0 kWh/);
  assert.doesNotMatch(late, /to communities/);
  assert.equal(chartTip(CONFIG, data, 10, "en"), "");
});

test("grouped: bars side by side, no cutoff, the difference in legend and tooltip", () => {
  const GROUP = {
    title: "Metered vs your feed-in source",
    group: true,
    compare: true,
    parts: [
      { statistic: "s:metered", name: "Metered feed-in", color: "#0b8fd6", share: false },
      { statistic: "s:source", name: "Your feed-in source", color: "#7c5cd6", share: false },
    ],
    text: {
      noData: "No data for this period.",
      info: "Info",
      diff: "Your source vs metered: {pct}",
      by: CONFIG.text.by,
    },
  };
  const stats = {
    "s:metered": [row(day(5, 1), 10), row(day(5, 20), 10)],
    "s:source": [row(day(5, 1), 9.9), row(day(5, 20), 10.3)],
  };
  // The cutoff is ignored: 20 June still counts.
  const data = chartData(GROUP, stats, day(5, 1), day(6, 1), day(5, 3));
  assert.deepEqual([data.cutoff, data.buckets[19].values, data.buckets[19].late], [null, [10, 10.3], 0]);
  const html = renderChart(GROUP, data, { start: day(5, 1), end: day(6, 1) }, "en", 600);
  assert.match(html, /Metered feed-in <b>20\.0 kWh<\/b><\/span>/);
  assert.match(html, /Your source vs metered: \+1\.0 %/);
  assert.doesNotMatch(html, /class="cut"|url\(#late\)/);
  // Two thin bars in the first day's group.
  const first = /<g class="b" data-i="0">(.*?)<\/g>/.exec(html)[1];
  assert.equal((first.match(/<rect /g) || []).length, 2);
  const tip = chartTip(GROUP, data, 0, "en");
  assert.match(tip, /Your source vs metered: -1\.0 %/);
  assert.doesNotMatch(tip, /Total/);
  // No data at all: the plain message, not the community one.
  const none = renderChart(GROUP, chartData(GROUP, {}, day(5, 1), day(6, 1), null), { start: day(5, 1), end: day(6, 1) }, "en");
  assert.match(none, /No data for this period\./);
});

test("latest month with shares: the month of the last complete day, only when this month has none", async () => {
  const { latestShareMonth, openOnLatestShares } = await import(
    "../../custom_components/eg_austria/frontend/eg-austria-dashboard.js"
  );
  const now = new Date(2030, 11, 13);
  // Data complete until 27 Nov: cutoff 28 Nov, open on November.
  assert.deepEqual(latestShareMonth(new Date(2030, 10, 28), now), { start: day(10, 1), end: day(11, 1) });
  // Complete until 30 Nov: cutoff 1 Dec, still November.
  assert.deepEqual(latestShareMonth(new Date(2030, 11, 1), now), { start: day(10, 1), end: day(11, 1) });
  // Shares in December already: stay.
  assert.equal(latestShareMonth(new Date(2030, 11, 5), now), null);
  assert.equal(latestShareMonth(null, now), null);

  const calls = [];
  const collection = (start, end) => ({
    start,
    end,
    setPeriod: (a, b) => calls.push(["set", +a, +b]),
    refresh: () => calls.push(["refresh"]),
  });
  const seen = new Set();
  const thisMonth = collection(day(11, 1), new Date(2031, 0, 1, 0, 0, 0, -1));
  assert.equal(openOnLatestShares(thisMonth, "k", new Date(2030, 10, 28), now, seen), true);
  assert.deepEqual(calls, [["set", +day(10, 1), +day(11, 1) - 1], ["refresh"]]);
  // Once per collection: "Now" afterwards stays on December.
  assert.equal(openOnLatestShares(thisMonth, "k", new Date(2030, 10, 28), now, seen), false);
  assert.equal(calls.length, 2);
  // The user already picked another period: left alone.
  assert.equal(openOnLatestShares(collection(day(8, 1), day(9, 1)), "k2", new Date(2030, 10, 28), now, seen), false);
  // Cutoff not known yet: try again later.
  assert.equal(openOnLatestShares(thisMonth, "k3", null, now, seen), false);
  assert.ok(!seen.has("k3"));
  // An older frontend without setPeriod: nothing happens.
  assert.equal(openOnLatestShares({ start: day(11, 1), end: null }, "k4", new Date(2030, 10, 28), now, seen), false);
});
