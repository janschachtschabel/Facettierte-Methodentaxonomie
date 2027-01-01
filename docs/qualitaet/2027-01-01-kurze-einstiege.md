# Kurze Einstiege: Warum der stumme Impuls so oft gewählt wurde

Der stumme Impuls stand unter Betriebsbedingungen in 14,5 % der Pläne, in 1.113 WLO-Trainingsbeiträgen wird er nur in 12 verwendet. Geprüft ist, woran das liegt. Gesucht war eine allgemeine Ursache, keine Sonderregel für diese Methode.

## Ursachen

An den Trainingsbeiträgen gewann er 197 Schritte, fast alle am Einstieg (196). Ihm fehlte dort selten die Konkurrenz: Im Median waren 45 Methoden frei. „Passt gut“ traf auf ihn in 16 % der Fälle zu, auf andere frei gewählte Einstiege in 34 %.

1. **Ziel des Einstiegs (101 Siege).** 13 Ablaufmuster verlangen am Einstieg, dass das Problem erschlossen ist. Von den kurzen Methoden ohne Voraussetzung erreichten das laut Katalog nur zwei, der stumme Impuls und das Freihandexperiment. Höher bewertete Methoden wie Vermutungen sammeln oder Bild mit Leitfrage wurden deshalb verworfen. Die erste verworfene Methode passte häufiger gut (+11,9 Punkte, 1,1 bis 21,7).
2. **Grundwert (96 Siege).** Hier lag er nach Wert vorn. Den Vorsprung trug sein Grundwert (+1,57), obwohl die Merkmale der Stunde dagegen sprachen (−1,13). Die zweitplatzierte Methode passte häufiger gut (+14,7 Punkte, 4,9 bis 25,0).

## Korrektur im Katalog

Die erste Ursache ist eine uneinheitliche Angabe im Katalog. An alle 37 kurzen Einstiege ohne Voraussetzung ist deshalb derselbe Maßstab angelegt: Die Methode zeigt ein konkretes Phänomen, Bild oder Problem und endet mit Vermutungen, Deutungen oder offenen Fragen dazu. Grundlage ist der Text der Methode, nicht das Urteil in den Messungen.

| Methode | Problem erschlossen | Grund |
|---|---|---|
| Stummer Impuls, Freihandexperiment | wie bisher ja | |
| Vermutungen sammeln | neu ja | Phänomen wird gezeigt, Vermutungen bleiben sichtbar stehen |
| Vorhersage-Aufgabe | neu ja | Situation wird gezeigt, die begründete Vorhersage bleibt offen |
| Bild mit Leitfrage | neu ja | Bild wird gedeutet, offene Fragen werden festgehalten |
| Concept Cartoon | neu ja | widerstreitende Aussagen zu einem Phänomen bleiben offen |
| Figurenimpuls | neu ja | die Figur bringt ein Problem mit |
| Think-Pair-Share, Brainstorming, Murmelgruppe, ABC-Liste und weitere | nein | bringen selbst kein Problem mit |

Die Regel selbst, dass der Einstieg sein Ziel erreichen muss, ist unverändert.

## Wirkung

Gemessen gegen den Stand davor, mit Anfragetext und gepaart. Die Kontrolle an anderen Fällen wurde einmal gerechnet.

| Datensatz | verwendete Methode im Plan | Methode „passt gut“ | Pläne mit stummem Impuls |
|---|---|---|---|
| WLO-Training, 1.113 Beiträge | **+1,4 (0,3 bis 3,7)** | +1,8 (0,0 bis 4,6) | 195 → 130 Pläne |
| 6.863 zurückgehaltene Abläufe | **+0,39 (0,30 bis 0,48)** | **+0,56 (0,25 bis 0,85)** | 16,8 → 11,5 % |
| 325 Prüffälle, Merkmale bekannt | 0,0 (−0,9 bis 1,1) | +0,5 (−0,7 bis 2,1) | 21,5 → 16,6 % |
| 325 Prüffälle, Merkmale von GeistBERT gelesen | +0,4 (−0,7 bis 1,8) | +0,1 (−0,6 bis 1,0) | 16,6 → 6,2 % |
| 325 Prüffälle, wie im Betrieb | +0,9 (−0,6 bis 2,4) | +0,1 (−0,8 bis 1,2) | 14,5 → 6,2 % |

Fett heißt gesichert besser. Gesichert schlechter ist nichts. Das gewählte Ablaufmuster ändert sich in keinem Fall.

## Grenzen

- An den 325 Prüffällen ist weder bei der verwendeten Methode noch bei „passt gut“ ein Gewinn gesichert.
- Vermutungen sammeln kommt am häufigsten neu in die Pläne (184-mal am Training), passt dort aber nur in 39 Fällen gut. Das ist kaum mehr als bei dem Ankerfall, den es oft ersetzt (28 von 140).
- In 233 der 357 geänderten Trainingspläne ändern sich auch spätere Schritte, weil jede Methode nur einmal vorkommt. Dort kommen auch unpassende Methoden neu hinzu, etwa die Feynman-Methode (23-mal, nie gut passend).
- „Passt gut“ beruht auf Urteilen eines Sprachmodells (Sonnet 5.5).

Die zweite Ursache, das Gewicht des Grundwerts, ist damit nicht behoben.

Daten: `evaluation/methodenwahl/schrittwahl/gewichte/g1/stummer-impuls.json` und `g1/einstieg-E.json`.
