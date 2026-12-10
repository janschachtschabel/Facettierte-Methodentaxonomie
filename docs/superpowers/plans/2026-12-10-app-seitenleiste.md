# App mit Seitenleiste, Katalog-Kacheln und Baukasten als Start – Umsetzungsplan (Etappe 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Web-App bekommt eine feste Seitenleiste (Planen, Katalog, Verstehen). `/` öffnet den Baukasten mit
klebender Schrittleiste und Weiter-Leiste, und alle Inhalte stehen als Kacheln im Katalog.

**Architecture:**
- `Layout.tsx` wird zu Seitenleiste plus Inhalt.
- Eine reine Funktion `katalogArten()` liefert alle Zahlen aus dem geladenen Bündel.
- Die bisherigen Seiten (Katalog, Ablaufmuster, Matrix) werden als Katalog-Arten unter `/katalog/*` eingehängt, nicht neu
  geschrieben.
- Der Baukasten meldet Station, Zustand und offene Punkte über einen kleinen Context an die Leiste.

**Tech Stack:** React 18, React Router 6, Vite, Vitest mit Testing Library (jsdom), Playwright für Bildschirmfotos.

**Spec:** `docs/superpowers/specs/2026-12-10-app-seitenleiste-design.md` (lesen; Abschnitt 12 enthält die getroffenen
Entscheidungen).

## Global Constraints

- **Keine Änderungen außerhalb der Oberfläche:** Daten, Engine, REST-API und MCP bleiben, wie sie sind
  (`packages/`, `apps/server/`, `data/`).
- **Leiste:** 248 px breit ab 1100 px Fensterbreite. Darunter: Kopfzeile mit Menüknopf und Schublade.
- **Leiste im Baukasten:** Unter 1440 px startet sie als Schiene von 64 px. Ob sie auf- oder zugeklappt ist, steht in
  `localStorage` unter `fmt_leiste`.
- **Leiste kompakt:** Name, Zahl rechtsbündig in Tabellenziffern, feiner Prüfbalken, keine Untertitel.
  - Unter den Baukasten-Schritten steht „Als Nächstes: ‹Schritt› – ‹Ziel›“.
- **Zahlen:** nur aus dem geladenen Bündel, nie hart codiert.
  - Solange das Bündel lädt, steht „…“ da.
  - Großformen sind eine Teilmenge der Methoden.
  - Prüfstand heißt `status === 'kuratiert'` (Baustein).
- **Texte:** Sichtbare Texte auf Deutsch, ohne Versionsnummern. Der Wächter `apps/web/test/ohne-versionen.test.ts`
  bleibt grün.
- **Wort „geeignet“:** Es bleibt in Prüfbereichen verboten (bestehende Regel).
- **Bewegung:** nur die Schublade, höchstens 200 ms; unter `prefers-reduced-motion` ohne Bewegung.
- **Alte Adressen:** Sie leiten weiter: `/planer`, `/differenzierung`, `/matrix`, `/ablaufmuster` und `/?<Katalogfilter>`.
- **Styling:** Nur die vorhandenen Tokens aus `apps/web/src/styles/tokens.css`. Neue Regeln kommen in die neue Datei
  `apps/web/src/styles/leiste.css`.

## Review Focus

1. **Alter geteilter Katalog-Link** `/?text=puzzle&eintragsart=methode` landet auf `/katalog/methoden?text=puzzle&eintragsart=methode`
   mit denselben Filtern. `/` ohne Parameter bleibt der Baukasten. (Test in Task 3)
2. **`localStorage` wirft** (privater Modus): Leiste, Merkliste und Einklappen funktionieren ohne Speicher weiter,
   ohne Fehler. (Tests in Task 2 und 6)
3. **Gemerkte Kennung gibt es nicht mehr** (umbenannt oder gelöscht):
   - Die Merkliste löst sie über `bundle.weiterleitungen` auf.
   - Eine unbekannte Kennung lässt sie still weg.
   - Der Vergleich mit `?a=` einer unbekannten Kennung fällt auf die heutige Vorbelegung zurück.
   (Tests in Task 6)
4. **Baukasten ohne Ablauf:** Die Schritte 3 bis 5 sind in Leiste und Schrittleiste gesperrt und nennen den Grund.
   „Weiter“ ist gesperrt. Der Hinweis lautet „Als Nächstes: Methoden – …“ erst, wenn ein Ablauf da ist. (Test in Task 7)
5. **Baukasten verlassen und zurückkehren:** Der Stand (Ablauf, Text, Schritt) ist wieder da. Ein Entwurf aus einer
   anderen Katalogversion wird über `migrateKennungen` übernommen. (Test in Task 8)

---

### Task 1: Zahlen der Katalog-Arten

**Files:**
- Create: `apps/web/src/data/katalogArten.ts`
- Test: `apps/web/test/katalog-arten.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type ArtId = 'methoden' | 'grossformen' | 'hilfen' | 'ablaufmuster' | 'ansaetze' | 'teilgruppen' | 'merkmale';
  export interface KatalogArt { id: ArtId; titel: string; pfad: string; satz: string; anzahl: number | null;
    geprueft?: { anzahl: number; von: number; text: string }; zusatz?: string; beispiele: string[] }
  export function katalogArten(q: { bundle: CatalogBundle | null; muster: MusterAnsicht | null; profile: ProfilBuendel | null;
    istGeruest: (kennung: string) => boolean }): KatalogArt[]
  ```
  Die Reihenfolge ist fest wie im Typ. `pfad` ist `/katalog/<id>`. `MusterAnsicht` ist der Typ, den
  `AblaufmusterPage` heute aus `muster.data.json` liest. `ProfilBuendel` ist der Typ aus `useProfile()`.

- [ ] **Step 1: Write the failing test.** Lies `dist-data/catalog.bundle.json` und `dist-data/muster.data.json` wie in
  `systematik.test.tsx`. Prüfe:
  - `methoden.anzahl` = Bausteine mit Art Methode.
  - `hilfen.anzahl` = 5.
  - `methoden.anzahl + hilfen.anzahl === bundle.bausteine.length`.
  - `methoden.geprueft.anzahl` = Methoden mit `status === 'kuratiert'`; `geprueft.von === methoden.anzahl`;
    `geprueft.text === '<n> von <m> kuratiert'`.
  - `grossformen.anzahl` = Zahl der `istGeruest`-Treffer unter den Methoden, und sie ist kleiner als `methoden.anzahl`.
  - `ablaufmuster.zusatz` passt auf `/^\d+ aktiv, \d+ Entwurf$/`.
  - `teilgruppen.anzahl === bundle.teilgruppen.merkmale.length`.
  - Mit `bundle: null` ist jede `anzahl` `null`.
  - Jede Art hat höchstens 3 `beispiele`, alle aus den Daten.
- [ ] **Step 2: Run, expect FAIL.** `npm -w @fmt/web test -- katalog-arten` → Modul fehlt.
- [ ] **Step 3: Implement `katalogArten`.** Die Sätze stehen in der Spec, Abschnitt 4 und 6. Den Text der Kacheln
  übernimmst du aus dem Entwurf `/mnt/project-files/app-update/entwurf-seitenleiste.html`, Konstante `KAT`; nur die
  Zahlen und Beispiele kommen aus den Daten.
- [ ] **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** `feat(web): Zahlen der Katalog-Arten aus dem Bündel`.

### Task 2: Seitenleiste und Layout

**Files:**
- Create: `apps/web/src/components/Seitenleiste.tsx`, `apps/web/src/styles/leiste.css`
- Modify: `apps/web/src/components/Layout.tsx` (Kopfzeile auf Desktop ersetzen; Status, KI-Einstellungen und Farbschema
  wandern in den Fuß der Leiste), `apps/web/src/main.tsx` (CSS einbinden)
- Test: `apps/web/test/seitenleiste.test.tsx`

**Interfaces:**
- Consumes: `katalogArten()` aus Task 1, `BaukastenStand` aus Task 7 (bis dahin `null`)
- Produces:
  ```ts
  export function Seitenleiste(p: { arten: KatalogArt[]; baukasten: BaukastenStand | null; schiene: boolean;
    onSchiene: (s: boolean) => void }): JSX.Element
  export function useLeistenZustand(): { schiene: boolean; setSchiene(s: boolean): void } // localStorage 'fmt_leiste', try/catch
  ```

- [ ] **Step 1: Write the failing tests.**
  - Navigation: `getByRole('navigation', {name: 'Hauptnavigation'})` enthält die Gruppen „Planen“, „Katalog“ und
    „Verstehen“.
  - Methoden: Der Link „Methoden“ zeigt die Zahl aus dem Bündel und hat den Titel „22 von 340 kuratiert“ (Wert aus
    `katalogArten`, nicht hart codiert).
  - Aktive Seite: Auf `/katalog/methoden` trägt der Methoden-Link `aria-current="page"`.
  - Ladezustand: Mit `bundle: null` steht „…“ statt der Zahlen.
  - Schublade: Unter 1100 px öffnet `getByRole('button', {name: 'Menü'})` sie (`aria-expanded="true"`), Esc schließt
    sie.
  - Kein Speicher: Wirft `localStorage.getItem`, rendert die Leiste trotzdem.
  - Sprunglink: Es gibt einen Link „Zum Inhalt“, der auf `#inhalt` zeigt.
  - Schiene: Auf `/` (Baukasten) bei Fensterbreite 1280 und leerem Speicher ist die Leiste eine Schiene
    (`data-schiene="true"`); bei 1440 ist sie offen. Nach dem Aufklappen gilt der gespeicherte Wert.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.**
  - Breite: Die Schubladen-Breite schaltet per CSS-Media-Query. Den Test steuerst du über eine Klasse oder
    `matchMedia`-Stub.
  - Fokus: Die Schublade hält den Fokus, solange sie offen ist.
  - Inhalt: `<main id="inhalt">` behält `.wrap`.
- [ ] **Step 4: Run** `npm -w @fmt/web test`. Erwartet: alle grün. Ältere Tests, die nach dem Link „Katalog (345)“
  suchen, passt du auf die neue Beschriftung an.
- [ ] **Step 5: Commit** `feat(web): Seitenleiste ersetzt die Kopfzeile`.

### Task 3: Adressen und Weiterleitungen

**Files:**
- Modify: `apps/web/src/App.tsx`
- Create: `apps/web/src/components/StartWeiche.tsx`
- Test: `apps/web/test/adressen.test.tsx`

**Interfaces:**
- Produces: die Routen aus der Spec, Abschnitt 5. `StartWeiche` rendert auf `/` den Baukasten. Enthält die Query einen
  Schlüssel aus `KATALOG_FILTER_SCHLUESSEL` oder `SUCHDATEN_FILTER_SCHLUESSEL`, leitet sie stattdessen mit `replace`
  auf `/katalog/methoden?<gleiche Query>` um.

- [ ] **Step 1: Write the failing tests.** Nutze `MemoryRouter` und prüfe die Landeadresse:
  - `/planer#x` → `/#x`.
  - `/differenzierung` → `/katalog/teilgruppen`.
  - `/matrix` → `/katalog/teilgruppen`.
  - `/ablaufmuster` → `/katalog/ablaufmuster`.
  - `/?text=puzzle&eintragsart=methode` → `/katalog/methoden?text=puzzle&eintragsart=methode`.
  - `/` → Baukasten: Überschrift „Szenario-Baukasten“.
  - `/?unbekannt=1` → Baukasten.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.**
  - Die Weiterleitungen sind `<Navigate replace>`; Query und Hash bleiben erhalten.
  - Interne Links auf `/planer` und `/` (Katalog) ersetzt du im ganzen `apps/web/src`:
    `grep -rn "to=\"/planer\"\|navigate('/planer'\|to=\"/\"" apps/web/src`.
- [ ] **Step 4: Run all web tests, expect PASS.**
- [ ] **Step 5: Commit** `feat(web): Baukasten auf /, Katalog unter /katalog, alte Adressen leiten weiter`.

### Task 4: Kachel und Katalog-Übersicht

**Files:**
- Create: `apps/web/src/components/Kachel.tsx`, `apps/web/src/pages/KatalogUebersicht.tsx`
- Test: `apps/web/test/katalog-uebersicht.test.tsx`

**Interfaces:**
- Consumes: `KatalogArt` aus Task 1.
- Produces:
  ```ts
  Kachel(p: { titel: string; zahl?: number | null; satz: string; kennzeichen?: string[]; pruef?: string;
    fuss?: string; to: string; children?: ReactNode })
  ```
  Die Kachel ist ein `<Link>` mit sichtbarem Fokus. Die heutige Methodenkarte wird in Task 5 als `children` eingesetzt.

- [ ] **Step 1: Write the failing test.**
  - Kacheln: `/katalog` zeigt je Art eine Kachel mit `getByRole('link', {name: /Methoden/})` und Zahl.
  - Platzhalter: Es gibt eine nicht verlinkte Kachel „Quellen & Belege“ mit dem Text „Etappe 2“. Formuliere den Text
    für Endnutzer: „Folgt: Quellen, Evidenzaussagen und Vertrauensstufen“.
  - Systematik: Ein Satz unter den Kacheln verlinkt `/systematik`.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** Raster `repeat(auto-fill, minmax(250px, 1fr))`, wie im Entwurf.
- [ ] **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** `feat(web): Katalog-Übersicht mit Kacheln`.

### Task 5: Katalog-Arten einhängen

**Files:**
- Modify:
  - `apps/web/src/pages/CatalogPage.tsx` (Prop `voreinstellung`, Methodenkarte in `Kachel`)
  - `apps/web/src/pages/AblaufmusterPage.tsx` (Prop `teil`)
  - `apps/web/src/pages/DifferentiationPage.tsx` (nur der Kopf)
  - `apps/web/src/pages/SystematikPage.tsx` (Links auf die Katalog-Arten)
- Create: `apps/web/src/pages/MerkmalePage.tsx`, `apps/web/src/components/ArtKopf.tsx`
- Test: `apps/web/test/katalog-arten-seiten.test.tsx`; vorhandene `ablaufmuster-seite.test.tsx` und
  `matrix-seite.test.tsx` anpassen

**Interfaces:**
- `CatalogPage(p?: { voreinstellung?: Partial<Record<string, string>>; titel?: string })`
  - Voreingestellte Filter gelten fest. Ihr Bedienelement wird ausgeblendet. Sie erscheinen nicht in der URL.
  - `/katalog/grossformen` setzt `{ klasse: <Wert, den der Klasse-Filter heute für Gerüst nutzt> }`.
  - `/katalog/hilfen` setzt `{ eintragsart: 'hilfe' }`.
  - `/katalog/methoden` setzt nichts. Die Umschaltung „Methoden und Hilfen / Methoden / Hilfen“ bleibt dort.
- `AblaufmusterPage(p: { teil: 'muster' | 'ansaetze' })` zeigt nur den einen Abschnitt.
  - Details öffnen unter `/katalog/ablaufmuster/:id` bzw. `/katalog/ansaetze/:id`.
  - Die heutige Auswahl per Zustand wird dazu an den Pfad gebunden.
- `ArtKopf(p: { art: KatalogArt })`: Titel, Satz, Kennzahlenzeile („340 · 22 kuratiert“), Brotkrume
  „Katalog › ‹Art›“.
- `MerkmalePage`: `WFelderUebersicht` und `FacettenTabelle` aus der Systematik, unverändert wiederverwendet.

- [ ] **Step 1: Write the failing tests.**
  - Großformen: `/katalog/grossformen` zeigt genau `grossformen.anzahl` Einträge, und der Klasse-Filter ist nicht
    sichtbar.
  - Hilfen: `/katalog/hilfen` zeigt 5.
  - Ablaufmuster: `/katalog/ablaufmuster/<erste Muster-id>` öffnet deren Details.
  - Merkmale: `/katalog/merkmale` zeigt eine Zeile je Methodenfacette.
  - Kopf: Jede Art-Seite hat `ArtKopf` mit der Zahl aus `katalogArten`.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run all web tests, expect PASS.**
- [ ] **Step 5: Commit** `feat(web): Ablaufmuster, Ansätze, Teilgruppen, Merkmale, Großformen und Hilfen als Katalog-Arten`.

### Task 6: Merkliste und teilbarer Vergleich

**Files:**
- Create: `apps/web/src/data/merkliste.ts`, `apps/web/src/components/MerklistenLeiste.tsx`
- Modify: `apps/web/src/pages/CatalogPage.tsx` (Knopf „Merken“ je Methoden-Kachel), `apps/web/src/pages/ComparePage.tsx`
  (Paar aus `?a=&b=`)
- Test: `apps/web/test/merkliste.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  export function useMerkliste(): { kennungen: string[]; umschalten(k: string): void; leeren(): void }
  ```
  - Speicher: `localStorage` `fmt_merkliste`, in try/catch.
  - Gelesene Kennungen laufen über `bundle.weiterleitungen`; unbekannte fallen weg.
  - `MerklistenLeiste` klebt unten. Sie zeigt „Vergleichen“: Bei genau 2 Methoden geht es direkt los, bei mehr als 2
    erscheint eine Auswahl von 2. Dazu kommt „Im Baukasten verwenden“ über `queueBlockForPlanner`, danach `navigate('/')`.

- [ ] **Step 1: Write the failing tests.**
  - Merken: Zweimal „Merken“ auf verschiedenen Kacheln → Leiste zeigt „2 gemerkt“; „Vergleichen“ führt nach
    `/vergleich?a=<k1>&b=<k2>`.
  - Weiterleitung: `localStorage` mit einer weitergeleiteten alten Kennung → die Merkliste zeigt die neue.
  - Unbekannte Kennung: Sie wird ausgelassen.
  - Speicherfehler: Wirft `localStorage`, gibt es keinen Fehler und die Liste ist leer.
  - Vergleich: `/vergleich?a=unbekannt&b=<k>` zeigt den Vergleich mit Vorbelegung für a.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** `ComparePage` liest die Query, wenn vorhanden, sonst `comparePair`, und schreibt die
  Auswahl in die Query zurück.
- [ ] **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** `feat(web): Merkliste und teilbarer Vergleich`.

### Task 7: Baukasten-Führung

**Files:**
- Create: `apps/web/src/planner/BaukastenStand.tsx`, `apps/web/src/components/baukasten/WeiterLeiste.tsx`
- Modify:
  - `apps/web/src/pages/PlannerPage.tsx`: Stationen melden, `schrittFuss` durch `WeiterLeiste` ersetzen, Fokus auf die
    Schrittüberschrift, `id` an erstem Fehler bzw. offenem Vorschlag
  - `apps/web/src/components/baukasten/Schrittleiste.tsx`: Zustände, klebend
  - `apps/web/src/styles/baukasten.css`: `.bk-schritte` klebend, `.bk-seite` `top` = Höhe der Schrittleiste
- Test: `apps/web/test/baukasten-fuehrung.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  export type StationsZustand = 'erledigt' | 'aktuell' | 'offen' | 'gesperrt';
  export interface BaukastenStand { stationen: { id: StationId; label: string; sub: string; zustand: StationsZustand;
    offen: number; grund?: string }[]; aktuell: StationId; naechster?: { label: string; sub: string };
    zuStation(id: StationId): void; zuOffenemPunkt(): void }
  export const BaukastenStandContext: React.Context<{ stand: BaukastenStand | null; melden(s: BaukastenStand | null): void }>
  ```
  - `PlannerPage` meldet bei jeder Änderung und beim Verlassen `null`.
  - `offen`: Schritt 2 = `nErr + offeneSchritte.length`, Schritt 3 = `offeneGruppenVorschlaege`, sonst 0.
  - `erledigt`: Der Schritt wurde besucht, ist nicht der aktuelle und hat `offen === 0`. Schritt 1 gilt als erledigt,
    sobald `hasFlow`.
  - `WeiterLeiste(p: { zurueck?: StationId; weiter?: { zu: StationId; text: string; gesperrt?: boolean }; offen: number;
    onOffen(): void; neben?: ReactNode })` hat dieselben Optionen wie `schrittFuss` heute, plus `offen`.

- [ ] **Step 1: Write the failing tests.** Grundlage: `planner-page.test.tsx` und `baukasten-komponenten.test.tsx`.
  - Leiste: Sie zeigt im Baukasten fünf Schritte; Schritt 1 ist `aria-current="step"`.
  - Ohne Ablauf: Schritte 3 bis 5 sind deaktiviert und tragen den Titel „Erst im Schritt Vorhaben einen Ablauf
    vorschlagen lassen“. „Weiter“ ist gesperrt. Es gibt keinen „Als Nächstes“-Hinweis.
  - Mit Ablauf: Nach dem Laden eines Beispiels hat Schritt 1 den Zustand erledigt (✓), und der Hinweis lautet
    „Als Nächstes: Methoden – …“.
  - Offene Punkte: Mit einem Fehler in Schritt 2 zeigt die Weiter-Leiste „1 offener Punkt“ bzw. „n offene Punkte“.
    Ein Klick ruft `scrollIntoView` am Element mit der Fehler-`id` auf (stub).
  - Fokus: Nach „Weiter zu Teilgruppen“ liegt der Fokus auf der Überschrift von Schritt 3.
  - Kein Doppel: Die Weiter-Leiste erscheint je Schritt genau einmal, also nicht zusätzlich am Ende.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.**
  - Kleben: `position: sticky` für Schrittleiste (`top: 0`) und Weiter-Leiste (`bottom: 0`), Hintergrund
    `color-mix(in srgb, var(--paper) 94%, transparent)`, Haarlinie.
  - jsdom: `scrollTo` und `scrollIntoView` nur aufrufen, wenn vorhanden (Muster `zuStation`).
- [ ] **Step 4: Run all web tests, expect PASS.**
- [ ] **Step 5: Commit** `feat(web): Baukasten zeigt Standort, offene Punkte und den nächsten Schritt`.

### Task 8: Baukasten-Stand bleibt erhalten

**Files:**
- Modify: `apps/web/src/pages/PlannerPage.tsx` (rund um Zeile 420–510: Laden des Entwurfs)
- Test: `apps/web/test/baukasten-stand.test.tsx`

**Interfaces:**
- Consumes: `saveActivePlannerDraft` und `loadActivePlannerDraft` aus `apps/web/src/planner/scenarioStorage.ts`
  (unverändert).
- Ergänzung am Entwurf: Feld `schritt?: StationId`. Es ist optional, damit alte Entwürfe weiter laden.

- [ ] **Step 1: Write the failing test.**
  - Rückkehr: Baukasten rendern, Beispiel laden, zu Schritt 2 gehen, unmounten. Danach neu mounten (ohne
    `DIFF_HANDOFF_KEY`) → Schritt 2 ist aktiv, der Ablauf ist da, der Text steht im Feld.
  - Alte Kennung: Ein Entwurf mit einer alten Kennung wird über `migrateKennungen` übernommen.
  - Alter Entwurf: Ein Entwurf ohne `schritt` öffnet Schritt 2, wenn ein Ablauf da ist, sonst Schritt 1.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.**
  - Beim Mount wird der Entwurf immer geladen. Hat er `returnToStep3`, bleibt die Übergabe aus der Matrix wie heute
    vorrangig.
  - „Neu beginnen“ (vorhandene Aktion) leert den Entwurf.
- [ ] **Step 4: Run all web tests, expect PASS.**
- [ ] **Step 5: Commit** `feat(web): Baukasten-Stand übersteht den Wechsel in den Katalog`.

### Task 9: Prüfung, Bildschirmfotos, Doku

**Files:**
- Create: `scripts/web/bildschirmfotos.mjs`
  - Playwright gegen `node apps/server/dist/index.js` mit `PORT=8787`.
  - Breiten 1440, 1280 und 390; Seiten `/`, `/katalog`, `/katalog/methoden`, Baukasten Schritt 2 gescrollt.
  - `deviceScaleFactor: 1`; Ausgabe nach `evaluation/oberflaeche/2026-12-10/`.
- Modify: `README.md` (Abschnitt Oberfläche: neue Adressen), `docs/fmt4/AENDERUNGEN-2.1-bis-4.1.md` (§19 Oberfläche mit
  Seitenleiste)

- [ ] **Step 1: Run the suites.** `npm run build && npm test`. Erwartet: Kern, Server und Web grün.
- [ ] **Step 2: Bildschirmfotos aufnehmen.** Prüfe von Hand:
  - Auf 1280 px ist der Plan in Schritt 2 mindestens 1100 px breit (Messung per `boundingBox` im Skript, Ausgabe in die
    Konsole).
  - Schrittleiste und Weiter-Leiste sind nach dem Scrollen sichtbar.
  - Auf 390 px gibt es keinen waagerechten Bildlauf (`document.documentElement.scrollWidth <= 390`).
- [ ] **Step 3: Doku nachziehen.**
- [ ] **Step 4: Commit** `docs: Oberfläche mit Seitenleiste`, push, PR als Entwurf.
