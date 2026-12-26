# Halten mehr Merkmale auch bei echten Lesungen, was die Rechnung mit künstlichen Fehlern verspricht?

## Messplan (26.12.2026, festgelegt, bevor die Haiku-Lesungen HS6 und HS7 vorlagen und bevor etwas ausgewertet war)

**Anlass.** Mit künstlich verfälschten Werten bleiben bei 20 % Fehlern mit neun Merkmalen 72,8 % passende Ketten, mit allen 84,5 %. Am alten Testsatz waren neun zusätzliche
Merkmale mit Haiku dagegen schlechter (−2,6). Die Gewichte waren dort an Sonnet gelernt, und Haiku lässt viele Merkmale weg.

- **Fälle:** die 400 WLO-Stunden für die Entwicklung. Gelernt wird an den übrigen 2.118 Fällen. Der alte Testsatz bleibt unberührt.
- **Maßstab:** die Kette aus der eigenen Lesung von Opus (`K.jsonl`), erste oder zweite Wahl.
- **Leser:** GeistBERT; Haiku mit GeistBERT (`D2`, `HP1` bis `HP3`, `HS6`, `HS7`); Sonnet mit GeistBERT (`N`, `P1` bis `P3` und die früheren Lesungen). Lesen beide ein Merkmal, zählt
  jeder zur Hälfte, sonst zählt der eine ganz.
- **Sätze:** neun; neun und die zwölf gesetzten; alle 73. Die Stärke der Schrumpfung wird je Satz fünffach nur an den Lernfällen gewählt.
- **Lernarten:** (a) an den Lesungen von Sonnet; (b) dieselben Fälle zusätzlich ohne die Merkmale, die GeistBERT nicht liest, je zur Hälfte gewichtet, damit ein fehlendes Merkmal
  nichts verzerrt; (c) sobald die Haiku-Lesungen an 1.000 Lernfällen vorliegen, an Sonnet und Haiku.
- **Verglichen wird:** Anteil passender Ketten je Leser, gepaart gegen die neun Merkmale mit derselben Lernart, 95-%-Bereich.
- **Deutung vorab:** Liegt „alle“ mit Haiku und GeistBERT gesichert über neun, bestätigt das die Rechnung mit künstlichen Fehlern. Liegt es darunter, kommt es auf (b) und (c) an: Dann
  muss die große Beschriftung mehrere Leser enthalten. Zur Einordnung steht die ausgelieferte Tabelle daneben, die an rund 28.000 Fällen gelernt ist, aber nur die neun kennt.
- An der App ändert diese Messung nichts. Sie entscheidet, wie die große Beschriftung angelegt wird.

## Ergebnis, Lernarten (a) und (b) (26.12.2026, 20:05)

Passende Ketten in %, 400 Fälle, in Klammern der Unterschied zu den neun Merkmalen mit 95-%-Bereich (`endgueltig/mehrere-leser.json`, Skript `mehrere_leser.py`):

| Leser | Lernart | neun | neun und zwölf gesetzte | alle 73 |
|---|---|---:|---:|---:|
| GeistBERT | an Sonnet | 88,0 | 85,8 (−2,2; −4,8 bis 0,3) | **84,5 (−3,5; −6,5 bis −0,5)** |
| GeistBERT | lückenfest | 88,0 | 88,5 (+0,5; −1,1 bis 2,1) | 89,0 (+1,0; −1,1 bis 3,1) |
| Haiku und GeistBERT | an Sonnet | 92,2 | 91,0 (−1,2; −3,8 bis 1,3) | **88,0 (−4,2; −7,4 bis −1,1)** |
| Haiku und GeistBERT | lückenfest | 92,2 | 91,8 (−0,5; −2,9 bis 1,9) | 91,5 (−0,8; −3,5 bis 2,0) |
| Sonnet und GeistBERT | an Sonnet | 91,8 | 92,2 (+0,5; −1,9 bis 2,9) | 93,0 (+1,2; −1,3 bis 3,8) |
| Sonnet und GeistBERT | lückenfest | 91,8 | 93,0 (+1,2; −0,5 bis 3,0) | 93,2 (+1,5; −0,7 bis 3,7) |
| Sonnet allein (Werte bekannt) | an Sonnet | 89,0 | 91,2 (+2,2; −0,6 bis 5,1) | **92,5 (+3,5; 0,5 bis 6,5)** |

- **Die Rechnung mit künstlichen Fehlern bestätigt sich nicht.** Mit echten Lesungen bringen mehr Merkmale nur dann gesichert etwas, wenn die Werte bekannt sind. Liest Haiku, sind alle
  73 Merkmale gesichert schlechter als neun, wenn die Gewichte nur an Sonnet gelernt sind.
- **Der Schaden kommt vor allem von fehlenden Merkmalen.** Haiku lässt 14 der 51 neu gelesenen Merkmale in mindestens 75 % der Fälle weg, GeistBERT kennt nur sechs weitere. Lernt die
  Tabelle auch an lückenhaften Zeilen, schrumpft der Verlust von −4,2 auf −0,8 und bei GeistBERT von −3,5 auf +1,0. In der Rechnung mit künstlichen Fehlern fehlte kein Merkmal
  zusätzlich, und die Fehler waren zufällig. Dass Haiku auch anders auslegt als Sonnet, kommt vermutlich hinzu, ist hier aber nicht getrennt gemessen.
- **Lückenfest zu lernen behebt den Schaden, bringt aber keinen gesicherten Gewinn.** Alle Unterschiede liegen dann zwischen −0,8 und +1,5.
- **Offen bleibt Lernart (c):** Gewichte, die an Sonnet und Haiku gelernt sind. Die Lesungen an 1.000 Lernfällen folgen.
- **Folge für die große Beschriftung nach dem Messplan:** Jede Tabelle mit weiteren Merkmalen wird lückenfest gelernt, und die Beschriftung braucht mehr als einen Leser.

Die ausgelieferte Tabelle trifft an denselben Fällen 86,0 (GeistBERT), 87,5 (mit Haiku) und 88,8 % (mit Sonnet). Dass die hier gelernte Tabelle mit neun Merkmalen höher liegt, ist
kein Beleg für eine bessere Tabelle: Sie lernt ihre Ketten von Opus, und Opus ist hier auch der Maßstab.
