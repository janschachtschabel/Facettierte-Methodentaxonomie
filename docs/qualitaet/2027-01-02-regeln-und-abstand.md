# Allgemeine Regeln der Methodenwahl und der Abstand zur LLM-Bewertung

Zwei Fragen: Welche Regeln hindern passende Methoden daran, in den Plan zu kommen? Und wie groß ist der Abstand zwischen der App und einem Sprachmodell, das dieselbe Aufgabe löst? Jede Regel gilt für alle Methoden. Ausnahmen für einzelne Methoden oder Beispieltexte gibt es nicht.

## Ergebnis in Kürze

- **Abstand:** An 200 Trainingsbeiträgen stuft das Urteilsmodell 40 % der Methoden der App als „passt gut“ ein, bei einer Auswahl durch Opus 5.6 sind es 74 %. Zwei Urteilsmodelle bestätigen nur den Teil, der durch die Reihenfolge der Kandidaten entsteht, rund 19 Punkte.
- **Ursache:** Bessere Gewichte holen je Schritt höchstens 6 bis 8 Punkte auf, und im ganzen Plan blieb davon nichts übrig. Auch neu gelernte Gewichte mit Vorzeichenregel und ein Ausgleich auf die Häufigkeiten der Praxis halfen nicht. Ohne den Wortlaut trifft auch Opus die verwendete Methode nicht öfter als die App.
- **Obergrenze:** Dasselbe Modell bestätigt sein „passt gut“ beim zweiten Mal nur zu 83 %. Ein Ziel von 90 % lässt sich mit diesem Maß kaum nachweisen.
- **Eingebaut** sind vier allgemeine Regeln und zwei Fehlerbehebungen. Jede Regel nennt Eigenschaften von Methoden oder Schritten, keine nennt eine einzelne Methode:
  1. Methoden mit anderer Lernhandlung ordnen sich nach ihrem Wert ein.
  2. Reflexionsschritte nehmen Methoden, deren Gegenstand das eigene Lernen ist.
  3. Eine zweite Darbietung der Lehrkraft ist nicht mehr gesperrt.
  4. Abschlussmethoden passen in die ganze Schlussphase, nicht nur an den letzten Schritt.
  5. Signalwörter gelten nur am Wortanfang (Fehlerbehebung).
  6. Hinweise zu Hörbeeinträchtigung, Unterstützter Kommunikation und sensiblen Themen wirken jetzt (Fehlerbehebung).
- **Wirkung aller Regeln zusammen:** An den 1.113 WLO-Trainingsbeiträgen steigt die verwendete Methode um 0,6 und „passt gut“ um 0,8 Punkte, an 3.000 Trainingsabläufen die Methode um 1,8 und „passt gut“ um 1,4 Punkte, alles gesichert. Der Abstand zur Auswahl durch Opus schrumpft dadurch nur um gut einen Punkt. Die größeren Schritte lagen davor in berichtigten Katalogangaben ([Ausschlussgründe](2027-01-01-ausschlussgruende.md)).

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

## Wie groß ist der Abstand zur LLM-Auswahl, und woher kommt er?

Gemessen an 200 WLO-Trainingsbeiträgen von 43 Anbietern mit 831 Schritten. Opus 5.6 wählte für dieselben Schritte wie die App Methoden aus, jede Stufe mit etwas mehr Freiheit. Sonnet 5.5 beurteilte alle Vorschläge eines Schritts gemischt und ohne Angabe der Herkunft. Bereiche: 95 %, 2.000 Ziehungen nach Anbieter.

| Auswahl | „passt gut“ | gegen die App | gut oder mit Anpassung | verwendete Methode im Plan | verschiedene Methoden |
|---|---|---|---|---|---|
| App | 40,0 % | | 83,9 % | 27,2 % | 112 |
| Opus aus den freien Kandidaten der App | 62,3 % | +22,4 (16,8; 27,4) | 97,1 % | 33,1 % | 150 |
| Opus aus dem ganzen Katalog | 73,9 % | +33,9 (30,0; 38,3) | 98,7 % | 42,2 % | 163 |
| Opus aus dem ganzen Katalog, nur mit Merkmalen statt Text | 60,2 % | +20,2 (15,6; 25,4) | 95,3 % | 24,1 % | 149 |

Der Abstand von 34 Punkten zerfällt in zwei Teile:

- **Ordnung, rund 22 Punkte:** Die passende Methode war Kandidat, stand aber nicht vorn.
- **Ausschluss, rund 12 Punkte:** Die passende Methode war nach den Regeln kein freier Kandidat.

Quer dazu liegt, was Opus nur aus dem Wortlaut wissen kann: ohne Text verliert es 14 Punkte. Mit Merkmalen allein trifft Opus die verwendete Methode nicht öfter als die App (24,1 gegen 27,2 %).

| „passt gut“ je Rolle | Schritte | App | aus den Kandidaten | ganzer Katalog |
|---|---|---|---|---|
| Einstieg | 259 | 52,9 % | 76,1 % | 79,2 % |
| Hauptschritt | 386 | 32,1 % | 58,8 % | 68,9 % |
| Sicherung | 183 | 37,2 % | 49,7 % | 76,5 % |

Im Einstieg und im Hauptschritt liegt es vor allem an der Ordnung, in der Sicherung vor allem am Ausschluss.

In 222 Schritten passte die Wahl aus den Kandidaten gut und die der App nicht. Die bessere Methode stand dort im Mittel (Median) auf Rang 5. Den Vorsprung der App-Methode trug fast allein der Stundenwert, also Merkmale der ganzen Stunde (+2,04 von +2,18). Der Schrittwert sprach schon für die bessere Methode (−0,16). Das ist ein Hinweis und noch kein Beleg: Der Stundenwert streut am stärksten und trägt deshalb auch richtige Siege.

Die Hauptarbeitsform der Stunde kommt in den Hauptschritten der App so oft vor wie bei den verwendeten Methoden (61 gegen 59 %). Die App verfehlt also nicht die Tätigkeit der Stunde.

Frühere Messungen nannten 89,7 % für Opus gegen 52,3 % für die App. Dort war die Hälfte der Fälle künstlich. Der Abstand ist mit 37 und 34 Punkten ähnlich, das Niveau bei echten Beiträgen niedriger.

### Führt der Stundenwert in die Irre?

Nein. Gegenprobe an denselben Schritten, Vorsprung der App-Methode im Mittel:

| Gruppe | Schritte | Stundenwert | Phasenwert | Schrittwert | Grundwert |
|---|---|---|---|---|---|
| Opus passt gut, App nicht | 222 | +2,04 | +0,24 | −0,16 | +0,06 |
| App passt gut, Opus nicht | 56 | +3,24 | +0,37 | −0,02 | +0,24 |
| App trifft die verwendete Methode, gegen den nächsten Kandidaten | 82 | +1,07 | +0,04 | −0,02 | +0,17 |

Der Stundenwert ist überall der größte Teil, auch wo die App richtig liegt. Dort ist sein Vorsprung sogar größer. Ohne diese Gegenprobe wäre der Schluss „Stundenwert dämpfen“ naheliegend und falsch gewesen.

### Sollten Merkmale des Schritts stärker zählen?

Geschätzt ist je Rolle, wie stark Schrittmerkmale im Verhältnis zu Stundenmerkmalen zählen müssten (bedingtes Logit über die freien Kandidaten, Falten nach Anbieter). Heute ist das Verhältnis 1.

| Rolle | Ziel „passt gut“ | Ziel verwendete Methode, WLO | Ziel Methode im Ablauf |
|---|---|---|---|
| Einstieg | 1,05 (0,44; 1,70) | −0,59 (−1,67; 0,34) | 0,61 (0,43; 0,78) |
| Hauptschritt | 1,07 (0,04; 2,04) | −0,59 (−1,11; −0,06) | 1,03 (0,77; 1,24) |
| Sicherung | 3,51 (2,10; 5,06) | −0,18 (−1,42; 2,13) | 1,51 (1,17; 1,89) |

Nur in der Sicherung zeigen zwei Ziele gesichert in dieselbe Richtung, und das dritte widerspricht nicht gesichert. Im Hauptschritt und im Einstieg schließt ein anderes Gewicht die Lücke nicht.

### Welche Regeln schließen zu viel aus?

In 201 Schritten passte die Wahl aus dem ganzen Katalog gut und war kein freier Kandidat der App. Ob eine Regel zu streng ist, zeigt erst die Gegenzahl: wie oft zufällig gezogene Methoden gut passen, die dieselbe Regel ausschließt.

| Regel | gute Methode ausgeschlossen (Schritte) | Ausgeschlossene passen gut | freie Kandidaten passen gut |
|---|---|---|---|
| Wissensart, Sicherung | 51 | 10 % (2 von 20) | 30 % (18 von 60) |
| Wissensart, Hauptschritt | 19 | 0 % (0 von 40) | 5 % (3 von 60) |
| Lernfunktion | 22 | 2 % (1 von 60) | |
| zweite Darbietung der Lehrkraft, Hauptschritt | 5 | 20 % (8 von 41) | 5 % |
| fremdes Fach | 2 | 3 % (2 von 60) | |
| Stufe ungeeignet | 3 | 3 % (2 von 60) | |

- **Lernfunktion, Stufe und fremdes Fach bestätigen sich.** Was sie ausschließen, passt fast nie.
- **Wissensart** ist im Ganzen richtig, hat aber eine Lücke: Zwölf Haupt- und Sicherungsschritte der Ketten haben die Lernfunktion Metakognition, nur einer davon lässt metakognitive Methoden zu. Blitzlicht oder Zielscheibe sind dort gesperrt.
- **Schon verwendete Methoden** passen zu 38 % gut (17 von 45). Das belegt keine zu strenge Regel: Sie sind die bestbewerteten der Stunde, und das Urteil sieht die Wiederholung im Plan nicht.

### Wie verlässlich ist das LLM-Urteil selbst?

| Zweites Urteil | Paare | Übereinstimmung | κ dreistufig | κ „passt gut“ |
|---|---|---|---|---|
| Opus 5.6 | 300 | 67 % | 0,41 | 0,45 |
| Sonnet 5.5, wiederholt | 200 | 70 % | 0,48 | 0,51 |

Die Übereinstimmung ist mittelmäßig, auch wenn dasselbe Modell zweimal urteilt. Ein Teil davon liegt am Aufbau: Das zweite Urteil sah je Schritt weniger Vergleichsmethoden und fiel milder aus.

| „passt gut“ an denselben Paaren | App | aus den Kandidaten | ganzer Katalog | ganzer Katalog, nur Merkmale |
|---|---|---|---|---|
| Urteil Sonnet 5.5 | 40 % | 60 % | 68 % | 55 % |
| Urteil Opus 5.6 | 49 % | 68 % | 65 % | 65 % |

- **Belastbar ist der Abstand durch die Ordnung**, rund 19 Punkte in beiden Urteilen.
- **Nicht belastbar sind der Abstand durch den Ausschluss und der Vorteil des Textes.** Opus sieht beide nicht.
- **Kurze Methoden** (Mindestdauer bis 10 Minuten) bekommen öfter „passt gut“: 44 gegen 28 % bei der App, 78 gegen 62 % bei Opus. Das kann eine Vorliebe des Urteils sein.

### Was bringt ein besseres Gewicht höchstens?

Zwei Modelle lernten an Urteilen, die passende Methode unter den freien Kandidaten zu wählen (400 Trainingsbeiträge, 1.501 Schritte, fünf Falten nach Anbieter). Sie dienen nur als Messgerät.

| Auswahl | „passt gut“ | gegen die App | trifft die verwendete Methode |
|---|---|---|---|
| App | 40,4 % | | 10,8 % |
| additiv, jedes Merkmal zählt für sich | 46,6 % | +6,5 (3,9; 10,0) | 10,5 % |
| mit Wechselwirkungen | 48,0 % | +8,1 (4,3; 13,9) | 7,2 % |

Bessere Gewichte schließen also etwa ein Drittel des Abstands durch die Ordnung. Wechselwirkungen bringen kaum mehr und entfernen die Wahl von der Praxis. Der Rest verlangt etwas, das ein Modell über den Merkmalen nicht lernt: den Wortlaut der Anfrage oder Wissen über Methoden, das nicht im Katalog steht. Welcher Anteil überwiegt, ist nicht gemessen.

### Praxis und Vielfaltsregeln

In 57,5 % der 3.000 Trainingsabläufe kommt dieselbe Methode in zwei Phasen vor, meist Sozialformen und Rahmen wie Partnerarbeit, Fallstudie oder Exit-Ticket. Die App wiederholt in höchstens 0,2 % der Pläne. Zwei verschiedene Darbietungen der Lehrkraft stehen in 8,8 % der Abläufe und 0,7 % der WLO-Beiträge, in der App in 0,7 und 0,2 %.

### Obergrenze des Maßes

Was Sonnet zuerst mit „passt gut“ beurteilt, bestätigt es beim zweiten Mal zu 82,8 % (87 Paare), Opus zu 77,2 % (145 Paare). Umgekehrt werden rund 30 % der zuerst nicht guten Paare beim zweiten Mal gut. 90 % „passt gut“ sind mit einem einzelnen Urteil deshalb kaum erreichbar, auch nicht für einen sehr guten Plan. Fehlerfreier wäre das Maß erst mit mehreren Urteilen je Paar oder mit Urteilen von Lehrkräften.

### Verworfen: Schrittmerkmale drei- bis fünfmal so stark

Das additive Modell legte nahe, die gelernten Schrittmerkmale fünfmal so stark und den Phasenwert viel schwächer zu zählen. Im ganzen Plan hält das nicht (Differenz in Punkten):

| Fassung | WLO verwendete Methode | WLO „passt gut“ | Abläufe Methode | Abläufe „passt gut“ | stummer Impuls, WLO |
|---|---|---|---|---|---|
| Schritt ×5 | −3,0 (−4,1; −2,0) | −2,0 (−3,0; −1,2) | +0,3 (0,02; 0,6) | +0,8 (0,3; 1,4) | +4,2 |
| Schritt ×5, Phasenwert schwach | −2,7 (−3,7; −1,6) | −2,2 (−3,4; −1,1) | −0,1 n. s. | +0,4 n. s. | +5,7 |
| Schritt ×3, Phasenwert schwach | −0,7 (−1,8; 0,5) | −0,8 (−1,5; −0,2) | +0,1 n. s. | +0,1 n. s. | +2,8 |

Neu in die Pläne kamen Methoden, die zum Namen des Schritts passen, aber nicht zur Stunde: Lückentext (9 % passen gut) und Versuchsplanung (8 %). Heraus fielen Experimente (95 %). **Ein Gewinn bei der Wahl je Schritt sagt den Gewinn im ganzen Plan nicht voraus.** Gemessen werden muss immer der ganze Plan.

### Messfehler: getrennt nachbeurteilte Methoden

Auffällig war, dass in jedem Versuch die neu hereinkommenden Methoden seltener „passt gut“ bekamen als die herausfallenden. Die neuen wurden bis dahin in einem eigenen Aufruf beurteilt, ohne die alte Methode daneben. Gegenprobe: 149 geänderte Schritte, alte und neue Methode gemischt im selben Aufruf.

| Versuch | Schritte | getrennt: alt → neu | gemeinsam: alt → neu |
|---|---|---|---|
| Reflexionsregel | 49 | 36,7 → 14,3 % | 34,7 → 32,7 % |
| Textnähe, Gewicht 1 | 50 | 38,0 → 40,0 % | 34,0 → 38,0 % |
| Schrittmerkmale ×5 | 50 | 42,0 → 32,0 % | 44,0 → 26,0 % |

Bei der Reflexionsregel ist der Fehler belegt (Abstand −20,6; −38,8 bis −4,1). Dort standen fast nur Reflexionsmethoden zusammen, und unter lauter ähnlichen Methoden urteilt das Modell strenger. Die Ablehnung der stärkeren Schrittmerkmale bestätigt sich dagegen. Ab hier werden alte und neue Methode gemeinsam beurteilt, und der Bericht nennt beide Zahlen. Die zurückgehaltenen Abläufe trifft der Fehler nicht, dort wurde nichts nachbeurteilt.

Der zweite mögliche Fehler liegt nicht vor: Alle an WLO gelernten Tabellen sind in der Stufe 0 nach Anbieter gefaltet. Regeln und Schwellen sind aber an denselben Trainingsbeiträgen ausgewählt, das begünstigt den Ausgangsstand leicht.

### Textnähe beim Ordnen

Die App berechnet, wie sehr die Beschreibung einer Methode den Themenwörtern der Anfrage ähnelt. Beim Ordnen nach Wert zählt das bisher nicht. Als Zuschlag bringt es an WLO nichts: Gewicht 1 ergibt +0,30 (−0,11; 0,80) bei der verwendeten Methode, Gewicht 4 verliert bei „passt gut“ 1,9 Punkte (−2,8; −1,1). Auch an den 3.000 Abläufen gewinnt Gewicht 1 nichts gesichert (Methode +0,12; −0,04 bis 0,28). Verworfen. Gemeinsame Wörter ersetzen das Verstehen des Textes nicht.

## Eingebaut: Reflexion und zweite Darbietung

**Reflexionsregel.** Ein Schritt mit der Lernfunktion Metakognition nimmt auch Methoden, deren Gegenstand das eigene Lernen ist, gleich welche Wissensart die Stunde hat. Das folgt aus der Bedeutung des Schritts und nennt keine Methode. Anlass war, dass 31 von 51 guten Methoden, die in der Sicherung an der Wissensart scheiterten, genau diesen Fall betrafen. `FMT_REFLEXION_METAKOGNITIV=aus` stellt den Stand davor her.

**Zweite Darbietung.** Eine zweite Darbietung der Lehrkraft verliert 1,5 statt 3,5 Punkte. Ab 3 Punkten war sie von der ersten Wahl ausgeschlossen, jetzt tritt sie wieder mit an. Beim Ordnen nach Wert zählen Abzüge unter 3 bisher nicht, die 1,5 Punkte wirken dort also nicht als Preis. Die Wirkung der Regel ist das Aufheben der Sperre, nicht der kleinere Abzug (siehe „Preis statt Sperre“). `FMT_DOPPELTE_INSTRUKTION=3.5` stellt den Stand davor her.

Training (Stufe 0), Differenz in Punkten:

| Regel | WLO verwendete Methode | WLO „passt gut“, gemeinsam beurteilt | Abläufe Methode | Abläufe „passt gut“ |
|---|---|---|---|---|
| Reflexion | +0,30 (0,07; 0,68) | +0,26 (−0,15; 0,62) | +0,01 n. s. | +0,01 n. s. |
| zweite Darbietung | +0,18 (0,00; 0,34) | +0,21 (0,02; 0,44) | +0,10 (0,03; 0,16) | +0,18 (0,08; 0,29) |

Kontrolle an zurückgehaltenen Fällen:

| Fälle | Regel | verwendete Methode | „passt gut“ |
|---|---|---|---|
| 325 Prüffälle, bekannte Merkmale | Reflexion | 0,0 (−0,9; 1,2) | +0,44 (0,00; 0,93) |
| | zweite Darbietung | +0,21 (0,0; 0,96) | +0,47 (0,13; 0,94) |
| | **beide** | +0,21 (−0,7; 1,8) | **+0,91 (0,29; 1,61)** |
| 325 Prüffälle, gelesene Merkmale, Ablauf vorgegeben | beide | +0,64 (0,0; 1,47) | +0,48 (−0,03; 0,97) |
| 325 Prüffälle, wie im Betrieb | beide | +0,43 (0,0; 1,05) | +0,38 (−0,22; 0,87) |
| 6.863 Abläufe (Methode im Ablauf) | Reflexion | +0,03 (−0,01; 0,06) | −0,02 (−0,09; 0,05) |
| | zweite Darbietung | +0,08 (0,04; 0,12) | +0,15 (0,08; 0,23) |
| | **beide** | **+0,10 (0,05; 0,16)** | **+0,14 (0,03; 0,24)** |

- Zusammen sind beide Regeln nirgends gesichert schlechter und an bekannten Merkmalen und den Abläufen gesichert besser. Den gesicherten Gewinn trägt die zweite Darbietung. Die Reflexionsregel ist für sich allein in der Kontrolle nicht gesichert besser.
- Wie im Betrieb zeigt die Richtung nach oben, gesichert ist es dort nicht.
- Pläne mit zwei Darbietungen der Lehrkraft: 0,4 → 3,4 %. In den Abläufen sind es 8,8 %, in den WLO-Beiträgen 0,7 %.
- Der stumme Impuls bleibt gleich, die Vielfalt sinkt von 240 auf 237 verschiedene Methoden.
- Dasselbe gemeinsame Urteil ergab für die Reflexionsregel einmal +0,65 und einmal +0,44. Welche anderen Methoden im selben Aufruf stehen, verschiebt das Ergebnis also um etwa 0,2 Punkte.

## Preis statt Sperre

**Befund.** Die App kennt Abzüge (Anlass, Stellung im Ablauf, Methodenfamilie, Vielfalt, Lerngruppe, zweite Darbietung). Sie wirkten bisher nur als Schwelle. Ab 3 Punkten scheidet eine Methode aus der ersten Wahl aus. Darunter zählt der Abzug beim Ordnen nach Wert gar nicht, weil dort nur der Wert verglichen wird. Ein Abzug von 2,9 kostete also nichts, einer von 3,0 alles.

**Regel.** Zwei allgemeine Schalter, beide im Standard aus, prüfen die Alternative:

- `FMT_ABZUG_IM_WERT` zieht jeden Abzug mal diesem Faktor vom Wert ab.
- `FMT_PREIS_STATT_SPERRE=an` lässt nur noch sperren, was eine Methode unmöglich oder unzulässig macht: Sicherheit, Teilhabe, Technik, Stufe, Zeit, Fach, ein fehlender Gegenstand (Karikatur, Theaterszene) oder eine schon verwendete Methode. Was nur eine Arbeitsweise nennt (kreativ, Kontroverse, Debatte), kostet seinen Abzug und schließt nicht mehr aus. Dasselbe gilt für Stellung im Ablauf, Methodenfamilie und Darbietung.

Keine der beiden Regeln nennt eine einzelne Methode. Der Grundsatz lautet: **Gesperrt wird nur, was unmöglich oder unzulässig ist. Über alles andere entscheidet der Wert.**

**Training (Stufe 0),** Differenz in Punkten gegen den Stand ohne Schalter:

| Fassung | WLO verwendete Methode | WLO „passt gut“, gemeinsam beurteilt | Abläufe Methode | Abläufe „passt gut“ |
|---|---|---|---|---|
| Abzug im Wert × 1 | −0,37 (−0,75; 0,24) | | | |
| Abzug im Wert × 0,5 | −0,24 (−0,63; 0,20) | +0,02 (−0,18; 0,28) | **−0,17 (−0,28; −0,07)** | **−0,28 (−0,47; −0,09)** |
| Abzug × 0,5, alle Anlässe frei | +0,24 (−0,21; 0,74) | +0,28 (0,06; 0,55) | nicht gerechnet | nicht gerechnet |
| Abzug × 0,5, nur Arbeitsweisen frei | 0,00 (−0,40; 0,55) | +0,10 (−0,14; 0,40) | +0,55 (0,37; 0,75) | +0,11 (−0,15; 0,37) |
| **kein Abzug, nur Arbeitsweisen frei** | **+0,37 (0,08; 0,74)** | −0,09 (−0,29; 0,18) | **+1,31 (1,07; 1,54)** | **+0,36 (0,02; 0,70)** |

- **Abzüge im Wert schaden.** Je kleiner der Abzug, desto besser. Der Wert enthält schon, ob eine Methode zu Stunde und Schritt passt. Ein Abzug nach fester Regel bestraft dasselbe ein zweites Mal.
- **Gewonnen wird durch das Aufheben der Sperren.**
- Die Fassung mit allen Anlässen frei wurde trotz des besseren Urteils nicht weiterverfolgt. Sie brachte Theater- und Karikaturmethoden in Stunden ohne Theaterszene oder Karikatur. Der schnelle Rollenwechsel kam 27-mal in den Plan und passte zweimal.

**Woher der Gewinn kommt.** Für jede Methode, die neu in einen Plan kam, wurde festgehalten, welche Sperre sie vorher ausschloss (3.000 Abläufe, Fassung ohne Abzug):

| aufgehobene Sperre | neue Methoden | davon im Ablauf | Anteil am Maß (Punkte) |
|---|---|---|---|
| Stellung im Ablauf | 283 | 239 | +1,63 |
| Arbeitsweise (kreativ, Kontroverse, Debatte) | 288 | 11 | +0,07 |
| Diskurs in der Praxis, Bewegung, Familie, Benotung, zweite Darbietung | 72 | 7 | +0,04 |
| keine, Folge anderer Änderungen | 163 | 12 | +0,08 |
| verdrängte Treffer | | −77 | etwa −0,5 |

- **Der Gewinn stammt fast allein vom Exit-Ticket.** Es kam 285-mal neu in den Plan, nie an die letzte Stelle, 109-mal an die vorletzte.
- **Ein Teil davon ist ein Zählfehler.** Das Maß fragte nur, ob eine Methode im Ablauf vorkommt. Zählt auch die Stellung (Abweichung höchstens ein Drittel der Stunde), sinkt der Gewinn von +1,31 auf +0,94 (0,73; 1,15). Er verschwindet also nicht.
- **Der Rest spiegelt vor allem eine Gewohnheit der erzeugten Abläufe.** 72 % von ihnen enthalten ein Exit-Ticket (2.155 von 3.000), zur Hälfte nicht als letzte Phase. An den WLO-Beiträgen kam es nur sechsmal neu in den Plan und passte kein Mal gut.
- **Die freigegebenen Arbeitsweisen bringen vor allem Brainstorming** (227-mal). Im Ablauf kommt es in 5 % dieser Fälle vor, „passt gut“ gilt für 30 %, an WLO für 16 %.

**Entscheidung: verworfen,** obwohl die Fassung nach den vorher festgelegten Zahlen in die Kontrolle durfte. Sie hätte viele unpassende Brainstormings in die Pläne gebracht, und ein Testfall des Repos sprach dagegen: Eine Bewegungsmethode stand in einer Stunde zur Deckungsbeitragsrechnung. Die Kontrolle wurde vor ihrem Ende abgebrochen, Kontrollzahlen gibt es dafür nicht. Weiterverfolgt wird nur der Teil, der den Gewinn trägt (nächster Abschnitt).

## Schlussphase statt letzter Schritt

**Befund.** Fünf Methoden sind Abschlussmethoden, darunter Exit-Ticket und One-Minute-Paper. Die App erlaubte sie nur am allerletzten Schritt. Viele Abläufe enden aber mit zwei Schritten nach der Hauptarbeit, zum Beispiel Auswertung und Reflexion. In den Trainingsabläufen steht das Exit-Ticket zu 53 % in der letzten und zu 28 % in der vorletzten Phase.

**Regel.** Eine Abschlussmethode passt in die ganze Schlussphase, also in alle Schritte nach dem letzten Hauptschritt. Davor bleibt sie gesperrt. `FMT_SCHLUSSPHASE=aus` stellt den Stand davor her.

**Training (Stufe 0):**

| Quelle | geänderte Pläne | Methode | Methode an passender Stelle | „passt gut“ |
|---|---|---|---|---|
| WLO (1.113) | 6 | 0,00 | | −0,04 (−0,16; 0,05) |
| Abläufe (3.000) | 284 | +1,53 (1,34; 1,73) | **+1,19 (1,02; 1,36)** | **+1,36 (1,15; 1,56)** |

Neu in die Pläne kommen Exit-Ticket (281), Selbstevaluation (10) und Lerntagebuch (3). Heraus fallen vor allem Abrufquiz (102) und Vorführung mit Rückmeldung (91). An den WLO-Beiträgen ändert sich fast nichts. 
**Kontrolle:**

| Fälle | geänderte Pläne | Methode | Methode an passender Stelle | „passt gut“ |
|---|---|---|---|---|
| 6.863 zurückgehaltene Abläufe | 702 | +1,59 (1,46; 1,72) | **+1,19 (1,07; 1,30)** | **+1,40 (1,26; 1,54)** |
| 325 Prüffälle, bekannte Merkmale | 0 | 0 | | 0 |
| 325 Prüffälle, gelesene Merkmale | 0 | 0 | | 0 |
| 325 Prüffälle, wie im Betrieb | 0 | 0 | | 0 |

Der stumme Impuls bleibt gleich, die Zahl verschiedener Methoden steigt von 237 auf 238. Die Regel ist damit nirgends gesichert schlechter und an den Abläufen gesichert besser.

**Warum sich kein Prüffall ändert.** Das war auffällig und wurde nachgeprüft. Der Schalter kam an, zehn bekannte Änderungen ließen sich mit demselben Programm wiederholen. Die Regel wirkt fast nur in zwei Ablaufmustern, der direkten Instruktion (170 von 225 Plänen) und der vollständigen Handlung (107 von 174). Die 325 Prüffälle sind alle WLO-Beiträge, und dort kommen diese Muster kaum vor. An echten Beiträgen dieser Art ist die Regel also nicht bestätigt, sondern nur ohne Wirkung.

**Einschränkung.** Die Abläufe hat ein Sprachmodell geschrieben, und 72 % davon enthalten ein Exit-Ticket. Ein Teil des Gewinns kann diese Vorliebe abbilden.

### Nebenbefund: drei Anlässe ohne Wirkung

Sieben Methoden sind als unpassend eingetragen, wenn Lernende Unterstützte Kommunikation nutzen (4), wenn sie schlecht hören (2) oder wenn das Thema sensibel ist (1). Den drei Anlässen fehlte im Vokabular das Gewicht, die Einträge wirkten also nicht. Sie haben jetzt das übliche Gewicht von 3,2 und sperren. Das ist eine Fehlerbehebung zur Teilhabe und keine gemessene Verbesserung: In den Messdaten kommen diese Anlässe kaum vor. Ein Test prüft ab jetzt, dass jeder Anlass wirkt, den eine Methode als unpassend nennt.

## Merkmalsgewichte mit Vorzeichenregel

**Befund.** Jedes der 99 Elementmerkmale hat zwei gelernte Gewichte: eines für Passung zwischen Anfrage und Methode, eines für Widerspruch. Der Bedeutung nach müsste Passung den Wert erhöhen und Widerspruch ihn senken. Bei rund drei Vierteln der Merkmale (71 bis 76 je Falte) hat mindestens eines der beiden Gewichte das umgekehrte Vorzeichen.

**Versuch.** Die Gewichte wurden neu gelernt, mit der Vorgabe Passung mindestens 0 und Widerspruch höchstens 0. Danach stimmen alle Vorzeichen. Dafür fallen 52 bis 54 Merkmale ganz auf 0, es wirken also nur noch 45 bis 47.

| Quelle | geänderte Pläne | Methode | „passt gut“ | stummer Impuls |
|---|---|---|---|---|
| WLO (1.113) | 359 | +0,49 (−0,31; 1,56) | −0,05 (−0,50; 0,49), gemeinsam beurteilt | −0,36 n. s. |
| Abläufe (3.000) | 745 | +0,03 (−0,17; 0,24) | −0,23 (−0,58; 0,13) | −1,63 (−2,10; −1,13) |

**Entscheidung: nicht eingebaut.** Weder die Methode noch das Urteil werden gesichert besser, und gut die Hälfte der Merkmale hätte keine Wirkung mehr. Eine Kontrolle gab es deshalb nicht.

**Was daraus folgt.** Rund ein Drittel der Pläne an WLO und ein Viertel an den Abläufen ändern sich, ohne dass sich die Güte messbar bewegt. Viele Methoden sind für eine Stunde also nach diesen Maßen gleichwertig. Ein einzelnes Merkmalsgewicht darf man deshalb nicht als Beleg lesen, dass dieses Merkmal für oder gegen eine Methode spricht: Merkmale hängen zusammen, und ein Gewicht kann ein anderes ausgleichen.

## Gesamtwirkung aller Regeln

Verglichen sind der Stand vor und nach allen eingebauten Regeln, nicht die Summe der einzelnen Messungen.

| Quelle | geänderte Pläne | Methode | „passt gut“ |
|---|---|---|---|
| WLO-Trainingsbeiträge (1.113) | 418 | +0,55 (0,09; 1,14) | +0,81 (0,31; 1,35) |
| Trainingsabläufe (3.000) | 1.190 | +1,82 (1,56; 2,07), an passender Stelle +1,51 (1,26; 1,74) | +1,35 (0,94; 1,76) |

Der stumme Impuls bleibt gleich. An den Abläufen sinkt die Zahl verschiedener Methoden von 215 auf 209, an WLO bleibt sie bei 182.

**Abstand zur Auswahl durch Opus** an den 200 Beiträgen von oben. 75 Pläne haben sich geändert. Für sie wurden die alte und die neue Wahl der App und beide Auswahlen von Opus gemeinsam neu beurteilt, für die übrigen gelten die Urteile von oben:

| „passt gut“ | App vorher | App jetzt | Opus aus den Kandidaten | Opus aus dem ganzen Katalog |
|---|---|---|---|---|
| nur die 75 geänderten Beiträge | 27,3 % | 30,1 % | 41,7 % | 44,0 % |
| alle 200 Beiträge | 37,2 % | 38,3 % | 55,0 % | 62,5 % |

- Die App gewinnt +1,1 Punkte (0,0; 2,2). Der Abstand zur Auswahl aus den Kandidaten sinkt von 17,8 auf 16,7 Punkte, der zum ganzen Katalog von 25,3 auf 24,2.
- **Die Höhe der Werte hängt am Aufbau des Urteils.** Dieselben Vorschläge von Opus bekommen hier weniger „passt gut“ als oben, weil jetzt alle Methoden eines Beitrags in einem Aufruf stehen und nicht nur die eines Schritts. Vergleichbar sind deshalb nur Abstände aus demselben Urteil, keine Prozentwerte aus verschiedenen Messungen.

Allgemeine Regeln über die vorhandenen Merkmale sind damit weitgehend ausgereizt. Der Rest des Abstands liegt in dem, was nur im Wortlaut der Anfrage steht, und in Wissen über Methoden, das der Katalog nicht enthält. Diese Deutung stützt sich auf die Modelle über den Merkmalen und auf die Auswahl ohne Text, ein direkter Nachweis ist sie nicht.

## Spur: Welche Eigenschaften wählt die App zu selten?

Geprüft wurden 210 Werte aus dem Katalog, zum Beispiel Sozialform, Dauer oder Rückmeldung, an den 200 Beiträgen von oben. Gesucht waren Werte, die drei Proben bestehen: Die App wählt sie gesichert anders oft als Opus aus denselben Kandidaten, das Urteil über die Wahlen der App zeigt in die passende Richtung, und die verwendeten Methoden in allen 1.113 WLO-Beiträgen bestätigen es. Für die vielen Vergleiche ist berichtigt (Benjamini-Hochberg, q = 0,10), die dritte Probe ausgenommen.

**Ein Wert besteht alle drei: Methoden, die einen Schreibplatz brauchen.**

| | App | Opus aus den Kandidaten | verwendete Methoden |
|---|---|---|---|
| Anteil an den 200 Beiträgen | 21,6 % | 26,1 % | |
| Anteil an allen 1.113 Beiträgen | 25,8 % | | 35,5 % |

Wählt die App eine solche Methode, passt sie öfter gut (47,6 gegen 35,7 %). Der Schreibplatz ist vermutlich nur ein Stellvertreter für Phasen, in denen Lernende schriftlich arbeiten: Opus wählt dort Einzelarbeit, Gruppenarbeit und Versuchsplanung, die App vor allem Abrufquiz und Lern-Bingo. Auch Rückmeldung unter Lernenden kommt in der App seltener vor als in den Beiträgen (30,9 gegen 46,7 %), besteht aber nicht alle Proben.

### Verworfen: Eigenschaften auf die Häufigkeit der Praxis bringen

Die naheliegende allgemeine Regel zur Spur: Jede Methode bekommt einen Zuschlag oder Abzug, je nachdem, ob ihre Eigenschaften in den verwendeten Methoden häufiger oder seltener vorkommen als in der Wahl der App. Gelernt wurde das ohne Urteile, über 231 bis 237 Katalogwerte und getrennt nach Anbietern.

| Stärke (Streuung des Zuschlags) | WLO verwendete Methode | WLO stummer Impuls | Abläufe Methode an passender Stelle | Abläufe „passt gut“ |
|---|---|---|---|---|
| 0,25 Punkte | +0,43 (−0,16; 0,78) | +1,71 (0,82; 2,39) | −0,25 (−0,44; −0,07) | −0,66 (−0,97; −0,34) |
| 0,5 Punkte | +0,67 (−0,27; 1,32) | +4,31 (2,49; 5,78) | −0,65 (−0,90; −0,39) | −1,17 (−1,62; −0,72) |

An WLO wird nichts gesichert besser, an den Abläufen beide Fassungen gesichert schlechter. Der Anteil der Methoden mit Schreibplatz steigt kaum (25,8 auf 26,7 %, in den Beiträgen 35,5 %). Dass die App eine Eigenschaft zu selten wählt, sagt also nicht, in welcher Stunde sie fehlt. Ein Ausgleich der Häufigkeiten hilft nicht.

## Grenzen

- **Urteil und Vergleich aus einem Haus.** Sonnet 5.5 beurteilt, Opus 5.6 wählt. Beide stammen von Anthropic und können dieselben Vorlieben haben. Unabhängig davon ist nur das Maß „verwendete Methode“.
- **Kein Urteil von Lehrkräften.** „Passt gut“ ist eine Einstufung durch ein Sprachmodell. Eine Stichprobe von 50 bis 100 Stunden mit menschlichem Urteil fehlt.
- **Die verwendete Methode ist nicht die einzig richtige.** Ein Beitrag zeigt eine Möglichkeit unter vielen. Das Maß taugt für Vergleiche zwischen Fassungen, nicht als Trefferquote.
- **Abläufe sind von einem Sprachmodell geschrieben.** Sie zeigen, wie ein Modell Unterricht beschreibt, und nicht unmittelbar die Praxis.
- **Viele Vergleiche.** Bei jeder Regel wurden mehrere Maße an mehreren Quellen geprüft, ohne Korrektur für die Anzahl. Ein einzelner knapp gesicherter Wert kann Zufall sein. Deshalb zählt nur, was im Training und in der Kontrolle in dieselbe Richtung zeigt.
- **Die 325 Prüffälle sind nicht unberührt.** An ihnen wurden schon frühere Fassungen kontrolliert.
