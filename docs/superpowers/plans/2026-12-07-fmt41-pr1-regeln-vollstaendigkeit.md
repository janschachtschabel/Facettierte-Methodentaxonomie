# PR 1 – Regeln, Vollständigkeit, rote Tests – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Jans Entscheidungen 2 und 3 in der Engine umsetzen, Datenvorschlag zu Entscheidung 1 vorlegen, E5- und Vokabular-Vollständigkeit absichern, eindeutige Datenfehler korrigieren und alle roten Tests von FMT 4.1 grün bekommen.

**Architecture:** Änderungen im Kern `packages/fmt-core` (Planung in `zuordnung.ts`), im Server (`apps/server/src/embeddings/e5-index.ts`), in den Methodendaten `data/fmt4/methoden/*.json` (danach `node scripts/fmt4/projektion.mjs`) und eine neue Freigabeliste unter `data/fmt4/freigabe/`.

**Tech Stack:** TypeScript, Node 22, Vitest, npm workspaces (`@fmt/core`, `@fmt/server`, `@fmt/web`).

**Spec:** `docs/superpowers/specs/2026-12-07-fmt41-umstellung-design.md` (Abschnitt „PR 1“), Hintergrund `docs/fmt4/AENDERUNGEN-2.1-bis-4.1.md` §5, §7, §10–§12.

## Global Constraints

- Sprache in Code-Kommentaren wie im Bestand (englisch in Code, deutsch in Texten für Nutzer); Commit-Nachrichten deutsch.
- Methodendaten nur in `data/fmt4/methoden/<kennung>.json` ändern, danach `node scripts/fmt4/projektion.mjs`; nie `data/bausteine` von Hand.
- Keine neuen Vokabularwerte, Definitionen oder altLabels (ändern E5-Vektoren und Schwellen).
- Tests ohne E5-Modell: `FMT_E5_MODEL_DIR=none`. Vor Server-/Web-Tests nach Datenänderungen `npm run build:data`.
- Jeder Commit endet mit:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` und `Claude-Session: https://claude.ai/code/session_01CjqeKXhwFuMXs65UYCSVx7`
- Nach einer Änderung an der Planung immer `npx tsx scripts/fmt4/messung-300.mts <label>` (nach `npm -w @fmt/core run build`) laufen lassen und Kennzahlen vorher/nachher im Bericht nennen (Ausgang ohne E5: 127/469 Fehlbesetzungen, 0 leere Pläne, 0 Stufenverstöße, 1 Plan unter 85 % der Zeit).

## Review Focus

- Kürzen unter die Mindestdauer darf auch in anderen Fällen als s2-bio nicht mehr vorkommen (Invariantentest über alle Golden-/Qualitätsszenarien).
- Die Einstiegsregel darf Ketten nicht leer laufen lassen, in denen der Einstieg legitim nur einen Vorwissenszustand liefert (z. B. `vorwissen-aktiviert`) – nur Zustände, die ein späterer Übungs-/Anwendungs-/Hauptschritt als Ziel hat, sind gesperrt.
- Ein E5-Vektor mit gleichem Schlüssel, aber geändertem Text muss neu kodiert werden (auch beim Laden aus dem Volume-Cache).
- Der Vokabulartest darf URIs (`http…`) aus Crosswalks und Freitextfacetten (Werttyp `text`, `zahl`, `bool`) nicht als Fehler melden.
- Leere Pläne, Stufenverstöße: bleiben 0 in der 300er-Messung.

---

### Task 1: Entscheidung 3 – Budgetklemme kürzt nie unter die Mindestdauer

**Files:** Modify `packages/fmt-core/src/zuordnung.ts` (Bereich Zeitverteilung/Kürzung, ca. Z. 2130–2480 und 2550–2650); Test `packages/fmt-core/test/fmt4/mindestdauer.test.ts` (neu).

- [ ] Step 1: Test schreiben: Für alle Szenarien aus `test/golden.test.ts` (THEMEN × 45/90 min) und alle Fälle aus `test/qualitaet/faelle-reihe*.ts` gilt für jeden Einsatz im Plan `einsatz.dauerMin >= baustein.dauerMin` (Wiederkehr analog); `it('keine Methode unter ihrer Mindestdauer')`. Dazu `it('s2-bio-genetik-digital: VBE nicht unter 20 min')` mit der Anfrage aus `faelle-reihe5.ts:217`.
- [ ] Step 2: `npx vitest run test/fmt4/mindestdauer.test.ts` im Workspace `packages/fmt-core` → FAIL (VBE 17 min).
- [ ] Step 3: Ursache mit superpowers:systematic-debugging finden (wo wird unter `dauerMin` gekürzt?) und so ändern, dass eine Methode, die nur mit Kürzung unter `dauerMin` passt, nicht gewählt wird; dann den nächsten Kandidaten versuchen; bleibt keiner, bleibt der Schritt offen mit Grund „Zeit reicht nicht“ (vorhandene `offenGruende`-Form).
- [ ] Step 4: Test grün; `qualitaet.test.ts` Fall `s2-bio-genetik-digital` grün (oder, falls der Fall andere Erwartungen verletzt, Befund im Bericht).
- [ ] Step 5: Ganze Kernsuite, 300er-Messung, Commit `fix(core): Methode nie unter Mindestdauer kürzen (Entscheidung 3)`.

### Task 2: Entscheidung 2 – Einstiegszustände erfüllen keine Übungs-/Anwendungsschritte

**Files:** Modify `packages/fmt-core/src/zuordnung.ts` (Zustandsfortschreibung entlang der Kette); Test `packages/fmt-core/test/fmt4/einstiegszustand.test.ts` (neu); bestehender Test `test/core.test.ts:707` („gebundener Schritt …“) muss grün werden.

- [ ] Step 1: Test: Anfrage `{ text: 'Sport Klasse 8, Ausdauerlauf, 45 Minuten', fachbereich: 'sport', raum: 'klassenraum', raumBietet: [], zielart: 'kondition' }` → `offenGruende` enthält `t2` und `t3`; allgemein: in keinem Plan der Golden-Szenarien wird ein Schritt mit Kettenrolle `haupt`/`sicherung` (bzw. Übung/Anwendung) allein dadurch erfüllt, dass ein Einstiegsschritt seinen Zielzustand (`nachbedingung`) geliefert hat.
- [ ] Step 2: FAIL bestätigen.
- [ ] Step 3: Regel umsetzen: Zustände, die eine Methode im Kettenschritt mit Rolle Einstieg liefert, zählen nicht als erfüllte Vorbedingung/Ziel für spätere Schritte, deren Ziel dieser Zustand ist (nur für diese Zustände; Vorwissenszustände wie `vorwissen-aktiviert` bleiben wirksam). Rollen- und Zustandsnamen aus `data/ketten.json` / `data/vocab.json` (`lernzustand`) lesen, keine Methodenkennung im Code.
- [ ] Step 4: Kernsuite, 300er-Messung, Commit `feat(core): Einstieg liefert keinen Zielzustand eines Übungsschritts (Entscheidung 2)`.

### Task 3: Entscheidung 1 – Datenvorschlag Einstiegsmethoden für „Fehlvorstellungen sichtbar“

**Files:** Create `data/fmt4/freigabe/einstiege-fehlvorstellungen.json`, `docs/fmt4/vorschlag-einstiege-fehlvorstellungen.md`.

- [ ] Step 1: Zustandscode für „Fehlvorstellungen sichtbar“ in `data/vocab.json` (Schema `lernzustand`) nachschlagen; alle Profile listen, die ihn heute liefern (`learning_state.produces`), und Kandidaten unter den 345 Profilen finden, die fachlich Fehlvorstellungen/Vorwissen sichtbar machen (z. B. Diagnose-, Abfrage-, Zuordnungs-, Concept-Cartoon-, Blitzlicht-, Vorhersage-Methoden), kurz genug für Einstiege (`dauerMin` ≤ 15) und ohne Stufen-/Raumhürden.
- [ ] Step 2: Freigabeliste im Format der bestehenden Listen (`freigegeben: null`, je Eintrag `kennung`, `facette: "learning_state.produces"`, `wert`, `begruendung`); 5–10 Einträge.
- [ ] Step 3: Wirkung simulieren (Profile temporär lokal ändern, Projektion, `golden.test.ts` „Einstiege wechseln“ und 300er-Messung) und Zahlen in die md-Datei schreiben; danach Profile zurücksetzen (nur die Liste wird committet).
- [ ] Step 4: Commit `data(fmt4): Vorschlag Einstiegsmethoden für Fehlvorstellungen sichtbar (Entscheidung 1)`.

### Task 4: Eindeutige Datenfehler korrigieren und Vokabulartest

**Files:** Test `packages/fmt-core/test/fmt4/vokabular-werte.test.ts` (neu); Modify `data/fmt4/methoden/*.json` (14 Profile mit Kurzcodes bei `classification.oeh_planning_tool`; live-abstimmung, fishbowl, dauer-intervallmethode laut K4-002/003/004/004b in `data/fmt4/freigabe/datenkorrekturen.json`), danach Projektion.

- [ ] Step 1: Test `it('jeder Codewert einer aktiven oder vorgeschlagenen Aussage steht im Vokabular seiner Facette')`: Facetten mit `werttyp: code` und Vokabular (`vocab`-Schema ggf. mit `gruppe`, Crosswalk-Datei, FMT-3-Vokabular-Datei) → Wertemenge; URIs aus Crosswalks über ihre `uri`/`id`. Erwartet: 0 fremde Werte.
- [ ] Step 2: FAIL mit den 42 Kurzcodes an 14 Profilen.
- [ ] Step 3: Kurzcodes auf OEH-URIs aus `data/crosswalk/oeh-didacticPlanningTools.json` abbilden, wo eine eindeutige Entsprechung existiert (gleiche Bezeichnung/altLabel); sonst Aussage streichen. Tabelle alt → neu in den Commit-Text und in `docs/fmt4/datenkorrekturen-41.md`.
- [ ] Step 4: K4-002, K4-003, K4-004/004b als eindeutige Datenfehler anwenden: in `datenkorrekturen.json` `freigegeben` auf `"2026-12-07"` setzen, `node scripts/fmt4/freigabe-anwenden.mjs`, aber **K4-001 nicht** (wartet auf Jan). Prüfen, dass `freigabe-anwenden.mjs` nur freigegebene Einträge anwendet.
- [ ] Step 5: `node scripts/fmt4/projektion.mjs && node scripts/fmt4/projektion.mjs --pruefen && node scripts/fmt4/verlusttest.mjs && npm run build:data`; Kernsuite (`mentions`, `fmt2-daten` jetzt grün), 300er-Messung (Wirkung von K4-004 auf Einstiege nennen).
- [ ] Step 6: Commit `data(fmt4): Kurzcodes Planungsinstrument, K4-002 bis K4-004b`.

### Task 5: E5 – veraltete Vektoren, Vollständigkeit, dqr

**Files:** Modify `apps/server/src/embeddings/e5-index.ts` (Texte, Wiederverwendung ca. Z. 54–125), ggf. `apps/server/scripts/e5-vektoren.ts`; Test `apps/server/test/e5-vollstaendig.test.ts` (neu) und `apps/server/test/e5-index.test.ts`.

**Interfaces:** `e5Texte(...)` liefert weiter `{ schluessel, schema, text }[]`; die Vektordatei-Einträge bekommen zusätzlich `textHash` (sha256 des Textes, hex, erste 16 Zeichen genügen).

- [ ] Step 1: Tests: (a) jeder Wert jeder Facette aus `data/fmt4/facetten.json` (`methoden_facetten` mit Code-Vokabular, inklusive Typisierungsvokabulare `instrument_classes`, `instrument_purposes`, `action_levels` und Crosswalk `oeh-didacticPlanningTools`) hat einen E5-Text; Ausnahme nur `oeh-faecher` (Schalter, Standard aus); (b) kein Text mit Schema `dqr`; (c) Wiederverwendung: ein Cache-Eintrag mit gleichem Schlüssel, aber anderem `textHash` wird neu kodiert (Kodierer als Fake injizieren, Aufrufe zählen).
- [ ] Step 2: FAIL bestätigen.
- [ ] Step 3: Umsetzen; Crosswalk-Texte aus Label + Definition/altLabels wie bei anderen Werten.
- [ ] Step 4: Server-Suite grün (außer den in Task 6 behandelten), Commit `fix(server): E5-Vektoren mit Texthash, alle Facettenvokabulare, ohne dqr`.

### Task 6: Übrige rote Tests

**Files:** je nach Ursache; Tests `apps/server/test/api-v3.test.ts` („GET /api/v3/methoden …“), `apps/server/test/plan-befunde.test.ts` (B3), Web-Test Baukasten-Schritt 2 (Datei per `FMT_E5_MODEL_DIR=none npm -w @fmt/web test` finden), Kern `golden.test.ts` „Einstiege wechseln“ und `ausgang.test.ts` (K4-001).

- [ ] Step 1: Je Test mit superpowers:systematic-debugging Ursache finden. Ist der Test veraltet (Erwartung passt zu FMT 4.1 nicht mehr, z. B. Zählung der Aussagen), Erwartung mit Begründung im Test-Kommentar anpassen; ist es ein Fehler, Code beheben.
- [ ] Step 2: „Einstiege wechseln“ und `ausgang` bleiben rot, solange Jan Entscheidung-1-Vorschlag und K4-001 nicht freigegeben hat: dann mit `it.fails`… **nicht** markieren, sondern im Bericht nennen (Jan entscheidet).
- [ ] Step 3: Volle Suiten `FMT_E5_MODEL_DIR=none npm test`; Ergebnis (rot/grün je Workspace) in den Bericht.
- [ ] Step 4: Commit(s) je Ursache.

### Task 7: Doku

**Files:** Modify `docs/fmt4/AENDERUNGEN-2.1-bis-4.1.md` (§3 Satz zu den neun Feldern: „aktiv, aber noch nicht freigegeben“; §10 K4-002–004b als angewendet; §12 Entscheidungen 1–3 mit Jans Antworten vom 2026-12-07; neuer Abschnitt „Vollständigkeit“ mit den Befunden der Prüfung und den offenen Datenvorschlägen: fehlende Definitionen ≈ 50 Werte, Einzellücken ki-chat/delivery.time/performance.action/demand_level/feedback.source, kanal nur auditiv, closeMatch kanal/exposition ↔ channels/exposure_features).

- [ ] Step 1: Text ändern, Commit `docs(fmt4): Entscheidungen 1–3, Vollständigkeitsprüfung`.
