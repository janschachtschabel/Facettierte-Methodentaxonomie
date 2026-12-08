# Architektur-Blaupause: FMT 4.0 (Konsolidierte Methodentaxonomie)

> **Umsetzungsstand (Branch `feat/fmt-4.1`):** Datenkern, Projektion, Verlust- und Paritätsnachweis, Register und erste Erkennungsverbesserungen sind umgesetzt (4.0); in 4.1 Regelwissen als Daten, Zielarchitektur (`data/fmt4/zielarchitektur.json`), Migrationsregister FMT 3 und Begriffsauflösung – siehe `docs/fmt4/AENDERUNGEN-2.1-bis-4.1.md` und `data/fmt4/README.md`. Abweichend von dieser Blaupause übernimmt FMT 4.0 das FMT-3-Aussagemodell und die FMT-3-Vokabulare als Kern, trennt Anleitung und Steuerung weiterhin und baut die Engine modulweise um statt neu.

Stand: 2026-12-06 · Status: Zielarchitektur für einen eigenen Major-Branch (`feat/fmt-4.0-konsolidiert`, **nach** Merge von `feat/taxonomie-vollausnutzung`)

## 1. Leitprinzip
> **Eine kanonische Taxonomie – klar getrennte Entitäten – eine erklärbare Entscheidungs-Pipeline.**

FMT 4.0 beendet die historische Doppelhaltung aus FMT 2.1 (`data/bausteine/*.json`, 42 Merkmale) und FMT 3.x (`data/fmt3/methoden/*.json`, 55 Merkmale + 28 Kompositionsmerkmale). Jede fachliche Eigenschaft wird **genau einmal** mit global eindeutiger, namespaced ID definiert (`social.form.small_group`, `problem.structure.investigative`, `assessment.method.rubric`). Bestehende REST-/MCP-Schnittstellen und Tests werden während der Migration über deterministische **Legacy-Projektionen** stabil gehalten.

---

## 2. Acht klar getrennte Entitätstypen (statt flacher Vermischung)

| Entität | Verantwortung | Beispiel |
|---|---|---|
| `LearningObjective[]` | Mehrfachziele (statt eines einzelnen `zielart`-Labels): Domäne, kognitiver/affektiver/psychomotorischer Prozess, Wissensart, Outcome, Erfolgskriterium | „Dichte aus Messdaten bestimmen und begründen“ |
| `LearningScenario` | Normalisierter Anfragekontext mit expliziter Evidenz (`source`, `confidence`, `polarity`, `unknown`-Status) | 90 Min., Physik, Sek I, Labor, keine Gruppenarbeit |
| `MethodProfile` | Stabile Affordanzen, Grenzen, Granularität & Varianten einer Methode (1 Datei je Methode) | Experiment (`primary` für `investigative`, `session`) |
| `SequencePattern` | Komponierbare didaktische Ablaufmuster (16–20 Kernmuster mit Pflichtereignissen, Invarianten & Abhängigkeiten) | `sequence.scientific_inquiry`, `sequence.problem_based_learning` |
| `PlanStep` | Konkrete Instanz in einem Plan (Phase, Funktion, Aktivität, ICAP, Sozialform, Steuerung, Dauer, Nachweis) | 18 Min. Messreihe in Kleingruppen |
| `Assessment` | 4-dimensional: `purpose × agent × norm × method` + `feedback.timing/focus` (Constructive Alignment) | formativ · Peer · kriterial · Messprotokoll + Rubric |
| `CompetencyAlignment` | Versionierte externe Referenzen (`frameworkId`, `version`, `officialId`, `relation`: `contributes_to` / `assesses`) | KMK-Bildungsstandards, KMK-Digital 2026 (KI), DQR, HQR, GER, 16 Landescurricula |
| `Resource/Requirement` | Harte Machbarkeits- & Sicherheitsbedingungen (Raumfähigkeiten, Technik, Barrierefreiheit/UDL, Datenschutz) | Laborausstattung, schriftfreie Alternative, Art.-9-Schutz |

---

## 3. Zentrale fachliche Bereinigungen gegenüber FMT 2/3

1. **Saubere Trennung der Anspruchs- und Kontextachsen (keine gemeinsame Zahlenskala):**
   - Lernzielniveaus: Bloom revidiert (`objective.cognitive_process` + `objective.knowledge_type`), Krathwohl (`objective.affective_level`), Dave (`objective.psychomotor_level`).
   - Könnerschaft: Dreyfus (`learner.skill_proficiency_dreyfus`).
   - Sprachkompetenz: GER/CEFR Companion Volume inkl. Mediation (`learner.language_cefr`).
   - Bildungssystem vs. Qualifikation: ISCED (`learner.isced_level`) strikt getrennt von DQR/HQR (`CompetencyAlignment`, niemals aus `bildungsstufe` abgeleitet).
2. **`problem.structure` als eigenständige Facette:**
   - Trennt `well_defined`, `investigative`, `diagnostic`, `ill_defined`, `design`, `ideation`, `decision`, `argumentative` → löst das bisherige „Problemlösen = Kreativitätstechnik“-Problem auf Datenmodell-Ebene.
3. **Orthogonale Zerlegung überladener Alt-Felder:**
   - `interaktion` → `social.form` + `interaction.pattern`
   - `anleitung` + `steuerung` → `control.mode`
   - `raumzeit` → `delivery.modality` + `delivery.synchronicity`
   - `raum` → `location.category` + `location.room_type` + `requirements.space_capability`
4. **Zeit, Granularität & W-Fragen-Vertrag:**
   - Methoden tragen `granularity` (`activity | phase | session | multi_session`) sowie `min / typical / max / sessionDuration`.
   - Mehrsitzige Arrangements (POL, Projektlernen, vollständige berufliche Handlung) werden explizit als `partial_of_pattern` geplant.
   - Die 13 didaktischen W-Fragen laufen als **Plan-Vollständigkeitsprüfung** (Constructive Alignment: jedes priorisierte Lernziel hat Aktivität + Nachweis).
5. **Bewusste Ausschlüsse (wissenschaftlich & rechtlich):**
   - Keine Lernstil-Matchingregeln (VARK/Kolb).
   - Keine Inferenz sensibler Merkmale (Diagnose, Religion, Ethnie, Gesundheit — nur explizite funktionale Accessibility-Anforderungen wie `reduced_writing`, `screen_reader`, `captions`).

---

## 4. Dreistufige Matching- & Planungs-Engine

1. **Stufe 1 — Harte Constraints (`eligible | conditional | ineligible`):** Sicherheit, explizite Accessibility, zwingende Raumfähigkeiten, verbotene Ressourcen, Negationen (`polarity: "negative"`). Harte Constraints werden niemals über Soft-Scores „weggewichtet“.
2. **Stufe 2 — Orthogonale Scoregruppen (Summe = `1.0`, gedeckelt je Gruppe, mit `explain`-Trace):**
   - Lernziel-/Aufgabenpassung (`0.30`) · Lernhandlung-/Funktionspassung (`0.22`) · Fach-/Praxispassung (`0.14`) · Lernvoraussetzungen (`0.12`) · Organisation/Interaktion (`0.10`) · Assessment-Alignment (`0.07`) · operative Passung (`0.05`).
   - Embeddings (E5 `fp32`) dienen primär für Candidate Recall und evidenzbasierte Facetten-Extraktion (mit `unknown` als neutralem Zustand), nicht als unkontrollierter Doppelbonus.
3. **Stufe 3 — Musterbasierte Ablaufkomposition:** Wählt passende `SequencePattern`(s), füllt Pflichtereignisse mit abgestimmten Methoden, prüft W-Fragen & Zeitklassen (`instructional_time`, `transition_buffer`, `unallocated_time`).

---

## 5. Migrations- & Verifikationsplan (6 Phasen)

| Phase | Inhalt | Abnahmekriterium |
|---|---|---|
| **1. Schema & Register** | Kanonisches Facettenregister, JSON-Schemas, `legacy-mapping.json` festlegen | 0 mehrdeutige IDs, Schema-Validator grün |
| **2. Vollmigration 345 Bausteine** | Automatisiertes Migrationsskript für alle 345 `data/bausteine/*.json` + 349 `data/fmt3/` mit Konfliktbericht (bei Widerspruch → `unknown` + Review-Flag) | 100 % der 345 Bausteine migriert, 0 stiller Datenverlust |
| **3. Legacy-Projektion** | Deterministischer Generator erzeugt altes Format aus kanonischem Schema | Bestehende 86 Core-/Server-Tests + `qualitaet300` 100 % grün |
| **4. Evidenz-Pipeline & Ranking** | Gemeinsame `FacetEvidence`-Schicht (explizit > Regel > Crosswalk > E5) + orthogonales Ranking mit Trace | 16+ Kontrasttests + Ablationsmessung pro Scoregruppe |
| **5. Ablaufbibliothek & Kompetenzregister** | 16–20 `SequencePattern` (u. a. 7-stufiges PBL, 6-stufige vollständige Handlung), KMK-Digital 2026 & HQR/DQR/GER als Referenzregister | W-Fragen- & Alignment-Check grün |
| **6. Holdout-Validierung & Legacy-Abbau** | Neuer, ungesehener stratifizierter Holdout (Bildungsbereich × Fach × Outcome) + doppelcodierter Mensch↔Judge-Referenzsatz (~60 Fälle); danach Alt-Datenschichten abschalten | Nachgewiesener Gewinn auf Holdout **und** 300er-Korpus, danach Entfernung der FMT-2/FMT-3-Dubletten |
