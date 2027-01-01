# Warum andere Methoden gewinnen, und das Gewicht des Phasenwerts

Frage: Eine passende Methode ist in der Auswahl, trotzdem gewinnt eine andere. Woran liegt das, und lässt es sich allgemein berichtigen?

Der Wert einer Methode an einem Schritt setzt sich zusammen aus dem Stundenwert (alle Merkmale der Anfrage, gewichtet), dem Elementteil, dem Phasenwert (wie häufig die Methode in dieser Unterrichtsphase vorkommt) und gelernten Gewichten zwischen Schritt und Methode.

## Was den Vorsprung trägt

Zerlegt sind die Werte an 1.113 WLO-Trainingsbeiträgen.

- **Unpassende Sieger:** In 85 Schritten gewann eine Methode, die als unpassend beurteilt ist, obwohl eine gut passende frei war. Vom mittleren Abstand (0,75) kommen 0,73 aus dem Phasenwert. Diese Methoden gewinnen, weil sie in der Phase allgemein häufig sind, nicht weil sie zur Anfrage passen.
- **Brainstorming** ist ein anderer Fall. Es gewinnt in 64 von 951 Schritten, in denen es frei ist, und zwar über den Stundenwert. Den tragen „kein Vorlauf nötig“ (+0,61) und die Abfolge der Phasen (+0,37). Material und Produkt tragen zusammen unter 0,1.

## Was nicht hilft

Merkmale wie „kein Vorlauf nötig“ sind in fast allen Anfragen gleich belegt. Geprüft ist, ob sie deshalb zu viel zählen. Dazu wurde jedes Merkmal gegen seinen Mittelwert gerechnet.

| Variante | verwendete Methode im Plan | Methode „passt gut“ |
|---|---|---|
| alle Stundenmerkmale zentriert | −6,6 (−8,5 bis −4,3) | nicht beurteilt |
| nur fast konstante Merkmale zentriert | −1,8 (−3,0 bis −0,7) | nicht beurteilt |
| Elementteil zentriert | +0,4 (−0,5 bis 1,0) | −1,1 (−2,5 bis −0,2) |
| Material und Produkt doppelt gewichtet | −0,1 | +0,3, nicht gesichert |

Die Merkmale haben also nicht zu viel Gewicht. Sie wirken wie ein Grundwert je Methode, und der passt.

## Phasenwert halbieren

Die Stufe ist allein an den Trainingsbeiträgen gewählt, gegen das volle Gewicht:

| Gewicht | geänderte Pläne | verwendete Methode im Plan | Methode „passt gut“ | Pläne mit stummem Impuls |
|---|---|---|---|---|
| 0,25 | 459 | 0,0 (−0,7 bis 0,8) | +1,2 (−0,2 bis 2,4) | +1,9 |
| **0,5** | 295 | +0,2 (−0,3 bis 0,6) | **+1,3 (0,1 bis 2,4)** | +1,2 (0,3 bis 2,0) |
| 0,75 | 129 | +0,3 (0,0 bis 0,7) | +0,2 (−0,4 bis 0,8) | +0,8 |

In zwei zufälligen Hälften der 174 Anbieter ist „passt gut“ bei 0,5 beide Male positiv (+1,5 und +1,1), je Hälfte aber nicht gesichert. Ganz ohne Phasenwert wird die Wahl schlechter.

Ein guter Teil des Gewinns kommt von der Vorhersage-Aufgabe: 65-mal neu im Plan, 51-mal gut passend, bei 30 Anbietern, fast nur in Chemie und Physik. Ohne diese Fälle bleiben +0,8 (−0,5 bis 1,7), nicht gesichert.

Danach folgte eine einmalige Kontrolle an anderen Fällen:

| Datensatz | verwendete Methode im Plan | Methode „passt gut“ | Pläne mit stummem Impuls |
|---|---|---|---|
| 6.863 zurückgehaltene Abläufe | **+0,16 (0,02 bis 0,31)** | −0,02 (−0,31 bis 0,28) | 15,9 → 16,8 % |
| 325 Prüffälle, Merkmale bekannt | −0,2 (−1,2 bis 0,9) | +0,4 (−0,2 bis 1,2) | 20,3 → 21,5 % |
| 325 Prüffälle, Merkmale von GeistBERT gelesen | −0,4 (−1,7 bis 0,8) | **+0,9 (0,2 bis 1,4)** | 14,5 → 16,6 % |
| 325 Prüffälle, wie im Betrieb | −0,2 (−1,7 bis 1,3) | +1,1 (−0,0 bis 1,9) | 12,6 → 14,5 % |

Fett heißt gesichert besser. Gesichert schlechter ist keines der beiden Maße. Das halbe Gewicht ist deshalb Standard (`FMT_PHASENWERT_FAKTOR`, 1 stellt das volle Gewicht her).

## Grenzen

- Der stumme Impuls steht überall in 1 bis 2 Prozentpunkten mehr Plänen. Das ist ein Nachteil, denn er ist oft nur ein Lückenfüller.
- Der Gewinn ist klein. An den Prüffällen sinkt die verwendete Methode leicht, nicht gesichert.
- „Passt gut“ beruht auf Urteilen eines Sprachmodells (Sonnet 5.5), nicht auf Menschen. An den zurückgehaltenen Abläufen liegt es für etwa die Hälfte der Methoden im Plan vor.

Daten: `evaluation/methodenwahl/schrittwahl/gewichte/h3/` und `gewichte/g4/phasenwert.json`.
