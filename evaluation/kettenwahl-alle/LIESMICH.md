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

## Elementteil der Kette (`elementgewichte-kette-kandidat.json`) an den zurückgehaltenen Abläufen

`scripts/kettenfix/vergleich/zurueckgehalten_kette.py --elemente-neu=…`: Tabelle `data/kettenwerte.json` plus Elementteil wie `elementteil`
in `packages/fmt-core/src/elementgewichte.ts` (Profile `kette:<id>` aus `data/elementmerkmale.json`), gegen die Tabelle allein.
Ergebnis `elementteil-zurueckgehalten.json`, passende Kette in %, gepaart, 95-%-Bereich:

| Prüfung | Tabelle | Tabelle und Elementteil | Elementteil gegen Tabelle |
|---|---:|---:|---:|
| 6.863 zurückgehaltene Abläufe, alle Köpfe | 92,0 | 90,0 | −2,0 (−2,6 bis −1,4) |
| dieselben, nur die neun Kernköpfe | 88,9 | 86,6 | −2,3 (−2,8 bis −1,8) |
| 400 D2, GeistBERT-Dev, alle Köpfe | 89,5 | 91,3 | +1,8 (−0,3 bis +3,8) |
| 400 D2, GeistBERT-Dev, nur die neun Kernköpfe | 86,5 | 85,5 | −1,0 (−2,8 bis +0,5) |

An den Abläufen gesichert schlechter; der Elementteil ist an WLO-Stunden gelernt.

## Elementteil der Kette, an allen Lernfällen gelernt (`elementgewichte-kette-kandidat2.json`)

`scripts/kettenmodell/trainiere_elementteil.py kette`: dieselben 30.136 Lernfälle wie `trainiere_alle_werte.py` (ohne D2, Gewichte gold 50,
wlo 10, Ablauf 1, Kopie mit den neun Kernköpfen), Ausgangswert die Tabelle außerhalb der Falte (C 0,01), 82 Merkmale. Strafe an Falte 0
gewählt (`elementteil2-auswahl.json`): Ohne Elementteil trifft Falte 0 93,16 %, mit Elementteil 92,5 bis 92,8 %; gewählt wurde die stärkste
Strafe (1000). Messung `elementteil2-zurueckgehalten.json`:

| Prüfung | Tabelle | Tabelle und Elementteil | Elementteil gegen Tabelle |
|---|---:|---:|---:|
| 6.863 zurückgehaltene Abläufe, alle Köpfe | 92,0 | 92,2 | +0,1 (−0,2 bis +0,4) |
| dieselben, nur die neun Kernköpfe | 88,9 | 88,6 | −0,3 (−0,6 bis +0,0) |
| 400 D2, GeistBERT-Dev, alle Köpfe | 89,5 | 90,5 | +1,0 (+0,3 bis +2,0) |
| 400 D2, GeistBERT-Dev, nur die neun Kernköpfe | 86,5 | 86,8 | +0,3 (+0,0 bis +0,8) |

Nirgends gesichert schlechter, an D2 mit allen Köpfen gesichert besser; an den Abläufen ändert er praktisch nichts. **In der App seit dem
29.12.2026:** `arten.kette` in `data/elementgewichte.json` ist `elementgewichte-kette-kandidat2.json`. Die Kettenwahl rechnet damit die
538 Gewichte der Tabelle (alle Köpfe) und den Elementteil mit 82 Merkmalen der Ketten. Der erste Elementteil (nur WLO) bleibt draußen.
