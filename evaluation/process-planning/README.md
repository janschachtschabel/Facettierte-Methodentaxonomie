# Prozessplanung – Gold-Kandidaten für 300 Szenarien

Dieser Benchmark isoliert die vorgelagerte Prozessplanung: didaktischer Ansatz, Ablaufmuster und Ablaufkette. Konkrete Unterrichtsmethoden sind ausdrücklich ausgeschlossen.

## Status
Die v0.1-Datei ist ein regelbasiert generierter Gold-Kandidatenstand, noch kein fachlich validierter Goldstandard. Jede Zuordnung ist als draft_rule_based_unreviewed markiert und benötigt menschliche Prüfung. Frühere Gutachten im Quelldatensatz betreffen Methodenpläne und werden nicht als Goldlabels für die Prozessplanung missverstanden.

Vage, widersprüchliche oder sicherheitskritische Edge Cases erhalten keine erzwungene Kette.

## Taxonomiequellen
- data/fmt4/ansatzregister.json
- data/fmt4/ablaufmuster.json
- data/ketten.json

## Bewertungsdimensionen
1. Ansatzfamilie: Exact Match und akzeptierte Alternativen.
2. Querschnittsprinzipien: Multi-Label Precision/Recall/F1.
3. Ablaufmuster: Exact Match und akzeptierte Muster.
4. Ablaufkette: Exact Match und Treffer über akzeptierte Ketten.
5. Phasenfolge: Schritt-ID-Übereinstimmung, normalisierte Edit-Distanz, Pflichtschritt-Abdeckung und strukturelle Gültigkeit.

Die 300 Szenarien sind Entwicklungs-/Kalibrierungsdaten und wegen früherer Nutzung kein unabhängiger Holdout.

## Reproduzierbare Prüfung und Baseline
- Gold-Validierung: `node scripts/process-planning/validate_gold_300.mjs`
- Prozess-only Baseline nach `npm run build:data`: `npx tsx scripts/process-planning/evaluate_process_300.mts baseline`
- Der Baseline-Runner verwirft Methodenkennungen und Methodendetails vor dem Speichern; nur Ansatz-, Muster-, Ketten- und Strukturinformationen bleiben erhalten.
