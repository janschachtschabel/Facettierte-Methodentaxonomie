# Auftrag für den PC: Vektoren von moz-embeddings-de-en aufnehmen

Wie der erste Auftrag (Arctic und E5, erledigt, Branch `claude/textmodell-aufnahme-pc`). Höchstens **4 Threads**, Läufe
**nacheinander**, fremde Prozesse nicht anfassen, keinen Code ändern.

1. Im Worktree `C:\Users\jan\github\fmt-textmodell` (Branch `claude/textmodell-aufnahme-pc`):
   `git fetch origin janschachtschabel/project-thread-o104lv` und
   `git merge --no-edit origin/janschachtschabel/project-thread-o104lv`, dann `npm run build:data`.
2. Modell laden (Mozilla, MIT, zusammen unter 200 MB), `FMT_EMBEDDING_MODEL=moz-de-en`:
   `node scripts/download-textmodell.mjs` einmal mit `FMT_EMBEDDING_DTYPE=fp32`, einmal mit `q8`. Commit (`sha`) aus
   `https://huggingface.co/api/models/Mozilla/moz-embeddings-de-en` notieren, ebenso die Dateigrößen und die Namen der
   ONNX-Ausgänge (`session.outputNames`) samt letzter Dimension; erwartet sind Token-Vektoren mit 256 Dimensionen.
3. Zwei Läufe mit `FMT_EMBEDDING_THREADS=4`: `npx tsx scripts/textmodell/aufnahme.mts <ausgabe>` für fp32 nach
   `evaluation/textmodell/moz-fp32.json.gz`, für q8 nach `evaluation/textmodell/moz-q8.json.gz`.
4. Beide Dateien committen und den Branch pushen, keinen Pull Request.

Bericht: Zeiten-Zeile je Lauf, Commit des Modells, Ausgänge, Auffälligkeiten.
