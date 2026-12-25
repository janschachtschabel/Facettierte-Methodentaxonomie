# Training auf dem GPU-Rechner (vorbereitet am 24.12.2026)

Der Rechner hat zwei RTX 5060 Ti mit je 16 GB. **Gestartet wird erst gemeinsam mit Jan.** Texte, Daten und Gewichte nie committen.

## Ein Modell für alle Merkmale
Ein gemeinsamer Encoder liest alle Merkmale in einem Durchgang; je Merkmal kommt nur ein kleiner Kopf dazu.

- **Zehn Köpfe wie bisher:** ausgangspunkt, arbeitsgegenstand, hauptarbeitsform, stundenprodukt, stundenfunktion, sozialform, vorlauf,
  zielart, handlung, kette.
- **Drei Köpfe zur Probe:** bildungsstufe, fachbereich, planungsprofil. Die Werte liegen bei den Abläufen schon vor. Der Server
  nutzt sie erst, wenn sie besser lesen als die Wortregeln und die zehn anderen Köpfe nicht schlechter werden.
- **Kein Modell nötig:** Minuten, Gruppengröße, Termine, Lehrende, Internet, Vorbereitungszeit. Sie stehen als Zahl oder Wort im Text, dafür sind Regeln da.
- **Noch ohne Trainingswerte:** Lernzielniveau, Weltbezug, Repräsentation, Vorwissen, Raum, Technik, Ansatz. Sie bekämen im selben Modell weitere
  Köpfe, sobald sie an den Kurzanfragen beschriftet sind. Für die Kettenwahl zählen Zielart und Lernhandlung am meisten
  (`docs/qualitaet/2026-12-17-kettenfix-messungen.md`), deshalb ist das kein Hindernis für den Start.

## 1. Einrichten (einmalig, etwa 10 GB Downloads)
1. Aktueller NVIDIA-Treiber, Python 3.12, Git, mindestens 60 GB freier Platz.
2. In einem eigenen Ordner:
```
git clone https://github.com/janschachtschabel/Facettierte-Methodentaxonomie.git fmt-training
cd fmt-training
python -m venv .venv
.venv\Scripts\activate          (Linux: source .venv/bin/activate)
pip install torch --index-url https://download.pytorch.org/whl/cu128
pip install transformers scikit-learn numpy
```
Die RTX 50 braucht eine PyTorch-Fassung mit CUDA 12.8 oder neuer; ältere Fassungen sehen die Karte, rechnen aber nicht darauf.
3. Den Ordner `training-paket-2026-12-25` (`daten.jsonl`, `texte.jsonl`, `texte-zurueckgehalten.jsonl`, `daten-zurueckgehalten.jsonl`) vom bisherigen PC neben `fmt-training` kopieren.

## 2. Prüfen (Minuten)
```
python scripts/kettenfix/vergleich/gpu_pruefen.py ..\training-paket-2026-12-25\daten.jsonl ..\training-paket-2026-12-25\texte.jsonl
python scripts/kettenfix/vergleich/laeufe.py ..\training-paket-2026-12-25\daten.jsonl ..\training-paket-2026-12-25\texte.jsonl --kandidaten=gbert-large,gbert-base --gpus=0,1 --epochen=3 --probe=300 --zusatz=voll --ziele=bildungsstufe,fachbereich,planungsprofil
```
Der erste Befehl nennt jeden Mangel mit Abhilfe, der zweite misst die Dauer. Ohne `--zusatz` überspringt er
gbert-base, weil dazu schon ein Ergebnis im Repo liegt; kurze Proben zeigen zu lange Zeiten, weil sie den Anlauf mitzählen. Es wird noch nichts trainiert, was bleibt.

## 3. Trainieren (nach Jans Startsignal)
```
python scripts/kettenfix/vergleich/laeufe.py ..\training-paket-2026-12-25\daten.jsonl ..\training-paket-2026-12-25\texte.jsonl --kandidaten=gbert-large,gbert-base --seeds=42,7,13 --gpus=0,1 --epochen=3 --zusatz=voll --ziele=bildungsstufe,fachbereich,planungsprofil --speichern=ja --lesen=..\training-paket-2026-12-25\texte-zurueckgehalten.jsonl
```
**Zweite Messung:** Vier neuere Ketten (19 % der Trainingsfälle) kommen im Test mit 710 Fällen nicht vor und zählen dort immer als Fehler. Darum
liest jeder Lauf zusätzlich die 6.863 Abläufe, die nicht im Training sind. Deren Werte stammen von Sonnet: Sie zeigen, wie gut das Modell Sonnet
nachahmt, die echten WLO-Fälle bleiben der Maßstab für die Wahl.

Danach zum Vergleich dieselben Daten mit `--kandidaten=geistbert-base,mmbert-base --seeds=42 --zusatz=voll`; GeistBERT lag in der Vorrunde etwa gleichauf mit gbert-base. Liegt eines der beiden vorn, folgen Seeds 7 und 13.

Je Karte ein Lauf. Nach einem Abbruch genügt derselbe Aufruf. Danach zum Vergleich einmal ohne die drei Probeköpfe:
gleicher Aufruf mit `--seeds=42 --zusatz=voll10` und ohne `--ziele`. Drei Epochen sind vorher festgelegt und werden nicht nach Blick auf den Test geändert.

## 4. Zurückgeben
`evaluation/kettenfix/setfit/vorhersagen-v5-*-voll*.jsonl` und `metriken-v5-*-voll*.json` (dürfen ins Repo), dazu der Ordner
`models/<beste Variante>` (nicht ins Repo). Auswertung mit `messen.py` und `entscheidung.py`, danach `onnx_export.py`.

## Daten bauen (auf dem bisherigen PC)
Trainingsfälle sind die alten Fälle, die 194 eigens geschriebenen Anfragen und alle beschrifteten Abläufe mit `teil=train`; Test bleiben die 710 Fälle.
Dazu kommen 2.028 echte WLO-Fälle (`wlo-training.jsonl`). Darin stehen Kurzanfragen und Merkmale, keine Volltexte; die 470 Testfälle, alles gleicher
Herkunft und Einträge mit KI-Vorbehalt fehlen. Merkmale, bei denen zwei Lesungen nicht übereinstimmten, sind leer.
Vor dem Bau die Abläufe nachbeschriften (`scripts/kettenfix/vergleich/nachbeschriften.py`), sonst fehlen die Einträge vom 25.12.2026.
Je Ablauf genau eine Beschriftung (die neue Skala). `labels` enthält die zehn Merkmale und bildungsstufe, fachbereich, planungsprofil aus den
Angaben des Ablaufs, übersetzt in die Werte aus `data/vocab.json`; ohne eindeutige Zuordnung bleibt der Wert leer. Aufruf von `datensatz.py` mit
`--weitere=bildungsstufe,fachbereich,planungsprofil`.
