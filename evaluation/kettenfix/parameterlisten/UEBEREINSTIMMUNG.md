# Lesen zwei Sprachmodelle dasselbe? (88 Merkmale, 26.12.2026)

Bisher galt ein Merkmal als stabil, wenn zwei Lesungen von Sonnet übereinstimmen. Das zeigt nur, dass Sonnet sich wiederholt. Hier steht daneben, ob Haiku an denselben Texten dasselbe liest.
Sonnet gegen Sonnet: 200 Trainingsfälle. Sonnet gegen Haiku: die 400 Entwicklungsfälle (WLO). Keine Testfälle, keine menschlichen Urteile. Skript `scripts/kettenfix/vergleich/uebereinstimmung.py`,
alle Zahlen in `endgueltig/uebereinstimmung.json`.

## Ergebnis

- **Dieselbe Quelle überschätzt die Verlässlichkeit.** Bei den 66 Merkmalen mit zweiter Sonnet-Lesung liegt der mittlere Kappa-Wert (Median) bei 0,76, gegen Haiku bei 0,34. Mindestens 0,6 erreichen
  59 von diesen 66 mit sich selbst und 13 gegen Haiku; über alle 88 Merkmale sind es gegen Haiku 25.
- **Meist unterscheiden sich die Modelle darin, ob sie ein Merkmal setzen.** Setzen es beide, wählen sie bei 45 von 70 Merkmalen (mit mindestens 40 solchen Fällen) in mindestens 80 % der Fälle denselben Wert.
  Haiku lässt zum Beispiel arbeitsteilung und rueckmeldung seltener weg als Sonnet, komplexitaet, rolle und beteiligung dagegen viel öfter.
- **Bei gruppengroesse, sicherung, weltbezug, reihenfolge, phasenfolge und input** weichen auch die gesetzten Werte oft ab. Dort ist die Frage selbst unscharf.
- `vorlauf` hat trotz 99 % Übereinstimmung Kappa 0, weil fast immer „keiner“ gilt. Kappa sagt dort nichts.

## Folgen für die gemeinsame Merkmalsliste

1. Der Auftrag muss je Merkmal sagen, wann es wegzulassen ist, und für „kommt nicht vor“ einen eigenen Wert haben. Weglassen heißt dann nur noch „der Text sagt es nicht“.
2. Über die Aufnahme eines Merkmals entscheidet die Übereinstimmung zwischen verschiedenen Lesern, nicht die eines Lesers mit sich selbst.
3. Gewichte werden mit Lücken gelernt, siehe `MEHRERE-LESER.md`.

## Alle Merkmale

Kappa zählt ein weggelassenes Merkmal als eigenen Wert. „Gesetzt“ und „gleich“ beziehen sich auf die 400 Fälle mit beiden Modellen.

| Merkmal | Kappa Sonnet/Sonnet | Kappa Sonnet/Haiku | von Sonnet gesetzt, % | von Haiku gesetzt, % | gleich, wenn beide gesetzt, % |
|---|---:|---:|---:|---:|---:|
| sozialform | – | 0,83 | 100 | 100 | 87 |
| hauptarbeitsform | – | 0,81 | 100 | 100 | 83 |
| arbeitsgegenstand | – | 0,81 | 100 | 100 | 83 |
| zielart | – | 0,77 | 100 | 100 | 81 |
| wissensart | 0,93 | 0,77 | 98 | 98 | 89 |
| ausgangspunkt | – | 0,75 | 100 | 100 | 82 |
| lernzielniveau | – | 0,74 | 98 | 99 | 81 |
| stundenfunktion | – | 0,73 | 100 | 100 | 88 |
| facharbeitsweise | 0,88 | 0,73 | 91 | 92 | 83 |
| vorwissen | – | 0,73 | 23 | 29 | 86 |
| interaktion | 0,86 | 0,73 | 79 | 84 | 90 |
| kompetenzbereich | 0,87 | 0,72 | 95 | 99 | 81 |
| material | 0,89 | 0,72 | 84 | 92 | 89 |
| stundenprodukt | – | 0,71 | 100 | 100 | 77 |
| handlung | – | 0,70 | 100 | 100 | 72 |
| lernprozess | 0,86 | 0,69 | 99 | 100 | 76 |
| zusammenarbeit | – | 0,67 | 81 | 90 | 85 |
| produktart | 0,85 | 0,67 | 75 | 76 | 84 |
| ausdruck | 0,85 | 0,66 | 73 | 84 | 89 |
| foerderbedarf | 1,00 | 0,66 | 2 | 2 | 100 |
| sicherheit | 0,70 | 0,66 | 3 | 4 | 100 |
| anforderungsbereich | 0,84 | 0,65 | 94 | 97 | 84 |
| repraesentation | – | 0,63 | 98 | 98 | 73 |
| anwendungsfeld | 0,83 | 0,62 | 89 | 98 | 81 |
| darstellungsform | 0,83 | 0,61 | 39 | 38 | 90 |
| anlass | – | 0,58 | 100 | 100 | 76 |
| diskurs | 0,90 | 0,57 | 65 | 59 | 89 |
| perspektiven | 0,75 | 0,56 | 47 | 43 | 94 |
| aktivierung | 0,84 | 0,55 | 39 | 41 | 94 |
| aktivitaet | 0,74 | 0,54 | 94 | 99 | 73 |
| problemstruktur | – | 0,53 | 97 | 100 | 70 |
| stoffumfang | 0,84 | 0,52 | 98 | 99 | 79 |
| affektives-ziel | 0,68 | 0,52 | 32 | 35 | 86 |
| zusammenfuehrung | 0,83 | 0,51 | 31 | 36 | 83 |
| weltbezug | – | 0,51 | 100 | 100 | 64 |
| ansatz | – | 0,51 | 74 | 94 | 68 |
| fehlvorstellungen | 0,80 | 0,50 | 2 | 6 | 100 |
| erfahrungslernen | 0,71 | 0,49 | 69 | 80 | 88 |
| beurteilung | – | 0,48 | 6 | 4 | 90 |
| ergebnistraeger | 0,89 | 0,48 | 59 | 40 | 97 |
| praxis | 0,81 | 0,46 | 95 | 66 | 89 |
| personal | 1,00 | 0,46 | 1 | 2 | 100 |
| aufhaenger | 0,79 | 0,44 | 79 | 81 | 71 |
| verfahren | 0,84 | 0,44 | 99 | 78 | 72 |
| sicherung | – | 0,43 | 16 | 22 | 56 |
| nachbereitung | 0,71 | 0,42 | 6 | 8 | 93 |
| anleitung | – | 0,42 | 100 | 100 | 82 |
| reihenfolge | – | 0,42 | 86 | 94 | 65 |
| sprachanforderung | 0,70 | 0,42 | 65 | 76 | 76 |
| vorliebe | 0,80 | 0,41 | 13 | 11 | 79 |
| granularitaet | 0,83 | 0,40 | 51 | 76 | 82 |
| rueckmeldeform | 0,71 | 0,40 | 14 | 10 | 100 |
| entscheidungsrecht | – | 0,35 | 94 | 97 | 76 |
| sozialformwechsel | 0,80 | 0,34 | 47 | 27 | 86 |
| oeffentlichkeit | 0,77 | 0,34 | 34 | 33 | 97 |
| informationsverteilung | 0,76 | 0,33 | 92 | 58 | 71 |
| kreativitaet | 0,69 | 0,31 | 59 | 34 | 82 |
| arbeitsteilung | 0,70 | 0,31 | 60 | 76 | 95 |
| strittigkeit | 0,75 | 0,30 | 75 | 40 | 84 |
| abhaengigkeit | 0,80 | 0,30 | 69 | 27 | 91 |
| entdeckbarkeit | 0,58 | 0,29 | 50 | 44 | 96 |
| differenzierung | 0,53 | 0,29 | 39 | 45 | 73 |
| vorgaben | 1,00 | 0,28 | 2 | 2 | 100 |
| reflexion | 0,75 | 0,27 | 20 | 25 | 86 |
| komplexitaet | 0,75 | 0,26 | 88 | 48 | 73 |
| unterstuetzung | 0,74 | 0,26 | 22 | 52 | 85 |
| lernwegorganisation | 0,74 | 0,26 | 72 | 33 | 66 |
| lernort | 0,58 | 0,25 | 44 | 52 | 86 |
| bewegungsmuster | 0,76 | 0,25 | 40 | 15 | 95 |
| zerlegbarkeit | 0,64 | 0,25 | 54 | 46 | 84 |
| uebung | 0,63 | 0,24 | 47 | 22 | 80 |
| regelung | 0,75 | 0,24 | 62 | 26 | 82 |
| heterogenitaet | 0,95 | 0,24 | 2 | 11 | 100 |
| transfer | 0,67 | 0,23 | 39 | 25 | 67 |
| aufwand | 0,66 | 0,22 | 0 | 2 | 100 |
| lernendenrolle | 0,70 | 0,20 | 63 | 25 | 97 |
| rueckmeldung | 0,69 | 0,18 | 12 | 57 | 84 |
| phasenfolge | 0,75 | 0,17 | 97 | 80 | 63 |
| input | 0,74 | 0,16 | 53 | 27 | 62 |
| rolle | 0,84 | 0,14 | 76 | 32 | 76 |
| gruppenbildung | 0,76 | 0,13 | 33 | 12 | 100 |
| gruppensituation | 0,35 | 0,12 | 2 | 20 | 86 |
| motivation | 0,66 | 0,09 | 1 | 9 | 100 |
| konzentration | 0,45 | 0,08 | 7 | 43 | 79 |
| selbststaendigkeit | 0,25 | 0,06 | 4 | 53 | 77 |
| beteiligung | 0,67 | 0,05 | 51 | 15 | 88 |
| gruppengroesse | 0,46 | 0,04 | 52 | 77 | 36 |
| vorlauf | – | 0,00 | 100 | 100 | 99 |
