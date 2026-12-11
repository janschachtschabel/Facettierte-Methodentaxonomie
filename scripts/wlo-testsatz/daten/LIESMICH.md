# WLO-Testsatz: abgeleitete Daten (Stand 2026-12-11)

Nur Struktur- und Metadaten; Rohdaten und Volltexte bleiben lokal unter `.superpowers/wlo-planungen/`.

- `korpus-uebersicht.csv`: alle 4.716 abgerufenen Einträge mit Metadaten und Verlaufsplan-Signalen (617 Kandidaten).
- `faelle/<wlo_id>.json`: 309 bearbeitete Fälle (180 Stichprobe + 65 Ersatz Runde 1 + 64 Ersatz Runde 2), davon 178 Verlaufspläne.
  Ersatz zuerst aus derselben Zelle Fachbereich × Stufe (ersatz.txt, dann weitere Kandidaten, Startwerte 20261211/20261212).
- `verworfen.csv`: 131 Fälle ohne Verlaufsplan mit Grund.
- `../../../apps/server/test/wlo-real/faelle.json`: die 178 Verlaufspläne, sortiert nach wlo_id; titel/anbieter/lizenz/url aus den WLO-Metadaten.
- `doppelextraktion.md`: 10 Fälle zweimal unabhängig extrahiert.
- `methoden-abgleich.csv`: 1.868 Einträge vom Inhaltstyp „Methoden“ gegen `data/fmt4/methoden` (treffer/aehnlich/fehlt/sammlung/keine_methode).
- `methoden-in-plaenen.csv`: Methodenangaben aus `referenz.phasen[].methode` mit Häufigkeit und Abgleich (treffer/aehnlich/fehlt/umschreibung).

Bekannte Einschränkungen:
- Bei 8 der 178 Fälle gehört der abgerufene Text zu einer anderen Einheit als WLO-Titel/URL (im Feld `unsicher` vermerkt):
  06a3d231, 0c9bb1d9, 2a5cadb3, 3e20a072, 81b4d3b3, 8340e1db, b356644e, f9ecc702. Eingabe und Referenz passen zueinander, Titel/URL nicht.
- Die erste Runde hat Abläufe über eine ganze Reihe ohne Stundengrenze uneinheitlich behandelt (teils erster Block übernommen, teils verworfen);
  ab Runde 1 der Ersatzfälle wurde einheitlich verworfen („nur Reihenablauf“). Betroffene übernommene Fälle tragen einen Hinweis in `unsicher`.
- `methode` ist oft eine freie Umschreibung; Benennungen schwanken zwischen zwei Extraktionen (s. doppelextraktion.md).

## Zurückgehaltener Prüfsatz (Stand 2026-12-11)

Zweck: nach Änderungen am Planer messen, ob Verbesserungen über die 178 Fälle hinaus tragen. Erst nach Abschluss der Planer-Änderungen auswerten.

- Kandidaten: die 308 Unterrichtsplan-Kandidaten aus `korpus-uebersicht.csv`, die weder in `faelle/` noch in `verworfen.csv` vorkommen.
- `../pruefsatz.py ziehen`: Lesereihenfolge geschichtet nach Fachbereich × Stufe (Startwert 20261213, jede Zelle gemischt und gleichmäßig über die Reihenfolge verteilt).
  Gelesen wurden die ersten 202 Einträge der Reihenfolge, bis 100 Verlaufspläne vorlagen.
- `pruefsatz/<wlo_id>.json`: alle 202 gelesenen Fälle; `pruefsatz-verworfen.csv`: 102 Verworfene mit Kategorie
  (nur Reihenablauf 49, kein Ablauf 27, Text fehlt 16, anderer Text 10).
- `../../../apps/server/test/wlo-real/pruefsatz.json`: die 100 Verlaufspläne, gleiches Format wie `faelle.json`, sortiert nach wlo_id.
- Regeln einheitlich: Reihenabläufe ohne abgrenzbare Stunde verworfen; Texte, die zu einer anderen Einheit gehören, ebenfalls verworfen
  (im Unterschied zu den 8 übernommenen Fällen des Testsatzes).
