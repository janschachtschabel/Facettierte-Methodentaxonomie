# Auftrag PC: Stundenmerkmale ohne LLM lesen (SetFit, feinabgestimmter Klassifikator)

Ziel: Prüfen, ob ein kleines, lokal laufendes Modell (CPU, ohne LLM-Aufruf) die Werte, die heute Haiku aus dem Szenariotext
liest, gut genug liest, damit die wertebasierte Kettenwahl (data/kettenwerte.json, PR 86) auch ohne LLM wirkt.
Bisher ohne Gewinn: Regeln, E5-Ähnlichkeit, Reranker (Bericht docs/qualitaet/2026-12-17-kettenfix-messungen.md, 3.5).

## Daten
`evaluation/kettenfix/setfit/daten.jsonl`, 960 Zeilen: `fall`, `satz` (q 300er, w WLO, p Prüfsatz, f Frischsatz, s synthetisch),
`split` (train = q+w+s, 668; test = p+f, 292), `labels` (Ziele, gelesen von Haiku), `kette_ok` (nur Information).
Die Texte sind nicht eingecheckt: `npx tsx scripts/kettenfix/texte.mts <lokale-datei.jsonl>` erzeugt sie (`fall`, `text`)
aus den Testsätzen im Repo; Zuordnung über `fall`. Texte und Modelle bleiben lokal.
Ziele (je Feld eine Klasse): ausgangspunkt, arbeitsgegenstand, hauptarbeitsform, stundenprodukt, stundenfunktion, sozialform,
vorlauf, zielart, handlung (erste Lernhandlung), kette (beste Kette laut Gold; null = auslassen).

## Protokoll
- Training nur auf split=train, Auswertung nur auf split=test. Keine Hyperparametersuche auf test; wenn nötig, 5-fach-KV
  innerhalb von train. Seed 42.
- Je Ziel ein eigenes Modell (oder ein gemeinsamer Encoder mit Köpfen; dann dokumentieren).
- Varianten, in dieser Reihenfolge, bis die Zeit reicht:
  1. SetFit mit `intfloat/multilingual-e5-small` (Eingabe mit Präfix „query: “), Kopf LogisticRegression,
     num_iterations 20, 1 Epoche.
  2. SetFit mit `sentence-transformers/paraphrase-multilingual-mpnet-base-v2`.
  3. Feinabgestimmter Sequenzklassifikator (z. B. `deepset/gbert-base` oder `xlm-roberta-base`), 3–4 Epochen, max 384 Tokens.
  Ein Token-Klassifikator braucht Spannen-Gold (welche Wörter tragen den Wert); das gibt es nicht. Nicht bauen, im Protokoll
  vermerken.
- Nur offene, kommerziell nutzbare Modelle (Jina ausgeschlossen); Lizenz im Protokoll nennen.

## Ausgabe (committen auf Branch `claude/setfit-pc`)
- `evaluation/kettenfix/setfit/vorhersagen-<variante>.jsonl`: je Testfall
  `{"fall": "...", "<ziel>": {"wert": "...", "p": 0.83, "top3": [["wert", 0.83], ...]}, ...}` für alle Ziele.
- `evaluation/kettenfix/setfit/PROTOKOLL.md`: je Variante und Ziel Genauigkeit und Makro-F1 auf test, Trainingszeit,
  Modellgröße, Inferenzzeit je Text auf CPU (Median über 100 Texte, 1 Thread und alle Threads), Auffälligkeiten.
- Keine Texte und keine Modellgewichte committen.
Die Cloud wertet danach aus, wie gut die Kettenwahl mit diesen Vorhersagen statt der Haiku-Lesung wird.
