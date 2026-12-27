# GeistBERT mit allen Merkmalen trainieren (festgelegt am 26.12.2026, vor den Lesungen und vor dem Training)

GeistBERT liest bisher 20 Merkmale. Dazu kommen die 59 neuen Textmerkmale aus `evaluation/merkmale-texte` (Aufträge G1 bis G3). Start erst, wenn die Annotation fertig ist
und beide Grafikkarten frei sind (vorher mit dem Projekt abstimmen, das sie nutzt).

## Daten
`neue_merkmale.py` trägt die Lesungen in das Paket des letzten Trainings ein (`daten.jsonl`, SHA-256 beginnt mit 071d6831) und nimmt 515 weitere WLO-Stunden auf, die nur für die
neuen Merkmale zählen. Die 710 Testfälle und die 6.863 zurückgehaltenen Abläufe bleiben außerhalb des Trainings.

Was der Text nicht sagt, ist ein eigener Wert „keine-angabe“. Sonst würde das Modell bei jeder Anfrage alle 59 Merkmale behaupten, auch wenn nichts dazu dasteht.

## Vergleich am Entwicklungssatz (400 WLO-Stunden), Seeds 42 und 7
| Zusatz | Merkmale | nicht Genanntes |
|---|---:|---|
| `dev-basis` (vorhanden) | 20 | – |
| `dev-alles` | 79 | eigener Wert |
| `dev-maske` | 79 | ohne Etikett (`--maske`) |

Alles andere wie bei `dev-basis`: alle Trainingsabläufe, drei Epochen, keine Gewichte.

**Maße**
1. Alte Merkmale: mittlere Trefferquote über die 20 Merkmale, gepaart nach Fällen gegen `dev-basis` mit demselben Seed.
2. Neue Merkmale, Erkennen: F1 dafür, dass ein Merkmal genannt ist (nur `dev-alles`).
3. Neue Merkmale, Wert: Anteil richtiger Werte in den Fällen, in denen Sonnet einen Wert gesetzt hat. „keine-angabe“ wird dafür herausgerechnet, damit beide Varianten vergleichbar sind.
   Bei Merkmalen mit mehreren Werten zählt der Schnitt durch die Vereinigung.
4. Zum Einordnen dieselben Maße für Haiku (Lesung GH an denselben 400 Fällen).

Auswertung mit `neue_merkmale_messen.py`.

**Obergrenze.** Sonnet liest dieselben Texte beim zweiten Mal nicht genauso. Im kleinen Test (200 Texte, Merkmale mit mindestens 20 Angaben, Aufträge vor der Berichtigung) ergaben sich
gegen die erste Lesung von Sonnet:

| Leser | Erkennen (F1) | Wert | behauptete Werte bestätigt |
|---|---:|---:|---:|
| Sonnet, zweite Lesung | 79 | 77 | 76 |
| Haiku | 53 | 53 | 53 |

Mehr als Sonnet gegen sich selbst ist von GeistBERT kaum zu erwarten. Der Unterschied liegt meist darin, ob der Text genug sagt, seltener im Wert.

**Regeln**
- `dev-alles` wird genommen, außer es liegt beim Maß 3 mehr als 2 Punkte unter `dev-maske`.
- Verlieren die alten Merkmale im Mittel mehr als 1 Punkt oder ein Merkmal der Kettenwahl mehr als 3 Punkte, bleibt das veröffentlichte Modell für die alten Merkmale zuständig,
  und die neuen bekommen ein eigenes Modell oder schwächer gewichtete Köpfe.
- Ein neues Merkmal darf ohne Sprachmodell gelesen werden, wenn Sonnet mindestens 70 % der von GeistBERT behaupteten Werte auch nennt und mindestens 20 Fälle mit Angabe vorliegen. Die
  übrigen lesen Sprachmodell, Formular oder Rückfrage.
- Danach ein Lauf der gewählten Variante mit allen Trainingsfällen und Seeds 42, 7 und 13. Erst dieser wird einmal an den 710 Testfällen und am Testteil der Abläufe gemessen.

Alle Etiketten stammen von Sonnet 5.6. Gemessen wird, wie gut GeistBERT Sonnet nachahmt, nicht die Übereinstimmung mit Menschen.

## Nachtrag vom 27.12.2026, vor dem Training

- Die 59 Merkmale sind für alle 31.053 Trainingsfälle gelesen. Seltene Werte: `evaluation/merkmale-texte/LIESMICH.md`.
- Dazu kommen sechs Merkmale der Binnendifferenzierung (Auftrag D1) an 1.600 geschriebenen Texten, den 3.227 echten Stunden und 4.000 Abläufen. Bei den übrigen Abläufen zählen sie nicht.
  Zusammen sind es 85 Merkmale. Die Regeln oben gelten unverändert, für die sechs zusätzlich die Regel in `LIESMICH.md`.
- 200 geschriebene Texte (`BE`) kommen nicht ins Training und werden mit `--lesen` vorhergesagt.
- Merkmale der alten Aufgabe, an denen „kein Merkmal der Kettenwahl verliert mehr als 3 Punkte“ geprüft wird: die neun aus `ZIELE` in `mehrkopf_lauf.py` ohne `kette`.

## Aufrufe

`alles/` und `maske/` sind die beiden Pakete aus `neue_merkmale.py` (mit und ohne `--maske`), Prüfsummen in `evaluation/merkmale-texte/paket-sha256.txt`. `texte-be.jsonl` sind die 200
geschriebenen Prüftexte. Ein Lauf braucht rund 25 bis 30 Minuten, je Karte läuft einer.
```
set ZIELE=bildungsstufe,fachbereich,planungsprofil,fach,lernzielniveau,weltbezug,repraesentation,vorwissen,ansatz,anleitung,kompetenzbereich,wissensart,lernprozess,anforderungsbereich,begleitziel,stoffumfang,komplexitaet,sprachanforderung,zerlegbarkeit,strittigkeit,entdeckbarkeit,anlass,aufhaenger,problemfunktion,erkenntnisweg,reihenfolge,untersuchung,input,wissensquelle,aktivierung,erfahrungslernen,reflexion,transfer,uebung,facharbeitsweise,aktivitaet,kreativitaet,ausdruck,diskurs,perspektiven,praxis,anwendungsfeld,spielform,verfahren,entscheidungsrecht,loesungsweg,problemstruktur,rolle,regelung,lernwegorganisation,wer-mit-wem,zusammenarbeit,abhaengigkeit,lernendenrolle,informationsverteilung,informationsfluss,gruppenbildung,zusammenfuehrung,ergebnistraeger,bewegungsmuster,produktart,darstellungsform,sicherung,rueckmeldung,rueckmeldeform,beurteilung,unterstuetzung,material,vorliebe,unterschied,zielstruktur,differenzierungsart,zuweisung,lernstandskenntnis,heterogenitaet

python scripts/kettenfix/vergleich/entwicklungssatz.py alles/daten.jsonl dev-alles.jsonl --satz=wlo-praxis
python scripts/kettenfix/vergleich/entwicklungssatz.py maske/daten.jsonl dev-maske.jsonl --satz=wlo-praxis
python scripts/kettenfix/vergleich/laeufe.py dev-alles.jsonl alles/texte.jsonl --kandidaten=geistbert-base --seeds=42,7 --epochen=3 --zusatz=dev-alles --gpus=0,1 --lesen=texte-be.jsonl --ziele=%ZIELE%
python scripts/kettenfix/vergleich/laeufe.py dev-maske.jsonl maske/texte.jsonl --kandidaten=geistbert-base --seeds=42,7 --epochen=3 --zusatz=dev-maske --gpus=0,1 --lesen=texte-be.jsonl --ziele=%ZIELE%
```
Vor dem Start prüfen: Beide Entwicklungssätze enthalten genau die 400 Fälle aus `vorhersagen-v5-geistbert-base-dev-basis-s42.jsonl`, und kein Text aus `BD` beruht auf einem davon.

Auswertung nach den Maßen oben:
```
python scripts/kettenfix/vergleich/alte_merkmale.py alte-merkmale-alles.json --daten=dev-alles.jsonl --merkmale=<die 20 alten> <dev-basis-s42>,<dev-alles-s42> <dev-basis-s7>,<dev-alles-s7>
python scripts/kettenfix/vergleich/neue_merkmale_messen.py neue-merkmale-alles.json --gold=GE-G1.jsonl,… --erlaubt=G1-erlaubt.json,… <dev-alles-s42> <dev-alles-s7> <dev-maske-s42> <dev-maske-s7> GH-G1.jsonl,…
```
Der Endlauf nimmt das Paket der gewählten Variante ohne `entwicklungssatz.py`, Seeds 42, 7 und 13, dazu `--speichern=ja` und `--lesen` mit den zurückgehaltenen Abläufen.
Auf die Workstation kommen nur die Pakete, zurück nur `metriken-…json` und `vorhersagen-…jsonl`. Modellgewichte bleiben dort, bis Jan dem Hochladen zustimmt.
