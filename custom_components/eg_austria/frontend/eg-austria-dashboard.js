// EG Austria (unofficial): "Energy community" dashboard strategy (#52, #61).
//
// Served by the integration and loaded on every frontend start. Registers
// `custom:eg-austria` for Settings -> Dashboards -> Add dashboard. On each
// load it asks `eg_austria/dashboard_config` which statistics, comparison
// sources and sensors exist, and builds core cards only from that: cards for
// sources that aren't set are left out. Read-only; nothing is written.
//
// Layout (#61, #121): the delay banner, the import status in one row (#63),
// then a date picker that opens on this month. Cards of our own follow the
// picker: the overview card (tiles for import, feed-in, cost and income with
// a bar per community, then consumption, PV, community balance and savings)
// and one card per community. The by-day
// split and the meter check follow it too; the 12-month charts don't. Charts
// sit in pairs on a wide screen. With money statistics (#75) both cards show
// € next to the kWh, marked settled or provisional.

const STRATEGY_TYPE = "eg-austria";
const OVERVIEW_TAG = "eg-austria-overview-card";
// Replaced by the overview card in #121; kept so that a dashboard taken
// over with "Take control" shows a hint instead of an error.
const OLD_PERIOD_TAG = "eg-austria-period-card";
const COMMUNITY_TAG = "eg-austria-community-card";
const STATUS_TAG = "eg-austria-status-card";
const ROW_TAG = "eg-austria-row-card";
const CHART_TAG = "eg-austria-chart-card";
const DAY_TAG = "eg-austria-day-card";
const TREND_TAG = "eg-austria-trend-card";
const DOCS_URL =
  "https://github.com/magicdude4eva/ha-eg-austria#energy-community-dashboard";
// A group of houses: members of an energy community sharing their energy.
const ICON = "mdi:home-group";

// Series colours, the same in every chart.
const COLORS = {
  communities: ["#2f7fd1", "#2aa876", "#8e6bd6", "#d1497a", "#16a2b8"],
  surplus: "#e0a030",
  supplier: "#9aa3ad",
  pv: "#f2c94c",
  metered: "#0b8fd6",
  source: "#7c5cd6",
  meterTotal: "#6c757f",
};

const TEXT = {
  en: {
    name: "EG Austria energy community",
    title: "Energy community",
    description:
      "Community shares, feed-in and import split, and the import status of the EG Austria integration.",
    none: "No EG Austria entry is loaded. Set up the integration first.",
    starting: "Home Assistant is still starting. This dashboard appears once startup is finished.",
    dateFormat: "%-d %b %Y",
    delaysCommunity: "Community shares are complete until <b>{date}</b>",
    delaysMeter: ", meter values until <b>{date}</b>",
    delaysTail:
      ". Later days show feed-in and import without the community split yet.",
    status: "Import status",
    dataCompleteUntil: "Data complete until",
    meterDataUntil: "Meter data until",
    lastRun: "Last run",
    lastImport: "Last import",
    tokenExpires: "Token expires",
    energyDashboard: "Energy dashboard",
    importTitle: "Import",
    feedInTitle: "Feed-in",
    pvTitle: "PV",
    importSay: "Communities covered {pct} of your import",
    feedInSay: "Communities took {pct} of your feed-in",
    total: "Total",
    until: "so far, until {date}",
    noData: "No community data for this period yet.",
    best: "Best day {date}: {kwh}",
    infoTotals:
      "Totals for the picked period, counted up to Data complete until, so all numbers cover the same days. Each tile shows the communities' part, its share of the total and the previous period; hover a row for the previous period and the best day.",
    infoCost: "Cost: what you paid each community; the rest is your supplier's energy cost (energy only, from your supplier price).",
    infoIncome: "Income: what each community paid you; the rest is your surplus income (from your surplus price).",
    costTitle: "Cost",
    incomeTitle: "Income",
    costSay: "Communities were {pct} of your energy cost",
    incomeSay: "Communities paid {pct} of your feed-in income",
    ofTotal: "of {value} in total",
    totalConsumption: "Total consumption",
    fromCommunities: "{pct} from communities",
    usedYourself: "{pct} used yourself",
    balance: "Community balance",
    balanceSay: "income minus cost",
    infoBalance: "Community balance: what the communities paid you minus what you paid them. Negative when you draw more than you feed in.",
    savedVsSupplier: "Saved vs supplier",
    savingsSay: "energy only, no grid fees",
    replaced:
      "This card was replaced by the overview card. Remove it, or add the dashboard again to get the new cards.",
    infoImport: "Import: what each community supplied; the rest came from your supplier.",
    infoFeedIn: "Feed-in: what each community took; the rest went to the surplus buyer.",
    infoPv: "PV: production minus metered feed-in is what you used yourself.",
    infoCommunity:
      "kWh this community took from your feed-in and supplied to you in the picked period, and their share of all your feed-in and import. Counted up to Data complete until.",
    ofFeedIn: "{pct} of your feed-in",
    ofImport: "{pct} of your import",
    toCommunities: "Fed into communities",
    fedIn: "Fed in",
    drawn: "Drawn",
    last12: "Last 12 months",
    checks: "Your own sources",
    feedInSplit: "Where the feed-in went",
    importSplit: "Where the import came from",
    byMonth: "by month",
    byDay: "by day",
    byHour: "by hour",
    toCommunityShare: "{pct} to communities",
    chartLate: "from {date}: total only",
    chartNoSplit: "no community split yet",
    chartNoData: "No data for this period.",
    chartDiff: "Your source vs metered: {pct}",
    infoCheck:
      "Metered values from EG Austria next to your own source, per day (per hour for a single day, per month for a longer period). They usually agree within about 1 %; the legend shows the difference over the whole period, the tooltip per bar.",
    infoPvChart:
      "By month: PV production from your source, the metered feed-in and what the communities took. PV minus feed-in is what you used yourself. The community part counts only up to Data complete until.",
    infoChart:
      "kWh per day (per hour for a single day, per month for a longer period). Days from Data complete until on have no community split yet: their bar shows only the total, hatched. The legend counts only days with a split, like the tiles.",
    surplusBuyer: "Surplus buyer",
    supplier: "Supplier",
    pvComparison: "PV production, feed-in and communities",
    pv: "PV production",
    meteredFeedIn: "Metered feed-in",
    meteredConsumption: "Metered consumption",
    yourFeedIn: "Your feed-in source",
    yourConsumption: "Your grid consumption source",
    feedInCheck: "Metered vs your feed-in source",
    consumptionCheck: "Metered vs your grid consumption source",
    cost: "Cost",
    saved: "Saved",
    income: "Income",
    settled: "settled",
    provisional: "provisional",
    partlySettled: "partly settled",
    typicalDay: "Typical day",
    dayMeta: "Average of {days} days, {period}",
    dayConsumption: "Consumption by hour",
    dayFeedIn: "Feed-in by hour",
    dayFrom: "From communities",
    dayTo: "To communities",
    dayNight: "Sun down",
    dayBest: "Best time for big consumers: {from} h, {pct} from communities.",
    dayNoWindow: "No time of day with a noticeable community share yet.",
    dayNightLine: "Feed-in while the sun is down: {pct} of your feed-in, {night} of it to communities (daytime: {day}).",
    dayNoNight: "No feed-in while the sun is down in this period.",
    dayNightBest: "Best night hour: {hour} h.",
    dayNoData: "No complete days in this period.",
    infoDay:
      "Average day of the picked period (up to Data complete until), in kWh per hour, from the stored hourly values. Days without any value are left out. The dashed frame marks the best three hours (between 06 and 22 h) in which most of your consumption came from the communities: a good time for the washing machine or the car. Grey hours are night, from sunrise and sunset at your Home Assistant location; feed-in then is typically from a home battery.",
    trendTitle: "Community share by month",
    trendBoth: "Both",
    trendImport: "Import",
    trendFeedIn: "Feed-in",
    trendSubBoth: "Share of your consumption from the communities and of your feed-in to them.",
    trendSubImport: "Share of your consumption that came from the communities.",
    trendSubFeedIn: "Share of your feed-in that went to the communities.",
    trendPrev: "Same month a year earlier",
    trendSoFar: "month so far",
    trendNoData: "No months with community data yet.",
    infoTrend:
      "Per month, the share of your consumption from the communities (Import) or of your feed-in to the communities (Feed-in), with the same month a year earlier as a ring and line once the history reaches back that far (single views; Both shows the two shares side by side). Counted only up to Data complete until: a month with a split for part of its days is drawn hatched (month so far). The first month of the history is left out because it starts mid-month.",
    infoMoney:
      "€: community amounts are provisional until EG Austria settles the month, then they match the invoice. They differ from the portal's Energieanalyse, which prices Zero kWh at the standard rate. Surplus uses your surplus price; supplier cost (energy only, no grid fees) and savings use your supplier price (options).",
  },
  de: {
    name: "EG Austria Energiegemeinschaft",
    title: "Energiegemeinschaft",
    description:
      "Gemeinschaftsanteile, Aufteilung von Einspeisung und Bezug und der Importstatus der EG-Austria-Integration.",
    none: "Kein EG-Austria-Eintrag ist geladen. Richte zuerst die Integration ein.",
    starting: "Home Assistant startet noch. Dieses Dashboard erscheint, sobald der Start abgeschlossen ist.",
    dateFormat: "%-d.%-m.%Y",
    delaysCommunity: "Gemeinschaftsanteile sind vollständig bis <b>{date}</b>",
    delaysMeter: ", Zählerwerte bis <b>{date}</b>",
    delaysTail:
      ". Spätere Tage zeigen Einspeisung und Bezug noch ohne Gemeinschaftsaufteilung.",
    status: "Importstatus",
    dataCompleteUntil: "Daten vollständig bis",
    meterDataUntil: "Zählerdaten bis",
    lastRun: "Letzter Lauf",
    lastImport: "Letzter Import",
    tokenExpires: "Token läuft ab",
    energyDashboard: "Energie-Dashboard",
    importTitle: "Bezug",
    feedInTitle: "Einspeisung",
    pvTitle: "PV",
    importSay: "Gemeinschaften deckten {pct} deines Bezugs",
    feedInSay: "Gemeinschaften nahmen {pct} deiner Einspeisung",
    total: "Gesamt",
    until: "bisher, bis {date}",
    noData: "Für diesen Zeitraum gibt es noch keine Gemeinschaftsdaten.",
    best: "Bester Tag {date}: {kwh}",
    infoTotals:
      "Summen für den gewählten Zeitraum, gezählt bis Daten vollständig bis, damit alle Zahlen dieselben Tage abdecken. Jede Kachel zeigt den Anteil der Gemeinschaften, seinen Prozentsatz und den Vorzeitraum; fahre über eine Zeile für den Vorzeitraum und den besten Tag.",
    infoCost: "Kosten: was du jeder Gemeinschaft bezahlt hast; der Rest sind die Energiekosten beim Lieferanten (nur Energie, aus deinem Lieferantenpreis).",
    infoIncome: "Ertrag: was dir jede Gemeinschaft bezahlt hat; der Rest ist dein Überschuss-Ertrag (aus deinem Überschusspreis).",
    costTitle: "Kosten",
    incomeTitle: "Ertrag",
    costSay: "Gemeinschaften waren {pct} deiner Energiekosten",
    incomeSay: "Gemeinschaften zahlten {pct} deines Einspeise-Ertrags",
    ofTotal: "von {value} gesamt",
    totalConsumption: "Gesamtverbrauch",
    fromCommunities: "{pct} aus Gemeinschaften",
    usedYourself: "{pct} selbst verbraucht",
    balance: "Gemeinschafts-Saldo",
    balanceSay: "Ertrag minus Kosten",
    infoBalance: "Gemeinschafts-Saldo: was dir die Gemeinschaften bezahlt haben minus was du ihnen bezahlt hast. Negativ, wenn du mehr beziehst als einspeist.",
    savedVsSupplier: "Gespart ggü. Lieferant",
    savingsSay: "nur Energie, ohne Netzentgelte",
    replaced:
      "Diese Karte wurde durch die Übersichtskarte ersetzt. Entferne sie oder füge das Dashboard neu hinzu, um die neuen Karten zu bekommen.",
    infoImport: "Bezug: was jede Gemeinschaft geliefert hat; der Rest kam vom Lieferanten.",
    infoFeedIn:
      "Einspeisung: was jede Gemeinschaft abgenommen hat; der Rest ging an den Überschussabnehmer.",
    infoPv: "PV: Erzeugung minus gemessene Einspeisung ist, was du selbst verbraucht hast.",
    infoCommunity:
      "kWh, die diese Gemeinschaft im gewählten Zeitraum von deiner Einspeisung abgenommen und dir geliefert hat, und ihr Anteil an deiner gesamten Einspeisung und deinem Bezug. Gezählt bis Daten vollständig bis.",
    ofFeedIn: "{pct} deiner Einspeisung",
    ofImport: "{pct} deines Bezugs",
    toCommunities: "An Gemeinschaften eingespeist",
    fedIn: "Eingespeist",
    drawn: "Bezogen",
    last12: "Letzte 12 Monate",
    checks: "Deine eigenen Quellen",
    feedInSplit: "Wohin die Einspeisung ging",
    importSplit: "Woher der Bezug kam",
    byMonth: "pro Monat",
    byDay: "pro Tag",
    byHour: "pro Stunde",
    toCommunityShare: "{pct} an Gemeinschaften",
    chartLate: "ab {date}: nur Summe",
    chartNoSplit: "noch ohne Gemeinschaftsaufteilung",
    chartNoData: "Keine Daten für diesen Zeitraum.",
    chartDiff: "Deine Quelle zu gemessen: {pct}",
    infoCheck:
      "Gemessene Werte von EG Austria neben deiner eigenen Quelle, pro Tag (pro Stunde für einen einzelnen Tag, pro Monat für längere Zeiträume). Meist stimmen sie auf etwa 1 % überein; die Legende zeigt die Abweichung über den ganzen Zeitraum, der Tooltip pro Balken.",
    infoPvChart:
      "Pro Monat: PV-Erzeugung deiner Quelle, die gemessene Einspeisung und was die Gemeinschaften übernommen haben. PV minus Einspeisung ist dein Eigenverbrauch. Der Gemeinschaftsanteil zählt nur bis Daten vollständig bis.",
    infoChart:
      "kWh pro Tag (pro Stunde für einen einzelnen Tag, pro Monat für längere Zeiträume). Tage ab Daten vollständig bis haben noch keine Gemeinschaftsaufteilung: ihr Balken zeigt nur die Summe, schraffiert. Die Legende zählt nur Tage mit Aufteilung, wie die Kacheln.",
    surplusBuyer: "Überschussabnehmer",
    supplier: "Lieferant",
    pvComparison: "PV-Erzeugung, Einspeisung und Gemeinschaften",
    pv: "PV-Erzeugung",
    meteredFeedIn: "Gemessene Einspeisung",
    meteredConsumption: "Gemessener Bezug",
    yourFeedIn: "Deine Einspeisequelle",
    yourConsumption: "Deine Netzbezugsquelle",
    feedInCheck: "Gemessen vs. deine Einspeisequelle",
    consumptionCheck: "Gemessen vs. deine Netzbezugsquelle",
    cost: "Kosten",
    saved: "Gespart",
    income: "Ertrag",
    settled: "abgerechnet",
    provisional: "vorläufig",
    partlySettled: "teilweise abgerechnet",
    typicalDay: "Typischer Tag",
    dayMeta: "Durchschnitt von {days} Tagen, {period}",
    dayConsumption: "Bezug pro Stunde",
    dayFeedIn: "Einspeisung pro Stunde",
    dayFrom: "Aus Gemeinschaften",
    dayTo: "An Gemeinschaften",
    dayNight: "Sonne unten",
    dayBest: "Beste Zeit für große Verbraucher: {from} Uhr, {pct} aus Gemeinschaften.",
    dayNoWindow: "Noch keine Tageszeit mit nennenswertem Gemeinschaftsanteil.",
    dayNightLine: "Einspeisung bei untergegangener Sonne: {pct} deiner Einspeisung, davon {night} an Gemeinschaften (tagsüber: {day}).",
    dayNoNight: "In diesem Zeitraum keine Einspeisung bei untergegangener Sonne.",
    dayNightBest: "Beste Nachtstunde: {hour} Uhr.",
    dayNoData: "Keine vollständigen Tage in diesem Zeitraum.",
    infoDay:
      "Durchschnittlicher Tag des gewählten Zeitraums (bis Daten vollständig bis), in kWh pro Stunde, aus den gespeicherten Stundenwerten. Tage ohne Werte zählen nicht. Der gestrichelte Rahmen markiert die besten drei Stunden (zwischen 06 und 22 Uhr), in denen der größte Teil deines Bezugs aus den Gemeinschaften kam: ein guter Zeitpunkt für Waschmaschine oder Auto. Graue Stunden sind Nacht, nach Sonnenauf- und -untergang am Standort von Home Assistant; die Einspeisung dann kommt typisch aus einem Heimspeicher.",
    trendTitle: "Gemeinschaftsanteil pro Monat",
    trendBoth: "Beides",
    trendImport: "Bezug",
    trendFeedIn: "Einspeisung",
    trendSubBoth: "Anteil deines Bezugs aus den Gemeinschaften und deiner Einspeisung an sie.",
    trendSubImport: "Anteil deines Bezugs, der aus den Gemeinschaften kam.",
    trendSubFeedIn: "Anteil deiner Einspeisung, der an die Gemeinschaften ging.",
    trendPrev: "Gleicher Monat im Vorjahr",
    trendSoFar: "Monat bisher",
    trendNoData: "Noch keine Monate mit Gemeinschaftsdaten.",
    infoTrend:
      "Pro Monat der Anteil deines Bezugs aus den Gemeinschaften (Bezug) oder deiner Einspeisung an die Gemeinschaften (Einspeisung), mit dem gleichen Monat im Vorjahr als Ring und Linie, sobald die Historie so weit zurückreicht (Einzelansichten; Beides zeigt die zwei Anteile nebeneinander). Gezählt nur bis Daten vollständig bis: ein Monat mit Aufteilung für einen Teil seiner Tage ist schraffiert (Monat bisher). Der erste Monat der Historie fehlt, weil er mitten im Monat beginnt.",
    infoMoney:
      "€: Gemeinschaftsbeträge sind vorläufig, bis EG Austria den Monat abrechnet; danach entsprechen sie der Rechnung. Sie weichen von der Energieanalyse im Portal ab, die Zero-kWh zum Standardtarif bewertet. Der Überschuss nutzt deinen Überschusspreis, Lieferantenkosten (nur Energie, ohne Netzentgelte) und Ersparnis deinen Lieferantenpreis (Optionen).",
  },
};

const language = (hass) =>
  ((hass && hass.locale && hass.locale.language) || "en").split("-")[0];
const text = (hass) => TEXT[language(hass)] || TEXT.en;

// An unhandled rejection is console noise and leaves the card on an old or
// empty state with no hint why; every async chain logs here instead.
const logError = (where, err) => console.error(`[eg-austria] ${where}:`, err);

// Shown pre-filled in the "Add dashboard" dialog (frontend 2026.11+).
export const createSuggestions = (hass) => ({ title: text(hass).title, icon: ICON });

// Sections view, 4 columns on a wide screen. A section spanning all 4 has a
// 48-column grid, so `columns: 12` is a quarter there and the full width on
// a phone (one 12-column section).
const MAX_COLUMNS = 4;
const FULL = { columns: "full" };

const section = (cards, span = MAX_COLUMNS) =>
  cards.length ? { type: "grid", column_span: span, cards } : null;
const heading = (title) => ({ type: "heading", heading: title });

// --- Banner ---------------------------------------------------------------

const delayBanner = (entry, t) => {
  const e = entry.entities;
  if (!e.data_complete_until) return null;
  const parse = (name, entity) =>
    `{%- set ${name} = as_datetime(states('${entity}'), None) -%}`;
  const show = (name, entity) =>
    `{{ ${name}.strftime('${t.dateFormat}') if ${name} else states('${entity}') }}`;
  let head = parse("c", e.data_complete_until);
  let body = t.delaysCommunity.replace("{date}", show("c", e.data_complete_until));
  if (e.meter_data_until) {
    head += parse("m", e.meter_data_until);
    body += `{%- if m %}${t.delaysMeter.replace(
      "{date}",
      show("m", e.meter_data_until)
    )}{% endif -%}`;
  }
  return {
    type: "markdown",
    text_only: true,
    grid_options: FULL,
    content: `${head}<ha-alert alert-type="info">${body}${t.delaysTail}</ha-alert>`,
  };
};

// --- Status ----------------------------------------------------------------

// One row above the picker (#63), drawn by the status card below: Last run
// in colour, timestamps as dates (Token expires shows when, not "in a year").
const STATUS_ITEMS = [
  ["data_complete_until", "dataCompleteUntil"],
  ["meter_data_until", "meterDataUntil"],
  ["last_run_status", "lastRun", "run"],
  ["last_import", "lastImport"],
  ["token_expires", "tokenExpires", "token"],
];

const statusCard = (entry, t) => ({
  type: `custom:${STATUS_TAG}`,
  title: t.status,
  items: STATUS_ITEMS.filter(([key]) => entry.entities[key]).map(([key, name, kind]) => ({
    entity: entry.entities[key],
    name: t[name],
    ...(kind ? { kind } : {}),
  })),
  link: { name: t.energyDashboard, url: "/energy" },
  grid_options: FULL,
});

// --- Picked period ---------------------------------------------------------

// The frontend remembers the last preset per date picker in the browser
// (`energy-default-period-_<collection key>`) and opens on "Today" without
// one, which has no community data yet. Seed "This month" once, only when
// nothing is stored: a browser preference, not Home Assistant config. If the
// frontend renames the key, the picker just opens on "Today" again.
// The key differs from 0.1.2's (`energy_eg_austria_<site>`), whose picker
// opened on "Today" and may have left a day preset stored in the browser.
export const collectionKey = (entry) => `energy_eg_austria_${entry.site}_dashboard`;
export const DEFAULT_PERIOD = "this_month";

export const seedDefaultPeriod = (key, storage) => {
  try {
    const store =
      storage || (typeof localStorage !== "undefined" ? localStorage : null);
    const name = `energy-default-period-_${key}`;
    if (store && !store.getItem(name)) store.setItem(name, DEFAULT_PERIOD);
  } catch (err) {
    // Storage blocked (private window, policy): the picker opens on today.
  }
};

const picked = (collection) => ({
  energy_date_selection: true,
  collection_key: collection,
});

// Cards two per row in one row card (#121), the odd last one across the
// row, one per row on a narrow screen. Grid options of a half-width card
// can't do that: in a 3-column view a 24-column card is two thirds wide.
const rowCard = (cards) =>
  cards.length
    ? { type: `custom:${ROW_TAG}`, cards: cards.map(({ grid_options, ...c }) => c), grid_options: FULL }
    : null;

const communityColor = (i) => COLORS.communities[i % COLORS.communities.length];

// Labels the cards of our own need; the strategy passes them in the config.
const cardText = (t, info) => ({ total: t.total, until: t.until, noData: t.noData, info });

// € (#75): `money` is the € statistic of a part or line, `settle` the
// community settlements ({ slug, direction }) that make it final. Without
// `settle` (surplus income) there is no settled / provisional marker.
const settlesOf = (entry, direction) =>
  entry.communities.map((c) => ({ slug: c.slug, direction }));

const hasMoney = (entry) =>
  Object.keys(entry.statistics).some((k) => k.endsWith("_eur")) ||
  Object.values(entry.community_statistics).some((stats) =>
    Object.keys(stats || {}).some((k) => k.endsWith("_eur"))
  );
const moneyText = (t) => ({
  settled: t.settled,
  provisional: t.provisional,
  partlySettled: t.partlySettled,
});

// The four splits of the overview card (#121): import, feed-in,
// cost and income. Each has one part per community and the rest (supplier,
// surplus buyer); the community parts give the share. Cost and income need
// € statistics; without them only import and feed-in are shown.
const communitySplit = (entry, quantity, direction) =>
  entry.communities
    .map((c, i) => {
      const stats = entry.community_statistics[c.slug] || {};
      return (
        stats[quantity] && {
          name: c.name,
          statistic: stats[quantity],
          color: communityColor(i),
          share: true,
          settle: [{ slug: c.slug, direction }],
        }
      );
    })
    .filter(Boolean);

const rest = (statistic, name, color) => statistic && { name, statistic, color };

export const flows = (entry, t) => {
  const s = entry.statistics;
  return [
    {
      title: t.importTitle,
      unit: "kwh",
      say: t.importSay,
      info: t.infoImport,
      parts: [
        ...communitySplit(entry, "consumption_from_community", "consumption"),
        rest(s.consumption_from_supplier, t.supplier, COLORS.supplier),
      ],
    },
    {
      title: t.feedInTitle,
      unit: "kwh",
      say: t.feedInSay,
      info: t.infoFeedIn,
      parts: [
        ...communitySplit(entry, "generation_to_community", "generation"),
        rest(s.generation_to_surplus, t.surplusBuyer, COLORS.surplus),
      ],
    },
    {
      title: t.costTitle,
      unit: "eur",
      say: t.costSay,
      info: t.infoCost,
      parts: [
        ...communitySplit(entry, "consumption_eur", "consumption"),
        rest(s.supplier_eur, t.supplier, COLORS.supplier),
      ],
    },
    {
      title: t.incomeTitle,
      unit: "eur",
      say: t.incomeSay,
      info: t.infoIncome,
      parts: [
        ...communitySplit(entry, "feed_in_eur", "generation"),
        rest(s.surplus_eur, t.surplusBuyer, COLORS.surplus),
      ],
    },
  ]
    .map((f) => ({ ...f, parts: f.parts.filter(Boolean) }))
    .filter((f) => f.parts.some((p) => p.share));
};

// The small tiles under the four: total consumption, PV, the community
// balance (income minus cost from communities) and the savings.
export const statTiles = (entry, t) => {
  const s = entry.statistics;
  const tiles = [];
  if (s.consumption) {
    tiles.push({
      title: t.totalConsumption,
      unit: "kwh",
      statistic: s.consumption,
      part: s.consumption_from_community,
      say: t.fromCommunities,
    });
  }
  if (entry.sources.pv && s.generation) {
    tiles.push({
      title: t.pv,
      unit: "kwh",
      statistic: entry.sources.pv,
      part: entry.sources.pv,
      partMinus: s.generation,
      say: t.usedYourself,
      info: t.infoPv,
    });
  }
  if (s.feed_in_eur && s.consumption_eur) {
    tiles.push({
      title: t.balance,
      unit: "eur",
      statistic: s.feed_in_eur,
      minus: s.consumption_eur,
      signed: true,
      say: t.balanceSay,
      info: t.infoBalance,
      settle: [...settlesOf(entry, "generation"), ...settlesOf(entry, "consumption")],
    });
  }
  if (s.import_savings_eur) {
    tiles.push({
      title: t.savedVsSupplier,
      unit: "eur",
      statistic: s.import_savings_eur,
      signed: true,
      say: t.savingsSay,
      settle: settlesOf(entry, "consumption"),
    });
  }
  return tiles;
};

const pickerCardBase = (entry, t, collection, tag, info, size) => ({
  type: `custom:${tag}`,
  collection_key: collection,
  complete_until: entry.entities.data_complete_until || null,
  grid_options: size,
  ...(hasMoney(entry) ? { settled: entry.settled || {} } : {}),
  text: {
    ...cardText(t, info),
    best: t.best,
    ofTotal: t.ofTotal,
    ...(hasMoney(entry) ? { ...moneyText(t), moneyInfo: t.infoMoney } : {}),
  },
});

const overviewCard = (entry, t, collection) => {
  const list = flows(entry, t);
  if (!list.length) return null;
  return {
    ...pickerCardBase(entry, t, collection, OVERVIEW_TAG, t.infoTotals, FULL),
    flows: list,
    tiles: statTiles(entry, t),
  };
};

// One small card per community (a meter can be in up to five): kWh fed in
// and drawn for the picked period, as a share of all feed-in and import.
const communityCards = (entry, t, collection) =>
  entry.communities
    .map((c, i) => {
      const stats = entry.community_statistics[c.slug] || {};
      const s = entry.statistics;
      const rows = [
        [
          stats.generation_to_community,
          t.fedIn,
          s.generation,
          t.ofFeedIn,
          { money: stats.feed_in_eur, direction: "generation" },
        ],
        [
          stats.consumption_from_community,
          t.drawn,
          s.consumption,
          t.ofImport,
          { money: stats.consumption_eur, saved: stats.import_savings_eur, direction: "consumption" },
        ],
      ]
        .filter(([statistic]) => statistic)
        .map(([statistic, name, total, of, eur]) => {
          const row = { statistic, name, total: total || null, of };
          if (eur.money) {
            row.money = eur.money;
            row.settle = [{ slug: c.slug, direction: eur.direction }];
            if (eur.saved) row.saved = eur.saved;
          }
          return row;
        });
      if (!rows.length) return null;
      const card = {
        type: `custom:${COMMUNITY_TAG}`,
        collection_key: collection,
        complete_until: entry.entities.data_complete_until || null,
        name: c.name,
        color: communityColor(i),
        rows,
        text: cardText(t, t.infoCommunity),
      };
      if (rows.some((r) => r.money)) {
        card.settled = entry.settled || {};
        card.text = { ...card.text, ...moneyText(t), saved: t.saved, moneyInfo: t.infoMoney };
      }
      return card;
    })
    .filter(Boolean);

const pickerSection = (entry, t, collection) =>
  section(
    [
      delayBanner(entry, t),
      statusCard(entry, t),
      { type: "energy-date-selection", collection_key: collection, grid_options: FULL },
      overviewCard(entry, t, collection),
      rowCard(communityCards(entry, t, collection)),
    ].filter(Boolean)
  );

// --- Charts ---------------------------------------------------------------

// The parts of a split: one per community (shares), then the rest.
const splitParts = (entry, quantity, rest, restName, restColor) =>
  [
    ...entry.communities.map((c, i) => ({
      statistic: (entry.community_statistics[c.slug] || {})[quantity],
      name: c.name,
      color: communityColor(i),
      share: true,
    })),
    { statistic: entry.statistics[rest], name: restName, color: restColor, share: false },
  ].filter((p) => p.statistic);

const splits = (entry, t) =>
  [
    [
      t.feedInSplit,
      splitParts(entry, "generation_to_community", "generation_to_surplus", t.surplusBuyer, COLORS.surplus),
      t.toCommunityShare,
      "generation",
    ],
    [
      t.importSplit,
      splitParts(entry, "consumption_from_community", "consumption_from_supplier", t.supplier, COLORS.supplier),
      t.fromCommunities,
      "consumption",
    ],
  ].filter(([, parts]) => parts.length);

const chartCard = (entry, t, title, parts, say, total, source) => ({
  type: `custom:${CHART_TAG}`,
  title,
  ...source,
  total: entry.statistics[total] || null,
  complete_until: entry.entities.data_complete_until || null,
  parts,
  text: {
    say,
    total: t.total,
    late: t.chartLate,
    noSplit: t.chartNoSplit,
    noData: t.noData,
    info: t.infoChart,
    by: { hour: t.byHour, day: t.byDay, month: t.byMonth },
  },
});

// The split for the picked period (by day for a month, by hour for a day).
const pickedChartsSection = (entry, t, collection) => {
  const cards = splits(entry, t).map(([title, parts, say, total]) =>
    chartCard(entry, t, title, parts, say, total, { collection_key: collection })
  );
  return cards.length ? section([rowCard(cards)]) : null;
};

// Trend (#127): the community share per month with the year before.
const trendCard = (entry, t) => {
  const s = entry.statistics;
  const consumption = s.consumption && s.consumption_from_community;
  const generation = s.generation && s.generation_to_community;
  if (!consumption && !generation) return null;
  return {
    type: `custom:${TREND_TAG}`,
    title: t.trendTitle,
    consumption: consumption ? s.consumption : null,
    consumption_community: consumption ? s.consumption_from_community : null,
    generation: generation ? s.generation : null,
    generation_community: generation ? s.generation_to_community : null,
    complete_until: entry.entities.data_complete_until || null,
    text: {
      info: t.infoTrend,
      noData: t.trendNoData,
      both: t.trendBoth,
      import: t.trendImport,
      feedIn: t.trendFeedIn,
      subBoth: t.trendSubBoth,
      subImport: t.trendSubImport,
      subFeedIn: t.trendSubFeedIn,
      last12: t.last12,
      prev: t.trendPrev,
      soFar: t.trendSoFar,
    },
  };
};

const monthChartsSection = (entry, t) => {
  const cards = [
    ...splits(entry, t).map(([title, parts, say, total]) =>
      chartCard(entry, t, title, parts, say, total, { months: 12 })
    ),
    trendCard(entry, t),
  ].filter(Boolean);
  return cards.length ? section([heading(t.last12), rowCard(cards)]) : null;
};

// Own sources (#121): the same chart with bars side by side. Metered and
// source values agree within about 1 %, so the check charts also show the
// difference.
const groupCard = (entry, t, title, parts, source, info, compare) => ({
  type: `custom:${CHART_TAG}`,
  title,
  ...source,
  group: true,
  ...(compare ? { compare: true } : {}),
  parts: parts
    .filter(([statistic]) => statistic)
    .map(([statistic, name, color]) => ({ statistic, name, color, share: false })),
  text: {
    noData: t.chartNoData,
    info,
    diff: t.chartDiff,
    by: { hour: t.byHour, day: t.byDay, month: t.byMonth },
  },
});

// Typical day (#125): follows the picker like the charts.
const dayCard = (entry, t, collection) => {
  const s = entry.statistics;
  const consumption = s.consumption && s.consumption_from_community;
  const generation = s.generation && s.generation_to_community;
  if (!consumption && !generation) return null;
  return {
    type: `custom:${DAY_TAG}`,
    title: t.typicalDay,
    collection_key: collection,
    consumption: consumption ? s.consumption : null,
    consumption_community: consumption ? s.consumption_from_community : null,
    generation: generation ? s.generation : null,
    generation_community: generation ? s.generation_to_community : null,
    complete_until: entry.entities.data_complete_until || null,
    text: {
      info: t.infoDay,
      noData: t.dayNoData,
      meta: t.dayMeta,
      consumption: t.dayConsumption,
      feedIn: t.dayFeedIn,
      dayFrom: t.dayFrom,
      dayTo: t.dayTo,
      supplier: t.supplier,
      surplusBuyer: t.surplusBuyer,
      night: t.dayNight,
      best: t.dayBest,
      noWindow: t.dayNoWindow,
      nightLine: t.dayNightLine,
      noNight: t.dayNoNight,
      nightBest: t.dayNightBest,
    },
  };
};

const daySection = (entry, t, collection) => {
  const card = dayCard(entry, t, collection);
  return card ? section([rowCard([card])]) : null;
};

const checksSection = (entry, t, collection) => {
  const s = entry.statistics;
  const src = entry.sources;
  const cards = [];
  if (src.pv) {
    cards.push(
      groupCard(
        entry,
        t,
        t.pvComparison,
        [
          [src.pv, t.pv, COLORS.pv],
          [s.generation, t.meteredFeedIn, COLORS.meterTotal],
          [s.generation_to_community, t.toCommunities, COLORS.communities[0]],
        ],
        { months: 12 },
        t.infoPvChart
      )
    );
  }
  for (const [source, metered, title, mine, theirs] of [
    [src.feed_in, s.generation, t.feedInCheck, t.yourFeedIn, t.meteredFeedIn],
    [src.grid_consumption, s.consumption, t.consumptionCheck, t.yourConsumption, t.meteredConsumption],
  ]) {
    if (source && metered) {
      cards.push(
        groupCard(
          entry,
          t,
          title,
          [
            [metered, theirs, COLORS.metered],
            [source, mine, COLORS.source],
          ],
          { collection_key: collection },
          t.infoCheck,
          true
        )
      );
    }
  }
  return cards.length ? section([heading(t.checks), rowCard(cards)]) : null;
};

// --- Cards that follow the date picker -------------------------------------
//
// Core cards can't show a share for the picked period, so two small cards of
// our own do. They read the picker's period from the frontend's energy
// collection, kept on the connection as `_<collection key>`. That is not a
// public API: without it the cards show the current month. Totals come from
// `recorder/statistic_during_period` (change over the period, in kWh), cut
// at "Data complete until" so every number covers the same days.

const DAY = 864e5;

export const currentMonth = (now = new Date()) => ({
  start: new Date(now.getFullYear(), now.getMonth(), 1),
  end: new Date(now.getFullYear(), now.getMonth() + 1, 1),
});

export const pickerCollection = (hass, key) =>
  (hass && hass.connection && hass.connection[`_${key}`]) || null;

// The first day without complete data: "Data complete until" + 1 day.
export const completeCutoff = (hass, entity) => {
  const state = entity && hass && hass.states && hass.states[entity];
  const m = state && /^(\d{4})-(\d{2})-(\d{2})/.exec(state.state);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1) : null;
};

// Open on the latest month with community shares (#121): the picker starts
// on this month, which has none for the first two weeks or so. Once per page
// and collection, and only while it still shows this month (the user's own
// choice wins), move it to the month of the last complete day. `setPeriod`
// and `refresh` are what the picker's own buttons call; without them it
// stays on this month.
const jumped = new Set();

export const latestShareMonth = (cutoff, now = new Date()) => {
  const month = currentMonth(now);
  if (!cutoff || cutoff > month.start) return null;
  const last = new Date(cutoff.getFullYear(), cutoff.getMonth(), cutoff.getDate() - 1);
  return currentMonth(last);
};

export const openOnLatestShares = (collection, key, cutoff, now = new Date(), seen = jumped) => {
  if (!collection || !key || seen.has(key) || !cutoff) return false;
  seen.add(key);
  const month = currentMonth(now);
  const onThisMonth =
    collection.start instanceof Date &&
    sameTime(collection.start, month.start) &&
    (!collection.end || collection.end >= new Date(+month.end - 1000));
  const target = latestShareMonth(cutoff, now);
  if (!onThisMonth || !target || typeof collection.setPeriod !== "function") return false;
  try {
    collection.setPeriod(target.start, new Date(+target.end - 1));
    if (typeof collection.refresh === "function") collection.refresh();
    return true;
  } catch (err) {
    return false;
  }
};

// The picked period, cut at the cutoff. An open end counts to tomorrow.
export const clipPeriod = (picked, cutoff, now = new Date()) => {
  const start = picked.start;
  const end = picked.end || new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const clipped = Boolean(cutoff && cutoff < end);
  const until = clipped ? cutoff : end;
  return { start, end, until, clipped, empty: until <= start };
};

const sameTime = (a, b) => Math.abs(a - b) <= 1000;

// "October 2026", "2026" or a date range, for the community cards.
export const periodTitle = (start, end, lang) => {
  const at = (d, o) => d.toLocaleDateString(lang, o);
  const y = start.getFullYear();
  const m = start.getMonth();
  if (start.getDate() === 1 && start.getHours() === 0) {
    if (m === 0 && sameTime(end, new Date(y + 1, 0, 1))) return String(y);
    if (sameTime(end, new Date(y, m + 1, 1))) return at(start, { month: "long", year: "numeric" });
  }
  const last = new Date(end - 1);
  const day = { day: "numeric", month: "short", year: "numeric" };
  return last - start < DAY ? at(start, day) : `${at(start, day)} – ${at(last, day)}`;
};

export const fetchTotals = async (hass, ids, start, end) => {
  const totals = {};
  await Promise.all(
    [...new Set(ids)].map(async (id) => {
      try {
        const result = await hass.callWS({
          type: "recorder/statistic_during_period",
          statistic_id: id,
          fixed_period: { start_time: start.toISOString(), end_time: end.toISOString() },
          types: ["change"],
          units: { energy: "kWh" },
        });
        totals[id] = result && typeof result.change === "number" ? result.change : null;
      } catch (err) {
        totals[id] = null;
      }
    })
  );
  return totals;
};

// Daily changes for the best day: { id: [{ start (ms), change }] }. HA also
// returns the day that starts at the end time; callers filter on `until`.
export const fetchDaily = async (hass, ids, start, end) => {
  try {
    const result = await hass.callWS({
      type: "recorder/statistics_during_period",
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      statistic_ids: [...new Set(ids)],
      period: "day",
      types: ["change"],
      units: { energy: "kWh" },
    });
    return result || {};
  } catch (err) {
    return {};
  }
};

const shiftMonths = (d, n) => {
  const t = new Date(d.getFullYear(), d.getMonth() - n, 1, d.getHours(), d.getMinutes());
  t.setDate(Math.min(d.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()));
  return t;
};
const shiftDays = (d, n) => {
  const t = new Date(+d);
  t.setDate(t.getDate() - n);
  return t;
};

// The period before, as long as this one: the previous month or year, else
// the same number of days back. A cut period compares the same days
// (1-6 Nov with 1-6 Oct).
export const previousPeriod = (period, lang) => {
  const { start, end, until, clipped } = period;
  const y = start.getFullYear();
  const m = start.getMonth();
  const monthStart = start.getDate() === 1 && start.getHours() === 0 && start.getMinutes() === 0;
  let months = 0;
  if (monthStart && sameTime(end, new Date(y, m + 1, 1))) months = 1;
  else if (monthStart && m === 0 && sameTime(end, new Date(y + 1, 0, 1))) months = 12;
  let prevStart;
  let prevUntil;
  if (months) {
    prevStart = shiftMonths(start, months);
    prevUntil = clipped ? shiftMonths(until, months) : new Date(+start);
  } else {
    const days = Math.max(1, Math.round((end - start) / DAY));
    prevStart = shiftDays(start, days);
    prevUntil = shiftDays(until, days);
  }
  return { start: prevStart, until: prevUntil, label: periodTitle(prevStart, prevUntil, lang) };
};

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );

const kwh = (lang, value) =>
  `${new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)} kWh`;
const percent = (lang, part, total) =>
  total > 0
    ? `${new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format((100 * part) / total)} %`
    : "–";

const eur = (lang, value) =>
  new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(value);

const moneyValue = (statistic, totals) => {
  const value = statistic ? totals[statistic] : null;
  return typeof value === "number" ? value : null;
};

// "YYYY-MM" of every month the period touches (start up to the cut).
export const periodMonths = (period) => {
  const months = [];
  const last = new Date(period.until - 1);
  const d = new Date(period.start.getFullYear(), period.start.getMonth(), 1);
  while (d <= last) {
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    d.setMonth(d.getMonth() + 1);
  }
  return months;
};

// "settled" when every community month it depends on is settled,
// "provisional" when none is, else "partly"; null without dependencies.
export const settlementState = (settle, settled, period) => {
  if (!settle || !settle.length || !settled) return null;
  const months = periodMonths(period);
  let done = 0;
  let all = 0;
  for (const { slug, direction } of settle) {
    const list = (settled[slug] || {})[direction] || [];
    for (const month of months) {
      all += 1;
      if (list.includes(month)) done += 1;
    }
  }
  if (!all) return null;
  return done === all ? "settled" : done ? "partly" : "provisional";
};

const stateText = (text, state) =>
  state === "settled"
    ? text.settled
    : state === "partly"
      ? text.partlySettled
      : state === "provisional"
        ? text.provisional
        : "";

const partValue = (part, totals) => {
  const value = totals[part.statistic];
  if (value === null || value === undefined) return null;
  const minus = part.subtract ? totals[part.subtract] : 0;
  return Math.max(value - (minus || 0), 0);
};

// The day with the most kWh for a part (PV self-consumed: per day PV minus
// feed-in), only days before `until`.
const bestDay = (part, daily, until) => {
  const minus = new Map(
    (part.subtract ? daily[part.subtract] || [] : []).map((r) => [r.start, r.change || 0])
  );
  let best = null;
  for (const r of daily[part.statistic] || []) {
    if (r.start >= +until || typeof r.change !== "number") continue;
    const value = Math.max(r.change - (minus.get(r.start) || 0), 0);
    if (value > 0 && (!best || value > best.value)) best = { start: r.start, value };
  }
  return best;
};

const change = (lang, now, before) =>
  `${new Intl.NumberFormat(lang, { maximumFractionDigits: 0, signDisplay: "exceptZero" }).format((100 * (now - before)) / before)} %`;

// The tooltip of a row: the previous period and the best day.
export const segmentDetail = (part, value, extra, lang, text) => {
  const bits = [];
  if (extra.previous) {
    const before = partValue(part, extra.previous.totals);
    if (before !== null) {
      const delta = before > 0 ? ` (${change(lang, value, before)})` : "";
      bits.push(`${extra.previous.label}: ${kwh(lang, before)}${delta}`);
    }
  }
  if (extra.daily && text.best) {
    const best = bestDay(part, extra.daily, extra.until);
    if (best) {
      const date = new Date(best.start).toLocaleDateString(lang, { day: "numeric", month: "short" });
      // Its own line (the detail line keeps line breaks).
      return [bits.join(" · "), text.best.replace("{date}", date).replace("{kwh}", kwh(lang, best.value))]
        .filter(Boolean)
        .join("\n");
    }
  }
  return bits.join(" · ");
};

const STYLE = `<style>
ha-card{position:relative;padding:16px;display:flex;flex-direction:column;gap:14px;height:100%;box-sizing:border-box}
#info{position:absolute;top:4px;inset-inline-end:4px;color:var(--secondary-text-color)}
ha-tooltip::part(base__popup){margin-top:4px}
.head{display:flex;align-items:baseline;gap:6px 10px;flex-wrap:wrap;padding-inline-end:24px}
h2{margin:0;font-size:1.2em;font-weight:500;color:var(--primary-text-color)}
.meta,.empty,.of,.sub,.lines,.prev{color:var(--secondary-text-color);font-size:.875em}
.row{display:flex;align-items:center;gap:8px;font-variant-numeric:tabular-nums}
.dot{width:10px;height:10px;border-radius:3px;flex:none}
.value{margin-left:auto;padding-left:8px;font-weight:500;white-space:nowrap;text-align:right}
.name{min-width:0;overflow-wrap:anywhere}
.rows{display:grid;grid-template-columns:1fr auto auto auto;row-gap:14px}
.bar{grid-column:1/-1;display:grid;grid-template-columns:subgrid;row-gap:4px}
.bar .row{grid-column:1/-1;display:grid;grid-template-columns:subgrid;align-items:baseline}
.bar .track,.bar .money{grid-column:1/-1}
.of{padding-left:8px;text-align:right;white-space:nowrap}
.track{display:flex;height:8px;border-radius:4px;background:var(--divider-color);overflow:hidden}
.track i{display:block;height:100%}
.bar .track i{border-radius:4px}
.eur{padding-left:8px;color:var(--secondary-text-color);white-space:nowrap;text-align:right}
.money{color:var(--secondary-text-color);font-size:.875em}
.provisional{font-style:italic}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.tile{display:flex;flex-direction:column;gap:6px;min-width:0;padding:12px;border-radius:12px;border:1px solid var(--divider-color);background:var(--secondary-background-color,transparent);font-variant-numeric:tabular-nums}
.tile .th{display:flex;align-items:baseline;gap:8px;font-weight:500}
.tile .th .pct{margin-left:auto;color:var(--secondary-text-color);font-size:.875em;white-space:nowrap}
.big{font-size:1.5em;font-weight:500;line-height:1.2;white-space:nowrap;color:var(--primary-text-color)}
.tile .big,.tile .sub{text-align:right}
.tile .prev{text-align:center}
.tile .state{display:flex;align-items:center;justify-content:center;gap:4px;margin-top:-4px;--mdc-icon-size:14px}
.tile.small .state{justify-content:flex-end}
.small .big{font-size:1.25em}
.lines{display:grid;grid-template-columns:auto 1fr auto;column-gap:6px;row-gap:2px;align-items:center}
.lines .line{display:contents}
.lines .v{text-align:right;white-space:nowrap}
.neg{color:var(--error-color,#db4437)}
</style>`;
const untilText = (config, period, lang) =>
  period.clipped
    ? config.text.until.replace(
        "{date}",
        new Date(period.until - 1).toLocaleDateString(lang, { day: "numeric", month: "short" })
      )
    : "";

// Community card: its name, then the period and how far the data goes.
const header = (config, period, lang) => {
  const meta = [
    periodTitle(period.start, period.end, lang),
    untilText(config, period, lang),
    cardMarker(config, period),
  ]
    .filter(Boolean)
    .join(" · ");
  return `<div class="head"><h2>${escapeHtml(config.name)}</h2><span class="meta">${escapeHtml(meta)}</span></div>`;
};

// Period card: no title, it sits right under the picker; only how far the
// data goes when the period is cut.
const untilLine = (config, period, lang) => {
  const until = untilText(config, period, lang);
  return until
    ? `<div class="meta">${escapeHtml(until.charAt(0).toUpperCase() + until.slice(1))}</div>`
    : "";
};

// The (i) icon in the top corner, like the core energy cards. Its text in
// `ha-tooltip` when the frontend has loaded it, else as a native tooltip.
const INFO_PATH =
  "M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z";

export const infoIcon = (lines) => {
  const text = lines.filter(Boolean);
  if (!text.length) return "";
  const tooltip = typeof customElements !== "undefined" && customElements.get("ha-tooltip");
  if (tooltip) {
    return `<ha-svg-icon id="info" path="${INFO_PATH}"></ha-svg-icon><ha-tooltip for="info" placement="left">${text.map(escapeHtml).join("<br><br>")}</ha-tooltip>`;
  }
  return `<ha-svg-icon id="info" path="${INFO_PATH}" title="${escapeHtml(text.join("\n\n"))}"></ha-svg-icon>`;
};

// The value of a tile or flow: the change of `statistic`, minus `minus`;
// null when the statistic has no value.
const diffValue = (statistic, minus, totals) => {
  const value = statistic ? totals[statistic] : null;
  if (typeof value !== "number") return null;
  const less = minus ? totals[minus] : 0;
  return value - (typeof less === "number" ? less : 0);
};

const unitValue = (unit, lang, value, signed = false) => {
  if (unit !== "eur") return kwh(lang, value);
  if (!signed) return eur(lang, value);
  return new Intl.NumberFormat(lang, {
    style: "currency",
    currency: "EUR",
    signDisplay: "exceptZero",
  }).format(value);
};

// One flow with its values: parts with a value (negatives count as 0 in the
// bar), the community sum and the total.
export const flowValues = (flow, totals) => {
  const parts = flow.parts
    .map((p, index) => ({ ...p, index, value: moneyValue(p.statistic, totals) }))
    .filter((p) => p.value !== null);
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  const share = parts.filter((p) => p.share).reduce((sum, p) => sum + p.value, 0);
  return { parts, total, share };
};

const flowState = (flow, config, period) =>
  flow.unit === "eur"
    ? settlementState(
        flow.parts.flatMap((p) => p.settle || []),
        config.settled,
        period
      )
    : null;

const stackBar = (parts, total, lang, unit) =>
  `<div class="track">${parts
    .map((p) => {
      const width = total > 0 ? (100 * Math.max(p.value, 0)) / total : 0;
      return `<i style="width:${width.toFixed(1)}%;background:${p.color}" title="${escapeHtml(`${p.name}: ${unitValue(unit, lang, p.value)}`)}"></i>`;
    })
    .join("")}</div>`;

// The settlement state under a tile, with an icon (#121): a tick for
// settled, a half circle for partly settled, a clock for provisional.
const STATE_ICONS = {
  settled: "mdi:check-circle-outline",
  partly: "mdi:circle-half-full",
  provisional: "mdi:clock-outline",
};

const markerText = (config, state) => {
  const marker = stateText(config.text, state);
  return marker
    ? `<div class="money state${state !== "settled" ? " provisional" : ""}"><ha-icon icon="${STATE_ICONS[state]}"></ha-icon>${escapeHtml(marker)}</div>`
    : "";
};

// "May 2030: 65.6 kWh (+14 %)" for the community sum of a flow.
const previousLine = (flow, extra, lang) => {
  if (!extra.previous) return "";
  const { share } = flowValues(flow, extra.previous.totals);
  const before = flow.parts.some((p) => p.share && moneyValue(p.statistic, extra.previous.totals) !== null)
    ? share
    : null;
  if (before === null) return "";
  const now = flowValues(flow, extra.now).share;
  const delta = before > 0 ? ` (${change(lang, now, before)})` : "";
  return `<div class="prev">${escapeHtml(`${extra.previous.label}: ${unitValue(flow.unit, lang, before)}${delta}`)}</div>`;
};

const flowTile = (flow, totals, config, period, lang, extra) => {
  const { parts, total, share } = flowValues(flow, totals);
  if (!parts.some((p) => p.share)) return "";
  const details = { ...extra, until: period.until };
  const lines = parts
    .map((p) => {
      const detail = flow.unit === "kwh" ? segmentDetail(p, p.value, details, lang, config.text) : "";
      const title = detail ? ` title="${escapeHtml(detail)}"` : "";
      return `<div class="line"${title}><span class="dot" style="background:${p.color}"></span><span class="name">${escapeHtml(p.name)}</span><span class="v">${unitValue(flow.unit, lang, p.value)}</span></div>`;
    })
    .join("");
  const say = flow.say.replace("{pct}", percent(lang, share, total));
  const state = flowState(flow, config, period);
  return `<div class="tile"><div class="th"><span class="name">${escapeHtml(flow.title)}</span><span class="pct" title="${escapeHtml(say)}">${percent(lang, share, total)}</span></div><div class="big${state && state !== "settled" ? " provisional" : ""}">${unitValue(flow.unit, lang, share)}</div><div class="sub">${escapeHtml(config.text.ofTotal.replace("{value}", unitValue(flow.unit, lang, total)))}</div>${stackBar(parts, total, lang, flow.unit)}<div class="lines">${lines}</div>${previousLine(flow, { ...extra, now: totals }, lang)}${markerText(config, state)}</div>`;
};

const statTile = (tile, totals, config, period, lang) => {
  const value = diffValue(tile.statistic, tile.minus, totals);
  if (value === null) return "";
  let say = tile.say;
  if (tile.part) {
    const part = diffValue(tile.part, tile.partMinus, totals);
    say = part === null ? "" : say.replace("{pct}", percent(lang, Math.max(part, 0), value));
  }
  const state = settlementState(tile.settle, config.settled, period);
  const neg = tile.signed && value < 0 ? " neg" : "";
  return `<div class="tile small"><div class="th"><span class="name">${escapeHtml(tile.title)}</span></div><div class="big${neg}${state && state !== "settled" ? " provisional" : ""}">${unitValue(tile.unit, lang, value, tile.signed)}</div><div class="sub">${escapeHtml(say)}</div>${markerText(config, state)}</div>`;
};

// Overview card (#121): four tiles (import, feed-in, cost, income) with the
// community sum, its share, a bar per community and the rest, then small
// tiles. `extra` (after a second fetch): { previous: { totals, label },
// daily } for the previous-period line and the best day per row.
export const renderOverviewCard = (config, totals, period, lang, extra = {}) => {
  let body;
  if (period.empty) {
    body = `<div class="empty">${escapeHtml(config.text.noData)}</div>`;
  } else {
    const big = config.flows.map((f) => flowTile(f, totals, config, period, lang, extra)).join("");
    const small = (config.tiles || []).map((tile) => statTile(tile, totals, config, period, lang)).join("");
    body = `<div class="tiles">${big}</div>${small ? `<div class="tiles">${small}</div>` : ""}`;
  }
  const info = infoIcon([
    config.text.info,
    ...config.flows.map((f) => f.info),
    ...(config.tiles || []).map((tile) => tile.info),
    config.text.moneyInfo,
  ]);
  return `${STYLE}<ha-card>${info}${untilLine(config, period, lang)}${body}</ha-card>`;
};

export const renderCommunityCard = (config, totals, period, lang) => {
  let body;
  if (period.empty) {
    body = `<div class="empty">${escapeHtml(config.text.noData)}</div>`;
  } else {
    body = config.rows
      .map((row) => {
        const value = totals[row.statistic] || 0;
        const total = row.total ? totals[row.total] || 0 : 0;
        const width = total > 0 ? Math.min(100, (100 * value) / total) : 0;
        const of = row.total ? row.of.replace("{pct}", percent(lang, value, total)) : "";
        const money = moneyValue(row.money, totals);
        const saved = moneyValue(row.saved, totals);
        const state = settlementState(row.settle, config.settled, period);
        const eurCell =
          money === null
            ? ""
            : `<span class="eur${state && state !== "settled" ? " provisional" : ""}">${eur(lang, money)}</span>`;
        const savedLine =
          saved === null
            ? ""
            : `<span class="money">${escapeHtml(`${config.text.saved} ${eur(lang, saved)}`)}</span>`;
        // Empty cells keep the columns: kWh, € and share line up across rows.
        return `<div class="bar"><div class="row"><span class="name">${escapeHtml(row.name)}</span><span class="value">${kwh(lang, value)}</span>${eurCell || "<span></span>"}<span class="of">${escapeHtml(of)}</span></div><div class="track"><i style="width:${width.toFixed(1)}%;background:${config.color}"></i></div>${savedLine}</div>`;
      })
      .join("");
    body = `<div class="rows">${body}</div>`;
  }
  const info = infoIcon([config.text.info, config.text.moneyInfo]);
  return `${STYLE}<ha-card>${info}${header(config, period, lang)}${body}</ha-card>`;
};

// The community card's marker next to the period: settled, partly settled
// or provisional over the rows that have € (both directions).
const cardMarker = (config, period) => {
  if (!config.settled || period.empty) return "";
  const settle = (config.rows || []).flatMap((r) => (r.money ? r.settle || [] : []));
  return stateText(config.text, settlementState(settle, config.settled, period));
};

export const overviewCardIds = (config) => [
  ...config.flows.flatMap((f) => f.parts.map((p) => p.statistic)),
  ...(config.tiles || []).flatMap((t) => [t.statistic, t.minus, t.part, t.partMinus].filter(Boolean)),
];
export const communityCardIds = (config) =>
  config.rows.flatMap((r) => [r.statistic, r.total, r.money, r.saved].filter(Boolean));

// The element: finds the picker's collection (it may appear a moment after
// the card), follows its period and renders when period or cutoff change.
// With `details` (the period card): a second fetch for the previous period
// and the daily values, and segment selection by hover, focus or tap.
export const pickerCard = (Base, render, ids, size, details = false) =>
  class extends Base {
    setConfig(config) {
      this._config = config;
      this._key = null;
      this._sync();
    }

    set hass(hass) {
      this._hass = hass;
      this._sync();
    }

    connectedCallback() {
      this._connected = true;
      this._sync();
    }

    disconnectedCallback() {
      this._connected = false;
      if (this._unsub) this._unsub();
      this._unsub = null;
      this._collection = null;
      this._key = null;
      clearTimeout(this._retry);
      this._retry = null;
    }

    getCardSize() {
      return size;
    }

    _sync() {
      if (!this._hass || !this._config || !this._connected) return;
      if (!this._collection) {
        const collection = pickerCollection(this._hass, this._config.collection_key);
        if (collection) {
          this._collection = collection;
          try {
            const unsub = collection.subscribe(() => this._sync());
            this._unsub = typeof unsub === "function" ? unsub : null;
          } catch (err) {
            // Changed frontend: keep the period it has now.
          }
        } else if (!this._retry && (this._tries = (this._tries || 0) + 1) <= 20) {
          this._retry = setTimeout(() => {
            this._retry = null;
            this._sync();
          }, 500);
        }
      }
      const c = this._collection;
      if (openOnLatestShares(c, this._config.collection_key, completeCutoff(this._hass, this._config.complete_until))) return;
      const picked = c && c.start instanceof Date ? { start: c.start, end: c.end } : currentMonth();
      const period = clipPeriod(picked, completeCutoff(this._hass, this._config.complete_until));
      const lang = language(this._hass);
      const key = `${+period.start}|${+period.end}|${+period.until}|${lang}`;
      if (key === this._key) return;
      this._key = key;
      if (period.empty) {
        this._show(render(this._config, {}, period, lang));
        return;
      }
      const list = ids(this._config);
      fetchTotals(this._hass, list, period.start, period.until).then((totals) => {
        if (this._key !== key) return;
        this._show(render(this._config, totals, period, lang));
        if (!details) return;
        const prev = previousPeriod(period, lang);
        Promise.all([
          fetchTotals(this._hass, list, prev.start, prev.until),
          period.until - period.start > DAY
            ? fetchDaily(this._hass, list, period.start, period.until)
            : Promise.resolve(null),
        ]).then(([before, daily]) => {
          if (this._key !== key) return;
          const extra = { previous: { totals: before, label: prev.label }, daily };
          this._show(render(this._config, totals, period, lang, extra));
        }).catch((err) => logError("community card details", err));
      }).catch((err) => {
        // The no-data view of an empty period instead of a card left behind.
        logError("community card", err);
        if (this._key !== key) return;
        try {
          this._show(render(this._config, {}, period, lang));
        } catch (showErr) {
          logError("community card no-data view", showErr);
        }
      });
    }

    _show(html) {
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = html;
    }
  };
// --- Split chart (#121) ------------------------------------------------------
//
// Our own stacked bar chart in plain SVG for the two splits, coloured like
// the tiles: one bar per hour (a picked day), per day (up to two months) or
// per month. Values come by hour or by day, so each day is either before
// "Data complete until" (community split known: coloured) or after it (only
// the total: hatched); a month bar can have both. The legend counts only
// days with a split, so it matches the tiles.

const HOUR = 36e5;

export const chartUnit = (start, end) => {
  const span = end - start;
  return span <= 2 * DAY ? "hour" : span <= 62 * DAY ? "day" : "month";
};

const nextBucket = (d, unit) =>
  unit === "hour"
    ? new Date(+d + HOUR)
    : unit === "day"
      ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
      : new Date(d.getFullYear(), d.getMonth() + 1, 1);

// { unit, cutoff, buckets: [{ start, end, values (per part, null = none), late }] }
export const chartData = (config, stats, start, end, cutoffAt) => {
  const unit = chartUnit(start, end);
  // Grouped charts (own sources) compare meter values: no cutoff.
  const cutoff = config.group ? null : cutoffAt;
  const starts = [];
  for (let d = start; d < end && starts.length < 400; d = nextBucket(d, unit)) starts.push(d);
  const buckets = starts.map((s, i) => ({
    start: s,
    end: starts[i + 1] || end,
    values: config.parts.map(() => null),
    late: 0,
  }));
  // The split statistics end at the cutoff; after it only the meter total
  // (`config.total`) has values, shown hatched.
  // Buckets are contiguous and sorted, so a binary search finds the bucket
  // of a row in O(log n) instead of the O(n) scan per row.
  const bucketFor = (at) => {
    let lo = 0;
    let hi = buckets.length - 1;
    let found = null;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (+buckets[mid].start <= at) {
        found = buckets[mid];
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return found && at < +found.end ? found : null;
  };
  const each = (statistic, fn) => {
    for (const row of (stats && statistic && stats[statistic]) || []) {
      if (typeof row.change !== "number") continue;
      const at = typeof row.start === "number" ? row.start : Date.parse(row.start);
      const b = bucketFor(at);
      if (b) fn(b, row.change, Boolean(cutoff && at >= +cutoff));
    }
  };
  config.parts.forEach((part, j) =>
    each(part.statistic, (b, v, late) => {
      if (!late) b.values[j] = (b.values[j] || 0) + v;
    })
  );
  each(config.total, (b, v, late) => {
    if (late) b.late += v;
  });
  return { unit, cutoff, buckets };
};

export const fetchSeries = async (hass, ids, start, end, period) => {
  try {
    const result = await hass.callWS({
      type: "recorder/statistics_during_period",
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      statistic_ids: [...new Set(ids)],
      period,
      types: ["change"],
      units: { energy: "kWh" },
    });
    return result || {};
  } catch (err) {
    return {};
  }
};

// A step of 1, 2, 2.5 or 5 times a power of ten: four or five grid lines.
export const niceStep = (max) => {
  if (!(max > 0)) return 1;
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
};

const pos = (v) => Math.max(v || 0, 0);
const f1 = (v) => (Math.round(v * 10) / 10).toString();

const bucketLabel = (b, unit, lang, long) => {
  const time = (d) => d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  if (unit === "hour") {
    return long
      ? `${b.start.toLocaleDateString(lang, { day: "numeric", month: "short" })}, ${time(b.start)}–${time(b.end)}`
      : time(b.start);
  }
  if (unit === "day") {
    return b.start.toLocaleDateString(
      lang,
      long ? { weekday: "short", day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" }
    );
  }
  return b.start.toLocaleDateString(lang, long ? { month: "long", year: "numeric" } : { month: "short" });
};

const lateText = (config, data, lang) =>
  config.text.late.replace(
    "{date}",
    data.cutoff ? data.cutoff.toLocaleDateString(lang, { day: "numeric", month: "short" }) : ""
  );

// "Your source vs metered: +0.8 %" (the second part against the first).
const diffText = (t, lang, metered, source) =>
  metered > 0 && typeof source === "number"
    ? t.diff.replace(
        "{pct}",
        `${new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" }).format((100 * (source - metered)) / metered)} %`
      )
    : "";

// The tooltip for one bar: every part, the days without a split, the total
// and the communities' share of the split part.
export const chartTip = (config, data, i, lang) => {
  const t = config.text;
  const b = data.buckets[i];
  const color = config.parts[config.parts.length - 1].color;
  const rows = config.parts
    .map((p, j) =>
      b.values[j] === null
        ? ""
        : `<div class="l"><i class="dot" style="background:${p.color}"></i><span>${escapeHtml(p.name)}</span><span class="v">${kwh(lang, b.values[j])}</span></div>`
    )
    .join("");
  const late =
    b.late > 0
      ? `<div class="l"><i class="dot hatch" style="--c:${color}"></i><span>${escapeHtml(t.noSplit)}</span><span class="v">${kwh(lang, b.late)}</span></div>`
      : "";
  if (!rows && !late) return "";
  const head = `<div class="t">${escapeHtml(bucketLabel(b, data.unit, lang, true))}</div>`;
  if (config.group) {
    const d = config.compare ? diffText(t, lang, b.values[0], b.values[1]) : "";
    return `${head}${rows}${d ? `<div class="l sum"><span>${escapeHtml(d)}</span></div>` : ""}`;
  }
  const split = b.values.reduce((s, v) => s + pos(v), 0);
  const share = config.parts.reduce((s, p, j) => s + (p.share ? pos(b.values[j]) : 0), 0);
  const sum =
    `<div class="l sum"><span>${escapeHtml(t.total)}</span><span class="v">${kwh(lang, split + pos(b.late))}${
          split > 0 ? ` · ${escapeHtml(t.say.replace("{pct}", percent(lang, share, split)))}` : ""
        }</span></div>`;
  return `${head}${rows}${late}${sum}`;
};

const CHART_STYLE = `<style>
:host{display:block;height:100%}
.legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:.875em;color:var(--secondary-text-color);font-variant-numeric:tabular-nums}
.legend span{display:inline-flex;align-items:center;gap:6px}
.legend b{color:var(--primary-text-color);font-weight:500}
.hatch{background:repeating-linear-gradient(135deg,var(--c) 0 2px,transparent 2px 5px)}
.plot{position:relative}
.plot svg{display:block}
.plot text{fill:var(--secondary-text-color);font-size:11px;font-family:inherit}
.grid line{stroke:var(--divider-color)}
.cut{stroke:var(--secondary-text-color);stroke-dasharray:3 3}
.after{fill:var(--divider-color);opacity:.35}
.hit{fill:transparent}
svg.hover .b{opacity:.45}
svg.hover .b.on{opacity:1}
.tip{position:absolute;top:4px;pointer-events:none;background:var(--card-background-color,var(--ha-card-background,#222));color:var(--primary-text-color);border:1px solid var(--divider-color);border-radius:8px;padding:8px 10px;font-size:.85em;box-shadow:0 4px 14px rgba(0,0,0,.3);min-width:170px;font-variant-numeric:tabular-nums;z-index:2}
.tip[hidden]{display:none}
.tip .t{font-weight:500;margin-bottom:4px}
.tip .l{display:flex;gap:8px;align-items:center}
.tip .v{margin-left:auto;padding-left:12px;white-space:nowrap}
.tip .sum{border-top:1px solid var(--divider-color);margin-top:4px;padding-top:4px;color:var(--secondary-text-color)}
</style>`;

export const renderChart = (config, data, period, lang, width = 600) => {
  const t = config.text;
  const meta = [config.months ? null : periodTitle(period.start, period.end, lang), t.by[data.unit]]
    .filter(Boolean)
    .join(" · ");
  const head = `<div class="head"><h2>${escapeHtml(config.title)}</h2><span class="meta">${escapeHtml(meta)}</span></div>`;
  const info = infoIcon([t.info]);
  const wrap = (body) => `${STYLE}${CHART_STYLE}<ha-card>${info}${head}${body}</ha-card>`;
  const { buckets } = data;
  if (!buckets.some((b) => b.late > 0 || b.values.some((v) => v))) {
    return wrap(`<div class="empty">${escapeHtml(t.noData)}</div>`);
  }
  const lateColor = config.parts[config.parts.length - 1].color;
  const sums = config.parts.map((_, j) => buckets.reduce((s, b) => s + pos(b.values[j]), 0));
  const total = sums.reduce((a, b) => a + b, 0);
  const late = buckets.reduce((s, b) => s + pos(b.late), 0);
  const legend = `<div class="legend">${(total > 0 ? config.parts : [])
    .map(
      (p, j) =>
        `<span><i class="dot" style="background:${p.color}"></i>${escapeHtml(p.name)} <b>${kwh(lang, sums[j])}</b>${
          config.group ? "" : ` ${percent(lang, sums[j], total)}`
        }</span>`
    )
    .join("")}${config.compare && diffText(t, lang, sums[0], sums[1]) ? `<span>${escapeHtml(diffText(t, lang, sums[0], sums[1]))}</span>` : ""}${late > 0 ? `<span><i class="dot hatch" style="--c:${lateColor}"></i>${escapeHtml(lateText(config, data, lang))}</span>` : ""}</div>`;

  const W = Math.max(Math.round(width), 240);
  const H = 220;
  const L = 40;
  const R = 4;
  const T = 8;
  const B = 22;
  const n = buckets.length;
  const cw = (W - L - R) / n;
  const k = config.parts.length;
  const bw = Math.max(Math.min(cw * (config.group ? 0.8 : 0.66), config.group ? 12 * k : 32), 1);
  const tops = buckets.map((b) =>
    config.group ? Math.max(0, ...b.values.map(pos)) : b.values.reduce((s, v) => s + pos(v), 0) + pos(b.late)
  );
  const step = niceStep(Math.max(...tops));
  const max = Math.max(step, Math.ceil(Math.max(...tops) / step - 1e-9) * step);
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const num = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
  let grid = "";
  for (let v = 0; v <= max + 1e-9; v += step) {
    grid += `<line x1="${L}" x2="${W - R}" y1="${f1(y(v))}" y2="${f1(y(v))}"/><text x="${L - 6}" y="${f1(y(v) + 4)}" text-anchor="end">${num.format(v)}</text>`;
  }
  // From the first bucket after the cutoff on: a shaded area and a line.
  const c = data.cutoff ? buckets.findIndex((b) => b.start >= data.cutoff) : -1;
  const after =
    c >= 0
      ? `<rect class="after" x="${f1(L + c * cw)}" y="${T}" width="${f1(W - R - L - c * cw)}" height="${H - T - B}"/>${
          c > 0 ? `<line class="cut" x1="${f1(L + c * cw)}" x2="${f1(L + c * cw)}" y1="${T}" y2="${H - B}"/>` : ""
        }`
      : "";
  // Grouped: one thin bar per part side by side.
  const grouped = (b, i) => {
    const gap = k > 1 ? Math.min(2, bw / (4 * k)) : 0;
    const sub = (bw - gap * (k - 1)) / k;
    const x0 = L + i * cw + (cw - bw) / 2;
    return config.parts
      .map((p, j) => {
        const v = pos(b.values[j]);
        if (!(v > 0)) return "";
        const top = y(v);
        return `<rect x="${f1(x0 + j * (sub + gap))}" y="${f1(top)}" width="${f1(sub)}" height="${f1(y(0) - top)}" rx="1.5" fill="${p.color}"/>`;
      })
      .join("");
  };
  const bars = buckets
    .map((b, i) => {
      if (config.group) return `<g class="b" data-i="${i}">${grouped(b, i)}</g>`;
      const x = L + i * cw + (cw - bw) / 2;
      const segs = [];
      let base = 0;
      b.values.forEach((v, j) => {
        if (pos(v) > 0) {
          segs.push([base, v, config.parts[j].color]);
          base += v;
        }
      });
      if (b.late > 0) segs.push([base, b.late, "url(#late)"]);
      return `<g class="b" data-i="${i}">${segs
        .map(([b0, v, fill], s) => {
          const top = y(b0 + v);
          const h = Math.max(y(b0) - top - (s < segs.length - 1 ? 0.5 : 0), 0);
          return `<rect x="${f1(x)}" y="${f1(top)}" width="${f1(bw)}" height="${f1(h)}"${s === segs.length - 1 ? ' rx="2"' : ""} fill="${fill}"/>`;
        })
        .join("")}</g>`;
    })
    .join("");
  const every = Math.ceil(n / Math.max(2, Math.floor((W - L) / 56)));
  const labels = buckets
    .map((b, i) =>
      i % every
        ? ""
        : `<text x="${f1(L + i * cw + cw / 2)}" y="${H - 6}" text-anchor="middle">${escapeHtml(bucketLabel(b, data.unit, lang, false))}</text>`
    )
    .join("");
  const hits = buckets
    .map((_, i) => `<rect class="hit" data-i="${i}" x="${f1(L + i * cw)}" y="${T}" width="${f1(cw)}" height="${H - T - B}"/>`)
    .join("");
  const pattern = `<defs><pattern id="late" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="${lateColor}" fill-opacity=".3"/><line x1="0" y1="0" x2="0" y2="5" stroke="${lateColor}" stroke-width="2"/></pattern></defs>`;
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(config.title)}">${pattern}<g class="grid">${grid}</g>${after}${bars}${labels}${hits}</svg>`;
  return wrap(`${legend}<div class="plot">${svg}<div class="tip" hidden></div></div>`);
};

export const chartCardIds = (config) => [...config.parts.map((p) => p.statistic), config.total].filter(Boolean);

// The element: follows the date picker like the other cards (or shows the
// last `months` months), fetches by hour or day, redraws at its own width.
export const chartElement = (Base) =>
  class extends Base {
    setConfig(config) {
      this._config = config;
      this._key = null;
      this._sync();
    }

    set hass(hass) {
      this._hass = hass;
      this._sync();
    }

    connectedCallback() {
      this._connected = true;
      if (!this._resizer && typeof ResizeObserver !== "undefined") {
        this._resizer = new ResizeObserver(() => this._resize());
        this._resizer.observe(this);
      }
      this._sync();
    }

    disconnectedCallback() {
      this._connected = false;
      if (this._unsub) this._unsub();
      this._unsub = null;
      this._collection = null;
      this._key = null;
      clearTimeout(this._retry);
      this._retry = null;
      if (this._resizer) this._resizer.disconnect();
      this._resizer = null;
    }

    getCardSize() {
      return 5;
    }

    _range() {
      const now = new Date();
      if (this._config.months) {
        return {
          start: new Date(now.getFullYear(), now.getMonth() - this._config.months + 1, 1),
          end: new Date(now.getFullYear(), now.getMonth() + 1, 1),
        };
      }
      if (!this._collection) {
        const collection = pickerCollection(this._hass, this._config.collection_key);
        if (collection) {
          this._collection = collection;
          try {
            const unsub = collection.subscribe(() => this._sync());
            this._unsub = typeof unsub === "function" ? unsub : null;
          } catch (err) {
            // Changed frontend: keep the period it has now.
          }
        } else if (!this._retry && (this._tries = (this._tries || 0) + 1) <= 20) {
          this._retry = setTimeout(() => {
            this._retry = null;
            this._sync();
          }, 500);
        }
      }
      const c = this._collection;
      if (openOnLatestShares(c, this._config.collection_key, completeCutoff(this._hass, this._config.complete_until))) {
        return { start: c.start, end: c.end };
      }
      if (c && c.start instanceof Date) {
        return {
          start: c.start,
          end: c.end || new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
        };
      }
      return currentMonth(now);
    }

    _sync() {
      if (!this._hass || !this._config || !this._connected) return;
      const { start, end } = this._range();
      const cutoff = completeCutoff(this._hass, this._config.complete_until);
      const lang = language(this._hass);
      const key = `${+start}|${+end}|${cutoff ? +cutoff : ""}|${lang}`;
      if (key === this._key) return;
      this._key = key;
      const now = new Date();
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const until = end < tomorrow ? end : tomorrow;
      const by = chartUnit(start, end) === "hour" ? "hour" : "day";
      const load =
        until > start
          ? fetchSeries(this._hass, chartCardIds(this._config), start, until, by)
          : Promise.resolve({});
      load.then((stats) => {
        if (this._key !== key) return;
        this._lang = lang;
        this._period = { start, end };
        this._data = chartData(this._config, stats, start, end, cutoff);
        this._draw();
      }).catch((err) => logError("split chart", err));
    }

    _resize() {
      const width = this.clientWidth;
      if (width && Math.abs(width - (this._width || 0)) > 4) {
        this._width = width;
        this._draw();
      }
    }

    _draw() {
      if (!this._data) return;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      const width = this._width ? this._width - 32 : 600;
      this.shadowRoot.innerHTML = renderChart(this._config, this._data, this._period, this._lang, width);
      const svg = this.shadowRoot.querySelector("svg");
      const tip = this.shadowRoot.querySelector(".tip");
      if (!svg || !tip) return;
      const hide = () => {
        svg.classList.remove("hover");
        for (const g of svg.querySelectorAll(".b.on")) g.classList.remove("on");
        tip.hidden = true;
      };
      const show = (ev) => {
        const hit = ev.target;
        if (!hit || !hit.dataset || hit.dataset.i === undefined) return;
        const i = Number(hit.dataset.i);
        const html = chartTip(this._config, this._data, i, this._lang);
        if (!html) {
          hide();
          return;
        }
        svg.classList.add("hover");
        for (const g of svg.querySelectorAll(".b.on")) g.classList.remove("on");
        const bar = svg.querySelector(`.b[data-i="${i}"]`);
        if (bar) bar.classList.add("on");
        tip.innerHTML = html;
        tip.hidden = false;
        const x = Number(hit.getAttribute("x"));
        const w = Number(hit.getAttribute("width"));
        const room = svg.clientWidth || Number(svg.getAttribute("width"));
        const right = x + w + 8;
        tip.style.left = `${right + tip.offsetWidth <= room ? right : Math.max(x - 8 - tip.offsetWidth, 0)}px`;
      };
      svg.addEventListener("pointerover", show);
      svg.addEventListener("pointerdown", show);
      svg.addEventListener("pointerleave", hide);
    }
  };

// --- Trend (#127) ------------------------------------------------------------
//
// The share of consumption that came from the communities (and of the
// feed-in that went to them) per month for the last 12 months, with the same
// month a year earlier as a ring where the statistics reach back. Built from
// daily statistics, counted only up to "Data complete until" so a month with
// a split for part of its days is shown as "so far" and the first month of the
// history (which starts mid-month) is left out.

export const TREND_MONTHS = 12;
export const TREND_MIN_DAYS = 7;

const monthKey = (d) => d.getFullYear() * 12 + d.getMonth();
const monthDate = (key) => new Date(Math.floor(key / 12), key % 12, 1);

// stats: { statistic id: [{ start, change }] } by day.
// ids: { consumption, consumptionCommunity, generation, generationCommunity }.
// Returns { months: [{ start, imp, exp, prevImp, prevExp }] } where a cell is
// { share, total, community, partial } or null.
export const trendData = (stats, ids, cutoff, months = TREND_MONTHS) => {
  if (!cutoff) return { months: [] };
  const rows = (id) =>
    ((id && stats && stats[id]) || [])
      .filter((r) => typeof r.change === "number")
      .map((r) => ({ at: typeof r.start === "number" ? r.start : Date.parse(r.start), change: r.change }))
      .filter((r) => r.at < +cutoff);
  const sums = (totalId, communityId) => {
    const total = rows(totalId);
    const community = rows(communityId);
    if (!total.length) return null;
    const by = new Map();
    const add = (list, field) => {
      for (const r of list) {
        const key = monthKey(new Date(r.at));
        const cell = by.get(key) || { total: 0, community: 0, days: 0 };
        cell[field] += r.change;
        if (field === "total" && r.change > 0) cell.days += 1;
        by.set(key, cell);
      }
    };
    add(total, "total");
    add(community, "community");
    // The first positive day anchors the "starts mid-month" check below; a
    // total without one has no anchor and shows no shares (unknown, not zero).
    const positive = total.filter((r) => r.change > 0);
    if (!positive.length) return null;
    const firstAt = Math.min(...positive.map((r) => r.at));
    const first = new Date(firstAt);
    return { by, firstKey: monthKey(first), firstDay: first.getDate() };
  };
  const cell = (data, key) => {
    const c = data && data.by.get(key);
    if (!c || !(c.total > 0)) return null;
    // The first month of the history starts mid-month: no share for it.
    if (key === data.firstKey && data.firstDay > 1) return null;
    const partial = +monthDate(key + 1) > +cutoff;
    // A month that has just begun says little: wait for a week of days.
    if (partial && c.days < TREND_MIN_DAYS) return null;
    return { share: (c.community / c.total) * 100, total: c.total, community: c.community, partial };
  };
  const imp = sums(ids.consumption, ids.consumptionCommunity);
  const exp = sums(ids.generation, ids.generationCommunity);
  let end = monthKey(new Date(+cutoff - 1));
  // The window ends at the last month that has a cell.
  if (!cell(imp, end) && !cell(exp, end)) end -= 1;
  const out = [];
  for (let key = end - months + 1; key <= end; key += 1) {
    out.push({
      start: monthDate(key),
      imp: cell(imp, key),
      exp: cell(exp, key),
      prevImp: cell(imp, key - 12),
      prevExp: cell(exp, key - 12),
    });
  }
  return { months: out, hasImp: Boolean(imp), hasExp: Boolean(exp) };
};

const TREND_STYLE = `<style>
.tabs{display:flex;gap:6px;margin-inline-start:auto;padding-inline-end:24px}
.tabs button{font:inherit;font-size:.875em;color:var(--secondary-text-color);background:transparent;border:1px solid var(--divider-color);border-radius:14px;padding:2px 12px;cursor:pointer}
.tabs button[aria-pressed=true]{color:var(--primary-text-color);background:var(--secondary-background-color,transparent);border-color:var(--secondary-text-color)}
.ring{fill:var(--card-background-color,#fff);stroke:var(--secondary-text-color);stroke-width:2;pointer-events:none}
.prevline{fill:none;stroke:var(--secondary-text-color);stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round;opacity:.8;pointer-events:none}
.pct text,text.pct{fill:var(--primary-text-color)}
</style>`;

const IMPORT_COLOR = COLORS.communities[0];
const FEED_COLOR = COLORS.source;

// Import and feed-in side by side: two thin bars per month on the same
// 0 to 100 % scale, without the year before (four series would be too much).
const renderTrendBoth = (config, data, lang, width) => {
  const t = config.text;
  const W = Math.max(Math.round(width), 240);
  const H = 230;
  const L = 34;
  const R = 6;
  const T = 16;
  const B = 34;
  const n = data.months.length;
  const cw = (W - L - R) / n;
  const every = cw < 30 ? 2 : 1;
  const bw = Math.max(Math.min(cw * 0.36, 24), 2);
  const gap = Math.min(3, bw / 4);
  const labels = cw >= 44;
  const y = (v) => T + (H - T - B) * (1 - Math.min(Math.max(v, 0), 100) / 100);
  const pct = new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 });
  const kwhFormat = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
  let grid = "";
  for (const v of [0, 25, 50, 75, 100]) {
    grid += `<line x1="${L}" x2="${W - R}" y1="${f1(y(v))}" y2="${f1(y(v))}"/><text x="${L - 6}" y="${f1(y(v) + 4)}" text-anchor="end">${v}</text>`;
  }
  const series = [
    ["imp", IMPORT_COLOR, "soFarImp", t.import],
    ["exp", FEED_COLOR, "soFarFeed", t.feedIn],
  ];
  const groups = data.months
    .map((m, i) => {
      const cx = L + i * cw + cw / 2;
      const month = m.start.toLocaleDateString(lang, { month: "long", year: "numeric" });
      const tip = [
        month,
        ...series
          .filter(([k]) => m[k])
          .map(
            ([k, , , name]) =>
              `${name}: ${pct.format(m[k].share / 100)} (${kwhFormat.format(m[k].community)} / ${kwhFormat.format(m[k].total)} kWh)${m[k].partial ? `, ${t.soFar}` : ""}`
          ),
      ].join("\n");
      const bars = series
        .map(([k, color, pattern], j) => {
          const c = m[k];
          if (!c) return "";
          const x = cx + (j === 0 ? -bw - gap / 2 : gap / 2);
          const top = y(c.share);
          return `<rect x="${f1(x)}" y="${f1(top)}" width="${f1(bw)}" height="${f1(Math.max(y(0) - top, 1))}" rx="2" fill="${c.partial ? `url(#${pattern})` : color}"/>${
            labels ? `<text class="pct" x="${f1(x + bw / 2)}" y="${f1(top - 4)}" text-anchor="middle" style="font-size:10px">${Math.round(c.share)}</text>` : ""
          }`;
        })
        .join("");
      const label = m.start.toLocaleDateString(lang, { month: "short" });
      const year =
        i === 0 || m.start.getMonth() === 0
          ? `<text x="${f1(cx)}" y="${H - 6}" text-anchor="middle">${m.start.getFullYear()}</text>`
          : "";
      return `<g class="m"><title>${escapeHtml(tip)}</title><rect class="hit" x="${f1(L + i * cw)}" y="${T}" width="${f1(cw)}" height="${H - T - B}"/>${bars}${i % every ? "" : `<text x="${f1(cx)}" y="${H - 19}" text-anchor="middle">${escapeHtml(label)}</text>${year}`}</g>`;
    })
    .join("");
  const patterns = series
    .map(
      ([, color, id]) =>
        `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="${color}" fill-opacity=".3"/><line x1="0" y1="0" x2="0" y2="5" stroke="${color}" stroke-width="2"/></pattern>`
    )
    .join("");
  const anyPartial = data.months.some((m) => (m.imp && m.imp.partial) || (m.exp && m.exp.partial));
  const legend = `<div class="legend">${series
    .map(([, color, , name]) => `<span><i class="dot" style="background:${color}"></i>${escapeHtml(name)}</span>`)
    .join("")}${anyPartial ? `<span><i class="dot hatch" style="--c:${IMPORT_COLOR}"></i>${escapeHtml(t.soFar)}</span>` : ""}</div>`;
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(config.title)}"><defs>${patterns}</defs><g class="grid">${grid}</g>${groups}</svg>`;
  return `<div class="meta">${escapeHtml(t.subBoth)}</div>${legend}<div class="plot">${svg}</div>`;
};

export const renderTrend = (config, data, metric, lang, width = 600) => {
  const t = config.text;
  const info = infoIcon([t.info]);
  const key = metric === "exp" ? "exp" : "imp";
  const prevKey = key === "exp" ? "prevExp" : "prevImp";
  const both = metric === "both" && data.hasImp && data.hasExp;
  const tabs =
    data.hasImp && data.hasExp
      ? `<div class="tabs">${[
          ["both", t.both],
          ["imp", t.import],
          ["exp", t.feedIn],
        ]
          .map(
            ([k, name]) =>
              `<button type="button" data-metric="${k}" aria-pressed="${both ? k === "both" : k === key}">${escapeHtml(name)}</button>`
          )
          .join("")}</div>`
      : "";
  const head = `<div class="head"><h2>${escapeHtml(config.title)}</h2>${tabs}</div>`;
  const wrap = (body) => `${STYLE}${CHART_STYLE}${TREND_STYLE}<ha-card>${info}${head}${body}</ha-card>`;
  const cells = both ? data.months.flatMap((m) => [m.imp, m.exp]) : data.months.map((m) => m[key]);
  if (!cells.some(Boolean)) return wrap(`<div class="empty">${escapeHtml(t.noData)}</div>`);
  if (both) return wrap(renderTrendBoth(config, data, lang, width));
  const sub = key === "exp" ? t.subFeedIn : t.subImport;
  const anyPrev = data.months.some((m) => m[prevKey]);
  const anyPartial = cells.some((c) => c && c.partial);
  const legend = `<div class="legend"><span><i class="dot" style="background:${COLORS.communities[0]}"></i>${escapeHtml(t.last12)}</span>${
    anyPrev ? `<span><i class="dot" style="border-radius:50%;box-sizing:border-box;border:2px solid var(--secondary-text-color)"></i>${escapeHtml(t.prev)}</span>` : ""
  }${anyPartial ? `<span><i class="dot hatch" style="--c:${COLORS.communities[0]}"></i>${escapeHtml(t.soFar)}</span>` : ""}</div>`;
  const W = Math.max(Math.round(width), 240);
  const H = 230;
  const L = 34;
  const R = 6;
  const T = 16;
  const B = 34;
  const n = data.months.length;
  const cw = (W - L - R) / n;
  const every = cw < 30 ? 2 : 1;
  const bw = Math.max(Math.min(cw * 0.6, 36), 2);
  const y = (v) => T + (H - T - B) * (1 - Math.min(Math.max(v, 0), 100) / 100);
  const pct = new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 });
  const kwhFormat = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
  let grid = "";
  for (const v of [0, 25, 50, 75, 100]) {
    grid += `<line x1="${L}" x2="${W - R}" y1="${f1(y(v))}" y2="${f1(y(v))}"/><text x="${L - 6}" y="${f1(y(v) + 4)}" text-anchor="end">${v}</text>`;
  }
  const rings = [];
  const bars = data.months
    .map((m, i) => {
      const c = m[key];
      const p = m[prevKey];
      const cx = L + i * cw + cw / 2;
      const month = m.start.toLocaleDateString(lang, { month: "long", year: "numeric" });
      const tip = c
        ? `${month}: ${pct.format(c.share / 100)} (${kwhFormat.format(c.community)} / ${kwhFormat.format(c.total)} kWh)${c.partial ? `, ${t.soFar}` : ""}${
            p ? `\n${t.prev}: ${pct.format(p.share / 100)}` : ""
          }`
        : month;
      let bar = "";
      if (c) {
        const top = y(c.share);
        const h = Math.max(y(0) - top, 1);
        bar = `<rect x="${f1(cx - bw / 2)}" y="${f1(top)}" width="${f1(bw)}" height="${f1(h)}" rx="2" fill="${c.partial ? "url(#soFar)" : COLORS.communities[0]}"/><text class="pct" x="${f1(cx)}" y="${f1(p && Math.abs(y(p.share) - top) <= 24 ? Math.min(top, y(p.share)) - 10 : top - 5)}" text-anchor="middle">${Math.round(c.share)}</text>`;
      }
      rings.push(p ? [f1(cx), f1(y(p.share))] : null);
      const label = m.start.toLocaleDateString(lang, { month: "short" });
      const year =
        i === 0 || m.start.getMonth() === 0
          ? `<text x="${f1(cx)}" y="${H - 6}" text-anchor="middle">${m.start.getFullYear()}</text>`
          : "";
      return `<g class="m"><title>${escapeHtml(tip)}</title><rect class="hit" x="${f1(L + i * cw)}" y="${T}" width="${f1(cw)}" height="${H - T - B}"/>${bar}${i % every ? "" : `<text x="${f1(cx)}" y="${H - 19}" text-anchor="middle">${escapeHtml(label)}</text>${year}`}</g>`;
    })
    .join("");
  // The year before as a line through consecutive months, rings on top.
  let line = "";
  let run = [];
  for (const point of [...rings, null]) {
    if (point) run.push(point);
    else {
      if (run.length > 1) line += `<polyline class="prevline" points="${run.map((q) => q.join(",")).join(" ")}"/>`;
      run = [];
    }
  }
  const dots = rings.filter(Boolean).map(([cx, cy]) => `<circle class="ring" cx="${cx}" cy="${cy}" r="4.5"/>`).join("");
  const pattern = `<defs><pattern id="soFar" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="${COLORS.communities[0]}" fill-opacity=".3"/><line x1="0" y1="0" x2="0" y2="5" stroke="${COLORS.communities[0]}" stroke-width="2"/></pattern></defs>`;
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(config.title)}">${pattern}<g class="grid">${grid}</g>${bars}${line}${dots}</svg>`;
  return wrap(`<div class="meta">${escapeHtml(sub)}</div>${legend}<div class="plot">${svg}</div>`);
};

export const trendCardIds = (config) =>
  [config.consumption, config.consumption_community, config.generation, config.generation_community].filter(Boolean);

export const trendElement = (Base) =>
  class extends chartElement(Base) {
    getCardSize() {
      return 5;
    }

    _sync() {
      if (!this._hass || !this._config || !this._connected) return;
      const cutoff = completeCutoff(this._hass, this._config.complete_until);
      const lang = language(this._hass);
      const key = `${cutoff ? +cutoff : ""}|${lang}`;
      if (key === this._key) return;
      this._key = key;
      if (!cutoff) {
        this._lang = lang;
        this._data = trendData({}, {}, null);
        this._draw();
        return;
      }
      const end = monthKey(new Date(+cutoff - 1));
      const start = monthDate(end - TREND_MONTHS - 11);
      fetchSeries(this._hass, trendCardIds(this._config), start, cutoff, "day").then((stats) => {
        if (this._key !== key) return;
        this._lang = lang;
        this._data = trendData(
          stats,
          {
            consumption: this._config.consumption,
            consumptionCommunity: this._config.consumption_community,
            generation: this._config.generation,
            generationCommunity: this._config.generation_community,
          },
          cutoff
        );
        this._draw();
      }).catch((err) => {
        // The no-data view, the same one a missing cutoff shows.
        logError("trend card", err);
        if (this._key !== key) return;
        this._lang = lang;
        this._data = trendData({}, {}, null);
        this._draw();
      });
    }

    _draw() {
      if (!this._data) return;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      const two = this._data.hasImp && this._data.hasExp;
      if (!this._metric || (!two && this._metric === "both")) this._metric = two ? "both" : this._data.hasImp ? "imp" : "exp";
      if (this._metric === "exp" && !this._data.hasExp) this._metric = "imp";
      const width = this._width ? this._width - 32 : 600;
      this.shadowRoot.innerHTML = renderTrend(this._config, this._data, this._metric, this._lang, width);
      for (const button of this.shadowRoot.querySelectorAll("button[data-metric]")) {
        button.addEventListener("click", () => {
          this._metric = button.dataset.metric;
          this._draw();
        });
      }
    }
  };

// --- Typical day (#125) ------------------------------------------------------
//
// Average day of the picked period, up to "Data complete until", from the
// hourly statistics the integration already stores (no extra requests):
// consumption and feed-in per clock hour with the community part, the best
// three hours for big consumers, and feed-in while the sun is down (a home
// battery exporting in the evening). Days count only if they have any value.

// Shortest community share worth recommending a time window for, in %.
export const MIN_WINDOW_SHARE = 5;

const RAD = Math.PI / 180;

// Sunrise and sunset (UTC instants) for a local calendar day at a place, from
// the NOAA approximation (good to a few minutes). Null where the sun doesn't
// rise or set. The local day is taken as the same UTC day, true for Europe.
export const sunTimes = (year, month, day, lat, lon) => {
  const base = Date.UTC(year, month - 1, day);
  const doy = Math.round((base - Date.UTC(year, 0, 1)) / DAY) + 1;
  const g = ((2 * Math.PI) / 365) * (doy - 1);
  const eq =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g));
  const dec =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  const c = (Math.cos(90.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec));
  if (c < -1 || c > 1) return null;
  const ha = Math.acos(c) / RAD;
  return {
    rise: new Date(base + (720 - 4 * (lon + ha) - eq) * 6e4),
    set: new Date(base + (720 - 4 * (lon - ha) - eq) * 6e4),
  };
};

// The local calendar day and clock hour of an instant in a time zone.
const localParts = (zone) => {
  let format;
  try {
    format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone || undefined,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
    });
  } catch (err) {
    format = new Intl.DateTimeFormat("en-GB", { hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric" });
  }
  return (at) => {
    const p = {};
    for (const { type, value } of format.formatToParts(new Date(at))) p[type] = Number(value);
    return { year: p.year, month: p.month, day: p.day, hour: p.hour % 24 };
  };
};

// The best `length` hours in a row between `earliest` and `latest` o'clock:
// the window where most of the consumption came from the communities.
// Null without a window that reaches MIN_WINDOW_SHARE.
export const bestWindow = (hours, length = 3, earliest = 6, latest = 22) => {
  let best = null;
  for (let from = earliest; from + length <= latest; from += 1) {
    let total = 0;
    let community = 0;
    for (let h = from; h < from + length; h += 1) {
      total += hours[h].total;
      community += hours[h].community;
    }
    if (total <= 0) continue;
    const share = (community / total) * 100;
    if (!best || share > best.share) best = { from, to: from + length, share };
  }
  return best && best.share >= MIN_WINDOW_SHARE ? best : null;
};

// stats: { statistic id: [{ start, change }] } by hour.
// ids: { consumption, consumptionCommunity, generation, generationCommunity }.
export const dayProfile = (stats, ids, place) => {
  const part = localParts(place.zone);
  const rows = (id) =>
    ((id && stats && stats[id]) || [])
      .filter((r) => typeof r.change === "number")
      .map((r) => {
        const at = typeof r.start === "number" ? r.start : Date.parse(r.start);
        return { at, change: r.change, ...part(at) };
      });
  const cons = rows(ids.consumption);
  const consCom = rows(ids.consumptionCommunity);
  const gen = rows(ids.generation);
  const genCom = rows(ids.generationCommunity);
  const dayKey = (r) => `${r.year}-${r.month}-${r.day}`;
  const withData = new Set();
  for (const r of [...cons, ...gen]) if (r.change > 0) withData.add(dayKey(r));
  const days = withData.size;
  const empty = () => Array.from({ length: 24 }, () => ({ total: 0, community: 0 }));
  const hoursOf = (total, community) => {
    const out = empty();
    for (const r of total) if (withData.has(dayKey(r))) out[r.hour].total += r.change;
    for (const r of community) if (withData.has(dayKey(r))) out[r.hour].community += r.change;
    for (const h of out) {
      h.total /= days || 1;
      h.community /= days || 1;
    }
    return out;
  };
  const consumption = hoursOf(cons, consCom);
  const generation = hoursOf(gen, genCom);
  // Feed-in while the sun is down; a clock hour counts as a night hour if it
  // was night on at least half of the days.
  const community = new Map(genCom.map((r) => [r.at, r.change]));
  const night = { total: 0, community: 0, dayTotal: 0, dayCommunity: 0 };
  const nightDays = Array.from({ length: 24 }, () => new Set());
  const nightHours = empty();
  for (const r of gen) {
    if (!withData.has(dayKey(r))) continue;
    const sun = sunTimes(r.year, r.month, r.day, place.lat, place.lon);
    const middle = r.at + 18e5;
    const dark = sun ? middle < +sun.rise || middle > +sun.set : false;
    const com = community.get(r.at) || 0;
    if (dark) {
      night.total += r.change;
      night.community += com;
      nightDays[r.hour].add(dayKey(r));
      nightHours[r.hour].total += r.change;
      nightHours[r.hour].community += com;
    } else {
      night.dayTotal += r.change;
      night.dayCommunity += com;
    }
  }
  const isNight = nightDays.map((set) => days > 0 && set.size * 2 >= days);
  const bestNight = nightHours
    .map((h, hour) => ({ hour, total: h.total / (days || 1), share: h.total > 0 ? (h.community / h.total) * 100 : 0 }))
    .filter((h) => isNight[h.hour] && h.total >= 0.01)
    .sort((a, b) => b.share - a.share || b.total - a.total)[0];
  const all = night.total + night.dayTotal;
  return {
    days,
    consumption,
    generation,
    best: bestWindow(consumption),
    night: {
      total: night.total,
      share: all > 0 ? (night.total / all) * 100 : 0,
      nightShare: night.total > 0 ? (night.community / night.total) * 100 : 0,
      dayShare: night.dayTotal > 0 ? (night.dayCommunity / night.dayTotal) * 100 : 0,
      hours: isNight,
      best: bestNight ? bestNight.hour : null,
    },
  };
};

const DAY_STYLE = `<style>
.sub{margin:10px 0 2px;font-weight:500;font-size:.95em}
.note{color:var(--secondary-text-color);font-size:.875em;margin:2px 0 0;font-variant-numeric:tabular-nums}
.band{fill:var(--primary-color);opacity:.14}
.dark{fill:var(--divider-color);opacity:.45}
.best{fill:none;stroke:var(--primary-color);stroke-width:1.5;stroke-dasharray:4 3}
</style>`;

const hourRange = (from, to) => `${String(from).padStart(2, "0")}–${String(to).padStart(2, "0")}`;

// One by-hour chart: stacked community part and the rest, in average kWh per
// hour. `mark` draws a window around hours, `shade` greys the hours given.
const hourChart = (hours, parts, width, title, { mark, shade } = {}) => {
  const W = Math.max(Math.round(width), 240);
  const H = 150;
  const L = 40;
  const R = 4;
  const T = 8;
  const B = 20;
  const cw = (W - L - R) / 24;
  const bw = Math.max(Math.min(cw * 0.66, 24), 1);
  const top = Math.max(...hours.map((h) => pos(h.total)), 0);
  const step = niceStep(top);
  const max = Math.max(step, Math.ceil(top / step - 1e-9) * step);
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const num = new Intl.NumberFormat(parts.lang, { maximumFractionDigits: 2 });
  let grid = "";
  for (let v = 0; v <= max + 1e-9; v += step) {
    grid += `<line x1="${L}" x2="${W - R}" y1="${f1(y(v))}" y2="${f1(y(v))}"/><text x="${L - 6}" y="${f1(y(v) + 4)}" text-anchor="end">${num.format(v)}</text>`;
  }
  const dark = shade
    ? shade
        .map((on, h) => (on ? `<rect class="dark" x="${f1(L + h * cw)}" y="${T}" width="${f1(cw)}" height="${H - T - B}"/>` : ""))
        .join("")
    : "";
  const bars = hours
    .map((h, i) => {
      const x = L + i * cw + (cw - bw) / 2;
      const com = Math.min(pos(h.community), pos(h.total));
      const rest = pos(h.total) - com;
      const segs = [];
      if (com > 0) segs.push([0, com, parts.communityColor]);
      if (rest > 0) segs.push([com, rest, parts.restColor]);
      const tip = `${hourRange(i, i + 1)} h: ${num.format(h.total)} kWh, ${parts.communityName}: ${num.format(com)} kWh`;
      return `<g class="b"><title>${escapeHtml(tip)}</title>${segs
        .map(([b0, v, fill], s) => {
          const t0 = y(b0 + v);
          return `<rect x="${f1(x)}" y="${f1(t0)}" width="${f1(bw)}" height="${f1(Math.max(y(b0) - t0 - (s < segs.length - 1 ? 0.5 : 0), 0))}"${s === segs.length - 1 ? ' rx="2"' : ""} fill="${fill}"/>`;
        })
        .join("")}</g>`;
    })
    .join("");
  const win = mark
    ? `<rect class="band" x="${f1(L + mark.from * cw)}" y="${T}" width="${f1((mark.to - mark.from) * cw)}" height="${H - T - B}" rx="4"/><rect class="best" x="${f1(L + mark.from * cw)}" y="${T}" width="${f1((mark.to - mark.from) * cw)}" height="${H - T - B}" rx="4"/>`
    : "";
  const labels = Array.from({ length: 24 }, (_, i) =>
    i % 3 ? "" : `<text x="${f1(L + i * cw + cw / 2)}" y="${H - 5}" text-anchor="middle">${String(i).padStart(2, "0")}</text>`
  ).join("");
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(title)}"><g class="grid">${grid}</g>${dark}${win}${bars}${labels}</svg>`;
};

export const renderDayCard = (config, profile, periodLabel, lang, width = 600) => {
  const t = config.text;
  const info = infoIcon([t.info]);
  const meta = profile.days ? t.meta.replace("{days}", profile.days).replace("{period}", periodLabel) : "";
  const head = `<div class="head"><h2>${escapeHtml(config.title)}</h2><span class="meta">${escapeHtml(meta)}</span></div>`;
  const wrap = (body) => `${STYLE}${CHART_STYLE}${DAY_STYLE}<ha-card>${info}${head}${body}</ha-card>`;
  if (!profile.days) return wrap(`<div class="empty">${escapeHtml(t.noData)}</div>`);
  const pct = new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 });
  const share = (v) => pct.format(v / 100);
  const legend = (items) =>
    `<div class="legend">${items.map(([name, color]) => `<span><i class="dot" style="background:${color}"></i>${escapeHtml(name)}</span>`).join("")}</div>`;
  const out = [];
  if (config.consumption) {
    const b = profile.best;
    const line = b
      ? t.best.replace("{from}", hourRange(b.from, b.to)).replace("{pct}", share(b.share))
      : t.noWindow;
    out.push(
      `<div class="sub">${escapeHtml(t.consumption)}</div>${legend([
        [t.dayFrom, COLORS.communities[0]],
        [t.supplier, COLORS.supplier],
      ])}<div class="plot">${hourChart(
        profile.consumption,
        { lang, communityColor: COLORS.communities[0], restColor: COLORS.supplier, communityName: t.dayFrom },
        width,
        t.consumption,
        { mark: b }
      )}</div><div class="note">${escapeHtml(line)}</div>`
    );
  }
  if (config.generation) {
    const n = profile.night;
    const hasNight = n.total > 0.005;
    const line = hasNight
      ? t.nightLine
          .replace("{pct}", share(n.share))
          .replace("{night}", share(n.nightShare))
          .replace("{day}", share(n.dayShare))
      : t.noNight;
    const best = hasNight && n.best !== null ? ` ${t.nightBest.replace("{hour}", hourRange(n.best, n.best + 1))}` : "";
    out.push(
      `<div class="sub">${escapeHtml(t.feedIn)}</div>${legend([
        [t.dayTo, COLORS.communities[0]],
        [t.surplusBuyer, COLORS.surplus],
        [t.night, "var(--divider-color)"],
      ])}<div class="plot">${hourChart(
        profile.generation,
        { lang, communityColor: COLORS.communities[0], restColor: COLORS.surplus, communityName: t.dayTo },
        width,
        t.feedIn,
        { shade: n.hours }
      )}</div><div class="note">${escapeHtml(line + best)}</div>`
    );
  }
  return wrap(out.join(""));
};

export const dayCardIds = (config) =>
  [config.consumption, config.consumption_community, config.generation, config.generation_community].filter(Boolean);

// Follows the date picker like the chart card (same period logic).
export const dayElement = (Base) =>
  class extends chartElement(Base) {
    getCardSize() {
      return 6;
    }

    _sync() {
      if (!this._hass || !this._config || !this._connected) return;
      const { start, end } = this._range();
      const cutoff = completeCutoff(this._hass, this._config.complete_until);
      const lang = language(this._hass);
      const key = `${+start}|${+end}|${cutoff ? +cutoff : ""}|${lang}`;
      if (key === this._key) return;
      this._key = key;
      // Only complete days, and never the future.
      const now = new Date();
      const limit = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const until = [end, limit, cutoff].filter(Boolean).reduce((a, b) => (a < b ? a : b));
      const ids = dayCardIds(this._config);
      const cfg = this._hass.config || {};
      const load =
        cutoff && until > start ? fetchSeries(this._hass, ids, start, until, "hour") : Promise.resolve({});
      const draw = (stats) => {
        if (this._key !== key) return;
        this._lang = lang;
        this._label = periodTitle(start, new Date(+until - 1), lang);
        this._profile = dayProfile(
          stats,
          {
            consumption: this._config.consumption,
            consumptionCommunity: this._config.consumption_community,
            generation: this._config.generation,
            generationCommunity: this._config.generation_community,
          },
          { zone: cfg.time_zone, lat: cfg.latitude, lon: cfg.longitude }
        );
        this._draw();
      };
      load.then(draw).catch((err) => {
        // The no-data profile, the same one a missing cutoff gets.
        logError("day card", err);
        draw({});
      });
    }

    _draw() {
      if (!this._profile) return;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      const width = this._width ? this._width - 32 : 600;
      this.shadowRoot.innerHTML = renderDayCard(this._config, this._profile, this._label, this._lang, width);
    }
  };

// Row card (#121): its cards in a grid, two per row when there is room,
// the odd last one across the whole row. Each child gets hass like any card.
const ROW_STYLE = `<style>
:host{display:block;height:100%;container-type:inline-size}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ha-section-grid-row-gap,8px) var(--ha-section-grid-column-gap,8px)}
.grid>:last-child:nth-child(odd){grid-column:1/-1}
@container (max-width:640px){.grid{grid-template-columns:minmax(0,1fr)}}
</style>`;

export const rowElement = (Base) =>
  class extends Base {
    setConfig(config) {
      this._config = config;
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `${ROW_STYLE}<div class="grid"></div>`;
      this._grid = this.shadowRoot.querySelector(".grid");
      this._cards = [];
      const token = (this._token = {});
      const helpers = globalThis.window && globalThis.window.loadCardHelpers;
      if (!helpers) return this._fill(null);
      return helpers()
        .then((h) => {
          if (token === this._token) this._fill(h);
        })
        .catch((err) => {
          // Plain custom elements, the path without the helper.
          logError("row card helpers", err);
          if (token === this._token) this._fill(null);
        });
    }

    // HA's own helper creates core and custom cards alike (and an error
    // card for a broken config); without it only custom elements work.
    _make(helpers, card) {
      const el = helpers
        ? helpers.createCardElement(card)
        : document.createElement(card.type.replace(/^custom:/, ""));
      if (!helpers) el.setConfig(card);
      if (this._hass) el.hass = this._hass;
      return el;
    }

    _fill(helpers) {
      // A card whose element loads later asks to be built again.
      const build = (card, i) => {
        const el = this._make(helpers, card);
        if (el.addEventListener) {
          el.addEventListener("ll-rebuild", (ev) => {
            ev.stopPropagation();
            const fresh = build(card, i);
            el.replaceWith(fresh);
            this._cards[i] = fresh;
          });
        }
        return el;
      };
      this._cards = (this._config.cards || []).map(build);
      for (const el of this._cards) this._grid.appendChild(el);
    }

    set hass(hass) {
      this._hass = hass;
      for (const el of this._cards || []) el.hass = hass;
    }

    getCardSize() {
      return 2 * Math.ceil(((this._config && this._config.cards) || []).length / 2);
    }
  };

// The old period card (#121): a hint in its place.
export const replacedCard = (Base) =>
  class extends Base {
    setConfig() {}

    set hass(hass) {
      if (!this.shadowRoot) this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<ha-card><div style="padding:16px">${escapeHtml(text(hass).replaced)}</div></ha-card>`;
    }

    getCardSize() {
      return 1;
    }
  };

// --- Status card -------------------------------------------------------------

const OK_COLOR = "var(--success-color, #43a047)";
const WARN_COLOR = "var(--warning-color, #ffa600)";
const ERROR_COLOR = "var(--error-color, #db4437)";
// Last run: fine, passing (a later run catches up), or needs you.
const RUN_COLORS = {
  ok: OK_COLOR,
  partial: WARN_COLOR,
  skipped_maintenance: WARN_COLOR,
  rate_limited: WARN_COLOR,
  auth_failed: ERROR_COLOR,
  api_changed: ERROR_COLOR,
  unavailable: ERROR_COLOR,
};
// Token expires: amber in the last two weeks, red once expired.
const TOKEN_WARN_DAYS = 14;

const STATUS_STYLE = `<style>
ha-card{padding:10px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 24px;height:100%;box-sizing:border-box}
.title{font-weight:500;color:var(--primary-text-color)}
.item,.link{all:unset;cursor:pointer;display:flex;align-items:baseline;gap:6px;border-radius:6px}
.item:focus-visible,.link:focus-visible{outline:2px solid var(--primary-color)}
.label{color:var(--secondary-text-color);font-size:.875em}
.value{display:inline-flex;align-items:center;gap:6px;color:var(--primary-text-color);font-weight:500}
.dot{width:9px;height:9px;border-radius:50%;flex:none}
.link{margin-inline-start:auto;color:var(--primary-color)}
</style>`;

const statusColor = (item, state, now) => {
  if (!state) return "";
  if (item.kind === "run") return RUN_COLORS[state.state] || "";
  if (item.kind === "token") {
    const at = Date.parse(state.state);
    if (Number.isNaN(at)) return "";
    if (at <= +now) return ERROR_COLOR;
    if (at - now < TOKEN_WARN_DAYS * DAY) return WARN_COLOR;
  }
  return "";
};

export const renderStatusCard = (config, hass, now = new Date()) => {
  const items = config.items
    .map((item) => {
      const state = hass && hass.states ? hass.states[item.entity] : undefined;
      const value = !state
        ? "–"
        : typeof hass.formatEntityState === "function"
          ? hass.formatEntityState(state)
          : state.state;
      const color = statusColor(item, state, now);
      const dot =
        item.kind === "run"
          ? `<span class="dot" style="background:${color || "var(--disabled-color, #9e9e9e)"}"></span>`
          : "";
      const style = color && item.kind !== "run" ? ` style="color:${color}"` : "";
      return `<button class="item" data-entity="${escapeHtml(item.entity)}"><span class="label">${escapeHtml(item.name)}</span><span class="value"${style}>${dot}${escapeHtml(value)}</span></button>`;
    })
    .join("");
  const link = config.link
    ? `<a class="link" href="${escapeHtml(config.link.url)}">${escapeHtml(config.link.name)} ›</a>`
    : "";
  return `${STATUS_STYLE}<ha-card><span class="title">${escapeHtml(config.title)}</span>${items}${link}</ha-card>`;
};

// Re-renders only when one of its entities changes. A click on a value opens
// its more-info dialog; the link navigates inside the frontend.
export const statusElement = (Base) =>
  class extends Base {
    setConfig(config) {
      this._config = config;
      this._key = null;
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      this._render();
    }

    getCardSize() {
      return 1;
    }

    _render() {
      if (!this._hass || !this._config) return;
      const states = this._hass.states || {};
      // The locale belongs in the key: formatEntityState renders per language,
      // so a language change has to redraw the card too.
      const key =
        language(this._hass) +
        "|" +
        this._config.items
          .map((i) => (states[i.entity] ? states[i.entity].state : ""))
          .join("|");
      if (key === this._key) return;
      this._key = key;
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" });
        if (this.shadowRoot.addEventListener) {
          this.shadowRoot.addEventListener("click", (ev) => this._click(ev));
        }
      }
      this.shadowRoot.innerHTML = renderStatusCard(this._config, this._hass);
    }

    _click(ev) {
      const item = ev.target.closest && ev.target.closest(".item");
      if (item) {
        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            detail: { entityId: item.dataset.entity },
            bubbles: true,
            composed: true,
          })
        );
        return;
      }
      const link = ev.target.closest && ev.target.closest(".link");
      if (link) {
        ev.preventDefault();
        history.pushState(null, "", link.getAttribute("href"));
        window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
      }
    }
  };

// --- Dashboard ------------------------------------------------------------

export const buildView = (entry, hass) => {
  const t = text(hass);
  const collection = collectionKey(entry);
  const sections = [
    pickerSection(entry, t, collection),
    pickedChartsSection(entry, t, collection),
    daySection(entry, t, collection),
    monthChartsSection(entry, t),
    checksSection(entry, t, collection),
  ].filter(Boolean);
  return {
    title: entry.title,
    path: entry.site,
    type: "sections",
    max_columns: MAX_COLUMNS,
    sections,
  };
};

// The frontend builds the dashboard again when the state changes to RUNNING.
const isStarting = (hass) =>
  ["NOT_RUNNING", "STARTING"].includes(hass && hass.config && hass.config.state);

export const buildDashboard = (entries, config, hass) => {
  const t = text(hass);
  const picked =
    config && config.entry_id
      ? entries.filter((e) => e.entry_id === config.entry_id)
      : entries;
  if (!picked.length) {
    return {
      views: [
        {
          title: t.name,
          cards: [{ type: "markdown", content: isStarting(hass) ? t.starting : t.none }],
        },
      ],
    };
  }
  return { views: picked.map((entry) => buildView(entry, hass)) };
};

export const generate = async (config, hass) => {
  let result;
  try {
    result = await hass.callWS({ type: "eg_austria/dashboard_config" });
  } catch (err) {
    // A page open since before a restart has this script, but the integration
    // may not be set up again yet.
    if (!(isStarting(hass) && err && err.code === "unknown_command")) throw err;
    result = { entries: [] };
  }
  const dashboard = buildDashboard(result.entries || [], config, hass);
  for (const entry of result.entries || []) seedDefaultPeriod(collectionKey(entry));
  return dashboard;
};

// Browser only: register the strategy element, the "Add dashboard" entry
// and the two cards.
const TAG = `ll-strategy-dashboard-${STRATEGY_TYPE}`;
if (typeof customElements !== "undefined" && !customElements.get(TAG)) {
  class EgAustriaDashboardStrategy extends HTMLElement {
    static generate(config, hass) {
      return generate(config, hass);
    }

    // Pre-fills title and icon in the "Add dashboard" dialog.
    static getCreateSuggestions(hass) {
      return createSuggestions(hass);
    }
  }
  customElements.define(TAG, EgAustriaDashboardStrategy);
  window.customStrategies = window.customStrategies || [];
  window.customStrategies.push({
    type: STRATEGY_TYPE,
    strategyType: "dashboard",
    name: TEXT.en.name,
    description: TEXT.en.description,
    documentationURL: DOCS_URL,
  });
}
if (typeof customElements !== "undefined") {
  for (const [tag, render, ids, size, details] of [
    [OVERVIEW_TAG, renderOverviewCard, overviewCardIds, 6, true],
    [COMMUNITY_TAG, renderCommunityCard, communityCardIds, 2, false],
  ]) {
    if (!customElements.get(tag)) {
      customElements.define(tag, pickerCard(HTMLElement, render, ids, size, details));
    }
  }
  if (!customElements.get(STATUS_TAG)) customElements.define(STATUS_TAG, statusElement(HTMLElement));
  if (!customElements.get(ROW_TAG)) customElements.define(ROW_TAG, rowElement(HTMLElement));
  if (!customElements.get(CHART_TAG)) customElements.define(CHART_TAG, chartElement(HTMLElement));
  if (!customElements.get(DAY_TAG)) customElements.define(DAY_TAG, dayElement(HTMLElement));
  if (!customElements.get(TREND_TAG)) customElements.define(TREND_TAG, trendElement(HTMLElement));
  if (!customElements.get(OLD_PERIOD_TAG)) {
    customElements.define(OLD_PERIOD_TAG, replacedCard(HTMLElement));
  }
}
