# Auftrag PC 4: Vorrunde des Modellvergleichs (24.12.2026)

Schließt an `AUFTRAG-PC-3.md` an; dessen Regeln gelten weiter (8 Threads, niedrige Priorität, Worktree, keine Texte, Daten,
Vektoren oder Gewichte im Repo). Die fehlenden Fälle liegen jetzt als `daten-anfragen.jsonl` neben `daten-ablaeufe.jsonl`
(194 Fälle, Satz a). **Damit sind die langen Läufe freigegeben.** Erst Auftrag 3 abschließen, Schritte 3 bis 5 gleich mit
beiden Dateien.

## 1. Drei Datensätze
`datensatz.py` dreimal aufrufen, damit der Beitrag der neuen Daten einzeln messbar ist (Test ist immer derselbe, 710 Fälle):

| Name | neue Dateien | Trainingsfälle |
|---|---|---|
| alt | keine | 490 |
| ablaeufe | daten-ablaeufe | 1.444 |
| alle | daten-ablaeufe, daten-anfragen | 1.638 |

Die Herkunft ist vermutlich ein Objekt (`herkunft.art`, …): `--herkunftfeld=herkunft.<feld der Vorlage>`. Eigens
geschriebene Fälle ohne Vorlage gelten dann als ihre eigene Herkunft. Weichen die Zahlen ab, Ursache klären und notieren.

## 2. Günstige Verfahren (Minuten)
Vektoren aller Fälle mit `vektoren.py moz-v3 Mozilla/moz-embeddings-de-en "query: " …` (Datei bleibt lokal). Dann
`guenstig_lauf.py` für `ngramm`, `logreg` und `knn` mit jedem der drei Datensätze, Varianten `v5-<verfahren>-<datensatz>`.
Vorhersagen und Metriken committen und pushen.

## 3. Trainingsläufe (viele Stunden, im Hintergrund)
Mit `laeufe.py`, Seed 42, in dieser Reihenfolge:
1. `--kandidaten=gbert-base` mit Datensatz alle
2. `--kandidaten=gbert-base --zusatz=alt` und `--zusatz=ablaeufe` mit den passenden Datensätzen
3. `--kandidaten=gbert-large,mmbert-small,moz-de-en,mmbert-base,geistbert-base,gelectra-large` mit Datensatz alle

Als vom Terminal unabhängigen Prozess mit niedriger Priorität starten, Ausgabe in eine lokale Logdatei. Nach einem Neustart
des Rechners genügt derselbe Aufruf. Schlägt ein Kandidat fehl: Ursache klären, höchstens einmal neu versuchen, sonst
notieren und weitermachen. Keine Einstellungen (Epochen, Lernrate) nach Blick auf die Testwerte ändern.

Nach jedem fertigen Lauf `vorhersagen-v5-*.jsonl` und `metriken-v5-*.json` committen, `git pull --rebase`, pushen.

## 4. Abschluss
`PROTOKOLL.md`, Abschnitt „PC 4“: Laufzeiten, Lesezeit je Text, Größen, Auffälligkeiten. Die Kettenwahl wertet die Cloud
mit `messen.py` und `entscheidung.py` aus. Danach auf den Auftrag zur Hauptrunde warten.
