# G, Gewichte und Schwellen der Methodenwahl bei bekannten Merkmalen (1.1.2027)

Grundlage: App mit Schrittwerten M1, gemessen mit Text der Anfrage (Hauptzahl; ohne Text nur zum Anschluss).
Daten nur aus dem Training: offene WLO-Beiträge in den fünf Anbieterfalten (falten-a2, Werte je Falte ohne die Fälle der
Falte), ohne D2 und ohne die WLO-Fälle aus L3, Sperrliste vor dem Einlesen; Trainingsabläufe (nicht die 3.000 Lehrfälle der
Schrittwerte und nicht die 2.000 der Mischungswahl). Merkmale aus der Sonnet-Lesung (nicht vom Stundenleser). Zwei Zielgrößen
getrennt: „verwendet“ und „passt gut“. Reihenfolge nach E: erst G5-Zeit, dann G1 bis G4, übriges G5, G6.

## G5-Zeit (zuerst)

E zeigt: 130 der 316 fehlenden, tatsächlich verwendeten Methoden sperrt eine Regel, vor allem die Schrittzeit
(dauerMin > Schrittzeit × 1,5) und die Stundenzeit (dauerMin > Zeit der Stunde).

a) Mindestdauern. Trainingsabläufe mit Minuten je Phase (Datensatz v2.0, phasen/train): je verwendete Einzelmethode die
   Minuten der Phase, in der sie steht; streng nur Phasen mit genau einer verwendeten Methode, dazu alle Phasen (dann ist die
   Phase eine obere Schranke der Methode). WLO: Dauer der Stunde (dauer3) als obere Schranke je Einsatz. Je Methode mit
   mindestens 10 Einsätzen: Anteil der Einsätze unter dauerMin, 10. und 25. Perzentil. Liste der Methoden, deren dauerMin
   nachweislich zu hoch ist: Anteil unter dauerMin mindestens 25 % in den strengen Phasen, Bereich (Bootstrap über Abläufe)
   über 10 %. Nur aggregierte Zahlen ins Repo. Vorbehalt: Die Minuten der Trainingsabläufe sind erzeugt, nicht beobachtet.
b) Zeitaufteilung. Trainingsabläufe mit bekannter Dauer: Anteil der längsten Phase an der Stunde gegen den Anteil des
   längsten Hauptschritts im App-Plan (zeitMin = Dauer des Ablaufs), Median und Quartile.
c) Sperre gerechtfertigt? Je Schritt des App-Plans die durch Schrittzeit oder Stundenzeit gesperrten Kandidaten gegen freie
   Kandidaten am selben Schritt im selben Wertzehntel: Anteil „verwendet“ (Methode im Ablauf/Beitrag, Lernfunktion passt)
   und, wo geurteilt, „passt gut“ (Phasenurteil 2 bei passender Lernfunktion). Getrennt: Dauer bekannt, Dauer unbekannt
   (45 Minuten). Gerechtfertigt nur, wenn die gesperrten gesichert schlechter sind (Bootstrap nach Anbieter bzw. Ablauf).
   Unter 200 Urteilen je Regel: bis zu 300 Paare von Sonnet 5.5 blind nachbeurteilen.
d) Varianten, Wahl nur im Training (2.000 Trainingsabläufe, Seed 43, und die WLO-Trainingsbeiträge in ihren Falten):
   Schrittfaktor 1,5 / 2 / 2,5; Hauptschritt bekommt mehr Anteil nach b); dauerMin nach a) (10. Perzentil) für die Liste;
   Sperre am Hauptschritt nur, wenn die Methode nicht in die Stunde passt. Wahl nach Maß 4 (Training) und Maß 1 (WLO-Training),
   Nebenbedingung „passt gut“ nicht gesichert schlechter. Höchstens zwei Fassungen in die einmalige Messung (WLO, D2,
   zurückgehaltene, L3, App-Eingänge, Vielfalt, stummer Impuls, Rechenzeit), mit M1 und Text als Grundlage; gleiche
   Entscheidungsregel wie bisher. Sicherheitsregeln (Warnungen, Ausschlüsse, Raum, Technik bei ausdrücklichem „keine
   Technik“) bleiben.

## G1 bis G4, übriges G5, G6

Wie im Auftrag vom 1.1.2027 (Koordinator): G1 konditionales Logit über die freien Kandidaten je Schritt mit getrennten
Koeffizienten für Grundgewicht, Stundenwert aus Methodenfeldern, Elementteil, Phasenwert und Zeilen (M1), Bootstrap nach
Anbieter; G2 Faktor je Stundenmerkmal (L2 um 1, Benjamini-Hochberg 5 %); G3 Merkmal × Rolle (Likelihood-Quotient); G4 Eichung
nach Wertabstand erster/zweiter Kandidat in zehn Klassen; G5 übrige Schwellen und Regeln einzeln (Nachbarwerte); G6 eine
Fassung aus gesicherten Befunden, geschachtelte Falten nach Anbieter, vor der Messung hier festgehalten. Der Plan für G1 bis G4
wird vor der ersten Rechnung hier ergänzt.

## Ergebnis G5-Zeit a bis d (1.1.2027, Kern 1af99eba mit lokalem Messpatch, M1 mit Text)

Nur Trainingsdaten: 2.000 Trainingsabläufe (Seed 43), WLO-Trainingsbeiträge (Pool 926 für d, 1.113 für die Zählung).
Dateien hier: g5-zeit-a.json, g5-zeit-zaehlung.json, g5-zeit-bc.json, g5-zeit-c-wlo-bekannt.json, g5-zeit-c-wlo-unbekannt.json,
a-d-*.json (sieben Varianten), a-dk-*.json (Kombinationen), a-dz-*.json (Stundensperre nur bei genannter Zeit, „sz“).
Lehrdaten der Trainingsabläufe Teil 1 bis 3 noch mit Kern 41dae0db, Teil 4 und alle d-Läufe mit 1af99eba.

- Zählung: von den verwendeten Einzelmethoden der WLO-Beiträge scheitern 95 nur an der Schrittzeit, 180 an der restlichen
  Stundenzeit, davon 152 in Beiträgen ohne Zeitangabe (die App nimmt 45 Minuten an); 257 im Plan, 455 frei und nicht gewählt.
- b: längste echte Phase im Median 22 % der Stunde, längster Hauptschritt der App 38 %; mehr Hauptanteil nicht begründet.
- c: Trainingsabläufe: gesperrte Kandidaten gesichert schlechter als freie im selben Wertzehntel (passt gut Schrittzeit −19,2,
  Stundenzeit −13,0 Punkte). WLO: nicht schlechter, bei angenommenen 45 Minuten besser; „sz“ bringt dennoch keinen Gewinn
  (Maß 1 WLO −0,3, Bereich −1,6 bis 0,4).
- d, gewählt für die einmalige Messung: Schrittfaktor 2 mit Hauptschritt-Sperre nur bei „passt nicht in die Stunde“ (sf2+sh)
  und dasselbe mit Faktor 2,5 (sf2.5+sh). Ausgeschieden: Hauptanteil 1,25/1,5 (passt gut gesichert schlechter bzw. ohne Gewinn),
  dauerMin = 10. Perzentil (passt gut Training gesichert schlechter, −1,5), sz.
