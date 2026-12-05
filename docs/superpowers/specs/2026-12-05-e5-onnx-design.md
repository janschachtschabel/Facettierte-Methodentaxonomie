# E5-Embeddings per ONNX – Entwurf (2026-12-05)

## Absicht
Model2Vec hat im 300-Szenarien-Test schlecht funktioniert (kontextfreie Wortkollisionen). `intfloat/multilingual-e5-small` hat im Benchmark der Test-300-Branch die Zielart deutlich besser erkannt, aber nur mit extern eingespeisten Werten (`e5Zielart`, `e5Methods`). Ziel: E5 läuft im Server selbst, für Baukasten (KI-frei) und REST-API. Im MCP ordnet das LLM des Nutzers selbst zu.

Jan (2026-12-05): Abweichungen von der FMT-3.0-Referenz sind unkritisch; E5 über ONNX fp32; Vokabular-Embeddings vorberechnen; „Ja, mit Messung fp32 und int8“ (abschaltbar einbauen, beide Varianten messen, bevor es Standard wird).

## Ziele
- E5 abschaltbar: lädt nur, wenn das Modell vorliegt; sonst bleibt alles wie heute (Model2Vec, falls vorhanden, sonst BM25).
- Variante wählbar: `FMT_E5_DTYPE=fp32|q8` (Standard fp32).
- Vektoren für Zielart-Prototypen, Methoden und alle Vokabelwerte werden beim Build vorberechnet und tragen die Prüfsumme des Modells; passt sie nicht, rechnet der Server beim Start neu.
- Pro Anfrage wird nur der Nutzertext einmal kodiert.
- Dieselbe Textauswertung (Wortregeln + E5) für `/api/v1/plan` und den Baukasten.

## Nicht-Ziele
- Kein E5 im Browser (Modellgröße).
- Keine neuen Schwellen ohne Messung; die Schwellen der Branch gelten als Startwert.
- Model2Vec wird nicht entfernt, solange die Messung aussteht.

## Ansätze
1. **onnxruntime-node + @huggingface/tokenizers (gewählt):** schlank (Tokenizer < 1 MB), Mean-Pooling und Normierung selbst (wenige Zeilen).
2. transformers.js: bequemer, zieht aber sharp und onnxruntime-web (~170 MB) mit.
3. WASM-Laufzeit: läuft auf Alpine, aber langsamer.
Gewählt 1; Docker-Basis wechselt deshalb von `node:22-alpine` auf `node:22-bookworm-slim` (onnxruntime-node braucht glibc).

## Entscheidungen (Claude)
- E5-Präfix „query: “ auf beiden Seiten (symmetrische Aufgabe laut Modellkarte).
- Modellordner im Hugging-Face-Layout (`tokenizer.json`, `tokenizer_config.json`, `onnx/model.onnx`, `onnx/model_quantized.onnx`), Standard `models/multilingual-e5-small`, über `FMT_E5_MODEL_DIR` (Wert `none` schaltet ab).
- Benchmark-Felder `e5Zielart`/`e5Methods` bleiben als Eingang für externe Messungen; ohne sie rechnet der Server selbst.
- Baukasten: neuer Endpunkt `POST /api/v1/textsignale` liefert `zielart` und `semanticScores`; die Seite holt sie beim Tippen (verzögert) und nimmt sie in die Anfrage, solange der Text gleich ist. Fehlt der Server oder E5, bleibt alles wie bisher.
- MCP: `build_scenario_plan` beschreibt, dass das LLM Zielart und Lernhandlung aus `list_vocabularies` selbst setzen soll; gesetzte Felder schalten E5 ab.
