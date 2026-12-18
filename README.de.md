<p align="center">
  <img src="custom_components/eg_austria/brand/icon.png" alt="EG-Austria-Symbol" width="96">
</p>

<h1 align="center">EG Austria für Home Assistant (inoffiziell)</h1>

<p align="center">
  Stündliche kWh der Energiegemeinschaft aus dem EG-Austria-Mitgliederportal als Home-Assistant-Statistiken. Nur lesend.
</p>

<p align="center">
  <a href="https://github.com/magicdude4eva/ha-eg-austria/releases"><img src="https://img.shields.io/github/v/release/magicdude4eva/ha-eg-austria?include_prereleases" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/magicdude4eva/ha-eg-austria" alt="Lizenz"></a>
  <a href="hacs.json"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmagicdude4eva%2Fha-eg-austria%2Fmain%2Fhacs.json&query=%24.homeassistant&label=Home%20Assistant&prefix=%E2%89%A5%20&color=41BDF5" alt="Mindestversion von Home Assistant"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Deutsch</b>
</p>

**[EG Austria](https://eg-austria.at/) organisiert Energiegemeinschaften in
Österreich (Bürgerenergiegemeinschaften, BEG, und Erneuerbare-Energie-
Gemeinschaften, EEG) und bietet jedem Mitglied ein Webportal mit den
gemessenen Stundenwerten seiner Zählpunkte. Diese Integration liest diese
Werte und importiert sie in die Langzeitstatistiken von Home Assistant:
Bezug, Einspeisung und wie viel davon mit deinen Gemeinschaften geteilt
wurde, pro Stunde. Sie liest nur, ist von der Community gebaut und
inoffiziell.**

> **Nicht mit EG Austria verbunden, nicht von EG Austria unterstützt.** Die
> Integration nutzt die undokumentierte Web-API des Portals, die sich jederzeit
> ändern kann. Sie liest nur deine Energiedaten und ändert nichts in deinem
> Portalkonto. Einzige Ausnahme: das Erstellen oder Widerrufen ihres eigenen
> Zugangstokens (nur zum Lesen), und das nur im Einrichtungsassistenten und
> nur, wenn du zustimmst.

> [!TIP]
> **Neu bei EG Austria?** Wenn dir diese Integration nützt, kannst du dich mit
> meinem Empfehlungslink anmelden: <https://eg-austria.at/?ref=L79Y5W9G> (Code
> `L79Y5W9G`). Das unterstützt den Maintainer und kostet dich nichts extra. Es
> ist eine persönliche Empfehlung, kein Sponsoring durch EG Austria.

Die englische [README](README.md) ist die maßgebliche Fassung; die Texte in
Home Assistant erscheinen in der Sprache deiner Installation.

## Inhalt

- [Highlights](#highlights)
- [Bekannte Einschränkungen](#bekannte-einschränkungen)
- [Voraussetzungen](#voraussetzungen)
- [Installation](#installation)
- [Einrichtung](#einrichtung)
- [Token](#token)
- [Damit die Daten fließen](#damit-die-daten-fließen)
- [Was du bekommst](#was-du-bekommst)
- [Optionen](#optionen)
- [Energiegemeinschafts-Dashboard](#energiegemeinschafts-dashboard)
- [Aktionen](#aktionen)
- [Beispiele](#beispiele)
- [Datenaktualisierung](#datenaktualisierung)
- [Reparaturen und Diagnose](#reparaturen-und-diagnose)
- [Fehlerbehebung](#fehlerbehebung)
- [Entfernen](#entfernen)
- [Unterstützte Geräte](#unterstützte-geräte)
- [Datenschutz](#datenschutz)
- [Entwicklung](#entwicklung)

## Highlights

- **Stündliche Statistiken pro Standort und pro Energiegemeinschaft:** Bezug,
  Einspeisung, aus der und an die Gemeinschaft, und der Rest vom Lieferanten
  bzw. an den Überschussabnehmer.
- **Korrekturen werden überschrieben:** jeder Lauf lädt die letzten Wochen
  neu, ein monatlicher Lauf die letzten 13 Monate, damit späte Korrekturen des
  Netzbetreibers in der richtigen Stunde landen.
- **Unbekannt ist nie null:** eine Stunde, die das Portal noch nicht
  vollständig hat, bleibt leer, statt als 0 kWh geschrieben zu werden.
- **Prüfung vor dem Schreiben:** ein geändertes Portalformat schreibt nichts;
  unplausible Werte (zum Beispiel negativ oder zehnfach) werden zurückgehalten,
  alles andere wird geschrieben.
- **Reparaturen** für einen ablaufenden Token, ein geändertes Portal,
  zurückgehaltene Daten und ein nicht erreichbares Portal; eine angekündigte
  Wartung verschiebt den Lauf nur.
- **Geschwärzte Diagnose:** Tokens, IDs, Namen und Werte werden entfernt.
- **Ein Token pro Jahr:** der Assistent kann dein monatliches Sitzungs-Cookie
  in einen Zugangstoken (nur zum Lesen) umwandeln, der ein Jahr gilt.

## Bekannte Einschränkungen

Grundsätzlich, keine Einstellung ändert sie:

- **Undokumentierte API.** Das Portal hat keine öffentliche API. EG Austria
  hat nichts gegen die Integration, verspricht aber keine stabile API. Ein
  Portal-Update kann sie also stören, bis die Integration angepasst ist. In der
  Zwischenzeit wird nichts Falsches geschrieben (siehe
  [Portal geändert](#portal-geändert)).
- **Die Daten kommen spät.** Messwerte eines Tages erscheinen ein bis mehrere
  Tage später, die Gemeinschaftsanteile bis zu Wochen später. Das liegt an den
  Netzbetreibern, nicht an der Integration. Es sind keine Live-Daten.
- **Statistiken, keine Sensoren.** Die Werte sind externe Statistiken. Du
  kannst sie im Energie-Dashboard und in Statistikkarten verwenden, aber sie
  sind keine Entitätszustände, also nicht in Automationen oder
  Verlaufsdiagrammen nutzbar.
- **Nichts vor deinem Aktivierungsdatum.** Das Portal hat für Tage vor dem
  Beitritt deiner Zählpunkte keine Gemeinschaftsdaten, also auch Home
  Assistant nicht.
- **Tokens laufen ab.** Ein Sitzungs-Cookie gilt etwa einen Monat, ein
  Zugangstoken ein Jahr. Vorher kommt eine Reparaturwarnung; dann fügst du ein
  neues Sitzungs-Cookie ein.

Noch nicht umgesetzt (Phasen, siehe [ADR 0010](docs/adr/0010-phasing.md)):

- **Geld ist vorläufig, bis ein Monat abgerechnet ist.** Abgerechnete Monate
  stimmen mit deinen Rechnungen überein; davor ist es eine Schätzung (mit Zero
  bei eigenem Zero, siehe [Geld](#geld)).
- **Ein Standort pro Eintrag, Summen pro Standort.** Statistiken pro Zählpunkt,
  mehrere Standorte, Zero an andere Standorte und neue Gemeinschaftsmodelle
  sind für Phase 3 geplant, mit Testern aus der Community. Bis dahin: ein
  Eintrag pro Standort.
- Zuerst gegen ein Setup getestet (ein Standort mit Einspeisung und Bezug, eine
  BEG, eine regionale EEG). Andere Setups werden unterstützt, soweit Leute mit
  diesen Setups helfen: bitte
  [ein Issue eröffnen](https://github.com/magicdude4eva/ha-eg-austria/issues).

## Voraussetzungen

- Home Assistant mindestens in der Version des Badges oben (es wird aus
  [`hacs.json`](hacs.json) gelesen, die der Marketplace durchsetzt).
- Ein Mitgliedskonto bei EG Austria mit mindestens einem Zählpunkt in einer
  Energiegemeinschaft.
- Ein Desktop-Browser, um einmal das Sitzungs-Cookie zu kopieren (siehe
  [Token](#token)).

## Installation

**Stand:** veröffentlicht (siehe das
[neueste Release](https://github.com/magicdude4eva/ha-eg-austria/releases/latest)).
EG Austria ist im Home Assistant Marketplace (früher HACS) gelistet.

**Mit den Buttons** (sie öffnen dein eigenes Home Assistant über
[My Home Assistant](https://my.home-assistant.io/)):

[![In Home Assistant öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=magicdude4eva&repository=ha-eg-austria&category=integration)
[![Integration hinzufügen](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=eg_austria)

Der erste öffnet EG Austria in deinem Marketplace (Schritte 1-2 unten); nach
dem Herunterladen und einem Neustart startet der zweite die Einrichtung
(Schritt 4).

**Von Hand:**

1. Öffne den **Marketplace** in Home Assistant.
2. Suche nach **EG Austria**, öffne den Eintrag und wähle **Herunterladen**.
3. Starte Home Assistant neu.
4. Gehe zu **Einstellungen → Geräte & Dienste → Integration hinzufügen → EG
   Austria**.

> [!NOTE]
> Hast du EG Austria vor der Aufnahme als benutzerdefiniertes Repository
> hinzugefügt, funktioniert das weiter.

Was sich in jedem Release geändert hat, steht im
[Changelog](CHANGELOG.md) (englisch).

Nach dem Hinzufügen öffnet Home Assistant den Dialog **Benennen und
zuweisen** für das Dienstgerät "EG Austria". Ein Bereich ergibt für diesen
Dienst keinen Sinn: einfach **Überspringen und beenden** wählen. Home
Assistant zeigt diesen Dialog für jedes neue Gerät; die Integration kann ihn
nicht abschalten.

## Einrichtung

Der Assistent fragt zuerst nach einem Sitzungs-Cookie aus dem Portal und
bietet dann zwei Wege an:

| Weg | Was gespeichert wird | Gültig | Wähle ihn, wenn |
|---|---|---|---|
| **Zugangstoken erstellen (empfohlen)** | Ein Zugangstoken nur zum Lesen mit dem Namen "Home Assistant" | Ein Jahr | Fast immer. Du fügst einmal im Jahr ein Cookie ein statt jeden Monat. |
| **Sitzungs-Cookie behalten** | Das Sitzungs-Cookie selbst | Etwa einen Monat | Du keinen zusätzlichen Token im Konto willst, oder das Erstellen fehlgeschlagen ist. |

Hast du schon einen persönlichen Token (`ecapi_…`), kannst du ihn statt des
Cookies einfügen; dann fragt der Assistent nach seinem Ablaufdatum und
überspringt die Wahl.

Die Schritte der Reihe nach (Schritte mit nur einer Möglichkeit entfallen):

1. **EG Austria verbinden**, Feld *Sitzungs-Cookie oder Token*: das
   Sitzungs-Cookie einfügen (siehe
   [Das Sitzungs-Cookie: wo du es findest](#das-sitzungs-cookie-wo-du-es-findest)).
   Anführungszeichen und `portal.jwtToken=` werden automatisch entfernt.
2. **Ablauf des persönlichen Tokens**, Feld *Token gültig bis* (nur bei einem
   eingefügten `ecapi_…`-Token): das Ablaufdatum, das du beim Erstellen
   gewählt hast. Standard: ein Jahr ab heute. 30 Tage vorher kommt eine
   Reparaturwarnung.
3. **Mitglied**, Feld *Mitglied* (nur wenn deine Anmeldung für mehrere
   Mitglieder handeln kann): das Mitglied, dessen Energiedaten importiert
   werden.
4. **Nutzungsbedingungen** (nur wenn das Portal meldet, dass du sie noch nicht
   akzeptiert hast): im Browser im Portal anmelden und akzeptieren, sonst
   können die Datenabfragen fehlschlagen.
5. **Standort**, Feld *Standort* (nur wenn das Mitglied mehrere Standorte hat):
   der Standort, dessen Zählpunkte dieser Eintrag importiert. Für einen
   weiteren Standort einen weiteren Eintrag anlegen.
6. **Zugangstoken erstellen?**: *Zugangstoken erstellen (empfohlen)* oder
   *Sitzungs-Cookie behalten* (siehe Tabelle oben). Schlägt das Erstellen
   fehl, sagt der Schritt **Zugangstoken nicht erstellt** warum, und die
   Einrichtung geht mit dem Cookie weiter.
7. **Sitzungstoken läuft bald ab** (nur mit behaltenem Cookie und weniger als
   7 Tagen Restlaufzeit): ein Hinweis; die Einrichtung geht weiter.
8. **Zählpunkte**, Felder *Zählpunkte* und *Standort-Kürzel* (siehe
   [Mitglied, Standort und Zählpunkte](#mitglied-standort-und-zählpunkte) und
   [Kürzel für Standort und Gemeinschaften](#kürzel-für-standort-und-gemeinschaften)).
9. **Energiegemeinschaften**, Felder *Importieren* (die zu importierenden
   Gemeinschaften, standardmäßig alle) und *Kürzel ändern* (standardmäßig aus).
10. **Kürzel der Gemeinschaften**, Felder *Kürzel 1* … *Kürzel 9* (nur mit
    *Kürzel ändern*): ein Kürzel pro gewählter Gemeinschaft.

Der Eintrag heißt "EG Austria Home"; du kannst ihn umbenennen. Der erste
Import startet ein paar Minuten später im Hintergrund (siehe
[Damit die Daten fließen](#damit-die-daten-fließen)).

### Das Sitzungs-Cookie: wo du es findest

1. Im Desktop-Browser im Mitgliederportal <https://portal.eg-austria.at>
   anmelden (das Portal schickt dir einen Anmeldelink per E-Mail).
2. Entwicklertools öffnen (F12) → **Application** (Firefox: **Storage**) →
   **Cookies** → `portal.eg-austria.at`.
3. Den Wert von `portal.jwtToken` kopieren und im Assistenten einfügen.

Das Cookie gibt vollen Zugriff auf dein Portalkonto, solange es gilt. **Gib es
nie weiter**, nicht in einem Issue, einem Forumsbeitrag oder einem Screenshot.
Lässt du den Assistenten einen Zugangstoken erstellen, wird das Cookie für
diese eine Anfrage verwendet und danach verworfen; es wird nicht gespeichert.

### Ablauf des Tokens: was dann passiert

Die Reparatur [Token läuft ab](#token-läuft-ab) erscheint 30 Tage vor dem
Ablauf eines Zugangstokens oder 7 Tage vor dem Ablauf eines Sitzungs-Cookies.
Füge mit **Neu konfigurieren** ein frisches Sitzungs-Cookie ein und lass den
Assistenten einen neuen Token erstellen.

Lehnt das Portal den Token früher ab (abgelaufen, widerrufen oder eine
Portaländerung), zeigt Home Assistant bei der Integration **EG Austria neu
verbinden** (neu authentifizieren). Füge ein frisches Sitzungs-Cookie oder
einen `ecapi_…`-Token desselben Mitglieds ein. Ein Token eines anderen
Mitglieds wird abgelehnt (`wrong_account`).

### Mitglied, Standort und Zählpunkte

Die Listen zeigen, was das Portal liefert: Anzeigenamen der Mitglieder, Straße
und Hausnummer jedes Standorts, und für jeden Zählpunkt die Richtung (Bezug
oder Einspeisung), die **volle** Zählpunktnummer, den Anlagennamen und die
Erzeugungsart sowie den Anteil pro Gemeinschaft. Das erscheint nur im
Assistenten, in deinem eigenen Home Assistant. Gespeichert werden nur interne
IDs; Logs, Diagnose und der Titel des Eintrags enthalten diese Angaben nie.

Standardmäßig sind alle aktiven Zählpunkte gewählt. Mindestens einer ist nötig.

### Kürzel für Standort und Gemeinschaften

Die Kürzel werden Teil der Statistik-IDs, zum Beispiel
`eg_austria:home_consumption` für das Standort-Kürzel `home` und
`eg_austria:home_beg_consumption_from_community` für das Gemeinschaftskürzel
`beg`. **Sie können später nicht geändert werden**: ein anderes Kürzel würde
neue, leere Statistiken beginnen.

- **Standort-Kürzel:** Standard `home`. 1-20 Kleinbuchstaben, Ziffern oder
  `_`, beginnend mit einem Buchstaben. Ein zweiter Eintrag braucht ein anderes
  (`slug_in_use`).
- **Gemeinschaftskürzel:** Standard nach Gemeinschaftstyp: `beg` für eine
  Bürgerenergiegemeinschaft, `eeg` für eine Erneuerbare-Energie-Gemeinschaft,
  dann `eeg2`, …; `ec` für andere Typen. Jede Option unter *Importieren* zeigt
  den Namen der Gemeinschaft, ihren Typ, dein Mitglied-seit-Datum und das
  vorgeschlagene Kürzel nach dem Pfeil. Gleiches Muster wie beim
  Standort-Kürzel, eindeutig im Eintrag (`duplicate_slug`).

Die Anzeigenamen hängen nicht von den Kürzeln ab: Standortstatistiken heißen
"Zuhause …", Gemeinschaftsstatistiken tragen den Namen der Gemeinschaft aus
dem Portal, der bei einer Umbenennung im Portal nachgezogen wird.

### Neu konfigurieren

**Einstellungen → Geräte & Dienste → EG Austria → ⋮ → Neu konfigurieren**.
Hält der Eintrag einen Zugangstoken, den der Assistent erstellt hat, wählst du
zwischen:

- **Token, Zählpunkte oder Gemeinschaften ändern**: optional ein neues
  Sitzungs-Cookie oder einen Token einfügen (leer behält den gespeicherten),
  dann Zählpunkte ändern und Gemeinschaften hinzufügen. Gemeinschaften, die
  das Portal nicht mehr liefert, werden aufgelistet; um die Historie einer
  Gemeinschaft zu behalten, deren Portal-ID sich geändert hat, gib der neuen
  Gemeinschaft ihr altes Kürzel. Nicht wiederverwendete alte Kürzel werden
  stillgelegt. Liefert das Portal den gespeicherten Standort nicht mehr, fragt
  der Schritt **Standort geändert**, zu welchem Standort der Eintrag jetzt
  gehört; die Statistik-IDs bleiben gleich.
- **Zugangstoken widerrufen**: ein frisches Sitzungs-Cookie einfügen (ein
  Zugangstoken kann sich nicht selbst widerrufen, `session_cookie_required`).
  Der Token wird widerrufen; danach erstellst du einen neuen oder behältst das
  Cookie.

Ein ersetzter Token bleibt gültig, bis er abläuft. Widerrufe ihn also vorher,
wenn du ihn nicht mehr brauchst.

## Token

Zusammenfassung der [Einrichtung](#einrichtung) und des Token-Lebenszyklus:

- **Sitzungs-Cookie** (`portal.jwtToken`): aus dem Browser kopiert, etwa einen
  Monat gültig. Wird bei Einrichtung, Neuauthentifizierung, Neukonfiguration
  und Widerruf eingefügt.
- **Zugangstoken** (`ecapi_…`): vom Assistenten aus dem Cookie erstellt, **nur
  zum Lesen**, Name "Home Assistant", ein Jahr gültig. EG Austria schickt dir
  dazu eine E-Mail ("Neuer Access-Token erstellt"). Diese E-Mail ist erwartet.
- Die Integration speichert nur den verwendeten Token, sein Ablaufdatum und
  (bei einem selbst erstellten Token) dessen ID im Konfigurationseintrag von
  Home Assistant. Sie loggt den Token nie und zeigt ihn nie wieder an.
- **Widerrufen:** Neu konfigurieren → **Zugangstoken widerrufen** (siehe
  [Neu konfigurieren](#neu-konfigurieren)). Das Portal hat noch keine eigene
  Seite, um Tokens aufzulisten oder zu widerrufen. Ist das Erstellen in ein
  Zeitlimit gelaufen, kann der Token trotzdem existieren (du bekommst die
  E-Mail); der Assistent kennt dann seine ID nicht und kann ihn nicht
  widerrufen.

## Damit die Daten fließen

1. **Deine Mitgliedschaft in der Gemeinschaft muss aktiv sein.** Das Portal hat
   Gemeinschaftsdaten erst ab dem Tag, an dem deine Zählpunkte beigetreten
   sind.
2. **Den Assistenten abschließen.** Während der Einrichtung wird nichts
   importiert.
3. **Ein paar Minuten warten.** Der erste Import startet 1-5 Minuten nach der
   Einrichtung im Hintergrund. Mit **Historie ab der ersten Aktivierung
   importieren** (Standard) lädt er alles ab deinem ersten Aktivierungsdatum,
   Monat für Monat, mit Pausen zwischen den Anfragen; ein Jahr Historie dauert
   ein paar Minuten.
4. **Die letzten Tage sind oft leer.** Gestern und die Tage davor fehlen oft
   noch oder sind im Portal selbst unvollständig. Sie füllen sich bei den
   nächsten täglichen Läufen. Gemeinschaftsanteile können Wochen dauern. **Das
   ist normal, kein Fehler.**
5. **Diagnosesensoren prüfen** am Gerät "EG Austria": *Status des letzten
   Laufs* sollte *OK* sein, *Letzter Import* zeigt wann, und *Daten
   vollständig bis* den letzten Tag, für den das Portal vollständige Daten
   hatte.
6. **Statistiken finden** unter **Entwicklerwerkzeuge → Statistiken** (nach
   `eg_austria` suchen), dann ins Energie-Dashboard oder eine Statistikkarte
   übernehmen.

## Was du bekommst

### Statistiken

Externe Statistiken, Einheit kWh, stündlich, mit laufender Summe. `<site>` und
`<c>` sind deine [Kürzel](#kürzel-für-standort-und-gemeinschaften).

| Statistik-ID | Name | Bedeutung |
|---|---|---|
| `eg_austria:<site>_consumption` | Zuhause Bezug | Gemessener Bezug der gewählten Bezugszählpunkte |
| `eg_austria:<site>_generation` | Zuhause Einspeisung | Gemessene Einspeisung der gewählten Einspeisezählpunkte |
| `eg_austria:<site>_consumption_from_community` | Zuhause Bezug aus Gemeinschaften | Bezug, den alle deine Gemeinschaften zusammen gedeckt haben |
| `eg_austria:<site>_generation_to_community` | Zuhause Einspeisung an Gemeinschaften | Einspeisung, die alle deine Gemeinschaften zusammen abgenommen haben |
| `eg_austria:<site>_consumption_from_supplier` | Zuhause Bezug vom Lieferanten | Der Rest, von deinem Stromlieferanten |
| `eg_austria:<site>_generation_to_surplus` | Zuhause Einspeisung an Überschussabnehmer | Der Rest, an deinen Überschussabnehmer |
| `eg_austria:<site>_<c>_consumption_from_community` | *Name der Gemeinschaft* Bezug aus Gemeinschaft | Bezug, den Gemeinschaft `<c>` gedeckt hat |
| `eg_austria:<site>_<c>_generation_to_community` | *Name der Gemeinschaft* Einspeisung an Gemeinschaft | Einspeisung, die Gemeinschaft `<c>` abgenommen hat |

Statistiken einer Richtung ohne gewählten Zählpunkt (zum Beispiel
Einspeisung, wenn du nur einen Bezugszählpunkt gewählt hast) werden nicht
angelegt. Die eigenen Statistiken einer Gemeinschaft beginnen an ihrem
Aktivierungsdatum. Die Namen folgen der Sprache von Home Assistant.

### Geld

Statistiken in € (Einheit `€`, stündlich, mit laufender Summe), neben den kWh:

| Statistik-ID | Name | Bedeutung |
|---|---|---|
| `eg_austria:<site>_feed_in_eur` | Home Einspeiseertrag aus Gemeinschaften | Was deine Gemeinschaften für deine Einspeisung zahlen |
| `eg_austria:<site>_consumption_eur` | Home Kosten für Bezug aus Gemeinschaften | Was du deinen Gemeinschaften zahlst |
| `eg_austria:<site>_<c>_feed_in_eur` | *Gemeinschaftsname* Einspeiseertrag | Dasselbe für Gemeinschaft `<c>` |
| `eg_austria:<site>_<c>_consumption_eur` | *Gemeinschaftsname* Bezugskosten | Dasselbe für Gemeinschaft `<c>` |
| `eg_austria:<site>_surplus_eur` | Home Überschuss-Ertrag | Überschuss-kWh × dein [Überschusspreis](#überschusspreis) (nur mit Überschusspreis) |
| `eg_austria:<site>_feed_in_total_eur` | Home Einspeisevergütung | Ertrag aus Gemeinschaften + Überschuss-Ertrag (nur mit Überschusspreis) |
| `eg_austria:<site>_import_savings_eur` | Home Ersparnis beim Bezug | Gemeinschafts-kWh × dein [Lieferantenpreis](#lieferantenpreis) − Bezugskosten aus Gemeinschaften (nur mit Lieferantenpreis) |
| `eg_austria:<site>_<c>_import_savings_eur` | *Gemeinschaftsname* Ersparnis beim Bezug | Dasselbe für Gemeinschaft `<c>` |
| `eg_austria:<site>_supplier_eur` | Home Energiekosten Lieferant | Bezug vom Lieferanten × dein Lieferantenpreis: nur der Energieanteil, nicht deine Lieferantenrechnung (nur mit Lieferantenpreis) |

- **Keine Tarife einzugeben.** Die Gemeinschaftsbeträge sind die stündlichen
  Beträge, die das Portal selbst zeigt (`earnings`, `spendings`); sie enthalten
  bereits Servicegebühr und USt. bzw. MAT und folgen der Preisänderung der
  EG Austria jeweils am 1. Jänner.
- **Abgerechnete Monate stimmen mit deinen Rechnungen.** Sobald die
  EG Austria einen Monat abgerechnet hat (meist 3 bis 5 Wochen später,
  manchmal Monate), liest die Integration die Rechnungsbeträge aus dem Portal
  und skaliert die Stunden dieses Monats pro Gemeinschaft so, dass die
  Monatssumme der Rechnung entspricht, inklusive Zero-Tarif und späterer
  Korrekturen. Stunden und Tage bleiben eine Näherung, Monate sind exakt.
  Wird eine Rechnung storniert, ist der Monat bis zur neuen Rechnung wieder
  vorläufig.
- **Mehrere Standorte oder Zählpunkte in einer Gemeinschaft:** Die EG Austria
  stellt eine Rechnung pro Mitglied, Gemeinschaft und Richtung, für alle
  deine Zählpunkte zusammen. Ist ein anderer deiner Zählpunkte (ein anderer
  Standort oder einer, den dieser Eintrag nicht auswählt) im selben Monat in
  derselben Gemeinschaft, holt die Integration deine vorläufige Summe über
  all diese Zählpunkte vom Portal (eine zusätzliche Anfrage pro Gemeinschaft
  und Lauf) und gibt diesem Eintrag seinen Anteil an der Rechnung, im
  Verhältnis zu seinen vorläufigen Beträgen; die Einträge all deiner
  Standorte ergeben zusammen die Rechnung. Der Monat gilt als
  **abgerechnet** (`settled_shared` in der Diagnose). Liefert das Portal
  diese Summe nicht, bleibt der Monat **vorläufig**. Die Diagnose listet
  diese Monate unter `other_points`. Aus so einem Monat wird kein Zero-Tarif
  abgeleitet.
- **Davor eine Schätzung mit Zero:** das Portal bewertet Zero-kWh zum
  Standardtarif. Bei eigenem Zero (deine PV und dein Verbrauch im selben
  Zero-Plan) schätzt die Integration die Zero-kWh jedes Tages (das Kleinere
  aus an und von der Gemeinschaft) und bewertet sie mit deinem Zero-Tarif,
  den sie aus deinen abgerechneten Rechnungen ableitet. Noch nicht
  abgerechnete Monate liegen so nahe an der Rechnung. Bis der erste Monat mit
  Zero abgerechnet ist, bleiben Zero-kWh beim Standardtarif. Zero an einen
  anderen Standort wird nicht geschätzt; die Rechnungen korrigieren ihn
  trotzdem pro Monat.
- **Die Einspeisevergütung** bewertet Gemeinschafts-kWh zum
  Gemeinschaftstarif und nur den Überschuss zum Überschusspreis. Sie ist als
  Vergütung deiner Einspeisung im Energie-Dashboard gedacht, statt einer, die
  die ganze Einspeisung zum Überschusspreis bewertet; vergleiche beide ein paar
  Monate, bevor du umstellst.
- Stunden ohne Überschusspreis bleiben leer und lösen die Reparatur
  [Überschusspreis fehlt](#überschusspreis-fehlt) aus (außer im laufenden und
  im Vormonat einer Monatstabelle, deren Preise später veröffentlicht werden).

**€ einrichten:** Ertrag und Kosten der Gemeinschaften brauchen nichts: sie
erscheinen mit dem ersten Lauf. Für den Rest **Einstellungen → Geräte &
Dienste → EG Austria → Konfigurieren** öffnen:

1. **Überschusspreis** (was dein Überschussabnehmer zahlt, zum Beispiel die
   monatliche Preistabelle der ÖMAG) ergänzt *Überschuss-Ertrag* und
   *Einspeisevergütung*.
2. **Lieferantenpreis** (der Energiepreis deines Lieferanten pro kWh) ergänzt
   *Ersparnis beim Bezug* und *Energiekosten Lieferant*.

Die [€-Zusammenfassungssensoren](#-zusammenfassungssensoren) und das
[Dashboard](#energiegemeinschafts-dashboard) übernehmen sie beim nächsten Lauf.

> [!TIP]
> 💡 **Vergütung im Energie-Dashboard:** ist deine Einspeisequelle unter
> **Einstellungen → Dashboards → Energie → Netzeinspeisung** mit einem festen
> oder ÖMAG-Preis für die *ganze* Einspeisung bewertet, stimmt das nicht, weil
> Gemeinschafts-kWh zum Gemeinschaftstarif bezahlt werden. Mit Überschusspreis
> kannst du stattdessen `eg_austria:<site>_feed_in_total_eur`
> (*Einspeisevergütung*) als Vergütung nehmen (*Entität verwenden, die den
> erhaltenen Gesamtbetrag erfasst*). Stelle erst um, wenn du beide über **zwei
> abgerechnete Monate** verglichen hast (beide Gemeinschaften abgerechnet,
> siehe das Attribut *Abrechnung* der €-Zusammenfassungssensoren): davor sind
> die letzten Wochen noch Schätzungen, und die Statistik liegt etwa zwei Wochen
> hinter deiner Live-Quelle.

### Rechnungs-Ereignis

Eine Ereignis-Entität am Dienstgerät, **Rechnung**, löst aus, wenn das Portal
eine neue Rechnung oder Gutschrift für eine deiner Gemeinschaften bucht
(`invoice_booked`), wenn eine Korrektur oder Neuabrechnung eintrifft
(`invoice_corrected`) und wenn ein Monat überfällig ist (`invoice_overdue`):
seine Daten sind vollständig, seit Monatsende sind 25 Tage vergangen und eine
Gemeinschaft, die zuvor abgerechnet hat, hat ihn nicht abgerechnet. Ein
überfälliger Monat wird einmal gemeldet. Der erste Lauf nach Installation oder
Update lernt nur die vorhandenen Rechnungen, alte werden nicht gemeldet
(ein bereits überfälliger Monat schon). Die
Integration sendet selbst keine Nachricht; das macht eine Automation (siehe
[Beispiele](#beispiele)).

| Attribut | Inhalt |
|---|---|
| `event_type` | `invoice_booked`, `invoice_corrected` oder `invoice_overdue` |
| `community` | Name der Gemeinschaft im Portal |
| `month` | Abgerechneter Monat, `YYYY-MM` |
| `direction` | `consumption` oder `generation` (nicht bei einer Korrektur) |
| `amount` | EUR, positiv, wenn du Geld bekommst (nicht bei überfälligen Rechnungen) |
| `days_overdue` | Tage seit Monatsende (nur überfällige Rechnungen) |

Dafür liest die Integration zusätzlich `billing/pending-invoices` (nur lesend);
schlägt diese Abfrage fehl, wartet nur das Ereignis „überfällig“.

### Diagnosesensoren

Am Dienstgerät "EG Austria":

| Sensor | Zeigt |
|---|---|
| Token läuft ab | Wann der gespeicherte Token abläuft |
| Daten vollständig bis | Letzter Tag der lückenlosen Folge von Tagen, die das Portal als vollständig meldet (Gemeinschaftsanteile) |
| Zählerdaten bis | Letzter Tag mit Zählerwerten für jede Stunde; meist rund zwei Wochen vor *Daten vollständig bis* |
| Letzter Import | Ende des letzten erfolgreichen Laufs |
| Status des letzten Laufs | *OK*, *Teilweise importiert*, *Übersprungen (Wartung)*, *Anmeldung fehlgeschlagen*, *Portal geändert*, *Portal nicht erreichbar*, *Anfragelimit erreicht*; bleibt über Neustarts erhalten |
| Portal-Version | Der Build des Portals (standardmäßig deaktiviert) |

Sie bleiben verfügbar, wenn das Portal ausfällt: *Status des letzten Laufs*
zeigt dann *Portal nicht erreichbar*. Es gibt keine Energiesensoren; die
Energiewerte gibt es nur als Statistiken.

### Zusammenfassungssensoren

Anteile in Prozent, die Statistikkarten nicht berechnen können. Jeder kommt
zweimal: *Monat bisher* (vom 1. dieses Monats bis *Daten vollständig bis*) und
*Vormonat* (der letzte Monat, dessen Tage alle vollständig sind). Zähler und
Nenner decken immer dieselben vollständigen Stunden ab, damit die späten
Gemeinschaftsdaten und deine Live-Quellen zusammenpassen.

| Sensor | Anteil |
|---|---|
| Einspeisung an Gemeinschaften | Einspeisung an Gemeinschaften ÷ gemessene Einspeisung |
| Bezug aus Gemeinschaften | Bezug aus Gemeinschaften ÷ gemessener Bezug |
| *Gemeinschaft* Einspeiseanteil | Anteil dieser Gemeinschaft an der gemessenen Einspeisung |
| *Gemeinschaft* Bezugsanteil | Anteil dieser Gemeinschaft am gemessenen Bezug |
| PV selbst verbraucht | (PV-Erzeugung − gemessene Einspeisung) ÷ PV-Erzeugung, 0-100 % (nur mit [PV-Quelle](#vergleichsquellen)) |
| PV an Gemeinschaften | Einspeisung an Gemeinschaften ÷ PV-Erzeugung (nur mit PV-Quelle) |
| PV an Überschussabnehmer | Einspeisung an den Überschussabnehmer ÷ PV-Erzeugung (nur mit PV-Quelle) |
| Abweichung Einspeisung | (deine Einspeisequelle − gemessene Einspeisung) ÷ gemessene Einspeisung (nur mit Einspeisequelle) |
| Abweichung Netzbezug | (deine Netzbezugsquelle − gemessener Bezug) ÷ gemessener Bezug (nur mit Netzbezugsquelle) |

Attribute: `period_start`, `period_end`, `numerator_kwh`, `denominator_kwh`.
Ein Sensor ist unbekannt, solange sein Zeitraum noch keinen vollständigen Tag
hat (am Monatsanfang ist *Monat bisher* das oft) oder der Nenner 0 ist. Sie
haben keine State-Class, Home Assistant führt also keine Langzeitstatistik
dazu; die kWh-Werte bleiben in den Statistiken oben
([ADR 0014](docs/adr/0014-summary-sensors.md)). Die Werte werden nach dem Start
von Home Assistant und nach jedem Import neu berechnet.

### €-Zusammenfassungssensoren

Die Geldsummen für dieselben zwei Zeiträume und dieselben vollständigen
Stunden (Issue [#75](https://github.com/magicdude4eva/ha-eg-austria/issues/75)),
in €:

| Sensor | Summe von |
|---|---|
| Einspeiseertrag aus Gemeinschaften | `<site>_feed_in_eur` |
| Kosten für Bezug aus Gemeinschaften | `<site>_consumption_eur` |
| *Gemeinschaft* Einspeiseertrag | `<site>_<c>_feed_in_eur` |
| *Gemeinschaft* Bezugskosten | `<site>_<c>_consumption_eur` |
| Überschuss-Ertrag | `<site>_surplus_eur` (nur mit [Überschusspreis](#überschusspreis)) |
| Einspeisevergütung | `<site>_feed_in_total_eur` (nur mit Überschusspreis) |
| Ersparnis beim Bezug | `<site>_import_savings_eur` (nur mit [Lieferantenpreis](#lieferantenpreis)) |
| *Gemeinschaft* Ersparnis beim Bezug | `<site>_<c>_import_savings_eur` (nur mit Lieferantenpreis) |
| Energiekosten Lieferant | `<site>_supplier_eur` (nur mit Lieferantenpreis) |

Attribute: `period_start`, `period_end` und `settlement` (*Abrechnung*):
*abgerechnet*, wenn jede Gemeinschaft, von der der Wert abhängt, diesen Monat
abgerechnet hat (der Wert entspricht den Rechnungen), *teilweise abgerechnet*,
wenn erst manche, *vorläufig* davor (die Portalbeträge mit der Zero-Schätzung).
Überschuss-Ertrag und Energiekosten Lieferant haben keine Abrechnung (`null`):
ihre Preise kommen von deinem Überschussabnehmer und Lieferanten. Wie die Anteile haben sie keine State-Class und sind
unbekannt, solange ein Zeitraum keinen vollständigen Tag oder keine
Geldwerte hat.

> [!TIP]
> 💡 **Energie-Dashboard:** die Integration ändert dein Energie-Dashboard nie.
> Hast du schon eine Live-Quelle vor Ort (Smart-Meter-Leser, Wechselrichter),
> behalte sie für Netzbezug, Netzeinspeisung und Solar: die Portaldaten kommen
> Tage später, und beide zusammen zählen doppelt. Nutze die
> `eg_austria`-Statistiken in Statistikkarten zum Vergleich und für deine
> Gemeinschaftsanteile.
>
> Ohne Live-Quelle kannst du sie unter **Einstellungen → Dashboards →
> Energie** wählen: **Netzbezug** → `eg_austria:<site>_consumption`,
> **Netzeinspeisung** → `eg_austria:<site>_generation`. Die letzten Tage
> bleiben dann leer, bis das Portal sie hat.

## Optionen

**Einstellungen → Geräte & Dienste → EG Austria → Konfigurieren**, dann
*Import-Einstellungen* oder *Vergleichsquellen* wählen. Jeder Schritt speichert
nur seine eigenen Felder. Der Eintrag wird beim Speichern neu geladen.

### Import-Einstellungen

| Option | Standard | Bereich | Wirkung |
|---|---|---|---|
| Plausibilitätsgrenze pro Stunde (kWh) | 50 | 1-1000, Schritt 0,5 | Stundenwerte darüber werden als unplausibel zurückgehalten. |
| Tägliches Nachladefenster (Tage) | 62 | 31-400 | Die letzten Tage, die bei jedem täglichen Lauf neu geladen werden. |
| Monatliches Nachladefenster (Monate) | 13 | 1-36 | Monate, die der monatliche Lauf neu lädt (späte Korrekturen). |
| Historie ab der ersten Aktivierung importieren | Ein | ein/aus | Beim ersten Lauf alle Daten seit dem Beitritt der Zählpunkte zu einer Gemeinschaft importieren. Aus: nur das tägliche Fenster. |

### Vergleichsquellen

Optionale Energiestatistiken deines eigenen Live-Zählers oder Wechselrichters,
die mit den Portaldaten verglichen werden (Zusammenfassungen und das erzeugte
Dashboard bauen darauf auf). Jede Marke funktioniert; jedes Feld nimmt eine
Energiestatistik mit Summe (State-Class `total` oder `total_increasing`,
Einheit Wh, kWh, MWh, …).

| Option | Wirkung |
|---|---|
| Netzeinspeisung | Ins Netz eingespeiste Energie, wie dein Live-Zähler oder Wechselrichter sie misst. |
| Netzbezug | Aus dem Netz bezogene Energie, wie dein Live-Zähler oder Wechselrichter sie misst. |
| PV-Erzeugung | Gesamte Erzeugung deiner PV-Anlage. Ohne sie entfallen PV-Karten und -Werte. |

Bis du diesen Schritt einmal speicherst, sind die Felder aus dem
Energie-Dashboard vorausgefüllt: *Ins Netz eingespeist* und *Netzbezug* der
ersten Netzquelle und die erste Solarquelle. Die Integration liest diese
Einstellungen nur und ändert sie nie. Lass ein Feld leer, wenn du diese Quelle
nicht hast; die eigenen `eg_austria:`-Statistiken der Integration lassen sich
hier nicht wählen.

### Überschusspreis

Optional. Der Preis, den dein Überschussabnehmer (z. B. ÖMAG) für die
Einspeisung zahlt, die nicht an deine Gemeinschaften ging. Damit bekommst du
*Überschuss-Ertrag* und *Einspeisevergütung* (siehe [Geld](#geld)). Wähle eine
Quelle:

| Quelle | Verwendung |
|---|---|
| Fixpreis | Eine Zeile pro Zeitraum, Startdatum und ct/kWh inkl. USt.: `2026-01-01: 7,5`. Ein Zeitraum gilt bis zum Beginn des nächsten. |
| Preissensor | Ein Sensor in EUR/kWh oder ct/kWh mit Langzeitstatistik (State-Class). Verwendet wird der Stundenmittelwert, weil Gemeinschaftsdaten Wochen später kommen. |
| Monatliche Preistabelle | Ein Attribut einer Entität, das Monate auf Preise abbildet, z. B. der Preistabellen-Sensor der [ÖMAG-Integration](https://github.com/nn-homeassistant/ha-oemag) (Attribut `preise`, ct/kWh). Wird vorgeschlagen, wenn vorhanden. |

*Keine* entfernt den Preis; die Überschuss-Statistiken enden, ihr Verlauf bleibt.

### Lieferantenpreis

Optional. Der **Energiepreis** deines Stromlieferanten pro kWh: was du deinem
Lieferanten für die kWh bezahlt hättest, die eine Gemeinschaft geliefert hat.
Damit bekommst du die *Ersparnis beim Bezug* pro Gemeinschaft und für den
Standort: Gemeinschafts-kWh zu diesem Preis minus dem, was die Gemeinschaft
verrechnet hat (siehe [Geld](#geld)). Die Kostenseite folgt den Rechnungen und
der Zero-Schätzung, die Ersparnis also auch.

Trage nur den Energiepreis inkl. USt. laut Lieferantenrechnung ein: ohne
Grundgebühr, Netzentgelte und Abgaben. Ein Lieferanten- oder Preiswechsel ist
ein neuer Zeitraum. Beispiel mit erfundenen Preisen: `2026-01-01: 12,5` und
`2026-10-01: 15,2`. Es gibt dieselben Quellen wie beim Überschusspreis (fix,
Preissensor, Monatstabelle); vorgeschlagen wird nichts.

Ersparnisse bei Netzentgelten und Abgaben für Gemeinschafts-kWh (z. B. der
reduzierte Netzarbeitspreis einer regionalen EEG) sind noch nicht enthalten,
EEG-Ersparnisse sind also zu niedrig
([#76](https://github.com/magicdude4eva/ha-eg-austria/issues/76)).

*Keine* entfernt den Preis; die Ersparnis-Statistiken enden, ihr Verlauf
bleibt.

## Energiegemeinschafts-Dashboard

Die Integration bringt ein fertiges Dashboard mit: die Datumsauswahl von
Home Assistant und eigene Karten und Diagramme, die ihr folgen. Es verwendet die
Statistiken deines Eintrags und die gewählten
[Vergleichsquellen](#vergleichsquellen) und lässt Karten für nicht gesetzte
Quellen weg.

**Einmal hinzufügen:** **Einstellungen → Dashboards → Dashboard hinzufügen**,
dann unter *Benutzerdefiniert* **EG Austria energy community** wählen. Fehlt
*Benutzerdefiniert* nach dem Installieren oder Aktualisieren, die Seite im
Browser neu laden (oder die App neu starten): Das Frontend lädt das
Dashboard-Skript nur beim Öffnen der Seite. Die
Integration legt Dashboards nie selbst an und ändert sie nicht. Das Dashboard
wird bei jedem Laden neu aufgebaut; eine neue Quelle oder Gemeinschaft
erscheint also ohne Bearbeiten. Um es von Hand zu ändern, im Dashboard-Menü
*Kontrolle übernehmen* wählen; danach bleibt es so, wie du es bearbeitet hast.

**Nach einem Neustart:** Eine Seite, die vor dem Einrichten der Integration
geöffnet wurde, zeigt *Timeout waiting for strategy element
ll-strategy-dashboard-eg-austria*. Lade sie neu, sobald Home Assistant
gestartet ist (nach ein bis zwei Minuten).

Der Dialog schlägt den Titel *Energiegemeinschaft* und das Symbol
`mdi:home-group` vor; beides lässt sich ändern.

![Die Karten unter der Datumsauswahl: Übersichtskacheln für Bezug, Einspeisung, Kosten und Ertrag mit einem Balken pro Gemeinschaft, kleine Kacheln für Verbrauch, PV, Gemeinschafts-Saldo und Ersparnis und eine Karte pro Gemeinschaft](docs/images/dashboard.png)

*Beispiel mit erfundenen Daten.*

Was es zeigt, eine Ansicht pro EG-Austria-Eintrag, von oben nach unten:

| Teil | Karten |
|---|---|
| Gewählter Zeitraum | Ein Hinweis zu den zwei Verzögerungen (Gemeinschaftsanteile vollständig bis *Daten vollständig bis*, Zählerwerte bis *Zählerdaten bis*); der **Importstatus** in einer Zeile: *Daten vollständig bis*, *Zählerdaten bis*, *Letzter Lauf* (grün bei OK, orange, wenn ein späterer Lauf aufholt: teilweise, Wartung, Ratenlimit; rot, wenn du eingreifen musst: Anmeldung fehlgeschlagen, Portal geändert, nicht verfügbar), *Letzter Import*, *Token läuft ab* als Datum (orange in den letzten zwei Wochen, rot nach Ablauf) und ein Link zum Energie-Dashboard; ein Klick auf einen Wert öffnet seine Details. Dann eine Datumsauswahl, die mit dem **neuesten Monat mit Gemeinschaftsanteilen** öffnet: dem aktuellen Monat, sobald er welche hat, sonst dem Monat von *Daten vollständig bis* (in den ersten etwa zwei Wochen eines Monats also dem Vormonat). Mit ‹ › zu anderen Monaten blättern, *Jetzt* für den aktuellen Monat oder eine Woche, ein Jahr oder einen beliebigen Zeitraum wählen; nach deiner Wahl verschiebt das Dashboard die Auswahl bis zum Neuladen der Seite nicht mehr. Darunter, der Auswahl folgend: die **Übersichtskarte** mit vier Kacheln: *Bezug* (aus den Gemeinschaften, mit ihrem Anteil an deinem gesamten Bezug), *Einspeisung* (an die Gemeinschaften, mit ihrem Anteil) und mit €-Statistiken *Kosten* (an die Gemeinschaften bezahlt; der Rest sind die Energiekosten beim Lieferanten) und *Ertrag* (von den Gemeinschaften bezahlt; der Rest ist der Überschuss-Ertrag); jede Kachel hat einen Balken, eine Zeile pro Gemeinschaft und für den Rest und den Vorzeitraum unter der Summe. Unter den vier: *Gesamtverbrauch* (Anteil aus Gemeinschaften), mit PV-Quelle *PV-Erzeugung* (Anteil selbst verbraucht), der **Gemeinschafts-Saldo** (Ertrag von den Gemeinschaften minus Kosten) und *Gespart ggü. Lieferant*. Dann **eine Karte pro Gemeinschaft**, zwei nebeneinander, wenn der Bildschirm Platz hat, mit den eingespeisten und bezogenen kWh und ihrem Anteil an deiner gesamten Einspeisung und deinem Bezug, mit € daneben (siehe unten); dann **wohin die Einspeisung ging** und **woher der Bezug kam**: ein eigenes Balkendiagramm pro Tag (pro Stunde für einen einzelnen Tag, pro Monat für längere Zeiträume) in den Farben der Kacheln, mit kWh und Anteil jedes Teils in der Legende und allen Teilen eines Balkens im Tooltip. Tage ab *Daten vollständig bis* haben noch keine Gemeinschaftsaufteilung: ihr Balken zeigt die Zählersumme, schraffiert, hinter einer gestrichelten Linie |
| Typischer Tag | Dein durchschnittlicher Tag im gewählten Zeitraum (bis *Daten vollständig bis*), pro Uhrzeit: Bezug (aus Gemeinschaften und vom Lieferanten) mit den **besten drei Stunden** für große Verbraucher (dann kam der größte Teil deines Bezugs aus den Gemeinschaften; ab 5 % angezeigt), und Einspeisung mit den Stunden **bei untergegangener Sonne** schattiert (typisch ein Heimspeicher, der abends einspeist) und dem Gemeinschaftsanteil nachts gegenüber tagsüber. Aus den gespeicherten Stundenstatistiken, keine zusätzlichen Portalabfragen; die Sonnenzeiten nutzen den Standort von Home Assistant. Braucht jeweils die Bezugs- bzw. Einspeisestatistik |
| Letzte 12 Monate | Dieselben zwei Diagramme pro Monat; ein nur teilweise aufgeteilter Monat zeigt den Rest schraffiert obenauf. Darunter der **Gemeinschaftsanteil pro Monat** (standardmäßig *Beides* nebeneinander, oder *Bezug* / *Einspeisung* einzeln): der Anteil deines Bezugs aus den Gemeinschaften und deiner Einspeisung an sie; die Einzelansichten zeigen zusätzlich den gleichen Monat im Vorjahr als Ring und Linie, sobald die Historie so weit zurückreicht. Gezählt bis *Daten vollständig bis*: der laufende Monat ist ab seinem siebten Tag schraffiert, der erste Monat der Historie fehlt, weil er mitten im Monat beginnt |
| Deine eigenen Quellen | Mit PV-Quelle PV-Erzeugung vs. gemessene Einspeisung vs. Gemeinschaften pro Monat; mit Einspeise- oder Netzbezugsquelle gemessen vs. deine Quelle im gewählten Zeitraum, als Balken nebeneinander (die beiden stimmen eng überein, Linien würden sich verdecken), mit der Abweichung in % in der Legende (ganzer Zeitraum) und im Tooltip (pro Balken). Dasselbe Diagramm wie oben, also ohne Zusatz *(Änderung)* |

Diagramme und Gemeinschaftskarten stehen paarweise nebeneinander, wann immer
der Bildschirm Platz hat (auch in einer Ansicht mit drei Spalten), am Handy
untereinander. Jede Gemeinschaft behält in allen Diagrammen ihre Farbe (die
erste blau, die zweite grün), der Überschussabnehmer ist orange, der
Lieferant grau. Die Beschriftungen folgen der Sprache deines Profils
(Englisch oder Deutsch).

Die Datumsauswahl merkt sich die zuletzt gewählte Voreinstellung im Browser,
wie das Energie-Dashboard. Solange du keine gewählt hast, legt das Dashboard
dort *Dieser Monat* ab (nur im Browser, nie in Home Assistant), weil *Heute*
noch keine Gemeinschaftsdaten hat: Gemeinschaftsanteile kommen etwa zwei
Wochen später. Die neuesten Tage zeigen Einspeisung und Bezug, aber noch keine
Gemeinschaftsaufteilung, bis das Portal sie hat (*Daten vollständig bis*).

Das (i) in der Ecke der Übersichts- und Gemeinschaftskarten erklärt, wie ihre
Zahlen zustande kommen. Fahre über eine Zeile einer kWh-Kachel (am Handy lange
drücken), dann siehst du denselben Teil im Vorzeitraum mit der Änderung in %
und den besten Tag; über einem Balkensegment stehen sein Name und Wert.
Übersichts- und Gemeinschaftskarten zählen nur bis *Daten vollständig bis*,
damit alle Zahlen darin dieselben Tage abdecken; im aktuellen Monat steht dort
*bisher, bis* zu diesem Tag. Den gewählten Zeitraum lesen sie über ein
Detail des Frontends, das keine öffentliche Schnittstelle ist; ändert ein
Home-Assistant-Update es, zeigen sie stattdessen den aktuellen Monat. Die
Datumsauswahl selbst zeigt das Jahr nur für Monate außerhalb des aktuellen
Jahres (ein Home-Assistant-Detail ohne Einstellung); die Gemeinschaftskarten
zeigen es immer.

**€ in den Karten.** Sobald es die [Geld-Statistiken](#geld) gibt, ergänzt
die Übersichtskarte *Kosten* und *Ertrag*: € pro Gemeinschaft, dazu als Rest
die Energiekosten beim Lieferanten (mit Lieferantenpreis) und der
Überschuss-Ertrag (mit Überschusspreis). Der *Gemeinschafts-Saldo* ist Ertrag
minus Kosten mit den Gemeinschaften; er ist negativ (rot), wenn du mehr
beziehst als einspeist, was für ein Mitglied ohne viel Überschuss normal ist.
Auch *Gespart ggü. Lieferant* kann negativ sein, wenn der Preis einer
Gemeinschaft über dem Energiepreis deines Lieferanten liegt. Die
Gemeinschaftskarten zeigen € neben eingespeist und bezogen und mit
Lieferantenpreis *Gespart*. Beträge heißen **abgerechnet** (mit Häkchen), wenn
die EG Austria jeden Monat des gewählten Zeitraums für diese Gemeinschaft und
Richtung abgerechnet hat, sonst *vorläufig* (Uhr) oder *teilweise
abgerechnet* (halber Kreis), kursiv; die Gemeinschaftskarte zeigt das neben
dem Zeitraum. Die abgerechneten Monate werden beim Laden des Dashboards
gelesen; nach einem Lauf also neu laden, um eine neue Abrechnung zu sehen. Der
Lieferantenteil von *Kosten* sind mit Lieferantenpreis die Energiekosten beim
Lieferanten (nur der Energieanteil, ohne Grundpreis und Netzentgelte, also
nicht deine Lieferantenrechnung).

**Dashboard früher übernommen?** Ein Dashboard, für das du die Kontrolle
übernommen hast, hat noch die alte Zeitraumkarte mit Ringen; sie zeigt jetzt
einen Hinweis. Entferne sie oder füge das Dashboard neu hinzu, um die neuen
Karten zu bekommen.

Die € weichen von der *Energieanalyse* im Portal (*Ausgaben*, *Einkünfte*)
ab: das Portal bewertet Zero-kWh zum Standardtarif ("Zero-Option nicht
berücksichtigt"), die Integration folgt ab der Abrechnung eines Monats deinen
Rechnungen und schätzt Zero davor (siehe [Geld](#geld)).

## Aktionen

### `eg_austria.refetch`: Neu abrufen

Ruft einen Zeitraum erneut aus dem Mitgliederportal ab und schreibt seine
Statistiken neu. Läuft im Hintergrund.

| Feld | Pflicht | Beschreibung |
|---|---|---|
| `config_entry_id` (Eintrag) | ja | Der EG-Austria-Eintrag. |
| `start_date` (Startdatum) | nein | Erster abzurufender Tag. Standard: das tägliche Fenster (62 Tage) vor dem Enddatum. |
| `end_date` (Enddatum) | nein | Letzter abzurufender Tag. Standard: heute. Höchstens 400 Tage nach dem Startdatum. |

```yaml
action: eg_austria.refetch
data:
  config_entry_id: 0123456789abcdef0123456789abcdef
  start_date: "2026-01-01"
  end_date: "2026-03-31"
```

Abgelehnt, wenn das Startdatum nach dem Enddatum liegt, das Enddatum in der
Zukunft liegt, der Zeitraum länger als 400 Tage ist, der Eintrag unbekannt oder
nicht geladen ist, oder für den Eintrag schon ein Import läuft.

### `eg_austria.release_held`: Zurückgehaltene Tage freigeben

Gibt Tage frei, die die Prüfung zurückgehalten hat, damit der nächste Lauf sie
so schreibt, wie das Portal sie liefert. Startet selbst keinen Lauf. Nur
verwenden, wenn du im Portal geprüft hast, dass die Werte stimmen (siehe
[Zurückgehaltene Daten](#zurückgehaltene-daten)).

| Feld | Pflicht | Beschreibung |
|---|---|---|
| `config_entry_id` (Eintrag) | ja | Der EG-Austria-Eintrag. |
| `statistic_key` (Statistik-Schlüssel) | nein | Nur diese Statistik, zum Beispiel `home_generation` (die Statistik-ID ohne `eg_austria:`). Standard: alle. |
| `date` (Datum) | nein | Nur dieser Tag. Standard: alle zurückgehaltenen Tage. |

```yaml
action: eg_austria.release_held
data:
  config_entry_id: 0123456789abcdef0123456789abcdef
  statistic_key: home_generation
  date: "2026-06-15"
```

Wähle den Eintrag im UI-Editor der Aktion, oder kopiere seine ID aus der
Adresszeile der Seite des Eintrags.

### `eg_austria.debug_export`: Debug-Export

Nur wenn ein Maintainer in einem Issue darum bittet. Die Aktion holt einige
der letzten Tage aus dem Portal und schreibt sie so, wie das Portal sie
geschickt hat, in eine JSON-Datei im Konfigurationsordner
(`eg_austria_debug_<site>_<zeit>.json`); die Antwort der Aktion zeigt den
Pfad. Statistiken werden nicht verändert.

- **Entfernt oder ersetzt:** Tokens, Mitgliedsnummer, Standort-, Zählpunkt- und
  Gemeinschafts-IDs (ersetzt durch synthetische Werte wie `1001`),
  Zählpunktnummern, Namen, Adressen, E-Mails.
- **Enthalten:** deine **Energie- und Geldwerte** dieser Tage, die
  Gemeinschaftstypen und Aktivierungsdaten. Genau das macht den Export zum
  Nachstellen eines Problems brauchbar. Bitte sieh dir die Datei an, bevor du
  sie anhängst.

| Feld | Pflicht | Beschreibung |
|---|---|---|
| `config_entry_id` (Eintrag) | ja | Der EG-Austria-Eintrag. |
| `days` (Tage) | nein | Anzahl der letzten Tage, 1-31. Standard: 7. |

```yaml
action: eg_austria.debug_export
data:
  config_entry_id: 0123456789abcdef0123456789abcdef
  days: 7
```

Sie sendet etwa ein Dutzend lesende Anfragen und wird abgelehnt, solange ein
Import läuft.

## Beispiele

### Statistikkarte: wie viel aus der Gemeinschaft kam

```yaml
type: statistics-graph
title: Gemeinschaftsanteil
period: day
chart_type: bar
stat_types:
  - change
entities:
  - eg_austria:home_consumption
  - eg_austria:home_consumption_from_community
  - eg_austria:home_consumption_from_supplier
```

### Automation: Benachrichtigung, wenn ein Import nicht durchging

Ersetze die Entitäts-ID durch die deines Sensors *Status des letzten Laufs*
(**Einstellungen → Geräte & Dienste → EG Austria → Gerät**) und die
Benachrichtigungsaktion durch deine.

```yaml
alias: EG Austria Import nicht OK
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
        Letzter Import: {{ states('sensor.eg_austria_home_last_run_status') }}.
        Siehe Einstellungen → System → Reparaturen.
```

*Übersprungen (Wartung)* ist ausgenommen, weil der Lauf nach der Wartung
wiederholt wird; ein ausgefallenes Portal hat nach drei Tagen seine eigene
Reparatur.

### Automation: Benachrichtigung bei neuer oder überfälliger Rechnung

Ersetze die Entity-ID durch die deines Ereignisses **Rechnung** (**Einstellungen
→ Geräte & Dienste → EG Austria → Gerät**) und die Notify-Aktion durch deine.

```yaml
alias: EG Austria Rechnung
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
          {{ a.community }}: Rechnung für {{ a.month }} seit {{ a.days_overdue }} Tagen überfällig.
        {% else %}
          {{ a.community }} {{ a.month }}: {{ '%+.2f' | format(a.amount) }} EUR
          ({{ a.event_type }}).
        {% endif %}
```

### Automation: ein zusätzlicher wöchentlicher Neuabruf

Jeder geplante Lauf lädt schon die letzten 62 Tage und monatlich die letzten 13
Monate, das ist also selten nötig. Korrigiert dein Netzbetreiber oft, kannst du
jede Woche die letzten 120 Tage neu laden (höchstens 400 Tage pro Aufruf):

```yaml
alias: EG Austria wöchentlicher Neuabruf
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

## Datenaktualisierung

Die Integration fragt das Portal ab (Cloud-Polling); es kann nichts pushen.

- **Täglicher Lauf** zu einer festen Zeit zwischen 03:00 und 06:00 Ortszeit,
  bei der Einrichtung pro Eintrag zufällig gewählt. Er lädt ab 62 Tagen zurück
  (das *Tägliche Nachladefenster*), oder weiter zurück bis zum frühesten
  unvollständigen Tag der letzten 120 Tage, bis heute.
- **Monatlicher Lauf:** der erste tägliche Lauf am oder nach dem 3. jedes
  Monats lädt stattdessen die letzten 13 Monate (*Monatliches
  Nachladefenster*), für späte Korrekturen.
- **Erster Lauf:** nach der Einrichtung alles ab dem ersten Aktivierungsdatum
  (wenn *Historie … importieren* an ist). Die täglichen Läufe wiederholen ihn,
  bis er gelingt.
- **Nach einem Neustart:** ein Nachhol-Lauf 1-5 Minuten nach dem Start von
  Home Assistant, wenn der letzte erfolgreiche Lauf älter als 26 Stunden ist.
  Keiner, wenn in der letzten Stunde ein Lauf versucht wurde.
- **Wartung:** vor jedem Lauf werden die angekündigten Wartungsfenster des
  Portals geprüft. Liegt der Lauf in einem (± 30 Minuten), wird er auf 30
  Minuten nach dessen Ende verschoben (*Übersprungen (Wartung)*).
- **Last:** Anfragen gehen nacheinander, mindestens 2 Sekunden Abstand, etwa
  4-10 pro täglichem Lauf und 15-30 beim monatlichen Lauf. Nach einem
  Anfragelimit lässt sich der nächste Lauf mehr Zeit.
- **Jeder Lauf schreibt sein ganzes Fenster neu**, korrigierte Werte ersetzen
  also die alten. Eine Stunde, die in einem Lauf unbekannt ist, behält ihren
  gespeicherten Wert.
- **Wie spät die Daten kommen:** Messwerte ein bis mehrere Tage,
  Gemeinschaftsanteile bis zu Wochen. Ein Tag gilt als vollständig, sobald das
  Portal ihn so markiert.

## Reparaturen und Diagnose

Die Integration meldet unter **Einstellungen > System > Reparaturen**, wenn
sie dich braucht. Jede Meldung verschwindet von selbst, wenn die Ursache weg
ist. (Die Links in den Meldungen führen zur englischen README.)

### Token läuft ab

Erscheint 30 Tage vor dem Ablauf eines Zugangstokens (oder dem Datum, das du
für einen persönlichen Token eingegeben hast) oder 7 Tage vor dem Ablauf eines
Sitzungstokens. Erstelle einen neuen Token und füge ihn mit **Neu
konfigurieren** auf der Seite der Integration ein (siehe [Token](#token)).
Lehnt das Portal den Token früher ab, fragt Home Assistant stattdessen nach
einer Neuauthentifizierung.

### Portal geändert

Das Portal hat in einem Format geantwortet, das die Integration nicht kennt,
oder gemeldet, dass der Client veraltet ist. Nichts wird geschrieben, bis ein
Lauf die Prüfungen wieder besteht; deine Statistiken bleiben also korrekt.
Bitte lade die Diagnose des Eintrags oder seines Geräts herunter
(Drei-Punkte-Menü > Diagnose herunterladen; Tokens, IDs, Namen und Werte
werden entfernt) und hänge sie an ein
[Issue](https://github.com/magicdude4eva/ha-eg-austria/issues) an. Reicht die
Diagnose nicht, bitten wir eventuell um einen
[Debug-Export](#eg_austriadebug_export-debug-export).

### Zurückgehaltene Daten

Einige Werte haben eine Plausibilitätsprüfung nicht bestanden (zum Beispiel
ein negativer oder zehnfacher Wert) und wurden nicht geschrieben; alles andere
schon. Der nächste Lauf prüft diese Tage erneut. Zeigt das Portal die Werte als
korrekt, lässt die Aktion `eg_austria.release_held` den nächsten Lauf sie
schreiben.

### Portal nicht erreichbar

An drei Kalendertagen in Folge ist kein Lauf gelungen. Die Importe gehen von
selbst weiter; das Portal behält die Daten, es geht also nichts verloren.

### Überschusspreis fehlt

Es gibt Überschuss-kWh an Tagen ohne [Überschusspreis](#überschusspreis);
Überschuss-Ertrag und Einspeisevergütung bleiben für diese Stunden leer.
Ergänze in den Optionen einen Zeitraum oder prüfe die Preisquelle. Die
Reparatur verschwindet, sobald ein Lauf für jede fällige Stunde einen Preis
findet.

### Lieferantenpreis fehlt

Es gibt Gemeinschafts-kWh an Tagen ohne [Lieferantenpreis](#lieferantenpreis);
die Ersparnis bleibt für diese Stunden leer. Ergänze in den Optionen einen
Zeitraum oder prüfe die Preisquelle. Die Reparatur verschwindet, sobald ein
Lauf für jede fällige Stunde einen Preis findet.

## Fehlerbehebung

### Fehler bei der Einrichtung

| Meldung | Ursache und Lösung |
|---|---|
| Das ist weder ein persönlicher Token (`ecapi_…`) noch ein Sitzungstoken (JWT). | Nur den Wert von `portal.jwtToken` kopieren, kein anderes Cookie. |
| Der Token ist bereits abgelaufen. | Neu im Portal anmelden und ein frisches Cookie kopieren. |
| Ungültiges Datum. | Ein gültiges Ablaufdatum für den persönlichen Token eingeben. |
| Das Portal hat den Token abgelehnt. | Cookie oder Token gilt nicht mehr; ein frisches kopieren. |
| Dieser Token gehört zu einem anderen Mitglied. | Neuauthentifizierung und Widerruf brauchen einen Token des Mitglieds dieses Eintrags. |
| Das Portal hat die Anfrage abgelehnt. Akzeptiere zuerst die Nutzungsbedingungen im Mitgliederportal. | Im Browser im Portal anmelden und die Nutzungsbedingungen akzeptieren. |
| Mit dieser Anmeldung ist kein Mitglied verknüpft. | Das Portalkonto hat kein Mitglied; im Portal prüfen. |
| Das Portal ist gerade nicht erreichbar. Versuche es später noch einmal. | Portal ausgefallen, in Wartung oder Anfragelimit. Später versuchen. |
| Das Portal hat in einem unerwarteten Format geantwortet. Bitte melde ein Problem. | Das Portal hat sich geändert; bitte [melden](https://github.com/magicdude4eva/ha-eg-austria/issues). |
| Unerwarteter Fehler. | [Debug-Logging](#debug-logging) einschalten und das Problem melden. |
| Wähle mindestens einen Zählpunkt. | Einen wählen. |
| Die gewählten Zählpunkte sind in keiner Energiegemeinschaft (oder keine ist ausgewählt). | Einen Zählpunkt wählen, der in einer Gemeinschaft ist, und mindestens eine Gemeinschaft. |
| Verwende 1-20 Kleinbuchstaben, Ziffern oder `_`, beginnend mit einem Buchstaben. | Das Kürzel korrigieren, zum Beispiel `home` oder `beg`. |
| Dieses Standort-Kürzel verwendet bereits ein anderer Eintrag. | Für den zweiten Eintrag ein anderes Standort-Kürzel wählen. |
| Dieses Kürzel wird in diesem Eintrag bereits verwendet. | Jeder Gemeinschaft ein eigenes Kürzel geben. |
| Das Portal hat das Erstellen des Zugangstokens abgelehnt. / … war … nicht erreichbar. / … unerwartet geantwortet. | Die Einrichtung geht mit dem Sitzungs-Cookie weiter; später mit Neu konfigurieren erneut versuchen. Kommt trotzdem die E-Mail, wurde der Token erstellt. |
| Füge ein Sitzungs-Cookie (`portal.jwtToken`) ein; ein Zugangstoken kann keine Tokens widerrufen. | Zum Widerrufen braucht es ein frisches Sitzungs-Cookie. |

Abbrüche: *Dieses Mitglied und dieser Standort sind bereits eingerichtet* (der
Eintrag existiert), *Das Portal hat für dieses Mitglied keinen Standort
geliefert*, *Der Standort hat keine Zählpunkte*, *Mehr Energiegemeinschaften,
als diese Version unterstützt* (mehr als 9; bitte ein Issue eröffnen).

Wird die Einrichtung eines bestehenden Eintrags mit "Das EG-Austria-Portal ist
nicht erreichbar" oder "… ist in einem angekündigten Wartungsfenster"
wiederholt, versucht Home Assistant es von selbst erneut. "Das
EG-Austria-Portal hat das Token abgelehnt" oder "Das EG-Austria-Token ist
abgelaufen" führt zur Neuauthentifizierung.

### Keine Daten, oder die letzten Tage sind leer

Siehe [Damit die Daten fließen](#damit-die-daten-fließen). Prüfe die Sensoren
*Status des letzten Laufs* und *Daten vollständig bis* sowie die Reparaturen.

### Debug-Logging

Auf der Seite der Integration **⋮ → Debug-Protokollierung aktivieren** wählen,
das Problem nachstellen, dann **Debug-Protokollierung deaktivieren**, um das
Log herunterzuladen. Oder in `configuration.yaml`:

```yaml
logger:
  default: warning
  logs:
    custom_components.eg_austria: debug
```

Tokens werden nie geloggt und Fehler geschwärzt, aber **lies das Log, bevor du
es postest**, und entferne alles Persönliche (siehe
[Datenschutz](#datenschutz)). Für die meisten Probleme reicht der
Diagnose-Download, und er ist sicherer.

## Entfernen

1. **Optional, zuerst:** hat der Assistent einen Zugangstoken erstellt,
   widerrufe ihn mit **Neu konfigurieren → Zugangstoken widerrufen**. Sonst
   bleibt er gültig, bis er abläuft (ein Jahr), denn das Löschen des Eintrags
   widerruft ihn nicht.
2. Gehe zu **Einstellungen → Geräte & Dienste → EG Austria**, öffne das
   **⋮**-Menü des Eintrags und wähle **Löschen**.
3. Um die Dateien zu entfernen, die Integration im Marketplace entfernen und
   Home Assistant neu starten.

Was passiert:

- **Gelöscht:** der Konfigurationseintrag mit dem gespeicherten Token, der
  eigene Speicher des Eintrags (Laufdaten, zurückgehaltene Tage), seine
  Reparaturen, das Gerät und die Diagnosesensoren.
- **Behalten:** die importierten Statistiken, damit deine Historie bleibt (ADR
  0012). Zum Löschen **Entwicklerwerkzeuge → Statistiken** öffnen, nach
  `eg_austria` suchen und jede einzeln entfernen. Fügst du die Integration mit
  denselben Kürzeln wieder hinzu, setzt sie dieselben Statistiken fort.
- **Im Portal:** ein nicht widerrufener Token bleibt, bis er abläuft. Das Portal
  hat noch keine Seite zum Widerrufen von Tokens.

## Unterstützte Geräte

Keine: EG Austria ist ein Webdienst. Die Integration legt pro Eintrag ein
Dienstgerät für die Diagnosesensoren an; sie steuert keine Hardware.

## Datenschutz

Dein Portal-Token wird nur im Konfigurationseintrag von Home Assistant
gespeichert und nie geloggt. Poste in Issues nie Tokens, Mitglieds- oder
Zählpunktnummern, Namen, Adressen oder echte Werte. Siehe
[PRIVACY](PRIVACY.md) (englisch), was gelesen und gespeichert wird, und
[CONTRIBUTING](CONTRIBUTING.md).

## Entwicklung

Siehe [CONTRIBUTING](CONTRIBUTING.md) für Einrichtung, Tests und den
Privacy-Guard. Entscheidungen stehen in [`docs/adr`](docs/adr/README.md),
Spezifikationen in [`docs/spec`](docs/spec/README.md).

## Lizenz

[MIT](LICENSE)

## KI-Hinweis

Dieses Projekt entsteht mit Hilfe von KI-Werkzeugen, und es ist **kein
"AI slop"**: ein menschlicher Maintainer legt das Design fest, prüft jede
Änderung und entscheidet, was gemergt wird; jede Änderung läuft durch
automatische Tests mit synthetischen Daten, Linting, `hassfest`,
Store-Validierung und einen Privacy-Guard; jedes Release läuft zuerst auf der
eigenen Installation des Maintainers. Details in der englischen
[README](README.md#ai-attribution).

Commits und Pull Requests mit KI-Hilfe enden mit:
"🤖 Generated / Supported with ❤️ Claudia, the better AI companion".
