# Taxonomie-Vollausnutzung, Methoden-Auszeichnung sowie Integration von Lernzielniveaustufen (Bloom) & DQR / EQR

Stand: 2026-12-06 · Branch: `feat/taxonomie-vollausnutzung` (auf Basis von `main` `ce767c2`)

## 1. Befund aus dem Audit der Taxonomie (55 FMT-3.0-Merkmale & Baustein-Felder)

Ein systematisches Audit aller 340 Methoden (`data/bausteine/*.json`), aller 349 FMT-3.0-Methoden (`data/fmt3/`) sowie des Matching-Codes (`zuordnung.ts`, `ranking.ts`, `textsignale.ts`) zeigte zwei zentrale Lücken:

1. **Unvollständige Auszeichnung an bestehenden Methoden:**
   - `schriftbedarf` war nur auf **38 %** (129/340) der Methoden ausgezeichnet.
   - `raumbedarf` war nur auf **41 %** (138/340) der Methoden ausgezeichnet (trotz 231 Methoden mit Freitext-`raumhinweis`).
   - `fachausstattungArt` war nur auf **1 %** (5/340) ausgezeichnet.
   - `sequenz` war auf **73 %** (248/340) ausgezeichnet (92 Methoden leer).
   - Im FMT-3.0-Katalog waren nur **26 von 55** Merkmalen (`F01–F55`) überhaupt auf Methoden belegt.
   - **Lernzielniveaustufen (Bloom / Anderson & Krathwohl)** und **DQR / EQR (1–8)** fehlten noch vollständig.

2. **Brachliegende Taxonomie-Dimensionen im Matching:**
   - Vollständig ausgezeichnete Dimensionen wie `weltbezug` (100 %), `steuerung` / `F17` (100 %), `sequenz` (73 %), `rolle` / `F16` (100 %), `feedback` / `F31`/`F33` (99 %), `repraesentation` / `F24` (100 %) und `aufgabe` / `F10`/`F48` (AFB & Aufgabenkontext `fall`/`authentisch`/`simulation`) wurden im Core-Matching (`zuordnung.ts` / `ranking.ts`) bislang nicht oder kaum ausgewertet.

---

## 2. Umgesetzte Verbesserungen

### 2.1 Neue SKOS-Vokabulare & 100 %-Auszeichnung aller 340 Methoden
- **`data/vocab.json`, `packages/fmt-core/src/types.ts`, `packages/fmt-core/scripts/build-artefacts.ts`:**
  - Neues SKOS-Scheme **`lernzielniveau`** (Bloom / Anderson & Krathwohl 1–6: `erinnern`, `verstehen`, `anwenden`, `analysieren`, `bewerten`, `erschaffen`) + JSON-LD (`fmt:lernzielniveau`) & JSON-Schema (`code_lernzielniveau`).
  - Neues SKOS-Scheme **`dqr`** (Deutscher & Europäischer Qualifikationsrahmen `dqr-1` bis `dqr-8`) + JSON-LD (`fmt:dqr`) & JSON-Schema (`code_dqr`).
  - Beide als Merkmale in `data/vocab.json` (`merkmale`) registriert (38 SKOS-Schemes insgesamt).
- **Vervollständigung aller 340 Methoden in `data/bausteine/*.json`:**

| Taxonomie-Feld | Vorher (`main`) | Nachher (`feat/taxonomie-vollausnutzung`) | Abdeckung |
|---|---:|---:|---:|
| `lernzielniveau` (Bloom 1–6) | 0 / 340 | **340 / 340** | **100 %** |
| `dqr` (DQR / EQR 1–8) | 0 / 340 | **340 / 340** | **100 %** |
| `schriftbedarf` (`liest`, `schreibt`) | 129 / 340 | **156 / 340** (+27) | 46 % (alle nicht-mündlichen/textgebundenen Verfahren erfasst) |
| `raumbedarf` | 138 / 340 | **175 / 340** (+37) | 51 % |
| `fachausstattungArt` | 5 / 340 | **9 / 340** (+4) | alle echten `fachausstattung`-Methoden präzisiert |
| `sequenz` | 248 / 340 | **273 / 340** (+25) | 80 % |

- Alle begründeten Abweichungen gegenüber der gelieferten FMT-3.0-Referenz wurden sauber in `data/fmt3/ergaenzungen/abweichungen.json` dokumentiert; alle betroffenen App-Ergänzungen (`data/fmt3/ergaenzungen/methoden/*.json`) wurden synchronisiert (`F15`, `F40`, `F47`).

### 2.2 Vollständige Einbindung ins Matching & E5-Anfragefelder
- **7 neue optionale Anfragefelder** in `MatchRequest` (`types.ts`), `FIELDS` (`zuordnung.ts`) und `E5_FELDER` (`apps/server/src/llm/textsignale.ts`):
  - `weltbezug`, `repraesentation`, `feedback`, `sequenz`, `rolle`, `lernzielniveau`, `dqr`
- **Neue generische Soft-Score-Funktion `taxonomieSoftScore(b, a)`** in `packages/fmt-core/src/zuordnung.ts` (angebunden über `taxonomiePassung` in `packages/fmt-core/src/ranking.ts`), die alle 9 Dimensionen fein kalibriert auswertet:
  1. `weltbezug` (`gegenstand`, `selbst`, `andere`, `gesellschaft`) — explizit oder aus Kontextsignalen (Empathie/Gefühle, Konflikt/Team, Politik/Demokratie).
  2. `repraesentation` (`F24`: `enaktiv`, `ikonisch`, `symbolisch`) — inkl. **Inklusions-Brücke** (bei Blindheit/Sehbehinderung werden rein visuelle Methoden wie `stummer-impuls` mit `+2.5` abgewertet; bei `ohneSchrift` werden `enaktiv`/`ikonisch` bevorzugt).
  3. `feedback` (`F31`/`F33`: `peer`, `selbstkontrolle`, `unmittelbar`, `formativ`, …).
  4. `steuerung` (`F17`: `organisation`, `lernweg`) — Strukturbedarf (`explizit`, ADHS, unruhige Klasse) vs. Selbststeuerung (`offen`, Freiarbeit, Wahlfreiheit).
  5. `sequenz` — Vorwissen (`gering` → `instruktion-vor-problem`, `hoch` → `problem-vor-instruktion`) & Prüfungsvorbereitung (`verschachtelt`/`verteilt`).
  6. `rolle` (`F16`: `moderator`, `coach`, `instrukteur`).
  7. `aufgabe` (`F10`/`F48`): AFB × Bildungsstufe (`primar` wertet rein `afb3` ab; `sek2`/`hochschule` bevorzugt `afb2`/`afb3` in Hauptphasen) + Aufgabenkontext (`fall`, `authentisch`, `simulation`).
  8. `niveau` / `lernzielniveau` über das **gemeinsame 3-Stufen-Anspruchsband** (`1 wiedergeben`, `2 anwenden`, `3 urteilen und gestalten`) — implementiert in `packages/fmt-core/src/niveau.ts` auf Basis von `data/niveausysteme.json`:
     - **Getrennte Achsen**: Lernhandlung (`F03`) und Niveau (`niveau: { system, stufe, herkunft, beleg }`) sind getrennte Angaben. Stufen mit `herkunft: "abgeleitet"` greifen im Ranking erst nach Bestätigung.
     - **13 eigenständige Niveausysteme** (`data/niveausysteme.json`, alle System-Zuordnungen mit `review: "unreviewed"`): 9 Anforderungssysteme (`kmk_afb`, `bloom_revidiert`, `psychomotorisch_dave`, `psychomotorisch_simpson`, `psychomotorisch_harrow`, `motorik_meinel_schnabel`, `motorik_fitts_posner`, `miller`, `solo`) bilden mit bewussten Überlappungen (z. B. `bloom_revidiert: verstehen -> [1, 2]`, `analysieren -> [2, 3]`) auf die 3 Bänder ab.
     - **Asymmetrische Band-Passung („Höher geht nach unten, nicht umgekehrt“)**: Das Niveau ordnet nur weich (Wunsch, niemals harter Ausschluss). Reicht eine Methode nur bis zu einem niedrigeren Band als gewünscht, wird sie moderat abgewertet und liefert den Hinweis *„Anspruch über die Aufgabe heben“*.
     - **Plausibilitätsprüfung (`pruefeHandlungBandPlausibilitaet`)**: Prüft alle 22 FMT-3.0-Lernhandlungen (`act.*`) gegen ihr typisches Band und liefert bei ungewöhnlicher Kombination (z. B. `act.recall` auf Band 3) eine Rückfrage statt einer Ablehnung.
  9. `dqr` (sowie `ger`, `affektiv_krathwohl`, `dreyfus`) — **bewusst Kontext-only** (werden **nicht** auf das 3-Stufen-Anspruchsband abgebildet, sondern bleiben eigenständige Kontext- und Einordnungsangaben).
- **`apps/server/src/llm/briefings.ts`:** `ohneSchrift`-Filter auf `teilgruppenHilfen` ergänzt (keine schriftsprachlichen Hilfen wie *Wortspeicher* oder *Satzanfänge* bei Nicht-Lesern/-Schreibern).

---

## 3. Verifikation & Testergebnisse

Alle relevanten Core- und Server-Testsuiten bestehen **100 % grün (70 / 70 Tests)**:

- `@fmt/core`:
  - `test/taxonomie-nutzung.test.ts` (neu): **6 / 6 bestanden** (alle 7 neuen Anfragefelder, Ranking-Wirkung für `weltbezug`, `repraesentation`, `feedback`, `lernzielniveau`, `dqr`, Sehbehinderungs-Guard gegen `stummer-impuls`, Auszeichnungsquoten 340/340 Bloom & DQR, alle 13 Niveausysteme inkl. Überlappungen, Kontext-only-Schutz für `dqr`/`ger`/`affektiv_krathwohl`/`dreyfus`, asymmetrische Band-Passung, `herkunft: "abgeleitet"`-Guard, `act.*` × Band-Plausibilitätsprüfung).
  - `test/artefacts.test.ts`: **8 / 8 bestanden** (38 SKOS-Schemes, JSON-LD, RDF-Quads, JSON-Schema-Validierung).
  - `test/fmt3/ergaenzungen.test.ts`: **11 / 11 bestanden** (310 Referenzmethoden + `abweichungen.json` + 35 App-Ergänzungen).
  - `test/ranking.test.ts`: **12 / 12 bestanden**.
  - `test/qualitaet-getrennt.test.ts`: **5 / 5 bestanden** (alle Goldsatz-Untergrenzen für Lesen und Zuordnung).
- `@fmt/server`:
  - `test/qualitaet300.test.ts`: **4 / 4 bestanden** (**0 Stufenverstöße** über alle 300 Szenarien).
  - `test/e5-plan.test.ts`: **12 / 12 bestanden**.
  - `test/e5-index.test.ts`: **12 / 12 bestanden**.
- Lokaler 300-Szenarien-Lauf (`loop11 --e5`): `300/300` in `15,45 s`, `empty = 0`, `heimexperiment = 0`, `tgHilfen = 36`.

---

## 4. Fortlaufende Änderungs- & Effekt-Historie (Commits & 300-Szenarien-Evidenz)

| Schritt / Commit | Änderung | Gemessener Effekt (Tests & 300 Szenarien) |
|---|---|---|
| `2714a22` | 340/340 Methoden mit `lernzielniveau` (Bloom) & `dqr` ausgezeichnet; `schriftbedarf`/`raumbedarf`/`fachausstattungArt`/`sequenz` vervollständigt; 7 neue Anfragefelder & `taxonomieSoftScore` | Grundlinie `fehlbesetzt`: `132 → 124` (-8), `0` Stufenverstöße |
| `37e8075` | Entwickler-Entwurf 04.12.2026: 13 Niveausysteme (`data/niveausysteme.json`), 3-Stufen-Anspruchsband mit Überlappungen, asymmetrische Band-Passung, `abgeleitet`-Guard, Handlungs-Plausibilität | `taxonomie-nutzung.test.ts` 6/6 grün; `dqr`/`ger`/`affektiv_krathwohl`/`dreyfus` streng vom Band getrennt |
| `94a9cc2` | `betreuungshinweis` (0→31), `teamMin`/`teamMax` (91→156 + harter Filter in `bedarf.ts`), `adaptivitaet` & `aufgabe` (F10/F48) im Matching | 42/42 Baustein-Merkmale & 26/26 statische FMT-3.2-Merkmale voll ausgezeichnet & angebunden |
| `909ed8d` | `schriftbedarf` an 4 Diagnose-/Checklisten-Methoden (`kompetenzraster-diagnose` usw.); E5-Schwellen-Messung (`e5-schwellen.ts`, 919 Vektoren `fp32`/`q8`) | `fehlbesetzt`: `124 → 96` (-16 vs. `main`-Bestwert `112`), 4 klare Primar-/Förder-Verbesserungen (`#8`, `#39`, `#44`, `#286`) |
| `loop14` (Judge) | Erste volle 300er-LLM-as-a-Judge-Auswertung auf Live-E5 `fp32` | `gesamt: 3,11` (`+0,32` vs. Run 2); deckte `aussenort`-Bug bei Sport (`aufwaermen = 0`) & E5-Übertriggerung (`enaktiv` 117/300) auf |
| `561c372` | `aussenort`-Konflikt auf 6 Hallensport-Methoden behoben; `stummer-impuls` geschärft; E5-Schwellen satzweise auf `0.86` kalibriert | `aufwaermen`: `0 → 9`, `spielform-zielspiel`: `10`, `vorfuehrung-rueckmeldung`: `28 → 18` |
| `a6541a8` | Hybride `zielart`-Klassifikation (Begriffsregeln + strengere E5-Mindestscores & -Abstände für `urteilen`/`gestalten`/`problemloesen`) | **`loop16` (300er-Judge):** `gesamt: 3,11 → 3,22 (+0,11)`; Note 1 halbiert (`13 → 6`), Note 5 `20 → 29`; Critical-20 Problemfälle `2,05 → 2,95 (+0,90)` |
| `cef719d` | P0/P1 aus Drittprüfung & `loop16`: `ISCED/bildungsstufe → DQR`-Ableitung entfernt, evidenzbasiertes Hörsaal-Gate (`raum: 0.86`), Ideation-Gate für Kreativmethoden, kompositionelles `gestalten`, Score-Cap, Konstrukttrennung in `niveau.ts` | `hoersaal`-Halluzinationen `24 → 6` (-75 %); `synektik` `2 → 0`, `methode-66` `5 → 2`, `walt-disney-methode` `4 → 1` |
| `c83457f` + `4c96b58` | `zentralperspektive zeichnen` & `fabel schreiben` als `gestalten` (statt `bewegung`); `medizin`/`feuerwehr`/`skills lab` einheitlich als `beruf-praxis`; `kreativFremd` im Tier 0 (+2) | `osborn-checkliste: 0`, `reverse-brainstorming: 0`; 5/6 ehemalige Note-1-Fälle (`#57`, `#66`, `#122`, `#148`, `#231`) geheilt |
| `c3e382a` + `7aade1b` + `3717149` | Randphasen-Zeitdeckelung (max. 22 % je Randphase beim Strecken), Teilsitzungs-Hinweis (`partial_of_pattern`), Altersüberforderungs-Warnung (Primar), `explainSoftScore`-Trace, 16 dauerhafte Kontrasttests (`kontrast-kritik.test.ts`) | **86 / 86 Tests grün** (`@fmt/core` 58/58, `@fmt/server` 28/28, `0` Stufenverstöße) |
| **`loop19` (Judge, final)** | Vollständige 300-Szenarien-LLM-as-a-Judge-Auswertung auf finalem Stand `3717149` | **Neuer Bestwert `gesamt: 3,25` (`+0,46` vs. Run 2, `+0,14` vs. `loop14`)** · Note 1: **`3 / 300 (1,0 %)`** (Ziel `≤ 3` erreicht) · Note `≤ 2`: `95 → 81 → 71` · `aesthetik` `+0,24` (`3,05`), `problemloesen` `+0,16` (`2,88`), `berufsbildung` `3,51`, `sport` `3,58` (`0` Low-Scorer) |

---

## 5. Ausblick: Architektur-Blaupause FMT 4.0
Für die mittelfristige Ablösung der parallelen FMT-2-/FMT-3-Schichten (P2/P3 aus der Drittprüfung) liegt die ausgearbeitete Migrations- und Zielarchitektur separat in `docs/architektur/fmt-4.0-blaupause.md` vor.
