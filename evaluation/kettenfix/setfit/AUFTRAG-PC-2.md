# Auftrag PC 2: kreuzvalidierte Lesungen und Vektoren (17.12.2026 abends)

Anschluss an `AUFTRAG-PC.md` / `PROTOKOLL.md` (Bericht 3.12: kein Gewinn, wenn die Wertetabelle auf Haiku-Lesungen
trainiert ist und dann Modell-Lesungen bekommt). Nächster Versuch in der Cloud: die Wertetabelle auf **Modell-Lesungen**
trainieren. Dafür braucht es Lesungen der Trainingsfälle, die das Modell nicht gesehen hat.

Texte wie gehabt lokal mit `npx tsx scripts/kettenfix/texte.mts <datei>` erzeugen; Texte und Gewichte nie committen.

## 1. Vektoren (schnell, zuerst)
Für `intfloat/multilingual-e5-small` (Präfix „query: “) und `sentence-transformers/paraphrase-multilingual-mpnet-base-v2`
die normalisierten Satzvektoren aller 960 Fälle aus `daten.jsonl` (wie in `kopf_lauf.py`, max 384 Tokens) als
`evaluation/kettenfix/setfit/vektoren-<modell>.npz` speichern (`faelle` = Liste der Fall-Kennungen, `E` = float16-Matrix).
Committen und pushen, bevor Schritt 2 beginnt.

## 2. Kreuzvalidierte Lesungen V3b (lang, im Hintergrund)
`scripts/kettenfix/mehrkopf_lauf.py` mit genau den Einstellungen von V3b (xlm-roberta-base, 6 Epochen, LR 5e-5,
Kopf-LR 2e-3, Seed 42) **3-fach kreuzvalidiert über split=train** (Folds stratifiziert nach `kette`, Seed 42): je Fold auf
2/3 trainieren, das übrige Drittel vorhersagen. Ausgabe `vorhersagen-v3b-oof.jsonl` im Format von `vorhersagen-*.jsonl`
für alle 668 Trainingsfälle. Optional ein Schalter im Skript (`--oof=3`). Nach jedem Fold die bisherigen Zeilen
committen und pushen.

## 3. Protokoll
Kurzer Abschnitt „PC 2“ in `PROTOKOLL.md`: Laufzeiten, Auffälligkeiten. Branch: `claude/setfit-pc-2`.
