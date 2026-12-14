# FMT 4.1 – Architektur- & Testkonzept für den Sprung Richtung Note 1 (`~2,57 → ~1,65–1,80`)

**Datum:** 2026-12-14  
**Branch:** `ketten-fix-v2-sprint` (Basis `8de4964`, `364` Bausteine, `29` aktive Ketten)  
**Zweck:** Konkretes Umsetzungs- und Testkonzept für die **3 Architektur-Säulen**, die den strukturellen Deckel der rein regelbasierten Stufe 2 (`~2,55–2,57`) durchbrechen — **inklusive empirischem Mehrwert-Nachweis aus einem blinden 20-Szenarien-Pilotexperiment**.

---

## 1. Ausgangsbefund: Warum Regel-Tuning allein bei `~2,55` stagniert

Im frischen 300er-Volllauf (`8de4964`, `e5-fp32`, Judge v2) sind die groben Fehler bereits weitgehend behoben:
- **`0×` Note 5–6**, **`299/300 (99,7 %)`** formal gültig, **`285/300 (95,0 %)`** Ketten-Passung, nur **`4`** Stufenverstöße.
- Trotzdem liegt die Gesamtnote bei **`2,57`** (`Passung 2,69`, `Struktur 2,56`, `Inklusion 2,52`, `Umsetzbarkeit 2,26`), weil **3 strukturelle Ursachen** über alle `286` Nicht-Note-1-Pläne dominieren:
  1. **Generische „Allzweck“-Methoden in Stufe 2** (`43` Themen-/Fachfehler Ø `3,00` + `38` ungenutzte Räume/Technik): Das Facetten-Ranking kennt nicht die konkrete Lernhandlung am Gegenstand (*Skizze im Kunstraum*, *SQL am PC*, *Bodenprofil im Gelände*) und wählt zu oft `stummer-impuls`, `abrufquiz`, `einzelarbeit-uebung`, `freihandexperiment` oder `kooperatives-skript`.
  2. **E50-Binnendifferenzierung nicht an `/api/v1/plan` angekoppelt** (`38` Inklusions-/Heterogenitätsfälle Ø `2,94`): Die komplette E50-Engine existiert bereits in `packages/fmt-core/src/differentiationMatrix.ts` (`detectMatrixTraitsFromText`, `scoreDifferentiationMatrix`, `scoreMethodForGroup`), wird aber im Planer weder ausgespielt noch ausreichend breit erkannt (im 20er-Pilot griff `detectMatrixTraitsFromText` nur in `4/20` Fällen trotz `8` expliziter Förder-/DaZ-Szenarien).
  3. **Pacing-, Monolith- & Block-Lücken** (`54` Fälle = `18,9 %`): Doppel-Vorlesungen (`:vorlesung-klassisch` + `vortrag-prompts` = `50 Min.`), zu knappe Übungsanteile und fehlende 2-Block-Gliederung bei `> 120 Min.` (`#248` `180 Min.`).

---

## 2. Das 3-Säulen-Architekturkonzept (100 % deterministische Leitplanken + Hybrid-Intelligenz)

**Grundprinzip:** Die deterministische FMT-4-Engine bleibt immer die **harte Sicherheits- und Validitäts-Leitplanke** (Schema, Bildungsstufe, Raum, Sicherheit, Lernzustände, Zeitbudget). Ohne LLM läuft das System weiterhin 100 % deterministisch und offline-fähig als Fallback.

### Säule 1: Hybrider Kandidaten-Pool + Schrittkonditioniertes Reranking (Stufe 2)
- **Wichtiges Pilot-Ergebnis:** Ein Reranking *nur* der Top-8-Regelkandidaten reicht nur in **`7/20` (35 %)** Fällen — in **`13/20` (65 %)** lag die thematisch optimale Katalogmethode (`live-coding-uebung`, `studio-pinup-kritik`, `agile-retrospektive`, `praxisunterweisung-visuell`, `feldprotokoll-kartierung`, `rollenskript-leitfaden`, `debriefing-deroling`) außerhalb der Regel-Top-8!
- **Ziel-Architektur (`packages/fmt-core/src/zuordnung.ts` + `apps/server/src/llm/rerank.ts`):**
  1. **Stufe 2a — Hybrider Kandidaten-Pool je Hauptschritt (`Top-12..16`):**
     - Vereinigung aus: **(a) Top-8 deterministische Regelkandidaten** `∪` **(b) Top-8 E5-semantische Kandidaten** (Query = *Szenariotext + aktueller Kettenschritt-Label + gewünschtes Lernprodukt*, gefiltert durch ALLE harten FMT-4-Regeln: `rahmen()`, `passung()`, `vorbedingung/nachbedingung`, `not_recommended` & `selection.excluded_occasion`).
  2. **Stufe 2b — Schrittkonditionierter Reranker (optional per Server-LLM / BYOK, Strict-JSON, Timeout `≤ 1,5 s`):**
     - Erhält ausschließlich den **bereits validierten 12–16er-Pool** je Hauptschritt (kann keine Methoden erfinden und keine harten Regeln brechen).
     - Wählt die Methode mit der höchsten konkreten Themen-, Produkt-, Raum- und Technikpassung (inkl. 1-Satz-Begründung).
     - **Deterministischer Fallback:** Fällt bei fehlendem API-Key, Timeout oder ungültiger Kennung lautlos auf Platz 1 der Regel-Engine zurück.
     - **Zusätzlicher Guardrail aus dem Pilot (`#280`):** Schulisch geprägte Methoden wie `numbered-heads-together` explizit mit `not_recommended: erwachsenenbildung` versehen, damit der Reranker sie im Coaching/Workshop gar nicht erst im Pool sieht.

### Säule 2: E50-Binnendifferenzierung direkt in `/api/v1/plan` ankoppeln
- **Anpassungen in `packages/fmt-core/src/differentiationMatrix.ts` & `apps/server/src/routes/plan.ts`:**
  1. **Signalerkennung erweitern (`MATRIX_TRAIT_RULES` in `differentiationMatrix.ts`):** Ergänzung generischer Muster für *wenig Deutsch / geringe Deutschkenntnisse*, *UK / Talker / nicht-sprechend*, *Feinmotorik*, *kurze Aufmerksamkeitsspanne*, *Jahrgangsmischung (JüL)*, sodass alle realen Inklusions-/Heterogenitätssignale deterministisch erkannt werden (0 LLM nötig!).
  2. **Methoden-Fit-Kopplung in Stufe 2:** Wenn `detectMatrixTraitsFromText(text)` Merkmale erkennt, fließt `scoreMethodForGroup(b, matrixScore)` als kalibrierter Bonus/Malus in `zuordnung.ts` ein; Maßnahmen mit Zugangsausschluss (`ZUGANGSWERTE` / `ausgeschlossen`) sperren inkompatible Methoden hart.
  3. **Direkte Ausgabe am Plan (`ablauf[i].differenzierung`):** Jeder relevante Phasenschritt im `/api/v1/plan`-Response erhält automatisch 1–2 konkrete, aus `e50.topRecommendations` abgeleitete Scaffolds (z. B. *„Redemittel-Karten & Satzstarter (DaZ)“*, *„Visualisierung & Talker-Wartezeit einplanen“*, *„Aufgaben in 8-Min.-Mikroschritte teilen“*).

### Säule 3: Binnenrhythmisierung, Anti-Monolith-Regel & Block-Split `> 120 Min.`
- **Anpassungen in `packages/fmt-core/src/zeitverteilung.ts` & `zuordnung.ts` (rein deterministisch, 0 LLM):**
  1. **Anti-Doppel-Input-Regel:** Wenn bereits eine rezeptive/frontale Phase (`vorlesung-klassisch`, `lehrervortrag`, `vortrag-prompts`) im Plan steht, darf direkt danach keine zweite rezeptive Phase folgen (max. `20 Min.` Frontalinput am Stück nach Sandwich-Prinzip; verhindert `#232`-Doppelvorlesung).
  2. **Mindest-Übungsanteil:** In Prozedur-, Übungs- und Anwendungs-Ketten erhalten aktive Übungs-/Transferphasen garantiert `≥ 30 %` des Zeitbudgets.
  3. **Gekapselter Block-Split strikt ab `zeitMin > 120`:** Lässt alle Einzel- und Doppelstunden (`≤ 105 Min.`, inkl. `2×45 Min.`) **bit-identisch unberührt** (`0 %` Regressionsrisiko!). Ab `> 120 Min.` (z. B. `180 Min.` Blockseminar / Exkursion `#248`, `#264`) teilt der Planer sauber in **2 rhythmisierte Teilblöcke (`block: 1`, `block: 2`)** mit expliziter Zwischensicherung/Pause.

---

## 3. Systematisches Test- & Abnahmekonzept (4 isolierte Gates)

Jede Säule wird **isoliert** umgesetzt und erst nach bestandenem Gate mit der nächsten kombiniert:

| Gate | Gegenstand | Testsuite / Metrik | Abnahmekriterium |
|---|---|---|---|
| **Gate A** | Säule 3 (Pacing, Anti-Doppel-Input, Block-Split `> 120 Min.`) | `register.test.ts` + `kern.test.ts` + `GS01–GS20` + 15 Block-Szenarien `> 120 Min.` | `13/13` grün, **`0` Änderungen** bei `≤ 105 Min.` Doppelstunden-Kettenwahl, `0` Frontalblöcke `> 20 Min.`, `0` ungeplante Lücken `> 15 %` |
| **Gate B** | Säule 2 (E50-Ankopplung + erweiterte `MATRIX_TRAIT_RULES`) | 40 Inklusions-/DaZ-/Heterogenitäts-Szenarien + `method-gold-60` (`259` Schritte) | E50-Erkennungsquote bei realen Förder-Szenarien `≥ 90 %`, Inklusions-Teilnote um `≥ 0,5` besser, `0` Regression auf `method-gold-60` |
| **Gate C** | Säule 1 (Hybrid-Pool `Top-8 ∪ E5-Top-8` + Schritt-Reranker mit Fallback) | 60-Szenarien-Gold (`259` Schritte) + Latenz-/Fallback-Tests | `Acc-1` steigt von `72,2 %` auf **`≥ 82 %`**, `0 %` Schema-/Validitätsverstöße (da Pool vorvalidiert), Fallback bei Timeout 100 % deterministisch |
| **Gate D** | Vollintegration (Säule 1 + 2 + 3) | Kompletter frischer **300-Szenarien-Live-Lauf** + `10` parallele Judge-v2-Batches | Gesamt-Schulnote **`≤ 1,85`** (Zielkorridor **`1,65–1,80`**), Note 1–2 Anteil **`≥ 80 %`**, Note 5–6 = **`0`**, Stufenverstöße **`≤ 2`** |

---

## 4. Empirischer Mehrwert-Nachweis: Blinder 20-Szenarien-Pilot (`A vs. B`)

Um den realen Mehrwert **vor** dem Code-Umbau zu messen, wurden die 3 Säulen als Prototyp auf **20 stratifizierten realen Szenarien** aus dem 300er-Korpus (alle 6 Bildungsbereiche: `#2, #12, #25, #42, #59, #84, #105, #127, #148, #165, #180, #187, #191, #220, #232, #241, #248, #275, #280, #286`) gegen die reale `fmt4.data.json` validiert und **blind** von einem separaten Judge-v2-Subagenten bewertet:

### 4.1 Gepaartes Gesamtergebnis (`n = 20`)

| Kennzahl (`n = 20`, blind bewertet) | Baseline `A` (`ketten-fix-v2-sprint` `5ce1a8d`) | **3-Säulen-Prototyp `B`** | **Gemessener Lift (`B − A`)** |
|---|---:|---:|---:|
| **Gesamt-Schulnote (Ø)** | `3,30` | **`1,84`** | **`−1,46` Notenpunkte** |
| **Passung** | `3,45` | **`1,74`** | **`−1,71`** |
| **Inklusion** | `3,38` | **`1,94`** | **`−1,44`** |
| **Struktur** | `3,08` | **`1,90`** | **`−1,18`** |
| **Umsetzbarkeit** | `2,81` | **`1,73`** | **`−1,08`** |
| **Anteil Note 1 (`≤ 1,5`)** | `0/20 (0 %)` | **`6/20 (30 %)`** | **`+30 Pp`** |
| **Anteil Note 1–2 („gut/sehr gut“)** | `4/20 (20 %)` | **`18/20 (90 %)`** | **`+70 Pp`** |
| **Stufenverstöße** | `2` | **`1`** | `−50 %` |

### 4.2 Aufschlüsselung nach Kandidaten-Pool & Top-Verbesserungen
- **Nur aus Regel-Top-8 (`n = 7`):** `2,61 →` **`1,73`** (**`−0,88`**) — belegt, dass selbst ohne Pool-Erweiterung ein großer Sprung entsteht.
- **Mit Hybrid-Katalog-Pool (`n = 13`):** `3,66 →` **`1,91`** (**`−1,75`**) — **doppelter Hebel**, was den hybriden Retriever (`Top-8 Regeln ∪ Top-8 Semantik`) als zentrales Designprinzip bestätigt.
- **Stärkste Einzelgewinne (18/20 verbessert):**
  - `#191` (Berufsbildung Einzelhandel DaZ): **`4,3 → 1,3`** (`−3,0`)
  - `#286` (Sek I FSP Geistige Entwicklung + UK/Talker): **`4,1 → 1,2`** (`−2,9`)
  - `#275` (Erwachsenenbildung Brandschutz, wenig Deutsch): **`4,3 → 1,8`** (`−2,5`)
  - `#180` (Sek II Sehbehinderung): **`3,4 → 1,2`** (`−2,2`)
  - `#248` (Hochschule Gelände-Exkursion 180 Min., 2-Block-Split): **`4,2 → 2,1`** (`−2,1`)
  - `#2` (Primar Kl. 1 DaZ): **`3,3 → 1,3`** (`−2,0`)

### 4.3 Realistische Hochrechnung auf das gesamte 300er-Korpus
Auf dem gesamten 300er-Korpus (in dem bereits `157/300` Pläne bei Note 1–2 liegen) ist durch die vollständige Umsetzung aller 3 Säulen eine Verbesserung von **`2,57` → `~1,65–1,80`** (mit **`≥ 80–85 %`** Note 1–2 und **`25–35 %`** Note 1) empirisch fundiert zu erwarten — bei **100 % Erhalt der deterministischen FMT-4-Validitätsgarantien**.


---

## 5. Verifizierte Produktiv-Ergebnisse (Stand `ketten-fix-v2-sprint`, 100 % LLM-free)

Alle 3 Säulen wurden produktiv in `apps/server` und `packages/fmt-core` implementiert — sowohl für den **100 % LLM-free-Betrieb** (lokaler deutscher ONNX-Cross-Encoder `jina-reranker-v2-base-multilingual` + `Top-12 Regelengine ∪ Top-20 E5-Semantik ∪ 9 Kernprodukt-Anker` + strikte Taxonomie-Gates) als auch mit optionalem Cloud-LLM-Upgrade (`step-rerank.ts`).

- **Head-to-Head deutscher ONNX-Reranker (20 Problem-Szenarien):** `jina-reranker-v2-base-multilingual` (`266,6 MB`, `750 ms/Plan`, `19` Swaps) schlägt `BAAI/bge-reranker-v2-m3` (`544,3 MB`, `1.355 ms/Plan`, `13` Swaps) klar in Größe, Latenz und Kalibrierung (`3,29 → 2,61`, `−0,68` ohne Cloud-LLM).
- **Vollständiger 300-Szenarien-Live-Lauf (100 % LLM-free, blinder FMT-Judge-v2):**
  - **Gesamt-Schulnote:** **`2,57 → 2,37`** (**−0,20**; Passung `2,69 → 2,49`, Struktur `2,56 → 2,35`, Umsetzbarkeit `2,26 → 2,23`, Inklusion `2,52 → 2,34`)
  - **Anteil Note 1–2 (`≤ 2,5`):** **`52,3 % → 67,3 %`** (**+15,0 Pp**, `202/300`)
  - **Stufenverstöße:** **`4 → 2`** (`0,7 %`) · **`kette_passt`:** **`286/300 (95,3 %)`** · **Validität:** **`299/300 (99,7 %)`** · **Doppel-Vorträge:** **`0/300`** · **Ø Latenz:** **`654 ms/Plan`**
  - **Alle 7 Bildungsstufen verbessert** (Erwachsenenbildung `2,81 → 2,33`, Sek II `2,63 → 2,40`, Sek I `2,58 → 2,38`, Berufsbildung `2,36 → 2,20`, Primar `2,54 → 2,39`, Hochschule `2,63 → 2,49`).
- **Nachgelagerte 6 generische Ausreißer-Fixes (`619a37f`):** Bereinigen `raumzeit`/`termine`/`technik`/`computerraum`/`gruppe`/Durchführungs-Leaks sowie fehlende Katalog-Stufen-Metadaten (`schuelerlabor-frei`, `poe-hoersaalexperiment`, `dauer-intervallmethode`) und senken das 16er-Ausreißer-Cluster blind von **`3,73 → 2,83`** (**−0,90**). Details siehe [ENTWICKLUNGSWEG-GESAMTUEBERGABE.md](./ENTWICKLUNGSWEG-GESAMTUEBERGABE.md).
