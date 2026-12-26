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
