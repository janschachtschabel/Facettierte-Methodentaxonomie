# FMT 4.1 – Vollständiger Entwicklungsweg & Entwickler-Übergabe (Golddaten-Kalibrierung → Katalogschließung → Note-1-Architektur)

**Stand:** 2026-12-14  
**Branches:**
- **`ketten-fix`** (`48d7787`): Stabiler Meilenstein (`26` aktive Ketten, `363` Bausteine, `2,55` Delta-Judge, `18/20` Holdout)
- **`ketten-fix-v2-sprint`** *(aktueller Stand)*: Vollständiger Weiterbau (`29` aktive Ketten, `364` Bausteine aktiv/kuratiert, Fix 2 E50 live in `/api/v1/plan`, Fix 3 Anti-Doppel-Input & `> 120 Min.` Rhythmisierung, `299/300` formal gültig, `0×` Note 5–6)

**Zweck dieses Dokuments:** Nachvollziehbare, chronologische Gesamtdokumentation aller vier Entwicklungsphasen — von der isolierten Golddaten-Vermessung der Kettenwahl (Stufe 1) über die 65-Facetten-Kalibrierung der Methodenwahl (Stufe 2) und die Katalogschließung nach Bildungsbereichen bis zur Umsetzung & Evaluation der **3 Note-1-Architektur-Fixes** (inkl. deutschfähiger Reranker-Testmatrix).

---

## Gesamtfortschritt über alle 4 Phasen (Kennzahlen-Übersicht)

| Kennzahl | Ausgangsstand `main` (`937aff5`) | Nach Phase 1+2 (`ketten-fix` Baseline) | Nach Phase 3 (`ketten-fix-v2-sprint`, `364` Bl., `29` Ketten) | **Phase 4 Pilot (3-Säulen-Prototyp, `n = 20` blind)** |
|---|---:|---:|---:|---:|
| **Stufe 1: Kettenwahl Exact (`n = 293`)** | `42,3 %` | `72,7 %` CV / `69,9 %` Live | **`+49,1 Pp` Bootstrap-Lift** (`+46,8 Pp` Acc) | — |
| **Stufe 1: Ungesehener Holdout `GS01–GS20`** | `15/20 (75,0 %)` | `18/20 (90,0 %)` (`20/20` det.) | **`18/20 (90,0 %)`** (`19/20` did., `20/20` det.) | — |
| **Stufe 2: Methoden-Gold (`259` Schritte)** | `68,7 %` Acc-1 (`2,7 %` Uns-1) | **`72,2 %` Acc-1** (`1,9 %` Uns-1, `89,6 %` Top-3) | **`72,2 %` Acc-1** | *(Ziel Gate C: `≥ 82 %`)* |
| **Aktive Ketten / Bausteine** | `21` / `346` | `25` / `346` | **`29` / `364`** (`+18` neue kanonische Profile) | `29` / `364` |
| **300er-Live: Formale Gültigkeit** | — | `298/300 (99,3 %)` | **`299/300 (99,7 %)`** | **`20/20 (100 %)`** |
| **300er-Live: `kette_passt`** | `281/300 (93,7 %)` | `284/300 (94,7 %)` | **`285/300 (95,0 %)`** | `20/20 (100 %)` |
| **300er-Live: Gesamt-Schulnote (Judge v2)** | `2,60` | `2,58` | **`2,57`** (frischer Volllauf) | **`3,30 → 1,84` (`−1,46` Lift!)** |
| **300er-Live: Ausreißer Note 5–6** | `8` | `1` (`0×` Note 6) | **`0` (`0×` Note 5, `0×` Note 6!)** | **`0`** |
| **300er-Live: Stufenverstöße** | `17` (`12` Primar) | `13` (`10` Primar) | **`4`** (`2` Primar, `0` BS/HS/Sek II/EB) | `2 → 1` |
| **300er-Live: Primarstufe Ø (`n = 51`)** | `3,10` | `2,84` | **`2,54` (`−0,56`)** | **`2,63 → 1,68`** |
| **E50-Differenzierung in `/api/v1/plan`** | nicht angeschlossen | nicht angeschlossen | **`36/300` live ausgespielt** *(Fix 2 umgesetzt)* | `8/20` aktiv (Inklusion `3,38 → 1,94`) |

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

### 4.2 Direkt umgesetzte deterministische Fixes (bereits live auf `ketten-fix-v2-sprint`, 0 LLM)
1. **Fix 2 — E50-Binnendifferenzierung live in `/api/v1/plan`:**
   - `packages/fmt-core/src/differentiationMatrix.ts`: `MATRIX_TRAIT_RULES` erweitert um *geringe Deutschkenntnisse/Sprachbarriere*, *kaum Lesekompetenz/Alphabetisierung*, *UK/Talker*, *Dyskalkulie*, *Geistige Entwicklung/FSP GE*, *Förderschule Hören/Gebärden*, *Feinmotorik*.
   - `apps/server/src/routes/api.ts`: `/api/plan` (`/api/v1/plan`) hängt jetzt automatisch `binnendifferenzierungE50` (erkannte Merkmale, didaktisches Profil, Top-5 E50-Maßnahmen, Zugangsausschlüsse) an die Plan-Antwort an.
   - **Verifikation:** E50-Erkennung stieg im 20er-Pilot um `+50 %` (`4/20 → 6/20`, `#286` erkennt jetzt `5` Merkmale!) und greift live in **`36/300 (12,0 %)`** aller 300 Szenarien — bei **`13/13` grünen FMT-4-Tests**.
2. **Fix 3 — Anti-Doppel-Input & Block-Rhythmisierung (`> 120 Min.`):**
   - `packages/fmt-core/src/zuordnung.ts`: `+4,0`-Malus gegen zwei aufeinanderfolgende Frontal-/Vortragsphasen im Hauptablauf + gekapselter Binnenrhythmisierungs-Hinweis strikt ab `zeitMin > 120` (Einzel- & Doppelstunden `≤ 105 Min.` bleiben bit-identisch!).
   - *Offener Entwickler-Hinweis für den nächsten Schritt:* Bei `mentioned`-Zusatzphasen (z. B. `:vorlesung-klassisch` in `#232`, `#244`, `#252`) wird die Zusatzphase erst *nach* der Hauptschleife eingefügt (aktuell noch `3/300` Doppel-Vorträge) — diese Prüfung sollte künftig auch in der `mentioned`-Platzierung (Zeile ~2950) greifen.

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
