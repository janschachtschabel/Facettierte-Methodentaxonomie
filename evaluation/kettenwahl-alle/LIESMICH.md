# Kettentabelle mit allen Merkmalen: Kandidat (29.12.2026)

Anlass: Die ausgelieferte Tabelle `data/kettenwerte.json` gewichtet nur neun Merkmale (ausgangspunkt, arbeitsgegenstand, hauptarbeitsform,
stundenprodukt, stundenfunktion, sozialform, vorlauf, zielart, handlung). `kettenwerte-kandidat.json` gewichtet alle Köpfe des Stundenlesers
(538 Spalten „kopf=wert“, dieselben 38 Ketten). Seit 29.12. ist er als `data/kettenwerte.json` eingebaut (Messung mit allen Lesern: `evaluation/elementwahl/ALLE-MERKMALE.md`).

## Lernen (`scripts/kettenmodell/trainiere_alle_werte.py`)

- Lernfälle: Trainingspaket mit 85 Merkmalen (`alles/daten.jsonl`, SHA-256 f7f1563b…), nur `split=train` mit Kette, ohne die 400 Prüffälle D2
  (`evaluation/elementwahl/geistbert-d2-dev.jsonl`): 27.826 Abläufe, 1.628 WLO-Stunden, 682 Gold- und geschriebene Fälle. Die 6.863 zurückgehaltenen
  Abläufe und der Testsatz (710) liegen nicht darin.
- Merkmale: alle Etiketten außer der Kette, je Wert eine Spalte. Jeder Fall steht ein zweites Mal nur mit den neun Kernmerkmalen da (lückenfest).
- Multinomiale logistische Regression wie `trainiere_werte.py`; Gewicht gold 50, wlo 10. C und Ablaufgewicht per fünffacher Kreuzprüfung an den
  Lernfällen (`kreuzpruefung.json`): gewählt C 0,01, Ablaufgewicht 1 (92,9 % passende Ketten). Ein erstes Gitter (C 0,03 bis 1, Ablauf 0,3 und 1)
  hatte sein Bestes am Rand (C 0,03); das Gitter wurde vor jeder Messung nach unten erweitert.

## Messung gegen heute (`scripts/kettenfix/vergleich/zurueckgehalten_kette.py`, wie `rangNachWerten` in der App)

Passende Kette in %, gepaart, 95-%-Bereich (Bootstrap über Fälle). Heute = `data/kettenwerte.json` auf main 37ee6d80.

| Prüfung | Fälle | heute | Kandidat | Kandidat gegen heute | anders |
|---|---:|---:|---:|---:|---:|
| (a) zurückgehaltene Abläufe, GeistBERT Fassung 4, alle Köpfe | 6.863 | 87,3 | 92,0 | **+4,7 (+4,0 bis +5,5)** | 641 |
| (b) dieselben, nur die neun Kernköpfe | 6.863 | 87,3 | 88,9 | **+1,6 (+0,9 bis +2,2)** | 467 |
| (c) D2, GeistBERT-Dev-Lesung (Fall nie im Training), Kette und zweite Kette aus `K.jsonl` | 400 | 86,8 | 89,5 | **+2,8 (+0,8 bis +5,0)** | 19 |

Maßstab bei (a) und (b): `kette_ok` der zurückgehaltenen Abläufe (`training-paket-2026-12-25-2/daten-zurueckgehalten.jsonl`, dd579cf2…;
im 85er-Paket gleich). Vorhersagen: `geistbert-v4-zurueckgehalten.jsonl` (e1eb023f…), für (b) dieselben auf die neun Köpfe gekürzt (e68a9fcd…);
D2: `geistbert-d2-dev.jsonl`. Keine Prüfung ist gesichert schlechter; alle drei sind gesichert besser. Mit Haiku und GeistBERT an den 400: +5,0 (+2,1 bis +7,9),
`messung-d2-leser.json`. Testsatz nicht gelesen.

## Grenzen

Etiketten und Lesungen stammen von Claude-Modellen. Abläufe im Lernen und die zurückgehaltenen Abläufe sind gleich erzeugt und gleich beschriftet;
der Gewinn bei (a) kann deshalb höher ausfallen als an echten Stunden. An D2 wurden schon viele Varianten verglichen.
