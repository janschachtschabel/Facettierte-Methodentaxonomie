# FMT 4.1 – Katalog- und Kettenlücken nach Bildungsbereichen (Gesamtübersicht & Schließungsstatus)

**Datum:** 2026-12-14  
**Branch:** `ketten-fix`  
**Datenbasis:** 300-Szenarien-Benchmark (`apps/server/test/qualitaet300/faelle.json`), Gold-Datensatz Stufe 1 ([process-gold-300-v1.0.json](../../evaluation/process-planning/gold/process-gold-300-v1.0.json)), Gold-Datensatz Stufe 2 ([method-gold-60-v1.0.json](../../evaluation/method-selection/gold/method-gold-60-v1.0.json)), Live-LLM-Judge-v2-Läufe (`n = 300` + `51` Primar-Fokuslauf) und Holdout `GS01–GS20`.  
**Zweck:** Vollständige Entwickler-Übergabe aller identifizierten **Ketten-, Ablaufmuster-, Methoden- und Guardrail-Lücken**, gegliedert nach allen **6 Bildungsbereichen** — einschließlich der bereits auf `ketten-fix` geschlossenen Lücken sowie der noch offenen Kandidaten für den nächsten Ausbauschritt.

---

## 1. Gesamtbilanz (`main` → `ketten-fix`)

| Dimension | Ausgangsstand (`main`) | Stand `ketten-fix` | Veränderung |
|---|---:|---:|---|
| **Aktive Ablaufketten (`data/ketten.json`)** | `21` | **`26`** | **`+5` aktiviert** (`text-medienanalyse`, `diagnostizieren-foerdern`, `spielbasiert`, `design-zyklus`, `peer-review-feedback`) |
| **Ablaufmuster gesamt (`data/fmt4/ablaufmuster.json`)** | `29` (`21` aktiv, `8` Entwürfe) | **`33`** (`26` aktiv, `7` Entwürfe) | **`+4` neue Muster** (`peer-review-feedback` aktiv; `exam_preparation`, `flipped_qa_consolidation`, `sel_regulation_training` als Entwurf) |
| **Methodenbausteine (`data/fmt4/methoden/`)** | `346` | **`363`** | **`+17` neue kanonische Profile** (`provenienz.neu_4_1`: Batch 1 `10`, Batch 2 `6`, Batch 3 `1` `poe-hoersaalexperiment`) |
| **Gehärtete Bestandsprofile (Guardrails)** | `0` neue Sperren | **`24` Profile + `vocab.json`** | `20` Alters-/Stufen-/Schamfrei-Guardrails + `4` Raum-/Barriere-/Literacy-Guardrails + `gefahrstoff`/`hoerbeeintraechtigung`-Muster erweitert |
| **Stufe-1-Holdout (`GS01–GS20`, ungesehen)** | `15/20 (75,0 %)` | **`18/20 (90,0 %)`** | **`+15,0 Pp`** (`19/20 = 95 %` didaktisch, `20/20` deterministisch) |
| **Stufe-1-Bootstrap-Lift (`n = 293`)** | `42,3 %` Exact | **`72,7 %` CV / `69,9 %` Live** | **`+46,4 Pp` Exact** (`95 %-KI [+39,9; +53,2] Pp`) |
| **300er-Live-Judge-v2 (`n = 300`, `e5-fp32`)** | `2,60` (`17` SV, `8` Note 5–6) | **`2,55`** (**`3` SV, `1` Note 5–6, `0×` Note 6**) | Primar `3,10 → 2,58` (`−0,52`, SV `12 → 2`), Inklusion `2,59 → 2,47`, Umsetzbarkeit `2,40 → 2,31`, Note 1–2: **`55,7 %`** |
| **FMT-4-Register- & Kerntests** | `13/13` | **`13/13`** | `dist-data/` konsistent (`363 blocks`, `77 SKOS schemes`) |

---

## 2. Übergreifende Ketten- & Ablaufmusterlücken (Status-Übersicht)

Aus der vollständigen 300-Szenarien-Gold-Annotation (`UEBERGABE-KETTENWAHL-300.md`) ergaben sich **8 konkrete Ablaufmusterlücken**:

| # | Ablaufmuster (`ablaufmuster.json`) | Kette (`ketten.json`) | Primäre Bildungsbereiche | Betroffene Szenario-IDs | Status |
|---|---|---|---|---|---|
| 1 | `sequence.text_media_analysis` | `text-medienanalyse` | Sek I, Sek II, Hochschule | `#47, #129, #155, #161, #227, #235, #254` | **Geschlossen (aktiv)** |
| 2 | `sequence.diagnostic_support` | `diagnostizieren-foerdern` | Primar, Sek I, Sek II, Berufsbildung | `#27, #51, #147, #178, #179, #300` | **Geschlossen (aktiv)** |
| 3 | `sequence.play_based` | `spielbasiert` | Primarstufe | `#5, #16` | **Geschlossen (aktiv)** |
| 4 | `sequence.design_cycle` | `design-zyklus` | Sek I, Sek II, Berufsbildung, Hochschule | `#115, #253` | **Geschlossen (aktiv)** |
| 5 | `sequence.peer_review_feedback` | `peer-review-feedback` (`prf1..prf4`) | Hochschule, Sek II | `#238` (+ Schreib-/Exposé-Kolloquien) | **Geschlossen (aktiv)** |
| 6 | `sequence.exam_preparation` | *(noch kein aktiver Ketten-Eintrag)* | Sek I, Sek II, Berufsbildung | `#10` (+ Nähe `#147, #179`) | **Entwurf angelegt** |
| 7 | `sequence.flipped_qa_consolidation` | *(noch kein aktiver Ketten-Eintrag)* | Hochschule, Sek II, EB | `#256` (+ Flipped-Classroom-Seminare) | **Entwurf angelegt** |
| 8 | `sequence.sel_regulation_training` | *(noch kein aktiver Ketten-Eintrag)* | Primar, Sek I, Förderschule | `#287` (+ sozial-emotionales Training) | **Entwurf angelegt** |

Zusätzlich wurde in der bestehenden Kette `simulation` (`data/ketten.json`) die Schrittempfehlung gezielt erweitert:
- `si2` (*Rollen einarbeiten*): verknüpft mit `rollenskript-leitfaden`
- `si4` (*Auswerten*): verknüpft mit `debriefing-deroling`

*(Hinweis: 4 weitere frühere Entwürfe aus FMT 4.0 — `sequence.self_regulated_learning`, `sequence.experiential_cycle`, `sequence.observe_interpret_respond`, `sequence.mastery_loop` — bleiben unverändert als Entwürfe erhalten.)*

---

## 3. Ketten- und Methodenlücken nach Bildungsbereichen

### 3.1 Primarstufe (Klasse 1–4)

**Ausgangsbefund (`n = 51` im 300er-Korpus):**  
Größte Problemzone im Baseline-Lauf (`Ø 3,10`, `12` von `17` Stufenverstößen). Ursache war ein doppeltes Defizit: (1) fehlende Alters-/Stufen-Sperren an Sekundar- und Hochschulmethoden (`referat`, `mystery-methode`, `ursache-wirkungs-diagramm`, `fishbowl`, `kriteriales-rubric`, `text-exzerpieren`, `scamper`, `morphologischer-kasten` etc.) und (2) ein struktureller Mangel an echten enaktiven, handelnden und lesefreien Grundschul-Methoden für Klasse 1–2, wodurch Notlösungen wie `fehleranalyse` oder `zwei-sterne-ein-wunsch` nachrückten.

#### Geschlossene Lücken (auf `ketten-fix` umgesetzt)
- **Ketten & Pacing:**
  - `spielbasiert` (`sequence.play_based`) aktiviert (`#5, #16`).
  - `diagnostizieren-foerdern` (`sequence.diagnostic_support`) aktiviert (`#27, #51`).
  - Altersabhängige Input-Zeitdeckelung in `packages/fmt-core/src/zeitverteilung.ts`: Primar Kl. 1–2 max. `10 Min.`, Kl. 3–4 max. `12 Min.`, Mindestanteil für aktive Übungsphasen (`#1, #13, #15, #19`).
  - Querschnitts-Signale (`inklusiv`, `sprachsensibel`/DaZ, Dyskalkulie/LRS) in `zuordnung.ts` aktiviert; Dämpfung von `verschachteltes-ueben` bei Erst-Einführung mit geringem Vorwissen (`#2, #13, #21, #26, #28, #41`).
- **8 neue kanonische Primar-Methoden (`Batch 1`, `provenienz.neu_4_1`):**
  1. `materialarbeit-enaktiv` (*Handlungsorientierte Materialarbeit – Legematerial & Anschauung*, `mathe-informatik`, Kl. 1–4, enaktiv/lesefrei, `#1, #12, #16, #26, #32, #42, #46, #50, #51`)
  2. `silben-rhythmus-klatschen` (*Silbenklatschen, Lautgebärden und rhythmisches Sprechen*, `sprachen`, Kl. 1–2, `#43`)
  3. `lautlesetandem` (*Lautlesetandem / Lesetandem mit Lesepartner*, `sprachen`, Kl. 1–4, `#13`)
  4. `bildkarten-zuordnung` (*Bildkarten- und Symbolzuordnung (ohne Lesehürde)*, `uebergreifend`, Kl. 1–4 / DaZ, `#2, #33, #36`)
  5. `forscherkiste-primar` (*Angeleitete Forscherkiste und Grundschul-Beobachtung*, `nawi-technik`, Kl. 1–4, `#3, #21, #24, #30, #34`)
  6. `bewegungsparcours-primar` (*Lern- und Bewegungsparcours (Motorik & Verkehrserziehung)*, `sport`, Kl. 1–4)
  7. `daumen-feedback-primar` (*Daumen- und Ampelfeedback (mündlich-bildhaft)*, `uebergreifend`, Kl. 1–4, lesefrei)
  8. `musik-bewegung-hoeren` (*Hören, Mitmachen und Bewegen zur Musik*, `aesthetik`, Kl. 1–4)
- **20 gehärtete Bestandsprofile (`Paket 1` + `Batch 2`):**
  - `not_recommended: primar` + `grade_min`: `referat` (`>=5`), `mystery-methode` (`>=5`), `kriteriales-rubric` (`>=5`), `text-exzerpieren` (`>=6`), `ursache-wirkungs-diagramm` (`>=6`), `fishbowl` (`>=5`), `netzplantechnik-projekt` (`>=10`), `elevator-pitch` (`>=8`), `unangeleitete-gruppenarbeit` (`>=6`), `scamper` (`>=5`), `kooperatives-skript` (`>=5`), `morphologischer-kasten` (`>=6`), `relevanzbaum` (`not_recommended: primar`), `thinking-at-the-edge` (`not_recommended: primar`).
  - `grade_min: 3` (Schutz für Anfangsunterricht Kl. 1–2): `tafelabschrift-abschreiben`, `selbstevaluation-bogen`, `deduktives-erlaeutern`, `multiple-choice-test`, `reziprokes-lesen`, `zwei-sterne-ein-wunsch`, `fehleranalyse`.
- **Gemessener Effekt:** Primar-Note im Gate-2-Lauf `3,10 → 2,84`; im 51er-Primar-Retest nach Batch 1 `51/51` formal gültig, `#13` auf Note `1,5` und `#12` auf Note `2,2` verbessert.

#### Offene Kandidaten (Folgeausbau)
- **Bilderbuchkino / Erzählschiene (Kamishibai)** für literarische Rezeption in Kl. 1–2 (`rezeption`).
- **Stationenlernen Grundschule (visuell-symbolisch)** für heterogene jahrgangsgemischte Klassen (Kl. 1/2).
- **Aktivierung von `sequence.sel_regulation_training`** für Grundschul-Sozialtraining (Klassenrat/Stopp-Regel).

---

### 3.2 Sekundarstufe I & Förderschule (Klasse 5–10)

**Ausgangsbefund (`n = 98` im 300er-Korpus):**  
Grundsolide Basis (`2,53 → 2,49`), aber klare Spezial-Lücken bei (1) Informatik/PC-Raum (analoge Gesprächsmethoden oder Aufstellungen verdrängten echtes Programmieren, `#59, #84`), (2) Inklusion/Hörbeeinträchtigung (`vortrag-prompts` trotz Hörbeeinträchtigung `#289`), (3) Sachtext-/Medienanalyse und (4) sozial-emotionalem Regulationstraining (`#287`).

#### Geschlossene Lücken (auf `ketten-fix` umgesetzt)
- **Ketten:**
  - `text-medienanalyse` aktiviert (`#129, #155, #161` u. a.).
  - `diagnostizieren-foerdern` aktiviert (`#147, #178, #179`).
  - `design-zyklus` aktiviert (`#115`).
  - `sequence.exam_preparation` und `sequence.sel_regulation_training` (`#287`) als Entwürfe angelegt.
- **Neue Methoden (`Batch 2`):**
  - `live-coding-uebung` (*Geführtes Live-Coding und Programmierübung am Rechner*, PRIMM-Struktur, `computerraum`/`t-einzeln`, ab Kl. 5, `#59, #84, #288`).
  - `rollenskript-leitfaden` & `debriefing-deroling` (ab Kl. 6, auch für Sek-I-Simulationen/Planspiele nutzbar).
- **Guardrails & Raum-Logik:**
  - `vortrag-prompts`: Ausschluss bei `hoerbeeintraechtigung` (`#289`).
  - `soziometrie-aufstellung`: Ausschluss bei `rechnerraum` (`#84`) und `gefahrstoff`.
  - Aktiver Raum-/Technik-Bonus in `zuordnung.ts` (Paket 3): explizit genannte iPads/PC-Räume/Labore werden im Hauptschritt aktiv bevorzugt.
  - `netzplantechnik-projekt`: `not_recommended: ['primar', 'sek1']`, `grade_min: 10`.

#### Offene Kandidaten (Folgeausbau)
- **Aktivierung von `sequence.sel_regulation_training`** (Förderschule ESE / Trainingsraum, `#287`) mit 2–3 spezifischen Emotions-/Koregulations-Bausteinen (*Emotionsbarometer*, *Stopp-Ampel-Rollentraining*).
- **Aktivierung von `sequence.exam_preparation`** (`#10`, Klassenarbeitsvorbereitung).
- **Differenzierte Erklärvideo-/Tablet-Produktion** (kleinschrittige Medienproduktion für Sek I mit iPads).

---

### 3.3 Sekundarstufe II (Gymnasiale Oberstufe, Klasse 11–13)

**Ausgangsbefund (`n = 52` im 300er-Korpus):**  
Starke Grundabdeckung durch klassische Diskurs-, Quellen- und Analysemethoden; die größten Lücken lagen auf Kettenebene (fehlende Text-/Medienanalyse und Design-Zyklus) sowie bei praktischer Informatik und Gestaltungs-/Atelier-Kritik.

#### Geschlossene Lücken (auf `ketten-fix` umgesetzt)
- **Ketten:**
  - `text-medienanalyse` aktiviert (Sachtext-, Rede-, Karikatur- und Medienanalyse).
  - `diagnostizieren-foerdern` aktiviert (Klausurrückgabe mit kriteriengeleiteter Fehlerüberarbeitung).
  - `peer-review-feedback` aktiviert (Facharbeit / Essay-Peer-Review).
  - `design-zyklus` aktiviert (Technik/Informatik/Kunst-Prototyping).
- **Neue Methoden (`Batch 1 + 2`):**
  - `live-coding-uebung` (Informatik Oberstufe: Python, SQL, Algorithmen).
  - `studio-pinup-kritik` (Kunst/Design-Leistungskurs, ab Kl. 10).
  - `debriefing-deroling` & `rollenskript-leitfaden` (Politik/WiPo-Planspiele, Model UN, Verhandlungssimulationen).

#### Offene Kandidaten (Folgeausbau)
- **Geographisches / biologisches Feldprotokoll & Kartierung** (Exkursions- und Freilandmethoden für Geographie/Biologie Sek II & Hochschule).
- **Klausur-Diagnose & Fehlerkorrektur-Schleife** (Verknüpfung mit `sequence.exam_preparation`).

---

### 3.4 Berufsbildung (Berufsschule, duale Ausbildung, Fachschule)

**Ausgangsbefund (`n = 39` im 300er-Korpus):**  
Bereits stärkster Bereich im Benchmark (`2,28 → 2,26`), aber mit drei sehr konkreten Schwachstellen: (1) In `simulation`-Szenarien (z. B. Kundengespräch/Reklamation im 1. Lehrjahr, `#187, #191`) rutschten abstrakte/unpassende Methoden (`relevanzbaum`, `thinking-at-the-edge`) in Vorbereitung (`si2`) und Auswertung (`si4`), (2) in Werkstatt-/Gefahrstoff-Szenarien (`#219`) erschien `soziometrie-aufstellung` als Einstieg, und (3) bei heterogenen Sprachständen fehlte eine visuell-demonstrative Sicherheitsunterweisung.

#### Geschlossene Lücken (auf `ketten-fix` umgesetzt)
- **Ketten & Verknüpfung:**
  - `simulation` (`data/ketten.json`): `si2` verknüpft mit `rollenskript-leitfaden`, `si4` verknüpft mit `debriefing-deroling`.
  - Stufe-1-Kettenwahl: `bildungsstufe=berufsbildung` trennt `vollstaendige-handlung` sauber von `fertigkeit-bewegung` (Sport).
- **Neue Methoden (`Batch 1 + 2`):**
  - `rollenskript-leitfaden` (*Rollenskript und Gesprächsleitfaden erarbeiten*, mit Satzstartern für 1. Lehrjahr & DaZ, `#187, #191`).
  - `debriefing-deroling` (*Strukturiertes Debriefing und Deroling*, Transfer in Berufsalltag, `#187, #191`).
  - `praxisunterweisung-visuell` (*Visuell-demonstrative Sicherheits- und Praxisunterweisung*, Piktogramme + Vormachen/Nachmachen, `#186, #189, #212` u. a.).
  - `praxistraining-schamfrei` (*Schamfreies Alltags- und Praxistraining im geschützten Tandem*).
  - `live-coding-uebung` (Fachinformatiker / IT-Berufe).
- **Guardrails:**
  - `soziometrie-aufstellung`: Ausschluss bei `gefahrstoff` (`#219`) und `rechnerraum`.
  - `relevanzbaum` & `thinking-at-the-edge`: Ausschluss bei `schrift-gering` (+ `not_recommended: primar`).

#### Offene Kandidaten (Folgeausbau)
- **Kundenauftrag-Checkliste / Leittext-Kurzform** für 45–60-Minuten-Berufsschulblöcke (kompaktere Variante neben dem großen `leittextmethode`-Block).
- **Werkstück-Qualitätsprüfung (Soll-Ist-Abgleich)** für Schritt `vh5/vh6` (*Kontrollieren/Bewerten*) in `vollstaendige-handlung`.

---

### 3.5 Hochschule (Vorlesung, Seminar, Studio, Kolloquium)

**Ausgangsbefund (`n = 40` im 300er-Korpus):**  
Note `2,68 → 2,63` (`0` Stufenverstöße nach Gate 2). Hauptlücken waren: (1) fehlende Kette für Master-Kolloquien / Exposé-Peer-Review (`#238`), (2) fehlende Studio-/Entwurfs-Zwischenkritik für Architektur/Design (`#241`), (3) verschulte Methoden (`daily-review`, `abrufquiz`, `38 Min. Vortrag`) in Seminaren, (4) fehlende Flipped-Q&A-Kette (`#256`), und (5) Großvorlesungs-Experimente (`#237`, Hörsaal >100 Studierende).

#### Geschlossene Lücken (auf `ketten-fix` umgesetzt)
- **Ketten:**
  - `peer-review-feedback` (`sequence.peer_review_feedback`, Schritte `prf1..prf4`) als 26. Kette aktiviert (`#238`).
  - `text-medienanalyse` und `design-zyklus` (`#253`) aktiviert.
  - `sequence.flipped_qa_consolidation` (`#256`) als Entwurf angelegt.
- **Neue Methoden (`Batch 1 + 2`):**
  - `expose-peer-review` (*Strukturiertes Exposé- und Entwurfs-Peer-Review (Kolloquium)*, `prf2`/`prf3`, `#238`).
  - `studio-pinup-kritik` (*Studio-Zwischenkritik / Pin-Up mit Kriterien-Feedback*, Architektur/Design/Kunst, `#241`).
  - `debriefing-deroling` (juristische Moot Courts, klinische Gesprächssimulationen, Verhandlungsspiele).
  - `live-coding-uebung` (Informatik-/Data-Science-Übungen).
  - `agile-retrospektive` (Projektseminare & Forschungsgruppen).
- **Guardrails:**
  - `daily-review` aus `hochschule` / `erwachsenenbildung` zurückgedrängt (Paket 5).

#### Offene Kandidaten (Folgeausbau)
- **Aktivierung von `sequence.flipped_qa_consolidation`** (`#256`, synchrone Vertiefung nach asynchronem Video/Reading-Input).
- **POE-Hörsaalexperiment (Predict–Observe–Explain mit Live-Voting)** für naturwissenschaftliche Großvorlesungen (`#237`, >100 Teilnehmende, aktuell `valid=false` wegen Gruppen-/Labor-Konflikt).
- **Blockseminar- & Mehrtages-Skalierung** (Verknüpfung von 2–3 Kernketten bei `block_multiday`-Szenarien wie `#225, #264`).
- **Trennung Hilfsmittel vs. Methode:** `beobachtungsbogen` (aktuell gelegentlich als eigener Schritt in `prf3` gewählt, `#238`) sauber als Begleit-Instrument bzw. `eintragsart: hilfe` abgrenzen, damit in `prf3` stets eine interaktive Feedback-Methode (z. B. `expose-peer-review`) gewinnt.

---

### 3.6 Erwachsenenbildung (VHS, Alphabetisierung/Grundbildung, betriebliche Weiterbildung, Coaching)

**Ausgangsbefund (`n = 20` im 300er-Korpus):**  
Note `2,55`. Vier klare Lücken traten auf: (1) schamfreie Grundbildung/Alphabetisierung ohne Lese-/Vortragshürde (`#270, #274`), (2) visuell-demonstrative Sicherheits- und Praxisunterweisungen für sprachlich heterogene Belegschaften (`#275`), (3) moderierte Team-Retrospektiven statt frontaler Vorträge im Coaching (`#280`), und (4) praxisnahes Rollenbriefing & Deroling in Kommunikationstrainings (`#284`).

#### Geschlossene Lücken (auf `ketten-fix` umgesetzt)
- **Vokabular & Extraktion:**
  - `alphabetisierung` als reguläres Erkennungssignal in `data/vocab.json` und `zuordnung.ts` (`ohneSchrift` / `schrift-gering`) verankert.
- **Neue Methoden (`Batch 1 + 2`):**
  - `praxistraining-schamfrei` (*Schamfreies Alltags- und Praxistraining im geschützten Tandem*, lesefrei, `#270, #272, #276, #277, #283`).
  - `praxisunterweisung-visuell` (*Visuell-demonstrative Sicherheits- und Praxisunterweisung*, Piktogramme, bis 60 TN, `#282` u. a.).
  - `agile-retrospektive` (*Moderierte Team-Retrospektive – Start–Stop–Continue / Sailboat*, Präsenz/Online/Hybrid, `#280`).
  - `rollenskript-leitfaden` & `debriefing-deroling` (Kommunikations-, Führungs- und Deeskalationstrainings, `#284`).
- **Guardrails:**
  - `referat`: Ausschluss bei `sensibel` und `schrift-gering` (`#274`).
  - `survey-feedback`, `relevanzbaum`, `thinking-at-the-edge`: Ausschluss bei `schrift-gering`.

#### Offene Kandidaten (Folgeausbau)
- **Kollegiale Fallberatung (6-Schritte-Struktur)** als dediziertes kanonisches Profil mit Online-/Präsenz-Support für Führungskräfte- und Team-Coaching.
- **Aktivierung von `sequence.flipped_qa_consolidation`** für berufsbegleitende Blended-Learning-Kurse (IHK/VHS).
- **Transfer-Vereinbarung / 72-Stunden-Umsetzungsplan** als kompakter Abschlussbaustein (`er4`) speziell für betriebliche Trainings.

---

## 4. Verifikation & Finales 300er-Ergebnis (`363` Bausteine, Stand `ketten-fix`)

Nach Einbau aller **17 neuen kanonischen Profile** (`Batch 1–3`, inkl. `poe-hoersaalexperiment`), aller **24 Guardrails**, der **`vocab.json`-Signalerweiterungen** (`gefahrstoff`: `säure|lauge|titration|chemielabor`; `hoerbeeintraechtigung`: `förderschule hören|gebärden`) sowie der **4 Scope-Bereinigungen** (aus dem ersten Delta-Judge-Durchlauf) wurden Build, FMT-4-Tests, Holdout `GS01–GS20` und die **300-Szenarien-Delta-Judge-v2-Gesamtbewertung** (`e5-fp32`) abgeschlossen:

| Kennzahl (`n = 300`, `e5-fp32`, Judge v2) | Baseline (`05f88c8`) | Gate 2 (`7b9ff8c`, 346 Bl.) | **Aktuell (`363` Bl., nach Scope-Fix)** | Gesamt-Delta |
|---|---:|---:|---:|---:|
| **Gesamt-Schulnote (Ø)** | `2,60` | `2,58` | **`2,55`** | **`−0,05`** |
| **Passung / Struktur / Umsetzbarkeit / Inklusion** | `2,64 / 2,41 / 2,40 / 2,59` | `2,65 / 2,44 / 2,38 / 2,56` | **`2,64 / 2,47 / 2,31 / 2,47`** | Umsetzb. `−0,09`, Inkl. **`−0,12`** |
| **Primarstufe Ø (`n = 51`)** | `3,10` (`12` SV) | `2,84` (`10` SV) | **`2,58` (`2` SV)** | **`−0,52`** (`−83 %` SV) |
| **Sek I Ø (`n = 98`)** | `2,53` (`3` SV) | `2,49` (`2` SV) | **`2,48` (`1` SV)** | `−0,05` |
| **Sek II Ø (`n = 51`)** | — | `2,66` (`0` SV) | **`2,66` (`0` SV)** | stabil (`0` SV) |
| **Berufsbildung Ø (`n = 39`)** | `2,28` | `2,26` (`1` SV) | **`2,24` (`0` SV)** | `−0,04` (`0` SV) |
| **Hochschule Ø (`n = 40`)** | `2,68` (`1` SV) | `2,63` (`0` SV) | `2,71` (`0` SV) | `0` SV |
| **Erwachsenenbildung Ø (`n = 20`)** | `2,55` (`1` SV) | `2,78` (`0` SV) | `2,86` (`0` SV) | `0` SV |
| **Stufenverstöße gesamt** | `17` | `13` | **`3`** | **`−82,4 %`** |
| **Anteil Note 1–2 („gut/sehr gut“)** | — | `159/300 (53,0 %)` | **`167/300 (55,7 %)`** | **`+2,7 Pp`** |
| **Ausreißer Note 5–6** | `8` | `1` (`0×` Note 6) | **`1`** (**`0×` Note 6**) | **`−87,5 %`** |
| **Ketten-Passung (`kette_passt`)** | `281/300 (93,7 %)` | `284/300 (94,7 %)` | **`282/300 (94,0 %)`** | `+0,3 Pp` |
| **Holdout `GS01–GS20` / FMT-4-Tests** | `15/20` | `18/20` / `13/13` | **`18/20 (90 %)` / `13/13`** | **`0` Regressionen** |

- **Top-Einzelverbesserungen durch die neuen Methoden & Signale:** `#289` Förderschule Hören (`4,3 → 2,3`, `−2,0`), `#33` Primar (`3,5 → 1,6`, `−1,9`), `#12` Primar (`3,7 → 2,2`, `−1,5`), `#219` Chemie-Laboranten (`3,3 → 1,9`, `−1,4`), `#13` Primar (`2,8 → 1,5`, `−1,3`), `#270` Erwachsenenbildung (`3,5 → 2,2`, `−1,3`).
- **Warum Scope-Disziplin entscheidend war:** Der erste Delta-Judge-Lauf deckte 4 Streuungs-Lecks auf (`praxisunterweisung-visuell` und `poe-hoersaalexperiment` mit zu breitem `uebergreifend`, `live-coding-uebung` ohne `schrift-gering`-Sperre, Primar-Methoden ohne `sek1`-Sperre). Durch die sofortige Eingrenzung fielen alle 15 Fehlzuordnungen weg und die Stufenverstöße sanken von `13` auf **`3`**.

---

## 4b. Vollständige Neuvermessung (`ketten-fix-v2-sprint`, `5ce1a8d`, `364` Bausteine, `29` aktive Ketten)

Komplett frischer End-to-End-300-Szenarien-Volllauf (`/api/v1/plan` + `e5-fp32`, `10` parallele LLM-Judge-v2-Batches à `30` Szenarien, `wiederkehrSpaeter` sauber getrennt vom Stundenbudget):

| Kennzahl (`n = 300`, frischer Volllauf) | Baseline (`05f88c8`) | Gate 2 (`7b9ff8c`, 346 Bl.) | **`ketten-fix-v2-sprint` (`5ce1a8d`, 364 Bl., 29 Ketten)** |
|---|---:|---:|---:|
| **Gesamt-Schulnote (Ø)** | `2,60` | `2,58` | **`2,57`** |
| **Umsetzbarkeit / Inklusion / Struktur / Passung** | `2,40 / 2,59 / 2,41 / 2,64` | `2,38 / 2,56 / 2,44 / 2,65` | **`2,26` / `2,52` / `2,56` / `2,69`** |
| **Formale Gültigkeit (`pruefung.gueltig`)** | — | `298/300 (99,3 %)` | **`299/300 (99,7 %)`** |
| **Ketten-Passung (`kette_passt`)** | `281/300 (93,7 %)` | `284/300 (94,7 %)` | **`285/300 (95,0 %)`** |
| **Ausreißer Note 5–6** | `8` | `1` (`0×` Note 6) | **`0` (`0×` Note 5, `0×` Note 6!)** |
| **Stufenverstöße gesamt** | `17` | `13` | **`4`** (`0` in BS, HS, Sek II, EB) |
| **Primarstufe Ø (`n = 51`)** | `3,10` (`12` SV) | `2,84` (`10` SV) | **`2,54` (`2` SV, `−0,56`)** |
| **Berufsbildung (`n = 39`) / Sek I (`n = 98`)** | `2,28` / `2,53` | `2,26` / `2,49` | **`2,36` (`0` SV)** / **`2,58` (`2` SV)** |
| **Hochschule (`n = 40`) / Sek II (`n = 51`) / EB (`n = 20`)** | `2,68` / — / `2,55` | `2,63` / `2,66` / `2,78` | **`2,63` (`0` SV)** / **`2,63` (`0` SV)** / **`2,81` (`0` SV)** |
| **Top-Fächer / Ästhetik** | — | — | `mathe-informatik` **`2,28`**, `sport` **`2,42`**, `beruf-praxis` **`2,43`**, `aesthetik` **`2,62`** (`0` SV) |
| **Holdout `GS01–GS20` / FMT-4-Tests** | `15/20` | `18/20` / `13/13` | **`18/20 (90,0 %)`** (`20/20` det.) / **`13/13`** |

---

## 5. Übergabe-Hinweise für die Weiterentwicklung

1. **Verbindliche FMT-4.1-Checkliste für jede neue Methode (`data/fmt4/methoden/<id>.json`):**
   - `provenienz.neu_4_1` setzen (automatisch erkannt von `packages/fmt-core/test/neuaufnahmen.ts`).
   - Alle **5 `decision.authority`-Bereiche** (`organisation`, `lernweg`, `inhalt`, `sozial`, `bewertung`) angeben (streng geprüft in `suchkern/aus-baustein.ts`).
   - `delivery.place` (`praesenz`, ggf. `distanz`/`hybrid`) realistisch pflegen — fehlendes `distanz` sperrt Methoden sonst hart in Online-Szenarien!
   - `learning_state.requires` (`vorbedingung`) nur setzen, wenn zwingend erforderlich, da fehlende Vorgänger-Nachbedingungen im Ranking stark abwerten.
   - Passenden Eintrag in `data/entwurf/schrittpassung.json` (`klasse`, `kern`, `neben`, `aufgabentyp`) ergänzen.
   - Danach zwingend ausführen: `node scripts/fmt4/projektion.mjs` → `npm run build:data` → `npx vitest run packages/fmt-core/test/fmt4/register.test.ts packages/fmt-core/test/fmt4/kern.test.ts` (`13/13` grün).
2. **Priorisierte nächste Ausbauschritte:**
   - **P1:** Die 3 vorbereiteten Ketten-Entwürfe (`exam_preparation`, `flipped_qa_consolidation`, `sel_regulation_training`) aktivieren und an `kettenwahl.ts` anbinden.
   - **P2:** `beobachtungsbogen` als Hilfsmittel statt Hauptphasen-Methode abgrenzen + **POE-Hörsaalexperiment** (`#237`) ergänzen.
   - **P3:** Kuratierungs-Sprint der 16 neuen `neu_4_1`-Profile (Übergang `status: entwurf → aktiv` / `review: kuratiert`), sobald die fachdidaktische Review durch das Kernteam erfolgt ist — das entfernt zugleich den `1,2`-Entwurfsmalus im Ranking.
