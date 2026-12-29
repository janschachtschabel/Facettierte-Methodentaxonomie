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

## Faire Messung an D2 (`messung-d2-fair.json`)

Gegenüber: heutige Bauart ohne D2 gelernt (`ansatzwerte-heute-ohne-d2.json`, Elementteil `elementgewichte-ansatz-heute-ohne-d2.json`).
`kandidat_messen.py` rechnet den Elementteil jetzt wahlweise mit (`--elemente-heute`, `--elemente-kandidat`). Gepaart, 95-%-Bereich.

| Leser | heute (Tabelle) | heute mit Elementteil | Kandidat (85 Köpfe) | gegen heute (Tabelle) | gegen heute mit Elementteil |
|---|---:|---:|---:|---:|---:|
| Haiku | 85,5 | 86,8 | 88,0 | +2,5 (−0,3 bis +5,3) | +1,2 (−1,2 bis +3,7) |
| Haiku und GeistBERT | 89,5 | 91,2 | 92,5 | +3,0 (+0,8 bis +5,2) | +1,2 (−0,8 bis +3,3) |
| GeistBERT | 90,0 | 91,0 | 91,2 | +1,2 (−1,0 bis +3,5) | +0,2 (−2,0 bis +2,5) |
| GeistBERT, nur neun Köpfe und ansatz | 88,5 | 87,0 | 87,2 | −1,2 (−2,9 bis +0,4) | +0,2 (−1,6 bis +2,1) |

Der Kandidat ist bei keinem Leser gesichert schlechter, auch nur mit den Kernköpfen nicht; gegen die Tabelle allein mit Haiku und GeistBERT
gesichert besser. Damit erfüllt er die Regel. Der Kandidat hat keinen eigenen Elementteil.

## Elementteil für den Kandidaten (`elementgewichte-ansatz-kandidat.json`, `messung-d2-elementteil.json`)

`scripts/kettenmodell/trainiere_elementteil.py ansatz` auf `ansatzwerte-kandidat.json` als festem Ausgangswert (außerhalb der Falte), dieselben
2.118 Lernfälle mit Kopie, 81 Merkmale. Strafe an Falte 0 gewählt: ohne Elementteil 88,33 %, mit 87,6 bis 88,3 %; gewählt 1000. An D2, gepaart:

| Leser | Kandidat | Kandidat mit Elementteil | Unterschied | heute ohne D2 mit Elementteil | Kandidat mit Elementteil gegen sie |
|---|---:|---:|---:|---:|---:|
| Haiku | 88,0 | 88,5 | +0,5 (−0,2 bis +1,2) | 86,8 | +1,8 (−0,6 bis +4,1) |
| Haiku und GeistBERT | 92,5 | 92,2 | −0,2 (−1,1 bis +0,6) | 91,2 | +1,0 (−1,1 bis +3,1) |
| GeistBERT | 91,2 | 91,2 | +0,0 (−0,7 bis +0,7) | 91,0 | +0,2 (−2,0 bis +2,5) |
| GeistBERT, nur neun Köpfe und ansatz | 87,2 | 88,0 | +0,8 (−0,1 bis +1,6) | 87,0 | +1,0 (−1,0 bis +3,0) |

Der Elementteil ist nirgends gesichert schlechter und bleibt nach der Regel; er trägt wenig.

## Auslieferung

Wie die heutige Tabelle an allen 2.518 Fällen gelernt (mit D2): `ansatzwerte-auslieferung.json` (C 0,3, 545 Spalten, 85 Köpfe) und
`elementgewichte-ansatz-auslieferung.json` (Strafe 1000, 81 Merkmale). An D2 lässt sich die Auslieferung nicht mehr messen.

**In der App seit dem 29.12.2026:** `data/ansatzwerte.json` ist `ansatzwerte-auslieferung.json`, `arten.ansatz` in `data/elementgewichte.json`
ist `elementgewichte-ansatz-auslieferung.json`. Die Ansatzwahl gewichtet damit alle 85 Köpfe des Stundenlesers und 81 Merkmale der Ansätze.
