# Ablösung von `data/fmt3` – Vergleich der Engines vor und nach dem Umbau

Plan: `docs/superpowers/plans/2026-12-08-fmt41-pr3-fmt3-abloesen.md` (PR 3). Messskript: `scripts/fmt4/vergleich-engines.mts`,
Vergleichsfunktionen: `packages/fmt-core/src/fmt3/vergleich.ts`. Aufnahme des Ausgangs:
`packages/fmt-core/test/fixtures/abloesung/alt.json.gz`.

## Ausgang

Stand: Branch `claude/project-thread-pp4ytw`, Commit `17a1059` (vor Aufgabe 1), aufgenommen am 2026-12-08 über die Lader des
Kerns (`loadFmt3Data`, `ladeSuche`, `ladeSuche32`, Bausteine aus `data/bausteine`).

### Aufnahme

| Teil | Anzahl |
|---|---|
| Methoden (ohne aufgegangene) | 345, alle mit Typisierung, zusammen 346 Katalogvarianten (`experiment` hat zwei: `experiment:labor`, `experiment:alltag`) |
| `suche30` – Goldeingaben gegen den Katalog der App (Paarform, streng) | 120 (davon 18 Eingabefehler, wie in den Goldfällen) |
| `suche32` – Beispiele: sieben 3.0-Beispiele + sechs der Suche 3.2.8 | 13 (davon 1 Eingabefehler: `06_eingabefehler`) |
| `auftrag` – Szenarien 3.2 (52) und 100er-Satz | 152 (5 mit Fehlerantwort, wie in den Goldantworten) |
| `ablauf` – Abnahmefälle Komposition 3.1 | 33 (4 mit Fehlerantwort) |
| `differenzierung` – Fälle 3.0 | 33 (14 mit Fehlerantwort: B5c, D1, D3, V1–V11) |
| `teilgruppen` – Läufe aus `test/fmt3/anpassungen-faelle.ts` | 19 |

Verteilung des Suchstands: `vorlaeufig` 322, `pilot` 22, `keine` 1 (`gruppenbildung-zufall`), `vorschlag` 0, `nein` 0.

Direkt nach der Aufnahme: `vergleichen` gegen denselben Stand → 0 Abweichungen, K1–K6 = 0.

### 300er-Messung (`npx tsx scripts/fmt4/messung-300.mts ausgang-pr3`, ohne E5)

| Kennzahl | Wert |
|---|---|
| Fehlbesetzungen, die bleiben | 128/469 |
| leere Pläne | 0 |
| Stufenverstöße erkannt | 0 |
| Pläne unter 85 % der Zeit | 1 |
| fachfremde Methoden | 12/1588 |
| verschiedene Methoden | 149 |

Ergebnisdatei: `evaluation/fmt4/ausgang-pr3.json`. Die Messung läuft ohne E5 (`FMT_E5_MODEL_DIR=none`), damit sie mit der
Messung nach dem Umbau vergleichbar ist.

### Teststand

`FMT_E5_MODEL_DIR=none`: core 1767 Tests, davon 2 rot (bekannt, warten auf Jans Freigaben):
`test/ausgang.test.ts` „kein Qualitätsfall ist schlechter als im Ausgangsstand“ und `test/golden.test.ts` „Einstiege
wechseln: mehrere Einstiegsmethoden, keine eröffnet mehr als die Hälfte der Themen-Szenarien“. Server 510 grün, Web 513 grün.
