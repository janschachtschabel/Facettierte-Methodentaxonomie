# Schlusszahlen der Methodenwahl (2.1.2027)

Stand main da67e185 (nach PR 221). Nur gemessen, nichts gelernt oder gewählt. Zahlen: `evaluation/methodenwahl/schrittwahl/schlusszahlen/schlusszahlen.json`,
Skripte: `scripts/methodenwahl/schrittwahl/schlusszahlen/`. In Klammern steht der 95-%-Bereich (2.000 Ziehungen, Seed 42), bei WLO-Beiträgen über
Anbieter gezogen, bei Abläufen über Abläufe.

## 325 echte Stunden (Prüffälle D2)

Alle 325 sind WLO-Beiträge von 75 Anbietern. „Verwendete Methode“ ist der Anteil der tatsächlich verwendeten Einzelmethoden, die im Plan der App
stehen. „Passt gut“ ist der Anteil der beurteilten Planmethoden mit dem höchsten Urteil (`claude-sonnet-5-5`).

| Lauf | verwendete Methode im Plan | passt gut | beurteilt |
|---|---:|---:|---:|
| bekannte Merkmale, Ablauf vorgegeben | 30,6 (25,9; 36,1) | 36,5 (34,2; 39,0) | 99,4 % |
| gelesene Merkmale (GeistBERT), Ablauf vorgegeben | 24,8 (21,1; 29,2) | 34,8 (31,8; 38,0) | 97,2 % |
| wie im Betrieb: gelesene Merkmale, Ablauf von der App gewählt | 23,1 (20,1; 26,9) | 34,6 (31,6; 37,4) | 97,3 % |

Gepaart an denselben Stunden:

| Vergleich | verwendete Methode | passt gut |
|---|---:|---:|
| gelesen gegen bekannt | −5,8 (−9,7; −1,7) | −1,8 (−4,0; 0,4) |
| Betrieb gegen bekannt | −7,5 (−11,9; −3,4) | −1,9 (−4,0; −0,2) |

Die App verliert durch das Lesen also gesichert verwendete Methoden. Bei „passt gut“ ist der Verlust klein und nur im Betrieb knapp gesichert.

Die Zeile „wie im Betrieb“ ist ohne `planeAblauf` gerechnet, also ohne die Schritte, mit denen die App eine nicht erfüllbare Anfrage lockert. 23 der 325
Stunden blieben dort ohne Plan. Mit `planeAblauf` steht die verwendete Methode bei 24,6 % im Plan, mit dem später ergänzten Planungsprofil (unten) bei
25,3 %. Die Zeilen mit vorgegebenem Ablauf betrifft das nicht.

Gegen den Stand von PR 215, gepaart, „passt gut“ aus dem gemeinsamen Urteil alter und neuer Methoden:

| Lauf | geänderte Pläne | verwendete Methode | passt gut |
|---|---:|---:|---:|
| bekannt | 163 | 0,0 (−1,2; 1,7) | +2,1 (0,9; 3,4) |
| gelesen, Ablauf vorgegeben | 127 | +1,3 (0,2; 2,4) | +1,5 (0,2; 2,4) |
| Betrieb | 110 | +1,3 (0,4; 2,3) | +1,6 (0,5; 2,6) |

## 6.863 zurückgehaltene Abläufe

Synthetische Abläufe, die nie zum Lernen oder Wählen dienten, mit bekannten Merkmalen und Text. „Kommt vor“: Planmethode steht auch im Ablauf.
„An ähnlicher Stelle“: dazu höchstens 0,34 der Stundenlänge daneben.

| Zählweise | kommt vor | an ähnlicher Stelle | passt gut | beurteilt |
|---|---:|---:|---:|---:|
| wie in den früheren Berichten | 20,5 (20,1; 20,9) | 18,9 (18,5; 19,3) | 69,6 (68,9; 70,2) | 58,6 % |
| ohne Wiederkehrrituale außerhalb der Stundenzeit | 23,2 (22,8; 23,7) | 21,6 (21,2; 22,1) | 71,9 (71,2; 72,5) | 64,0 % |

Gegen PR 215 (frühere Zählweise, gepaart): kommt vor +2,0 (1,8; 2,2), an ähnlicher Stelle +1,6 (1,5; 1,8), passt gut +1,2 (0,9; 1,5).

## 1.000 zurückgehaltene Abläufe wie im Betrieb

Zufällig gezogen aus den 6.863 (Seed 42). Die Kurzanfrage liest das ausgelieferte GeistBERT (Revision b85ef6db), geplant wird mit `planeAblauf` wie in
App und API. Kein Ablauf war im Training des Modells. Zahlen: `betrieb-zurueckgehalten.json`, Abschnitt `mit_planeAblauf`.

Die sechs Stufen ab der Primarstufe, 857 Abläufe, 856 mit Plan:

| Lauf | kommt vor | an ähnlicher Stelle | passt gut | beurteilt |
|---|---:|---:|---:|---:|
| bekannte Merkmale, Ablauf vorgegeben | 20,9 (19,8; 22,1) | 19,3 (18,2; 20,4) | 70,8 (69,0; 72,4) | 58,8 % |
| gelesene Merkmale, Ablauf vorgegeben | 19,3 (18,3; 20,5) | 17,9 (16,7; 18,9) | 70,2 (68,5; 71,9) | 55,6 % |
| wie im Betrieb | 19,4 (18,3; 20,5) | 18,0 (17,0; 19,1) | 70,0 (68,3; 71,7) | 55,0 % |
| Betrieb gegen bekannt, gepaart | −1,6 (−2,5; −0,7) | −1,3 (−2,1; −0,5) | −0,7 (−2,3; 0,8) | |

- Die App wählt in 68,2 % (65,0; 71,3) den am besten passenden Ablauf und in 92,5 % (90,8; 94,2) einen der passenden.
- Das Lesen kostet auch hier gesichert Methoden, aber weniger als an den echten Stunden (−7,5). Die Anfragen zu den Abläufen hat ein Sprachmodell
  geschrieben, auch die bekannten Merkmale stammen von dort. Das macht das Lesen wohl leichter.

**Elementarbereich**, 143 Abläufe: Im Betrieb bekommen 92 einen Ablauf und 51 nur Vorschläge für eine einzelne Phase, immer weil die Zeit nicht reicht.
39 dieser 51 dauern höchstens 10 Minuten. Methoden der App kommen in 10,0 % (7,0; 13,4) der Schritte im Ablauf vor, also seltener als in den übrigen
Stufen. Die Mindestdauern im Katalog sind auf Schulstunden zugeschnitten, und die gelernten Tabellen kennen diese Stufe noch nicht.

## Lesefehler je Merkmal

Welche Merkmale liest GeistBERT falsch, und was kostet das? „Ausgelassen“ heißt: Das Merkmal ist annotiert, der Leser nennt keinen Wert oder ist sich zu
weniger als der Hälfte sicher. „Falsch“ heißt: Er nennt einen anderen Wert. Gezählt über alle Merkmale, mit vorgegebenem Ablauf und Fach.

| | Bekannte Angaben | Richtig gelesen | Ausgelassen | Falsch gelesen |
|---|---|---|---|---|
| 1.000 zurückgehaltene Abläufe | 44.049 | 83,0 % | 11,4 % | 5,6 % |
| 325 echte Stunden | 17.356 | 67,1 % | 26,5 % | 6,4 % |

Der Leser lässt also vor allem aus. Am häufigsten fehlen an den Abläufen das Unterrichtsverfahren (229 von 569 bekannten Angaben), das Entscheidungsrecht (169 von 544) und
die Festigkeit des Ablaufs (155 von 220), an den echten Stunden die Rolle der Lehrkraft (215 von 249), das Unterrichtsverfahren (190 von 323) und die
gegenseitige Abhängigkeit (157 von 228).
Zwölf oft ausgelassene Merkmale wurden an je 20 Trainingsabläufen gegen die Kurzanfrage geprüft (Sonnet 5.5). Wörtlich genannt ist der Wert in 0 bis 4 von 20
Fällen, meist lässt er sich nur erschließen. Bei „Spiel oder Simulation“ (19 von 20) und „Ziel jenseits des Fachs“ (14 von 20) steht er gar nicht in der Anfrage.

**Warum an den echten Stunden mehr fehlt.** Leser und Maßstab beruhen auf derselben Kurzanfrage (Median 44 Wörter), nicht auf dem ganzen Beitrag. Der
Maßstab der echten Stunden führt aber mehrere Lesungen von Sonnet zusammen, darunter eine großzügige, die Werte aus dem Zusammenhang erschließt. GeistBERT
hat die neueren Merkmale nur aus einer strengeren Lesung gelernt. Die Rolle der Lehrkraft ist im Maßstab in 248 von 325 Stunden gesetzt, davon 226-mal
erschlossen, in der Trainingslesung in 37. Bei zwölf Merkmalen, die im Maßstab um mehr als 30 Punkte häufiger belegt sind als im Training, fehlen 63 % der Angaben,
bei den übrigen 20 %. An den Abläufen stammen Maßstab und Training aus derselben Lesung, dort fehlen 11,4 %. Die 26,5 % sind also zu einem Teil ein
Unterschied der Maßstäbe und kein reiner Lesefehler. Dasselbe gilt für den Abstand „bekannt gegen gelesen“ an den echten Stunden. Bei 4.000 der 4.606
ausgelassenen Angaben ist sich der Leser sicher, dass keine Angabe vorliegt; eine niedrigere Schwelle hülfe kaum.

**Was die Fehler kosten.** Ausgangspunkt ist der Lauf mit gelesenen Merkmalen und vorgegebenem Ablauf. Die Werte sind Abstände dazu in Punkten, in Klammern
die Spanne von 95 %.

| Gegen „gelesen“ | 1.000 Abläufe: Planmethode kommt vor | 325 echte Stunden: verwendete Methode im Plan |
|---|---|---|
| alle Merkmale bekannt | +1,5 (0,8; 2,2) | +6,0 (1,7; 10,2) |
| bekannt, aber nur Merkmale, die der Leser liefert | +1,5 (0,8; 2,2) | +1,7 (−1,3; 4,2) |
| dieselben bekannten Werte in der Form der Lesung | −0,4 (−0,9; 0,2) | −0,9 (−2,8; 0,9) |
| nur Ausgelassenes ergänzt | −0,4 (−0,7; −0,1) | −0,9 (−1,7; 0,4) |
| nur falsch Gelesenes berichtigt | −0,5 (−0,8; −0,1) | +1,3 (0,0; 2,6) |

- Einzelne Merkmale sind nicht die Ursache. Bei 55 Merkmalen wurde je nur das eine auf den bekannten Wert gesetzt (500 Abläufe). Kein Unterschied ist nach
  Korrektur für viele Vergleiche gesichert, der größte beträgt 0,3 Punkte.
- An den Abläufen kosten die Lesefehler nichts Messbares. Der ganze Abstand liegt in der **Form**: Bekannte Werte verlieren ihren Vorsprung, sobald sie so
  übergeben werden wie gelesene.
- An den echten Stunden kommen Merkmale hinzu, die der Leser nicht liefert (rund 4 Punkte).

**Wo die Form sich unterscheidet.** Sieben Merkmale sind als Angabe ein Feld der Anfrage und wirken in den Regeln der Methodenwahl: Ansatz, Anleitung,
Weltbezug, Repräsentation, Lernzielniveau, Vorwissen und Planungsprofil. Gelesen gehen sie nur als Wahrscheinlichkeit in die Gewichte ein. Außerdem zählt bei
bekannten Merkmalen jeder Wert, in der Form der Lesung nur der erste. An Trainingsdaten (1.113 WLO-Beiträge, 3.000 Abläufe) wurde je eines davon wie eine
Angabe übergeben, alles andere blieb in der Form der Lesung (`form-stufe0.json`):

| Zusätzlich als Angabe | WLO: verwendete Methode | Abläufe: Planmethode kommt vor |
|---|---|---|
| nur Planungsprofil | +2,1 (0,4; 3,5) | +2,1 (1,8; 2,4) |
| alle sieben | +1,5, nicht gesichert | +2,1 (gesichert) |
| jedes der sechs anderen einzeln | −0,2 bis +0,2, keines gesichert | höchstens 0,0 |
| alle bekannten Werte statt nur des ersten | +0,4, nicht gesichert | +0,4 (0,2; 0,5) |
| zum Vergleich: alle bekannten Merkmale, die der Leser liefert, als Angabe | +1,8 (0,1; 3,1) | +2,3 (1,9; 2,6) |

Der Abstand durch die Form liegt also fast ganz am **Planungsprofil**. Was daraus folgte, steht im nächsten Abschnitt.

Einschränkungen: „Passt gut“ ist an den Abläufen nur zu 55 bis 58 % beurteilt und hier nicht ausgewiesen. Die Lesungen der echten Stunden stammen vom
Entwicklungsstand des Lesers, der diese Stunden nicht gesehen hat. Daten: `lesefehler.json`.

## Planungsprofil aus der Bildungsstufe

Das Planungsprofil (Schule, Berufsschule, Hochschule, Erwachsenenbildung …) leitet die App aus der Bildungsstufe ab. Die gelernten Methodenwerte enthalten
Gewichte dafür, sie zählten aber nur, wenn das Profil ausdrücklich angegeben war. Seit dieser Änderung zählt auch das abgeleitete Profil. Eine ausdrückliche
Angabe hat Vorrang, ein nur angenommenes Profil (keine Stufe erkannt) zählt nicht. `FMT_PROFIL_AUS_STUFE=aus` stellt das alte Verhalten her.

Einmalige Kontrolle, neu gegen alt, gepaart, geplant mit `planeAblauf`. Die Regel stand vorher fest: einbauen, wenn kein Hauptmaß gesichert schlechter und
mindestens eines gesichert besser wird. Alte und neue Methoden wurden im selben Aufruf beurteilt (`claude-sonnet-5-5`).

| | geänderte Pläne | Methode trifft | passt gut | stummer Impuls |
|---|---:|---:|---:|---:|
| 1.000 zurückgehaltene Abläufe, Ablauf vorgegeben | 51 % | +1,7 (1,1; 2,3) | +2,8 (2,0; 3,7) | +1,4 (0,6; 2,3) |
| 1.000 zurückgehaltene Abläufe, Betrieb | 47 % | +1,4 (0,8; 2,0) | +2,8 (2,0; 3,6) | +1,8 (0,9; 2,7) |
| 325 echte Stunden, Ablauf vorgegeben | 55 % | +0,9 (−1,0; 2,2) | +3,6 (0,8; 5,4) | +0,6 (−0,8; 1,8) |
| 325 echte Stunden, Betrieb | 52 % | +0,6 (−1,6; 2,1) | +4,2 (1,1; 6,2) | +1,2 (0,0; 2,6) |

- „Methode trifft“ heißt an den Abläufen: Die Planmethode kommt im Ablauf vor. An den echten Stunden heißt es: Die verwendete Methode steht im Plan.
- Die Regel ist erfüllt. An den echten Stunden ist nur der Gewinn bei „passt gut“ gesichert.
- **Preis:** Der stumme Impuls nimmt zu, im Betrieb von 3,2 auf 5,0 % der Pläne an den Abläufen und von 1,5 auf 2,8 % an den echten Stunden.
- Im Elementarbereich (143 Abläufe) ändert sich kein Plan. Die gelernten Werte kennen dieses Profil nicht.
- Großformen unter den ersten drei (44 Stunden): +6,8 (−4,0; 22,7) bei vorgegebenem Ablauf und +2,3 (0,0; 7,5) im Betrieb, nicht gesichert.
- Die Tabellen der übrigen Abschnitte sind **vor** dieser Änderung gemessen. Zum Zusammenzählen eignen sich nur die gepaarten Unterschiede.

Daten: `profil-aus-stufe.json`.

## Umgang mit Lücken in der Anfrage

Eine Kurzanfrage nennt nur einen Teil der Merkmale. Geprüft ist an den 1.113 WLO-Trainingsbeiträgen, was sich gewinnen ließe und mit welchem Mittel.
Ausgangspunkt ist überall die strenge Lesung, aus der GeistBERT gelernt hat, samt abgeleitetem Planungsprofil.

**Was höchstens zu holen ist.** Eine zweite, großzügige Lesung derselben Anfragen erschließt zusätzlich Werte aus dem Zusammenhang, im Median zwölf
Merkmale. Alte und neue Methoden sind im selben Aufruf beurteilt (397 Beiträge):

| | Wirkung |
|---|---:|
| passt gut | +2,2 (1,0; 3,6) |
| verwendete Methode im Plan | +0,5, nicht gesichert |

**Merkmale, die GeistBERT nicht liest (17).**

| Fassung | verwendete Methode im Plan |
|---|---:|
| alle 17 bekannt | +1,4 (0,6; 2,3) |
| geschätzt aus den gelesenen Merkmalen, halbes Gewicht | +0,8 (0,3; 1,4) |
| häufigster Wert je Bildungsstufe | +0,5, nicht gesichert |

Der häufigste Wert erhöht außerdem den Anteil der Pläne mit stummem Impuls um 3,4 Punkte, die Schätzung um 1,0.

**Merkmale, die GeistBERT liest, die in der Anfrage aber fehlen (38).** Geschätzte Werte mit halbem Gewicht, 400 Beiträge im selben Aufruf beurteilt:

| Vergleich | passt gut | verwendete Methode im Plan |
|---|---:|---:|
| Schätzung gegen „bleibt offen“ | +0,8 (0,3; 1,4) | −1,0 (−1,9; −0,3) |
| reine Häufigkeit gegen „bleibt offen“ | +0,6 (0,0; 1,0) | −0,8 (−1,6; −0,2) |
| Schätzung gegen reine Häufigkeit | +0,3, nicht gesichert | −0,2, nicht gesichert |

Die Schätzung bringt also kaum mehr als die üblichen Häufigkeiten und entfernt den Plan von dem, was die Lehrkraft verwendet hat. Sie ist nicht
übernommen.

**Ein zweiter Plan.** Für jedes offene Merkmal entstehen zwei Pläne mit seinen beiden wahrscheinlichsten Werten; gezeigt wird das Merkmal, an dem sich
der Plan am stärksten ändert. Bei 60 % der Anfragen ändert sich überhaupt etwas, bei 21 % (235 Anfragen) sind es mindestens zwei Methoden. Verglichen
ist mit gleich vielen ausgetauschten Methoden aus der eigenen Rangfolge:

| Verwendete Methode in einem der gezeigten Pläne | alle 1.112 | 235 mit mindestens zwei Änderungen |
|---|---:|---:|
| ein Plan | 23,7 | 19,6 |
| mit heutigem „Anderen Vorschlag“ | 23,7 | 19,6 |
| jeweils nächste Methode der Rangfolge | 25,7 | 25,1 |
| zufällige Methode aus den ersten fünf | 25,9 | 25,5 |
| zwei Pläne nach offenem Merkmal | 26,0 | 26,8 |

- Dass in zwei Plänen öfter die verwendete Methode steht, liegt fast ganz an der größeren Zahl gezeigter Methoden. Gegen den Austausch aus der
  Rangfolge sind die Unterschiede nicht gesichert.
- Als eigenständiger Plan unterscheiden sich die Fassungen. Auf den 235 Anfragen verliert der Plan mit der jeweils nächsten Methode gegen den ersten
  5,5 Punkte (−8,6; −1,6) bei der verwendeten Methode. Der zweite Plan nach offenem Merkmal ist so gut wie der erste (−0,3, „passt gut“ −0,3, beides
  nicht gesichert) und gesichert besser als der Austausch (+5,2; 2,6 bis 8,3).
- Der heutige „Andere Vorschlag“ ändert nur bei 43 % der Anfragen etwas und nimmt fast nie die verwendete Methode auf. Er wählt unter annähernd
  gleichwertigen Methoden neu, danach ordnet aber der gelernte Methodenwert die Schritte meist wieder gleich.

**Zeitanteile.** Geprüft ist auch, ob die Minuten je Schritt nach den Anteilen in den Trainingsabläufen verteilt werden sollten. An den Abläufen gewinnt
die bessere der beiden Fassungen 0,2 Punkte, an den echten Stunden verliert sie 0,7 (−1,6; −0,2). Die heutigen Anteile bleiben.

**Gewichte für lückenhafte Anfragen.** Heute lernen die Methodenwerte jeden Fall vollständig und als Kopie nur mit den Kernfeldern. F1 nimmt eine dritte
Kopie mit den Lücken der strengen Lesung dazu, F2 ersetzt damit die Kopie der Kernfelder (bei den Abläufen mit zufälligen Lücken gleicher Häufigkeit). 400 Trainingsbeiträge, alle Fassungen im
selben Aufruf beurteilt, gegen den heutigen Stand:

| Fassung | passt gut | verwendete Methode im Plan |
|---|---:|---:|
| F1, strenge Lesung | −1,5 (−2,5; −0,7) | −1,7 (−3,1; −0,5) |
| F1, großzügige Lesung | −0,9 (−1,8; −0,3) | −1,2 (−2,3; 0,0) |
| F2, strenge Lesung | −1,2, nicht gesichert | −0,3, nicht gesichert |
| F2, großzügige Lesung | −2,4 (−3,4; −1,2) | +0,8, nicht gesichert |

Keine Fassung ist übernommen. Mit den schon vorhandenen Urteilen allein (30 % der Methoden beurteilt) hatte F1 noch +1,0 gezeigt: Ein Vergleich ohne
gemeinsame Beurteilung aller Fassungen führt hier in die Irre.

**Aufwand des zweiten Plans.** Je Anfrage sind im Median zehn Merkmale offen. Eine Vorauswahl von fünf Merkmalen findet in 92 % dieser Anfragen dasselbe
oder ein gleichwertiges Merkmal und braucht etwa zehn Planungsläufe, gemessen 2,6 Sekunden (Median, belegter Rechner) statt 5,1 mit allen.

**In der App.** Nachfragen, Annahmen und lückenfeste Gewichte entfallen. Der erste Plan bleibt ohne Annahme. Der Knopf „Anderen Vorschlag zeigen“
rechnet erst auf Klick einen zweiten Plan: Er behält den Ablauf, nimmt für ein offenes Merkmal einen seiner zwei häufigsten Werte an
(`data/offene-merkmale.json`, gezählt an 1.113 Trainingsbeiträgen) und zeigt den Plan, an dem sich die meisten Methoden ändern. Die Annahme steht
dabei. Gerechnet werden höchstens zehn Annahmen, ausgewählt nach ihrem Gewicht unter den ersten fünf Kandidaten je Schritt
(`packages/fmt-core/src/zweiter-plan.ts`). Ändert keine etwas, erscheinen die bisherigen gleichwertigen Fassungen. Die Messung dieser Fassung steht noch aus.

Daten: `gs-gg.json`, `luecken-5neu.json`, `luecken-d-gem.json`, `luecken-e-fair.json`, `luecken-e-aufwand.json`, `zeitanteile-4b.json`, `offene-merkmale.json`.

## Großformen

Anteil der verwendeten Großformen (Projekt, Stationenlernen …) unter den ersten drei von 89, je Beitrag gemittelt. „Vorschlag der App“ zählt die drei
angezeigten Großformen nach ihren Filtern (Rahmen, Fach, Stufe, Verneinung) und den Plan.

| Satz | Fälle | unter den ersten drei | Vorschlag der App |
|---|---:|---:|---:|
| WLO-Beiträge, bekannte Merkmale | 208 | 78,8 (74,2; 86,0) | 66,6 (61,8; 74,0) |
| Prüffälle, bekannt | 44 | 80,7 (65,6; 91,9) | 68,2 (51,8; 83,3) |
| Prüffälle, gelesen, Ablauf vorgegeben | 44 | 59,1 (46,0; 78,8) | 58,0 (44,6; 78,8) |
| Prüffälle, Betrieb | 44 | 52,3 (40,0; 71,9) | 53,4 (41,2; 72,2) |

- Gepaart gegen bekannt verliert der Rang −21,6 (−31,0; −4,2) mit gelesenen Merkmalen und −28,4 (−38,2; −11,1) im Betrieb. Beim Vorschlag der App ist
  der Verlust nicht gesichert (−10,2 und −14,8).
- Mit 44 Fällen sind die Bereiche weit.
- Die 80,3 % vom 29.12. stammen ebenfalls aus 208 Beiträgen mit Großform (so auch im Einflussbericht vom 29.12.). Die Angabe 1.674 ist die Zahl aller Beiträge.

### Woher der Verlust bei den Großformen kommt

Dieselben 44 Prüffälle, Schritt für Schritt von bekannt zu gelesen (`grossformen-zerlegung.json`), Ablauf, Stufe und Fach vorgegeben:

| Stand | unter den ersten drei | Schritt dazu |
|---|---:|---:|
| bekannt, alle Merkmale | 80,7 (65,6; 91,9) | |
| ohne Merkmale, die GeistBERT nicht liefert | 76,1 (61,1; 88,9) | −4,5 (−10,7; 0,0) |
| dazu in der Form der Lesung übergeben | 67,0 (52,2; 81,5) | −9,1 (−17,9; 0,0) |
| gelesen | 59,1 (46,0; 78,8) | −8,0 (−13,9; 0,0) |

- „Form der Lesung“ heißt: je Merkmal nur ein Wert, und nur neun Merkmale als feste Angabe, die übrigen als Verteilung.
- Kein Schritt ist einzeln klar gesichert, die ersten beiden zusammen sind es (−13,6; −22,2 bis −3,6). Ein Teil des Verlusts entsteht also, ohne dass
  ein Wert falsch gelesen wäre.
- Kein einzelnes fehlendes Merkmal trägt den Verlust: Weggelassen kostet jedes höchstens einen der 44 Fälle.
- **Gegen den 29.12.** (70,5 bekannt, 69,3 gelesen) ist der Abstand zur Hälfte gewachsen, weil „bekannt“ heute besser abschneidet: Je Fall sind im
  Mittel 57,9 Merkmale belegt, in den damals genannten Lesungen waren es 26,4. Zur anderen Hälfte liegt „gelesen“ heute niedriger. Dafür ist die
  Ursache nicht geklärt. Die andere Zählweise des Lesers ist es nicht: Mit voll gezählten Werten sind es 56,8 %. Dazwischen liegen neue Tabellen,
  Gewichte und Katalogangaben und der Wechsel vom eigenen Skript zum Code der App.
- Für das Paper gelten die heutigen Werte, weil sie den Code der App messen. Die Werte vom 29.12. sind damit nicht vergleichbar.

## Nicht neu gemessen

- **Nachbildungstest** (26.12., 458 WLO-Stunden, 3.395 Abläufe): Die WLO-Stunden gehören zu den gesperrten Testfällen für die eine Schlussmessung.
  Der Wert bleibt mit Datum stehen, die Methodenwahl hat sich seither geändert.

## Grenzen

- „Bekannt“ heißt von Sprachmodellen annotiert, nicht von Menschen geprüft. Auch „passt gut“ ist das Urteil eines Sprachmodells.
- Die 325 Stunden sind kreuzvalidiert, nicht unberührt: Gemessen wurde mit Tabellen ohne die jeweilige Falte, an denselben Stunden wurden aber Regeln
  geprüft. Die 6.863 Abläufe sind beim Lernen unberührt, wurden aber für mehrere Kontrollmessungen genutzt.
- Bei den 1.000 Abläufen wie im Betrieb sind weniger Methoden beurteilt als mit bekannten Merkmalen. „Passt gut“ gilt dort nur für den beurteilten Teil.
- „Passt gut“ lässt sich nur innerhalb derselben Messung vergleichen, nicht zwischen den echten Stunden und den Abläufen.
