# Nachbildungstest: Messplan (25.12.2026, vor der Rechnung festgelegt)

Frage von Jan: Können Systematik und App vorhandene Abläufe (WLO und synthetische) grob nachbilden, und wo hakt es?

## Zwei Fragen, getrennt beantwortet
1. **Ausdrückbar:** Gibt es im Katalog eine Kette und Methoden, die den Ablauf abbilden?
2. **Auffindbar:** Plant die App aus der Kurzanfrage des Ablaufs etwas, das ihm grob entspricht?

## Daten
- **WLO:** 470 echte Stundenverläufe (Sätze w, p, f). Anfrage und Ablauf stehen im Repo, passende Ketten in `evaluation/kettenfix/ketten-gold.jsonl`.
  Funktion und Katalogmethode je Phase ordnet Sonnet 5.6 zu, ohne den App-Plan zu kennen; 60 Fälle doppelt.
- **Synthetisch:** 3.441 Abläufe (Teil `test` der 6.863 zurückgehaltenen), die der Stundenleser nie gesehen hat. Verlauf = Phasen mit Minuten.
  Anfragetexte bleiben auf Jans Rechner.
- Beide Sätze werden nie zusammengerechnet. Alle Etiketten stammen von Claude-Modellen, kein Mensch hat sie geprüft. Bei den synthetischen Abläufen
  entstanden Anfrage, Kette und Merkmale im selben Aufruf; gute Werte sagen dort weniger aus.

## Maße
- **Phasenfolge:** Funktionen in vier Gruppen (Einstieg: orientierung; Erarbeiten: erwerb, verstehen; Anwenden: anwendung, problemloesen;
  Sichern: konsolidierung, metakognition; diagnose als erster Schritt Einstieg, sonst Sichern). Organisation und Varianten zählen nicht, gleiche
  Nachbarn werden zusammengefasst. Übereinstimmung = 2 × längste gemeinsame Teilfolge / Summe der Längen. Ein Kettenschritt mit mehreren Funktionen
  passt, wenn eine davon passt. Zusätzlich dasselbe mit den acht feinen Funktionen.
- **Grob nachgebildet:** passende Kette (`kette_ok`) und Phasenfolge mindestens 2/3. Schwellen 0,5 und 0,8 werden mitgezeigt.
- **Kette:** Anteil Pläne mit einer passenden Kette.
- **Methoden:** Anteil der zugeordneten Methoden (Passung ab 6), die im Plan stehen, und die im Plan oder unter den drei angezeigten Alternativen je Schritt stehen.
- **Zeit:** Überlappung der Zeitanteile je Gruppe (1 − halbe Summe der Abstände), nur bei Abläufen mit Minuten; Gesamtdauer Plan gegen Ablauf.

## Vergleichswerte
- Kette vorgegeben statt gefunden: trennt Fehler der Kettenwahl von Fehlern dahinter.
- Immer Konzeptaufbau; Plan eines zufälligen anderen Falls (Seed 42): Was kommt ohne Verstehen heraus?
- Zwei echte Abläufe mit derselben Kette: So unterschiedlich planen Lehrkräfte ohnehin.
- Beste von allen Ketten nach Phasenfolge, gegen dieselbe Suche bei gemischter Phasenreihenfolge.
- 95-%-Bereiche: Bootstrap über Fälle, 2.000 Ziehungen, Seed 42.

## Blick von außen
Sonnet 5.6 beurteilt 100 zufällige WLO-Fälle: Entspricht der Plan dem Ablauf grob? Drei Pläne je Fall in zufälliger Reihenfolge ohne Kennzeichnung:
App, App mit vorgegebener Kette, Plan eines fremden Falls als Kontrolle. Dazu der Hauptgrund der Abweichung.

## Fairness
Kettenmodell und Wertetabelle der App sind auch an WLO-Fällen gelernt. Jeder WLO-Satz bekommt die Fassung ohne seine Fälle
(`scripts/kettenfix/vergleich/messen.py`). Dasselbe gilt im Schlussvergleich für die Methodenwerte (Tabellen je Falte).

## Schlussvergleich
Dasselbe Skript, dieselben Etiketten und Fälle, sobald Ketten- und Methodenwahl in main sind. Verglichen wird gepaart je Fall. Die Maße ändern sich
bis dahin nicht; an diesen Fällen wird nicht optimiert.
