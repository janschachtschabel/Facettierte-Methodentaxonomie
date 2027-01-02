# Zeitregeln der Methodenwahl

Eine Methode hat im Katalog eine Mindestdauer. Dauert sie länger als erlaubt, schlägt die App sie an diesem Schritt nicht vor. Zwei Regeln sperren:

- **Schrittzeit:** Die Mindestdauer darf ein Vielfaches der Schrittzeit nicht überschreiten, bisher das 1,5-Fache.
- **Restliche Stundenzeit:** Die Methode muss in die verbleibende Stunde passen.

Ohne Zeitangabe rechnet die App mit 45 Minuten.

## Ergebnis

Neu darf eine Methode bis zum Doppelten der Schrittzeit dauern. Im Hauptschritt sperrt nur noch die restliche Stundenzeit. Keine Methode läuft unter ihrer Mindestdauer, und der Plan wird nicht länger als die Stunde.

Alle Fassungen bekommen den Anfragetext. Gepaart gegen die bisherige Regel, in Klammern der 95-%-Bereich. Angaben in Prozent und Prozentpunkten.

| Satz und Maß | bisher | **Faktor 2, Hauptschritt frei** | Faktor 2,5, Hauptschritt frei |
|---|---|---|---|
| WLO-Stunden (1.375), verwendete Methode im Plan | 18,9 | **+1,4 (0,6; 2,0)** | +2,5 (1,0; 4,8) |
| Prüffälle (325), verwendete Methode im Plan | 21,2 | **+1,3 (0,0; 2,9)** | +1,3 |
| Zurückgehaltene Abläufe (6.863), Methode im Ablauf | 17,3 | **+0,3 (0,2; 0,4)** | +0,2 (0,1; 0,4) |
| Zurückgehaltene Abläufe, „passt gut“ | 66,7 | **+0,8 (0,5; 1,1)** | +0,8 (0,5; 1,1) |
| Passung zur Anfrage (300 Fälle), „passt gut“ je Schritt | 52,3 | **+1,1 (−0,2; 2,3)** | +1,1 (−0,1; 2,2) |
| Stummer Impuls, Anteil der WLO-Pläne | 19,9 | **+0,4 (−1,1; 1,4)** | +5,5 (1,5; 10,4) |
| Verschiedene Methoden, zurückgehaltene Abläufe | 256 | **244** | 246 |
| Rechenzeit je Plan, Median | 237 ms | **254 ms** | 258 ms |

**Entscheidung:** Faktor 2. Er ist in keinem Treffermaß gesichert schlechter und an WLO und den zurückgehaltenen Abläufen gesichert besser. Faktor 2,5 findet an WLO mehr verwendete Methoden, schlägt aber gesichert häufiger den stummen Impuls vor.

**Preis:** Die Vielfalt sinkt leicht, und ein Plan braucht im Median 17 Millisekunden länger.

## Warum verwendete Methoden fehlen

Auszählung an 1.113 WLO-Trainingsbeiträgen, je verwendete Einzelmethode, mit der bisherigen Regel:

| Stand im Plan | Methoden |
|---|---|
| kein Kandidat | 463 |
| frei, aber eine andere gewählt | 455 |
| im Plan | 257 |
| durch die restliche Stundenzeit gesperrt | 180 |
| durch eine andere Regel gesperrt | 109 |
| nur durch die Schrittzeit gesperrt | 95 |
| kein passender Schritt | 62 |

- 152 der 180 Sperren durch die Stundenzeit fallen in Beiträge ohne Zeitangabe, dort gelten die angenommenen 45 Minuten.
- Am häufigsten trifft die Stundenzeit das Experiment (73).

## Standardzeit ohne Zeitangabe

Nennt die Anfrage keine Zeit, nimmt die App die übliche Länge eines Termins im Bildungsbereich an und weist das im Plan aus.

| Bildungsbereich | Annahme |
|---|---|
| Primarstufe, Sekundarstufe I und II | 45 Minuten |
| Berufliche Bildung, Hochschule, Erwachsenenbildung | 90 Minuten |
| nicht bekannt | 45 Minuten |

Die 90 Minuten entsprechen einer Doppelstunde. Die Werte sind gesetzt, nicht aus den Daten gelernt. An den 325 Fällen wie im Betrieb (siehe unten) ändert die Standardzeit 3 % der Pläne: verwendete Methode im Plan +0,2 (0,0; 0,7), „passt gut“ 0,0 (−0,9; 0,7).

**Berichtigung (2.1.2027):** In der folgenden Messung waren die Stufen der Abläufe vertauscht. Unter „Berufliche Bildung“ standen Abläufe der Sekundarstufe II,
unter „Hochschule“ solche der Sekundarstufe I, unter „Erwachsenenbildung“ solche der Hochschule, und die App bekam die falsche Stufe genannt. Die Tabelle belegt
die 90 Minuten deshalb nicht. Die Messung wird mit richtigen Stufen wiederholt. Nicht betroffen sind die 325 echten Stunden und die 45 Minuten für die Schule.

Je Bildungsbereich gemessen an Trainingsabläufen, aus deren Text die Zeit entfernt wurde, gegen 45 Minuten für alle:

| Bildungsbereich | Fälle | Verwendete Methode im Plan | „passt gut“ | Pläne mit stummem Impuls |
|---|---|---|---|---|
| Berufliche Bildung | 263 | +1,0 (−0,7; 2,6) | −0,3 (−2,2; 1,7) | +4,6 (0,4; 8,7) |
| Hochschule | 278 | +1,9 (0,4; 3,5) | −1,5 (−3,6; 0,6) | +4,7 (1,4; 8,3) |
| Erwachsenenbildung | 300 | +2,1 (0,8; 3,5) | −1,2 (−2,7; 0,3) | −1,0 (nicht gesichert) |

Die Schulstufen bleiben unverändert. Die Pläne enthalten 0,2 bis 0,4 Methoden mehr. Je Planmethode gerechnet ist der Gewinn nur in der Erwachsenenbildung gesichert. In echten WLO-Beiträgen ohne Zeitangabe kommen diese Bereiche kaum vor (35 von 843).

## Gegenprobe wie im Betrieb

Merkmale von GeistBERT gelesen, Ablauf von der App selbst gewählt, 325 Fälle von 75 Anbietern, gepaart, 2.000 Ziehungen über Anbieter.

| | Verwendete Methode im Plan | „passt gut“ | Pläne mit stummem Impuls |
|---|---|---|---|
| bisherige Zeitregel | 16,1 % | 29,6 % | 11,7 % |
| neue Zeitregel | 16,5 % | 31,1 % | 14,2 % |
| Unterschied | +0,4 (−0,8; 1,7) | +1,5 (−0,2; 2,8) | |

Die neue Zeitregel ist damit nicht gesichert schlechter. Mit bekannten Merkmalen steigt „passt gut“ an denselben Fällen gesichert um 1,3 Punkte (0,1; 2,0). Der stumme Impuls kommt häufiger vor. Zahlen: `evaluation/methodenwahl/schrittwahl/lesen-gegen-bekannt/`.

## Lesefehler „online“

Die Textregeln für Raum und Raum-Zeit-Modus lasen jedes „online“ und jedes „Distanz“ als Fernunterricht, auch in „Online-Quiz“, „online recherchieren“ oder „Distanz laufen“. An 1.113 WLO-Trainingsbeiträgen griff die Regel für den Raum-Zeit-Modus 70-mal. Von 25 gelesenen Fällen waren 2 wirklich Fernunterricht, 2 boten ihn wahlweise an, 21 waren Unterricht vor Ort. Dadurch schieden 54 verwendete Methoden aus, 33 davon nur aus diesem Grund.

Jetzt zählt nur die Form des Termins, etwa „Online-Seminar“, „findet online statt“, „per Videokonferenz“ oder „Distanzunterricht“. Auch „zu Hause am Rechner“ zählt als Fernunterricht, eine Hausaufgabe oder ein Rückblick nicht. Ein wahlweises Angebot („auch online“, „in Präsenz oder online“) schränkt die Auswahl nicht ein. Die Wirkung auf die Pläne ist noch nicht gemessen.

## Woher der Verlust bei der Erkennung kommt

Mit den bekannten Merkmalen liegt Maß 1 an 325 Prüffällen um 4,3 Punkte höher als mit den Merkmalen, die der Leser liefern kann. Zerlegt:

| Ursache | Anteil |
|---|---|
| Merkmale, die der Leser nicht liefert | +2,4 (0,5 bis 4,5), gesichert |
| andere Form der Übergabe | +1,9 (−0,6 bis 3,4) |
| nur ein Wert je Merkmal | 0,0 (−1,2 bis 1,1) |

Gibt man der App zu den gelesenen Merkmalen die fehlenden richtig dazu, steigt Maß 1 nur um 0,4 Punkte (−2,5 bis 2,3). Das ist die Obergrenze für ein Nachtraining mit weiteren Merkmalen. Den größten Beitrag hat „Eigener Ablauf“. Dieses Merkmal ist zu 83 % gleich belegt und wurde aus der ganzen Stunde samt Methoden gelesen. Ein direktes Verraten der Methode zeigt sich nicht, ganz auszuschließen ist es nicht. „Bekannt“ heißt hier: von einem Sprachmodell aus der vollständigen Stunde gelesen, nicht von Lehrkräften angegeben.

## Geprüft und verworfen

Gewählt wurde an 926 WLO-Trainingsbeiträgen und 2.000 Trainingsabläufen, getrennt von den Messdaten.

| Variante | Verwendete Methode, WLO-Training | Grund |
|---|---|---|
| Mindestdauern auf das 10. Perzentil der Phasenminuten senken | +7,7 (4,3; 14,6) | „passt gut“ an Trainingsabläufen gesichert schlechter (−1,5; −2,7 bis −0,2) |
| Hauptphase um ein Viertel verlängern | −0,2 | „passt gut“ gesichert schlechter |
| Hauptphase um die Hälfte verlängern | 0,0 | kein Gewinn |
| Stundenzeit nur sperren, wenn eine Zeit genannt ist | −0,3 (−1,6; 0,4) | kein Gewinn |

Die Hauptphase ist in der App schon länger als in den Abläufen: Der längste Hauptschritt nimmt im Median 38 % der Stunde ein, die längste Phase der Trainingsabläufe 22 %.

## Grenzen

- Die Phasenminuten der Abläufe sind künstlich erzeugt. Sie taugen zum Vergleich, nicht als Beleg für echte Dauern.
- Bei 87 von 139 häufig verwendeten Methoden liegt die Mindestdauer im Katalog über dem 10. Perzentil dieser Minuten. Ob die Katalogwerte zu hoch sind, lässt sich damit nicht entscheiden.
- „Passt gut“ beurteilt ein Sprachmodell, keine Lehrkraft.

Zahlen: `evaluation/methodenwahl/schrittwahl/gewichte/`. Zurück zur alten Regel: `FMT_SCHRITT_FAKTOR=1.5 FMT_HAUPTSCHRITT_FREI=aus`.
