# Wie viele Abläufe braucht GeistBERT? (Auftrag vom 26.12.2026, festgelegt vor dem Training)

**Anlass.** Die neuen Merkmale müssen an Texten beschriftet werden. Für alle rund 28.000 Abläufe kostet das ein Vielfaches des Kontingents, das die
echten Stunden brauchen. Lernt GeistBERT mit der Hälfte der Abläufe genauso gut, sparen wir die andere Hälfte. Gemessen wird an den 20 Merkmalen, die schon
beschriftet sind, es entsteht also kein Verbrauch.

Der frühere Lauf `u6000g5` taugt dafür nicht: Er lief ebenfalls drei Epochen und sah deshalb nur ein Viertel der Beispiele.

| Zusatz | Abläufe | Epochen | gesehene Beispiele |
|---|---:|---:|---:|
| `dev-basis` (vorhanden) | 27.826 | 3 | 90.414 |
| `dev-u14000` | 14.000 | 6 | 97.872 |
| `dev-u7000` | 7.000 | 10 | 93.120 |

- Dazu in jeder Variante dieselben 2.312 WLO- und geschriebenen Trainingsfälle. Alles andere wie bei `dev-basis`, Seeds 42 und 7, keine Gewichte.
- Geprüft wird am Entwicklungssatz (400 WLO-Stunden), nicht am Testsatz.
- **Maß:** mittlere Trefferquote über alle Merkmale (bei mehreren Werten: genau dieselbe Menge), gepaart nach Fällen gegen `dev-basis` mit demselben Seed.
- **Deutung:** Liegt eine Variante im Mittel höchstens 1 Prozentpunkt unter `dev-basis`, genügt diese Zahl Abläufe für die erste vollständige Beschriftung. Einzelne
  Merkmale, die mehr als 3 Punkte verlieren, werden genannt.

Aufrufe, `daten.jsonl` ist die Datei des endgültigen Trainings (SHA-256 beginnt mit 071d6831), aus der auch `dev-basis` entstand. Ohne
`--verkleinern` muss genau `daten-entwicklung.jsonl` entstehen (SHA-256 beginnt mit b7773ddb), sonst stimmt etwas nicht. `texte.jsonl` beginnt mit 3cfc58d9.
```
python scripts/kettenfix/vergleich/entwicklungssatz.py daten.jsonl daten-u14000.jsonl --satz=wlo-praxis --verkleinern=u:14000
python scripts/kettenfix/vergleich/entwicklungssatz.py daten.jsonl daten-u7000.jsonl --satz=wlo-praxis --verkleinern=u:7000
python scripts/kettenfix/vergleich/laeufe.py daten-u14000.jsonl texte.jsonl --kandidaten=geistbert-base --seeds=42,7 --epochen=6 --zusatz=dev-u14000 --gpus=0,1 --ziele=bildungsstufe,fachbereich,planungsprofil,fach,lernzielniveau,weltbezug,repraesentation,vorwissen,ansatz,anleitung
python scripts/kettenfix/vergleich/laeufe.py daten-u7000.jsonl texte.jsonl --kandidaten=geistbert-base --seeds=42,7 --epochen=10 --zusatz=dev-u7000 --gpus=0,1 --ziele=bildungsstufe,fachbereich,planungsprofil,fach,lernzielniveau,weltbezug,repraesentation,vorwissen,ansatz,anleitung
```
Zurück kommen nur `metriken-…json` und `vorhersagen-…jsonl` (Kennungen und Werte, keine Texte). Dauer rund 25 Minuten je Lauf, zwei Karten, zusammen etwa eine Stunde.
