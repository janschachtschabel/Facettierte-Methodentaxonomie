# App-Update: Seitenleiste, Katalog-Kacheln, Baukasten als Start – Design

Stand: 2026-12-10. Grundlage: Jans Anforderungen vom 2026-12-10 und seine Wahl von Weg C („tendiere zu C, wenn sie
transparent ist“; Skizze bestätigt: „ja der Vorschlag passt“).

## 1 Absicht

Nutzende sollen die App als ein Werkzeug erleben, nicht als Sammlung von Einzelseiten. Jan nennt vier Punkte:

1. Einheitliches Nutzungserlebnis und einheitliche Flows.
2. Alles, was in der Datenbank steckt, ist im Katalog als Kacheln zu finden, nicht verstreut über die App. So lässt sich
   klar zeigen, was drin steckt.
3. Die Systematik-Seite wird nach den Umbauten aktualisiert und mit gut verständlichen Grafiken erklärt.
4. Der Szenario-Baukasten ist das zentrale Element beim Start. Beim Durchklicken sieht man, wo man steht, und bekommt
   Hinweise zum Weiterspringen. Tabs und Buttons bleiben sichtbar, auch wenn man weit unten arbeitet.

„Transparent“ heißt hier (bestätigt): Die Navigation zeigt offen, was die App enthält, mit Anzahl und Prüfstand, und wirkt
leicht, nicht wie Verwaltungssoftware.

## 2 Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Eine feste Seitenleiste mit drei Gruppen: Planen, Katalog, Verstehen.
- `/` öffnet den Baukasten.
- Ein Katalog mit einer Kachelart für alle Eintragsarten.
- Im Baukasten bleiben Schrittleiste und Weiter-Leiste immer sichtbar.
- Alte Adressen leiten weiter.

**Nicht-Ziele**
- Keine Änderung an Daten, Engine, API oder MCP.
- Keine neue Planungslogik im Baukasten. Neu sind nur Führung und Anordnung.
- Die Inhalte der Methodenseite bleiben, wie sie sind.

**Anti-Ziele** (das Update ist gescheitert, auch wenn es technisch läuft):
- Die Leiste wirkt wie ein Admin-Backend: dicht, grau, mit Symbolwust.
- Der Plan im Baukasten wird auf 1280 px merklich enger als heute (heute etwa 1230 px Inhalt; Ziel: mindestens 1100 px,
  siehe 7).
- Bookmarks oder geteilte Katalog-Links (`/?…`-Filter) brechen.
- Prüfstand und Zahlen behaupten mehr, als die Daten tragen. Zahlen kommen nur aus dem geladenen Bündel, nie hart codiert.

## 3 Wege (entschieden)

| Weg | Kern | Abwägung |
|---|---|---|
| A | Drei Menüpunkte oben (Planen, Katalog, Systematik), Kacheln im Katalog | Wenig Umbau; die Inhalte sind sichtbar, aber erst nach einem Klick |
| B | Startseite mit Kachelübersicht, bisherige Seiten bleiben | Schnell; die Inhalte bleiben verstreut, Jans Punkt 2 wird nicht gelöst |
| **C (gewählt)** | Seitenleiste als App-Gerüst, die den Inhalt mit Zahlen zeigt | Am einheitlichsten; mehr Umbau; Risiko „Verwaltungsoptik“, deshalb die Bedingung „transparent“ |

Jan wählte C. A und B entfallen.

## 4 Struktur

```
┌──────────────────────┬──────────────────────────────────────────────┐
│ FMT  Methoden-       │                                              │
│      datenbank       │   Inhalt der Seite                           │
│ PLANEN               │                                              │
│ ● Szenario-Baukasten │                                              │
│   ① Vorhaben     ✓   │                                              │
│   ② Methoden     ●   │                                              │
│   ③ Teilgruppen  ○   │                                              │
│   ④ Material     ○   │                                              │
│   ⑤ Szenario     ○   │                                              │
│   Gespeichert (2)    │                                              │
│ KATALOG              │                                              │
│   Methoden      340  │                                              │
│   Großformen     43  │                                              │
│   Hilfen          5  │                                              │
│   Ablaufmuster   24  │                                              │
│   Ansätze        50  │                                              │
│   Teilgruppen    10  │                                              │
│   Merkmale       65  │                                              │
│ VERSTEHEN            │                                              │
│   Systematik         │                                              │
│   API & MCP          │                                              │
│ ──────────────────── │                                              │
│ KI · Farbschema      │                                              │
└──────────────────────┴──────────────────────────────────────────────┘
```

- **Breite:** 248 px auf Desktop (ab 1100 px; darunter Schublade, im Entwurf noch 900 px), fest und unabhängig vom Scrollen (`position: sticky; height: 100vh`).
  Darunter klappt sie zu einer Kopfzeile mit Menüknopf ein, die eine Schublade öffnet.
- **Leichtigkeit:** gleicher Papierton wie die Seite, nur eine Haarlinie als Trennung, keine Symbole vor jedem
  Eintrag. Die Zahlen stehen rechtsbündig in Tabellenziffern. Der aktive Eintrag ist farbig hinterlegt, wie heute der
  aktive Menüpunkt.
- **Prüfstand:** Unter jeder Zahl zeigt ein feiner Balken den kuratierten Anteil, als Text im Titel und für
  Screenreader (etwa „22 von 340 kuratiert“). Fehlt ein Prüfstand für eine Art, bleibt der Balken weg. Es gibt
  keine Null-Balken.
- **Kopfzeile entfällt** auf Desktop. Marke, KI-Einstellungen, Farbschema und der Status (Live/Cache) wandern in die
  Leiste (Kopf beziehungsweise Fuß).
- **Baukasten-Schritte in der Leiste:** nur sichtbar, solange der Baukasten offen ist. Zustände: erledigt ✓, aktuell ●,
  offen ○, gesperrt (gedimmt, mit Grund im Titel). Hinter einem Schritt mit offenen Punkten steht deren Zahl.

## 5 Adressen

| Neu | Inhalt | Alte Adresse leitet weiter |
|---|---|---|
| `/` | Baukasten | `/planer` → `/` (Hash und Query bleiben) |
| `/katalog` | Übersicht aller Arten als große Kacheln mit Zahl und Satz | – |
| `/katalog/methoden` | heutiger Katalog (Filter, Karten/Tabelle) | `/?…` mit Katalog-Parametern → `/katalog/methoden?…` |
| `/katalog/grossformen` | Methoden mit Klasse Gerüst | – |
| `/katalog/hilfen` | die Hilfen | – |
| `/katalog/ablaufmuster` (`/:id`) | heutige Ablaufmuster-Seite, Teil Muster | `/ablaufmuster` → hierher |
| `/katalog/ansaetze` (`/:id`) | heutige Ablaufmuster-Seite, Teil Ansätze | – |
| `/katalog/teilgruppen` | Binnendifferenzierungsmatrix | `/differenzierung`, `/matrix` → hierher |
| `/katalog/merkmale` | Facetten nach W-Feldern (Nachschlagen) | – |
| `/methoden/:kennung` | Methodenseite (unverändert) | – |
| `/vergleich` | Vergleich, erreichbar über die Merkliste | bleibt |
| `/systematik`, `/api-mcp`, Rechtliches | wie heute | – |

Ein Aufruf von `/` mit bekannten Katalog-Parametern (Suche, Filter) leitet einmalig auf `/katalog/methoden` um. So
bleiben geteilte Katalog-Links gültig.

## 6 Katalog

- **Eine Kachel-Komponente** (`Kachel`) für alle Arten: Name, Art, ein Satz, bis zu drei Kennzeichen (zum Beispiel
  Klasse, Zielart, Stand) und Prüfstand. Die heutige Methodenkarte mit Ablaufvorschau bleibt als Inhalt der
  Methoden-Kachel. Die anderen Arten nutzen denselben Rahmen, dieselben Abstände und dieselbe Hover- und Fokusführung.
- **Kopf je Art:** Titel, ein erklärender Satz, Kennzahlenzeile (Anzahl, davon geprüft, davon Entwurf) und Suche. Die
  Filter der Methoden bleiben wie heute. Die anderen Arten bekommen nur Suche und höchstens einen Filter (Muster: Stand;
  Ansätze: Art).
- **Merkliste statt Vergleichsseite im Menü:** Jede Methoden-Kachel bekommt „Merken“. Gemerkte Methoden erscheinen in
  einer Leiste am unteren Rand mit „Vergleichen“ und „Im Baukasten verwenden“ (über das vorhandene
  `queueBlockForPlanner`). Der Vergleich bleibt ein Paarvergleich: Bei mehr als zwei gemerkten Methoden wählt man zwei.
  Die Seite liest das Paar zusätzlich aus der Adresse (`/vergleich?a=…&b=…`), damit Links teilbar sind. Die Merkliste
  lebt in `localStorage`.
- **Zahlen und Prüfstand:** Alle Zahlen kommen aus dem geladenen Bündel. Methoden zählt alle Einträge der Art Methode
  (heute 340); Großformen (heute 43) sind eine Teilmenge davon und stehen als „davon“ unter Methoden, mit eigener
  Kachelliste (`/katalog/grossformen` = Methoden mit Klasse Gerüst). Hilfen (5) zählen getrennt. Prüfstand heißt in Etappe 1
  „kuratiert“ (Feld `status` des Bausteins, wie das Kennzeichen „Kuratiert“ im Katalog heute; Stand 2026-12-10: 22),
  immer auf dieselbe Menge bezogen wie die Zahl davor. Arten ohne solches Feld zeigen keinen Balken; Ablaufmuster zeigen
  „aktiv / Entwurf“ als Text. Der feinere Prüfstand je Aussage folgt in Etappe 2.
- **Übersicht `/katalog`:** Für jede Art eine große Kachel mit Zahl, Satz und Beispielnamen. Darunter steht ein Satz, wie
  die Arten zusammenhängen, mit Verweis auf die Systematik.

## 7 Baukasten-Führung

- **Schrittleiste klebt** unter dem oberen Rand (`position: sticky; top: 0`), mit Hintergrund und Haarlinie, sobald
  gescrollt wurde. Sie zeigt dieselben fünf Stationen wie heute und den Zustand je Station (siehe 4).
- **Weiter-Leiste klebt** am unteren Rand des Inhalts. Links steht „Zurück“. In der Mitte steht der Hinweis: offene
  Punkte dieses Schritts als Zahl, Klick springt zum ersten offenen Punkt. Rechts steht „Weiter zu ‹nächster Schritt›“.
  Die Leiste nutzt die vorhandene Funktion `schrittFuss`, die heute am Ende jedes Schritts steht. Sie wandert in eine
  klebende Leiste; am Ende des Schritts steht sie nicht mehr doppelt.
- **„Du bist hier“:** Der Schritttitel nennt Nummer und Ziel („Schritt 2 von 5 · Methoden: Ablauf für die ganze
  Klasse“). Nach „Weiter“ springt die Seite an den Anfang des neuen Schritts und setzt den Fokus auf dessen Überschrift.
- Die **Seitenleiste des Baukastens** (heute `bk-seite`, klebt bei `top: 84px`) rückt auf `top` = Höhe der Schrittleiste.
- **Arbeitsfläche:** Im Baukasten startet die Leiste unter 1440 px Fensterbreite als schmale Schiene (64 px: Marke,
  Symbole der drei Gruppen, Knopf zum Aufklappen); ab 1440 px offen. Auf 1280 px bleiben so etwa 1170 px Inhalt. Die
  Schritte stehen ohnehin in der klebenden Schrittleiste. Aufklappen und Einklappen werden in `localStorage` gemerkt.
- **Erledigt und offene Punkte:** Es entsteht keine neue Prüflogik. ✓ heißt: Der Schritt wurde besucht und hat keine
  offenen Punkte (Schritt 1: ein Ablauf liegt vor). Offene Punkte sind die Zahlen, die es heute gibt: Schritt 2
  Fehler plus offene Ablaufschritte, Schritt 3 offene Vorschläge; die anderen Schritte haben keine. Der Sprung führt zum
  ersten Element mit diesem Befund (dafür bekommen diese Elemente eine `id`).
- **Stand bleibt erhalten:** Wer den Baukasten verlässt (Katalog, Methodenseite) und zurückkommt, findet seinen Stand
  wieder. Der Entwurf liegt dazu laufend in `sessionStorage` und wird beim Öffnen geladen, nicht nur beim Rücksprung aus
  der Matrix wie heute.

## 8 Systematik

- **Etappe 1:** Die Seite bleibt inhaltlich, wie sie ist, sitzt aber unter „Verstehen“ und verlinkt die passenden
  Katalog-Arten.
- **Etappe 2**, nach Jans Entscheidungen zum Umbau (Bericht 12.12): Die Seite wird neu geschrieben, mit vier
  Schaubildern:
  1. Gesamtbild: Szenario → Ablaufmuster → Methoden, begleitet von Hilfen und Teilgruppen.
  2. Die neun W-Felder.
  3. Anatomie einer Aussage (Stand, Rolle, Quelle).
  4. Vertrauensstufen der Evidenz.

  Jedes Schaubild führt in die passende Katalog-Art. Die Facettenliste wandert nach `/katalog/merkmale` (heute `/katalog/facetten`).

## 9 Etappen

**Etappe 1 (jetzt):**
- Gerüst mit Seitenleiste und Weiterleitungen.
- Baukasten-Führung (Schrittleiste, Weiter-Leiste, Zustände).
- Katalog mit den Arten aus heutigen Daten: Methoden, Großformen, Hilfen, Ablaufmuster, Ansätze, Teilgruppen, Merkmale.
- Kachel-Komponente und Merkliste.
- Nachtrag nach der Umsetzung: „Merkmale“ heißt jetzt „Facetten“ (Adresse `/katalog/facetten`; `/katalog/merkmale`
  leitet weiter). Die Komponente `Kachel` nutzt in Etappe 1 nur die Übersicht `/katalog`; die Listenseiten der Arten
  (Methodenkarten, Muster- und Ansatz-Kacheln) bekommen sie erst in Etappe 2.

**Etappe 2 (nach dem Datenumbau):**
- Neue Arten „Quellen & Belege“ (als zweite oder dritte Art, wegen des Stellenwerts der Evidenz) und „Regeln“.
- Prüfstand je Eintrag (Stand, geprüft, Herkunft, Verwendung).
- Neue Systematik mit Schaubildern.
- Nachtrag: Umgesetzt am 2026-12-10; Entscheidungen in Abschnitt 13.

## 10 Barrierefreiheit und Technik

- **Landmarken und Fokus:** Die Leiste ist `<nav aria-label="Hauptnavigation">`. Die Schritte sind eine eigene
  `<nav aria-label="Planungsschritte">` mit `aria-current="step"`. Ein Sprunglink „Zum Inhalt“ steht vorn. Die Schublade
  auf Mobilgeräten hält den Fokus und schließt mit Esc.
- **Bewegung:** Nur Ein- und Ausblenden der Schublade (≤ 200 ms), mit `prefers-reduced-motion` aus.
- **Code:**
  - `Layout.tsx` wird zu Seitenleiste plus Inhalt.
  - Neue Komponenten: `Seitenleiste`, `Kachel`, `Merkliste`, `KatalogUebersicht`.
  - `AblaufmusterPage` wird in Muster- und Ansatzteil aufgeteilt.
  - Die Baukasten-Schritte meldet `PlannerPage` über einen kleinen Context an die Leiste (Station, Zustand, offene
    Punkte).
- **Tests:**
  - Web-Tests für Weiterleitungen, Leiste (Zahlen aus dem Bündel, aktive Einträge) und Weiter-Leiste.
  - Wächter `ohne-versionen.test.ts` bleibt grün.
  - Playwright-Bildschirmfotos auf 1440, 1280 und 390 px.

## 11 Dem Umsetzenden überlassen

- Die Erkennung „bekannter Katalog-Parameter“ auf `/` (über die Filterschlüssel in `katalogFilter.ts`).

- Genaue Farben und Abstände innerhalb der vorhandenen Tokens.
- Die Wahl der Context-Struktur.
- Ob Ablaufmuster und Ansätze eigene Detailseiten bekommen oder als aufklappende Kacheln erscheinen.
- Wie die Übersicht `/katalog` die Beispielnamen auswählt.

## 12 Entscheidungen, die ich getroffen habe (zur Prüfung durch Jan)

1. `/` wird Baukasten; der Katalog zieht nach `/katalog` um.
2. Der Vergleich verschwindet aus dem Menü und wird über die Merkliste erreicht.
3. Die Teilgruppen-Matrix ist eine Katalog-Art.
4. Die Systematik bleibt eine erklärende Seite; die Facettenliste geht nach `/katalog/merkmale`.
5. Die Kopfzeile entfällt auf Desktop.
6. Im Baukasten startet die Leiste unter 1440 px als Schiene.
7. Der Baukasten-Stand bleibt beim Wechsel in den Katalog erhalten.
8. Der Vergleich bleibt ein Paarvergleich, teilbar über die Adresse.
9. Großformen werden als Teilmenge der Methoden gezählt.

Jan (2026-12-10) wählte die Mischung: kompakte Leiste (Name, Zahl, feiner Prüfbalken, keine Untertitel) und unter
den Baukasten-Schritten der Hinweis „Als Nächstes: ‹Schritt› – ‹Ziel›“. Entwurf: https://claude.ai/artifact/L2HMTLEhVn95Aj4dUCwVCD

## 13 Etappe 2 – Umsetzungsentscheidungen

Stand: 2026-12-10. Jan hat das Design freigegeben und Etappe 2 samt der zurückgestellten Punkte aus Etappe 1 in Auftrag
gegeben. Plan: `docs/superpowers/plans/2026-12-10-app-etappe2.md`. Es gilt weiter: keine Änderung an Daten, Taxonomie,
Engine, REST-API und MCP; nur Oberfläche und lesende Ansichten. Sichtbare Texte auf Deutsch, „Facetten“ statt „Merkmale“,
kein „geeignet“ in Prüfbereichen („nicht für“).

**A · Art „Quellen & Belege“** (`/katalog/belege`)
- Steht direkt nach den Methoden: in `katalogArten()`, in der Leiste und in der Übersicht. Die gestrichelte
  Platzhalter-Kachel entfällt.
- Zwei Ansichten: Evidenzaussagen (je Eintrag: Grad A/B/C, Bezug, Befund, Quelle, Geltung, Gegenposition) und Quellen
  (je Quelle: Typ, Lizenz, Link, nennende Einträge). Suche, Filter nach Grad, Bezug (Methode, Wirkprinzip, Programm,
  „ohne Angabe“) und Quelltyp; jede Aussage führt zur Methode.
- Zahl der Kachel = Zahl der Evidenzaussagen; Prüfstand-Zeile aus den Daten (heute „36 A · 90 B · 233 C“). Der Anteil der
  Wikipedia-Nennungen steht als Satz auf der Seite (heute 303 von 525 Quellenangaben).
- Wortlaut: Die Grade A, B und C sind die heutige Einstufung. Die vier Vertrauensstufen aus dem Prüfbericht sind ein
  Vorschlag und stehen noch nicht in den Daten. Das sagt die Seite so.
- Abweichung von Abschnitt 6 („höchstens ein Filter“): Diese Art hat drei Filter, weil Grad, Bezug und Quelltyp
  getrennte Fragen sind.

**B · Art „Regeln“** (`/katalog/regeln`)
- Steht am Ende der Katalog-Gruppe, nach den Facetten (kleine Entscheidung: Regeln sind Nachschlagewerk, keine
  Eintragsart, die man durchstöbert).
- Zwei Abschnitte mit gemeinsamer Suche: 16 Planungsregeln (Name, Text, W-Felder, Wirkung, Grundlage, Quelle) und 13
  Ablaufprüfungen (was geprüft wird, Schwere, Grundlage, Begründung). Zahlen aus dem Bündel.
- Platzhalter im Regeltext werden lesbar: `{methode}` → „die Methode“ (am Satzanfang groß), `{Begleitziel}` → „das
  Begleitziel“.
- Kleine Entscheidungen: Die technische Angabe „eingebaut/deklarativ“ wird nicht gezeigt. Die Kennung der Ablaufprüfung
  (etwa „R-06“) steht im Fuß der Kachel, weil die Meldungen des Baukastens sie nennen.

**C · Prüfstand je Eintrag** (Methodenseite)
- Eine Karte „Prüfstand dieses Eintrags“ direkt über „Angaben zur Kuration“: Redaktionsstatus, Aussagen (aktiv,
  Vorschlag; je Prüfstand), Herkunft der Aussagen, Evidenzaussagen mit höchstem Grad, Quellen je Typ, Verwendung (Ablaufmuster
  und Ansätze, die den Eintrag nennen).
- Datenweg (kleine Entscheidung): Prüfstand und Herkunft je Aussage fehlen im Profilbündel der Web-App. Die Methodenseite
  lädt dafür das vorhandene `GET /api/profiles/:kennung?herkunft=1` (rund 20 KB, je Kennung einmal). Kein neues Feld im
  Bündel, keine Änderung am Server.
- Die Herkunft wird in Klassen ohne Versionsnamen zusammengefasst: aus dem bisherigen Katalog übernommen, Typisierung,
  KI-Kuration, Vorschlag, Setzung, Freigabe nach Durchsicht, aus einer Regel abgeleitet.
- Wortlaut (kleine Entscheidung): `kuratiert` heißt „redaktionell kuratiert“, `entwurf` „Ersterfassung“, `unreviewed`
  „ungeprüft“. Die Karte sagt, dass keine dieser Stufen eine unabhängige fachliche Prüfung ist. So widerspricht sie der
  Systematik („alle Aussagen ungeprüft“) nicht.
- „Verwendung“ zählt nur, was die Register ausdrücklich nennen (Beispielmethode eines Musterschritts, Methode eines
  Ansatzes). Nennt kein Register den Eintrag, steht das da.
- Schlägt der Abruf fehl, bleiben die übrigen Zeilen stehen.

**D · Systematik**
- Die Seite beginnt mit vier Schaubildern, jedes mit Titel, Textalternative und Link in den Katalog:
  1. Gesamtbild (neu): Szenario → Ablaufmuster → Methoden, begleitet von Hilfen und Teilgruppen, mit Zahlen.
  2. Neun W-Felder: die vorhandene Übersicht; jedes W-Feld führt nach `/katalog/facetten?wfeld=…`.
  3. Anatomie einer Aussage: die vorhandene Grafik, ergänzt um Prüfstand und Herkunft der echten Beispielaussage.
  4. Evidenzgrade (neu): A, B, C mal Bezug, mit Zahlen; jede Zeile führt nach `/katalog/belege?grad=…`. Darunter der
     Hinweis auf die vorgeschlagenen vier Vertrauensstufen.
- Die Facettenliste und die Facetten je W-Feld verlassen die Seite; sie stehen unter `/katalog/facetten`. Alte
  Sprungmarken `#facetten` und `#merkmale` leiten dorthin.
- Kleine Entscheidung: Die Abschnitte Verträge, Zusageklassen, Binnendifferenzierung, Ablaufplanung, Vokabulare, Stand
  und Grenzen bleiben unverändert als Vertiefung unter den Schaubildern. Der Abschnitt „Worum es geht“ geht im
  Gesamtbild auf; die beiden Karten „kann“ und „sagt nicht zu“ bleiben.

**E · Kachel auf Listenseiten**
- `Kachel` bekommt drei Formen: Link (wie bisher), Knopf (öffnet Details an Ort und Stelle) und ohne Ziel.
- Ablaufmuster, Ansätze, Regeln und Belege nutzen sie. Die Methodenkarte auf `/katalog/methoden` bleibt, wie sie ist.

**F · Zurückgestellte Punkte aus Etappe 1**
1. Die Entscheidungen aus Schritt 3 (`subgroupMethods`) liegen im Entwurf des Baukastens.
2. Der KI-Knopf der Schiene sagt, ob eine KI aktiv ist (eigene, Server, keine).
3. Die Matrix behält nach dem Leeren der Suche die Gruppen offen, die man selbst geöffnet hatte.
4. Der Dialog der KI-Einstellungen schließt mit Esc, nimmt den Fokus und gibt ihn zurück.
5. Teilgruppen: Kachel, Leiste und Seite sagen dasselbe: „10 Teilgruppen-Regeln · 35 Lernvoraussetzungen“ (beide Zahlen
   aus den Daten; geprüft am 2026-12-10).
6. Je ein Filter: Ablaufmuster nach Stand (aktiv, Entwurf), Ansätze nach Art. Kleine Entscheidung: Die Filter stehen
   nicht in der Adresse.
7. Die Seite springt bei einer ersetzenden Navigation nur dann nicht nach oben, wenn der Pfad gleich bleibt oder die
   Seite selbst rollt (Kachel öffnen bei Mustern und Ansätzen).
8. KI-Material im Entwurf: Jedes Material trägt `herkunft` („ki“ oder „zuordnung“). Ältere Einträge ohne Angabe werden
   wie bisher über die Liste der Zuordnungsarten (Hilfe, Begleitstrang) erkannt.

**G · Abschluss**
- Bildschirmfotos zusätzlich für `/katalog/belege`, `/katalog/regeln`, `/systematik` und eine Methodenseite; auf 390 px
  ohne waagerechten Bildlauf, auf 1440 px nutzt der Inhalt die Breite.
- Kontrollmessung `app-etappe2` muss in allen Kennzahlen gleich sein wie `evaluation/fmt4/app-seitenleiste.json`.
