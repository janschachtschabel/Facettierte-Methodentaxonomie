# Warum passende Methoden ausgeschlossen werden

Auftrag: Für jede Regel prüfen, ob und warum Methoden nicht in die Auswahl kommen oder verworfen werden, und Fehler berichtigen. Die Regeln sollen allgemein bleiben, also über Merkmale laufen und nicht auf einzelne Methoden oder Beispieltexte zugeschnitten sein.

Datengrundlage sind WLO-Trainingsbeiträge, in denen die tatsächlich verwendete Methode bekannt ist. Testfälle und die 400 Prüffälle blieben gesperrt. Die Fälle hat ein Sprachmodell (Opus 5.6) gelesen, kein Mensch.

## Ergebnis der Durchsicht

Gelesen wurden 409 Fälle zu allen 35 Regeln. Ab 10 Fällen je Regel eine Stichprobe von 15, bei 3 bis 9 Fällen alle.

| Befund | Fälle | Anteil |
|---|---|---|
| Katalogwert der Methode falsch oder zu eng | 146 | 36 % |
| Merkmal der Anfrage falsch gelesen | 107 | 26 % |
| Ausschluss berechtigt | 80 | 20 % |
| Regel zu streng | 76 | 19 % |

Die Stichprobe ist nach Regeln geschichtet. Die Anteile beschreiben deshalb die gelesenen Fälle, nicht alle Ausschlüsse.

Nach Art der Regel:

| Art | berechtigte Ausschlüsse |
|---|---|
| allgemein, über Merkmale oder Katalogfelder (25 Regeln) | 25 % |
| allgemein, aber der Eingang kommt aus einer Wortliste | 7 % |
| Sonderregel für einen Anlass, etwa Theater, Karikatur oder Rechnerraum (9 Regeln) | 9 % |

Die Sonderregeln schließen fast nur zu Unrecht aus, weil ihre Themenwörter den Anlass oft nicht erkennen.

Daten: `evaluation/methodenwahl/schrittwahl/gewichte/h2/`.

## Berichtigte Katalogwerte

Grundlage waren 21 Vorschläge, die an Beiträgen von mindestens zwei Anbietern auffielen. Jeder wurde am Text der Methode und an 212 Qualitätsfällen gegengeprüft. Übernommen sind 14 Angaben an 10 Methoden. Die letzte Zeile der Tabelle kam mit dem verbesserten Lesen dazu:

| Methode | Angabe | vorher | jetzt |
|---|---|---|---|
| Erklärvideo | Anlass | Medienproduktion | keiner |
| Erklärvideo | Technik | Gerät je Person | Projektion |
| Experiment | Mindestdauer | 30 min | 20 min |
| Messreihe | Mindestdauer | 45 min | 25 min |
| Messreihe | Fachbereich | Naturwissenschaft | auch Mathematik |
| Gestaltungsaufgabe in Gruppen | Mindestdauer | 45 min | 30 min |
| Lernspiel | Voraussetzung | neues Wissen vorhanden | keine |
| Lernspiel | ungeeignet für | Sek II, Erwachsenenbildung, Hochschule | Hochschule |
| Lernspiel | Wissensart | Fakten, Verfahren | auch Konzepte |
| Schnitzeljagd | Raum | Ort im Freien | keiner |
| Kreatives Schreiben | Fachbereich | Sprachen | auch Gesellschaft |
| Podcast hören | Zeitform | nur zeitversetzt | auch gemeinsam |
| Gedankenexperiment | ungeeignet für | Grundschule | keine Angabe |
| Museumsgang | Nebenhandlung | ohne Erklären | auch Erklären, Beschreiben |
| Computersimulation | Anlass | Rechnerraum | keiner (geteilte Geräte stehen schon unter Technik) |

Nicht übernommen wurden Vorschläge, die der Methodentext nicht stützt oder die Pläne verschlechterten. Beispiele: Brainstorming ohne Anlass eröffnete Übungsstunden zu festen Verfahren. Die Gestaltungsaufgabe als fachübergreifende Methode verdrängte Schreibaufgaben und fehlte dann in Kunst. Hier ist nicht die Angabe falsch, sondern die Regel zu streng.

Zwei weitere Berichtigungen wurden nach der Kontrollmessung zurückgenommen: Vorhersage-Aufgabe auch für Gesellschaft und Sprachen, Tafelbild auch für das Verstehen. Siehe nächster Abschnitt.

Die 51 Vorschläge aus nur einem Anbieter oder nur aus der Durchsicht der Methoden sind nicht übernommen. Liste und Gründe: `h2/katalogfehler.json`, Skript: `scripts/methodenwahl/schrittwahl/gewichte/h2_berichtigen.py`.

### Wirkung

Gemessen sind zuerst alle 16 Angaben gegen den Stand davor, jeweils mit Anfragetext und gepaart.

| Datensatz | verwendete Methode im Plan | Methode „passt gut“ |
|---|---|---|
| WLO-Training, 1.113 Beiträge (zu günstig, die Korrekturen stammen daraus) | +4,9 (2,6 bis 8,3) | +4,3 (2,2 bis 7,0) |
| 325 Prüffälle, Merkmale bekannt | +4,1 (2,0 bis 6,8): 23,3 → 27,4 % | +0,7 (−0,1 bis 1,6) |
| 325 Prüffälle, Merkmale von GeistBERT gelesen | +2,6 (0,8 bis 4,9) | +0,2 (−0,8 bis 1,2) |
| 325 Prüffälle, wie im Betrieb | +1,7 (0,4 bis 3,4) | −0,4 (−1,1 bis 0,3) |
| 6.863 zurückgehaltene Abläufe | −0,10 (−0,17 bis −0,02) | +0,3 (0,1 bis 0,5) |

An den zurückgehaltenen Abläufen war das Ergebnis damit knapp gesichert schlechter. Fast das ganze Minus kam von Tafelbild (442 neue Pläne, 26 Treffer weniger) und Vorhersage-Aufgabe (49 neue Pläne, 10 Treffer weniger). Beide änderten an den Trainingsbeiträgen viele Pläne (65 und 93) ohne Gewinn (−0,1 und 0,0) und sind deshalb zurückgenommen. Den Anstoß dazu gab aber die Kontrollmessung. Die Nachmessung ohne diese beiden Angaben ist deshalb keine unabhängige Bestätigung.

Die Fassung mit den verbleibenden 14 Angaben gegen den Stand davor:

| Datensatz | verwendete Methode im Plan | Methode „passt gut“ |
|---|---|---|
| 325 Prüffälle, Merkmale bekannt | +3,6 (1,8 bis 6,2) | +1,2 (0,5 bis 2,1) |
| 325 Prüffälle, Merkmale von GeistBERT gelesen | +2,6 (0,8 bis 4,9) | +1,0 (0,4 bis 1,8) |
| 325 Prüffälle, wie im Betrieb | +1,7 (0,4 bis 3,4) | +0,6 (0,1 bis 1,2) |
| 6.863 zurückgehaltene Abläufe | 0,0 (−0,0 bis 0,1) | 0,0 (−0,1 bis 0,2) |

Sie ist nirgends gesichert schlechter und an den Prüffällen überall gesichert besser.

Der Gewinn hängt an zwei Angaben: Mindestdauer des Experiments (+3,1 Punkte) und Voraussetzung des Lernspiels (+1,3). Alle übrigen liegen einzeln zwischen −0,1 und +0,1. Ein einzelner Anbieter trägt den Gewinn nicht. In 90 von 98 Beiträgen mit Experiment fehlt die Zeitangabe. Die App plant dann 45 Minuten, und 30 Minuten Mindestdauer passten dort kaum hinein.

## Lesefehler „online“ und „Distanz“

Bis zum 1. Januar galt jedes Vorkommen von „online“ oder „Distanz“ als Fernunterricht. 54 verwendete Methoden waren dadurch ausgeschlossen. Mit der Regel über Terminformen (`ONLINE_TERMIN`) sind 49 davon wieder in der Auswahl, 11 kommen in den Plan. Maß 1 steigt um 0,3 Punkte (−0,2 bis 0,8), nicht gesichert.

An 209 ungesehenen Anfragen schlug die neue Regel viermal an, davon dreimal falsch: „auf Distanz“ als Abstand, Online-Lehre als Thema, „online“ in einer Medienliste. Diese drei Formen sind jetzt allgemein ausgenommen. Die alte Regel hätte 72-mal angeschlagen.

## Verbessertes Lesen von Geräten, Medien und Anlässen

Die erste Fassung las fünf Dinge anders: geteilte Geräte („zu zweit am Computer“), Film und Podcast als Frage nach Technik, Bildarbeit über das Material, Praxisstunden mit Wortgrenzen und „bewertet“ nur noch als Benotung. Beim ersten Messen brachte „Film“ KI-Methoden in Filmstunden. Danach galten Film, Video und Podcast nur noch als Medium zum Zeigen.

Gemessen gegen den Stand mit den 14 Katalogangaben:

| Datensatz | verwendete Methode im Plan | Methode „passt gut“ |
|---|---|---|
| WLO-Training, 1.113 Beiträge | +1,2 (0,4 bis 2,2) | +0,5 (0,1 bis 1,1) |
| 325 Prüffälle, Merkmale bekannt | +0,9 (0,0 bis 1,6) | **−0,3 (−0,6 bis −0,1)** |
| 325 Prüffälle, Merkmale von GeistBERT gelesen | +0,2 | +0,1 |
| 325 Prüffälle, wie im Betrieb | +0,2 (0,0 bis 0,6) | +0,2 (0,0 bis 0,4) |
| 6.863 zurückgehaltene Abläufe | 0,0 | **−0,10 (−0,17 bis −0,02)** |

Die Fassung ist an zwei Stellen gesichert schlechter und deshalb nicht übernommen. Der Verlust kommt von Erklärvideo, das die Filmbetrachtung verdrängt, von der Bildanalyse und von kurzen Lückenfüllern (Blitzlicht, stummer Impuls).

Übernommen sind nur die geteilten Geräte mit der Computersimulation, die Wortgrenzen bei Praxisstunden und „bewertet“ als Benotung. Die Computersimulation trug am Training fast den ganzen Gewinn (+0,9, gesichert). Medien als Technikfrage und Bildarbeit über das Material sind wieder heraus. Diese Auswahl hat die Kontrollmessung mit angestoßen. Eine spätere Messung an denselben Fällen ist deshalb keine unabhängige Bestätigung.

Die übernommene Fassung, gemessen gegen den Stand mit den 14 Katalogangaben und gegen den Stand vor allen Änderungen dieses Berichts:

| Datensatz | verwendete Methode, gegen 14 Angaben | „passt gut“, gegen 14 Angaben | verwendete Methode, gegen vorher | „passt gut“, gegen vorher |
|---|---|---|---|---|
| WLO-Training, 1.113 Beiträge (zu günstig) | +0,9 (0,2 bis 1,8) | +0,4 (0,1 bis 1,0) | +5,8 (3,4 bis 9,4) | +5,3 (3,3 bis 8,0) |
| 325 Prüffälle, Merkmale bekannt | +0,9 (0,0 bis 1,8) | −0,07 (−0,27 bis 0,00) | +4,5 (2,1 bis 7,4) | +1,1 (0,4 bis 2,0) |
| 325 Prüffälle, Merkmale von GeistBERT gelesen | 0,0 (−0,6 bis 0,5) | +0,07 (−0,16 bis 0,32) | +2,6 (0,4 bis 5,3) | +1,1 (0,3 bis 2,0) |
| 325 Prüffälle, wie im Betrieb | +0,2 (0,0 bis 0,6) | +0,15 (0,00 bis 0,38) | +1,9 (0,4 bis 3,9) | +0,7 (0,2 bis 1,4) |
| 6.863 zurückgehaltene Abläufe | 0,0 (−0,0 bis 0,0) | −0,01 (−0,06 bis 0,03) | 0,0 (−0,0 bis 0,1) | +0,03 (−0,11 bis 0,18) |

Sie ist nirgends gesichert schlechter. Bei den Prüffällen mit bekannten Merkmalen liegt „passt gut“ gegen die 14 Angaben aber genau an der Grenze. Der stumme Impuls steht an den zurückgehaltenen Abläufen in 15,9 statt 15,6 % der Pläne, ein kleiner, gesicherter Nachteil.

Daten: `h2/kontrolle-L2.json`, `h2/kontrolle-L3.json`.

## Allgemeine Regel statt Sonderregeln

Gemessen ist eine Fassung ohne Sonderregeln je Anlass. Stattdessen gibt es einen kleinen Abzug, wenn die Methode ein bestimmtes Material, eine Technik oder ein Produkt braucht und die Anfrage das nicht hergibt. An 1.113 Trainingsbeiträgen gegen heute:

| Maß | heute | allgemeine Regel | Unterschied |
|---|---|---|---|
| verwendete Methode im Plan | 19,3 % | 20,6 % | +1,3 (0,3 bis 2,2), gesichert |
| Methode „passt gut“ | 38,4 % | 37,8 % | −0,6 (−1,2 bis 0,3), nicht gesichert |
| Pläne mit stummem Impuls | 16,2 % | 15,3 % | −0,9 (−1,5 bis 0,0) |

Der Gewinn kommt fast ganz vom Wegfall der Sonderregeln. Der Abzug selbst ändert nur 12 Pläne. Zusammen mit den berichtigten Katalogwerten bleibt das Bild gleich: +1,3 bei der verwendeten Methode, −0,3 bei „passt gut“ (nicht gesichert).

Die Regel ist nicht eingebaut. Fast alle neuen Fehlbesetzungen kommen von Methoden ohne besonderen Bedarf, vor allem vom Brainstorming: 58-mal neu im Plan, davon 10-mal passend und 26-mal unpassend. Eine zweite Fassung, die auch unpassendes Material oder Produkt abzieht, ergab dieselben Pläne. Ein Abzug unterhalb der Sperre reicht gegen die hohe Wertung nicht aus.

## Grenzen

- Verwendete und gelesene Methoden stammen aus Beiträgen, die Sprachmodelle ausgewertet haben.
- Die Wirkung der berichtigten Katalogwerte ist an denselben Trainingsbeiträgen messbar, aus denen die Vorschläge stammen. Als Beleg zählt deshalb die Kontrollmessung an anderen Fällen.
