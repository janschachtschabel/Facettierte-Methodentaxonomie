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

Grundlage waren 21 Vorschläge, die an Beiträgen von mindestens zwei Anbietern auffielen. Jeder wurde am Text der Methode und an 212 Qualitätsfällen gegengeprüft. Übernommen sind 16 Angaben an 12 Methoden:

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
| Vorhersage-Aufgabe | Fachbereich | Naturwissenschaft, Mathematik | auch Gesellschaft, Sprachen |
| Podcast hören | Zeitform | nur zeitversetzt | auch gemeinsam |
| Gedankenexperiment | ungeeignet für | Grundschule | keine Angabe |
| Tafelbild | Lernfunktion | Erwerb, Festigung | auch Verstehen |
| Museumsgang | Nebenhandlung | ohne Erklären | auch Erklären, Beschreiben |

Nicht übernommen wurden Vorschläge, die der Methodentext nicht stützt oder die Pläne verschlechterten. Beispiele: Brainstorming ohne Anlass eröffnete Übungsstunden zu festen Verfahren. Die Gestaltungsaufgabe als fachübergreifende Methode verdrängte Schreibaufgaben und fehlte dann in Kunst. Hier ist nicht die Angabe falsch, sondern die Regel zu streng.

Die 51 Vorschläge aus nur einem Anbieter oder nur aus der Durchsicht der Methoden sind nicht übernommen. Liste und Gründe: `h2/katalogfehler.json`, Skript: `scripts/methodenwahl/schrittwahl/gewichte/h2_berichtigen.py`.

## Lesefehler „online“ und „Distanz“

Bis zum 1. Januar galt jedes Vorkommen von „online“ oder „Distanz“ als Fernunterricht. 54 verwendete Methoden waren dadurch ausgeschlossen. Mit der Regel über Terminformen (`ONLINE_TERMIN`) sind 49 davon wieder in der Auswahl, 11 kommen in den Plan. Maß 1 steigt um 0,3 Punkte (−0,2 bis 0,8), nicht gesichert.

An 209 ungesehenen Anfragen schlug die neue Regel viermal an, davon dreimal falsch: „auf Distanz“ als Abstand, Online-Lehre als Thema, „online“ in einer Medienliste. Diese drei Formen sind jetzt allgemein ausgenommen. Die alte Regel hätte 72-mal angeschlagen.

## Allgemeine Regel statt Sonderregeln

Gemessen ist eine Fassung ohne Sonderregeln je Anlass. Stattdessen gibt es einen kleinen Abzug, wenn die Methode ein bestimmtes Material, eine Technik oder ein Produkt braucht und die Anfrage das nicht hergibt. An 1.113 Trainingsbeiträgen gegen heute:

| Maß | heute | allgemeine Regel | Unterschied |
|---|---|---|---|
| verwendete Methode im Plan | 19,3 % | 20,6 % | +1,3 (0,3 bis 2,2), gesichert |
| Methode „passt gut“ | 38,4 % | 37,8 % | −0,6 (−1,2 bis 0,3), nicht gesichert |
| Pläne mit stummem Impuls | 16,2 % | 15,3 % | −0,9 (−1,5 bis 0,0) |

Der Gewinn kommt fast ganz vom Wegfall der Sonderregeln. Der Abzug selbst ändert nur 12 Pläne. Die Regel ist noch nicht eingebaut; darüber entscheidet die Kontrollmessung.

## Grenzen

- Verwendete und gelesene Methoden stammen aus Beiträgen, die Sprachmodelle ausgewertet haben.
- Die Wirkung der berichtigten Katalogwerte ist an denselben Trainingsbeiträgen messbar, aus denen die Vorschläge stammen. Als Beleg zählt deshalb die Kontrollmessung an anderen Fällen.
