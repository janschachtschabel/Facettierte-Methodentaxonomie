# Vorhersagekraft und Erkennung getrennt (26.12.2026, vorläufig)

Vorgabe von Jan (26.12.2026, 16:05): Je Merkmal steht immer beides da, was es bei bekanntem Wert vorhersagt und wie gut die Technik es liest. Daran sieht
man, ob Lesen oder Gewichten der nächste Schritt ist. Das gilt später auch für Ansätze, Methoden und Binnendifferenzierung.

**Vorläufig**, weil die bekannten Werte der neun Merkmale hier noch aus Sonnets gemeinsamer Lesung mit der früheren Kette stammen. Sie sind
deshalb eher zu gut. Die getrennten Lesungen (N, D1, D2) ersetzen sie. Der Testsatz ist nicht beteiligt. Skripte: `einzelbeitrag.py`,
`erkennung_simulieren.py`, `kombinationen.py` in `scripts/kettenfix/vergleich/`, Zahlen in `vorlaeufig/`.

## Wo geht etwas verloren? (399 WLO-Stunden, Kette von Opus 5.6)

| Stufe | passende Kette |
|---|---|
| Tabelle mit Ansatz, GeistBERT liest | 86,5 % |
| dieselbe Tabelle, alle zehn Merkmale bekannt | 89,0 % |
| zweiter Leser der ganzen Stunde (Sonnet, getrennt) | 96,5 % |

Fehlerfreies Lesen der heutigen Merkmale brächte +2,5 Punkte (−1,2 bis 6,2). Der größere Abstand, rund 7,5 Punkte, liegt an dem, was die zehn Merkmale und ihre
Gewichte nicht erfassen. An 3.422 synthetischen Abläufen sind die gelesenen Werte sogar besser als die bekannten (89,2 gegen 87,1 %, Unterschied 2,1,
0,9 bis 3,3): Die Lesung nennt Wahrscheinlichkeiten, der bekannte Wert nur ja oder nein.

## Je Merkmal

Allein: Anteil passender Ketten, wenn nur dieses Merkmal bekannt ist (2.027 WLO-Stunden; die häufigste Kette allein: 13,4 %). Fehlerfrei gelesen: Gewinn,
wenn nur dieses Merkmal bekannt und der Rest von GeistBERT gelesen ist (399 WLO-Stunden).

| Merkmal | allein | GeistBERT liest richtig | fehlerfrei gelesen |
|---|---|---|---|
| Hauptarbeitsform | 73,7 % | 82 % | +0,5 (−1,6 bis 2,6) |
| Arbeitsgegenstand | 71,1 % | 81 % | +1,5 (−0,6 bis 3,6) |
| Zielart | 64,3 % | 81 % | +0,5 (−1,6 bis 2,6) |
| Lernhandlung | 62,2 % | 64 % | +0,3 (−1,7 bis 2,2) |
| Ansatz | 60,5 % | 89 % | −1,0 (−3,0 bis 1,0) |
| Ausgangspunkt | 47,6 % | 84 % | −1,0 (−3,0 bis 1,0) |
| Produkt | 38,5 % | 72 % | +0,8 (−1,2 bis 2,7) |
| Sozialform | 30,5 % | 85 % | 0,0 |
| Funktion | 26,2 % | 85 % | 0,0 (−1,0 bis 1,0) |
| Vorlauf | 13,6 % | 100 % | −0,3 (−0,7 bis 0,2) |

Beim Ansatz zählt als richtig, wenn der stärkste gelesene Wert einer der bekannten ist; nur Fälle mit bekanntem Ansatz. Kein einzelner Gewinn ist gesichert.
Alle Merkmale zusammen auf 80, 90 und 100 % gebracht ergeben 86,7, 87,8 und 89,0 %.

## Kombinationen bei bekannten Werten (alle 2.047 Teilmengen aus elf Merkmalen)

| Größe | beste Kombination | Bestätigungsdrittel |
|---|---|---|
| 1 | Hauptarbeitsform | 73,5 % |
| 2 | Arbeitsgegenstand, Ansatz | 82,0 % |
| 3 | dazu Zielart | 88,8 % |
| 4 | dazu Hauptarbeitsform | 91,0 % |
| 8 | dazu Ausgangspunkt, Sozialform, Lernhandlung, Problemstruktur | 92,0 % |
| zum Vergleich | die neun heutigen Merkmale | 90,4 % |

Der Ansatz gehört ab zwei Merkmalen zu jeder besten Kombination. Vier Merkmale mit ihm sind so gut wie die neun heutigen ohne ihn (+0,6, −1,4 bis 2,5).
Liest GeistBERT, sind die vier allein aber schlechter als alle (synthetische Abläufe −2,8, 1,7 bis 3,9 Punkte; WLO −1,0, −3,5 bis 1,5): Die übrigen
Merkmale fangen Lesefehler auf. Sie bleiben deshalb drin.

## Gewichtung

Ein Faktor je Merkmal (0 bis 2), gesucht an zwei Dritteln, bringt im Bestätigungsdrittel bei gelesenen Werten nichts (WLO 0,0, −1,8 bis 1,8; Abläufe +0,1,
−0,5 bis 0,7). Mit bekannten Werten hilft er nur auf synthetischen Abläufen (+1,8, 0,4 bis 3,2), auf WLO nicht (−0,7, −2,0 bis 0,6).

## Folgerung

Besseres Lesen der neun Merkmale oder ein Nachstellen ihrer Gewichte bringt wenig. Der größte Spielraum liegt bei Merkmalen, die heute fehlen. Welche das sind,
messen die Lesungen P1 bis P3.
