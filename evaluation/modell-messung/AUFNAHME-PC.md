# Aufnahme am PC (16./17.12.2026)

Gerät: Windows 11, CPU mit 16 logischen Kernen, onnxruntime-node, 4 Threads je Lauf. Aufgenommen mit
`scripts/modell-messung/aufnahme.mts`; 259 Schritte, 34.908 Paare (Reranker) bzw. 7.225 Texte (Embedding).

## Dateien

| Datei | Modell | Repo | Lizenz | ONNX (Größe) |
|---|---|---|---|---|
| `rr-lupe-german-small.json.gz` | lupe-german-small | `syntriq/lupe-german-reranker-small` | Apache-2.0 | `onnx/model.onnx`, eigener Export (563 MB) |
| `rr-horizon-small.json.gz` | horizon-small | `Horizon-Labs/multilingual-reranker-small` | Apache-2.0 | `onnx/model.onnx` (563 MB) |
| `rr-lupe-multi-small.json.gz` | lupe-multi-small | `syntriq/lupe-multilingual-reranker-small` | Apache-2.0 | `onnx/model.onnx` (563 MB) |
| `rr-lupe-multi-base.json.gz` | lupe-multi-base | `syntriq/lupe-multilingual-reranker-base` | Apache-2.0 | `onnx/model.onnx` (1.231 MB) |
| `emb-arctic-m-v2-int8.json.gz` | arctic-m-v2, Präfix `query: ` | `Snowflake/snowflake-arctic-embed-m-v2.0` | Apache-2.0 | `onnx/model_int8.onnx` (311 MB) |
| `emb-arctic-m-v2-int8-ohnepraefix.json.gz` | arctic-m-v2, ohne Präfix | ebd. | Apache-2.0 | `onnx/model_int8.onnx` |
| `emb-arctic-m-v2-fp32.json.gz` | arctic-m-v2, Präfix `query: ` | ebd. | Apache-2.0 | `onnx/model.onnx` (1.226 MB) |
| `emb-arctic-m-v2-fp32-ohnepraefix.json.gz` | arctic-m-v2, ohne Präfix | ebd. | Apache-2.0 | `onnx/model.onnx` |
| `emb-e5-small.json.gz` | multilingual-e5-small, mean, `query: ` | vorhandenes `models/multilingual-e5-small` | MIT | `onnx/model.onnx` |

## Zeit je Paar bzw. Text (einzeln, ohne Parallellast)

Gemessen auf den ersten 15 Schritten (1.757 Paare) bzw. den ersten 1.000 Texten, 4 Threads, Batch 16 bzw. 8.
Die `msJePaar`/`msJeText` in den Aufnahmedateien sind unter Parallellast entstanden (bis zu drei Läufe gleichzeitig)
und taugen nicht zum Vergleich.

| Modell | ms/Paar | | Modell | ms/Text |
|---|---|---|---|---|
| lupe-german-small | 75,5 | | e5-small (fp32) | 24,3 |
| horizon-small | 76,0 | | arctic-m-v2 int8 | 67,2 |
| lupe-multi-small | 74,9 | | arctic-m-v2 fp32 | 109,7 |
| lupe-multi-base | 176,1 | | | |

## Auffälligkeiten

- **lupe-german-small** ist in der Modellkarte als veraltet markiert und durch `syntriq/lupe-multilingual-reranker-small`
  ersetzt („auf allen gemessenen Testsets gleich gut oder besser“). Das Repo hat kein ONNX: mit
  `scripts/modell-messung/export_onnx.py` (torch.onnx, optimum war nicht installiert) exportiert; ONNX gegen PyTorch
  an Paaren mit 142–144 Token (über dem 128er-Gleitfenster) geprüft, max. Abweichung 1e-5. Der Nachfolger
  lupe-multi-small ist zusätzlich aufgenommen.
- Alle Reranker liefern ein Logit (Ausgang `logits`, Breite 1, keine `token_type_ids`). Gegenprobe: Python-Tokenizer
  + ONNX ergibt für Schritt 0 und 100 dieselben Scores wie die Aufnahme (Differenz 0).
- Rangkorrelation je Schritt (Spearman, Mittel über 259 Schritte): german-small–horizon 0,78; horizon–multi-small
  0,78; multi-small–multi-base 0,80; german-small–multi-base 0,58. Die Modelle ordnen also merklich verschieden.
- **Arctic**: Pooling CLS (`1_Pooling/config.json`), geprüft: CLS aus `token_embeddings` = `sentence_embedding` des ONNX.
  Laut Modellkarte bekommt nur die Anfrage das Präfix `query: `, Dokumente keins. Darum je Variante zwei Aufnahmen:
  Anfragevektoren aus der Datei mit Präfix, Methodentexte aus `…-ohnepraefix`. `config.json` verlangt
  `trust_remote_code` (GteModel), das ONNX nicht. Die Vektoren sind auf Länge 1 normiert und haben 768 Dimensionen.
- **Arctic int8 weicht spürbar von fp32 ab**: Kosinus int8~fp32 je Text Mittel 0,963, 1-%-Quantil 0,941,
  Minimum 0,889 (zum Vergleich: E5-Neuaufnahme gegen Bestand 1,0000). Ob das die Rangfolge stört, zeigt die Auswertung.
- E5-small neu aufgenommen: deckt sich mit `evaluation/wlo-real/e5-aufnahme.json.gz` (Kosinus ≥ 0,99999999).

## Skriptänderungen

`aufnahme.mts`: `FMT_THREADS` (Threads, Standard 4), `FMT_SCHRITTE`/`FMT_TEXTE` (nur die ersten n, für die
Zeitmessung). Ohne diese Variablen verhält es sich wie zuvor. Neu: `export_onnx.py` (siehe oben).
