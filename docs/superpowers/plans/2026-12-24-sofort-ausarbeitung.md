# Sofort-Ausarbeitung ohne LLM – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** Brauchbare Ausarbeitung, Differenzierung und Vorlage ohne LLM in Baukasten, API und MCP; LLM bleibt zusätzlich.
**Architecture:** Vorberechnete Schritttexte im Bündel, eine reine Kernfunktion, von Server und Web genutzt.
**Tech Stack:** TypeScript, Fastify, React, vitest. **Spec:** docs/superpowers/specs/2026-12-24-sofort-ausarbeitung-design.md

## Global Constraints
- Kein LLM-Aufruf bei `mode:"schnell"`, auch wenn ein Schlüssel da ist. LLM-Wege unverändert.
- Kein Fachinhalt ohne Quelle; Platzhalter nur `{zumThema}`. Planwahl bleibt byte-gleich.

## Review Focus
- Kein Thema angegeben → „zum Stundenthema“, kein leeres „“ (Task 2).
- Phase kürzer als Zahl der Schritte → keine 0-Minuten-Angabe (Task 2).
- Katalogschritt geändert oder neue Methode ohne Text → Rückfall mit allen Schritten (Task 2).
- Thema enthält `$&`, `{zumThema}` oder `|` → wörtlich übernommen, Tabelle bleibt heil (Task 2).
- `mode:"schnell"` mit ungültigem eigenem Endpunkt im Kopf → trotzdem Antwort (Task 3).

### Task 1: Daten
Files: data/entwurf/schritttexte.json, packages/fmt-core/src/{types,load-data,index}.ts, scripts/build-artefacts.ts, test/ausgestaltung.test.ts
- [ ] Texte erzeugen (Sonnet 5.6, sechs Pakete), Stichprobe lesen, berichtigen.
- [ ] Test: je Eintrag gleich viele Schritte wie `durchfuehrung`, gewicht 1–5, mindestens eine Seite gefüllt, nur `{zumThema}`, `basis` passt für ≥ 95 % des Katalogs.

### Task 2: Kernfunktion
Produces: `gestaltePhase(b: Baustein, a: {thema?; fach?; dauerMin; texte?: SchrittTexte; material?: MaterialMethode}): {methodProcedure; teacherAction; learnerAction; material; schritte}`; `schrittBasis(durchfuehrung: string[]): string`; `verteileMinuten(gewichte: number[], dauerMin: number): number[] | null`.
- [ ] Tests zu Review Focus 1–4 und Summe der Minuten = Phasendauer; umsetzen; Commit.

### Task 3: Server und MCP
Files: routes/assistant.ts, routes/openapi.ts, mcp/werkzeuge/elaborate_plan.ts, test/schnell.test.ts
- [ ] Tests: drei Routen mit `mode:"schnell"` und ohne Schlüssel → 200, `quelle:"deterministisch"`, `hinweis`; bei Schlüssel kein fetch; umsetzen; Commit.

### Task 4: Baukasten
Files: apps/web/src/planner/scenarioModel.ts, components/ScenarioStudioPanel.tsx, pages/ApiMcpPage.tsx
- [ ] Test: Vorschauzeile gleicht der Kernfunktion; Hinweistext nennt Sofort-Ausarbeitung; Commit.

### Task 5: Vergleich und Bericht
- [ ] Szenarien, LLM-Fassung mit den echten Prompts, Blindurteil; docs/qualitaet/2026-12-24-sofort-ausarbeitung.md; Review, PR.
