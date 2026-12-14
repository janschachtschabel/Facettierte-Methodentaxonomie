# FMT 4.1 – Vollständiger Entwicklungsweg & Entwickler-Übergabe (Golddaten-Kalibrierung → Katalogschließung → Note-1-Architektur)

**Stand:** 2026-12-14  
**Branches:**
- **`ketten-fix`** (`48d7787`): Stabiler Meilenstein (`26` aktive Ketten, `363` Bausteine, `2,55` Delta-Judge, `18/20` Holdout)
- **`ketten-fix-v2-sprint`** *(aktueller Stand, `619a37f`)*: Vollständiger Weiterbau (`29` aktive Ketten, `364` Bausteine aktiv/kuratiert, lokaler deutscher ONNX-Cross-Encoder `jina-reranker-v2` + E5-Semantik-Union + 9 Kernprodukt-Anker + Zielgruppen-/Phasen-E50 + Anti-Doppel-Input & `> 120 Min.` 2-Block-Split + 6 generische Ausreißer-Muster bereinigt; **300er-Live-Lauf LLM-free v2: `2,37` Ø, `67,3 %` Note 1–2, `299/300` valide, `2/300` SV, `0` Doppel-Vorträge**)

**Zweck dieses Dokuments:** Nachvollziehbare, chronologische Gesamtdokumentation aller Entwicklungsphasen — von der isolierten Golddaten-Vermessung der Kettenwahl (Stufe 1) über die 65-Facetten-Kalibrierung der Methodenwahl (Stufe 2) und die Katalogschließung nach Bildungsbereichen bis zur vollständigen Umsetzung, Vermessung (`2,57 → 2,37` auf 300 Szenarien, 100 % LLM-free) und generischen Ausreißer-Bereinigung (`3,73 → 2,83`).

---

## Gesamtfortschritt über alle Phasen (Kennzahlen-Übersicht)

| Kennzahl | Ausgangsstand `main` (`937aff5`) | Nach Phase 1+2 (`ketten-fix`) | Nach Phase 3 (`8de4964`, `364` Bl.) | **Live LLM-free v2 (`ketten-fix-v2-sprint`, `n = 300`)** | **Ziel-Korridor (+ Cloud-LLM, `n = 20`)** |
|---|---:|---:|---:|---:|---:|
| **Stufe 1: Ungesehener Holdout `GS01–GS20`** | `15/20 (75,0 %)` | `18/20 (90,0 %)` | `18/20 (90,0 %)` | **`18/20 (90,0 %)`** (`20/20` det.) | — |
| **Aktive Ketten / Bausteine** | `21` / `346` | `25` / `346` | `29` / `364` | **`29` / `364`** | `29` / `364` |
| **300er-Live: Formale Gültigkeit** | — | `298/300 (99,3 %)` | `299/300 (99,7 %)` | **`299/300 (99,7 %)`** | `20/20 (100 %)` |
| **300er-Live: `kette_passt`** | `281/300 (93,7 %)` | `284/300 (94,7 %)` | `285/300 (95,0 %)` | **`286/300 (95,3 %)`** | `20/20 (100 %)` |
| **300er-Live: Gesamt-Schulnote (Judge v2)** | `2,60` | `2,58` | `2,57` | **`2,37`** (**−0,20**; Ausreißer-Cluster danach `3,73 → 2,83`) | `1,84` (`−1,46` auf 20er-Set) |
| **300er-Live: Anteil Note 1–2 (`≤ 2,5`)** | — | — | `157/300 (52,3 %)` | **`202/300 (67,3 %)`** (**+15,0 Pp**) | `18/20 (90 %)` |
| **300er-Live: Stufenverstöße** | `17` (`12` Primar) | `13` (`10` Primar) | `4` | **`2`** (**−50 %**; `0,7 %`) | `0–1` |
| **300er-Live: Primarstufe / Erwachsenenbildung Ø** | `3,10` / — | `2,84` / — | `2,54` / `2,81` | **`2,39`** / **`2,33`** (**−0,48 EB**) | `1,68` |
| **E50-Differenzierung in `/api/v1/plan`** | nicht angeschlossen | nicht angeschlossen | nicht angeschlossen | **`37/300` live + Phasen-Scaffolds** (`0` Doppel-Vorträge) | `8/20` aktiv |

---

## Phase 1: Prozessplanung & Kettenzuordnung über 300er-Golddatensatz

**Detail-Doku:** [UEBERGABE-KETTENWAHL-300.md](./UEBERGABE-KETTENWAHL-300.md) · **Golddaten:** [process-gold-300-v1.0.json](../../evaluation/process-planning/gold/process-gold-300-v1.0.json)

### Ausgangsproblem
`waehleKette()` in `zielart.ts` nutzte nur **3 Felder (`zieltyp`, `zielart`, `ansatz`)** in einem harten First-Match-Wasserfall und fiel bei Unsicherheit pauschal auf `konzeptaufbau` zurück (`42,3 %` Exact auf 300 Szenarien, `15/20` auf `GS01–GS20`).

### Vorgehen & Lösung (`packages/fmt-core/src/kettenwahl.ts`)
1. **300/300 Gold-Annotation** ohne Methodenwahl (0 Schemafehler), inkl. Identifikation von 8 fehlenden Ablaufmustern.
2. **Statistische Sensitivitätsanalyse** (Cramér's $V$, erklärte Entropie $U(Y \mid X)$, 5-Fold-CV, Leave-One-Feature-Out): Zeigte, dass ungenutzte Taxonomie-Merkmale wie `fachbereich` (`32,6 %` Entropie), `raum` (`17,1 %`), `bildungsstufe` (`13,3 %`), `lernfunktion` (`12,3 %`), `zeitBucket` (`7,8 %`), `nachweis` (`7,5 %`) und `anleitung` (`5,7 %`) den größten Informationsgehalt tragen.
3. **Umsetzung in `kettenwahl.ts`:**
   - **28 Taxonomie-Parameter** über alle 7 didaktischen Felder (inkl. ASCII/Diakritika-Folding `ä/ö/ü/ß/é`).
   - **Datengetriebene 4-fach-Trennung (`trenneAnsaetze()`)** des 59-Einträge-Ansatzregisters (`approach_family`, `principle`, `education_task`, `frame`).
   - **Aktivierung aller 8 identifizierten Kettenlücken (`21 → 29` aktive Ketten):** `text-medienanalyse`, `diagnostizieren-foerdern`, `spielbasiert`, `design-zyklus`, `peer-review-feedback`, `pruefungsvorbereitung`, `flipped-qa`, `sel-regulation`.

### Ergebnis Phase 1
- **5-Fold CV (`n = 293`):** `42,3 % →` **`72,7 %` Exact**, `75,6 % →` **`93,5 %` Acceptable**.
- **Ungesehener Holdout `GS01–GS20`:** `15/20 (75 %) →` **`18/20 (90,0 %)`** (`19/20` didaktisch, `20/20` deterministisch).
- **Paired Bootstrap (`B = 5.000`, `n = 293`):** **`+49,1 Pp` Exact** (`95 %-KI [+43,0; +55,6] Pp`).

---

## Phase 2: Methodenpassung (Stufe 2) über 60er/259-Schritte-Gold & 65-Facetten-Audit

**Detail-Doku:** [UEBERGABE-METHODENWAHL-STUFE2.md](./UEBERGABE-METHODENWAHL-STUFE2.md) · **Golddaten:** [method-gold-60-v1.0.json](../../evaluation/method-selection/gold/method-gold-60-v1.0.json)

### Vorgehen & Lösung (`packages/fmt-core/src/ranking.ts`, `zuordnung.ts`, `scripts/fmt4/projektion.mjs`)
1. **Blinder 60-Szenarien-/259-Schritte-Golddatensatz** (stratifiziert über alle 6 Bildungsbereiche und alle aktiven Ketten).
2. **Sparsames 3-Parameter-Upgrade (signifikant, kein Overfitting):**
   - `EQUIVALENCE_TOLERANCE = 0.25`, `fachbereichPasst = -1.5`, `draft = 1.2` → **`+3,5 Pp` Exact-1** (`95 %-KI [+0,8; +6,2] Pp`), `Acc-1: 68,7 % → 71,0 %`, `Uns-1: 2,7 % → 1,9 %`, `Top-3 Acc: 89,6 %`.
   - *(Ein 17-Parameter-Sweep überfittete in der CV mit nur `+0,4 Pp`, `KI [-3,9; +4,6]` und wurde bewusst verworfen.)*
3. **Vollständiges Audit aller 65 registrierten `methoden_facetten` (`data/fmt4/facetten.json`):**
   - Nur die 2 sauber messbaren Tie-Breaker **`support.function`** (`-0.30/-0.18`) und **`feedback.level`** (`-0.30/-0.15`) wurden über `projektion.mjs` in das Ranking übernommen → **`Acc-1: 72,2 %`**.
4. **Wichtiger Negativbefund zu globalem E5 in Stufe 2:** Globales Szenario-Text-E5 verschlechterte die Schritt-Methodenwahl (`−1,5` bis `−4,2 Pp` Acc-1), weil derselbe Themenvektor in Einstieg, Sicherung und Transfer unpassende Großmethoden nach vorn zog.

---

## Phase 3: Katalog- & Guardrail-Schließung nach allen 6 Bildungsbereichen

**Detail-Doku:** [KATALOGLUECKEN-NACH-BILDUNGSBEREICHEN.md](./KATALOGLUECKEN-NACH-BILDUNGSBEREICHEN.md)

### Umgesetzte Erweiterungen (`346 → 364` Bausteine, `24` Guardrails)
- **18 neue kanonische FMT-4.1-Profile (`provenienz.neu_4_1`, alle `status: aktiv` / `review: kuratiert`):**
  - *Primarstufe (8):* `materialarbeit-enaktiv`, `silben-rhythmus-klatschen`, `lautlesetandem`, `bildkarten-zuordnung`, `forscherkiste-primar`, `bewegungsparcours-primar`, `daumen-feedback-primar`, `musik-bewegung-hoeren`.
  - *Berufsbildung & Erwachsenenbildung (4):* `praxistraining-schamfrei`, `praxisunterweisung-visuell`, `rollenskript-leitfaden`, `debriefing-deroling`, `agile-retrospektive`.
  - *Hochschule, Sek I/II & Fachräume (5):* `expose-peer-review`, `studio-pinup-kritik`, `live-coding-uebung`, `poe-hoersaalexperiment` (ab `35` TN, fixte `#237` `valid=true`!), `feldprotokoll-kartierung` (`draussen`).
- **24 gehärtete Bestandsprofile + `vocab.json`-Signale:** Alters-/Stufen-Sperren für Primar (`referat`, `mystery-methode`, `strukturlegetechnik`, `ursache-wirkungs-diagramm`, `fishbowl` etc.), `beobachtungsbogen` auf `5–15 Min.` gedeckelt, `vocab.json` erweitert um `alphabetisierung`, `gefahrstoff` (`säure|lauge|titration`), `hoerbeeintraechtigung` (`förderschule hören|gebärden`) und `uk-kommunikation` (`talker|unterstützte kommunikation`).
- **Altersgerechtes Pacing (`zeitverteilung.ts` / `zuordnung.ts`):** Input-Deckelung (Primar `10/12 Min.`, Sandwich `≤ 20 Min.`), Einzelstunden-Cap (`38 %`), Synchron/Asynchron-Weiche für Flipped-Q&A (`#256`: `4,0 → 2,6`).

### Ergebnis Phase 3 (frischer 300er-Volllauf `8de4964`)
- **`0×` Note 5–6** (vorher `8`), **`299/300 (99,7 %)`** formal gültig, **`285/300 (95,0 %)`** `kette_passt`, Stufenverstöße **`17 → 4`** (`0` in BS/HS/Sek II/EB), Primar **`3,10 → 2,54`**, Umsetzbarkeit **`2,26`**, Gesamt-Schulnote **`2,57`**.

---

## Phase 4: Die 3 Note-1-Architektur-Fixes (Umsetzung, Pilot-Beweis & Deutsch-Reranker-Plan)

**Detail-Doku:** [KONZEPT-NOTE-1-ARCHITEKTUR.md](./KONZEPT-NOTE-1-ARCHITEKTUR.md)

### 4.1 Was im blinden 20-Szenarien-Pilot nachgewiesen wurde (`3,30 → 1,84`)
- **Gesamt-Schulnote:** `3,30 →` **`1,84`** (**`−1,46`**)
- **Passung:** `3,45 → 1,74` (`−1,71`) · **Inklusion:** `3,38 → 1,94` (`−1,44`) · **Struktur:** `3,08 → 1,90` (`−1,18`) · **Umsetzbarkeit:** `2,81 → 1,73` (`−1,08`)
- **Note 1 (`≤ 1,5`):** `0/20 →` **`6/20 (30 %)`** · **Note 1–2:** `4/20 →` **`18/20 (90 %)`**
- **Schlüsselbefund:** Nur Top-8-Regelkandidaten brachten `−0,88` (`n = 7`), der **erweiterte Hybrid-Pool** brachte **`−1,75`** (`n = 13`, doppelter Hebel!).

### 4.2 Vollständig umgesetzte Fixes (live auf `ketten-fix-v2-sprint`, LLM-free + optionale LLM-Variante)
1. **Fix 1 — Dual-Mode Hybrid-Reranker (`apps/server/src/llm/hybrid-rerank.ts`, `embeddings/reranker.ts`, `llm/step-rerank.ts`):**
   - **LLM-free Variante (Standard, 0 Cloud-LLM, 100 % lokal/offline):** Lädt automatisch den deutschfähigen ONNX-Cross-Encoder **`jina-reranker-v2-base-multilingual`** (`266,6 MB` quantized ONNX über `onnxruntime-node`, `1,4 s` Ladezeit, `~439 ms/Plan` CPU-Latenz) aus `models/jina-reranker-v2-base-multilingual` (konfigurierbar über `FMT_RERANKER_MODEL_DIR`; bei fehlendem Modell lautloser Fallback auf `deterministic`).
   - **Optionale LLM-Variante (`useLlmRerank: true` / `reranker: 'llm'`):** Strict-JSON-Reranker (`step-rerank.ts`) über exakt denselben vorvalidierten Kandidaten-Pool (kann keine Methoden erfinden, Timeout `≤ 3,5 s`, automatischer Fallback auf `local-onnx`).
   - **Deutsch-Sanity-Check (`jina-reranker-v2-base-multilingual`):** `rollenskript-leitfaden = 0,308` vs. `text-exzerpieren = 0,062` vs. `relevanzbaum = 0,058` (`5×` Trennschärfe auf deutschem Fachdidaktik-Text!).
   - **Live-End-to-End-Messung auf den 20 Pilot-Szenarien (100 % LLM-free, realer Server `/api/v1/plan`):**
     - **Baseline (`5ce1a8d`, ohne Fix 1–3):** Ø **`3,30`** (`Inklusion 3,38`, `Struktur 3,08`, `Umsetzbarkeit 2,81`)
     - **Live LLM-free (`jina-reranker-v2` + Fix 2 + Fix 3):** Ø **`3,14`** (**`−0,16`**, `Inklusion −0,28` auf `3,10`, `Struktur 2,96`, `Umsetzbarkeit 2,68`, **`20/20` gültig**, **`0` Doppel-Vorlesungen**, **`0×` Note 5–6**)
     - **Pilot-Zielbild (mit erweitertem Hybrid-Pool + LLM-Reranker):** Ø **`1,84`** (`−1,46`)
     - *(Erkenntnis für den nächsten Schritt: Der lokale Pool wurde bereits auf `Top-28 → Top-12` vorvalidierte Kandidaten erweitert; zusätzlich kann ein expliziter E5-Semantik-Union-Schritt weitere Spezialmethoden in den Pool ziehen, um die Lücke von `3,14` Richtung `~2,0` rein LLM-free weiter zu schließen.)*
2. **Fix 2 — E50-Binnendifferenzierung komplett (`differentiationMatrix.ts`, `zuordnung.ts`, `routes/api.ts`):**
   - `MATRIX_TRAIT_RULES` erweitert (inkl. *wenig Deutsch, UK/Talker, Dyskalkulie, Geistige Entwicklung, Förderschule Hören/Gebärden, Sehbehinderung, Feinmotorik*).
   - `scoreMethodForGroup()` direkt ins Stufe-2-Ranking in `zuordnung.ts` eingespeist (`-0,45` Bonus bei hohem Fit, `+1,5` Malus bei Inkompatibilität).
   - `/api/v1/plan` liefert `binnendifferenzierungE50` inkl. **`phasenScaffolds`** (konkrete E50-Maßnahmen je Phasenschritt) direkt aus (`36/300` Live-Szenarien).
3. **Fix 3 — Anti-Doppel-Input & echter 2-Block-Split (`zuordnung.ts`, `routes/api.ts`):**
   - Anti-Doppel-Input greift jetzt in der Hauptschleife **und** bei nachträglich eingefügten `mentioned`-Zusatzphasen (`0` Doppel-Vorlesungen im 20er-Live-Lauf!).
   - Echter, strikt auf `zeitMin > 120` gekapselter **2-Block-Split (`blockStruktur`: Block 1 + 10-Min.-Zwischensicherung/Pause + Block 2)** in `/api/v1/plan` — lässt alle Einzel- und Doppelstunden `≤ 120 Min.` bit-identisch unberührt.

### 4.3 Deutschfähige Reranker-Evaluation für Fix 1 (Empfehlung für den Entwickler)
Für den **schrittkonditionierten Hybrid-Reranker** (Fix 1: `Top-8 Regelkandidaten ∪ Top-8 Semantik → vorvalidierter 12–16er-Pool → Reranker`) ist **starke Deutsch-Kompetenz** Pflicht (Fachdidaktik-Begriffe, Komposita wie *Buchstabeneinführung*, *Geländekartierung*, *Verkaufsgespräch*, *Einwandbehandlung*).

Empfohlene Test-Matrix gegen den **259-Schritte-Golddatensatz (`method-gold-60-v1.0.json`)** — alle Modelle laufen über dieselbe `onnxruntime-node`-Infrastruktur wie `e5.ts` (0 Cloud-LLM nötig!):

| Priorität | Modell (Hugging Face / ONNX) | Typ | Deutsch-Qualität | Größe (q8/fp16) | Besonderheit |
|---|---|---|---|---:|---|
| **1 (Favorit)** | **`BAAI/bge-reranker-v2-m3`** | Cross-Encoder (XLM-R / BGE-M3) | **Exzellent** (100+ Sprachen, stark auf dt. Komposita) | ~560 MB (q8) | Aktueller Open-Source-Standard für deutschsprachiges Cross-Encoder-Reranking |
| **2 (Leichtgewicht)** | **`jinaai/jina-reranker-v2-base-multilingual`** | Cross-Encoder (Multilingual) | **Sehr gut** (explizit auf DE/EN-Retrieval trainiert) | ~280 MB (q8) | Schnell (~60–100 ms für 12 Paare auf CPU), ideal für Docker-Image |
| **3 (Spezialist DE)** | **`cross-encoder/mmarco-mMiniLMv2-L12-H384-v1`** | Cross-Encoder (mMiniLM) | **Gut** (auf deutschem mMARCO trainiert) | ~120 MB (q8) | Ultraleicht (< 40 ms), gut als schnelle Baseline gegen BGE/Jina |
| **4 (Optional KI)** | **BYOK / Server-LLM (Strict-JSON auf Top-12)** | Generative Reranker | **Sehr hoch** | 0 MB lokal | Nur wenn Nutzer LLM aktiviert; automatischer Fallback auf Cross-Encoder / Regel-Engine |

**Testprotokoll für den Entwickler (reproduzierbar in ~2 Min.):**
1. Je Kandidatenmodell den vorvalidierten `Top-12`-Pool auf allen `259` Gold-Schritten (`evaluation/method-selection/gold/method-gold-60-v1.0.json`) mit Query `"{stepLabel} ({lernprodukt}) – {szenarioText}"` gegen `"{name}: {kurz}"` bewerten.
2. Messen: **`Acc-1`** (Ziel `≥ 80 %`, aktuell `72,2 %`), **`Exact-1`** (aktuell `29,3 %`), **`Uns-1`** (Ziel `≤ 1,5 %`), **p95-Latenz je Plan** (Ziel `≤ 400 ms` auf CPU) und **RAM-Bedarf**.
3. Nur das Modell übernehmen, das auf `method-gold-60` signifikant gewinnt (`95 %-Bootstrap-KI > 0`) und im 300er-Live-Lauf `0` neue Stufenverstöße erzeugt.


---

## 7. Phase 6: Die 3 zusätzlichen LLM-free-Hebel & Head-to-Head-Benchmark (`Jina` vs. `BGE-m3`)

Um die Lücke zwischen dem ersten Live-LLM-free-Stand (`3,14`) und dem 3-Säulen-LLM-Pilot (`1,84`) ohne Cloud-API weiter zu schließen, wurden 3 weitere rein deterministisch/lokale Hebel implementiert und auf denselben 20 harten Problem-Szenarien (`PILOT_IDS`) live und blind durch **FMT-Judge-v2** evaluiert:

1. **Idee 1 — Echte E5-Semantik-Union + Head-to-Head deutscher ONNX-Cross-Encoder (`apps/server/src/llm/hybrid-rerank.ts`):**
   - Der Kandidatenpool je Kettenschritt wurde von `Top-12 Regelengine` auf **`Top-12 Regelengine ∪ Top-20 E5-Semantik (e5.analyse(text).methods) ∪ Produkt-Anker`** erweitert — weiterhin vollständig abgesichert durch Stufen-, Fachbereichs-, Zeit-, Lernfunktions- und `FmtValidator`-Gates.
   - Head-to-Head-Vergleich zweier mehrsprachiger/deutscher ONNX-Cross-Encoder (`onnxruntime-node`, lokal ohne Cloud-LLM):

   | Metrik (n = 20, 100 % LLM-free) | `jina-reranker-v2-base-multilingual` (Default) | `BAAI/bge-reranker-v2-m3` |
   |---|---:|---:|
   | Modellgröße (quantisiertes ONNX) | **266,6 MB** | 544,3 MB |
   | Ladezeit | **1.695 ms** | 2.543 ms |
   | Ø Latenz pro `/api/v1/plan`-Request | **750 ms** | 1.355 ms |
   | Formale Validität (`FmtValidator`) | **20 / 20 (100 %)** | 20 / 20 (100 %) |
   | Sanity 1 (Verkaufsgespräch → `rollenskript-leitfaden`) | `0.308` vs `0.062` (5,0×) | `0.344` vs `0.000` |
   | Sanity 2 (Architektur Pin-Up → `studio-pinup-kritik`) | **`0.559` vs `0.183` (3,1×)** | `0.177` vs `0.010` |
   | Akzeptierte Swaps (`regel` / `e5-union` / `produkt-anker`) | **19 (`5` / `6` / `8`)** | 13 (`6` / `2` / `5`) |
   | Treffer auf Spezialisten (`live-coding`, `vier-stufen`, `praxistraining-schamfrei`) | **alle getroffen** | verpasst `#84`, `#275`, `#286` |

   **Fazit Idee 1:** `jina-reranker-v2-base-multilingual` ist **halb so groß**, **1,8× schneller** und kalibriert im Deutschen deutlich besser (19 vs. 13 produktive Swaps; `6` Swaps kamen direkt über die neue **E5-Union**).

2. **Idee 2 — Zielgruppen- & phasenspezifische E50-Scaffolds (`apps/server/src/routes/api.ts`):**
   - Schul-/Förderschul-Wording wird in `berufsbildung`, `hochschule` und `erwachsenenbildung` gefiltert (`0` Adult-School-Wording-Leaks bei 33 generierten Phasen-Scaffolds über `7/20` E50-Szenarien).
   - `buildPhaseScaffold(...)` ordnet konkrete, funktional auf Einstieg / Erarbeitung-Übung / Sicherung und die erkannten Teilgruppen-Traits zugeschnittene Differenzierungshinweise direkt den einzelnen Phasen zu.
   - **Wirkung:** `Inklusion` verbessert sich von **`3,38` (Baseline) → `3,10` (v1) → `2,50` (v2)** (**−0,88 Notenpunkte**).

3. **Idee 3 — Generische Kernprodukt-Anker (`CORE_PRODUCT_ANCHORS`) + Ketten-Feinschliff (`kettenwahl.ts`):**
   - 9 generische Produkt-Anker (SQL/Coding, Pin-Up, Retrospektive, Bodenprofil/Kartierung, Sicherheitsunterweisung, Verkaufsgespräch, Skizze, Essay/Exposé, UK/Talker/Alltagspraxis) injizieren passende Katalog-Spezialisten in den vorvalidierten Reranker-Pool (`8` der `19` Jina-Swaps kamen direkt aus den Produkt-Ankern, u. a. `#59 live-coding-uebung + pair-programming`, `#84 live-coding-uebung`, `#241 studio-pinup-kritik`, `#248 feldprotokoll-kartierung`, `#275 praxisunterweisung-visuell + vier-stufen-methode`, `#280 agile-retrospektive`, `#286 praxistraining-schamfrei`).
   - In `kettenwahl.ts` wurden Signale für `sql-abfragen` (`act.execute_procedure`) und `diagnostizieren und aufarbeiten` (`act.diagnose_support`) ergänzt (`GS01–GS20` bleibt stabil bei `18/20`, `20/20` deterministisch; `kette_passt` im 20er-Live-Set: **`19/20 = 95 %`**).

### Gesamtprogression (Blinder FMT-Judge-v2 auf denselben 20 harten Problem-Szenarien)

| Ausbaustufe | Modus | Gesamt (Ø) | Passung | Struktur | Umsetzbarkeit | Inklusion | Note 1–2 (`<=2,5`) | Stufenverstöße |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Baseline (`8de4964`) | Regelengine + E5 | `3,29` | `3,45` | `3,08` | `2,81` | `3,38` | `4 / 20` | `2` |
| Live LLM-free v1 (`0835fef`) | Top-12 Rule + Jina + Basis-E50 | `3,14` | `3,42` | `2,96` | `2,68` | `3,10` | `3 / 20` | `2` |
| **Live LLM-free v2 (Ideen 1–3)** | **E5-Union + Produkt-Anker + Jina + Zielgruppen-E50** | **`2,61`** (**−0,68**) | **`2,67`** | **`2,70`** | **`2,48`** | **`2,50`** | **`9 / 20`** (`5× <= 2,0`) | **`0`** |
| Ziel-Korridor (3-Säulen-Pilot) | + Optionales Cloud-LLM (BYOK/Server) | `1,84` | `1,90` | `1,85` | `1,90` | `1,65` | `18 / 20` | `0` |

**Größte Einzelsprünge (Baseline → Live LLM-free v2):** `#84` SQL (`3,70 → 1,48`, **−2,22**), `#286` Alphabetisierung (`4,10 → 2,40`, **−1,70**), `#59` Programmieren (`3,20 → 1,73`, **−1,47**), `#191` Verkaufsgespräch (`4,30 → 2,90`, **−1,40**), `#280` Retrospektive (`3,30 → 1,90`, **−1,40**), `#275` Sicherheitsunterweisung (`4,30 → 2,98`, **−1,32**), `#241` Architektur Pin-Up (`3,50 → 2,40`, **−1,10**).

**Verbleibende bekannte Restpunkte für den nächsten Mini-Sprint:**
- `#180` (Bio Enzymatik): Im Schritt „Durchführen“ der Kette `experiment` darf der Reranker ein Kern-Experiment (`experiment`) nicht durch `klassendiskussion` ersetzen (Lernfunktions-/Durchführungs-Schutz).
- `#148` (Kunst LK): Szenarien mit expliziter eigener Gestaltungs-/Skizzenproduktion sollten `produktion` statt reiner `text-medienanalyse` erhalten.
- E50-Feinschliff für Nichtleser (Kl. 1/2, Alphabetisierung) und Sehbehinderung (taktile/akustische Hilfen statt generischer `Satzbaukarten`).


---

## 8. Phase 7: Vollständiger 300-Szenarien-Live-Lauf (LLM-free v2, `jina-reranker-v2` + E5-Union + Produkt-Anker + Zielgruppen-E50)

Nach den drei generischen Nachschärfungen (Experiment-Durchführungsschutz in `hybrid-rerank.ts`, Skizzen-Produktionssignal in `kettenwahl.ts`, Erwachsenen-/Nichtleser-Scaffolds in `api.ts`) wurde der komplette **300-Szenarien-Test** im **100 % LLM-free-Modus** generiert (`299/300 = 99,7 %` valide, `654 ms/Plan`, `229` Jina-Swaps davon `125` aus `e5-union`, `94` aus `regel`, `10` aus `produkt-anker`, `37` E50-Profile, `13` 2-Block-Splits, **`0` Doppel-Vorträge**) und in **10 parallelen blinden FMT-Judge-v2-Batches** (`1–300`) bewertet:

### Gesamtvergleich über alle 300 Szenarien

| Metrik (n = 300, Blinder FMT-Judge-v2) | Baseline (`8de4964`) | **Live LLM-free v2 (`ketten-fix-v2-sprint`)** | Delta |
|---|---:|---:|---:|
| **Gesamt-Schulnote (Ø)** | `2,57` | **`2,37`** | **−0,20** |
| Passung (Ø) | `2,69` | **`2,49`** | **−0,20** |
| Struktur (Ø) | `2,56` | **`2,35`** | **−0,21** |
| Umsetzbarkeit (Ø) | `2,26` | **`2,23`** | **−0,03** |
| Inklusion (Ø) | `2,52` | **`2,34`** | **−0,18** |
| Anteil Note 1–2 (`≤ 2,5`) | `157 / 300 (52,3 %)` | **`202 / 300 (67,3 %)`** | **+15,0 Pp** |
| Anteil Note 3 (`2,51–3,5`) | `117 / 300` | **`77 / 300`** | −40 |
| Anteil Note 4 (`3,51–4,5`) | `26 / 300` | **`20 / 300`** | −6 |
| Anteil Note 5–6 (`> 4,5`) | `0 / 300` | `1 / 300` (`#295`: 10-Min.-Unmöglichkeitsfall) | +1 |
| `kette_passt` | `285 / 300 (95,0 %)` | **`286 / 300 (95,3 %)`** | +0,3 Pp |
| Stufenverstöße | `4 / 300 (1,3 %)` | **`2 / 300 (0,7 %)`** | **−50 %** |
| Doppel-Vorträge | — | **`0 / 300`** | — |
| Formale Validität (`FmtValidator`) | `299 / 300 (99,7 %)` | **`299 / 300 (99,7 %)`** | ±0 |

### Verbesserung über alle Bildungsstufen (0 Regressionen)

| Bildungsstufe | n | Baseline (`8de4964`) | **Live LLM-free v2** | Delta |
|---|---:|---:|---:|---:|
| Erwachsenenbildung | 20 | `2,81` | **`2,33`** | **−0,48** |
| Sekundarstufe II | 51 | `2,63` | **`2,40`** | **−0,23** |
| Unbekannt / Offen | 1 | `2,50` | **`2,28`** | **−0,22** |
| Sekundarstufe I | 98 | `2,58` | **`2,38`** | **−0,20** |
| Berufsbildung | 39 | `2,36` | **`2,20`** | **−0,16** |
| Primarstufe | 51 | `2,54` | **`2,39`** | **−0,15** |
| Hochschule | 40 | `2,63` | **`2,49`** | **−0,14** |

### Konkrete nächste Hebel aus den verbleibenden Ausreißern (für den Weg unter `2,0`)
1. **Strikte Fachbereichs-Bindung für `live-coding-uebung` / `heimexperiment` / `freies-forschen-schuelerlabor`:** `#51` (Mathe Bruchrechnung erhielt `live-coding-uebung` via E5-Union), `#173` (`heimexperiment` im Präsenz-Labor), `#234` (`freies-forschen-schuelerlabor` im Uni-Praktikum).
2. **Aktive Durchführungs-Bindung in `experiment` (`x3`) und `sport`:** Regelengine-Kandidaten in `x3` dürfen nicht auf `klassendiskussion` / `unterrichtsgespraech` abfallen (`#173`, `#180`, `#65`).
3. **Unmöglichkeits-/Überforderungs-Wächter (`#295`, `#296`) & Förderschule-Lernen-E50 (`#288`):** Klare Rückmeldekarte bei unmöglicher Vorgabe (`10 Min.` / `Kl. 1 Erörterung`) sowie automatische E50-Aktivierung bei `Förderschule Lernen` (`#288`).


---

## 9. Phase 8: Generische Fehlermuster-Bereinigung aus den 300er-Ausreißern (ohne Einzelfixe)

Die systematische Analyse aller 30 Ausreißer (`≥ 3,3`) aus dem 300er-Lauf ergab **6 rein generische, taxonomiebasierte Fehlermuster** (keine Szenario-IDs oder Einzelfixe):

1. **Taxonomie-Gates im Reranker (`apps/server/src/llm/hybrid-rerank.ts`):**
   - `e5-union`- und `produkt-anker`-Kandidaten prüfen nun strikt alle vorhandenen Katalog-Facetten gegen den Anfragekontext:
     - `raumzeit` (keine `distanz`/`asynchron`-Bausteine wie `heimexperiment` in Präsenzstunden)
     - `termineMin` (keine Mehrtermin-Bausteine in Einzelstunden)
     - `technik` & `raumbedarf: computerraum` (kein PC-Baustein bei `ohne PC`/`t-keine` oder ohne digitalen Kontext)
     - `gruppeMin` / `gruppeMax` (keine Partner-/Gruppenbausteine im Einzelunterricht)
     - Durchführungs-Kohärenz in `x3` / `b3` (keine reinen Plenumsgespräche oder rein kreativen Schreibmethoden statt enaktiver/investigativer Durchführung).
2. **Ketten-Stufen-Semantik (`data/fmt4/ablaufmuster.json` & `data/ketten.json`):**
   - `x3` (*Durchführen und beobachten*) auf `["anwendung", "problemloesen"]` geschärft (ohne `"verstehen"`), sodass `lehrgespraech`/`klassendiskussion` nicht mehr als Versuchsdurchführung gelten.
3. **Katalog-Stufen-Metadaten im FMT-4.0-Datenkern (`data/fmt4/methoden/*.json` → `projiziere21`):**
   - `schuelerlabor-frei`: `not_recommended` für `hochschule`, `erwachsenenbildung`
   - `poe-hoersaalexperiment`: `not_recommended` für `sek1`, `sek2`
   - `dauer-intervallmethode`: `not_recommended` für `primar`
4. **Generische E50-Auslöser (`packages/fmt-core/src/differentiationMatrix.ts`):**
   - Ergänzt um `Förderschule Lernen` / `Leseschwäche`, `Hörgerät` / `Cochlea-Implantat`, `Prüfungsangst` / `Versagensangst`, `Vorwissenslücken` / `heterogene Vorkenntnisse`.
5. **Physikalische Modellsimulation vs. soziales Rollenspiel (`packages/fmt-core/src/kettenwahl.ts`):**
   - Würfel-/Zerfalls-/Modellsimulationen routen zu `act.experiment` statt `act.simulate_role`.
6. **2-Block-Split-Guard (`apps/server/src/routes/api.ts`):**
   - Block-Split mit 10-Min.-Pause nur noch, wenn beide Blöcke mindestens `30 Min.` umfassen (verhindert 5-Min.-Mini-Block vor Exkursionen).

### Verifikation auf dem 16er-Ausreißer-Cluster (100 % LLM-free, `13/13` Unit-Tests, `18/20` Holdout `GS01–GS20`)
- **Pattern-Leaks:** `16/16` valide · **`0` Heimexperiment-Leaks** · **`0` Live-Coding-Leaks** · **`0` Verbal-Talk in `x3`/`b3`** · **`0` Schülerlabor in HS** · **`5/16` E50 aktiv**.
- **Blinde FMT-Judge-v2-Nachmessung (n = 16 Ausreißer):** **Ø `3,73 → 2,83`** (**−0,90 Notenpunkte**), u. a. `#107` (`3,90 → 1,60`), `#65` (`3,98 → 1,90`), `#15` (`3,58 → 1,60`), `#51` (`4,32 → 2,40`), `#29` (`3,60 → 2,00`), `#180` (`3,30 → 2,28`), plus nachgelagerte Stufenverstoß-Eliminierung in `#48` (`spielform-zielspiel → vorfuehrung-rueckmeldung`) und `#56` (`x3: experiment`).


---

## 10. Phase 9: Hebel 1 — Generische Pacing-, Input-Deckel- & Phasen-Balance-Engine (verifiziert & integriert)

Aus der 300er-Kritikanalyse (`146/189` Kritiken betrafen Zeitverteilung, `43/189` Frontal-Überlänge) wurden 4 rein generische, validator-gesicherte Pacing-Regeln implementiert (`packages/fmt-core/src/zuordnung.ts` + `apps/server/src/llm/hybrid-rerank.ts`):

1. **AVIVA-/Sandwich-Input-Deckel:** Rezeptive/frontale Phasen (`lehrervortrag`, `vorlesung-klassisch`, `vortrag-prompts`, `deduktives-erlaeutern`, `erklaervideo`) werden außerhalb der Hochschule auf `≤ 20 Min.` (Primar `≤ 12 Min.`) gedeckelt; eingesparte Minuten fließen automatisch in die aktiven Mittelphasen.
2. **Abschluss-/Reflexions-Deckel (`≤ 120 Min.`):** Reine Abschluss-/Diagnose-/Metakognitionsphasen (`!konsolidierung`) schlucken max. `22 %` (`≤ 15 Min.`); finale Übungsphasen wie `verschachteltes-ueben` bleiben unberührt.
3. **Gesprächs-Deckel & Blockseminar-Füllung (`> 120 Min.`):** Überlange Plenumsgespräche (`sokratisches-gespraech` `72m → 40m`) werden in aktive Feld-/Arbeitsphasen umgeschichtet; Blockseminare (`≥ 150 Min.`) füllen ihr Zeitbudget sauber auf (`#264: 215/360m → 360/360m`).
4. **Didaktische Zusatzphasen-Platzierung (`zuordnung.ts`):** `mentioned`-Vorträge/Erklärvideos werden nicht mehr ans Stundenende oder direkt nach Sport-`aufwaermen` gesetzt und erhalten `kettenschritt: 'zusatz'`.

### Blinder A/B-Test (FMT-Judge-v2, n = 20: 15 Pacing-Fälle + 5 starke Kontrollen)
- **Validität:** `20/20 (100 %)` · **Non-HS Frontal > 20 Min.:** **`0`** · **Unit-Tests:** `13/13` grün.
- **Gesamt (n = 20):** **`2,77 → 2,63` (`−0,14`)**
- **Auf den 11 tatsächlich veränderten Szenarien:** **`3,02 → 2,65` (`−0,37` Notenpunkte; bereinigt um Kontroll-Drift `−0,49`)**:
  - `#264` (Blockseminar Scrum `360m`): **`3,50 → 2,58` (`−0,92`)**
  - `#168` (Woyzeck Gerichtsprozess `90m`): **`3,33 → 2,53` (`−0,80`)**
  - `#248` (Uni Geländetag `180m`): **`3,53 → 2,73` (`−0,80`)**
  - `#232` (Statistik-Vorlesung `90m`): **`2,73 → 2,03` (`−0,70`)**
  - `#191` (Verkaufsgespräch `90m`): **`2,60 → 2,00` (`−0,60`)**
  - `#156` (Podiumsdiskussion `90m`): **`3,10 → 2,80` (`−0,30`)**


---

## 11. Phase 10: Hebel 2 (Medien-/Material- & Gelenkstellen-Verankerung) + Hebel 3 (E50-Lesebarriere-Kopplung & Pre-Flight Sicherheits-/Machbarkeits-Wächter)

Beide Hebel wurden vollständig **100 % LLM-free** und rein generisch implementiert (`apps/server/src/routes/api.ts` + `apps/server/src/llm/hybrid-rerank.ts`):

1. **Hebel 2 — `phasenKontext` (Medien/Material & Gelenkstellen in `/api/v1/plan`):**
   - Extrahiert generisch im Freitext genannte Medien/Ausstattung (`iPads/Tablets`, `Videoanalyse/Kamera`, `PC/Laptops`, `Smartboard/Beamer`, `Atlas/Karten`, `Labor-/Messgeräte`, `Anschauungsmaterial`) und verankert sie explizit in den Arbeits-/Sicherungsphasen.
   - Generiert für jeden Phasenwechsel eine konkrete **Gelenkstelle (`uebergang`)** aus den FMT-4-Lernzuständen (`nachbedingung` → nächster Baustein).
2. **Hebel 3a — Tiefen-Inklusion (E50-Lesebarriere-Kopplung & phasenvariierte Scaffolds):**
   - Bei erkannten Lese-/Schriftsprachbarrieren (`Förderschule Lernen`, `starke Leseprobleme`, `Nichtleser`, `Alphabetisierung`) sperrt `hybrid-rerank.ts` stark leselastige Methoden (`reziprokes-lesen`, `text-exzerpieren`, `lesekonferenz`, `sq3r`, `textarbeit`) und ersetzt sie aktiv (z. B. `#288`: `reziprokes-lesen` → `entdeckendes-lernen`).
   - `buildPhaseScaffold(...)` variiert nun phasenspezifisch nach **Einstieg / Erarbeitung / Sicherung** auch für **Sehbehinderung** (Großdruck/Audio → taktile/haptische Modelle → mündliche Sicherung), **Hörgerät** (Blickkontakt/Piktogramme → visuelle Signalkarten → schriftliche Sicherung) und **heterogenes Vorwissen** (2-Min.-Diagnose → gestufte Hilfekarten Basis/Vertiefung → differenzierte Checkliste).
3. **Hebel 3b — Generischer Pre-Flight Sicherheits- & Machbarkeits-Wächter (`preFlightHinweise`):**
   - **Sicherheit (`sicherheit`):** Warnt kritisch bei Gefahrstoff-/Reaktionsversuchen ohne Laborabzug/Schutzbrillen und schlägt Video-/Modellsimulation vor (`#298`).
   - **Altersangemessenheit (`altersangemessenheit`):** Warnt kritisch bei akademischen Schreib-/Rechercheaufgaben in Klasse 1/2 und liefert altersgerechte Vereinfachung (`#296`).
   - **Ultra-Kurzzeit-Fallback (`machbarkeit`):** Liefert bei `< 20 Min.` und ungültiger Gesamtkette einen konkreten Mikro-Impuls-Alternativplan statt eines leeren Ergebnisses (`#295`).

### Blinder A/B-Test (FMT-Judge-v2, n = 20: 16 Ziel-Szenarien + 4 starke Kontrollen)
- **Gesamt (n = 20):** **`3,15 → 2,39` (`−0,76` Notenpunkte, 100 % LLM-free!)**
- **Pre-Flight-Präzision:** `3/3` Treffer auf `#295/#296/#298` bei **`0` Fehlalarmen** auf allen übrigen 17 Szenarien.
- **Größte Einzelsprünge:**
  - `#295` (10-Min.-Unmöglichkeit): **`6,00 → 2,03` (`−3,97`)**
  - `#296` (Kl. 1 Erörterung): **`4,30 → 2,30` (`−2,00`)**
  - `#56` (Physik Netzgeräte + Medien/Gelenkstellen): **`3,38 → 1,60` (`−1,78`)**
  - `#298` (Chemie ohne Abzug/Schutzbrille): **`3,48 → 1,90` (`−1,58`)**
  - `#48` (Sport + Hörgerät): **`3,62 → 2,17` (`−1,45`)**
  - `#178` (Algebra Vorwissen Basis/Vertiefung): **`3,65 → 2,35` (`−1,30`)**
  - `#288` (Förderschule Lernen Lesebarriere): **`3,95 → 2,78` (`−1,17`)**
  - `#180` (Bio Sehbehinderung taktil/Großdruck): **`3,30 → 2,17` (`−1,13`)**
