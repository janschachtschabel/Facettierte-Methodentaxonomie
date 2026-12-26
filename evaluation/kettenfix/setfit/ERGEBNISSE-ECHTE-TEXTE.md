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

## Einsatzfassung: veröffentlichtes Modell nachtrainiert (26.12.2026)
Die veröffentlichten Modelle mit 20 Merkmalen (`final`, Seeds 42, 7, 13) wurden wie `nach` weitertrainiert, diesmal mit allen 2.028 WLO- und
684 geschriebenen Trainingsfällen. Verglichen wird mit dem veröffentlichten Stand, nicht mit `basis`: Der kannte die 400 Entwicklungsfälle schon.

**Der Gewinn ist kleiner als im Vorversuch.** Die Kettenwahl steigt um 0,8 Punkte (−0,1 bis +1,8), nicht gesichert. Sozialform und Bildungsstufe
werden auf WLO-Fällen deutlich besser. Hauptarbeitsform und Anleitungsgrad werden dort knapp gesichert schlechter, auf den zurückgehaltenen
künstlichen Abläufen 12 von 20 Merkmalen, am stärksten das Fach. Bei 56 Einzelvergleichen sind einzelne knappe Befunde auch durch Zufall zu erwarten.

Alle Merkmale, Mittel aus drei Seeds, Maßstab sind die Etiketten des Trainingspakets (bei den sieben Stundenmerkmalen, Zielart und Lernhandlung von Haiku):
```
WLO: Merkmal | n | alt | neu | Abstand (95 %) | Seed 42 alt neu | bei mehreren Werten Mikro-F1 alt neu Abstand
ausgangspunkt | 470 | 71.5 | 71.9 | +0.4 (-1.0 bis +1.9) | 71.5 71.1
arbeitsgegenstand | 470 | 72.9 | 73.8 | +0.9 (-0.6 bis +2.3) | 72.8 72.8
hauptarbeitsform | 470 | 59.9 | 58.7 | -1.3 (-2.6 bis -0.1) SCHLECHTER | 58.1 57.7
stundenprodukt | 470 | 59.3 | 60.2 | +0.9 (-0.6 bis +2.6) | 58.3 60.6
stundenfunktion | 470 | 84.0 | 84.5 | +0.6 (-0.3 bis +1.4) | 84.5 84.5
sozialform | 470 | 51.1 | 58.0 | +6.9 (+4.7 bis +9.1) besser | 51.5 60.4
vorlauf | 470 | 97.9 | 98.2 | +0.2 (-0.1 bis +0.7) | 97.9 98.3
zielart | 470 | 66.5 | 67.2 | +0.6 (-0.6 bis +2.1) | 66.4 68.1
handlung | 470 | 49.8 | 50.0 | +0.2 (-1.6 bis +1.9) | 49.4 49.8
kette | 470 | 52.1 | 52.9 | +0.8 (-0.6 bis +2.2) | 51.3 51.1
bildungsstufe | 429 | 83.9 | 90.1 | +6.1 (+4.5 bis +7.8) besser | 85.8 92.8
fachbereich | 433 | 91.7 | 91.8 | +0.2 (-0.9 bis +1.2) | 91.9 92.1
planungsprofil | 454 | 96.7 | 96.8 | +0.1 (-0.4 bis +0.7) | 98.0 97.8
fach | 444 | 29.0 | 29.5 | +0.5 (-1.0 bis +2.0) | 27.9 28.4 | 52.9 54.7 +1.8 (+0.7 bis +3.0) besser
lernzielniveau | 421 | 76.6 | 75.9 | -0.8 (-2.1 bis +0.4) | 77.0 76.2
weltbezug | 380 | 76.9 | 76.2 | -0.7 (-2.2 bis +0.8) | 77.6 76.1 | 91.5 91.3 -0.2 (-0.8 bis +0.4)
repraesentation | 418 | 77.9 | 77.0 | -0.9 (-2.3 bis +0.6) | 78.9 77.0 | 92.8 92.6 -0.2 (-0.6 bis +0.2)
vorwissen | 447 | 92.6 | 92.4 | -0.2 (-0.8 bis +0.4) | 93.3 92.8
ansatz | 387 | 74.8 | 75.2 | +0.3 (-1.1 bis +1.8) | 75.5 75.5 | 62.4 62.8 +0.3 (-1.9 bis +2.6)
anleitung | 423 | 96.0 | 94.6 | -1.3 (-2.7 bis -0.0) SCHLECHTER | 96.2 94.8

geschrieben: Merkmal | n | alt | neu | Abstand (95 %) | Seed 42 alt neu | bei mehreren Werten Mikro-F1 alt neu Abstand
ausgangspunkt | 240 | 76.2 | 78.2 | +1.9 (-0.0 bis +4.0) | 75.4 78.3
arbeitsgegenstand | 240 | 76.1 | 76.4 | +0.3 (-1.5 bis +1.9) | 76.2 78.3
hauptarbeitsform | 240 | 75.0 | 75.7 | +0.7 (-1.2 bis +2.6) | 72.9 73.3
stundenprodukt | 240 | 50.3 | 55.0 | +4.7 (+1.8 bis +7.6) besser | 48.8 52.5
stundenfunktion | 240 | 77.1 | 76.4 | -0.7 (-2.1 bis +0.7) | 77.9 75.4
sozialform | 240 | 59.4 | 65.3 | +5.8 (+3.2 bis +8.6) besser | 62.1 67.5
vorlauf | 240 | 97.1 | 96.5 | -0.6 (-1.7 bis +0.4) | 96.7 96.2
zielart | 240 | 70.6 | 72.5 | +1.9 (-0.6 bis +4.4) | 71.7 74.6
handlung | 240 | 53.8 | 54.0 | +0.3 (-2.1 bis +2.5) | 52.9 53.3
kette | 234 | 60.7 | 63.0 | +2.3 (-0.1 bis +4.7) | 60.3 63.2
lernzielniveau | 199 | 79.4 | 81.4 | +2.0 (-0.3 bis +4.4) | 79.4 82.4
weltbezug | 183 | 73.0 | 71.9 | -1.1 (-3.1 bis +0.9) | 73.8 71.0 | 87.8 87.7 -0.1 (-1.0 bis +0.8)
repraesentation | 229 | 86.2 | 86.2 | +0.0 (-1.6 bis +1.6) | 86.9 86.0 | 95.0 95.0 +0.0 (-0.5 bis +0.6)
vorwissen | 226 | 85.5 | 85.1 | -0.4 (-1.5 bis +0.6) | 85.8 85.8
ansatz | 212 | 68.4 | 67.8 | -0.6 (-2.8 bis +1.4) | 67.5 68.4 | 74.7 74.7 +0.1 (-1.8 bis +2.1)
anleitung | 215 | 94.0 | 94.1 | +0.2 (-1.2 bis +1.6) | 93.5 94.0

validation: Merkmal | n | alt | neu | Abstand (95 %) | Seed 42 alt neu | bei mehreren Werten Mikro-F1 alt neu Abstand
ausgangspunkt | 3422 | 87.3 | 86.9 | -0.4 (-0.9 bis +0.1) | 87.3 86.9
arbeitsgegenstand | 3422 | 88.0 | 87.2 | -0.8 (-1.3 bis -0.4) SCHLECHTER | 87.9 87.3
hauptarbeitsform | 3422 | 84.1 | 83.2 | -1.0 (-1.5 bis -0.4) SCHLECHTER | 84.2 83.1
stundenprodukt | 3422 | 84.3 | 83.4 | -0.8 (-1.4 bis -0.3) SCHLECHTER | 84.2 83.8
stundenfunktion | 3422 | 97.2 | 97.0 | -0.3 (-0.5 bis -0.0) SCHLECHTER | 97.3 97.0
sozialform | 3422 | 94.2 | 93.8 | -0.4 (-0.7 bis -0.1) SCHLECHTER | 94.4 93.8
vorlauf | 3422 | 99.9 | 99.9 | +0.0 (+0.0 bis +0.0) | 99.9 99.9
zielart | 3422 | 84.9 | 83.8 | -1.1 (-1.6 bis -0.5) SCHLECHTER | 85.0 84.3
handlung | 3422 | 72.5 | 70.6 | -1.9 (-2.6 bis -1.2) SCHLECHTER | 72.2 70.9
kette | 3422 | 71.2 | 67.5 | -3.7 (-4.6 bis -2.8) SCHLECHTER | 70.4 67.4
bildungsstufe | 2950 | 99.7 | 99.7 | +0.0 (-0.0 bis +0.1) | 99.7 99.8
fachbereich | 2649 | 96.8 | 96.6 | -0.2 (-0.5 bis +0.1) | 96.8 96.4
planungsprofil | 2950 | 99.5 | 99.6 | +0.0 (-0.0 bis +0.1) | 99.5 99.5
fach | 3422 | 90.0 | 84.3 | -5.7 (-6.4 bis -5.0) SCHLECHTER | 89.9 83.5 | 92.6 89.8 -2.8 (-3.3 bis -2.3) SCHLECHTER
lernzielniveau | 3368 | 83.0 | 82.7 | -0.3 (-0.8 bis +0.2) | 83.2 82.9
weltbezug | 3421 | 81.5 | 80.9 | -0.6 (-1.1 bis -0.1) SCHLECHTER | 81.7 80.9 | 92.4 92.1 -0.3 (-0.5 bis -0.1) SCHLECHTER
repraesentation | 3416 | 83.4 | 82.8 | -0.5 (-1.0 bis -0.1) SCHLECHTER | 83.1 82.0 | 94.0 93.8 -0.2 (-0.4 bis -0.1) SCHLECHTER
vorwissen | 3422 | 94.8 | 94.7 | -0.1 (-0.5 bis +0.2) | 94.9 94.8
ansatz | 3422 | 74.3 | 73.6 | -0.7 (-1.3 bis -0.2) SCHLECHTER | 74.0 73.5 | 80.4 79.7 -0.6 (-1.1 bis -0.2) SCHLECHTER
anleitung | 3370 | 91.9 | 92.0 | +0.1 (-0.3 bis +0.5) | 92.1 92.1
```
Kette nur aus Merkmalen, Tabelle mit den Einstellungen der App, ohne die geprüfte Gruppe gelernt, außerhalb der App gerechnet:
```
veroeffentlicht WLO 78.8 geschrieben 72.6 alle 76.8 je Seed [78.1 76.  76.1]
basis (ohne 400) WLO 78.3 geschrieben 74.8 alle 77.1 je Seed [77.1 76.6 77.7]
nach (ohne 400) WLO 80.0 geschrieben 75.2 alle 78.4 je Seed [77.7 78.3 79.3]
Einsatzfassung WLO 79.8 geschrieben 73.1 alle 77.6 je Seed [78.6 76.3 77.8]
nach (ohne 400) gegen basis (ohne 400) alle Mittel +1.3 (+0.3 bis +2.3)
nach (ohne 400) gegen basis (ohne 400) alle Seed 42 +0.6 (-1.0 bis +2.1)
nach (ohne 400) gegen basis (ohne 400) WLO Mittel +1.7 (+0.6 bis +2.8)
nach (ohne 400) gegen basis (ohne 400) geschrieben Mittel +0.4 (-1.6 bis +2.4)
Einsatzfassung gegen veroeffentlicht alle Mittel +0.8 (-0.1 bis +1.8)
Einsatzfassung gegen veroeffentlicht alle Seed 42 +0.4 (-1.0 bis +1.8)
Einsatzfassung gegen veroeffentlicht WLO Mittel +1.0 (-0.2 bis +2.3)
Einsatzfassung gegen veroeffentlicht geschrieben Mittel +0.4 (-1.3 bis +2.1)
```
`-ablaeufe-test` sind Vorhersagen für die 3.441 Abläufe des Schlussvergleichs. Sie wurden hier nicht ausgewertet.
