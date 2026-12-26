# Messplan: Den didaktischen Ansatz sicher erkennen (26.12.2026)

Festgelegt vor jeder Lesung und Rechnung. Anlass: Jans Reihenfolge (erst Ketten, zeitnah Ansätze) und zwei Vorschlagslisten, welche Merkmale einer Eingabe
den Ansatz vorhersagen. Die Zahlen der Listen sind Schätzungen von Sprachmodellen und gehen nicht in die Rechnung ein.

## Zwei Ansatzbegriffe in der FMT

- **Ansatzfeld**: 12 grobe Werte (`ansatz` in `vocab.json`), Anfragefeld der App. GeistBERT, Regeln und Textmodell lesen es schon.
- **Ansatzregister**: 79 Einträge (`ansatzregister.json`), davon 40 Ansatzfamilien. Nur im Katalog, die App schlägt zu einer Eingabe keinen davon vor.

Vier Ansätze aus den Listen fehlen im Register: fragend-entwickelnd, übend, diskursiv, flipped. Sie gehen als Kandidaten in die Lesung ein.
Ins Register kommen sie nur, wenn sie oft genug gebraucht werden, und dann als ungeprüfter Entwurf.

## Fragen

1. **Vorhersagekraft bei bekannten Werten:** Wie sicher folgt die Ansatzfamilie aus den Merkmalen? Welche Merkmale tragen, was fehlt den neun heutigen?
2. **Behauptungen der Listen:** Reichen drei Achsen (was am Anfang steht, wer steuert, wie offen das Ergebnis ist)? Sagt die Sozialform allein fast nichts?
   Tragen Kombinationen mehr als ihre Teile?
3. **Technische Erkennung:** Wie gut lesen GeistBERT, Haiku, Sonnet und die Mischung (a) das Ansatzfeld und (b) die Familie, direkt oder über die Merkmale?
4. **Kette:** Wählt eine bekannte Familie die Kette sicherer, zusätzlich zu den neun Merkmalen und dem Ansatzfeld? Und umgekehrt: Folgt die Familie schon aus der Kette?

## Daten

- 2.518 Trainingsfälle (2.028 WLO, 490 geschriebene), dieselben wie bei der Kettenmessung. Kein Testfall. Merkmale liegen vor (`parameterlisten/lesungen`
  N, P1 bis P3, dazu die sechs und die sieben früheren), die Kette ebenfalls (K).
- Neu zu lesen, jede Lesung in eigenen Aufrufen ohne Merkmale, Kette oder andere Lesung:

| Datei | Fälle | Modell | Auftrag |
|---|---|---|---|
| A.jsonl | alle 2.518 | claude-opus-5-6, low | `A-AUFTRAG.md`, `A-erlaubt.json` |
| SA.jsonl | stabil 200 | claude-opus-5-6, low | wie A |
| AS.jsonl | dev 400 | claude-sonnet-5-6, low | wie A |
| AH.jsonl | dev 400 | claude-haiku-5-5, low | wie A |
| FO.jsonl | dev 400 | claude-opus-5-6, low | `F-AUFTRAG.md`, `F-erlaubt.json` |
| FH.jsonl | dev 400 | claude-haiku-5-5, low | wie FO |

„Passend“ heißt: erste oder zweite Wahl von Opus. Obergrenze ist die Übereinstimmung von A und SA.

## Auswertung

- Auswahl und Bestätigung wie im Plan `2026-12-26-parameterlisten.md`: fester Drittelteil nur zur Bestätigung, logistische Regression (C = 1), fünffach, drei
  Mischungen, Gewinn an Log-Wahrscheinlichkeit, Benjamini-Hochberg mit 10 %. Fälle ohne Ansatz („keiner“) zählen als eigener Wert.
- `verfahren` nennt manche Ansätze fast beim Namen. Alle Ergebnisse stehen deshalb mit und ohne dieses Merkmal.
- Vergleichswerte: immer die häufigste Familie; nur die Kette; nur das Ansatzfeld.
- Leser: 400 WLO-Fälle, GeistBERT in der Entwicklungsfassung, Maßstab Opus. Mischung je zur Hälfte wie in der App.

## Entscheidungsregeln

- Die App schlägt eine Ansatzfamilie vor, wenn sie über die Merkmale im Bestätigungsteil in mindestens 75 % der Fälle passt. Darunter höchstens als zwei bis
  drei Vorschläge, wenn einer davon in mindestens 85 % passt. Sonst bleibt es beim Ansatzfeld.
- Merkmale, die nur für den Ansatz nötig sind, kommen nur dazu, wenn sie bestätigt sind und zusammen mindestens 3 Punkte bringen.
- An der Kettenwahl ändert sich nichts ohne neue Prüffälle. Der alte Testsatz dient keiner Auswahl mehr, die 710 Testfälle werden hier nicht gelesen.

### Festgelegte Merkmalssätze und Paare (vor der ersten Lesung)

- Drei Achsen: `ausgangspunkt`, `entscheidungsrecht`, `problemstruktur`.
- Paare: Ausgangspunkt mit Entscheidungsrecht, mit Problemstruktur und mit Reihenfolge; Entscheidungsrecht mit Problemstruktur; Hauptarbeitsform mit Reihenfolge.
- Gerechnet wird mit `scripts/kettenfix/vergleich/ansatz_messen.py`.

## Nachtrag 26.12.2026, 18:50 Uhr: Folgerechnung, festgelegt nach dem ersten Ergebnis

Neun Merkmale und Ansatzfeld treffen im Bestätigungsteil 74,6 %, unter den ersten zwei 86,6 %. Nach der Regel oben reicht das für zwei Vorschläge. Dreißig weitere
Merkmale bestätigen sich einzeln und bringen zusammen 5 Punkte mehr. Deshalb noch zwei Rechnungen, ausgewählt nur am Auswahlteil:

- Welche wenigen Merkmale bringen das meiste? Schrittweise das Merkmal mit dem größten Gewinn an Log-Wahrscheinlichkeit dazu, ausgehend von neun und Ansatzfeld,
  höchstens acht Schritte. `verfahren` bleibt außen vor. Getrennt davon: alles, was GeistBERT schon liest (`lernzielniveau`, `weltbezug`, `repraesentation`,
  `vorwissen`, `anleitung`).
- Hilft die gewählte Kette als weiteres Merkmal? Dann passt der Vorschlag auch zum Ablauf.

Das Bestätigungsdrittel wird damit ein zweites Mal benutzt. Die Zahlen dieser Folgerechnung sind deshalb etwas zu günstig, und das steht im Bericht.
