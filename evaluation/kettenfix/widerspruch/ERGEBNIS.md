# Widerspruchsfälle bei der Kette: blinde Urteile (26.12.2026)

**Frage:** Wo Opus 5.6 eine Kette nennt, die die Musterlösung weder als beste noch als auch gut führt: Wer hat eher recht? Das ist in 119 von 704 auswertbaren Testfällen so (17 %).
40 davon wurden zufällig gezogen. Jeder Fall ging einzeln und ohne Vorwissen an das Modell, nur mit dem Text der Stunde und den zwei Abläufen in zufälliger Reihenfolge
(`AUFTRAG.md`, `urteile/LIESMICH.md`, `scripts/kettenfix/vergleich/widerspruch.py`).

| Gutachter | für Opus | für die Musterlösung | gleich gut | Anteil für Opus (95-%-Bereich) | p gegen 50 % |
|---|---:|---:|---:|---|---:|
| Fable 5.2 | 25 | 15 | 0 | 62,5 % (47,5 bis 77,5) | 0,15 |
| Sonnet 5.6 | 23 | 16 | 1 | 59,0 % (43,6 bis 74,4) | 0,34 |

Beide urteilen in 29 von 40 Fällen gleich: 19-mal für Opus, 10-mal für die Musterlösung. „Keine passt“ kam nicht vor.

## Was das heißt

- **Die Musterlösung ist in diesen Fällen nicht zuverlässiger als Opus.** Sie liegt sogar etwas öfter hinten, der Vorsprung von Opus ist bei 40 Fällen aber nicht gesichert.
- **Fable widerspricht dabei eigenen Etiketten.** Die Musterlösung stammt selbst von Fable 5.2 (blind beschriftet am 16. und 17.12.2026). Eine Neigung zur eigenen Wahl hätte die
  Musterlösung begünstigt; trotzdem entscheidet Fable in 25 von 40 Fällen gegen sie.
- **Werte am Testsatz fallen eher zu niedrig aus.** Hochgerechnet ist in rund 10 % aller Testfälle (62,5 % von 17 %) eine als falsch gezählte Kette die bessere. Genau genommen gilt das nur
  für Opus' Lesung, nicht für die App: Ihre Fehler können andere sein.
- **Unterschiede von wenigen Punkten am Testsatz sind nicht deutbar.** Das stützt die Regel, dort nichts mehr auszuwählen.

## Grenzen

Beide Gutachter sind Claude-Modelle, ebenso Opus und der Urheber der Musterlösung. Es ist **kein menschliches Urteil**. Fable ist nicht unabhängig von der Musterlösung, Sonnet hat keine der
beiden Seiten beschriftet. Verglichen wurde nur die beste Kette der Musterlösung, nicht ihre weiteren vertretbaren Ketten. An Etiketten, Tabellen und Training ändert die Prüfung nichts.
