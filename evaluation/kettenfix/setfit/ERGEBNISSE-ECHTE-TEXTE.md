# GeistBERT mit mehr Gewicht auf echten Texten (25./26.12.2026)

Frage: Liest der Stundenleser die neun Planungsmerkmale besser, wenn WLO- und geschriebene Fälle im Training mehr zählen als die
vielen künstlichen Abläufe? Alle Zahlen in Prozent oder Prozentpunkten.

## Vorgehen (vor dem Training festgelegt)
- Aus den 2.028 WLO-Trainingsfällen wurden 400 zufällig (Seed 42) als Entwicklungssatz abgetrennt (`entwicklungssatz.py`). Keine
  Variante hat sie im Training gesehen. Ausgewählt wurde nur dort, mit Seed 42.
- GeistBERT-base, 20 Merkmale, 3 Epochen, Lernraten 3e-5 (Encoder) und 2e-3 (Köpfe), Batch 16.
- Danach die gewählte Variante und die bisherige Art mit den Seeds 42, 7 und 13 auf dem Testsatz (470 WLO, 240 geschrieben).

| Kürzel | Variante |
|---|---|
| `basis` | wie bisher, ungewichtet |
| `g5`, `g15` | WLO- und geschriebene Fälle zählen 5- oder 15-fach |
| `nach` | erst `basis`, dann 3 Epochen nur auf WLO- und geschriebenen Fällen mit einem Drittel der Lernraten |
| `u6000g5` | nur 6.000 künstliche Abläufe, dazu Gewicht 5 (insgesamt kürzeres Training) |

## Entwicklungssatz
Vereinbartes Maß war das mittlere Makro-F1 der neun Merkmale. Beim Vorlauf haben aber alle Fälle mit Angabe denselben Wert, eine einzige
falsche Vorhersage halbiert dort das Makro-F1. Deshalb steht unten zusätzlich das Mittel ohne Vorlauf. Diese Ergänzung kam nach Sicht
auf die ersten drei Varianten dazu. `nach` liegt mit beiden Maßen vorn.

| Variante, Seed 42 | Makro-F1 ohne Vorlauf | gegen `basis` (95-%-Bereich) |
|---|---|---|
| `nach` | 79,6 | +1,5 (+0,3 bis +2,9) |
| `g5` | 79,4 | +1,2 (−0,1 bis +2,7) |
| `g15` | 79,2 | +1,0 (−0,8 bis +2,9) |
| `basis` | 78,1 | – |
| `u6000g5` | 65,3 | −12,8 (−15,0 bis −8,6) |

Alle Läufe, auch die weiteren Seeds:
```
Variante s | Makro-F1 Mittel | Treffer Mittel | Kette Treffer | Zeit min
nach 42 | 81.89 | 88.19 | 78.2 | 1.8
g15 42 | 81.48 | 87.51 | 78.5 | 22.4
nach 13 | 80.59 | 87.74 | 77.2 | 1.8
basis 42 | 80.56 | 87.19 | 76.8 | 22.8
basis 13 | 78.86 | 86.53 | 75.2 | 20.9
g5 42 | 76.09 | 88.00 | 79.0 | 23.6
nach 7 | 75.44 | 87.52 | 78.2 | 2.4
basis 7 | 73.69 | 86.29 | 74.8 | 20.8
u6000g5 42 | 69.16 | 82.28 | 75.0 | 6.7

genauigkeit
Merkmal | basis-7 | basis-13 | basis-42 | g15-42 | g5-42 | nach-7 | nach-13 | nach-42 | u6000g5-42
ausgangspunkt | 354 | 87.8 | 86.7 | 87.8 | 87.8 | 88.4 | 87.3 | 86.7 | 86.4 | 85.9
arbeitsgegenstand | 352 | 85.5 | 86.7 | 85.2 | 86.4 | 85.8 | 87.2 | 86.9 | 86.9 | 83.8
hauptarbeitsform | 351 | 85.5 | 85.5 | 86.9 | 84.9 | 85.8 | 85.8 | 85.5 | 87.2 | 82.3
stundenprodukt | 272 | 81.2 | 81.6 | 83.1 | 87.1 | 85.3 | 83.5 | 84.9 | 84.9 | 82.0
stundenfunktion | 322 | 87.0 | 87.6 | 88.8 | 89.8 | 90.4 | 88.2 | 88.5 | 90.1 | 84.2
sozialform | 285 | 91.6 | 91.2 | 92.3 | 91.6 | 93.7 | 94.4 | 93.3 | 94.4 | 70.9
vorlauf | 398 | 99.8 | 100.0 | 100.0 | 100.0 | 99.8 | 99.8 | 100.0 | 100.0 | 100.0
zielart | 346 | 85.8 | 86.7 | 86.4 | 85.5 | 86.7 | 86.4 | 87.6 | 85.8 | 81.8
handlung | 290 | 72.4 | 72.8 | 74.1 | 74.5 | 76.2 | 75.2 | 76.2 | 77.9 | 69.7

makro_f1
Merkmal | basis-7 | basis-13 | basis-42 | g15-42 | g5-42 | nach-7 | nach-13 | nach-42 | u6000g5-42
ausgangspunkt | 354 | 78.3 | 76.7 | 79.0 | 79.7 | 80.6 | 77.5 | 76.5 | 77.2 | 77.0
arbeitsgegenstand | 352 | 77.0 | 78.5 | 76.4 | 78.1 | 75.6 | 78.1 | 78.7 | 78.3 | 74.4
hauptarbeitsform | 351 | 83.6 | 82.7 | 84.1 | 82.1 | 83.1 | 84.2 | 83.6 | 84.5 | 77.5
stundenprodukt | 272 | 84.1 | 84.4 | 85.4 | 88.6 | 87.5 | 85.3 | 86.8 | 87.3 | 67.3
stundenfunktion | 322 | 63.1 | 61.1 | 67.4 | 70.8 | 73.1 | 66.2 | 66.2 | 71.5 | 39.5
sozialform | 285 | 90.0 | 90.2 | 91.0 | 89.6 | 91.7 | 92.4 | 91.8 | 93.0 | 53.8
vorlauf | 398 | 49.9 | 100.0 | 100.0 | 100.0 | 49.9 | 49.9 | 100.0 | 100.0 | 100.0
zielart | 346 | 79.0 | 79.6 | 80.5 | 81.6 | 79.9 | 84.3 | 80.5 | 81.1 | 77.1
handlung | 290 | 58.1 | 56.6 | 61.2 | 62.9 | 63.4 | 61.0 | 61.2 | 64.0 | 55.8
```

## Testsatz: `nach` gegen `basis`, Mittel aus drei Seeds
Abstände mit gepaartem Bootstrap über Fälle: [Abstand, untere, obere Grenze].
```
Haiku WLO: Merkmal | n | basis | nach | Abstand
ausgangspunkt | 470 | 71.3 | 71.7 | [0.4, -1.0, 1.7]
arbeitsgegenstand | 470 | 72.9 | 74.8 | [1.8, 0.5, 3.2]
hauptarbeitsform | 470 | 57.7 | 58.8 | [1.1, -0.1, 2.3]
stundenprodukt | 470 | 59.6 | 60.4 | [0.8, -0.7, 2.2]
stundenfunktion | 470 | 83.0 | 83.5 | [0.6, -0.5, 1.6]
sozialform | 470 | 49.3 | 55.7 | [6.4, 4.3, 8.4]
vorlauf | 470 | 98.2 | 98.2 | [0.1, -0.4, 0.6]
zielart | 470 | 65.9 | 67.2 | [1.3, 0.1, 2.7]
handlung | 470 | 49.6 | 50.3 | [0.7, -1.1, 2.6]
Mittel | 67.5 | 69.0 | [+1.5; +1.0 bis +1.9]

Haiku geschrieben: Merkmal | n | basis | nach | Abstand
ausgangspunkt | 240 | 76.7 | 77.2 | [0.6, -1.2, 2.5]
arbeitsgegenstand | 240 | 76.0 | 76.9 | [1.0, -1.4, 3.5]
hauptarbeitsform | 240 | 73.9 | 73.3 | [-0.6, -2.6, 1.5]
stundenprodukt | 240 | 51.5 | 54.4 | [2.9, 1.0, 5.0]
stundenfunktion | 240 | 76.2 | 76.4 | [0.1, -1.2, 1.5]
sozialform | 240 | 57.2 | 60.8 | [3.6, 1.4, 5.8]
vorlauf | 240 | 96.8 | 96.7 | [-0.1, -0.7, 0.3]
zielart | 240 | 70.7 | 72.5 | [1.8, -1.0, 4.7]
handlung | 240 | 52.2 | 52.1 | [-0.1, -2.6, 2.5]
Mittel | 70.1 | 71.2 | [+1.0; +0.3 bis +1.8]

Fable (WLO): Merkmal | n | basis | nach | Abstand
ausgangspunkt | 127 | 78.5 | 80.1 | [1.6, -0.8, 4.2]
arbeitsgegenstand | 127 | 75.1 | 76.1 | [1.0, -0.8, 2.9]
hauptarbeitsform | 127 | 68.5 | 70.9 | [2.4, 0.0, 5.2]
stundenprodukt | 127 | 73.5 | 71.9 | [-1.6, -5.2, 2.1]
stundenfunktion | 127 | 84.3 | 85.8 | [1.6, -0.5, 3.7]
sozialform | 127 | 50.4 | 55.9 | [5.5, 1.6, 9.2]
vorlauf | 127 | 99.5 | 100.0 | [0.5, 0.0, 1.6]
Mittel | 75.7 | 77.2 | [+1.6; +0.6 bis +2.7]

Haiku=Fable: Merkmal | n | basis | nach | Abstand
ausgangspunkt | 108 | 83.3 | 85.2 | [1.9, -1.2, 5.2]
arbeitsgegenstand | 98 | 90.1 | 91.5 | [1.4, -0.7, 3.4]
hauptarbeitsform | 88 | 76.1 | 78.8 | [2.7, -0.8, 6.4]
stundenprodukt | 84 | 78.2 | 75.8 | [-2.4, -6.7, 2.0]
stundenfunktion | 120 | 85.8 | 87.5 | [1.7, -0.6, 3.9]
sozialform | 92 | 59.1 | 66.3 | [7.2, 3.3, 11.6]
vorlauf | 127 | 99.5 | 100.0 | [0.5, 0.0, 1.6]
Mittel | 81.7 | 83.6 | [+1.8; +0.6 bis +3.1]

Kettenwahl
basis Merkmale {'gesamt': 73.3, 'echt': 77.5, 'geschrieben': 64.8} je Seed [74.1, 73.3, 72.4]
basis Kettenkopf {'gesamt': 76.9, 'echt': 78.2, 'geschrieben': 74.2} je Seed [75.9, 77.3, 77.6]
nach Merkmale {'gesamt': 74.4, 'echt': 78.6, 'geschrieben': 66.1} je Seed [75.1, 74.3, 73.9]
nach Kettenkopf {'gesamt': 79.3, 'echt': 80.8, 'geschrieben': 76.4} je Seed [78.4, 79.7, 79.8]
Abstand Merkmale [1.1, 0.0, 2.3]
Abstand Kettenkopf [2.4, 1.2, 3.7]
```
Gegen den gemeinsamen Wert zweier unabhängiger Sonnet-Lesungen (Fälle, basis, nach | Abstand):
```
WLO ausgangspunkt 433 80.4 80.0 | -0.5 (-1.9 bis +1.1)
WLO arbeitsgegenstand 414 77.9 78.7 | +0.8 (-0.6 bis +2.3)
WLO hauptarbeitsform 426 68.6 69.8 | +1.2 (-0.2 bis +2.6)
WLO stundenprodukt 434 78.3 77.8 | -0.5 (-2.2 bis +1.2)
WLO stundenfunktion 447 85.8 86.2 | +0.4 (-0.7 bis +1.5)
WLO sozialform 393 41.1 44.5 | +3.4 (+1.4 bis +5.5)
WLO vorlauf 469 98.4 98.4 | +0.1 (-0.4 bis +0.6)
WLO zielart 424 77.4 78.1 | +0.6 (-0.6 bis +1.9)
WLO handlung 400 62.2 62.6 | +0.3 (-1.9 bis +2.5)
WLO Mittel 74.5 75.1 | +0.6 (+0.1 bis +1.2)
geschrieben ausgangspunkt 222 77.5 77.5 | +0.0 (-2.0 bis +2.0)
geschrieben arbeitsgegenstand 225 79.9 81.2 | +1.3 (-1.0 bis +3.9)
geschrieben hauptarbeitsform 232 71.7 71.0 | -0.7 (-3.0 bis +1.6)
geschrieben stundenprodukt 218 76.0 76.1 | +0.2 (-2.5 bis +2.8)
geschrieben stundenfunktion 227 64.2 65.1 | +0.9 (-0.3 bis +2.1)
geschrieben sozialform 214 63.7 65.7 | +2.0 (-0.3 bis +4.5)
geschrieben vorlauf 240 97.6 97.2 | -0.4 (-1.0 bis +0.0)
geschrieben zielart 222 76.9 80.0 | +3.2 (+0.3 bis +6.2)
geschrieben handlung 212 53.6 55.5 | +1.9 (-1.0 bis +4.9)
geschrieben Mittel 73.4 74.4 | +0.9 (+0.2 bis +1.7)
```

## Grenzen
- Die Vergleichswerte stammen von Sprachmodellen, nicht von Menschen.
- Der Entwicklungssatz ist leichter als der Testsatz: kürzere Texte (Median 319 gegenüber 450 bis 590 Zeichen), näher am Training.
- Bei der Sozialform ist in 257 von 393 WLO-Testfällen der Wert auch für Sonnet nur vermutet.

## Dateien
`metriken-v5-geistbert-base-{dev,test}-<Variante>-s<Seed>.json` nennen Prüfsummen, Softwarestand, Commit und Aufruf. Die Vorhersagen
enthalten Kennung, Wert und die drei wahrscheinlichsten Werte. `-ablaeufe-validation` sind 3.422 künstliche Abläufe, die nicht im
Training waren. Texte, Etiketten und Gewichte sind nicht enthalten.
