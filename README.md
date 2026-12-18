<p align="center">
  <img src="custom_components/eg_austria/brand/icon.png" alt="EG Austria icon" width="96">
</p>

<h1 align="center">EG Austria for Home Assistant (unofficial)</h1>

<p align="center">
  Hourly energy-community kWh from the EG Austria member portal as Home Assistant statistics. Read-only.
</p>

<p align="center">
  <a href="https://github.com/magicdude4eva/ha-eg-austria/releases"><img src="https://img.shields.io/github/v/release/magicdude4eva/ha-eg-austria?include_prereleases" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/magicdude4eva/ha-eg-austria" alt="License"></a>
  <a href="hacs.json"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmagicdude4eva%2Fha-eg-austria%2Fmain%2Fhacs.json&query=%24.homeassistant&label=Home%20Assistant&prefix=%E2%89%A5%20&color=41BDF5" alt="Minimum Home Assistant version"></a>
</p>

<p align="center">
  <b>English</b> · <a href="README.de.md">Deutsch</a>
</p>

**[EG Austria](https://eg-austria.at/) organises energy communities in Austria
(citizen energy communities, BEG, and renewable energy communities, EEG) and
gives every member a web portal with the metered hourly values of their
metering points. This integration reads those values and imports them into
Home Assistant long-term statistics: consumption, generation and how much of
it was shared with your communities, per hour. It is read-only, community-built
and unofficial.**

> **Not affiliated with, endorsed by or supported by EG Austria.** It uses the
> portal's undocumented web API, which may change or break at any time. It only
> reads your energy data; it never changes anything in your portal account. The
> one exception, creating or revoking the integration's own read-only access
> token, happens only in the setup wizard and only after you agree to it.

> [!TIP]
> **Joining EG Austria?** If this integration is useful to you, you can sign up
> with my referral link: <https://eg-austria.at/?ref=L79Y5W9G> (code
> `L79Y5W9G`). It supports the maintainer and costs you nothing extra. This is a
> personal referral, not a sponsorship by EG Austria.
>
> 🇦🇹 *Neu bei EG Austria? Mit dem Empfehlungscode `L79Y5W9G` unterstützt du
> dieses Projekt.*

## Contents

- [Highlights](#highlights)
- [Known limitations](#known-limitations)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Setup](#setup)
- [Token](#token)
- [Getting your data flowing](#getting-your-data-flowing)
- [What you get](#what-you-get)
- [Options](#options)
- [Energy community dashboard](#energy-community-dashboard)
- [Actions](#actions)
- [Examples](#examples)
- [Data updates](#data-updates)
- [Repairs and diagnostics](#repairs-and-diagnostics)
- [Troubleshooting](#troubleshooting)
- [Removal](#removal)
- [Supported devices](#supported-devices)
- [Privacy](#privacy)
- [Development](#development)

## Highlights

- **Hourly statistics per site and per energy community:** consumption,
  generation, from and to the community, and the residual from your supplier
  or to your surplus buyer.
- **Corrections overwritten:** each run fetches the recent weeks again, and a
  monthly run the last 13 months, so late grid operator corrections land in the
  right hour.
- **Unknown is never zero:** an hour the portal hasn't completed yet stays
  empty instead of being written as 0 kWh.
- **Checks before writing:** a changed portal format writes nothing; implausible
  values (for example negative or ten-fold) are held back while everything
  else is written.
- **Repairs** for an expiring token, a changed portal, held data and an
  unreachable portal; announced portal maintenance only postpones the run.
- **Redacted diagnostics:** tokens, ids, names and values are removed.
- **A token once a year:** create a read-only access token on the portal
  page **Zugriffstoken** and paste it, or let the setup wizard create one from
  your session cookie.

## Known limitations

Structural, no setting changes them:

- **Undocumented API.** The portal has no public API. EG Austria staff are fine
  with the integration but don't promise a stable API, so a portal update can
  break it until the integration is updated. Nothing wrong is written in the
  meantime (see [Portal changed](#portal-changed)).
- **The data is late.** Metered values for a day appear one to several days
  later, the community shares up to weeks later. That comes from the grid
  operators, not from the integration. It is not live data.
- **Statistics, not sensors.** The values are external statistics. You can use
  them in the Energy dashboard and statistics cards, but they are not entity
  states, so you can't use them in automations or history graphs.
- **Nothing before your activation date.** The portal has no community data
  for days before your metering points joined a community, so neither does
  Home Assistant.
- **Tokens expire.** A session cookie lasts about a month, an access token
  as long as you chose (one year by default, or never). You get a repair
  warning before; then you paste a new token.

Not done yet (phases, see [ADR 0010](docs/adr/0010-phasing.md)):

- **Money is provisional until a month is settled.** Settled months match
  your invoices; the months before that are an estimate (Zero included for
  an own-site Zero, see [Money](#money)).
- **One site per entry, sums per site.** Per-metering-point statistics,
  several sites, Zero to other locations and new community models are planned
  for phase 3, with testers from the community. Add one entry per location in
  the meantime.
- Tested against one setup first (one site with generation and consumption,
  one BEG, one regional EEG). Other setups are supported as far as people with
  those setups help: please [open an issue](https://github.com/magicdude4eva/ha-eg-austria/issues).

## Prerequisites

- A Home Assistant version at least the one in the badge above (it is read
  from [`hacs.json`](hacs.json), which the Marketplace enforces).
- An EG Austria member account with at least one metering point in an
  energy community.
- A desktop browser to copy the session cookie once (see [Token](#token)).

## Installation

**Status:** released (see the
[latest release](https://github.com/magicdude4eva/ha-eg-austria/releases/latest)).
EG Austria is listed in the Home Assistant Marketplace (formerly HACS).

**With the buttons** (they open your own Home Assistant via
[My Home Assistant](https://my.home-assistant.io/)):

[![Open in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=magicdude4eva&repository=ha-eg-austria&category=integration)
[![Add integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=eg_austria)

The first opens EG Austria in your Marketplace (steps 1-2 below); after the
download and a restart, the second starts the setup (step 4).

**By hand:**

1. Open the **Marketplace** in Home Assistant.
2. Search for **EG Austria**, open it and select **Download**.
3. Restart Home Assistant.
4. Go to **Settings → Devices & services → Add integration → EG Austria**.

> [!NOTE]
> If you added EG Austria as a custom repository before it was listed, it keeps
> working.

See the [changelog](CHANGELOG.md) for what changed in each release.

After you add the integration, Home Assistant opens a **Name and assign**
dialog for the "EG Austria" service device. An area makes no sense for this
service: just choose **Skip and finish**. Home Assistant offers this dialog for
every device a new entry creates, so the integration can't turn it off.

## Setup

The setup wizard asks for a token from the portal first. There are two ways
to get one:

| Path | What is stored | Lasts | Pick it when |
|---|---|---|---|
| **Access token from the portal (recommended)** | The read-only access token (`ecapi_…`) you created on the portal page **Zugriffstoken** | As chosen in the portal: one year (recommended), until a date, or never | Almost always. No developer tools needed. |
| **Session cookie** | Either a read-only access token named "Home Assistant" that the wizard creates from the cookie (one year), or the cookie itself (about a month) | One year / about a month | You prefer the wizard to create the token, or the portal page isn't available. |

See [Access token from the portal](#access-token-from-the-portal) and
[The session cookie: where to find it](#the-session-cookie-where-to-find-it).

The steps in order (steps with a single choice are skipped):

1. **Connect EG Austria**, field *Access token or session cookie*: paste the
   access token (`ecapi_…`) or the session cookie. Surrounding quotes and
   `portal.jwtToken=` are removed automatically.
2. **Personal token expiry**, fields *Token valid until* and *Never expires*
   (only for a pasted `ecapi_…` token): the date shown under "Gültig bis" on
   the portal page. Default: one year from today. Turn on *Never expires* for
   a token created as "Unbegrenzt"; the date is then ignored. You get a repair
   warning 30 days before the date.
3. **Member**, field *Member* (only if your login can act for several members):
   the member whose energy data is imported.
4. **Portal terms** (only if the portal says you haven't accepted the terms of
   use yet): log in to the portal in a browser and accept them, or the data
   requests may fail.
5. **Location**, field *Location* (only if the member has several locations):
   the site whose metering points this entry imports. Add another entry for
   another location.
6. **Create an access token?** (only for a pasted session cookie): *Create
   the access token (recommended)* or *Keep the session cookie*. If creating fails, the
   step **Access token not created** says why, and setup continues with the
   cookie.
7. **Session token expires soon** (only with the cookie kept and less than 7
   days left): a notice; setup continues.
8. **Metering points**, fields *Metering points* and *Site slug* (see
   [Member, location and metering points](#member-location-and-metering-points)
   and [Site and community slugs](#site-and-community-slugs)).
9. **Energy communities**, fields *Import* (the communities to import, all by
   default) and *Change the slugs* (off by default).
10. **Community slugs**, fields *Slug 1* … *Slug 9* (only with *Change the
    slugs* on): one slug per selected community.

The entry is called "EG Austria Home"; you can rename it. The first import
starts in the background a few minutes later (see
[Getting your data flowing](#getting-your-data-flowing)).

### Access token from the portal

1. Log in to the member portal <https://portal.eg-austria.at> (the portal
   sends you a login link by email).
2. Open **Zugriffstoken** (access tokens).
3. Under **Neues Token erstellen**, enter a name such as *Home Assistant* and
   choose how long it is valid (*Ein Jahr lang* is recommended), then
   **Token erstellen**.
4. Copy the token (`ecapi_…`) and paste it into the wizard. Note the date
   under **Gültig bis**; the wizard asks for it.

The token can only read: it sees the data of the members you are owner,
billing contact or carer of, as in the portal, and can't change or pay
anything or create more tokens. Still, **never share it**. The portal page
lists your tokens with **Zuletzt verwendet** (last used), so you can see which
one Home Assistant uses, and revoke any of them.

### The session cookie: where to find it

1. Log in to the member portal <https://portal.eg-austria.at> in a desktop
   browser (the portal sends you a login link by email).
2. Open the developer tools (F12) → **Application** (Firefox: **Storage**) →
   **Cookies** → `portal.eg-austria.at`.
3. Copy the value of `portal.jwtToken` and paste it into the wizard.

The cookie gives full access to your portal account while it is valid.
**Never share it**, not in an issue, a forum post or a screenshot. When you
let the wizard create an access token, the cookie is used for that one request
and then dropped; it is not stored.

### Token expiry: what happens when it runs out

You get the repair [Token expiry](#token-expiry) 30 days before an access
token expires, or 7 days before a session cookie expires. A token created as
"Unbegrenzt" never expires and gets no warning. Create a new token on the
portal page **Zugriffstoken** and paste it with **Reconfigure** (or paste a
fresh session cookie and let the wizard create one).

If the portal rejects the token earlier (expired, revoked, or a portal
change), Home Assistant shows **Reconnect EG Austria** (re-authenticate) on
the integration. Paste a new `ecapi_…` token of the same member, or a fresh
session cookie. A token of a different member is refused (`wrong_account`).

### Member, location and metering points

The member, location and metering point lists show what the portal returns:
member display names, the street and house number of each location, and for
each metering point its direction (consumption or generation), the **full**
metering point number, the facility name and source of production, and its
share per community. These appear only in the wizard, on your own Home
Assistant. They are not stored in the entry (only internal ids are), and logs,
diagnostics and the entry title never contain them.

All active metering points are selected by default. At least one is required.

### Site and community slugs

The slugs become part of the statistic ids, for example
`eg_austria:home_consumption` for the site slug `home` and
`eg_austria:home_beg_consumption_from_community` for the community slug `beg`.
**They can't be changed later**: a different slug would start new, empty
statistics.

- **Site slug:** default `home`. 1-20 lower case letters, digits or `_`,
  starting with a letter. A second entry needs a different one (`slug_in_use`).
- **Community slugs:** default from the community type: `beg` for a citizen
  energy community, `eeg` for a renewable energy community, then `eeg2`, …;
  `ec` for other types. Each option in *Import* shows the community name, its
  type, your member-since date and the proposed slug after the arrow. Same
  pattern as the site slug, unique within the entry (`duplicate_slug`).

The display names don't depend on the slugs: site statistics are shown as
"Home …", community statistics with the community name from the portal, which
is updated when the portal renames it.

### Reconfigure

**Settings → Devices & services → EG Austria → ⋮ → Reconfigure**. If the entry
holds an access token the wizard created, you choose between:

- **Change token, metering points or communities**: optionally paste a new
  session cookie or token (empty keeps the stored one), then change the
  metering points and add communities. Communities the portal no longer
  returns are listed; to keep the history of a community whose portal id
  changed, give the new community its old slug. Old slugs not reused are
  retired. If the stored location is no longer returned, the step **Location
  changed** asks which location the site now belongs to; statistic ids stay
  the same.
- **Revoke the access token**: paste a fresh session cookie (an access token
  can't revoke itself, `session_cookie_required`). The token is revoked; then
  you create a new one or keep the cookie.

A replaced token stays valid until it expires, so revoke it if you no longer
need it, here or on the portal page **Zugriffstoken**.

## Token

Summary of the [setup](#setup) paths and the token's lifecycle:

- **Session cookie** (`portal.jwtToken`): copied from the browser, valid about
  a month. Pasted at setup, reauthentication, reconfigure and revoke.
- **Access token** (`ecapi_…`): **read-only**. Either created by you on the
  portal page **Zugriffstoken** (valid one year, until a date, or never), or
  created by the wizard from the cookie (named "Home Assistant", valid one
  year). EG Austria sends you an email about a new token ("Neuer Access-Token
  erstellt"). That email is expected.
- The integration stores only the token it uses, its expiry and (for a token
  it created) the token's id, in the Home Assistant config entry. It never
  logs the token or shows it back.
- **Revoke:** on the portal page **Zugriffstoken** (**Widerrufen**), which
  works for every token and shows when each was last used. For a token the
  wizard created, Reconfigure → **Revoke the access token** works too (see
  [Reconfigure](#reconfigure)). If a token creation in the wizard timed out,
  the token may exist anyway (you get the email); revoke it on the portal
  page.

## Getting your data flowing

1. **Your community membership must be active.** The portal has community data
   only from the day your metering points joined a community.
2. **Finish the setup wizard.** No data is imported while you click through it.
3. **Wait a few minutes.** The first import starts in the background 1-5
   minutes after setup. With **Import history** on (the default), it fetches
   everything from your first activation date, month by month, with a pause
   between requests; a year of history takes a few minutes.
4. **Expect the latest days to be empty.** Yesterday and the days before are
   often missing or incomplete in the portal itself. They fill in on the next
   daily runs. Community shares can take weeks. **This is normal, not an
   error.**
5. **Check the diagnostic sensors** on the "EG Austria" device: *Last run
   status* should be *OK*, *Last import* shows when, and *Data complete until*
   the last day for which the portal had complete data.
6. **Find the statistics** in **Developer tools → Statistics** (search for
   `eg_austria`), then add them to the Energy dashboard or a statistics card.

## What you get

### Statistics

External statistics, unit kWh, hourly, with a running sum. `<site>` and `<c>`
are your [slugs](#site-and-community-slugs).

| Statistic id | Name | Meaning |
|---|---|---|
| `eg_austria:<site>_consumption` | Home Consumption | Metered consumption of the selected consumption points |
| `eg_austria:<site>_generation` | Home Generation | Metered feed-in of the selected generation points |
| `eg_austria:<site>_consumption_from_community` | Home Consumption from communities | Consumption covered by all your communities together |
| `eg_austria:<site>_generation_to_community` | Home Generation to communities | Feed-in taken by all your communities together |
| `eg_austria:<site>_consumption_from_supplier` | Home Consumption from supplier | The rest, from your electricity supplier |
| `eg_austria:<site>_generation_to_surplus` | Home Generation to surplus buyer | The rest, to your surplus buyer |
| `eg_austria:<site>_<c>_consumption_from_community` | *community name* Consumption from community | Consumption covered by community `<c>` |
| `eg_austria:<site>_<c>_generation_to_community` | *community name* Generation to community | Feed-in taken by community `<c>` |

Statistics of a direction without a selected metering point (for example
generation, if you only selected a consumption point) are not created. A
community's own statistics start at its activation date. The names follow the
Home Assistant language.

### Money

Statistics in € (unit `€`, hourly, with a running sum), next to the kWh ones:

| Statistic id | Name | Meaning |
|---|---|---|
| `eg_austria:<site>_feed_in_eur` | Home Feed-in income from communities | What your communities pay for your feed-in |
| `eg_austria:<site>_consumption_eur` | Home Cost of consumption from communities | What you pay your communities |
| `eg_austria:<site>_<c>_feed_in_eur` | *community name* Feed-in income | The same for community `<c>` |
| `eg_austria:<site>_<c>_consumption_eur` | *community name* Cost of consumption | The same for community `<c>` |
| `eg_austria:<site>_surplus_eur` | Home Surplus income | Surplus kWh × your [surplus price](#surplus-price) (only with a surplus price) |
| `eg_austria:<site>_feed_in_total_eur` | Home Feed-in compensation | Community income + surplus income (only with a surplus price) |
| `eg_austria:<site>_import_savings_eur` | Home Import savings | Community kWh × your [supplier price](#supplier-price) − cost of consumption from communities (only with a supplier price) |
| `eg_austria:<site>_<c>_import_savings_eur` | *community name* Import savings | The same for community `<c>` |
| `eg_austria:<site>_supplier_eur` | Home Supplier energy cost | Consumption from supplier × your supplier price: the energy part only, not your supplier bill (only with a supplier price) |

- **No tariffs to enter.** The community amounts are the hourly amounts the
  portal itself shows (`earnings`, `spendings`); they already contain the
  service fee and VAT or levy, and follow EG Austria's price change every
  1 January.
- **Settled months match your invoices.** Once EG Austria has billed a
  month (usually 3 to 5 weeks later, sometimes months), the integration reads
  the invoice amounts from the portal and scales that month's hours per
  community so the month total equals the invoice, including the Zero tariff
  and later corrections. Hours and days stay an approximation; months are
  exact. A reversed invoice makes the month provisional again until the new
  one arrives.
- **Several locations or metering points in one community:** EG Austria
  sends one invoice per member, community and direction, for all your
  metering points together. If another of your metering points (another
  location, or one this entry doesn't select) is in the same community in
  that month, the integration asks the portal for your provisional total
  over all those metering points (one extra request per community and run)
  and gives this entry its share of the invoice, in proportion to its
  provisional amounts; the entries of all your locations then add up to the
  invoice. The month is marked **settled** (`settled_shared` in
  diagnostics). If the portal doesn't return that total, the month stays
  **provisional**. Diagnostics list these months under `other_points`. No
  Zero rate is derived from such a month.
- **Before that, an estimate with Zero:** the portal prices Zero kWh at the
  standard rate. With an own-site Zero (your PV and your consumption on the
  same Zero plan), the integration estimates each day's Zero kWh (the smaller
  of what went to and came from the community) and prices them at your Zero
  rate, which it derives from your settled invoices. So months that aren't
  billed yet come close to the invoice. Until the first month with Zero is
  settled, Zero kWh stay at the standard rate. Zero to another site isn't
  estimated; its invoices still correct each month.
- **Feed-in compensation** prices community kWh at the community rate and
  only the surplus at the surplus price. It is meant as the compensation of
  your feed-in in the Energy dashboard instead of one that prices all feed-in
  at the surplus price; compare them over a few months before switching.
- Hours without a surplus price stay empty and raise the
  [price missing](#price-missing) repair (except the current and previous
  month of a monthly price table, whose prices are published later).

**Setting up €:** community income and cost need nothing: they appear with
the first run. For the rest, open **Settings → Devices & services → EG
Austria → Configure**:

1. **Surplus price** (what your surplus buyer pays, for example ÖMAG's
   monthly price table) adds *Surplus income* and *Feed-in compensation*.
2. **Supplier price** (your supplier's energy price per kWh) adds *Import
   savings* and *Supplier energy cost*.

The [€ summary sensors](#-summary-sensors) and the
[dashboard](#energy-community-dashboard) pick them up on the next run.

> [!TIP]
> 💡 **Energy dashboard compensation:** if your feed-in source in **Settings →
> Dashboards → Energy → Return to grid** is priced with one fixed or ÖMAG
> price for *all* feed-in, that overstates or understates what you get, since
> community kWh are paid at the community rate. With a surplus price set, you
> can use `eg_austria:<site>_feed_in_total_eur` (*Feed-in compensation*) as
> its compensation instead (*Use an entity tracking the total amount
> received*). Switch only after comparing the two over **two settled months**
> (both communities billed, see the *Settlement* attribute of the € summary
> sensors): before that, the latest weeks are still estimates, and the
> statistic is about two weeks behind your live source.

### Invoice event

One event entity on the service device, **Invoice**, fires when the portal
books a new invoice or credit note for one of your communities
(`invoice_booked`), when a correction or rebill arrives
(`invoice_corrected`), and when a month is late (`invoice_overdue`): its data
is complete, 25 days have passed since the month ended, and a community that
billed earlier has not invoiced it. A late month is announced once. The first
run after installing or updating only learns the existing invoices, so old ones
are not announced (a month that is already late is). The integration sends no message itself; an automation
does (see [Examples](#examples)).

| Attribute | Content |
|---|---|
| `event_type` | `invoice_booked`, `invoice_corrected` or `invoice_overdue` |
| `community` | The community's name in the portal |
| `month` | The billed month, `YYYY-MM` |
| `direction` | `consumption` or `generation` (not for a correction) |
| `amount` | EUR, positive when you are paid (not for a late invoice) |
| `days_overdue` | Days since the month ended (late invoices only) |

It reads `billing/pending-invoices` (read-only) next to the transactions it
already reads; if that request fails, only the late-invoice event waits.

### Diagnostic sensors

On the "EG Austria" service device:

| Sensor | Shows |
|---|---|
| Token expires | When the stored token expires; unknown for a token marked *Never expires* |
| Data complete until | Last day of the unbroken run of days the portal reports as complete (community shares) |
| Meter data until | Last day with meter values for every hour; usually about two weeks ahead of *Data complete until* |
| Last import | End of the last successful run |
| Last run status | *OK*, *Partly imported*, *Skipped (maintenance)*, *Authentication failed*, *Portal changed*, *Portal unavailable*, *Rate limited*; kept across restarts |
| Portal version | The portal build (disabled by default) |

They stay available while the portal is down: *Last run status* shows
*Portal unavailable* then. There are no energy sensors; the energy values are
statistics only.

### Summary sensors

Shares in percent that statistics cards can't calculate. Each comes twice:
*month so far* (from the 1st of this month up to *Data complete until*) and
*last month* (the latest month whose days are all complete). Numerator and
denominator always cover the same complete hours, so the late community data
and your live sources line up.

| Sensor | Share |
|---|---|
| Feed-in to communities | Generation to communities ÷ metered feed-in |
| Import from communities | Consumption from communities ÷ metered consumption |
| *community* feed-in share | That community's part of the metered feed-in |
| *community* import share | That community's part of the metered consumption |
| PV self-consumed | (PV production − metered feed-in) ÷ PV production, 0-100 % (only with a [PV source](#comparison-sources)) |
| PV to communities | Generation to communities ÷ PV production (only with a PV source) |
| PV to surplus buyer | Generation to surplus buyer ÷ PV production (only with a PV source) |
| Feed-in deviation | (your feed-in source − metered feed-in) ÷ metered feed-in (only with a feed-in source) |
| Grid consumption deviation | (your grid consumption source − metered consumption) ÷ metered consumption (only with a grid consumption source) |

Attributes: `period_start`, `period_end`, `numerator_kwh`,
`denominator_kwh`. A sensor is unknown when its period has no complete day yet
(early in the month, *month so far* often is) or the denominator is 0. They
have no state class, so Home Assistant keeps no long-term statistics of them;
the kWh values stay in the statistics above ([ADR 0014](docs/adr/0014-summary-sensors.md)).
The values are recomputed after Home Assistant starts and after every import.

### € summary sensors

The money totals for the same two periods and the same complete hours
(issue [#75](https://github.com/magicdude4eva/ha-eg-austria/issues/75)), in €:

| Sensor | Sum of |
|---|---|
| Feed-in income from communities | `<site>_feed_in_eur` |
| Cost of consumption from communities | `<site>_consumption_eur` |
| *community* feed-in income | `<site>_<c>_feed_in_eur` |
| *community* cost of consumption | `<site>_<c>_consumption_eur` |
| Surplus income | `<site>_surplus_eur` (only with a [surplus price](#surplus-price)) |
| Feed-in compensation | `<site>_feed_in_total_eur` (only with a surplus price) |
| Import savings | `<site>_import_savings_eur` (only with a [supplier price](#supplier-price)) |
| *community* import savings | `<site>_<c>_import_savings_eur` (only with a supplier price) |
| Supplier energy cost | `<site>_supplier_eur` (only with a supplier price) |

Attributes: `period_start`, `period_end` and `settlement`: *settled* when
every community it depends on has billed that month (the value equals the
invoices), *partly settled* when only some have, *provisional* before that
(the portal's amounts with the Zero estimate). Surplus income and
supplier energy cost have no settlement (`null`): their prices come from your
surplus buyer and supplier. Like the shares,
they have no state class and are unknown while a period has no complete day
or no money rows.

> [!TIP]
> 💡 **Energy dashboard:** the integration never changes your Energy dashboard.
> If you already have a live local source (smart meter reader, inverter), keep
> it for grid consumption, return and solar: the portal data is days late, and
> adding both double counts. Use the `eg_austria` statistics in statistics
> cards to compare and to see your community shares.
>
> Without a local source, you can pick them in **Settings → Dashboards →
> Energy**: **Grid consumption** → `eg_austria:<site>_consumption`, **Return to
> grid** → `eg_austria:<site>_generation`. The last days then stay empty until
> the portal has them.

## Options

**Settings → Devices & services → EG Austria → Configure**, then pick
*Import settings* or *Comparison sources*. Each saves only its own fields. The
entry reloads when you save.

### Import settings

| Option | Default | Range | Effect |
|---|---|---|---|
| Plausibility limit per hour (kWh) | 50 | 1-1000, step 0.5 | Hourly values above this are held back as implausible. |
| Daily refetch window (days) | 62 | 31-400 | The last days fetched again on every daily run. |
| Monthly refetch window (months) | 13 | 1-36 | Months fetched again by the monthly run (late corrections). |
| Import history from the first activation | On | on/off | On the first run, import all data since the metering points joined a community. Off: only the daily window. |

### Comparison sources

Optional energy statistics from your own live meter or inverter, compared with
the portal data (summary values and the generated dashboard build on them). Any
brand works; each field takes an energy statistic with a total (state class
`total` or `total_increasing`, unit Wh, kWh, MWh, …).

| Option | Effect |
|---|---|
| Grid feed-in | Energy returned to the grid, as your live meter or inverter measures it. |
| Grid consumption | Energy drawn from the grid, as your live meter or inverter measures it. |
| PV production | Total energy your PV system produced. Without it, PV cards and values are left out. |

Until you save this step once, the fields are prefilled from the Energy
dashboard: the first grid source's *Return to grid* and *Grid consumption*,
and the first solar source. The integration only reads those settings and
never changes them. Leave a field empty if you don't have that source; the
integration's own `eg_austria:` statistics can't be picked here.

### Surplus price

Optional. The price your surplus buyer (for example ÖMAG) pays for the feed-in
your communities did not take. With it you get *Surplus income* and *Feed-in
compensation* (see [Money](#money)). Pick one source:

| Source | Use |
|---|---|
| Fixed price | One line per period, start date and ct/kWh incl. VAT: `2026-01-01: 7.5`. A period runs until the next one starts. |
| Price sensor | A sensor in EUR/kWh or ct/kWh with long-term statistics (a state class). The hourly mean is used, because community data arrives weeks late. |
| Monthly price table | An entity attribute that maps months to prices, for example the price table sensor of the [ÖMAG integration](https://github.com/nn-homeassistant/ha-oemag) (attribute `preise`, ct/kWh). It is suggested when found. |

*None* removes the price; the surplus statistics stop, their history stays.

### Supplier price

Optional. Your supplier's **energy price** per kWh: what you would have paid
your supplier for the kWh a community delivered. With it you get *Import
savings* per community and for the site: community kWh at this price minus
what the community charged (see [Money](#money)). The cost side follows the
invoices and the Zero estimate, so savings do too.

Enter the energy price only, incl. VAT, as on your supplier's bill: no base
charge, no grid fees or levies. A supplier or price change is a new period.
Example with made-up prices: `2026-01-01: 12.5` and `2026-10-01: 15.2`.
The same sources as for the surplus price are available (fixed, price sensor,
monthly table); nothing is suggested.

Grid-fee and levy reductions for community kWh (for example the reduced grid
price of a regional EEG) are not part of the savings yet, so EEG savings are
understated ([#76](https://github.com/magicdude4eva/ha-eg-austria/issues/76)).

*None* removes the price; the savings statistics stop, their history stays.

## Energy community dashboard

The integration brings a ready-made dashboard: Home Assistant's date picker
plus cards and charts of its own that follow it. It uses your entry's statistics and
the [comparison sources](#comparison-sources) you picked, and leaves out cards
for sources you didn't set.

**Add it once:** **Settings → Dashboards → Add dashboard**, then under
*Custom* pick **EG Austria energy community**. If *Custom* is missing after
installing or updating, reload the browser page (or restart the app): the
frontend loads the dashboard script only when the page opens. The integration
never creates or changes dashboards by itself. The dashboard is rebuilt on
every load, so a new source or community shows up without editing it. To
change it by hand, use *Take control* in the dashboard menu; from then on it
stays as you edited it.

**After a restart:** a page opened before the integration is set up shows
*Timeout waiting for strategy element ll-strategy-dashboard-eg-austria*.
Reload it once Home Assistant has started (a minute or two).

The dialog suggests the title *Energy community* and the icon
`mdi:home-group`; change them as you like.

![The cards under the date picker: overview tiles for import, feed-in, cost and income with a bar per community, small tiles for consumption, PV, community balance and savings, and one card per community](docs/images/dashboard.png)

*Example with made-up data.*

What it shows, one view per EG Austria entry, from top to bottom:

| Part | Cards |
|---|---|
| Picked period | A banner with the two delays (community shares complete until *Data complete until*, meter values until *Meter data until*); the **import status** in one row: *Data complete until*, *Meter data until*, *Last run* (green when OK, amber when a later run catches up: partial, maintenance, rate limited; red when it needs you: login failed, portal changed, unavailable), *Last import*, *Token expires* as a date (amber in the last two weeks, red once expired) and a link to the Energy dashboard; a click on a value opens its details. Then a date picker that opens on **the latest month with community shares**: this month once it has some, else the month of *Data complete until* (in the first two weeks or so of a month, the month before). Use ‹ › to step to other months, *Now* for this month, or pick a week, a year or any range; once you pick something the dashboard doesn't move it again until you reload the page. Under it, following the picker: the **overview card** with four tiles: *Import* (from the communities, with their share of all your import), *Feed-in* (to the communities, with their share), and with € statistics *Cost* (paid to the communities; the rest is the supplier energy cost) and *Income* (paid by the communities; the rest is the surplus income); each tile has a bar and a row per community and for the rest, and the previous period under the total. Under the four: *Total consumption* (share from communities), with a PV source *PV production* (share used yourself), the **community balance** (income from communities minus cost) and *Saved vs supplier*. Then **one card per community**, two side by side when the screen has room, with the kWh fed in and drawn and their share of all your feed-in and import, with € next to them (see below); then **where the feed-in went** and **where the import came from**: our own bar chart, by day (by hour for a single day, by month for a longer period), in the tiles' colours, with each part's kWh and share in the legend and every part of a bar in its tooltip. Days from *Data complete until* on have no community split yet: their bar shows the meter total, hatched, behind a dashed line |
| Typical day | Your average day in the picked period (up to *Data complete until*), by clock hour: consumption (from communities and supplier) with the **best three hours** for big consumers (most of your consumption came from the communities then; shown when it reaches 5 %), and feed-in with the hours **while the sun is down** shaded (typically a home battery exporting in the evening) and the community share at night versus by day. Built from the stored hourly statistics, no extra portal requests; the sun times use your Home Assistant location. Needs the consumption and the feed-in statistics respectively |
| Last 12 months | The same two charts by month; a month that is only partly split shows the rest hatched on top. Below them the **community share by month** (*Both* by default, side by side, or *Import* / *Feed-in* alone): the share of your consumption from the communities and of your feed-in to them; the single views add the same month a year earlier as a ring and line once the history reaches back that far. Counted up to *Data complete until*: the running month is drawn hatched from its seventh day on, and the first month of the history is left out because it starts mid-month |
| Your own sources | With a PV source, PV production vs metered feed-in vs communities by month; with a feed-in or grid consumption source, metered vs your source for the picked period, as bars side by side (the two agree closely, so lines would cover each other), with the difference in % in the legend (whole period) and the tooltip (per bar). The same chart as above, so no *(Change)* suffix |

Charts and community cards sit two per row whenever the screen has room (in a 3-column view too) and stack on a phone. Each community
keeps its colour in every chart (first blue, second green), the surplus buyer
is amber and the supplier grey. The labels follow your profile language
(English or German).

The date picker remembers the last preset you picked in your browser, like the
Energy dashboard. Until you pick one, the dashboard stores *This month* there
(only in the browser, never in Home Assistant), because *Today* has no
community data yet: community shares arrive about two weeks late. The newest
days show feed-in and import but no community split until the portal has it
(*Data complete until*).

The (i) in the top corner of the overview and community cards explains
how their numbers are counted. Hover over a row of a kWh tile (or long-press
it on a phone) to see the same part in the previous period with the change in
%, and its best day; hover over a bar segment for its name and value. The
overview and community cards count only up to *Data complete until*, so
every number in them covers the same days; for the current month they say
*so far, until* that day. They read the picked period from the date
picker through a frontend detail that isn't a public API; if a Home Assistant
update changes it, they show the current month instead. The picker itself
shows the year only for months outside the current year (a Home Assistant
detail with no setting); the community cards always show it.

**€ in the cards.** Once the [money statistics](#money) exist, the overview
card adds *Cost* and *Income*: € per community, plus the supplier
energy cost (with a supplier price) and the surplus income (with a surplus
price) as the rest. The *community balance* is income minus cost from the
communities; it is negative (red) when you draw more than you feed in, which
is normal for a member without much surplus. *Saved vs supplier* can be
negative too, when a community's price is above your supplier's energy price.
The community cards show € next to fed in and drawn, and *Saved* with a
supplier price. Amounts are marked **settled** (with a tick) when EG Austria has billed
every month of the picked period for that community and direction, else
*provisional* (clock) or *partly settled* (half circle), in italics; the community card shows the
marker next to the period. The settled months are read when the dashboard
loads, so reload it after a run to see a new settlement. The supplier part of
*Cost* is the supplier energy cost with a supplier price (energy part only,
without base charge and grid fees, so not your supplier bill).

**Took control of the dashboard earlier?** A dashboard you took control of still has the
old period card with donuts; it now shows a hint instead. Remove it, or add
the dashboard again to get the new cards.

The € differ from the portal's *Energieanalyse* (*Ausgaben*, *Einkünfte*):
the portal prices Zero kWh at the standard rate ("Zero-Option nicht
berücksichtigt"), while the integration follows your invoices once a month is
settled and estimates Zero before that (see [Money](#money)).

## Actions

### `eg_austria.refetch`: Re-fetch

Fetches a date range again from the member portal and rewrites its
statistics. Runs in the background.

| Field | Required | Description |
|---|---|---|
| `config_entry_id` (Entry) | yes | The EG Austria entry to run. |
| `start_date` (Start date) | no | First day to fetch. Default: the daily window (62 days) before the end date. |
| `end_date` (End date) | no | Last day to fetch. Default: today. At most 400 days after the start date. |

```yaml
action: eg_austria.refetch
data:
  config_entry_id: 0123456789abcdef0123456789abcdef
  start_date: "2026-01-01"
  end_date: "2026-03-31"
```

Refused when the start date is after the end date, the end date is in the
future, the range is longer than 400 days, the entry is unknown or not loaded,
or an import is already running for the entry.

### `eg_austria.release_held`: Release held days

Releases days that validation held back, so the next run writes them as the
portal sends them. It starts no run itself. Use it only after you checked in
the portal that the values are correct (see [Held data](#held-data)).

| Field | Required | Description |
|---|---|---|
| `config_entry_id` (Entry) | yes | The EG Austria entry. |
| `statistic_key` (Statistic key) | no | Only this statistic, for example `home_generation` (the statistic id without `eg_austria:`). Default: all. |
| `date` (Date) | no | Only this day. Default: all held days. |

```yaml
action: eg_austria.release_held
data:
  config_entry_id: 0123456789abcdef0123456789abcdef
  statistic_key: home_generation
  date: "2026-06-15"
```

Pick the entry in the action's UI editor, or copy its id from the address bar
of the entry's page.

### `eg_austria.debug_export`: Debug export

Only when a maintainer asks for it in an issue. It fetches a few recent days
from the portal and writes them, as the portal sent them, to a JSON file in
your configuration folder (`eg_austria_debug_<site>_<time>.json`); the action's
response shows the path. Statistics are not changed.

- **Removed or replaced:** tokens, member number, location, metering point and
  community ids (replaced by synthetic values such as `1001`), metering point
  numbers, names, addresses, emails.
- **Kept:** your **energy and money values** for those days, the community
  types and activation dates. That is what makes the export useful for
  reproducing a problem. Look at the file before you attach it.

| Field | Required | Description |
|---|---|---|
| `config_entry_id` (Entry) | yes | The EG Austria entry. |
| `days` (Days) | no | Number of recent days, 1-31. Default: 7. |

```yaml
action: eg_austria.debug_export
data:
  config_entry_id: 0123456789abcdef0123456789abcdef
  days: 7
```

It sends about a dozen read-only requests and is refused while an import runs.

## Examples

### Statistics card: how much came from the community

```yaml
type: statistics-graph
title: Community share
period: day
chart_type: bar
stat_types:
  - change
entities:
  - eg_austria:home_consumption
  - eg_austria:home_consumption_from_community
  - eg_austria:home_consumption_from_supplier
```

### Automation: notify when an import didn't go through

Replace the entity id with the one of your *Last run status* sensor
(**Settings → Devices & services → EG Austria → device**) and the notify
action with yours.

```yaml
alias: EG Austria import not OK
triggers:
  - trigger: state
    entity_id: sensor.eg_austria_home_last_run_status
    not_to:
      - ok
      - skipped_maintenance
      - unavailable
      - unknown
actions:
  - action: notify.notify
    data:
      title: EG Austria
      message: >-
        Last import: {{ states('sensor.eg_austria_home_last_run_status') }}.
        Check Settings → System → Repairs.
```

*Skipped (maintenance)* is left out because the run is retried after the
maintenance; a down portal has its own repair after three days.

### Automation: notify on a new or late invoice

Replace the entity id with the one of your **Invoice** event (**Settings →
Devices & services → EG Austria → device**) and the notify action with yours.

```yaml
alias: EG Austria invoice
triggers:
  - trigger: state
    entity_id: event.eg_austria_home_invoice
actions:
  - action: notify.notify
    data:
      title: EG Austria
      message: >-
        {% set a = trigger.to_state.attributes %}
        {% if a.event_type == 'invoice_overdue' %}
          {{ a.community }}: invoice for {{ a.month }} is {{ a.days_overdue }} days late.
        {% else %}
          {{ a.community }} {{ a.month }}: {{ '%+.2f' | format(a.amount) }} EUR
          ({{ a.event_type }}).
        {% endif %}
```

### Automation: an extra weekly re-fetch

Every scheduled run already fetches the last 62 days and, monthly, the last 13
months, so this is rarely needed. If your grid operator corrects values often,
you can re-fetch the last 120 days every week (at most 400 days per call):

```yaml
alias: EG Austria weekly re-fetch
triggers:
  - trigger: time
    at: "07:30:00"
conditions:
  - condition: time
    weekday: sun
actions:
  - action: eg_austria.refetch
    data:
      config_entry_id: 0123456789abcdef0123456789abcdef
      start_date: "{{ (now() - timedelta(days=120)).date() }}"
```

## Data updates

The integration polls the portal (cloud polling); it can't be pushed to.

- **Daily run** at a fixed time between 03:00 and 06:00 local time, picked at
  random per entry at setup. It fetches from 62 days back (the *Daily refetch
  window*), or further back to the earliest incomplete day of the last 120
  days, up to today.
- **Monthly run:** the first daily run on or after the 3rd of each month
  fetches the last 13 months instead (*Monthly refetch window*), for late
  corrections.
- **Initial run:** after setup, everything from the first activation date (if
  *Import history* is on). It is repeated by the daily runs until it succeeds.
- **After a restart:** one catch-up run 1-5 minutes after Home Assistant has
  started, if the last successful run is older than 26 hours. None if a run was attempted in the last hour.
- **Maintenance:** before every run the portal's announced maintenance windows
  are checked. Inside one (± 30 minutes), the run is postponed to 30 minutes
  after its end (*Skipped (maintenance)*).
- **Load:** requests are sent one after the other, at least 2 seconds apart,
  about 4-10 per daily run and 15-30 on the monthly run. A rate-limited run
  makes the next one go slower.
- **Every run rewrites its whole window**, so corrected values replace the old
  ones. An hour that is unknown in a run keeps its stored value.
- **How late the data is:** metered values one to several days, community
  shares up to weeks. A day counts as complete once the portal flags it so.

## Repairs and diagnostics

The integration raises a repair in **Settings > System > Repairs** when it
needs you. Each one clears itself when the cause is gone.

### Token expiry

Raised 30 days before the expiry date of an access token (or the date you
entered for a personal token), or 7 days before a session token expires. Not
raised for a token you marked *Never expires*. Create a new token and paste it
with **Reconfigure** on the integration page (see [Token](#token)). If the portal rejects the token earlier, Home Assistant
asks you to re-authenticate instead.

### Portal changed

The portal answered in a format the integration does not know, or said the
client is out of date. Nothing is written until a run passes the checks
again, so your statistics stay correct. Please download the diagnostics of the
entry or its device (three-dot menu > Download diagnostics; tokens, ids, names
and values are removed) and attach them to an
[issue](https://github.com/magicdude4eva/ha-eg-austria/issues). If the
diagnostics are not enough, we may ask for a
[debug export](#eg_austriadebug_export-debug-export).

### Held data

Some values failed a plausibility check (for example a negative or a
ten-fold value) and were not written; everything else was. The next run checks
those days again. If the portal shows the values as correct, the action
`eg_austria.release_held` lets the next run write them.

### Portal unreachable

No run succeeded on three calendar days in a row. Imports resume by
themselves; the portal keeps the data, so nothing is lost while it is down.

### Price missing

There are surplus kWh on days without a [surplus price](#surplus-price), so
surplus income and feed-in compensation stay empty for those hours. Add a
period, or check the price source, in the options. The repair clears after a
run finds a price for every overdue hour.

### Supplier price missing

There are community kWh on days without a [supplier price](#supplier-price),
so import savings stay empty for those hours. Add a period, or check the
price source, in the options. The repair clears after a run finds a price for
every overdue hour.

### Diagnostic sensors

Token expiry, data complete until, last import, last run status and (disabled
by default) the portal version. See [What you get](#diagnostic-sensors).

## Troubleshooting

### Setup errors

| Message | Cause and fix |
|---|---|
| This is neither a personal token (`ecapi_…`) nor a session token (JWT). | Copy only the value of `portal.jwtToken`, not another cookie. |
| The token has already expired. | Log in to the portal again and copy a fresh cookie. |
| Invalid date. | Enter a valid expiry date for the personal token. |
| The portal rejected the token. | The cookie or token is no longer valid; copy a fresh one. |
| This token belongs to a different member. | Reauthentication and revoke need a token of the entry's member. |
| The portal rejected the request. Accept the terms of use in the member portal first. | Log in to the portal in a browser and accept the terms of use. |
| No member is linked to this login. | The portal account has no member; check it in the portal. |
| The portal can't be reached right now. Try again later. | The portal is down, in maintenance or rate limiting. Try later. |
| The portal answered in an unexpected format. Please report an issue. | The portal changed; please [report it](https://github.com/magicdude4eva/ha-eg-austria/issues). |
| Unexpected error. | Enable [debug logging](#debug-logging) and report the issue. |
| Select at least one metering point. | Select one. |
| The selected metering points are in no energy community (or none is selected). | Select a metering point that is in a community, and at least one community. |
| Use 1-20 lower case letters, digits or `_`, starting with a letter. | Fix the slug, for example `home` or `beg`. |
| This site slug is already used by another entry. | Choose another site slug for the second entry. |
| This slug is already used in this entry. | Give every community its own slug. |
| The portal refused to create the access token. / could not be reached … / answered … in an unexpected way. | Setup continues with the session cookie; try again later with Reconfigure. If you still get the email, the token was created anyway. |
| Paste a session cookie (`portal.jwtToken`); an access token can't revoke tokens. | Revoking needs a fresh session cookie. |

Aborts: *This member and location are already configured* (the entry exists),
*The portal returned no location for this member*, *The location has no
metering points*, *More energy communities than this version supports* (more
than 9; please open an issue).

If setup of an existing entry is retried with "The EG Austria portal is
unreachable" or "… is in an announced maintenance window", Home Assistant
retries by itself. "The EG Austria portal rejected the token" or "The EG
Austria token has expired" leads to re-authentication.

### No data, or the latest days are empty

See [Getting your data flowing](#getting-your-data-flowing). Check the *Last
run status* and *Data complete until* sensors, and the repairs.

### Debug logging

On the integration page, choose **⋮ → Enable debug logging**, reproduce the
problem, then **Disable debug logging** to download the log. Or in
`configuration.yaml`:

```yaml
logger:
  default: warning
  logs:
    custom_components.eg_austria: debug
```

Tokens are never logged, and errors are redacted, but **read the log before
you post it** and remove anything personal (see [Privacy](#privacy)). For
most issues the diagnostics download is enough and safer.

## Removal

1. **Optional:** revoke the access token on the portal page
   **Zugriffstoken** (before or after deleting the entry), or, for a token the
   wizard created, with **Reconfigure → Revoke the access token** first.
   Otherwise it stays valid until it expires, because deleting the entry
   doesn't revoke it.
2. Go to **Settings → Devices & services → EG Austria**, open the entry's
   **⋮** menu and choose **Delete**.
3. To uninstall the files, remove the integration in the Marketplace and
   restart Home Assistant.

What happens:

- **Deleted:** the config entry with the stored token, the entry's own store
  (run bookkeeping, held days), its repairs, the device and the diagnostic
  sensors.
- **Kept:** the imported statistics, so your history stays (ADR 0012). To
  delete them, go to **Developer tools → Statistics**, search for
  `eg_austria`, and remove each one. If you add the integration again with the
  same slugs, it continues the same statistics.
- **In the portal:** a token you didn't revoke stays until it expires. The
  portal has no page to revoke tokens yet.

## Supported devices

None: EG Austria is a web service. The integration creates one service device
per entry to hold the diagnostic sensors; it controls no hardware.

## Privacy

Your portal token is stored in the Home Assistant config entry only and is
never logged. When reporting issues, never post tokens, member or metering point
numbers, names, addresses or real values. See [PRIVACY](PRIVACY.md) for what
is read and stored, and [CONTRIBUTING](CONTRIBUTING.md).

## Development

See [CONTRIBUTING](CONTRIBUTING.md) for the setup, tests and the privacy
guard. Decisions are recorded in [`docs/adr`](docs/adr/README.md),
specifications in [`docs/spec`](docs/spec/README.md).

## License

[MIT](LICENSE)

## AI attribution

This project is written with the help of AI tools, and it is **not "AI slop"**:

- **Human-led:** a human maintainer sets the design, reviews every change and
  decides what gets merged. Architecture decisions and specifications are written
  down first ([`docs/adr`](docs/adr/README.md), [`docs/spec`](docs/spec/README.md));
  the code follows them in small, reviewed pull requests.
- **Tested:** every change runs through automated tests with synthetic data,
  linting, Home Assistant's `hassfest`, store validation and a privacy guard in CI.
  Each release also runs on the maintainer's own Home Assistant installation
  against a real portal account first.
- **Actively maintained:** it is built and used for the maintainer's own setup
  (one site with generation and consumption, a citizen energy community (BEG), a
  regional renewable energy community (EEG) and the Zero tariff option), so it is
  tested against that setup first. Other setups are supported as far as people
  with those setups help.
- **Community:** feedback, bug reports, fixes and enhancements from other users
  and contributors are welcome; see [CONTRIBUTING](CONTRIBUTING.md).

Commits and pull requests made with AI help end with:
"🤖 Generated / Supported with ❤️ Claudia, the better AI companion".
