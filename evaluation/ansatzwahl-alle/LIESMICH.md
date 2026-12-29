# Ansatztabelle mit allen 85 Köpfen: Kandidat (29.12.2026)

`ansatzwerte-kandidat.json` gewichtet alle 85 Köpfe des Stundenlesers (543 Spalten „kopf=wert“, dieselben 39 Ansätze und dieselbe Reihenfolge
wie `data/ansatzwerte.json`), auch die 16, die die ausgelieferte Tabelle nicht kennt. `data/ansatzwerte.json` ist nicht ersetzt.

## Lernen (`scripts/kettenmodell/trainiere_alle_ansatzwerte.py`)

- Ziel: erste Wahl der Ansatzlesung `evaluation/ansaetze/lesungen/A.jsonl` (2161b0cb…). Ein solches Etikett haben nur die 2.518 WLO- und
  geschriebenen Stunden. Die Abläufe tragen keins; ihr Kopf ansatz ist eine der zwölf Familien und bleibt Eingang.
- Merkmale: die Etiketten des Trainingspakets mit 85 Köpfen (`alles/daten.jsonl`, f7f1563b…), alle Köpfe einschließlich ansatz und kette.
  Lernfälle: 2.118 (split=train, ohne die 400 Prüffälle D2). Lückenfest: jeder Fall ein zweites Mal nur mit den neun Kernköpfen und ansatz.
- Multinomiale logistische Regression; C per fünffacher Kreuzprüfung an den Lernfällen (`kreuzpruefung.json`): C 0,3, 88,4 % „einer der zwei
  ersten Vorschläge passt“.

## Messung an D2 (`scripts/kettenfix/vergleich/kandidat_messen.py ansatz`, `messung-d2-leser.json`)

Einer der zwei ersten Vorschläge ist erste oder zweite Wahl der Lesung, 400 Fälle, gepaart, 95-%-Bereich. Prüffälle aus `D2.jsonl` und `A.jsonl`
(ohne die Merkmalsdateien, die auf der Workstation fehlen). „heute“ ist nur die Tabelle `data/ansatzwerte.json`, ohne Elementteil.

| Leser | heute | Kandidat | Kandidat gegen heute |
|---|---:|---:|---:|
| Haiku | 91,8 | 88,0 | −3,8 (−6,6 bis −0,9) |
| Haiku und GeistBERT | 95,5 | 92,5 | −3,0 (−5,1 bis −0,9) |
| GeistBERT | 93,0 | 91,2 | −1,8 (−3,9 bis +0,4) |
| GeistBERT, nur neun Köpfe und ansatz | 90,0 | 87,2 | −2,8 (−4,9 bis −0,6) |

**Der Vergleich ist nicht fair.** `data/ansatzwerte.json` ist an allen 2.518 Fällen gelernt (`faelle` 2518), also auch an den 400 Prüffällen;
der Kandidat hat sie nie gesehen. Dieselbe Bauart wie heute, ohne D2 gelernt, erreichte in `evaluation/elementwahl/ALLE-MERKMALE.md`
(Tabelle und Elementteil) Haiku 88,2, Haiku und GeistBERT 92,5, GeistBERT 91,2: so viel wie der Kandidat ohne Elementteil
(88,0, 92,5, 91,2), aber nicht gepaart. Für eine Entscheidung fehlt die gepaarte Messung gegen eine ohne D2 gelernte Tabelle heutiger Bauart.

An den zurückgehaltenen Abläufen lässt sich der Ansatz nicht messen: Sie haben kein Ansatzetikett. Testsatz nicht gelesen.
