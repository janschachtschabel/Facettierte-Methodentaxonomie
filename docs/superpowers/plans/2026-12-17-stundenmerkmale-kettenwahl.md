# Stundenmerkmale für die Kettenwahl – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Sieben Stundenmerkmale als Anfragefelder; ab drei gesetzten Merkmalen wählt eine feste Gewichtstabelle die Kette erklärbar.
**Architecture:** Schemas in data/vocab.json, Felder in FIELDS (zuordnung.ts) und im Anfragevertrag (scripts/fmt4/facetten.mjs);
Gewichte data/kettenwerte.json (LR, trainiert in Python), Auswertung in packages/fmt-core/src/kettenwerte.ts, Einbau vor der
Zielart-Regel. **Tech Stack:** TypeScript (fmt-core, server), Python/sklearn (Training). **Spec:** docs/superpowers/specs/2026-12-17-stundenmerkmale-kettenwahl-design.md

## Global Constraints
- Feldnamen: ausgangspunkt, arbeitsgegenstand, hauptarbeitsform, stundenprodukt, stundenfunktion, sozialform, vorlauf; Werte wie Fassung 2.
- Schwelle: mindestens 3 der 7 Merkmale gesetzt; nie gegen zieltyp. Schalter FMT_KETTENWERTE=aus.
- Ohne gesetzte Merkmale bleibt jeder Plan byte-gleich (300er/WLO-Tests unverändert).

## Review Focus
- Unbekannter Wert in einem Merkmal → HTTP 400 mit Vorschlägen wie bei anderen Code-Feldern (Test in Task 1).
- Nur 1–2 Merkmale gesetzt → keine Wirkung auf die Kette (Task 3).
- Merkmale + zieltyp → zieltyp gilt (Task 3).
- Gewählte Kette, die der Rahmen nicht füllen kann (zu wenig Zeit) → bisheriges Ausweichverhalten (Task 3, über vorhandene Pfade).
- Modell kennt eine Kette nicht mehr (Kette gelöscht) → wird übersprungen, keine Ausnahme (Task 2).

### Task 1: Schemas und Anfragefelder
Files: data/vocab.json, packages/fmt-core/src/zuordnung.ts (FIELDS), scripts/fmt4/facetten.mjs (+ erzeugtes data/fmt4/facetten.json),
Test packages/fmt-core/test/stundenmerkmale.test.ts.
- [ ] Test: Anfrage mit `sozialform:'stationen'` wird angenommen; `sozialform:'xyz'` wirft FmtRequestError/Eingabefehler.
- [ ] Schemas mit id, titel, beschreibung („Szenario-Merkmal der Stunde, nicht an Methoden“), werte {id,label,definition,entspricht?}.
- [ ] FIELDS: typ 'code', Bedeutung nennt Kettenwahl ab drei Merkmalen. Register neu erzeugen, Tests grün, Commit.

### Task 2: Gewichtstabelle und Auswertung
Files: scripts/kettenmodell/trainiere_werte.py, data/kettenwerte.json, packages/fmt-core/src/kettenwerte.ts, Test packages/fmt-core/test/kettenwerte.test.ts.
Interfaces: `interface Kettenwerte { version; merkmale: string[]; ketten: string[]; achsen: number[]; gewichte: Record<string, number[]> }`;
`werteKette(m: Kettenwerte, angaben: Record<string, string|undefined>, erlaubt?: (id:string)=>boolean): { kette: string; p: number; gruende: {feld:string; wert:string; beitrag:number}[] } | null`.
- [ ] Test: mit kondition/koerper/trainieren → kondition-training, gruende sortiert nach Beitrag; <3 Merkmale → null; Kette nicht erlaubt → nächstbeste.
- [ ] Softmax über achsen + Summe der Gewichte der gesetzten feld=wert; Zielart/Handlung zählen als Merkmale, aber nicht zur Schwelle.
- [ ] Training: alle Gold- und Zusatzfälle (ohne passt_keine), C=1; JSON gerundet auf 3 Stellen. Commit.

### Task 3: Einbau in die Kettenwahl
Files: packages/fmt-core/src/zuordnung.ts, load-data.ts, types.ts, scripts/build-artefacts.ts; Test in stundenmerkmale.test.ts.
- [ ] Tests: drei Merkmale für Diagnose → Kette diagnostizieren-foerdern, kettenGrund 'werte', Annahme nennt die Werte; mit zieltyp → zieltyp; zwei Merkmale → wie ohne.
- [ ] Einbau vor Zielart-Regel; Textmodell greift danach nicht mehr. Commit.

### Task 4: Server, MCP, Messung
Files: apps/server/src/llm/briefings.ts (Durchreichen, LLM-Briefing nennt Felder), MCP-Beschreibung, scripts/kettenfix/plaene.mts (FMT_LESEN mit Merkmalen).
- [ ] Server-Test: POST /api/v1/plan mit Merkmalen liefert Kette aus Werten.
- [ ] Messung: akzeptabel auf p+f und s mit Haiku-Lesungen; Blindurteil gegen Lesung nur Zielart/Handlung (L1). Bericht 3.11. PR.
