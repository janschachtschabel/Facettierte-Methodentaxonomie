# Allgemeine Regeln der Methodenwahl und der Abstand zur LLM-Bewertung

Zwei Fragen: Welche Regeln hindern passende Methoden daran, in den Plan zu kommen? Und wie groß ist der Abstand zwischen der App und einem Sprachmodell, das dieselbe Aufgabe löst? Jede Regel gilt für alle Methoden. Ausnahmen für einzelne Methoden oder Beispieltexte gibt es nicht.

## Vorgehen

Jede Fassung ändert eine Sache. Gemessen wird in zwei Stufen:

1. **Training:** 1.113 WLO-Beiträge mit Anfragetext und 3.000 zufällige Trainingsabläufe. Weiter kommt nur, was an beiden Quellen nirgends gesichert schlechter und irgendwo gesichert besser ist.
2. **Kontrolle, einmal je Fassung:** 6.863 zurückgehaltene Abläufe und 325 Prüffälle. Die Prüffälle werden dreimal geplant: mit Anfragetext und bekannten Merkmalen, mit Merkmalen vom Stundenleser GeistBERT und wie im Betrieb, wo die App auch den Ablauf selbst wählt.

Zwei Maße zählen:

- **Verwendete Methode:** Anteil der Methoden aus dem echten Beitrag, die im Plan stehen. Dieses Maß braucht kein Sprachmodell.
- **Passt gut:** Anteil der gewählten Methoden, die ein Sprachmodell blind als „passt gut zur Anfrage“ einstuft (Sonnet 5.5). Bei den Abläufen stammt das Urteil aus der Annotation je Phase.

Alle Unterschiede in Prozentpunkten, in Klammern der 95-%-Bereich aus Ziehungen über Anbieter. „Gesichert“ heißt: Der Bereich schließt 0 aus.

## Warum verwendete Methoden nie Kandidat werden

Von 1.642 verwendeten Methoden werden 223 an keinem Schritt Kandidat. 150 davon stehen in der Liste, werden aber erst nach allen anderen versucht. Die häufigsten Gründe:

| Grund | Fälle |
|---|---|
| Der Text nennt den Anlass der Methode nicht (etwa „Ideen“, „Karikatur“) | 71 |
| Die Methode gehört zu anderen Fächern | 24 |
| Die Methode dauert länger als drei Viertel der Stunde | 22 |
| Die Wissensart des Schritts fehlt bei der Methode | 19 |
| Digitale Methode, obwohl keine Technik gefragt ist | 15 |
| Die Stufe ist als ungeeignet eingetragen | 12 |

## Geprüfte Regeln

| Regel | Training | Kontrolle | Ergebnis |
|---|---|---|---|
| Andere Lernhandlung nach Wert ordnen | WLO passt gut +0,8 (0,4 bis 1,5); Abläufe Methode +0,20 (0,04 bis 0,36) | Betrieb: Methode +1,1 (0,3 bis 1,9), passt gut +0,7 (0,2 bis 1,4); zurückgehaltene Abläufe: Methode +0,2 (0,1 bis 0,3), passt gut −0,2 (−0,4 bis 0,1) | **eingebaut** |
| Ausgenommene Methoden hinter alle freien stellen | WLO passt gut +1,1 (0,7 bis 1,6) | Prüffälle passt gut +0,7 bis +0,9, gesichert; zurückgehaltene Abläufe −0,5 (−0,8 bis −0,3) | verworfen |
| Anlass auch aus den Merkmalen der Stunde lesen | WLO Methode +0,5 (0,1 bis 0,8), passt gut +0,3 (0,1 bis 0,5) | zurückgehaltene Abläufe passt gut −0,2 (−0,3 bis −0,1) | verworfen |
| Dasselbe ohne den Anlass „kreativ“ | WLO wie oben; Abläufe passt gut −0,14 (−0,24 bis −0,05) | nicht nötig | verworfen |
| Zuordnungskonflikte und Spezialmethoden nach Wert ordnen | WLO passt gut −0,4 (−0,8 bis −0,0); Abläufe −0,44 (−0,74 bis −0,16) | nicht nötig | verworfen |
| Abzug für lange Methoden senken (3,5 auf 2,5) | kein Plan ändert sich | nicht nötig | verworfen |
| Fachfremde Methoden nur in gebundenen Schritten zurückstellen | 5 Pläne ändern sich, keine Wirkung | nicht nötig | verworfen |

### Andere Lernhandlung nach Wert ordnen

Jeder Schritt verlangt Lernhandlungen, zum Beispiel Untersuchen und Beobachten. Methoden mit anderen Lernhandlungen nahmen bisher nicht an der Ordnung nach Wert teil, sondern behielten ihren Platz aus der älteren Regelordnung. Das hatte zwei Folgen:

- Stand eine unpassende Methode dort weit vorn, gewann sie, obwohl ihr Wert klein war. „Rollenskript und Gesprächsleitfaden“ kam so in Chemieversuche und passte an den Trainingsbeiträgen in keinem von 77 Fällen gut.
- Stand eine passende Methode dort weit hinten, konnte ihr hoher Wert nichts ändern.

Jetzt zählt auch für sie der Wert. Alle diese Methoden pauschal nach hinten zu stellen schadet dagegen: An 3.000 Trainingsabläufen sinkt „passt gut“ um 0,52 Punkte (0,28 bis 0,77), weil die Regel auch gute Methoden trifft. Die Lernhandlung ist also ein Hinweis und kein Ausschlussgrund.

Eine Ausnahme bleibt: Verlangt der Ablauf Zusammenarbeit, gewinnt im Hauptschritt keine Methode ohne Partner- oder Gruppenform über ihren Wert.

### Signalwörter nur am Wortanfang (Fehlerbehebung)

Situationssignale wie „kontroverses Thema“ oder „sensibles Thema“ lösen Regeln aus. Sie trafen bisher auch mitten in fremden Wörtern: „Haltung“ in „Wechselschaltung“, „sucht“ in „untersucht“, „malen“ in „normalen“, „recht“ in „senkrecht“. Jetzt zählt ein Signalwort am Wortanfang. Zusammensetzungen, die gemeint sind („Drogensucht“, „Klimapolitik“), stehen ausdrücklich im Muster.

| Signal | WLO-Beiträge vorher → nachher (1.107) | Abläufe vorher → nachher (2.749) |
|---|---|---|
| Kontroverse, Debatte | 272 → 230 | 532 → 367 |
| praktisch-motorisch | 138 → 105 | 575 → 454 |
| Theorie in Wirtschaft, Recht, Ethik | 114 → 85 | 323 → 222 |
| ästhetische Fächer | 128 → 118 | 320 → 274 |
| sensibles Thema | 38 → 23 | 32 → 18 |

Die Pläne ändern sich kaum: 1 von 1.113 und 29 von 3.000, ohne gesicherte Wirkung (Abläufe Methode −0,02, passt gut −0,04). Die Änderung behebt einen Lesefehler und ist keine gemessene Verbesserung. Eine Kontrolle an den zurückgehaltenen Fällen gab es dafür nicht.
