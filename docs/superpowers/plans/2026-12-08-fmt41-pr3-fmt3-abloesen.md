# PR 3 – Suche und Prüfungen aus FMT 4.1, `data/fmt3` aus dem Betrieb – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Alle Engines der FMT-3-Schicht (Suche 3.0/3.2.8, Differenzierung, Anpassungen, Komposition 3.1, Auftrag 3.2, Typisierung, Anzeige, KI-Hinweise) lesen ihre Daten aus `data/fmt4`; `data/fmt3` wird gelöscht.

**Architecture:** Zwei Schritte, die sich getrennt prüfen lassen. (1) Was keine Methodendaten sind (Vokabulare, Suchvertrag, Regeln, Texte, F-Taxonomie und Sichten als Übergang) zieht inhaltsgleich nach `data/fmt4/{vokabulare,suche,regeln,uebergang}`. (2) Ein reiner Adapter `fmt3DatenAusProfilen` baut das bisherige Engine-Datenobjekt `Fmt3Data` aus den 4.1-Profilen und den projizierten Bausteinen; `loadFmt3Data(dataDir)` behält Signatur und Rückgabetyp, sodass Engines, Server-Store, `/api/bundle` und Web-App unverändert weiterlaufen (deren Umbau ist Schritt 4). Ein Messskript nimmt vor dem Umbau die Antworten aller Engines auf und vergleicht sie danach; erst wenn jede Abweichung begründet ist, wird `data/fmt3` gelöscht.

**Tech Stack:** TypeScript, Node 22, Vitest, npm workspaces (`@fmt/core`, `@fmt/server`, `@fmt/web`), Fastify, tsx.

**Spec:** `docs/superpowers/specs/2026-12-07-fmt41-umstellung-design.md` (Abschnitt „PR 3“; „PR 4“ nennt, was hier bewusst liegen bleibt). Hintergrund: `docs/fmt4/AENDERUNGEN-2.1-bis-4.1.md` §3, §4, §14; `data/fmt4/README.md`; `data/fmt4/migration/fmt3-merkmale.json`; `docs/api/weiterleitungen.md`.

## Global Constraints

- Methodendaten nur in `data/fmt4/methoden/<kennung>.json`, danach `node scripts/fmt4/projektion.mjs`; nie `data/bausteine` von Hand. **Dieser Plan ändert kein Methodenprofil** – der Adapter liest nur. Fehlt dem Adapter eine Angabe, ist das ein Befund für den Bericht (Task 6), keine Datenänderung.
- Keine neuen Vokabularwerte, Definitionen oder altLabels. Umgezogene Dateien sind inhaltsgleich mit der Quelle (`git mv`, nur der Dateiname verliert den Versionssuffix); damit bleiben E5-Texte und Schwellen gleich.
- Vorschläge (`stand: vorschlag`) verschwinden nicht und wirken nicht stärker als bisher: Suchstand und „vorläufig“ je Methode sind nach dem Umbau gleich (Kennzahl K1 = 0).
- Namen: neue Dateien und Funktionen ohne Versionsnummer; bestehende Code-Pfade `fmt3/…`, `Fmt3Data`, `store.fmt3`, `dist-data/fmt3.data.json` bleiben (Umbenennung ist Schritt 4). Nach außen (REST, MCP) keine neuen F-Codes oder „Merkmal“/„Sicht“-Begriffe.
- Tests ohne E5: `FMT_E5_MODEL_DIR=none`. Nach Kern- oder Datenänderungen `npm run build:data` vor Server-/Web-Tests. Jede Aufgabe endet mit `FMT_E5_MODEL_DIR=none npm test`; rot dürfen nur die zwei bekannten bleiben (core `ausgang`, golden „Einstiege wechseln“ – warten auf Jans Freigaben). Vor Task 1 den Ausgang notieren (Anzahl Tests, die zwei roten beim Namen).
- Archiv: Ausgangsstand der Migration ist Commit `3d3d7fc`; Skripte lesen ihn über `git show 3d3d7fc:data/…` oder `--quelle <Verzeichnis mit bausteine/ und fmt3/>`.
- Commit-Nachrichten deutsch; jeder Commit endet mit
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` und `Claude-Session: https://claude.ai/code/session_01CjqeKXhwFuMXs65UYCSVx7`. Nicht pushen, außer Jan sagt es.

## Entscheidungen dieses Plans

1. **Alle 54 Vokabulare ziehen um**, nicht nur die acht der Spec: `anzeige.ts` löst jeden Begriffswert (`cap.*`, `authority.*`, `sector.*` …) über alle Vokabulare auf, und das Web-Bündel zeigt sie. Eine Auswahl bräuchte eine zweite Quelle für die übrigen.
2. **`data/fmt4/uebergang/`** nimmt auf, was nur die bisherige Anzeige braucht und mit Schritt 4 entfällt: F-Taxonomie, Sichten, Kennungshistorie, Kompatibilität, Katalogstand, Datenkorrekturen 3.0, Stand (`version: "3.2.9"`, damit sichtbare Texte bis Schritt 4 gleich bleiben).
3. **`operativ` wird abgeleitet**, nicht gespeichert: `projektion(kennung, baustein, handlungen)`; Handlungen = alle Aussagen `performance.action` des Profils (aktiv und Vorschlag, ohne `fmt3.aus`) ∪ `kuration.fmt3.ki.suche_3_2_6.feine_lernhandlungen`. Geprüft am Archiv: Bei 289 von 314 gelieferten Methoden sind die Handlungen des Katalogs genau die F03-Aussagen, bei 25 kommen weitere dazu (Annahme: die feinen Lernhandlungen; Task 6 bestätigt oder widerlegt das). `experiment` hatte zwei Pilotvarianten (`experiment:labor`, `experiment:alltag`) – der Adapter liefert eine; das ist eine erwartete, im Bericht genannte Abweichung (Grundklasse d).
4. **F17 (Entscheidungsrecht):** Hat das Profil für einen Bereich einen Vorschlag aus der KI-Kuration, steht in den Engine-Daten dieser (wie im Archiv, wo er den 2.1-Wert abgelöst hat); sonst der aus dem Baustein abgeleitete Wert mit `ki_bestaetigt`. So liest die Suche dieselben Wahlmöglichkeiten wie bisher, ohne dass ein Vorschlag im Profil aktiv wird.
5. **REST:** Alle Pfade unter `/api/v3/*` antworten `410 Gone` mit `{ fehler, ersatz }` und `Link: <ersatz>; rel="successor-version"` – auch die neun ohne gleich antwortende Entsprechung (vertrag, vertrag/ergaenzung, merkmale, sichten, texte, vokabulare, vokabulare/:id, methoden, methoden/:kennung). Begründung: Die Spec legt 410 nach PR 3 fest; einziger bekannter Client ist die Web-App, und die ruft nur `/api/*`; die neun Pfade liefern die F-Taxonomie, die mit Schritt 4 entfällt – sie weiter zu bedienen machte aus `uebergang/` einen öffentlichen Vertrag. Die Web-App bekommt dieselben Daten weiter über `/api/bundle`. `/api/v1/*` bleibt Alias.
6. **E5:** Präfix `fmt3:<id>` → `vokabular:<id>`; `eingabe:<kategorie>` und `typisierung:<id>` bleiben (schon neutral). `E5_SCHWELLEN_STANDARD` ist nach Anfragefeld geschlüsselt, `E5_FELDER` nennt als einziges Präfix `eingabe:handlung` – geprüft, keine Schwelle ändert sich. Neue Schlüssel werden beim Start neu kodiert.
7. **Abschied von Prüfsummen und Skripten des FMT-3-Pakets:** Tests auf `REFERENZ.sha256`, `lieferung.sha256`, `registry_sha256` und die Zählungen der Lieferung (314 Dateien, 10.968 Aussagen) entfallen; an ihre Stelle treten die Adaptertests und der Vergleichslauf. `fmt3-import.ts`, `fmt3-ergaenzung.ts` und `fmt3-korrekturen.ts` werden gelöscht (sie schreiben nach `data/fmt3` bzw. von Hand nach `data/bausteine`); neue Methoden entstehen als 4.1-Profil.
8. **Goldsuche bleibt**, weil sie schon heute gegen einen eingefrorenen Katalog 3.0 läuft (`katalog_3.0.operativ.json.gz`); Vertrag und Handlungsvokabular kommen dafür aus den umgezogenen Dateien.

## Review Focus

- Ein Vorschlag wird freigegeben (`stand: aktiv`, `review: freigegeben`, `fmt3.status` unverändert) → Suchstand der Methode bleibt gleich oder wird besser, nie „nein“ (Test in Task 4).
- Profil ohne Lernhandlung, aber mit ausdrücklich leerer Liste (`gruppenbildung-zufall`) → Suchstand „keine“, nicht „nein“; die Suche führt die Methode ohne Handlung weiter (Task 4).
- Aussagen aus zusammengeführten Methoden (`fmt3.aus: "partnerinterview"` …) erscheinen nicht als eigene Merkmale der Zielmethode; die alte Kennung führt weiter über `data/weiterleitungen.json` zur Zielmethode (Task 4, Task 7).
- Server startet nur mit `dist-data` (kein `data/`): `fmt3.data.json` enthält alles, was der Store braucht, und kein Lader greift zur Laufzeit auf `data/` zu (Task 5).
- Ein E5-Cache mit alten Schlüsseln `wert:fmt3:…` → Start ohne Fehler, alte Schlüssel werden nicht für neue wiederverwendet und nicht mehr geschrieben (Task 7).

---

## Dateistruktur (Ziel)

```
data/fmt4/vokabulare/register.json            Liste {id, datei, version}; früher vokabulare_3.2.json ohne registry_sha256
data/fmt4/vokabulare/<id>.json                54 Dateien, z. B. actions.json, capabilities.json
data/fmt4/vokabulare/eingabevokabulare.json
data/fmt4/vokabulare/planungsinstrumente.json Vokabulare der Typisierung (Klasse, Zweck, Ebene, Ansatz, Problem)
data/fmt4/suche/vertrag.json                  früher regeln/eingabevertrag_3.0.json
data/fmt4/suche/vertrag-ergaenzung.json       früher suche/vertrag_3.2_ergaenzung_3.2.6.json
data/fmt4/suche/merkmale-in-der-suche.json    früher suche/merkmale_in_der_suche_3.2.8.json
data/fmt4/suche/beispiele/*.json              die sieben Paare, die /api/search/examples ausliefert
data/fmt4/suche/schemas/*.json                die fünf Schemas, die openapi.ts einbindet (suche_eingabe, suche_antwort, eingabe, antwort, fehler)
data/fmt4/regeln/{suche,projektion,ablaufpruefung,differenzierung-faelle,konformitaet,gegenproben,kuration,teilgruppen-bedarf,texte}.json
data/fmt4/uebergang/README.md                 „entfällt mit Schritt 4“ + Liste, wer was liest
data/fmt4/uebergang/{merkmale,sichten,kennungen-historie,kompatibilitaet,katalogstand,datenkorrekturen,stand}.json
packages/fmt-core/src/fmt3/aus-baustein.ts    merkmaleAusBaustein, projektion (aus scripts/fmt3-ergaenzung.ts)
packages/fmt-core/src/fmt3/aus-profilen.ts    fmt3DatenAusProfilen (rein, ohne Dateizugriff)
packages/fmt-core/src/fmt3/laden.ts           ladeFmt3Statisch + loadFmt3Data (liest nur data/fmt4, data/bausteine, data/vocab.json)
packages/fmt-core/test/fixtures/fmt3/…        Testgut: Gold, Abnahmefälle, Szenarien, Schemas der Tests, Beispiele der Suche
packages/fmt-core/test/fixtures/abloesung/alt.json.gz   Aufnahme der Engine-Antworten vor dem Umbau
scripts/fmt4/vergleich-engines.mts            Messskript (aufnehmen | vergleichen)
scripts/fmt4/archiv.mjs                       gemeinsamer Archivzugriff der Pflegeskripte
docs/qualitaet/2026-12-08-fmt3-abloesung.md   Bericht des Vergleichslaufs
```

Zuordnung alt → neu für `regeln/`: `suche_regeln_3.0` → `suche`, `projektion_3.0` → `projektion`, `baukasten_regeln_3.1` → `ablaufpruefung`, `differenzierung_faelle_3.0` → `differenzierung-faelle`, `konformitaet_3.2` → `konformitaet`, `gegenproben_3.0` → `gegenproben`, `kurationsregeln_3.0` → `kuration`, `teilgruppen_bedarf` → `teilgruppen-bedarf`, `ui_texte_3.1` → `texte`. Nicht umgezogen, weil kein Code sie liest (bleiben im Archiv): `api/openapi_3.2.yaml`, `regeln/auftragsregeln_3.2.json`, `regeln/ui_texte_auftrag_3.2.json`, `regeln/entscheidungsregister_3.2.json`, `taxonomie/kompositionsmerkmale_3.2.json`, `typisierung/*.ttl`, `methodendatenbank.kopf.json`, `VERSION`, `REFERENZ.sha256`, `methoden/`, `ergaenzungen/`, `typisierung/typisierung_3.2.9.json`.

---

### Task 1: Messskript und Aufnahme des Ausgangs

**Files:** Create `scripts/fmt4/vergleich-engines.mts`, `packages/fmt-core/src/fmt3/vergleich.ts` (reine Vergleichsfunktionen), `packages/fmt-core/test/fmt3/vergleich.test.ts`, `packages/fmt-core/test/fixtures/abloesung/alt.json.gz`, `docs/qualitaet/2026-12-08-fmt3-abloesung.md` (Abschnitt „Ausgang“).

**Interfaces (Produces):**
- `Aufnahme = { stand: string; methoden: Record<string, MethodeBild>; faelle: Record<string, { gruppe: Gruppe; antwort: unknown }> }` mit `Gruppe = 'suche30' | 'suche32' | 'auftrag' | 'ablauf' | 'differenzierung' | 'teilgruppen'`.
- `MethodeBild = { suchstand: string; typisierung: { klasse: string; zwecke: string[]; ebene: string } | null; merkmale: string[]; varianten: Record<string, { handlungen: string[]; fakten: Record<string, unknown>; bedingungen: string[] }> }`; `merkmale` sortiert als `"<F-Code>|<rolle>|<statusklasse>|<kanonisches JSON des Werts>"`, `statusklasse` ∈ `setzung | vorlaeufig | vorschlag | uebernommen` (aus `status`/`ki_bestaetigt` wie `lernhandlungen()`), `bedingungen` als `"<key> <operator> <expected>"`. Quellenangaben (`quelle`, `source_refs`, `hinweis`) gehören nicht ins Bild.
- `methodeBild(m: Methode3, typ?: Typisierung3): MethodeBild`
- `vergleiche(alt: Aufnahme, neu: Aufnahme): Abweichung[]` mit `Abweichung = { art: 'methode' | 'fall'; id: string; gruppe?: Gruppe; pfad: string; alt: unknown; neu: unknown; trefferliste?: { weg: string[]; neu: string[]; reihenfolge: boolean } }` (`pfad` = erster abweichender JSON-Pfad; `trefferliste` nur bei Suchfällen: Vergleich der `variant_id`-Folge).
- `kennzahlen(abw: Abweichung[], alt: Aufnahme, neu: Aufnahme): { K1: number; K2: number; K3: number; K4: number; K5: number; K6: number }` (Definition in Task 6).
- CLI: `npx tsx scripts/fmt4/vergleich-engines.mts aufnehmen <datei.json.gz>` und `… vergleichen <alt.json.gz> [--bericht <datei.md>] [--gruende <datei.json>]`; Exit 1, wenn eine Abweichung ohne Grund bleibt.

**Fälle der Aufnahme** (alle über die Lader des Kerns, also `loadFmt3Data(data)` und die Bausteine aus `data/bausteine`): `suche30` – die 120 Eingaben aus `test/fmt3/suche_gold.json.gz` gegen den **Katalog der App** (`ladeSuche(DATA)`, Paarform, Modus streng; nicht der eingefrorene Katalog 3.0); `suche32` – die sieben `beispiele/*.eingabe.json` und die Dateien in `suche/beispiele/` über `ladeSuche32(DATA).sucheJson(eingabe, 'streng')`; `auftrag` – jedes Szenario aus `regeln/szenarien_3.2.json` und `regeln/szenarien100_3.2.json` über `erstelleAuftrag32`; `ablauf` – `regeln/abnahmefaelle_komposition_3.1.json` über `erstelleKomposition31`; `differenzierung` – `regeln/differenzierung_faelle_3.0.json`; `teilgruppen` – die Fälle aus `test/fmt3/anpassungen.test.ts` (dort als Tabelle exportieren). Aufruf jeweils wie im zugehörigen Test; Antworten mit sortierten Schlüsseln speichern.

- [ ] Step 1: Tests für `vergleiche` und `methodeBild`: gleiche Aufnahmen → `[]`; geänderter Rang zweier Treffer → eine Abweichung mit `trefferliste.reihenfolge === true`, `weg: []`, `neu: []`; ein fehlender Treffer → `weg: ['x']`; Merkmal mit geänderter `quelle` → kein Unterschied im Bild; F03 `status: 'vorschlag'` mit `ki_bestaetigt` → Statusklasse `vorlaeufig`.
- [ ] Step 2: FAIL; Step 3: umsetzen; Step 4: grün.
- [ ] Step 5: `npm -w @fmt/core run build && npx tsx scripts/fmt4/vergleich-engines.mts aufnehmen packages/fmt-core/test/fixtures/abloesung/alt.json.gz`; gleich danach `… vergleichen …` → 0 Abweichungen. `npx tsx scripts/fmt4/messung-300.mts ausgang-pr3` laufen lassen.
- [ ] Step 6: Bericht „Ausgang“: Anzahl Methoden und Fälle je Gruppe, Verteilung des Suchstands, Kennzahlen der 300er-Messung (Fehlbesetzungen, leere Pläne, Stufenverstöße, Pläne unter 85 % der Zeit), Teststand (Anzahl, die zwei roten).
- [ ] Step 7: Commit `test(core): Messskript für den Vergleich der Engines und Aufnahme des Ausgangs`.

### Task 2: Vokabulare, Suchvertrag, Regeln und Übergangsdaten nach `data/fmt4`

**Files:** `git mv` nach der Tabelle „Dateistruktur“; Create `data/fmt4/vokabulare/register.json`, `data/fmt4/uebergang/README.md`, `data/fmt4/uebergang/stand.json`; Modify `packages/fmt-core/src/fmt3/laden.ts`, `packages/fmt-core/src/fmt3/typen.ts`, `packages/fmt-core/src/fmt4/laden.ts`, `packages/fmt-core/src/fmt4/typen.ts`, `scripts/fmt4/facetten.mjs` (danach `node scripts/fmt4/register.mjs`), `apps/web/test/katalogMock.ts`, `scripts/fmt4/vergleich-engines.mts`, Tests mit festen Pfaden (`test/fmt3/{suche,suche32,differenzierung,komposition31,auftrag32,robustheit,kiHinweise,anpassungen}.test.ts`, `test/zugangsausschluss.test.ts`, `test/fmt3-korrekturen.test.ts`, `test/fmt4/{zielarchitektur,vokabular-werte}.test.ts`, `apps/server/test/e5-vollstaendig.test.ts`), Kommentare in `src/methodenHilfen.ts`, `src/differentiationMatrix.ts`, `src/fmt3/anpassungen.ts`; Test `packages/fmt-core/test/fmt4/statische-daten.test.ts`.

**Interfaces (Produces):**
- `ladeFmt3Statisch(dataDir: string): Fmt3Statisch` in `laden.ts`; `Fmt3Statisch = Omit<Fmt3Data, 'methoden' | 'typisierung' | 'kuratiert' | 'kopf' | 'referenzSha256' | 'merkmaleRegisterSha256' | 'vokabulareRegisterSha256'> & { typVokabulare: Pick<TypisierungDaten, 'label_de' | 'alt_labels_de' | 'entscheidungsregel' | 'felder' | 'vokabulare'> }`. Liest nur `data/fmt4/**` und `data/vocab.json` (Altwerte). `version` aus `uebergang/stand.json`; `schemas` = die fünf aus `suche/schemas/` mit ihren bisherigen Schlüsseln; `beispiele` aus `suche/beispiele/`.
- `Fmt3Data`: `kopf`, `referenzSha256`, `merkmaleRegisterSha256`, `vokabulareRegisterSha256` werden optional (entfallen in Task 5).
- `VokabularVerweis`: `{ quelle: 'fmt3'; datei; vokabular? }` → `{ quelle: 'datei'; datei: string; vokabular?: string }`, `datei` relativ zu `data/fmt4/vokabulare/` (z. B. `actions.json`, `planungsinstrumente.json`). Vokabular-IDs nach außen bleiben (`actions`, `typisierung:instrument_classes` …).
- `loadFmt3Data` liest in dieser Aufgabe Statisches über `ladeFmt3Statisch`, Methoden, Kopf und Typisierungszuordnung noch aus `data/fmt3`.

- [ ] Step 1: Test `statische-daten.test.ts`: `register.json` nennt 54 IDs, jede Datei existiert und trägt dieselbe `id`; kein Dateiname unter `data/fmt4/{vokabulare,suche,regeln,uebergang}` enthält `_\d` oder `\d\.\d`; `ladeFmt3Statisch(DATA).vokabulare.length === 54`; `eingabevertrag`, `uiTexte`, `regeln.teilgruppenBedarf`, `suche32.vertragErgaenzung`, `sichten`, `merkmale.length === 55`, `beispiele.length === 7`, fünf Schemas vorhanden; `data/fmt4/facetten.json` enthält kein `"quelle": "fmt3"`; `loadFmt4Data(DATA).vokabulare.actions.werte.length` gleich der Zahl der Begriffe in `actions.json`.
- [ ] Step 2: FAIL; Step 3: umziehen und Lader anpassen (Inhalt der Dateien unverändert; `register.json` aus `vokabulare_3.2.json` ohne `registry_sha256`; `uebergang/README.md` nennt je Datei den Leser und den Satz „entfällt mit Schritt 4“).
- [ ] Step 4: `npm run build:data && FMT_E5_MODEL_DIR=none npm test` → Ausgangsstand; `node scripts/fmt4/register.mjs --pruefen` grün; `npx tsx scripts/fmt4/vergleich-engines.mts vergleichen packages/fmt-core/test/fixtures/abloesung/alt.json.gz` → **0 Abweichungen** (nur Pfade haben sich geändert; im Messskript die Pfade der umgezogenen Fälle – Beispiele, Differenzierungsfälle – nachziehen, Szenarien und Abnahmefälle liest es bis Task 3 noch aus `data/fmt3`).
- [ ] Step 5: Commit `refactor(data): Vokabulare, Suchvertrag und Regeln nach data/fmt4`.

### Task 3: Testgut nach `test/fixtures`, Abschied von den Prüfsummen des Pakets

**Files:** `git mv` nach `packages/fmt-core/test/fixtures/fmt3/`: `regeln/{szenarien_3.2,szenarien100_3.2,abnahmefaelle_komposition_3.1}.json` → `szenarien.json`, `szenarien100.json`, `abnahmefaelle-komposition.json`; `suche/beispiele/` → `suche-beispiele/`; die Schemas, die nur Tests laden (`baukasten_antwort_3.1`, `auftrag_antwort_3.2` und was die Tests sonst über `ajv` laden) → `schemas/`; `test/fmt3/{suche_gold.json.gz,katalog_3.0.operativ.json.gz,aufgegangen_texte.json}` → `fixtures/fmt3/`. Modify die Tests, die sie lesen, `scripts/fmt4/vergleich-engines.mts`, `apps/server/test/musterszenarien.test.ts`, `packages/fmt-core/test/runde2-vorschlaege.test.ts`, `packages/fmt-core/test/fmt3-daten.test.ts`, `packages/fmt-core/test/artefacts.test.ts`, `packages/fmt-core/test/fmt3/pythonform.test.ts`.

- [ ] Step 1: In `fmt3-daten.test.ts` die Fälle streichen, die das Paket prüfen: Prüfsumme des Referenzpakets, „zusammengesetzt ergibt die gelieferte Methodendatenbank (sha256)“, `registry_sha256` in „54 Vokabulare wie im Register“ (die Zählung 54 bleibt). In anderen Tests jede Erwartung an `referenzSha256`/`lieferung.sha256` streichen; Prüfsummen, die die **eigene** Ausgabe sichern (`/api/bundle/version`, ETag, `pythonform`), bleiben.
- [ ] Step 2: Pfade umstellen; ein Helfer `test/fixtures/fmt3/pfad.ts` mit `export const FIX = (rel: string) => path.join(HERE, rel)`.
- [ ] Step 3: `FMT_E5_MODEL_DIR=none npm test` → Ausgangsstand; Vergleich → 0 Abweichungen.
- [ ] Step 4: Commit `test(core): Testgut der Referenz nach test/fixtures, Prüfsummen des Pakets entfallen`.

### Task 4: Adapter – Engine-Daten aus Profilen

**Files:** Create `packages/fmt-core/src/fmt3/aus-baustein.ts` (Funktionen `merkmaleAusBaustein`, `projektion`, `richtung` und ihre Tabellen unverändert aus `packages/fmt-core/scripts/fmt3-ergaenzung.ts`; das Skript importiert sie von dort), `packages/fmt-core/src/fmt3/aus-profilen.ts`; Modify `packages/fmt-core/src/fmt3/index.ts` (Export); Test `packages/fmt-core/test/fmt3/aus-profilen.test.ts`.

**Interfaces:**
- Consumes: `Fmt3Statisch` (Task 2), `Profil`, `Facette` (`fmt4/typen.ts`), `Baustein` (`types.ts`), `MethodeBild`/`methodeBild` (Task 1).
- Produces:
  - `methodeAusProfil(p: Profil, b: Baustein, facetten: Facette[]): Methode3`
  - `typisierungAusProfil(p: Profil): Typisierung3 | undefined`
  - `fmt3DatenAusProfilen(q: { statisch: Fmt3Statisch; profile: Profil[]; bausteine: ReadonlyArray<Baustein>; facetten: Facette[]; weiterleitungen: Record<string, string> }): Fmt3Data` – rein, ohne Dateizugriff; Methoden in der Reihenfolge der Profile (nach Kennung sortiert).

**Abbildung (das ist die Entscheidung, die der Umsetzer nicht selbst treffen kann):**

| Feld `Methode3` | Quelle |
|---|---|
| `kennung`, `name`, `alternativnamen` | Profil |
| `kurzbeschreibung` | `beschreibung.kurzbeschreibung` |
| `status_2_1` | `status` |
| `suchfaehig`, `kuration_offen`, `korrekturen` (sonst `[]`), `zusammenfuehrung` (sonst `null`), `vorschlaege_2_2` | `kuration.fmt3.{suchfaehig_3x, offen, korrekturen, zusammenfuehrung, vorschlaege_2_2}` |
| `ki_kuration` | `kuration.fmt3.ki`; `schritte_3_2_5` = `komposition.schritte` mit `quelle` `ki_*` (ohne `stand`); `baustein_3_2_2.produziert` = `komposition.erzeugt` |
| `komposition` | `kuration.fmt3.komposition` + `konstitutiv: ki.baustein_3_2_2.konstitutiv ?? []`, `schritte_2_1: baustein.durchfuehrung` |
| `evidenz` | `evidenz[]`: `{ grad, befund, geltung, quelle, ...e.fmt3 }` |
| `abgeloeste_merkmale` | `provenienz.fmt3_abgeloest` |
| `merkmale` (a) | `merkmaleAusBaustein(b, (feld) => 'fmt4:' + kennung + '#' + feld, 'migriert')`; F17 eines Bereichs entfällt, wenn (b) ihn liefert, sonst bekommt es `ki_bestaetigt: ki.pruefung` |
| `merkmale` (b) | jede Aussage mit `fmt3.merkmal` und ohne `fmt3.aus` (aktiv **und** Vorschlag): `{ merkmal: a.fmt3.merkmal, wert, rolle, review, status: a.fmt3.status, quelle: a.quelle ohne Präfix 'fmt3:' }`; dazu `pruefung: ki.pruefung`, wenn `status === 'ki_geprueft'`; `ki_bestaetigt: ki.pruefung`, wenn `status` `setzung (Pilot)` oder `vorschlag` ist oder die Quelle mit `ki_ergaenzung_` beginnt; `kraft: 'hart'`, wenn die Aussage sie trägt |
| `operativ` | `[projektion(kennung, b, handlungen, quellen)]`, Handlungen nach Entscheidung 3, in der Reihenfolge der Aussagen |
| `aufgegangenIn` | nie (aufgegangene Methoden haben kein Profil) |

`typisierungAusProfil`: `klasse` = Wert der Aussage `method.class`, `klasse_grund` = deren `beleg`; `zwecke` = Werte von `method.purpose` nach `rang`; `zweck_quelle` aus dem `beleg` („zweck_quelle: x“ → `x`); `ebene` = `method.action_level`; `dauer_typisch_min` = `ki.baustein_3_2_2.dauer.typisch ?? null`; `ansatz: null`, `pattern: klasse === 'klasse.geruest'`, `probleme: []`, `zweck_gruende: {}`, `review: 'unreviewed'`, `status: 'ki_vorschlag'`, `quelle: 'ki_typisierung_3.2.9'`. `TypisierungDaten.version/stand/review` als Konstanten `'3.2.9'`, `'2026-12-04'`, `'unreviewed'`.

- [ ] Step 1: Tests mit handgebauten Profilen (je ein Fall): aktive Lernhandlung aus KI-Kuration → `lernhandlungen()` nennt sie `vorlaeufig`; Vorschlag aus `fmt3:vorschlag:2.3-handlungsart` → `vorlaeufig` (wegen `ki_bestaetigt`) und im Katalog als Handlung; Pilotsetzung → `setzung`, `suchstand === 'pilot'`; freigegebener Vorschlag (`stand: aktiv`, `review: freigegeben`) → Suchstand unverändert; leere `handlungen` ohne F03 → `suchstand === 'keine'`; Aussage mit `fmt3.aus` → nicht in `merkmale`; KI-Vorschlag F17 für `decision.social` → genau eine F17-Aussage für diesen Bereich, die der KI; ohne Vorschlag → die aus `steuerung` mit `ki_bestaetigt`; `merkmale323`-Filter der Suche (`quelle === 'ki_kuration_merkmale_3.2.3' || ki_bestaetigt`) trifft F30/F49/F17 wie im Archiv (Quelle ohne Präfix!).
- [ ] Step 2: Tests über den echten Bestand (`loadFmt4Data(DATA)`, Bausteine aus `data/bausteine`): 345 Methoden; jede hat genau eine Variante mit `variant_id === kennung`; kein `merkmal` außerhalb F01–F55; **Suchstand je Kennung gleich `alt.json.gz`** (für alle Kennungen, die beide kennen); **Typisierung (Klasse, Zwecke, Ebene) je Kennung gleich `alt.json.gz`**; Summe der F03-Aussagen = 840 − (Aussagen mit `fmt3.aus`).
- [ ] Step 3: FAIL; Step 4: umsetzen; Step 5: grün, `FMT_E5_MODEL_DIR=none npm test` → Ausgangsstand (der Adapter ist noch nicht eingehängt).
- [ ] Step 6: Commit `feat(core): Engine-Daten der Suche und Prüfungen aus den 4.1-Profilen`.

### Task 5: Umschalten – `loadFmt3Data` liest nur noch `data/fmt4`

**Files:** Modify `packages/fmt-core/src/fmt3/laden.ts`, `packages/fmt-core/src/fmt3/typen.ts`, `packages/fmt-core/src/fmt3/suche-daten.ts` (falls es `kopf`/`aufgegangenIn` voraussetzt), `packages/fmt-core/scripts/build-artefacts.ts`, `apps/server/src/catalog-store.ts`, `apps/server/src/routes/api-v3.ts`, `apps/server/src/fmt3-antworten.ts`, `apps/web/test/katalogMock.ts`; Tests `packages/fmt-core/test/{fmt3-daten,fmt3-anzeige,fmt3-typisierung,artefacts,bevorzugt,fmt2-daten}.test.ts`, `packages/fmt-core/test/fmt3/{ergaenzungen,suche,suche32,anpassungen}.test.ts`, `packages/fmt-core/test/qualitaet/getrennt/lauf.ts`, Server- und Web-Tests mit Zählungen.

**Interfaces:**
- `loadFmt3Data(dataDir)`: `fmt3DatenAusProfilen({ statisch: ladeFmt3Statisch(dataDir), profile: loadFmt4Data(dataDir).methoden, facetten, bausteine: <data/bausteine/*.json>, weiterleitungen })`. Kein Zugriff mehr auf `<dataDir>/fmt3`.
- `Fmt3Data` ohne `kopf`, `referenzSha256`, `merkmaleRegisterSha256`, `vokabulareRegisterSha256`; `Methode3.aufgegangenIn` entfällt. `suchdatenAusFmt3(…, { mitAufgegangenen })` bleibt für den Goldtest (der bringt seinen Katalog mit).
- `baueFmt3Bundle` unverändert in der Form (`/api/bundle` trägt dieselben Felder ohne die vier gestrichenen).

- [ ] Step 1: Tests umstellen: `fmt3-daten.test.ts` wird zu „Engine-Daten aus `data/fmt4`“ – streichen: Zählungen der Lieferung (314 Dateien, Reihenfolge des Kopfs, 10.968 Aussagen, „22 Pilot / 50 Vorschlag / 242 nein“), `aufgegangenIn`; behalten/anpassen: 55 Merkmale und sechs Sichten, 54 Vokabulare, „jeder Begriffswert mit Vokabularpräfix existiert“, „kein Vorschlag hat die Rolle Bedingung“ (gilt für Statusklasse `vorschlag`), Bündel ohne `operativ`. Neu: `loadFmt3Data` wirft nicht, wenn `<dataDir>/fmt3` fehlt (Test kopiert `data/fmt4`, `data/bausteine`, `data/vocab.json`, `data/weiterleitungen.json` in ein Temp-Verzeichnis); `loadFmt3Store` baut den Store aus einem Verzeichnis, das nur `dist-data` enthält. `ergaenzungen.test.ts`: die Fälle, die das Skript `fmt3-ergaenzung.ts` gegen `data/fmt3` laufen lassen, entfallen; Inhaltsprüfungen der 35 Methoden bleiben.
- [ ] Step 2: FAIL; Step 3: umschalten; Fehlertexte und Kommentare „data/fmt3“ im Kern anpassen.
- [ ] Step 4: `npm run build:data && FMT_E5_MODEL_DIR=none npm test`. Tests, die jetzt wegen **Zählungen oder Herkunftstexten** rot sind, anpassen und im Bericht listen (alt → neu, ein Satz Grund). Tests, die wegen **geänderter Ergebnisse** (Trefferliste, Prüfurteil, Plan) rot sind, **nicht anpassen**, sondern mit Namen in Task 6 mitnehmen; bis dahin mit `it.fails`/`it.skip` und Kommentar `// PR3-Vergleich: <Fall>` markieren, damit die Aufgabe grün endet und nichts verloren geht.
- [ ] Step 5: Commit `feat(core): Suche, Ablauf-, Auftrags- und Teilgruppenprüfung lesen die 4.1-Profile`.

### Task 6: Vergleichslauf alt/neu und Bericht

**Files:** Modify `docs/qualitaet/2026-12-08-fmt3-abloesung.md`; Create `packages/fmt-core/test/fixtures/abloesung/gruende.json`; ggf. Modify `packages/fmt-core/src/fmt3/aus-profilen.ts` und Tests aus Task 5 Step 4.

**Kennzahlen** (aus `kennzahlen()`):
- **K1** Methoden mit geändertem Suchstand – Soll 0.
- **K2** Methoden mit geänderter Typisierung (Klasse, Zwecke, Ebene) – Soll 0.
- **K3** Methoden, deren Katalogvariante andere Handlungen, Fakten oder Bedingungen hat.
- **K4** Suchfälle (`suche30`, `suche32`) mit geänderter Trefferliste: Menge oder Reihenfolge der `variant_id`.
- **K5** Suchfälle mit gleicher Liste, aber geändertem Status, Klasse oder Rangwert eines Treffers.
- **K6** Prüf-Fälle (`auftrag`, `ablauf`, `differenzierung`, `teilgruppen`) mit geändertem Urteil oder geänderten Einsätzen.
- Dazu die 300er-Messung (`npx tsx scripts/fmt4/messung-300.mts nach-pr3`): Fehlbesetzungen, leere Pläne, Stufenverstöße, Pläne unter 85 % der Zeit – der Planer liest über `bevorzugtAusSuche` die Suche 3.2.8.

**Zulässige Gründe** (`gruende.json`: `[{ id, gruppe?, grund: 'a'|'b'|'c'|'d', beleg }]`, `id` = Kennung oder Fall):
- **a** Daten seit der Migration geändert: Der Baustein weicht vom Ausgangsstand ab (`provenienz.korrekturen_4_0`, Freigabe, Regelwissen 4.1) – das Archiv führte den alten Wert, die Profile den aktuellen. Beleg: Facette und Korrektur.
- **b** Nur Form: Reihenfolge innerhalb einer Menge, Quellen- oder Hinweistext; Trefferliste und Urteil gleich.
- **c** Zusammengeführte Methode: Werte der aufgegangenen Methode stehen nicht mehr an der Zielmethode.
- **d** Entfallene Pilotvariante (`experiment:labor`, `experiment:alltag` → `experiment`).

**Abbruchkriterium – `data/fmt3` wird nicht gelöscht (Task 9 gesperrt), solange eines gilt:**
1. K1 > 0 oder K2 > 0.
2. Eine Abweichung aus K3–K6 hat keinen Grund a–d (das Skript endet mit Exit 1).
3. K4 betrifft mehr als 5 % der Suchfälle, auch wenn alle begründet sind → anhalten und Jan den Bericht vorlegen.
4. 300er-Messung: leere Pläne > 0, Stufenverstöße > 0 oder Fehlbesetzungen um mehr als 5 gegenüber „Ausgang“ gestiegen.

Reihenfolge bei Abweichungen: zuerst prüfen, ob der Adapter eine Angabe des Profils übersieht (dann Adapter + Test in Task 4 ergänzen); erst danach einen Grund eintragen. Fehlt die Angabe im Profil (z. B. eine Handlung, die nur im archivierten `operativ` stand), kommt sie als **Datenvorschlag** in den Bericht (Liste: Kennung, Facette, Wert, Fundstelle im Archiv) – keine stille Datenänderung.

- [ ] Step 1: `npx tsx scripts/fmt4/vergleich-engines.mts vergleichen packages/fmt-core/test/fixtures/abloesung/alt.json.gz --gruende packages/fmt-core/test/fixtures/abloesung/gruende.json --bericht docs/qualitaet/2026-12-08-fmt3-abloesung.md`.
- [ ] Step 2: Abweichungen abarbeiten (Adapter korrigieren oder begründen), bis das Skript mit Exit 0 endet und kein Abbruchkriterium gilt. Die Annahme aus Entscheidung 3 (zusätzliche Handlungen = feine Lernhandlungen) ausdrücklich bestätigen oder die tatsächliche Regel nennen.
- [ ] Step 3: Bericht vervollständigen: Tabelle K1–K6 und 300er-Kennzahlen vorher/nachher; **jede** geänderte Trefferliste (K4) mit Fall, weggefallenen/neuen/umgestellten Treffern und Grund; K3/K5/K6 je Grundklasse mit Liste; angepasste Tests aus Task 5; Datenvorschläge; offene Fragen an Jan.
- [ ] Step 4: Markierungen `// PR3-Vergleich` auflösen: begründete Fälle auf den neuen Stand stellen (Kommentar mit Grundklasse), der Rest ist durch Step 2 wieder grün. `FMT_E5_MODEL_DIR=none npm test` → Ausgangsstand, kein `it.skip`/`it.fails` mit dieser Markierung mehr (`grep -rn "PR3-Vergleich" packages apps` → nur Kommentare an umgestellten Erwartungen).
- [ ] Step 5: Test `aus-profilen.test.ts` ergänzen: `vergleiche(alt, aufnahmeNeu)` liefert nur Abweichungen, deren `id` in `gruende.json` steht (sichert den Stand gegen späteres Abdriften, solange `alt.json.gz` liegt).
- [ ] Step 6: Commit `test(core): Vergleichslauf alt/neu der Engines, Bericht mit begründeten Abweichungen`.

### Task 7: Server – E5-Präfixe, `/api/v3` beendet, MCP und Doku

**Files:** Modify `apps/server/src/embeddings/e5-index.ts`, `apps/server/src/llm/textsignale.ts` (Kommentar), `apps/server/scripts/{e5-messung,e5-schwellen,e5-vektoren}.ts`, `apps/server/src/routes/aliasse.ts`, `apps/server/src/routes/api-v3.ts`, `apps/server/src/routes/openapi.ts`, `apps/web/src/pages/ApiMcpPage.tsx` (Tabelle), `docs/api/weiterleitungen.md`; Tests `apps/server/test/{e5-index,e5-vollstaendig,api-pfade,api-v3,api-v3-suche,api-v3-robustheit,api-v3-typisierung,mcp-fmt3,mcp-werkzeuge,review-befunde,review-pr2}.test.ts`.

**Interfaces:**
- `e5Texte(data, quellen)`: Schema der Begriffe aus den Vokabulardateien `vokabular:<id>` (bisher `fmt3:<id>`); Text unverändert. Typ `Fmt3Quellen` bleibt.
- `aliasse.ts`: `WEITERLEITUNGEN` enthält nur noch v1-Pfade; neu `BEENDET: readonly { alt: string; ersatz: string; methode: 'GET' | 'POST' }[]` mit allen 18 bisherigen v3-Pfaden (9 Aliasse + 9 aus `VERALTET`); `VERALTET` entfällt. Antwort: Status 410, Header `Link: <ersatz>; rel="successor-version"`, Body `{ fehler: 'Dieser Pfad wurde beendet.', ersatz: '<Pfad>' }`. Ersatz der neun ohne Entsprechung wie bisher verlinkt (`/api/facets`, `/api/vocabularies`, `/api/methods`, `/api/profiles/:kennung`).

- [ ] Step 1: Tests: kein E5-Text mit Schema `fmt3:`; `vokabular:accessibility_features`/`access.captions` nennt „Untertitel“; `e5-vollstaendig` erwartet `vokabular:<id>` für jedes Vokabular aus `register.json`; ein Cache mit Schlüssel `wert:fmt3:actions:act.explain` und passendem Texthash wird für `wert:vokabular:actions:act.explain` **nicht** verwendet, und der alte Schlüssel steht nach dem Speichern nicht mehr im Cache; jeder Pfad aus `BEENDET` → 410 mit `Link` und `ersatz`; `GET /api/v1/methods` weiter 200 mit `Deprecation`; `GET /api/openapi` enthält keinen Pfad mit `/v3/`; die Tests `api-v3*.test.ts` und `mcp-fmt3.test.ts` rufen die neuen Pfade (`/api/search`, `/api/checks/*`, `/api/bundle`, `/api/typisierung`, `/api/search/examples`) – Dateinamen bleiben bis Schritt 4.
- [ ] Step 2: FAIL; Step 3: umsetzen; Handler der neun Pfade ohne Entsprechung und die Hilfsfunktion `veraltet` löschen.
- [ ] Step 4: `docs/api/weiterleitungen.md`: Abschnitt „Beendete Pfade (410)“ mit allen 18, v1-Tabelle bleibt, der Satz „Nach PR 3 …“ wird zur Aussage über den Ist-Stand; `ApiMcpPage.tsx` zeigt dieselbe Tabelle (Web-Test dazu anpassen). `FMT_E5_MODEL_DIR=none npm test` → Ausgangsstand.
- [ ] Step 5: Commit `feat(server): neutrale E5-Schemata, /api/v3 antwortet 410`.

### Task 8: Pflege- und Migrationsskripte lesen das Archiv

**Files:** Create `scripts/fmt4/archiv.mjs`; Modify `scripts/fmt4/{verlusttest,migrate,migrationsregister,archiv-heben,freigabe-anwenden}.mjs`, `scripts/fmt4/messung-300.mts` (nur falls es `data/fmt3` nennt), `packages/fmt-core/test/fmt2-daten.test.ts`; Delete `packages/fmt-core/scripts/{fmt3-import,fmt3-ergaenzung,fmt3-korrekturen}.ts` und die Testfälle, die sie ausführen; Test `packages/fmt-core/test/fmt4/archiv.test.ts`.

**Interfaces (Produces):** `scripts/fmt4/archiv.mjs`: `export const ARCHIV_COMMIT = '3d3d7fc'`; `archiv(argv = process.argv): { lies(rel: string): string | null; liste(rel: string): string[]; quelle: string }` – `rel` relativ zu `data/` (z. B. `fmt3/taxonomie/merkmale_3.2.json`); mit `--quelle <dir>` aus dem Verzeichnis, sonst `git show`/`git ls-tree` am Commit (Code aus `verlusttest.mjs` übernehmen).

- [ ] Step 1: Test: `archiv([]).lies('fmt3/VERSION')` liefert einen nicht leeren Text aus Git; mit `--quelle <tmp>` aus dem Verzeichnis; unbekannte Datei → `null`. Wächter: kein Skript unter `scripts/fmt4` und keine Datei unter `packages/*/scripts` enthält `path.join(…, 'fmt3'` oder die Zeichenkette `'data/fmt3/` außerhalb eines `archiv(…)`-Aufrufs (Regex auf den Quelltext).
- [ ] Step 2: FAIL; Step 3: Skripte umstellen: `migrationsregister.mjs` und `archiv-heben.mjs` lesen Merkmale, Kompositionsmerkmale und Typisierung über `archiv().lies`; `freigabe-anwenden.mjs` verliert den Teil, der `data/fmt3/ergaenzungen/abweichungen.json` fortschreibt (es gibt keine Referenzdatei mehr, von der abgewichen wird); `fmt2-daten.test.ts` nimmt die Liste der 35 Ergänzungen aus einer Fixture `test/fixtures/fmt3/ergaenzungen.json` (Kopie der `reihenfolge`).
- [ ] Step 4: `node scripts/fmt4/verlusttest.mjs` (345/345, 12.943/12.943), `node scripts/fmt4/migrationsregister.mjs && git diff --exit-code data/fmt4/migration`, `node scripts/fmt4/archiv-heben.mjs && git diff --exit-code data/fmt4/methoden` (idempotent), `node scripts/fmt4/projektion.mjs --pruefen`, `node scripts/fmt4/regelwissen.mjs --pruefen`; `FMT_E5_MODEL_DIR=none npm test`.
- [ ] Step 5: Commit `refactor(scripts): Pflegeskripte lesen den FMT-3-Stand aus dem Archiv`.

### Task 9: `data/fmt3` löschen, Wächter, Dokumentation

**Voraussetzung:** Bericht aus Task 6 ohne Abbruchkriterium. Gilt Kriterium 3 (mehr als 5 % der Suchfälle), erst Jans Antwort abwarten.

**Files:** Delete `data/fmt3/`; Modify `data/fmt4/README.md`, `docs/fmt4/AENDERUNGEN-2.1-bis-4.1.md` (§4 Satz zu `operativ`, §14 REST, §15 Werkzeuge, neuer Abschnitt „Ablösung der FMT-3-Daten“), `data/fmt4/zielarchitektur.json` nur falls ein Eintrag `data/fmt3` als Fundstelle nennt (dann über das erzeugende Skript); Test `packages/fmt-core/test/fmt4/ohne-fmt3.test.ts`.

- [ ] Step 1: Test `ohne-fmt3.test.ts`: `data/fmt3` existiert nicht; in `packages/*/src`, `apps/*/src`, `packages/*/scripts`, `apps/*/scripts`, `scripts/` liest keine Datei einen Pfad mit Segment `fmt3` unter `data` (Regex `data['"/, ]+fmt3` auf Quelltext; Ausnahme `scripts/fmt4/archiv.mjs` und Herkunftsangaben in Zeichenketten `provenienz`); `loadFmt3Data(DATA)` und `loadFmt4Data(DATA)` laden.
- [ ] Step 2: FAIL (Verzeichnis existiert); Step 3: `git rm -r data/fmt3`; Kommentare mit `data/fmt3` in `src` auf die neuen Orte umschreiben.
- [ ] Step 4: `npm run build:data && FMT_E5_MODEL_DIR=none npm test` → Ausgangsstand; alle Befehle aus Task 8 Step 4; `npx tsx scripts/fmt4/vergleich-engines.mts vergleichen … --gruende …` → Exit 0.
- [ ] Step 5: Doku: README-Tabelle um `vokabulare/`, `suche/`, `regeln/`, `uebergang/` ergänzen; Satz zu `data/fmt3/methoden` in der Einleitung in die Vergangenheit setzen; Archiv nennen (`3d3d7fc`, letzter Stand mit `data/fmt3` = Elternteil dieses Commits); AENDERUNGEN: was umgezogen ist, was abgeleitet wird, Kennzahlen aus dem Bericht, Verweis auf `docs/qualitaet/2026-12-08-fmt3-abloesung.md`; Arbeitsablauf „neue Methode = 4.1-Profil + Projektion“.
- [ ] Step 6: Commit `chore(data): data/fmt3 aus dem Betrieb, Git-Historie bleibt Archiv`.

---

## Nicht in diesem Plan (Schritt 4)

Oberfläche auf Facetten statt Merkmale/Sichten; `data/fmt4/uebergang/` abbauen; Code-Pfade und Namen neutral (`fmt3/…`, `Fmt3Data`, `store.fmt3`, `dist-data/fmt3.data.json`, Testdateien `api-v3*`, `mcp-fmt3`); Suchvertrag mit Facetten-IDs statt F-Codes; Wächtertest gegen sichtbare Versionstexte; `/api/v1`-Aliasse.

## Offene Fragen an Jan (halten die Umsetzung nicht auf, außer wo genannt)

1. `experiment` verliert seine zwei Pilotvarianten (Labor, Alltag) in der Suche. Als Abweichung hinnehmen, oder sollen Varianten als Daten ins 4.1-Profil (Datenänderung, eigene Freigabe)?
2. Falls der Vergleich zeigt, dass Handlungen nur im archivierten Suchkatalog standen: als Datenvorschlag zur Freigabe vorlegen (Plan) – oder gleich als Vorschlags-Aussagen aufnehmen?
3. Abbruchkriterium 3: Ist die Schwelle „mehr als 5 % der Suchfälle mit geänderter Trefferliste“ so gewollt?
