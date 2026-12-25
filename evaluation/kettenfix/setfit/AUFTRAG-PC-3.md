# Auftrag PC 3: Modellvergleich vorbereiten (24.12.2026)

Ziel des Vergleichs: Liest ein leichteres Modell als `deepset/gbert-large` die Stundenmerkmale gleich gut, oder ein anderes
besser? **Dieser Auftrag richtet nur ein und misst Zeiten. Keine langen Trainingsläufe:** Es kommen noch rund 200 weitere
Fälle dazu, sonst liefe alles doppelt. Die Läufe startet ein späterer Auftrag.

## Regeln
- Höchstens 8 CPU-Threads (`THREADS=8`) und niedrige Prozesspriorität, sonst friert die Oberfläche ein. Nichts anderes
  auf dem Rechner beenden; läuft schon eine Rechenlast einer anderen Sitzung, warten oder mit weniger Threads messen.
- Eigener Worktree `C:\Users\jan\github\fmt-modellvergleich` auf dem Branch `janschachtschabel/project-thread-aquoeg`
  (im Hauptordner arbeiten andere Sitzungen; dort nichts umstellen).
- Das Repo ist öffentlich: Texte, Kurzanfragen, `daten-v3.jsonl`, Vektoren und Gewichte nie committen. Committet werden
  nur das Protokoll, kleine Codekorrekturen mit Test und später Vorhersagen und Metriken.
- Die Quelldateien der Unterrichtsabläufe nur lesen, nicht verändern.

## Schritte
1. Worktree anlegen, `npm ci`, `npm run build:data`, `npx tsx scripts/kettenfix/texte.mts <lokal>/texte.jsonl` (1.200 Texte).
   Vorhandene Python-Umgebung der früheren Läufe wiederverwenden (siehe `PROTOKOLL.md`); nur Fehlendes ergänzen.
2. `LIESMICH.md` und `daten-ablaeufe.jsonl` lesen in
   `C:\Users\jan\staging\Windsurf\unterrichtsplanungen-generieren\auswertung\FMT_v16_Pruefung\sonnet_zuordnung\stundenmerkmale_800\`.
   Feldnamen von Kurzanfrage und Herkunft feststellen.
3. `python scripts/kettenfix/vergleich/datensatz.py <lokal>/texte.jsonl <lokal>/daten-v3.jsonl <lokal>/texte-v3.jsonl
   <daten-ablaeufe.jsonl> [--textfeld=…] [--herkunftfeld=…]`. Erwartet: 710 Testfälle, 490 + 954 Trainingsfälle. Bricht das
   Skript ab, die Meldung ins Protokoll und die Ursache klären; Daten nicht still verändern oder weglassen.
4. Die Modelle aus `KANDIDATEN` in `scripts/kettenfix/vergleich/laeufe.py` laden (vorher freien Plattenplatz prüfen).
   Je Modell: Lizenz auf der Modellkarte (MIT erwartet), Commit-Kennung, Dateigröße. Stimmt ein Repo-Name nicht, nach dem
   richtigen Namen des Herausgebers suchen und berichtigen.
5. Zeitprobe: `python scripts/kettenfix/vergleich/laeufe.py <lokal>/daten-v3.jsonl <lokal>/texte-v3.jsonl --probe=5`.
   Prüfen: Tokenizer ohne [UNK] im Probesatz, keine Meldung über neu initialisierte Encoder-Gewichte, Verlust endlich.
   Erwartet sind wenige Minuten je Modell. Hängt ein Modell länger als 20 Minuten, abbrechen und notieren.
6. Drei der günstigen Verfahren brauchen kein Training; `python scripts/kettenfix/vergleich/guenstig_lauf.py ngramm probe-ngramm
   <lokal>/texte-v3.jsonl --daten=<lokal>/daten-v3.jsonl` einmal als Funktionsprobe laufen lassen. Ergebnis nicht committen.
7. Abschnitt „PC 3“ in `PROTOKOLL.md`: Pfade der lokalen Dateien, genaue Aufrufe samt Feldnamen, Ausgabe von `datensatz.py`
   (Zahlen je Wert, ohne Texte), Tabelle Modell | Commit | Lizenz | MB | s je Schritt | geschätzte Stunden für 6 Epochen,
   Einschränkungen aus dem LIESMICH, Auffälligkeiten. Committen und auf denselben Branch pushen (vorher `git pull --rebase`).

Danach ist der Auftrag fertig. Kein langer Lauf, kein Pull Request, kein Merge.
