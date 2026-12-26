# Helfen die 59 neuen Merkmale bei Kette und Ansatz, wenn Haiku sie liest?

## Messplan (26.12.2026, festgelegt, bevor Kette und Ansatz berechnet waren; die Verlässlichkeit je Merkmal lag schon vor)

Frühere Rechnungen kannten nur einen Teil der Merkmale und nur Gewichte, die an Sonnet gelernt sind (`../kettenfix/parameterlisten/MEHRERE-LESER.md`, Lernart c offen). Jetzt
liegen alle 59 neuen Merkmale von beiden Lesern vor.

- **Fälle:** geprüft an den 400 WLO-Stunden für die Entwicklung, gelernt an den übrigen Fällen mit Sonnet-Lesung. Keine Testfälle.
- **Maßstab:** die Kette aus der Lesung von Opus (`K.jsonl`), erste oder zweite Wahl; beim Ansatz `A.jsonl`, einer von zweien.
- **Sätze:** neun; neun und die sieben verlässlichen (siehe unten); neun und alle 59.
- **Leser:** Haiku und GeistBERT, Sonnet und GeistBERT, je zur Hälfte; GeistBERT kennt die neuen Merkmale noch nicht.
- **Lernarten:** an Sonnet; an Sonnet lückenfest (jeder Fall zusätzlich nur mit den neun, je halbes Gewicht); an beiden Lesern lückenfest (dazu die 1.000 Lernfälle, die auch
  Haiku gelesen hat, mit den neun von Sonnet, denn für sie gibt es keine Haiku-Lesung der neun).
- **Hauptvergleich:** Haiku und GeistBERT, an beiden Lesern lückenfest gelernt, neun und alle 59 gegen neun, gepaart, 95-%-Bereich.
- **Regel:** Nur wenn dieser Gewinn gesichert ist, kommen neue Merkmale in die Wahl der Kette beziehungsweise des Ansatzes, und zwar dann, wenn auch GeistBERT sie liest und die
  Kontrolle an anderen Fällen hält. Sonst bleibt die App dort bei neun, und die neuen Merkmale dienen den Methoden und den übrigen Elementen.
- **Verlässlich** heißt wie im Trainingsplan: Haiku behauptet mindestens 20-mal etwas, und mindestens 70 % davon nennt auch Sonnet.

## Ergebnis (26.12.2026)

400 Prüffälle, 2.118 Lernfälle, davon 1.000 auch von Haiku gelesen. Lernart „an beiden lückenfest“, in Klammern der Unterschied zu den neun Merkmalen mit 95-%-Bereich.
Alle Lernarten stehen in `kette-und-ansatz.json` (Skript `scripts/kettenfix/vergleich/neue_merkmale_kette.py`).

| Ziel | Leser | neun | neun und sieben verlässliche | neun und alle 59 |
|---|---|---:|---:|---:|
| Kette passt, % | Haiku und GeistBERT | 91,8 | 93,0 (+1,2; −1,1 bis 3,6) | 93,5 (+1,8; −0,7 bis 4,2) |
| Kette passt, % | Sonnet und GeistBERT | 91,8 | 92,0 (+0,2; −1,6 bis 2,1) | 94,0 (+2,2; −0,1 bis 4,6) |
| einer von zwei Ansätzen passt, % | Haiku und GeistBERT | 85,2 | 87,8 (+2,5; −0,2 bis 5,2) | **90,8 (+5,5; 2,8 bis 8,2)** |
| einer von zwei Ansätzen passt, % | Sonnet und GeistBERT | 88,0 | 89,5 (+1,5; −0,7 bis 3,7) | **92,0 (+4,0; 1,5 bis 6,5)** |

- **Ansatz:** Alle neuen Merkmale helfen gesichert, auch von Haiku gelesen und in jeder Lernart. Nach der Regel kommen sie in die Wahl des Ansatzes, sobald GeistBERT sie liest und die
  Kontrolle an anderen Fällen hält. Nennt ein Sprachmodell den Ansatz direkt, lag die App an denselben Fällen schon bei 93,2 %. Der Nutzen liegt also vor allem im Weg ohne Sprachmodell.
- **Kette:** Der Gewinn bei der ersten Wahl ist nicht gesichert. Nach der Regel bleibt die Kettenwahl vorerst bei neun Merkmalen. Die Wahrscheinlichkeit, die die Tabelle der richtigen
  Kette gibt, steigt dagegen gesichert (+0,23 log2, 0,15 bis 0,30, mit Haiku). Das spricht dafür, nach dem Training mit allen Abläufen erneut zu prüfen, statt die Merkmale fallen zu lassen.
- **Die Auswahl der verlässlichen genügt nicht.** Alle 59 bringen mehr als die sieben, obwohl die meisten einzeln unsicher gelesen werden. Das stützt Jans Vorgabe, Merkmale zu
  gewichten statt auszusortieren.
- **Lückenfest und an zwei Lesern gelernt** verschwindet der Schaden, den mehr Merkmale mit Haiku vorher anrichteten (an Sonnet allein gelernt −1,2 bei der Kette, hier +1,8).

**Grenzen.** Der Maßstab ist eine Lesung durch Opus, kein menschliches Urteil. An denselben 400 Fällen wurden schon viele Varianten verglichen. Die neun Merkmale der 1.000 Haiku-Lernfälle
stammen von Sonnet.

## Wie gut liest Haiku die neuen Merkmale?

Gemessen an Sonnet, 1.400 Fälle (`haiku-gegen-sonnet.json`): Mittel über alle Merkmale, die Sonnet mindestens 20-mal nennt: Nennung erkannt F1 64, Wert stimmt 61, behauptete Werte bestätigt 54 %.
Verlässlich nach der Regel sind sieben: Material, fachliche Arbeitsweise, Ausdruck, Anlass, Anwendungsfeld, Vorliebe und Wissensquelle. Am schwächsten sind Transfer (22 %), Rolle (23 %),
Funktion des Problems (25 %) und Reflexion (28 %). Haiku nennt mehr als Sonnet (27,4 gegen 23,8 Merkmale je Fall).
