# Auftrag: WLO-Testsätze mit und ohne E5 (auf Jans PC)

Die Cloud kann das E5-Modell nicht laden. Bisher liefen alle WLO-Messungen ohne E5, im Betrieb ist E5 aber aktiv.
Dieser Lauf erzeugt dieselben Pläne einmal ohne und einmal mit E5, damit beide blind verglichen werden können.

1. Branch `claude/project-thread-w89gex` holen, `npm ci` falls nötig, dann `npm run build:data`.
2. Modell prüfen: `models/multilingual-e5-small` (fp32) muss vorhanden sein. Fehlt es, mit `FMT_E5_DOWNLOAD=1` einmal laden.
3. Je Satz (`faelle.json`, `pruefsatz.json`, `frischsatz.json`; Kürzel w, p, f) zwei Läufe:
   - ohne E5: `FMT_MESSUNG_FAELLE=<datei> npx tsx scripts/wlo-testsatz/messung.mts e5aus-<kürzel>`
   - mit E5: `FMT_MESSUNG_E5=1 FMT_MESSUNG_FAELLE=<datei> npx tsx scripts/wlo-testsatz/messung.mts e5an-<kürzel>`
   Unter Windows die Variablen mit `$env:NAME="wert"` in PowerShell setzen.
4. Die sechs Dateien aus `evaluation/wlo-real/` nach `evaluation/wlo-real/e5-vergleich/` verschieben, committen und
   auf denselben Branch pushen. Keine Rohdaten, keine Modelldateien.
5. Kennzahlen beider Läufe (Konsolenausgabe) und die Zeile „E5 geladen: …“ im Ergebnis melden.
