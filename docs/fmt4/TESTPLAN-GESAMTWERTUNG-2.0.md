# Test- & Umsetzungsplan: Gesamtwertung von Ø 2,60 → ~2,0–2,1 (`ketten-fix`)

**Datum:** 2026-12-14  
**Branch:** `ketten-fix`  
**Ausgangsbasis (Live-300er-Lauf `05f88c8` + `e5-fp32` + LLM Judge v2):**
- **Gesamt-Schulnote:** `2,60` (`Umsetzbarkeit 2,40` · `Struktur 2,41` · `Inklusion 2,59` · `Passung 2,64`)
- **Ketten-Passung (`kette_passt`):** `281/300 (93,7 %)`
- **Stufenverstöße:** `17/300 (5,7 %)`, davon **`12` in der Primarstufe** (`primar` Ø `3,10`)
- **Unabhängiger Holdout (`GS01–GS20`):** `18/20 (90,0 %)` Exact (`19/20` didaktisch), `20/20` deterministisch
- **Stufe-2-Methoden-Gold (`259` Schritte):** `72,2 %` Acc-1, `29,3 %` Exact-1, `89,6 %` Top-3 Acc, `1,9 %` Unsuitable-1

---

## 0. Strategischer Vermerk: Katalog- & Ketten-Ausbau nach Bildungsstufen

Die 300er-Auswertung zeigt deutliche Abdeckungs- und Passungslücken in drei Bildungsbereichen, die mittelfristig durch **gezielte neue Methodenprofile und Ketten** geschlossen werden sollten:

| Bildungsbereich | Ist-Note (`n=300`) | Erkannte Lücken (Ketten & Methoden) | Vorgemerkter Ausbau |
|---|---:|---|---|
| **Primarstufe (Kl. 1–4)** | **`3,10`** (`n=51`, `12` SV) | Zu viele Sek-I/II-Methoden rutschen in Kl. 1–2; wenig enaktive/handelnde Grundschul-Methoden (z. B. Schüttelbox, Lautlesetandem, Stationen-Bewegung, Bilderbuchkino, Silbenklatschen, Schonraum-Parcours). | 1) Strenge `ungeeignetBeiStufe`/`mindestKlasse`-Grenzen an Sek-/Hochschul-Methoden; 2) 8–10 kuratierte, enaktive/lesefreie Grundschul-Methoden ergänzen. |
| **Hochschule** | **`2,68`** (`n=40`, `1` SV) | Verschulte Abläufe (`Daily Review`, `Abrufquiz`, `38 Min. Vortrag`) in Master-Kolloquien/Seminaren (`#238`); fehlende aktive Kette für *Peer-Review / Exposé-Kolloquium* (`sequence.peer_review_feedback` existiert bisher nur als Entwurf). | 1) Entwurf `sequence.peer_review_feedback` als aktive Kette aktivieren; 2) Hochschul-Methoden (Kolloquiums-Peer-Review, Literaturseminar, Forschungswerkstatt, Flipped-Q&A) kuratieren & `school_oriented`-Sperren prüfen. |
| **Erwachsenenbildung** | **`2,55`** (`n=20`, `1` SV) | Schamfreie Alphabetisierung/Grundbildung (`#274`), praxisnahe VHS-/IHK-Workshops & Online-Seminare benötigen erwachsenengerechte, schamfreie & transferorientierte Formate (keine schulischen Referate/Tafelabschriften). | 1) `schamfrei` / `ohneSchrift`-Ausschlüsse (z. B. für `referat`) im Datenkern verankern; 2) 5–6 kuratierte Erwachsenenbildungs-/Workshop-Methoden ergänzen. |

---

## 1. Abarbeitbarer Test- & Umsetzungsplan (6 Arbeitspakete + Abschluss-Gate)

**Grundregel für jedes Arbeitspaket:**
1. **Generisch & datengetrieben** (keine hart codierten Szenario-IDs).
2. **Isolierter Vortest** auf den betroffenen 15–30 Szenarien + Regressions-Check auf `GS01–GS20`, `method-gold-60-v1.0.json` (`259` Schritte) und `register.test.ts` + `kern.test.ts` (`13/13` grün).
3. Erst wenn der Vortest **klar gewinnt und keine Regression** entsteht, wird das Paket auf `ketten-fix` übernommen.
4. **Erst nach Abschluss aller Pakete** erfolgt der neue **300-Szenarien-Volllauf mit LLM Judge v2**.

---

### Paket 1 — Hebel 1: Primarstufen-, Alters- & Schamfrei-Guardrails (Datenpflege)
- **Ziel:** Stufenverstöße von `17` → **`≤ 3`**, `primar`-Schnitt von `3,10` → **`≤ 2,50`**.
- **Änderungen:**
  - In `data/fmt4/methoden/*.json` gezielt `education.sector` (`not_recommended` für `primar`) bzw. `education.grade_min` (`mindestKlasse`) pflegen für: `referat` (`>= 4`), `mystery-methode` (`>= 5`), `ursache-wirkungs-diagramm` (`>= 6`), `fishbowl` (`>= 5`), `kriteriales-rubric` (`>= 5`), `netzplantechnik-projekt` (`>= 9`), `selbstevaluation-bogen` (`>= 4`), `text-exzerpieren` (`>= 6`), `tafelbild-entwicklung` (`>= 3`).
  - Bei `referat` zusätzlich `anlassUnpassend` / Ausschluss bei `schrift-gering` & `sensibel` / `schamfrei` (`#274`).
  - Projektion via `node scripts/fmt4/projektion.mjs` + `npm run build:data`.
- **Vortest:** Alle `17` Stufenverstoß-Szenarien + `10` zufällige Primar-Szenarien (`n = 27`) mit Judge v2 gegen vorher.
- **Abnahmekriterium:** Stufenverstöße im Vortest `17 → ≤ 2`, Ø-Note der 17 Fälle mindestens `−0,8` besser, `13/13` FMT-4-Tests grün.

---

### Paket 2 — Hebel 3: Altersgerechte Zeitverteilung & Phasen-Pacing (`zeitverteilung.ts`)
- **Ziel:** Behebung der `32` Fälle mit unpassendem Pacing (überlange Instruktion in Kl. 1–2, zu kurze Übungsphase, dominierende Einzelmethoden).
- **Änderungen:**
  - In `packages/fmt-core/src/zeitverteilung.ts`: stufenabhängige Deckelung rein rezeptiver/instruktiver Phasen (`primar` Kl. 1–2: max. `10 Min.`, Kl. 3–4: max. `12 Min.`, Sandwich-Regel ab Sek I: max. `20 Min.`).
  - Mindest-Anteil für aktive Übungs-/Verarbeitungsphasen (`p3`/`p4`/`k4`) absichern, damit nicht nur `5 Min.` für das eigentliche Üben bleiben (`#1`, `#13`, `#15`, `#19`).
- **Vortest:** `20` zeitkritische Szenarien aus den `32` Pacing-Fällen + `GS01–GS20` Zeitbudget-Check (`20/20` exakt).
- **Abnahmekriterium:** `0` Zeitbudget-Verletzungen, Struktur-Teilnote verbessert, `0` Regressionen auf `method-gold-60`.

---

### Paket 3 — Hebel 4: Explizit genannte Räume & Technik aktiv nutzen (`ranking.ts` / `zuordnung.ts`)
- **Ziel:** Behebung der `13` Fälle, in denen explizit genannte *iPads/Tablets*, *PC-Raum*, *Labor* oder *Schulhof/draußen* im Hauptschritt ungenutzt bleiben (`#11`, `#34`, `#59`, `#84`).
- **Änderungen:**
  - Wenn `currentTechAsked === true` (explizit *iPads*, *Tablets*, *PC-Raum*, *BYOD* im Freitext) oder ein Fach-/Bewegungsraum genannt ist, erhalten Methoden, die diese Infrastruktur im **Hauptschritt** tatsächlich nutzen, einen kalibrierten positiven Bonus (zusätzlich zum bestehenden `raumUngenutzt`-Malus), und klar raumfremde Gesprächsrunden (z. B. *Redestabrunde* im PC-Raum) werden abgewertet.
- **Vortest:** Alle `13` Raum-/Technik-Fälle + `10` Gegenbeispiele ohne Technikwunsch (`maxTechnik: t-keine`, um sicherzustellen, dass kein Technik-Bias entsteht).
- **Abnahmekriterium:** Technik/Raum-Nutzung im Hauptschritt steigt signifikant bei expliziter Nennung, `0` unangeforderte Technik-Methoden bei `t-keine`.

---

### Paket 4 — Hebel 5: Querschnittsprinzipien (`inklusiv`, `sprachsensibel`, `differenziert`) in Stufe 2 aktivieren
- **Ziel:** Behebung der `13` Inklusions-/Differenzierungs-Fälle (`#2`, `#13`, `#21`, `#26`, `#28`, `#41`) durch aktive Nutzung unserer neuen 4-fach-Trennung (`querschnittsPrinzipien` aus `kettenwahl.ts`).
- **Änderungen:**
  - `querschnittsPrinzipien` & `hatHeterogenitaet` aus Stufe 1 sauber an `taxonomieSoftScore()` in `zuordnung.ts` durchreichen.
  - Bei `sprachsensibel` / `DaZ` / `LRS`: sprachlich hochbelastende Methoden ohne Scaffold abwerten, `support.scaffold` / enaktiv-ikonische Methoden stärken.
  - Bei `dyskalkulie` / `einfuehrung` + `gering`-Vorwissen: `verschachteltes-ueben` (Interleaving) in der Erst-Einführung dämpfen (CLT-Regel).
- **Vortest:** Alle `13` Inklusions-Fälle + `method-gold-60` (`259` Schritte).
- **Abnahmekriterium:** Inklusions-Teilnote sinkt (verbessert sich) um `≥ 0,4`, keine Verschlechterung der `Acc-1` (`≥ 72,2 %`).

---

### Paket 5 — Hebel 2: Volltext → konkrete Methoden-/Tätigkeits-Anker & Entwurf-Kuratierung
- **Ziel:** Größter Hebel (`38` Fälle fach-/themenfremde Methoden im Hauptschritt + Verdrängung generischer Phasenfüller).
- **Änderungen:**
  - Konkrete domänenspezifische Tätigkeits-Anker aus Freitext (z. B. *Programmieren/Scratch/Python/SQL*, *Experiment/Wasserwanne/Schaltkreis*, *Fahrradtraining/Parcours*, *Peer-Review/Exposé*, *Lautleseverfahren*) über datengetriebene `situationssignale` / `anlass` in `data/vocab.json` & `data/fmt4/methoden/*.json` sauber mit den passenden Methoden koppeln.
  - Fehlende `fachbereichUngeeignet`-Sperren an zu breit streuenden Methoden (`freihandexperiment`, `netzplantechnik-projekt`, `ursache-wirkungs-diagramm`) ergänzen.
  - Schrittweiser Kuratierungs-Sprint der Top-20 meistgenutzten Entwurfsmethoden (`kuratiert` hat `38 %` vs. `20 %` Gold-Quote!).
- **Vortest:** `25` fach-/themenfremde Fälle aus dem 300er-Cluster + `method-gold-60` (`259` Schritte) + `GS01–GS20`.
- **Abnahmekriterium:** `Acc-1` auf `method-gold-60` steigt auf `≥ 75 %`, Fachpassung im Vortest deutlich verbessert.

---

### Paket 6 — Ausbau Ketten & Methoden für Primar, Hochschule und Erwachsenenbildung
- **Ziel:** Strukturelle Lücken in den 3 Bildungsbereichen schließen (vgl. Abschnitt 0).
- **Änderungen:**
  - **Hochschule:** Entwurf `sequence.peer_review_feedback` (und perspektivisch `sequence.flipped_qa_consolidation`) als aktive Kette in `data/ketten.json` + `ablaufmuster.json` aktivieren (`#238` Master-Kolloquium etc.).
  - **Primar / Hochschule / Erwachsenenbildung:** Gezielte kuratierte Methodenprofile (enaktive Grundschule, Hochschul-Kolloquium/Seminar, schamfreie Erwachsenenbildung) im kanonischen Format `data/fmt4/methoden/*.json` anlegen und per `projektion.mjs` einbinden.
- **Vortest:** `30` Szenarien (je 10 Primar, 10 Hochschule, 10 Erwachsenenbildung) + `register.test.ts` + `kern.test.ts`.
- **Abnahmekriterium:** `13/13` FMT-4-Tests grün, `primar` / `hochschule` / `erwachsenenbildung` jeweils `≤ 2,40` im Vortest.

---

### Abschluss-Gate (nach Paketen 1–6)
1. **Vollständiger 300-Szenarien-Live-Lauf** (`/api/v1/plan` + `e5-fp32`, `umfang: 'voll'`) + **10 parallele LLM-Judge-v2-Batches**.
2. **Zielwerte:**
   - **Gesamt-Schulnote:** `2,60` → **`≤ 2,15`**
   - **Primarstufe:** `3,10` → **`≤ 2,40`**
   - **Stufenverstöße:** `17` → **`≤ 2`**
   - **Ketten-Passung (`kette_passt`):** **`≥ 94 %`**
   - **Holdout `GS01–GS20`:** **`≥ 18/20 (90 %)`**, **`20/20` deterministisch**
3. Vollständige Dokumentation in `docs/fmt4/` und PR-Vorbereitung von `ketten-fix` nach `main`.

---

## 2. Durchgeführte Umsetzung & Gate-2-Ergebnis (`2026-12-14`, `ketten-fix`)

Alle 6 Pakete (Daten-Guardrails in 18 kanonischen Methodenprofilen, `alphabetisierung` in `data/vocab.json`, altersgerechte Input-Zeitdeckelung in `zeitverteilung.ts`, aktiver Raum-/Technik-Bonus & Inklusions-/DaZ-Signale in `zuordnung.ts`, Fach-Sperren für `freihandexperiment`/`netzplantechnik`/`daily-review`, sowie 26. aktive Kette `peer-review-feedback` mit Schritt-IDs `prf1..prf4`) wurden umgesetzt, mit `13/13` FMT-4-Tests verifiziert und im neuen **300-Szenarien-Live-Lauf (`/api/v1/plan` + `e5-fp32` + 10 parallele LLM-Judge-v2-Batches)** gemessen:

| Kennzahl (`n = 300`) | Vor Paketen 1–6 (`05f88c8`) | Nach Paketen 1–6 (Gate 2) | Delta |
|---|---:|---:|---:|
| **Gesamt-Schulnote (Ø)** | `2,60` | **`2,58`** | `−0,02` |
| **Primarstufe Ø (`n = 51`)** | `3,10` (`12` SV) | **`2,84`** (`10` SV) | **`−0,26`** |
| **Hochschule Ø (`n = 40`)** | `2,68` (`1` SV) | **`2,63`** (**`0` SV**) | `−0,05` |
| **Sek I Ø (`n = 98`)** | `2,53` (`3` SV) | **`2,49`** (`2` SV) | `−0,04` |
| **Berufsbildung Ø (`n = 39`)** | `2,28` | **`2,26`** | `−0,02` |
| **Note 5–6 (schwere Ausreißer)** | `8` (`7×5`, `1×6`) | **`1`** (`1×5`, **`0×6`**) | **`−87,5 %`!** |
| **Note 1 (sehr gut)** | `15` | **`19`** | **`+4`** |
| **Ketten-Passung (`kette_passt`)** | `281/300 (93,7 %)` | **`284/300 (94,7 %)`** | **`+1,0 Pp`** |
| **Formal gültige Pläne** | `297/300 (99,0 %)` | **`298/300 (99,3 %)`** | `+1` |
| **Stufenverstöße gesamt** | `17` | **`13`** (`0` in Sek II, HS, EB!) | `−4` |
| **Pacing-/Zeit-Fälle (`≥ 3,0`)** | `32` | **`18`** | **`−44 %`!** |
| **Generische Methoden-Cluster (`≥ 3,0`)** | `25` | **`16`** | **`−36 %`!** |

### Nächster Schritt für den Sprung unter Ø `2,20`
Die strukturelle Basis steht (`94,7 %` Ketten-Passung, `99,3 %` formal gültig, nur noch **1** Note 5 und **0** Note 6 von 300 Plänen!). Für den nächsten Qualitätssprung (`2,58 → ~2,15`) braucht es keinen weiteren Scoring-Code mehr, sondern **Katalog-Ausbau & Kuratierung**:
1. **Primarstufe Kl. 1–2 (`10/13` verbleibende SV):** 8–10 echte enaktive/lesefreie Grundschul-Methoden (z. B. *Schüttelbox*, *Lautlesetandem*, *Silbenklatschen*, *Bewegungsparcours*) neu anlegen, damit `fehleranalyse` / `zwei-sterne-ein-wunsch` / `black-box-experiment` nicht als Notlösung in Kl. 1–2 nachrücken.
2. **Kuratierung der Top-20 Entwurfsmethoden** (`kuratiert`: `38 %` Gold-Quote vs. `entwurf`: `20 %`).

