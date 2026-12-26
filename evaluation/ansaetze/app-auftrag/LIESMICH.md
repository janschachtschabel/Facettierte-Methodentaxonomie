# Liest ein einziger Auftrag so gut wie die getrennten? (26.12.2026, Messplan)

Bisher gemessen sind getrennte Leseaufträge: einer für die neun Merkmale (`D2.jsonl`), einer für den Ansatz (`AH.jsonl`). Die App stellt beides in einem Auftrag, zusammen mit den
übrigen Angaben der Anfrage. Hier wird geprüft, was dabei verloren geht.

- `alt.txt`: Auftrag der App bis PR 133. Er verlangt nur die Zielart und lässt die übrigen Merkmale weg, wenn der Text sie nicht nennt.
- `neu.txt`: Auftrag mit Merkmalsblatt.
- **Fälle:** 200 der 400 Entwicklungsfälle (WLO), Zufallsauswahl mit Seed 741. Keine Testfälle.
- **Leser:** Haiku 5.5, ein Text je Aufruf wie in der App, Antwort als JSON-Objekt.
- **Verglichen wird, vorab festgelegt:** Anteil passender Ketten und passender Ansätze (einer von zweien) mit GeistBERT je zur Hälfte, gegen Opus als Maßstab, für `alt`, `neu` und
  die getrennten Aufträge an denselben Fällen; dazu der Anteil ungültiger Werte und wie viele der neun Merkmale gesetzt sind.
- **Auswertung:** `scripts/kettenfix/vergleich/ein_auftrag.py`, geschrieben und mit umgeformten getrennten Lesungen geprüft, bevor die Antworten vorlagen. Einschränkung: Die getrennten
  Aufträge lasen 20 Texte je Aufruf, die App-Aufträge einen.
- **Regel:** Liegt `neu` bei den Ketten gesichert unter den getrennten Aufträgen, teilt die App den Auftrag in zwei Aufrufe. Sonst bleibt es bei einem.
