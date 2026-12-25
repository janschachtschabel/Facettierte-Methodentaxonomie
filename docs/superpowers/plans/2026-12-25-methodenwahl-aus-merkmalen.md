# Methodenwahl aus Merkmalen: Messplan und Umsetzung (2026-12-25)

**Auftrag (Jan, 2026-12-25):** Die 35.000 Abläufe und die WLO-Daten nutzen, um Methoden und Großformen besser zuzuordnen.
Die Zuordnung soll über Merkmale laufen, damit sie erklärbar bleibt.

## Vor diesem Plan schon bekannt (Erkundung)

- Aus WLO gelernt, stehen die verwendeten Methoden in rund der Hälfte der Fälle unter den ersten fünf, „immer die häufigsten“ schafft 13 %.
- Aus den synthetischen Abläufen Gelerntes trägt auf WLO kaum.
- Eine Tabelle Stundenmerkmal × Methodenmerkmal ist so gut wie eine Tabelle je einzelner Methode.
- Die Rangsumme aus Ranking und Methodenwert wurde am Methoden-Gold und an WLO ausprobiert (K 5 bis 400, Gewicht 0,5 bis 3).
  Gewählt: Hauptschritte alle Kandidaten, sonst die ersten zehn, Gewicht 1. Das Methoden-Gold ist damit kein unberührter Test mehr.

## Prüfung

1. **Kreuzprüfung nach Anbieter** (5 Falten): Anteil der verwendeten Methoden unter den ersten 5/10/20, getrennt für Großformen;
   Weglassen je Merkmal. 95-%-Bereich durch Ziehen ganzer Anbieter.
2. **In der App** an zurückgehaltenen WLO-Fällen: Anteil der verwendeten Methoden im Plan.
3. **Entwicklung blind:** 100 geänderte Pläne der 300 API-Szenarien (`q`), zwei Pläne je Szenario ohne Kennzeichnung, Sonnet 5.6.
   Hier darf nachgebessert werden.
4. **Abschluss blind, einmalig:** 150 geänderte Pläne der 470 WLO-Testfälle (`p`, `f`, `w`), Stundenmerkmale von GeistBERT gelesen.

**Regel:** Eingeschaltet wird die Methodenwahl nur, wenn sie in Schritt 4 mehr Vergleiche gewinnt als verliert (Vorzeichentest p < 0,05)
und das Methoden-Gold nicht um mehr als zwei Punkte fällt. Sonst bleiben Tabelle und Messweg im Repo, und die App plant wie bisher.

## Nachtrag zur Umsetzung

- Nach der Entwicklung ordnet die Tabelle in Einstiegs-, Schluss- und Hauptschritten alle Kandidaten und in Sicherungsschritten keine; unpassende Methoden behalten ihren Platz.
- Statt einer Entwicklungsrunde gab es drei (100, 120 und 143 Fälle). Der Abschluss lief danach einmal, am Stand 173bc20.
- Nach dem Abschluss kamen aus der Code-Prüfung weitere feste Plätze dazu (Bericht, Abschnitt 4).
