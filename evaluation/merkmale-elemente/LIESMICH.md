# Merkmale an unseren Elementen annotieren (ab 26.12.2026)

Ziel: Alle interessanten Merkmale (Taxonomie und neue Vorschläge) zuerst an den eigenen Elementen bestimmen und dann prüfen, was hilft.
Unterrichtsabläufe und Trainingstexte folgen erst in kleinen Tests und vollständig erst, wenn grob feststeht, was bleibt.

| Datei | Inhalt |
|---|---|
| `merkmale.txt` | Quelle: 126 Merkmale mit Frage an den Text, Frage an das Element, Werten, Erklärungen. Hier wird geändert. |
| `zuordnung.txt`, `zuordnung-taxonomie.txt` | jede Zeile der Vorschlagslisten (486) und jeder Eintrag der Taxonomie (153) mit den zugehörigen Merkmalen |
| `katalog.json` | erzeugt: alles zusammen, maschinenlesbar |
| `elemente.jsonl` | erzeugt: Methoden, Großmethoden, Ketten, Ansätze, Hilfen und Teilgruppen als Text |
| `E1` bis `E4`, `H` | erzeugt: Aufträge und erlaubte Werte. E für Methoden, Ansätze und Ketten, H für Hilfen und Teilgruppen |
| `probe-E.jsonl`, `probe-H.jsonl` | Stichprobe für den ersten Durchgang (13 und 4 bekannte Vertreter, Rest Zufall) |
| `messwerte.json` | bisher gemessene Zahlen je Merkmal, soweit vorhanden |
| `auswerten.py` | prüft Lesungen, zählt Festlegung, Trennschärfe und Übereinstimmung |

`python3 bau.py` baut alles neu und bricht ab, wenn eine Listenzeile, ein Taxonomieeintrag oder ein Merkmal fehlt.
`einfrieren.py` lief einmalig und übernahm Listentitel und die Werte aus Block M.

## Antwortformat

`{"fall": "methode:blitzlicht", "m": {"beteiligung": ["reihum"], "ausdruck": ["muendlich", "+schriftlich"], "lernort": []}}`

Wert ohne Zeichen: Kern. `+`: möglich. `-`: unvereinbar oder ungünstig. Leere Liste: Das Element legt sich nicht fest.

## Vorgehen

1. Probe: 60 Elemente, zwei getrennte Lesungen. Merkmale mit Kappa unter 0,6 oder ohne Trennschärfe bekommen eine schärfere Frage.
2. Alle 784 Elemente einmal lesen, ein Teil zweimal.
3. Prüfen: Welche Merkmale unterscheiden Elemente, stimmen mit vorhandenen Angaben im Katalog überein und finden bei bekannten Werten die
   tatsächlich verwendeten Methoden, Ansätze und Ketten?

Alle Lesungen sind Urteile eines Sprachmodells, nicht von Menschen geprüft.

## Vorgemerkt für die Fassung nach der Probe

Die Probe läuft mit der jetzigen Fassung, deshalb wird bis zur Auswertung nichts an `merkmale.txt` geändert.

- `unterschied`: `sprache` teilen in `deutsch-gering` (spricht kaum Deutsch) und `fachsprache` (versteht Fachbegriffe nicht), weil andere Hilfen folgen. `ausdruck` nur für das eigene Sprechen und Schreiben.
- `unterschied`: `leistung` nur, wenn der Text allgemein „unterschiedlich leistungsstark“ sagt und keine Richtung nennt.
- `gruppenbildung`: prüfen, ob gemischt, nach Lernstand und nach Interesse abgedeckt sind.
- Nur etwa 10 % der Anfragen sagen etwas über Unterschiede (51 von 490). Für das Training braucht es dort gezielt geschriebene Texte.
