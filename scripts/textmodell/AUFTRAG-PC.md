# Auftrag für den PC: Vektoren aufnehmen (Arctic fp32, Arctic int8, E5)

huggingface.co ist in der Cloud gesperrt; der PC nimmt auf, die Cloud wertet aus. Auf dem PC rechnet gleichzeitig ein
anderer Auftrag: höchstens **4 Threads**, die Läufe **nacheinander**, nicht nebeneinander. Fremde Prozesse nicht beenden.

1. Eigener Worktree neben dem Repo, damit der Arbeitsordner unberührt bleibt:
   `git fetch origin janschachtschabel/project-thread-o104lv` und
   `git worktree add -b claude/textmodell-aufnahme-pc ..\fmt-textmodell origin/janschachtschabel/project-thread-o104lv`.
   Dort `npm ci` und `npm run build:data`.
2. Modelle suchen, bevor etwas geladen wird: Arctic liegt vom 16./17.12. wahrscheinlich unter `..\modelle\arctic-m-v2`
   (gebraucht: `config.json`, `tokenizer.json`, `tokenizer_config.json`, `onnx/model.onnx` 1,2 GB, `onnx/model_int8.onnx`
   0,3 GB), E5 unter `models\multilingual-e5-small` im Repo-Ordner. Fehlt Arctic, mit
   `node scripts/download-textmodell.mjs` laden (`FMT_EMBEDDING_DTYPE=fp32`, danach `q8`).
   Zusätzlich `https://huggingface.co/api/models/Snowflake/snowflake-arctic-embed-m-v2.0` abrufen und das Feld `sha`
   (Commit) notieren.
3. Drei Läufe, `FMT_EMBEDDING_THREADS=4`, `FMT_EMBEDDING_MODEL_DIR=<Ordner>`:

   | FMT_EMBEDDING_MODEL | FMT_EMBEDDING_DTYPE | Ausgabe |
   |---|---|---|
   | arctic-embed-m-v2 | fp32 | `evaluation/textmodell/arctic-fp32.json.gz` |
   | arctic-embed-m-v2 | q8 | `evaluation/textmodell/arctic-q8.json.gz` |
   | e5-small | fp32 | `evaluation/textmodell/e5-fp32.json.gz` |

   `npx tsx scripts/textmodell/aufnahme.mts <ausgabe>`. Jeder Lauf dauert einige Minuten.
4. Die drei Dateien auf `claude/textmodell-aufnahme-pc` committen und nur diesen Branch pushen. Keinen Pull Request.
   Keinen Code ändern; bricht etwas ab, die Fehlermeldung melden.

Bericht: die Zeile mit den Zeiten je Lauf, der Commit des Modells, ob nebenher etwas anderes gerechnet hat, Auffälligkeiten.
