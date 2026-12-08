# Messungen FMT 4.0

Erzeugt mit `npx tsx scripts/fmt4/messung-300.mts <label>` (300 Freitext-Szenarien aus `apps/server/test/qualitaet300/faelle.json`, ohne LLM).

| Datei | Stand |
|---|---|
| `baseline-3x.json` | Ausgangsstand `3d3d7fc` (Bausteine 2.1 wie geliefert) |
| `paritaet-projektion.json` | Bausteine aus `data/fmt4` projiziert – 300/300 Pläne identisch zur Baseline |
| `e1-fachbereich.json` | Fachbereichserkennung vereinheitlicht |
| `e2-experiment-sprechen.json` | Experimentier- und Sprechanlässe |

Je Datei: `kennzahlen` (Zusammenfassung), `roh` (Zähler), `faelle` (Fall-IDs je Fehlerklasse), `plaene` (Methodenfolge mit Minuten je Fall, für Plan-für-Plan-Vergleiche).
