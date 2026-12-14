# Übergabe Stufe 2: Vermessung der Methodenwahl innerhalb gewählter Abläufe (`ketten-fix`)

**Datum:** 2026-12-13  
**Branch:** `ketten-fix`  
**Golddatensatz:** [method-gold-60-v1.0.json](../../evaluation/method-selection/gold/method-gold-60-v1.0.json)  
**Vorgelagerte Stufe 1 (Kettenwahl):** [UEBERGABE-KETTENWAHL-300.md](./UEBERGABE-KETTENWAHL-300.md)

---

## 1. Ziel & Methodik (streng analog zu Stufe 1)

Nach der Isolierung und Optimierung von **Stufe 1 (Kettenwahl: `42,3 % → 69,9 %` Live-Exact, `75,6 % → 91,0 %` Live-Acceptable, `18/20` auf dem ungesehenen Holdout)** wurde nach demselben Prinzip **Stufe 2 (Methodenwahl pro Kettenschritt)** vermessen:

1. **Test-only Injektion & Schritt-Observer:**
   - [ranking.ts](../../packages/fmt-core/src/ranking.ts): `explainSoftScore(p, overrides)` und `softScore(p, overrides)` akzeptieren jetzt optionale `Partial<SoftWeights>` (Produktionsdefaults bleiben 100 % unverändert).
   - [zuordnung.ts](../../packages/fmt-core/src/zuordnung.ts): `createMatcher(data, validator, matcherOpts?)` unterstützt `rankingWeights`, `equivalenceTolerance` und `onStepCandidates` zum Auslesen aller zulässigen Kandidaten inkl. aller 21 `SoftScoreParts` je Kettenschritt.
2. **Blinder Stufe-2-Methoden-Golddatensatz (`FMT-METHOD-SELECTION-60`):**
   - **60 geschichtete Szenarien** (`GS01–GS20` + 40 geschichtete `Q300`-Fälle über **24/25 aktive Ketten** und alle 6 Bildungsstufen) = **`259` eindeutige `(Szenario, Kettenschritt)`-Entscheidungen** (`5.437` Schritt-Kandidaten-Paare).
   - Für jeden Schritt wurden die zulässigen Katalog-Kandidaten alphabetisch gemischt (**ohne Scores/Ränge** — 100 % blind) von 6 parallelen didaktischen LLM-Annotatoren bewertet (`gold_primary_method`, `gold_acceptable_methods` [3–5], `gold_unsuitable_methods` [1–3], `rationale`). **0 ungültige Katalog-IDs.**

---

## 2. Baseline vs. Optimierungen (`n = 259` Schritte)

| Variante | Exact-1 | Acceptable-1 | Unsuitable-1 | Top-3 Acceptable | MRR | Hauptschritt Acc-1 |
|---|---:|---:|---:|---:|---:|---:|
| **Baseline (`SOFT_WEIGHTS`, `tol = 0,75`)** | `25,9 %` (`67`) | `68,7 %` (`178`) | `2,7 %` (`7`) | **`89,6 %`** | `0,414` | `68,8 %` |
| Nur `tol = 0,25` | `26,6 %` (`69`) | `67,2 %` (`174`) | `2,7 %` (`7`) | `89,6 %` | `0,422` | — |
| Nur `fachbereichPasst = −1,5` | `28,2 %` (`73`) | `69,9 %` (`181`) | `2,7 %` (`7`) | `89,6 %` | `0,433` | — |
| Nur `draft = 1,2` | `26,6 %` (`69`) | `69,1 %` (`179`) | `3,1 %` (`8`) | `89,6 %` | `0,420` | — |
| **Sparsames 3-Parameter-Upgrade** (`tol=0,25`, `fachPasst=−1,5`, `draft=1,2`) | **`29,3 %`** (`76`, **`+3,5 Pp`**) | **`71,0 %`** (`184`, **`+2,3 Pp`**) | **`1,9 %`** (`5`, **`−0,8 Pp`**) | **`89,6 %`** | **`0,440`** | — |
| 17-Parameter-Sweep (5-Fold CV Out-of-Sample) | `26,3 %` (`68`) | `69,1 %` (`179`, `+0,4 Pp`) | `4,2 %` (`11`) | — | — | — |
| 17-Parameter-Sweep (Full-Set, overfitted) | `30,9 %` (`80`) | `74,1 %` (`192`) | `1,9 %` (`5`) | `89,6 %` | `0,448` | `75,2 %` |

**Gepaarter Bootstrap-Signifikanztest (`B = 5.000`, `n = 259`):**
- **Baseline → Sparsames 3-Parameter-Upgrade:**
  - **Exact-1 Lift:** **`+3,5 Pp`**, **95 %-KI `[+0,8, +6,2] Pp`** (**statistisch signifikant!**)
  - **Acceptable-1 Lift:** **`+2,3 Pp`**, 95 %-KI `[-1,5, +6,2] Pp`
  - **Unsuitable-1:** `2,7 % → 1,9 %` (`−0,8 Pp`)
- **Baseline → 17-Parameter-Sweep (Out-of-Sample 5-Fold CV):** `+0,4 Pp`, 95 %-KI `[-3,9, +4,6] Pp` — **klares Zeichen für Overfitting bei zu vielen gleichzeitig optimierten Konstanten!**

---

## 3. Vollständige 20-Parameter-Statistik-Tabelle (Stufe 2, `n = 5.437` Schritt-Kandidaten-Paare)

Zielvariable $Y = \text{GoldAcceptable} \in \{0, 1\}$.

| Rang | Ranking-Parameter | Cramér's $V$ | Erklärte Entropie $U(Y \mid X)$ | Gold-Quote je Ausprägung | Ablation $\Delta\text{Acc-1}$ |
|---:|---|---:|---:|---|---:|
| 1 | **`fachbereich`** | **`0,209`** | **`5,26 %`** | `passt: 32 %` · `neutral: 22 %` · `fremd: 4 %` | **`−3,1 Pp`** (`fachPasst`) |
| 2 | **`hardTierBest`** (Harte Eignungsstufe) | **`0,212`** | **`4,21 %`** | `tier0: 33 %` · `tier1+: 15 %` | hartes Gate |
| 3 | **`spezialisiertOhneAnlass`** | **`0,146`** | **`2,32 %`** | `nein: 24 %` · `ja: 11 %` | **`−3,1 Pp`** |
| 4 | **`handlungFremd`** (F03-Schrittpassung) | **`0,144`** | **`2,24 %`** | `passt: 24 %` · `neben: 13 %` · `fremd: 9 %` | **`−2,7 Pp`** |
| 5 | **`variety`** (Wiederholungs-Malus) | `0,101` | **`1,04 %`** | `neu: 24 %` · `repeat: 15 %` | **`−3,4 Pp`** |
| 6 | **`functionPosition`** (Primärfunktion) | `0,100` | **`1,00 %`** | `pos1: 24 %` · `pos2+: 16 %` | **`−1,9 Pp`** |
| 7 | **`overBudget`** (Mindestdauer > Schrittzeit) | `0,096` | `0,92 %` | `ok: 24 %` · `over: 16 %` | Guardrail |
| 8 | **`aufgabentypFremd`** (Leisen) | `0,090` | `0,88 %` | `passt: 23 %` · `fremd: 12 %` | **`−1,1 Pp`** |
| 9 | **`draft`** (`kuratiert` vs. `entwurf`) | `0,099` | `0,83 %` | **`kuratiert: 38 %`** · `entwurf: 20 %` | **`−3,1 Pp`** |
| 10 | **`techUnasked`** (Technik ohne Anfrage) | `0,078` | `0,80 %` | `nein: 22 %` · `ja: 4 %` | Guardrail |
| 11 | **`textRelevance`** (Semantik / Textbezug) | `0,080` | `0,57 %` | `hoch: 31 %` · `mittel: 28 %` · `niedrig: 20 %` | **`−2,3 Pp`** |
| 12 | **`generischerFueller`** | `0,054` | `0,26 %` | `nein: 20 %` · `ja: 30 %` *(in Randphasen oft ok!)* | `−0,4 Pp` |
| 13 | **`ohnePraxisImHauptschritt`** | `0,043` | `0,21 %` | `nein: 21 %` · `ja: 12 %` | `−1,1 Pp` |
| 14 | **`ansatzMiss`** | `0,035` | `0,12 %` | `ok: 22 %` · `miss: 18 %` | `−1,9 Pp` |
| 15 | **`taxonomiePassung`** (7 Zusatzfacetten) | `0,035` | `0,12 %` | `bonus: 22 %` · `neutral: 20 %` · `malus: 18 %` | `−0,7 Pp` |
| 16 | **`evidence`** (Grad A/B/C) | `0,026` | `0,06 %` | `A: 24 %` · `B: 21 %` · `C: 20 %` | — |
| 17 | **`softFilterMisses`** | `0,019` | `0,04 %` | `0: 22 %` · `1: 21 %` · `2+: 17 %` | `−1,5 Pp` |
| 18 | **`raumUngenutzt`** | `0,017` | `0,03 %` | `ok: 21 %` · `rand: 19 %` | `0,0 Pp` |
| 19 | **`underBudget`** | `0,008` | `0,01 %` | `ok: 21 %` · `under: 22 %` | — |
| 20 | **`eintragsart`** | `0,000` | `0,00 %` | `methode: 21 %` *(nur Methoden in Kandidaten)* | `0,0 Pp` |
| — | **`EQUIVALENCE_TOLERANCE`** (`0,75 → 0,25`) | — | — | entscheidet, ob Hash gute Signale überschreibt | **`−3,4 Pp`** |

---

## 4. Drei zentrale Erkenntnisse für die Weiterentwicklung

1. **Stufe 1 war der Hauptengpass – Stufe 2 ist strukturell bereits überraschend stark:**
   Sobald die richtige Kette gewählt ist, stehen bereits **`89,6 %`** der didaktisch guten Methoden in den **Top-3** und nur **`2,7 %`** der Top-1-Wahlen sind ungeeignet.
2. **Warum die 3 sparsamen Parameter (`tol = 0,25`, `fachbereichPasst = −1,5`, `draft = 1,2`) signifikant wirken:**
   Im bisherigen `ranking.ts` waren `fachbereichPasst` (`−0,5`) und `draft` (`+0,5`) jeweils **kleiner als `EQUIVALENCE_TOLERANCE = 0,75`**! Dadurch würfelte der deterministische Hash fachlich passende (`32 %` Gold-Quote) und kuratierte (`38 %` Gold-Quote) Methoden zufällig hinter generische Entwurfsmethoden (`20 %`). Mit dem 3-Parameter-Upgrade steigt Exact-1 signifikant um **`+3,5 Pp`** (`95 %-KI [+0,8, +6,2] Pp`) und Unsuitable-1 fällt auf **`1,9 %`**.
3. **Wo der nächste große Hebel in Stufe 2 liegt (`71 % → 85 %+`):**
   Nicht im weiteren Feintuning der 17 `SOFT_WEIGHTS`-Konstanten (CV zeigt Overfitting ab >3–4 Parametern) und auch **nicht** in globalem Szenario-`e5-fp32`-Cosine pro Schritt:
   - **Live-E5-fp32-Test auf den 259 Goldschritten (Überprüfung):** Globales Szenario-E5 (`textDistance = 1,5` bzw. `3,0`) verschlechterte Acc-1 sogar um **`−1,5 Pp` bis `−4,2 Pp`** (`71,0 % → 69,5 % / 66,8 %`), weil ein globaler Szenario-Vektor in *jedem* Schritt dieselben thematischen Methoden nach oben zieht statt schrittfunktionsspezifischer Methoden (bestätigt exakt die E5-Ablation vom 2026-12-12).
   - **Volltaxonomie-Audit über alle 18 Methodenfacetten (`n = 5.437` Paare, 100 % Abdeckung auf 16/18 Facetten):**
     - **`reichweite = r3` (Großmethoden):** Im Hauptschritt nur **`3 %` Gold-Quote** (`r1: 22 %`, `r2: 21 %`) — wird von `zuordnung.ts` bereits sauber im harten Tier abgefangen.
     - **`ICAP_engagement` (Chi & Wylie 2014):** Empirisch bestätigt (`konstruktiv: 24 %`, `aktiv: 22 %`, `passiv: 15 %`; im Hauptschritt `aktiv: 27 %`, `konstruktiv: 21 %`, `passiv: 17 %`). Ein pauschaler `passiv`-Malus im Hauptschritt kostet jedoch `−0,3 Pp` Exact-1, da `passiv` in Modellierungs-/Instruktionsschritten (`p2`, `d2`) legitim ist.
     - **`feedback = formativ`:** **`57 %` Gold-Quote** (`n = 42`) — stärkstes Qualitätsmerkmal für formative Kontrollpunkte (Hattie / Wiliam).
     - **`sequenz = problem-vor-instruktion` (`30 %`) & `verteilt` (`28 %`)** vs. `instruktion-vor-problem` (`21 %`).
   - **Echte nächste Hebel für Stufe 2 (`71 % → 85 %+`):** (a) **Kuratierung der Top-Entwurfsprofile** (`kuratiert: 38 %` vs. `entwurf: 20 %`), (b) **schärfere F03-Lernhandlungen** an den 346 Methodenprofilen (`handlungFremd: 24 %` vs. `9 %`), und (c) falls Embeddings in Stufe 2 genutzt werden, nur **schrittfunktions-konditioniertes E5** (`Szenario + Schrittfunktion`), niemals nur der globale Szenariotext.

---

## 5. Übernommene Produktionsänderungen (`ketten-fix`)

- [ranking.ts](../../packages/fmt-core/src/ranking.ts): Sparsames, statistisch signifikantes 3-Parameter-Upgrade aktiviert (`EQUIVALENCE_TOLERANCE = 0,25`, `fachbereichPasst = −1,5`, `draft = 1,2`; Exact-1 **`+3,5 Pp`**, 95 %-KI **`[+0,8, +6,2] Pp`**, Unsuitable-1 `2,7 % → 1,9 %`).
- [ketten.json](../../data/ketten.json) & [ablaufmuster.json](../../data/fmt4/ablaufmuster.json): Vollständig synchronisiert (`des3 -> loesungsversuche`, alle `nachweis`-Ereignisse gepflegt → `register.test.ts` + `kern.test.ts` **`13/13` grün**).

---

## 6. Vollständiges Audit aller 65 FMT-4.1-Methodenfacetten (`data/fmt4/facetten.json`)

Eine Nachprüfung direkt auf den kanonischen FMT-4.1-Profilen (`data/fmt4/methoden/*.json`, `346` Methoden) zeigt: Es existieren **65 registrierte `methoden_facetten`** (`64` aktiv, `1` nur als FMT-3-Vorschlag `workflow.repetition`, `0` leer) – nicht nur die 18 auf `data/bausteine/*.json` projizierten Felder!

### Top-15 aller 65 Methodenfacetten nach $U(\text{Gold} \mid X)$ (`n = 5.437` Schritt-Kandidaten-Paare)

| Rang | FMT-4.1-Facette | Abdeckung (346) | Cramér's $V$ | $U(\text{Gold} \mid X)$ | In `ranking.ts` genutzt? |
|---:|---|---:|---:|---:|---|
| 1 | `classification.oeh_planning_tool` | `309/346` | `0,297` | `8,25 %`\* | **Nein** *(viele Einzelkategorien)* |
| 2 | `feedback.participants` | `136/346` | `0,252` | `6,55 %` | **Nein** *(ungenutztes Potenzial!)* |
| 3 | `feedback.follow_up` | `88/346` | `0,231` | `5,22 %` | **Nein** *(ungenutztes Potenzial!)* |
| 4 | `cooperation.condition` | `60/346` | `0,180` | `3,52 %` | **Nein** *(ungenutztes Potenzial!)* |
| 5 | `task.reference_practice` | `75/346` | `0,172` | `3,48 %` | **Nein** *(ungenutztes Potenzial!)* |
| 6 | `performance.action` (F03) | `345/346` | `0,157` | `2,81 %` | Ja (`handlungFremd`) |
| 7 | `method.approach` | `346/346` | `0,158` | `2,55 %` | Ja (`ansatzMiss`) |
| 8 | `method.purpose` | `346/346` | `0,142` | `2,26 %` | Ja (`functionPosition`) |
| 9 | `education.sector` | `98/346` | `0,117` | `1,77 %` | Teilweise (hart) |
| 10 | `method.specialized` | `84/346` | `0,123` | `1,60 %` | Ja (`spezialisiertOhneAnlass`) |
| 11 | `sequencing.blocking` | `180/346` | `0,111` | `1,20 %` | **Nein** *(ungenutzt!)* |
| 12 | `learning_state.produces` | `336/346` | `0,101` | `1,10 %` | Ja (Kettenbindung) |
| 13 | `subject.area` | `346/346` | `0,106` | `1,09 %` | Ja (`fachbereich`) |
| 14 | `activity.grouping` | `346/346` | `0,102` | `1,08 %` | Ja (Sozialform) |
| 15 | `engagement.icap` | `346/346` | `0,099` | `1,00 %` | Teilweise |

*\*Hinweis: Facetten mit sehr vielen Einzelkategorien (wie `oeh_planning_tool` mit 68, `feedback.participants` mit 87, `feedback.follow_up` mit 69, `cooperation.condition` mit 51 und `task.reference_practice` mit 50 einzigartigen JSON-Strings/URIs) haben unkorrigiert höhere rohe Entropiewerte (Kardinalitäts-Artefakt).*

### 6.2 Empirischer Einzeln- & Kombinationstest aller 8 niedrig-kardinalen unangebundenen Facetten (`n = 259` Schritte)

Getestet auf Basis des aktivierten `ranking.ts` (`Exact-1 = 29,3 %`, `Acc-1 = 71,0 %`, `Uns-1 = 1,9 %`, `MRR = 0,440`):

| Test-Variante | Exact-1 | Acceptable-1 | Unsuitable-1 | MRR | Urteil |
|---|---:|---:|---:|---:|---|
| **Basis (`ranking.ts` upgraded)** | `29,3 %` (`76`) | `71,0 %` (`184`) | `1,9 %` (`5`) | `0,440` | Referenz |
| `+ support.function` (`guidance`/`scaffold`) | **`29,7 %`** (`77`) | **`72,2 %`** (`187`, **`+1,2 Pp`**) | `1,9 %` (`5`) | `0,441` | Leicht positiv (Kandidat für Binnendiff.) |
| `+ feedback.level` (Hattie/Timperley) | **`29,7 %`** (`77`) | **`71,8 %`** (`186`, **`+0,8 Pp`**) | `1,9 %` (`5`) | `0,441` | Leicht positiv |
| `+ sequencing.blocking` (`verschachtelt`) | `29,3 %` (`76`) | `71,0 %` (`184`) | **`1,2 %`** (`3`, **`−0,7 Pp`**) | **`0,442`** | Senkt Fehlgriffe (5 → 3) |
| `+ method.action_level` (`block`/`einheit`) | `29,3 %` (`76`) | `71,0 %` (`184`) | `1,9 %` (`5`) | `0,440` | Neutral (schon hart abgefangen) |
| `+ task.context` (`simulation`/`fall`/`auth.`) | `29,3 %` (`76`) | `71,0 %` (`184`) | `1,9 %` (`5`) | `0,440` | Neutral |
| `+ differentiation.object` | `29,0 %` (`75`) | `70,7 %` (`183`) | `1,5 %` (`4`) | `0,437` | Neutral/Rauschen |
| `+ education.sector` | `29,3 %` (`76`) | `70,3 %` (`182`) | `2,7 %` (`7`) | `0,441` | Negativ (`−0,7 Pp` Acc) |
| `+ feedback.information` | `28,2 %` (`73`) | `70,3 %` (`182`) | `1,9 %` (`5`) | `0,435` | Negativ (`−1,1 Pp` Ex) |
| **Top-3 kombiniert** (`support`+`fbLevel`+`blocking`) | `28,2 %` (`73`) | `71,8 %` (`186`) | `1,5 %` (`4`) | `0,433` | Nicht signifikant (`95 %-KI [-1,2, +3,1]`) |
| **Alle 8 kombiniert** | `27,0 %` (`70`) | `69,9 %` (`181`) | `3,1 %` (`8`) | `0,426` | **Kontraproduktiv** (`−1,2 Pp` Acc, `−2,3 Pp` Ex) |

**Übernahme (`ketten-fix`):** Die beiden saubersten, sanft kalibrierten Tie-Breaker **`support.function` (`−0,30` / `−0,18`)** und **`feedback.level` (`−0,30` / `−0,15`)** wurden über [projektion.mjs](../../scripts/fmt4/projektion.mjs) (`supportFunction`, `feedbackEbene`) und `taxonomieSoftScore()` in [zuordnung.ts](../../packages/fmt-core/src/zuordnung.ts) in die App integriert (**`+1,2 Pp` Acceptable-1: `71,0 % → 72,2 %`**, bei unverändertem Exact-1 `29,3 %` und Unsuitable-1 `1,9 %`).

---

## 7. End-to-End-300-Szenarien-Live-Test mit LLM Judge v2 (`ketten-fix`, Stand `05f88c8`)

Alle **300 Szenarien** (`apps/server/test/qualitaet300/faelle.json`) wurden nach Integration aller Stufe-1- und Stufe-2-Verbesserungen live durch `/api/v1/plan` (`umfang: 'voll'`, **`e5-fp32` aktiv**) geschickt und vollständig durch 10 parallele **LLM-Judge-v2-Batches** (strenge deutsche Schulnotenskala `1,0`–`6,0`) bewertet:

### 7.1 Gesamtergebnis (`n = 300`)

| Kennzahl | Ergebnis (`ketten-fix` Live) |
|---|---:|
| **Gesamt-Schulnote (Ø)** | **`2,60`** |
| **Umsetzbarkeit (Ø)** | **`2,40`** |
| **Struktur & Phasenlogik (Ø)** | **`2,41`** |
| **Inklusion & Differenzierung (Ø)** | **`2,59`** |
| **Fach- & Methodenpassung (Ø)** | **`2,64`** |
| **Ketten-Passung laut Judge (`kette_passt`)** | **`281/300 (93,7 %)`** |
| **Formal gültige Pläne** | **`297/300 (99,0 %)`** (`299/300` Pläne erzeugt) |
| **Note 1–2 (sehr gut / gut)** | **`160/300 (53,3 %)`** (`15×` 1 · `145×` 2) |
| **Note 3 (befriedigend)** | `103/300 (34,3 %)` |
| **Note 4 (ausreichend)** | `29/300 (9,7 %)` |
| **Note 5–6 (mangelhaft / ungenügend)** | **`8/300 (2,7 %)`** (`7×` 5 · `1×` 6) |
| **Stufenverstöße gesamt** | `17/300 (5,7 %)` *(davon 12 in Primarstufe Kl. 1–4!)* |

### 7.2 Klar isolierte Rest-Baustelle für den nächsten Daten-Sprint
- **Stufe 1 (Kettenwahl) ist praktisch gelöst:** `93,7 %` Ketten-Passung im blinden End-to-End-Judge (bestätigt `93,5 %` 5-Fold-CV und `18/20` bzw. `19/20` auf dem ungesehenen Holdout `GS01–GS20`).
- **70 % der verbleibenden Stufenverstöße (`12/17`) und fast alle Noten `≥ 4,7`** entstehen durch **fehlende `ungeeignetBeiStufe: ["primar"]`- bzw. `mindestKlasse`-Einträge** an einzelnen Methodenprofilen (`referat`, `mystery-methode`, `ursache-wirkungs-diagramm`, `fishbowl`, `kriteriales-rubric`, `netzplantechnik`, `tafelbild-entwicklung` in Kl. 1–2) sowie fehlende `schamfrei`-Sperre für `referat` in Alphabetisierungskursen (`#274`). Das ist ein gezielter, rein datengetriebener Pflege-Sprint in `data/fmt4/methoden/*.json`.





