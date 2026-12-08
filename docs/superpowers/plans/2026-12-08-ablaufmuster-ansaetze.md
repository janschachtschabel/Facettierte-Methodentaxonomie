# Ablaufmuster und Ansätze – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Ablaufmuster und didaktische Ansätze als eigene Seite mit Kacheln, über REST und MCP.
**Architecture:** Kernfunktion `musterAnsicht` (fmt-core) → `dist-data/muster.data.json` → Server (REST/MCP) → Web-Seite.
**Tech Stack:** TypeScript, Vitest, Fastify, MCP SDK, React 19.
**Spec:** docs/superpowers/specs/2026-12-08-ablaufmuster-ansaetze-design.md

## Global Constraints
- Keine Datenänderung in data/.
- Sichtbarer Text ohne Versionsnummern, F-Codes, „passt/geeignet/empfohlen“.
- Muster mit status `entwurf`: „noch nicht im Baukasten“.

## Review Focus
- Methodenkennung im Register, die nicht im Katalog steht → weglassen, nicht abstürzen (Test in Task 1).
- Unbekannte Muster-ID in `/api/ablaufmuster/:id` → 404 mit Fehlertext (Test in Task 2).
- Hash `#approach.x` beim Laden der Seite → Ansatz geöffnet (Test in Task 3).
- Server ohne `muster.data.json` (altes dist) → Start bricht mit klarer Meldung ab (Build erzeugt die Datei immer).
- Schmaler Bildschirm: Kacheln einspaltig (Sichtprüfung).

### Task 1: Kern
**Files:** Create `packages/fmt-core/src/fmt4/muster.ts`, export in `fmt4/index.ts`; Modify `packages/fmt-core/scripts/build-artefacts.ts`; Test `packages/fmt-core/test/fmt4/muster.test.ts`.
**Produces:** `ladeMusterRegister(dataDir): MusterRegister`; `musterAnsicht(reg, kontext: { label(schema, code): string | undefined; methodeName(kennung): string | undefined }): MusterAnsicht` mit `{ regeln: string[]; muster: AblaufmusterAnsicht[]; ansaetze: AnsatzAnsicht[]; arten: {id,label}[] }`.
- [ ] Tests: 24 Muster (16 aktiv, 8 entwurf), aktive tragen `kette`; Schritte mit Klartext; Nachweis markiert/Lücke; Ansätze 50 mit `artLabel`, `muster` aufgelöst, unbekannte Methoden weggelassen; Muster listet Register-Ansätze rückwärts.
- [ ] Umsetzen, Build schreibt `muster.data.json`, Tests grün, Commit.

### Task 2: Server
**Files:** Modify `apps/server/src/catalog-store.ts` (Feld `muster: fmt4.MusterAnsicht`), `apps/server/src/routes/api.ts`, `apps/server/src/mcp/ressourcen.ts`; Test `apps/server/test/ablaufmuster.test.ts`.
- [ ] Tests: GET /api/ablaufmuster (24), /api/ablaufmuster/sequence.inquiry_5e (Schritte), unbekannt → 404, /api/ansaetze (50); MCP-Ressourcen gelistet.
- [ ] Umsetzen, Tests grün, API-Seite nennt die Pfade, Commit.

### Task 3: Web
**Files:** Create `apps/web/src/pages/AblaufmusterPage.tsx`, `apps/web/src/styles/ablaufmuster.css`; Modify `App.tsx`, `Layout.tsx`, `MethodDetailPage.tsx`, Systematik-Ablaufplanung; Test `apps/web/test/ablaufmuster-seite.test.tsx`.
- [ ] Tests: 24 Musterkacheln in zwei Gruppen, Klick öffnet Details mit Schritten; Ansatzkacheln nach Art; Hash öffnet; keine verbotenen Wörter; Methodenseite verlinkt Muster.
- [ ] Umsetzen, Tests grün, Sichtprüfung 1360/420 px, Commit.
