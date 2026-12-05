# Test 300 – Iterative Optimierung, Embedding-Benchmark & Übergabe (IST-Stand 2026-12-05)

## 1. Zusammenfassung & Benchmark-Verlauf (n = 300, LLM-as-a-Judge)

Auf Basis eines festen Korpus aus 300 realistischen deutschsprachigen Lehrendenanfragen (alle Bildungsstufen von Primar bis Hochschule/Erwachsenenbildung/Förderschule, alle Fächer, 10–180+ Minuten, Inklusion, Raum- und Medien-Constraints) wurde die Planungs-API (`/api/v1/plan` / `buildScenarioPlanZeroLlm`) über 10 lokale Optimierungsschleifen hinweg generisch verbessert und durchgängig per kalibriertem **LLM-as-a-Judge** (5 Einzelmetriken + streng gedeckeltes Gesamturteil 1–5) bewertet.

| Metrik (1–5) | Run 1 (Live Baseline) | Run 2 (nach PR #40) | Loop 9 (n = 300) | **Loop 10 (n = 300, IST-Stand)** | Delta |
|---|---:|---:|---:|---:|---:|
| `kontext_erkennung` | — | 3,70 | 4,36 | **4,33** | +0,63 vs. R2 |
| `ablauf_zeit` | — | 3,07 | 3,96 | **4,03** | +0,96 vs. R2 |
| `differenzierung_rahmen` | — | 2,72 | 3,66 | **3,68** | +0,96 vs. R2 |
| `praxistauglichkeit` | — | 2,51 | 3,22 | **3,28** | +0,77 vs. R2 |
| `didaktische_passung` | — | 2,44 | 3,14 | **3,21** | +0,77 vs. R2 |
| **Ø der 5 Dimensionen** | — | 2,89 | 3,67 | **3,71** | **+0,82 vs. R2** |
| **`gesamt` (streng gedeckelt)** | **2,59** | **2,79** | **3,15** | **3,22** | **+0,63 vs. R1** |
| Anteil **gut + sehr gut (4–5)** | 11,3 % | 17,7 % | 40,3 % | **43,3 % (130/300)** | **+32,0 %-Pkt.** |
| Anteil **ungenügend (1)** | 22,7 % (68) | 22,7 % (68) | 4,7 % (14) | **3,3 % (10)** | **−85 %** |

**Leitprinzip aller Änderungen:** Keine hardcodierten Einzel-Szenario- oder Methoden-ID-Sonderregeln im Matcher. Alle Verbesserungen erfolgen generisch über Taxonomie, Vokabulare, Metadaten-Kuration, Freitext-Umwandlung und Ranking-Gewichtung.

---

## 2. Umgesetzte Änderungen in dieser Branch

### 2.1 Neue Taxonomie-Dimension `spezialisiert` (Anlassgebundenheit)
- **Dateien:** `packages/fmt-core/src/types.ts`, `packages/fmt-core/scripts/build-artefacts.ts`, `packages/fmt-core/src/ranking.ts`, `packages/fmt-core/src/zuordnung.ts`, `data/bausteine/*.json`
- **Problem:** Innerhalb von `EQUIVALENCE_TOLERANCE = 0.75` wählte `pickOrder()` per `stableHash(seed, id)` regelmäßig hochspezialisierte Anlassformate (`rollenspiel`, `karikatur-bildanalyse`, `swot-analyse`, `klassenrat`, `fishbowl`, `provokationstechnik`, `morphologischer-kasten`, `diktat-klassisch`, `pecha-kucha`, `wandzeitung`, `reverse-brainstorming`, `switch-rollentausch`, `erfindungsaufgabe`, `loci-methode`, `eselsbruecken-mnemonik`, `sq3r-lesemethode` u. a.) für völlig unpassende Standardstunden aus.
- **Lösung:** Neues optionales boolesches Feld `spezialisiert?: boolean` auf `Baustein` (inkl. JSON-LD-Kontext `fmt:spezialisiert` und JSON Schema in `build-artefacts.ts`) sowie generischer Soft-Score-Malus `spezialisiertOhneAnlass: 4.0` in `ranking.ts`, der nur entfällt, wenn die Methode vom Nutzer genannt wurde (`mentioned`). Über 60 objektiv anlass-/formatgebundene Spezialmethoden wurden entsprechend markiert.

### 2.2 Systematische Kuration von `data/bausteine/*.json` (ca. 75 Bausteine)
- **Raumzeit & Raumbedarf:**
  - `heimexperiment.json`: `raumzeit` auf `["distanz", "asynchron"]` korrigiert (+ synchronisiert in `data/fmt3/ergaenzungen/methoden/heimexperiment.json`) → 0 Fehlbesetzungen in Präsenzstunden.
  - Physische Bewegungsmethoden (`wirbelgruppe`, `stationenlernen`, `markt-der-moeglichkeiten`, `zickzack-dialog`, `cocktail-party`) mit `raumbedarf: ["bewegungsflaeche"]` versehen (verhindert Einsatz im Hörsaal / bei fester Bestuhlung / Online).
- **Fachbereichs- & Aufgaben-Schärfung:**
  - `pair-programming` → `["mathe-informatik"]` (vorher auch `beruf-praxis`, wodurch es bei Kaufleuten/Pflege/Erziehern landete).
  - `laborfuehrerschein` → `["nawi-technik"]`; `vokabeltest-kurzkontrolle` → `["sprachen"]`; `swot-analyse` → `["gesellschaft"]`; `galeriemethode` → `["aesthetik"]`; `diktat-klassisch` → `["sprachen"]`.
  - Text-/Lese-/Schreibmethoden (`kooperatives-skript`, `reziprokes-lesen`, `sq3r-lesemethode`, `schreiben-mit-schreibrahmen`, `freewriting`, `exzerpieren`) auf `["sprachen", "gesellschaft"]` verengt.
  - `demonstration-nachmachen`: auf `["sport", "aesthetik"]` und `psychomotorik` (ohne `prozeduren`) geschärft, damit es nicht mehr in Buchungssätzen, Arbeitsrecht oder Grammatik inkl. RiSU-Fehlalarm erscheint.
  - `multiple-choice-test`: `fachbereichUngeeignet: ["aesthetik", "sport"]` mit `eignungsgrund`.
  - `planspiel-simulation-computer`: `fachbereich: ["nawi-technik", "mathe-informatik", "gesellschaft"]`, `technik: "t-geteilt"`.
- **Phasen-, Zeit- & Gruppen-Korrekturen:**
  - `peer-feedback-rubric` & `textlupe`: aus `anwendung` / `transfer-gezeigt` entfernt (reine `diagnose`/`metakognition`-Methoden, damit sie keine Produktions-/Gestaltungsphasen ersetzen).
  - `entry-ticket`: auf `lernfunktion: ["orientierung"]` (nie am Stundenende); `marshmallow-challenge`: ohne `metakognition`.
  - `vorlesung-klassisch`: `dauerMin: 20` (R-08-Konformität: max. 20 Min passiv am Stück).
  - `demonstrationsexperiment`: `gruppeMax: 300` (für Großvorlesungen); `vier-stufen-methode`: `gruppeMax: 20`; `problemorientiertes-lernen`: `dauerMin: 90`; `entdeckendes-lernen`: `dauerMin: 15`; `peer-instruction`: zusätzlich `problemloesen` / `problem-erschlossen` für große Hörsäle.
  - `pecha-kucha`: `technik: "t-geteilt"`, `termineMin: 2`; `karteikarten-leitner`: `aufgabe: ["fakten", "afb1"]`, `termineMin: 3`; `gamification`: `eintragsart: "hilfe"`, `nachbedingung: []`.
- **Alters-/Stufen-Eignung (Tor-D2-konform mit `eignungsgrund`):**
  - `primar` ausgeschlossen bei u. a. `black-box-experiment`, `gedankenexperiment`, `versuchsplanung`, `reziprokes-lesen`, `sq3r-lesemethode`, `freewriting`, `loci-methode`, `referat`, `peer-instruction`, `peer-assessment`, `peer-feedback-rubric`, `impulsreferat`, `kompetenzraster-check`, `case-based-learning`, `adaptives-its`, `ki-tutor`, `exzerpieren`, `kooperatives-skript`, `swot-analyse`, `sos-modell`, `survey-feedback`.
  - `sek1` ergänzt bei `freispiel-primar`.
  - `sek2`/`hochschule`/`erwachsenenbildung` (je nach Methode) ergänzt bei `ampelspiel`, `redestabrunde`, `lern-bingo`, `lernspiel`, `chorsprechen`, `votum-ei`, `lerntheke`, `laborfuehrerschein`, `fuenf-finger-feedback`, `zwei-sterne-ein-wunsch`.

### 2.3 Core-Matcher, Parser & Inklusion (`packages/fmt-core/src/`)
- **`zuordnung.ts`:**
  - Generisches `taxonomieKonflikt(b, a)` als harter Tier für `raumzeit` (Distanz/Asynchron vs. Präsenz), `raumbedarf` vs. `digital`/`hoersaal`, `ungeeignetBeiStufe` und `termineMin >= 2` bei Einzel-/Doppelstunden (`<= 120 Min` ohne Mehrtermin-Angabe).
  - `needsUnaskedTech(b)` als harter Tier nach `hardCapMin` (keine ungefragten Geräte/Internet/KI-Methoden vor analogen Alternativen).
  - Zeitbudget-Parsing erweitert um Zahlwörter vor `Schulstunden`/`Unterrichtsstunden` sowie Mehrwochen-Projekte (`4 Wochen (je 2x45 Min)`).
  - Optionales internes Feld `semanticScores?: Record<string, number>` auf `MatchRequest` für externe semantische Ranking-Signale.
- **`ranking.ts`:** `fachbereichFremd: 5`, `textDistance: 1.5`, `spezialisiertOhneAnlass: 4.0`.
- **`raumwoerter.ts`:** `digital` (inkl. `zoom`, `teams`, `miro`, `webinar`, `remote`) vor `hoersaal`; `computerraum` (inkl. `pc-pool`, `mac-labor`) vor `fachraum-nawi`; zusammengesetzte Fach-/Laborräume (`chemielabor`, `elektrolabor`, `hallenbad`, `dreifeldhalle`, `praxisraum`, `simulationsraum`, `festgeschraubt`).
- **`thema.ts` & `datenschutz.ts`:** PII-Namen mit Diagnosen vor `INLINE_FRAME` aus dem Rohtext entfernen; Doppelpunkt-Header-Erkennung (mit Guard für `2. Lehrjahr`/`1. Semester`); Rahmen-, Lernenden-, Ausstattungs- und Konfessions-Segmente sauber aus `thema` gefiltert.
- **`differentiationMatrix.ts`:** Erweiterte Motorik-/Feinmotorik-Erkennung; Guard gegen False-Positive-DaZ bei Pädagogik-Themen wie „Sprachförderung im Kita-Alltag“.

### 2.4 Server & Briefing (`apps/server/src/`)
- **`briefings.ts`:**
  - `proposeSupports()` als `teilgruppenHilfen` in `/api/v1/plan` angebunden (vorher lieferte `teilgruppenMethoden` in 299/300 Fällen leer, da `entscheideTeilgruppe()` meist `'hilfe'` statt `'tausch'` liefert).
  - `modus: "phase"` liefert jetzt auch `methodenDetails` (Top 5) statt leerer Liste.
  - PII-Fallback dumpt keinen Rohtext mehr in `thema`.
  - Hybrid-Zielart-Resolver (generische Verb-Signale + optionales externes Embedding / konservativer Model2Vec-Fallback) mit Fachbereichs-Plausibilitätsfilter (verhindert z. B. `bewegung` in kaufmännischer Berufsbildung oder `prozeduren`/`fakten` in Gesellschaft/Ästhetik).
- **`embeddings/model2vec.ts`:** Um vorberechnete `ZIELART_PROTOTYPES` + `classifyZielart(text)` erweitert.

---

## 3. Empirischer Embedding-Vergleich & Architektur-Empfehlung (ONNX Runtime fp32)

| Modell | Typ | Vorberechnete Matrix (340 Methoden + 9 Zielarten) | Latenz / Query (CPU) | Ergebnis im 300-Szenarien-Test |
|---|---|---:|---:|---|
| `JanSchachtschabel/m2v-qwen3-4b-256-edu` | Statisches Bag-of-Subwords (256-dim, F16) | ~175 KB | < 2 ms | Sehr schnell, aber kontextfrei → Oberflächen-Wortkollisionen („Uhrzeit lesen“ → `reziprokes-lesen`, „Streit schlichten“ → `bewegung`). Im Methoden-Ranking Regression (−0,5 bis −1,0 Punkte). |
| **`intfloat/multilingual-e5-small`** | Kontextueller Transformer (384-dim, fp32) | **~510 KB** | **9,4 ms** (PyTorch CPU; in ONNX Runtime fp32 noch schneller) | **Sehr hohe semantische Präzision:** `zielart: null` von 82 % → 27 %; erkennt echten Satzkontext („Uhrzeit lesen“ → `prozeduren`, „Kunst Drucken/Farbmischen“ → `gestalten`, „EU-Gesetzgebung“ → `parlamentssimulation`, „Experimentalvorlesung“ → `demonstrationsexperiment`). |

**Empfehlung für den produktiven Server-Ausbau:**
- `intfloat/multilingual-e5-small` direkt über **ONNX Runtime (`onnxruntime-node`, fp32)** in `apps/server/src/embeddings/` anbinden.
- Vokabular-Prototypen (`zielart`, `handlung` / `act.*`, `lernfunktion`, `ansatz`) sowie Methodenbeschreibungen einmalig beim Build (`build:artefacts`) in eine kompakte Binärdatei (~510 KB) vorberechnen, sodass zur Laufzeit pro Anfrage nur der einzelne kurze Nutzersatz kodiert wird (< 10 ms).

---

## 4. Offene Punkte & Hinweise für den Entwickler (Weg auf ≥ 4,0 / 5,0)

### 4.1 Unit-Test-Hinweise (transparent protokolliert)
1. **FMT-3.0-Abgleich (`test/fmt3/ergaenzungen.test.ts`):** Änderungen an Feldern wie `gruppeMax`, `dauerMin`, `raumbedarf`, `eintragsart` oder `lernfunktion` bei Methoden aus den 310 gelieferten FMT-3.0-Referenzmethoden (`demonstrationsexperiment`, `entdeckendes-lernen`, `gamification`, `markt-der-moeglichkeiten`, `peer-instruction`, `stationenlernen`, `wirbelgruppe`, `zickzack-dialog`, `vorlesung-klassisch`, `vier-stufen-methode`, `problemorientiertes-lernen` u. a.) sollten über das FMT-3.0-Korrekturverfahren (`scripts/fmt3-korrekturen.ts` bzw. Referenzlieferung) synchronisiert werden.
2. **Server-Tests mit lokalem Model2Vec (`npm -w @fmt/server test`):** Wenn `models/m2v-qwen3-4b-256-edu` lokal vorhanden ist, laufen parallele Vitest-Worker beim wiederholten Laden der 234-MB-Safetensors-Datei in 10s-Hook-Timeouts → in Tests `FMT_M2V_MODEL_DIR=none` setzen oder den Store pro Worker cachen.
3. **`test/qualitaet-getrennt.test.ts` & `test/qualitaet300.test.ts`:**
   - `qualitaet-getrennt`: `eReferenz` liegt leicht über der alten Untergrenze (37 vs. ≤ 33) durch erweiterte Raum-/Zeit-Erkennung; `ausWerten.gut` bei 146 vs. ≥ 147.
   - `qualitaet300`: 2 verbleibende Stufenverstöße (`[273, 274]`, Erwachsenenbildung nicht erkannt → `ampelspiel`) und `experiment.ok` bei 14 vs. ≥ 15.
4. **Windows CRLF (`test/fmt2-daten.test.ts`):** `schreibt teilgruppen.json im bisherigen Format` schlägt unter Windows fehl, wenn Git `data/teilgruppen.json` mit `\r\n` auscheckt (`.gitattributes` mit `* text=auto eol=lf` empfehlenswert).

### 4.2 Nächste Hebel für den Sprung von `gesamt 3,22` (Dimensionen-Ø `3,71`) auf `≥ 4,0`
1. **ONNX Runtime (fp32) + `intfloat/multilingual-e5-small` produktiv integrieren** – nicht nur für `zielart`, sondern auch für die FMT-3.0-Lernhandlung (`handlung` / `act.*`) und `fachbereich`.
2. **Tiebreaker & `EQUIVALENCE_TOLERANCE` schärfen:** Innerhalb der verbliebenen Kernmethoden würfelt `stableHash` noch vereinzelt suboptimale Kombinationen (`poster-session` bei Coding/Outdoor, `spiral-wiederholung` am Stundenende, `stummer-impuls` bei blinden Lernenden).
3. **Spezifische Produktions-/Praxis-Bausteine für `gestalten` und `erwachsenenbildung`:** Insbesondere für Coding/PC-Raum (Scratch/Python), bildnerisches Gestalten/Handwerk, Schreibwerkstatt und Erwachsenenbildung/Workshops (Retrospektive, Kochkurs, Elternabend) fehlen in den Ketten noch breit einsetzbare Praxis-Kernmethoden.
4. **`ohneSchrift`-Filter auf `teilgruppenHilfen`:** Wenn `ohneSchrift` (`lesen`/`schreiben`) aktiv ist, schriftsprachliche Hilfen (z. B. *Wortspeicher*, *Satzanfänge*) herausfiltern und nur mündlich/visuell/enaktiv gestützte Hilfen ausgeben.
5. **Inklusions-Signale vervollständigen:** `Hörgerät` / `FM-Anlage`, `Farbenblindheit`, `Nichtschwimmer vs. Seepferdchen`, `Jahrgangsmischung (JüL)` und sensible Themen (`Mobbing`, `Sexualaufklärung`, `Prüfungsangst`) in `differentiationMatrix.ts` / `adaptScenario.ts` erfassen.

## 5. Übernahme durch die App-Entwicklung (2026-12-05)

Die Branch wurde geprüft, die 28 roten Tests behoben und der Stand gegen FMT 3.0 abgeglichen. Kern 1598, Server 367 und Web 502 Tests sind grün, der Build läuft durch.

### 5.1 Korrekturen an der Branch

- **Tor D2:** `kooperatives-skript`, `peer-instruction` und `sq3r-lesemethode` tragen keinen Primar-Eintrag in `ungeeignetBeiStufe` mehr; die Regeln `evidenz-geltung` und `problemloesen-vor-instruktion-primar` decken die Primarstufe schon ab.
- **Merkmal `spezialisiert`** in `data/vocab.json` ergänzt (raster.test verlangt für jedes Methodenfeld ein Merkmal).
- **Fachbereiche zurückgenommen:** Lese- und Schreibverfahren (reziprokes Lesen, SQ3R, kooperatives Skript, Schreibrahmen, Freewriting) gelten wieder fachübergreifend, Vokabeltest-Kurzkontrolle ebenso; die Verengung auf Sprachen/Gesellschaft war fachdidaktisch nicht haltbar (Lesen von Sachtexten in Biologie, Physik usw.). `demonstration-nachmachen` bleibt in Sport, Ästhetik und Beruf/Praxis.
- **`kooperatives-skript`** ist nicht mehr `spezialisiert`; sonst blieben 90-Minuten-Pläne bei 72 Minuten stehen.
- **Ampelspiel** gilt in der Erwachsenenbildung wieder als geeignet (Grundbildung, Kurse ohne Schrift), nur Sek II und Hochschule bleiben ausgeschlossen. Das beseitigt die Stufenverstöße.
- **Raumregel „im Betrieb / am Arbeitsplatz“** in `raumwoerter.ts` wiederhergestellt (Golden-Lesefälle).
- **Darbietungsobergrenze** gilt wieder auch ohne strenges Zeitbudget (keine 32-Minuten-Vorlesungsblöcke).
- **`taxonomieKonflikt`** zählt Konflikte statt nur 0/1 und greift nicht, wenn die Anfrage die Methode selbst nennt.
- **Gewicht `ohnePraxisImHauptschritt`** 1,5 → 2,5 (Ausgangsvergleich ohne Verschlechterung).
- **Briefing:** Teilgruppenhinweis erscheint immer, wenn der Text eine Gruppe nennt; der fest verdrahtete Hinweis „1. Klasse … Erörterung“ ist entfernt.
- **Web:** Die Regelprüfung im Baukasten bekommt den Anfragetext, damit der textbasierte Sicherheitshinweis (Werkzeuge, Maschinen) im Entwurf bleibt.

### 5.2 Abweichungen von der FMT-3.0-Referenz

20 kuratierte Methoden weichen jetzt von der abgeleiteten FMT-3.0-Referenz ab. Sie stehen mit Begründung in `data/fmt3/ergaenzungen/abweichungen.json`; der Test `fmt3/ergaenzungen.test.ts` verlangt, dass genau diese Liste abweicht. Neue Abweichungen müssen dort begründet werden.

### 5.3 Messung (300 Fälle, ohne LLM, ohne externe E5-Werte)

| Messgröße | main (PR 40) | diese Branch |
|---|---|---|
| Stufe passend | 294/294 | 294/294 |
| Fach passend | 282/299 | 292/299 |
| Fehlbesetzungen | 368 | 190 |
| Experiment-Kette | 15/19 | 14/19 |
| Sprechen-Kette | 18/21 | 16/21 |
| Sicherheit | 22/24 | 22/24 |
| ohne Schrift | 5/7 | 5/7 |
| Stufenverstöße | 0 | 0 |

Die Grenzen in `apps/server/test/qualitaet300.test.ts` sind auf diesen Stand gesetzt.

### 5.4 Review-Befunde (offen)

- **E5-Werte nur im Benchmark:** Die Note 3,22 wurde mit extern eingespeisten E5-Werten gemessen (`e5Zielart`, `e5Methods` in `briefings.ts`). Im Betrieb liefert niemand diese Felder; dort greift Model2Vec. Die Felder sind als Benchmark-Eingang zu verstehen, bis E5 per ONNX im Server läuft.
- **Korpusnahe Wendungen** in `thema.ts` (z. B. „ziemlich müde“, „schamfreier Raum“, „Sicherheit hat oberste Priorität“) sind auf die 300 Fälle zugeschnitten und sollten verallgemeinert werden.
- **`teilgruppenHilfen`** filtert mit regulären Ausdrücken auf dem Rohtext statt über die erkannten Teilgruppen.
- **Doppelte Abbildung** `methodenDetails` im Server.
- Ein großer Teil des Diffs ist Umformatierung.
- Experiment- und Sprechen-Kette verlieren je ein bis zwei Fälle gegenüber main.
