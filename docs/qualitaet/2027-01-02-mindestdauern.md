# Mindestdauern je Bildungsstufe

Stand 2.1.2027. Die Mindestdauern im Katalog sind für Schulstunden geschrieben. Ein Angebot in der Kita dauert im Median 15 Minuten. Für 23 % der
Kita-Abläufe fand die App deshalb keinen Ablauf und schlug nur Methoden für eine einzelne Phase vor.

## Was die App jetzt tut

- `data/stufendauern.json` nennt für eine Bildungsstufe kürzere Mindestdauern. Der Katalogwert bleibt stehen und gilt für alle anderen Stufen. Ein
  Wert darf den Katalogwert nur senken.
- Für den Elementarbereich sind 35 Methoden gemessen: der 25-%-Punkt der Phasenminuten in den Trainingsabläufen, in denen die Methode allein verwendet
  und mit „passt gut“ beurteilt ist, ab 30 Fällen. Alle übrigen Methoden bekommen 40 % des Katalogwerts, mindestens 2 Minuten.
- Planung, Prüfung, Tausch und Teilgruppen rechnen in App, API und MCP mit diesen Werten (`packages/fmt-core/src/stufendauer.ts`). Die gelernten
  Methodenwerte sehen weiter die Katalogdauer.
- Das Ablaufmuster „Angebot unter drei“ ließ im Schritt „Gegenstand oder Handlung zeigen und Neugier wecken“ nur den stummen Impuls zu. Jetzt stehen
  dort acht Methoden, die in den Trainingsabläufen mit Kindern unter drei mindestens fünfmal vorkommen: stummer Impuls, Anfangs- und Abschlussritual,
  Aufwärmen, Bewegungslied und Bewegungsgeschichte, Figurenimpuls, Gesprächskreis, Sinneserkundung, Storytelling.
- `FMT_STUFENDAUERN=aus` stellt für Messungen den alten Stand der Dauern her.

## Weg zur Fassung

Gewählt ist an 418 Trainingsabläufen der Kita, mit dem Ablaufmuster, das die App selbst bestimmt, alle Fassungen gemeinsam beurteilt.

| Fassung | stummer Impuls in den Plänen | Entscheidung |
|---|---:|---|
| kürzere Dauern allein | 25,1 % | verworfen, Grenze 15 % |
| dazu gelernte Kita-Zeilen in den Methodenwerten | 31,8 % | verworfen |
| kürzere Dauern und erweiterte Liste | 8,9 % | in die Kontrolle |
| kürzere Dauern, erweiterte Liste, gelernte Kita-Zeilen | 17,7 % | verworfen |

Ohne die Erweiterung der Liste hätten die kürzeren Dauern den stummen Impuls stark vermehrt: Viele neue Abläufe folgen dem Muster „Angebot unter drei“,
und dort war er die einzige zulässige Methode. In der Kontrollfassung fehlen gegenüber der gemessenen Fassung drei Methoden, die unter drei
seltener als fünfmal vorkommen; die Pläne sind an allen 418 Abläufen gleich.

## Einmalige Kontrolle

Alle 969 zurückgehaltenen Abläufe des Elementarbereichs, Bedingungen vorab festgelegt
(`evaluation/methodenwahl/schrittwahl/schlusszahlen/kontrollen-2027-01-02-protokoll.md`). Beide Fassungen in einem Aufruf beurteilt (Claude Sonnet 5.5).

| Maß | vorher | jetzt | Unterschied |
|---|---:|---:|---:|
| verwendete Methoden im Plan, je Anfrage | 10,6 % | 21,8 % | +11,2 (9,4; 13,2) |
| Methoden mit „passt gut“ je Plan | 0,75 | 1,73 | +0,97 (0,91; 1,04) |
| passt gut | 30,1 % | 41,5 % | +11,4 (9,2; 13,5) |
| stummer Impuls | 6,3 % | 8,8 % | +2,5 (1,0; 4,0) |
| nur Vorschläge für eine einzelne Phase | 23,4 % | 0 % | −23,4 (−26,0; −20,7) |

Alle Bedingungen sind erfüllt: beide Maße je Anfrage gesichert besser, „passt gut“ nicht schlechter, stummer Impuls höchstens 15 %. Die Pläne der
übrigen sechs Stufen sind unverändert (2.582 von 2.582 Trainingsabläufen).

## Grenzen

- Die Abläufe stammen von einem Sprachmodell, das zu kurzen Phasen neigt. Die Minuten sind nicht an echten Kita-Angeboten geprüft, und „passt gut“ ist
  ein Modellurteil.
- Das Maß „verwendete Methoden im Plan“ steigt auch, weil ein Plan jetzt im Mittel 4,2 statt 2,5 Methoden enthält. „Passt gut“ als Anteil steigt
  unabhängig davon.
- Der Gesprächskreis führt im Katalog nur zu „lernen-reflektiert“, nicht zum Ziel des Schritts. Der Schritt steht am Rand des Ablaufs und verlangt das
  Ziel nicht; die Prüfung der Pläne bleibt ohne Meldung.
- Die Katalogseiten zeigen weiter die Katalogdauer.

## Die übrigen sechs Stufen

Für Primarstufe bis Erwachsenenbildung ist eine vorsichtigere Tafel gemessen, in der keine Dauer unter die Hälfte des Katalogwerts sinkt. An
Trainingsdaten ist sie gesichert besser (400 WLO-Beiträge: verwendete Methode +4,6, „passt gut“ +2,7). Die einmalige Kontrolle läuft; eingetragen wird sie erst, wenn
sie besteht.

Daten: `mindauern-75.json`, `kita-76-messpatch.json`, `kita-76b.json`, `kontrolle-k1c.json`, `mindauern-da-neu-gem.json` in
`evaluation/methodenwahl/schrittwahl/schlusszahlen/`.
