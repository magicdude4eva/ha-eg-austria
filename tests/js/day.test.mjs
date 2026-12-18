// The typical day card (#125): sun times, the hourly profile, the best
// window, night feed-in and the rendered card.
import test from "node:test";
import assert from "node:assert/strict";

import {
  sunTimes,
  bestWindow,
  dayProfile,
  renderDayCard,
  dayCardIds,
  buildView,
} from "../../custom_components/eg_austria/frontend/eg-austria-dashboard.js";

const VIENNA = { zone: "Europe/Vienna", lat: 48.21, lon: 16.37 };
// Whole UTC days line up with local days here, so the numbers stay simple.
const UTC = { zone: "UTC", lat: 48.21, lon: 16.37 };
const minutes = (d) => d.getUTCHours() * 60 + d.getUTCMinutes();

test("sun times: Vienna on the longest and the shortest day, within ten minutes", () => {
  const june = sunTimes(2030, 6, 21, VIENNA.lat, VIENNA.lon);
  // About 05:00 and 20:56 local summer time (UTC+2).
  assert.ok(Math.abs(minutes(june.rise) - (3 * 60 + 0)) <= 10);
  assert.ok(Math.abs(minutes(june.set) - (18 * 60 + 56)) <= 10);
  const dec = sunTimes(2030, 12, 21, VIENNA.lat, VIENNA.lon);
  // About 07:44 and 16:06 local winter time (UTC+1).
  assert.ok(Math.abs(minutes(dec.rise) - (6 * 60 + 44)) <= 10);
  assert.ok(Math.abs(minutes(dec.set) - (15 * 60 + 6)) <= 10);
});

test("sun times: none where the sun doesn't set", () => {
  assert.equal(sunTimes(2030, 6, 21, 80, 15), null);
});

const hours = (fn) => Array.from({ length: 24 }, (_, h) => fn(h));

test("best window: the three hours with the highest community share", () => {
  const h = hours((i) => ({ total: 1, community: i >= 10 && i < 13 ? 0.6 : 0.1 }));
  assert.deepEqual(bestWindow(h), { from: 10, to: 13, share: 60 });
});

test("best window: none below the minimum share, none without consumption", () => {
  assert.equal(bestWindow(hours(() => ({ total: 1, community: 0.01 }))), null);
  assert.equal(bestWindow(hours(() => ({ total: 0, community: 0 }))), null);
});

// Two summer days of hourly rows.
const IDS = {
  consumption: "c",
  consumptionCommunity: "cc",
  generation: "g",
  generationCommunity: "gc",
};
const utc = (d, h) => Date.UTC(2030, 5, d, h);
const series = (fn) =>
  [20, 21].flatMap((d) => Array.from({ length: 24 }, (_, h) => ({ start: utc(d, h), change: fn(d, h) })));

test("profile: average per local clock hour over days with data", () => {
  const stats = {
    c: series(() => 1),
    cc: series((d, h) => (h >= 9 && h < 12 ? 0.5 : 0)),
    g: series(() => 0),
    gc: series(() => 0),
  };
  const p = dayProfile(stats, IDS, UTC);
  assert.equal(p.days, 2);
  assert.equal(p.consumption[10].total, 1);
  assert.equal(p.consumption[10].community, 0.5);
  assert.equal(p.consumption[12].community, 0);
  assert.deepEqual({ from: p.best.from, to: p.best.to }, { from: 9, to: 12 });
});

test("profile: a day without any value doesn't count", () => {
  const rows = series(() => 0);
  rows[5] = { start: rows[5].start, change: 2 };
  const p = dayProfile({ c: rows, cc: [], g: [], gc: [] }, IDS, UTC);
  assert.equal(p.days, 1);
  assert.equal(p.consumption[5].total, 2);
});

test("night feed-in: split by sun, with the community share of each part", () => {
  // Feed-in 1 kWh every hour; the community takes all of it at night and
  // half of it by day. Midsummer in Vienna: night is 19-03 UTC or so.
  const stats = {
    c: series(() => 1),
    cc: [],
    g: series(() => 1),
    gc: series((d, h) => {
      return h >= 19 || h < 3 ? 1 : 0.5;
    }),
  };
  const n = dayProfile(stats, IDS, UTC).night;
  assert.ok(n.share > 25 && n.share < 40, `night is about a third of the day: ${n.share}`);
  assert.equal(Math.round(n.nightShare), 100);
  assert.equal(Math.round(n.dayShare), 50);
  assert.equal(n.hours[1], true);
  assert.equal(n.hours[12], false);
  assert.ok(n.best >= 19 || n.best < 3);
});

test("profile: no data gives zero days", () => {
  assert.equal(dayProfile({}, IDS, UTC).days, 0);
});

const CONFIG = {
  title: "Typical day",
  consumption: "c",
  consumption_community: "cc",
  generation: "g",
  generation_community: "gc",
  text: {
    info: "Info",
    noData: "No complete days in this period.",
    meta: "Average of {days} days, {period}",
    consumption: "Consumption by hour",
    feedIn: "Feed-in by hour",
    dayFrom: "From communities",
    dayTo: "To communities",
    supplier: "Supplier",
    surplusBuyer: "Surplus buyer",
    night: "Sun down",
    best: "Best time: {from} h, {pct}.",
    noWindow: "No window.",
    nightLine: "Night: {pct}, {night} to communities (day {day}).",
    noNight: "No night feed-in.",
    nightBest: "Best night hour: {hour} h.",
  },
};

test("card: lists both charts, the best window and the night line", () => {
  const stats = {
    c: series(() => 1),
    cc: series((d, h) => (h >= 9 && h < 12 ? 0.5 : 0)),
    g: series(() => 1),
    gc: series(() => 1),
  };
  const html = renderDayCard(CONFIG, dayProfile(stats, IDS, UTC), "Jun 20–21, 2030", "en", 600);
  assert.match(html, /Consumption by hour/);
  assert.match(html, /Feed-in by hour/);
  assert.match(html, /Best time: 09–12 h, 50%\./);
  assert.match(html, /Night: /);
  assert.match(html, /Average of 2 days, Jun 20–21, 2030/);
  assert.equal((html.match(/<svg /g) || []).length, 2);
});

test("card: no complete days shows the hint, no chart", () => {
  const html = renderDayCard(CONFIG, dayProfile({}, IDS, UTC), "Jun 20–21, 2030", "en", 600);
  assert.match(html, /No complete days in this period\./);
  assert.doesNotMatch(html, /<svg /);
});

test("card: only the directions that are configured", () => {
  const stats = { c: series(() => 1), cc: [], g: [], gc: [] };
  const only = { ...CONFIG, generation: null, generation_community: null };
  const html = renderDayCard(only, dayProfile(stats, IDS, UTC), "Jun 20–21, 2030", "en", 600);
  assert.match(html, /Consumption by hour/);
  assert.doesNotMatch(html, /Feed-in by hour/);
  assert.deepEqual(dayCardIds(only), ["c", "cc"]);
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

test("view: the card appears with the four statistics, and not without them", () => {
  const full = buildView(
    ENTRY({
      consumption: "x:c",
      consumption_from_community: "x:cc",
      generation: "x:g",
      generation_to_community: "x:gc",
    }),
    { language: "en" }
  );
  const day = cardsOf(full).find((c) => c.type === "custom:eg-austria-day-card");
  assert.ok(day);
  assert.equal(day.consumption, "x:c");
  assert.equal(day.generation_community, "x:gc");
  const none = buildView(ENTRY({}), { language: "en" });
  assert.equal(cardsOf(none).find((c) => c.type === "custom:eg-austria-day-card"), undefined);
});
