# Auftrag für Jans PC: Reranker und Embedding aufnehmen

Ziel: Scores bzw. Vektoren der Kandidatenmodelle aufnehmen; ausgewertet wird in der Cloud (dort ist huggingface.co
gesperrt). Nur Modelle mit offener Lizenz (Apache-2.0/MIT); Jina-Reranker (CC BY-NC) nicht.

## Vorbereitung

1. Im Repo-Ordner den Branch `claude/project-thread-0d8895` holen (eigener Worktree, z. B.
   `git worktree add ..\fmt-modellmessung origin/claude/project-thread-0d8895`), dort `npm ci`.
2. Modelle nach `..\modelle\<name>\` laden (je `tokenizer.json`, `tokenizer_config.json`, `config.json`, ONNX-Datei).
   Die Dateiliste eines Modells steht unter `https://huggingface.co/api/models/<repo>` (Feld `siblings`),
   Dateien unter `https://huggingface.co/<repo>/resolve/main/<datei>`. Lizenz in der Modellkarte prüfen und notieren.

| Name | Repo | ONNX |
|---|---|---|
| lupe-german-small | `syntriq/lupe-german-reranker-small` | `onnx/model.onnx` (fp32) |
| horizon-small | `Horizon-Labs/multilingual-reranker-small` (genauen Repo-Namen über die HF-Suche prüfen) | fp32 |
| lupe-multi-base | `syntriq/lupe-multilingual-reranker-base` | fp32 |
| arctic-m-v2 | `Snowflake/snowflake-arctic-embed-m-v2.0` | int8 (`onnx/model_int8.onnx` oder `onnx/model_quantized.onnx`), zusätzlich fp32, wenn vorhanden |
| e5-small | vorhandenes `models\multilingual-e5-small` | `onnx/model.onnx` |

   Hat ein Reranker kein ONNX: mit Python `optimum` exportieren (`optimum-cli export onnx --model <repo>
   --task text-classification <ziel>`), wenn Python verfügbar ist; sonst im Bericht vermerken und weiter.
   Prüfen, ob `config.json` von arctic-m-v2 `trust_remote_code` verlangt; das ONNX braucht es nicht.

## Aufnahme

```
npx tsx scripts/modell-messung/aufnahme.mts reranker ..\modelle\lupe-german-small evaluation\modell-messung\rr-lupe-german-small.json.gz
npx tsx scripts/modell-messung/aufnahme.mts reranker ..\modelle\horizon-small evaluation\modell-messung\rr-horizon-small.json.gz
npx tsx scripts/modell-messung/aufnahme.mts reranker ..\modelle\lupe-multi-base evaluation\modell-messung\rr-lupe-multi-base.json.gz
npx tsx scripts/modell-messung/aufnahme.mts einbettung ..\modelle\arctic-m-v2 cls "query: " evaluation\modell-messung\emb-arctic-m-v2-int8.json.gz onnx\model_int8.onnx
npx tsx scripts/modell-messung/aufnahme.mts einbettung <e5-ordner> mean "query: " evaluation\modell-messung\emb-e5-small.json.gz
```

Erst mit einem Modell kurz prüfen, dass Scores plausibel streuen (nicht alle gleich, Werte je Schritt verschieden).
Der Reranker nimmt das Logit (bei zwei Klassen die zweite). Bricht ein Modell am Eingabeformat ab (z. B.
fehlende `token_type_ids`, anderer Ausgabename), das Skript minimal anpassen und die Änderung im Bericht nennen.
Arctic: Pooling CLS laut Modellkarte prüfen; bei Mean-Pooling `mean` verwenden.

## Abschluss

Die `.json.gz`-Dateien (und Skriptänderungen) committen und auf einen eigenen Branch pushen
(z. B. `claude/modellmessung-pc`). Kurzer Bericht: je Modell Repo, Lizenz, ONNX-Datei und Größe, ms je Paar/Text,
Auffälligkeiten.
