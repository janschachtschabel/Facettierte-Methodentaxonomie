# FMT 3.0 – Abnahme in der App

Stand 2026-12-02. Ausgeführt im Repo-Wurzelverzeichnis nach `npm ci && npm run build`. Entwicklerpaket unter
`<paket>` (hier `/home/claude/fmt3-material/entwicklerpaket`); Python nur mit `-I`.

## 1 Prüfsumme des Referenzpakets (D12)

```sh
sha256sum <paket>/referenz/fmt-3.0-referenz.zip
cat data/fmt3/REFERENZ.sha256
```

Ergebnis: beide `3859b89d402443c836d33b1ab6af53b8af61f59a99295e754791a94a987b7c8b` (`fmt-3.0-referenz.zip`).

## 2 Migrationsabnahme

Zusammenführungen Z1–Z3 entschieden von Jan Schachtschabel am 2026-12-02 (Z4 Cocktail-Party bleibt eigene Methode):
`partnerinterview` → `drei-schritt-interview`, `quellenkritik-check` → `quellenkritik-faktencheck`,
`kopfstandmethode` → `reverse-brainstorming`. Die Entscheidungen zu den Abweichungen vom Referenzstand stehen in
[`abweichungsentscheidungen.json`](abweichungsentscheidungen.json) (3 entfernt, 3 geändert, 4 Datenkorrekturen
gegenstandslos: Nr. 1, 2, 6, 19 betrafen die aufgegangenen Methoden).

```sh
python3 -I <paket>/werkzeuge/migration_pruefen.py data/bausteine \
  --entscheidungen docs/fmt3/abweichungsentscheidungen.json --bericht docs/fmt3/migrationsbericht.json
```

Ergebnis (Exit 0, Bericht [`migrationsbericht.json`](migrationsbericht.json)):

```json
{"modus": "abnahme", "methoden": 311, "angenommen": true, "ungeklaert": 0, "strukturfehler": 0, "unbekannte_werte": {}, "neu": 0, "entfernt": 3, "geaendert": 3, "korrekturen_angewendet": 0, "korrekturen_bereits_umgesetzt": 21, "korrekturen_nicht_anwendbar": 4, "kollisionen": 0}
```

## 3 Binnendifferenzierung: 33 Abnahmefälle (D7)

```sh
python3 -I <paket>/baukasten/differenzierung30.py --faelle      # Referenz: „33 von 33 Fällen bestanden“
npm -w @fmt/core exec vitest run test/fmt3/differenzierung.test.ts
```

Ergebnis: Referenz 33 von 33; TypeScript-Portierung: alle 33 Fälle wie die Referenz und Volläquivalenz gegen
`differenzierung_gold.json` (112 Tests grün). Über HTTP und MCP zusätzlich je drei bzw. zwei Fälle
(`apps/server/test/api-v3-suche.test.ts`, `apps/server/test/mcp-fmt3.test.ts`).

## 4 Methodensuche: 120 Goldfälle (D4)

```sh
npm -w @fmt/core exec vitest run test/fmt3/suche-gold.test.ts
```

Ergebnis: 120 von 120 Goldfällen (62 Entwicklung, 15 + 12 Gegenproben, 7 Beispiele, 24 Zusatzfälle, davon 18
Eingabefehler) gleich in Ergebnisart, Klassen, Status, Achsen, Ursachen, Rangfolge und Rückfrage (122 Tests grün).
Der Goldtest läuft ausdrücklich gegen den vollständigen gelieferten Katalog (315 Varianten, mit den aufgegangenen
Methoden; deren Dokumenttexte für die Textnähe in `packages/fmt-core/test/fmt3/aufgegangen_texte.json`). Die App führt
die aufgegangenen Methoden nicht mehr: `katalogstand.varianten` ist dort 312. Die sieben Beispiele laufen zusätzlich über
`POST /api/v3/suche` mit gleichen Klassen und Status je Variante; Antworten und Fehler sind gegen
`antwort_3.0.schema.json` und `fehler_3.0.schema.json` geprüft.

## 5 Gesamt

```sh
npm run build && npm test
```
