# Einfluss aller Merkmale auf die Wahl der Elemente (29.12.2026)

Frage (Jan, 29.12.2026): Welcher Parameter wirkt wie stark auf die Wahl der einzelnen Elemente, also Kette, didaktischer Ansatz, Einzelmethoden und
Großformen? Gerechnet mit allen Merkmalen, die die App heute liest (Stundenleser Fassung 4 mit 85 Köpfen, Sonnet-Lesungen der echten Stunden), nach dem
vorab geschriebenen Messplan [`docs/superpowers/plans/2026-12-29-einfluss-alle-merkmale.md`](../superpowers/plans/2026-12-29-einfluss-alle-merkmale.md).
Löst für die Merkmalsfrage den Bericht vom 25.12. ab, der zwölf Parameter umfasste.

Alle Zahlen: [`evaluation/einfluss/alle-merkmale.json`](../../evaluation/einfluss/alle-merkmale.json). Skripte: `scripts/einfluss/alle_faelle.py` (Fälle bauen),
`alle_merkmale.py` (Vorhersagekraft), `alle_merkmale_app.mts` (Wirkung in der App), `bericht_alle.py` (Zusammenfassung und Tabellen).

## Zwei Blickwinkel, getrennt ausgewiesen

1. **Vorhersagekraft bei bekannten Werten.** Wie viel der Streuung der Wahl lässt sich aus einem Merkmal vorhersagen, wenn seine Werte bekannt sind?
   Maß: Anteil der Streuung, den ein lineares Modell (eine 0/1-Spalte je Wert, Ridge) auf nicht gelernten Fällen erklärt, fünf Falten. Je Merkmal:
   - **Shapley**: sein fairer Anteil am Erklärten, gemittelt über 200 (Großformen, Kette und Ansatz an echten Stunden: 100) zufällige Reihenfolgen,
     in denen die Merkmale hinzukommen, je mit Umkehrung. Die Werte aller Merkmale summieren sich zum Gesamtanteil. „±“ ist der Standardfehler der Ziehung.
   - **allein**: was das Merkmal ganz allein erklärt.
   - **zuletzt hinzu**: was es noch hinzufügt, wenn alle anderen schon bekannt sind. Nahe null heißt: Die anderen Merkmale tragen dieselbe Information.
   - Bereiche (95 %) über 100 bzw. 50 gewichtete Ziehungen der Fälle, am Punktwert angelegt.
   - Glättung je Merkmalsmenge: die beste der Stärken 5, 20 und 100. Mit Ridge 5 allein lernte das Modell bei den Methoden (541 Spalten, 1.577 Fälle)
     auswendig und erklärte mit allen Merkmalen weniger als nichts. Abweichung vom Messplan, vor der Auswertung festgelegt.
2. **Wirkung in der App.** Wie ändert sich die Wahl der App, wenn ein Merkmal fehlt? Je Fall wird jedes Merkmal einzeln weggelassen, dazu
   jede Merkmalsgruppe auf einmal (korrelierte Merkmale tragen sich sonst gegenseitig). Gemessen: wie oft die erste Wahl wechselt und wie sich
   die Trefferquote ändert. Bereich (95 %) über 2.000 Ziehungen nach Anbieter, Seed 42. Ob der Treffer sich ändert, prüft ein gepaarter exakter
   Test (McNemar: Fälle, die ohne das Merkmal falsch statt richtig werden, gegen die umgekehrten); die p-Werte sind nach Holm korrigiert,
   getrennt für Merkmale und Gruppen. Kette und Ansatz mit den ausgelieferten Tabellen (Stand PR 180, alle Merkmale gewichtet); Methoden und
   Großformen mit Tabellen, die je Falte ohne die gemessenen Fälle gelernt sind (die ausgelieferte Methodentabelle kennt diese Fälle).

Die **technische Erkennung** der Merkmale (wie gut der Stundenleser einen Wert aus dem Text liest) ist ein dritter, getrennter Wert. Er steht je Kopf in der
Modellkarte des Stundenlesers (huggingface.co/JanSchachtschabel/fmt-stundenleser-geistbert-base, Fassung 4). Hier zählen nur bekannte Werte.

## Daten

| Satz | Fälle | Merkmale | Ziel | Falten |
|---|---:|---:|---|---|
| Künstliche Abläufe (Trainingspaket Fassung 4, ohne Kita) | 29.712 | 84 | Kette (36) | je Fall |
| Echte Stunden, Prüffälle der Parameterlisten | 2.518 | 94 bzw. 95 | Kette (erste Wahl), Ansatz (erste Wahl) | je Fall |
| Echte WLO-Beiträge mit Sonnet-Lesung | 1.577 bzw. 208 | 101 | verwendete Einzelmethoden bzw. Großformen | nach Anbieter |

Die echten Stunden tragen keine Bildungsstufe und kein Fach; dafür stehen die künstlichen Abläufe. Bei den Methoden sind Kette, Bildungsstufe, Fachbereich
und Planungsprofil Merkmale, wie in der App. Den zurückgehaltenen Abläufen fehlen sechs Köpfe (differenzierungsart, heterogenitaet, lernstandskenntnis,
unterschied, zielstruktur, zuweisung); die tragen nur Lernfälle. Testfälle (710) sind in keinem Satz.

## Ergebnis in Kürze

Alle Prozentangaben der Vorhersagekraft sind Anteile der erklärten Streuung auf nicht gelernten Fällen; die Wirkung in der App ist in
Prozentpunkten der Trefferquote. „Gesichert“ heißt: p nach Holm unter 0,05 und der Bereich schließt null aus.

1. **Kette.** Aus allen Merkmalen lässt sich die Kette zur Hälfte vorhersagen: 49,6 % an den künstlichen Abläufen, 54,3 % an echten Stunden.
   Am stärksten wirken Hauptarbeitsform, Arbeitsgegenstand, Zielart, Lernhandlung und Ausgangspunkt, an echten Stunden auch das genannte
   Verfahren. Die übrigen Merkmale tragen über Shapley rund die Hälfte des Erklärten, fügen aber zu den neun Kernmerkmalen nur 6,8 (künstlich)
   bzw. 2,5 Punkte (echt) hinzu: Sie überschneiden sich stark mit dem Kern. In der App fällt die Trefferquote gesichert, wenn Hauptarbeitsform
   (−3,7 Punkte), Arbeitsgegenstand (−2,2) oder alle weiteren Merkmale zusammen (−2,9) fehlen. Ohne Zielart wechselt die Wahl in 13 % der Fälle,
   ohne dass der Treffer im Mittel sinkt.
2. **Didaktischer Ansatz.** 39,3 % erklärt. Die Kette wirkt am stärksten, dann der direkt gelesene Ansatz und die Hauptarbeitsform. Hier bringen
   die Merkmale außerhalb des Kerns am meisten: +7,8 Punkte zu den neun Kernmerkmalen. In der App ist jede Gruppe gesichert wirksam: Kern −18,2,
   weitere Merkmale −4,7, gelesener Ansatz −2,7, Ziel −1,9; einzeln Hauptarbeitsform und Sozialform je −1,5.
3. **Einzelmethoden.** Nur 13,5 % erklärbar; welche Methode eine Stunde nutzt, folgt aus den Merkmalen nur schwach. Am stärksten wirken die Kette,
   Hauptarbeitsform, Verfahren, Material und Facharbeitsweise. In der App sinkt der Treffer gesichert ohne die weiteren Merkmale (−6,2), ohne
   Rahmen (−1,6), ohne Ziel (−1,5) und ohne gelesenen Ansatz (−0,8); kein einzelnes Merkmal ist nach der Korrektur allein gesichert.
4. **Großformen.** 34,3 % erklärt, aber an nur 208 Fällen. Die neun Kernmerkmale allein erklären hier nicht weniger als alle 99; mehr Merkmale
   lassen sich mit so wenigen Fällen nicht nachweisen. Hauptarbeitsform, Verfahren und Kette wirken am stärksten. In der App ist nur der Kern als
   Gruppe gesichert.
5. **Seltene Merkmale.** Die sechs Merkmale der Binnendifferenzierung und weitere seltene Angaben sind in höchstens 5 % der Fälle belegt. Ihre
   Wirkung auf Kette, Ansatz und Methoden ist klein und meist nicht nachweisbar; je Satz steht die Untergrenze in einer eigenen Tabelle. Für die
   Binnendifferenzierung selbst gehen sie in die App ein (`evaluation/merkmale-texte/BINNENDIFFERENZIERUNG.md`).

Für die Aussage „welcher Parameter wirkt wie stark“ taugt Shapley am besten; „allein“ überschätzt Merkmale, die mit anderen zusammenhängen, und
„zuletzt hinzu“ unterschätzt sie. Die Wirkung in der App zeigt, was die ausgelieferten Tabellen tatsächlich aus einem Merkmal machen.

## Vorhersagekraft bei bekannten Werten

### Kette, künstliche Abläufe

29712 Fälle, 84 Merkmale, 36 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **49,64 (49,16 bis 50,15) %**.

| Merkmale | erklärter Anteil | alle übrigen fügen hinzu |
|---|---:|---:|
| Kern 9 | 42,81 (42,31 bis 43,32) | 6,83 (6,59 bis 7,04) |
| Kern 9 und Ansatz | 43,81 (43,34 bis 44,31) | 5,83 (5,63 bis 6,03) |
| Kern 9, Ansatz und Rahmen | 45,24 (44,76 bis 45,69) | 4,40 (4,19 bis 4,59) |
| alle 84 | 49,64 (49,16 bis 50,15) | |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| zielart | 5,64 ± 0,27 | 25,66 (25,31 bis 26,18) | 2,12 (1,97 bis 2,27) | 100 % |
| hauptarbeitsform | 4,34 ± 0,23 | 21,73 (21,25 bis 22,18) | 1,30 (1,21 bis 1,41) | 100 % |
| ausgangspunkt | 3,15 ± 0,23 | 17,88 (17,44 bis 18,35) | 0,57 (0,51 bis 0,64) | 100 % |
| arbeitsgegenstand | 3,14 ± 0,26 | 20,86 (20,48 bis 21,26) | 0,61 (0,55 bis 0,66) | 100 % |
| handlung | 2,15 ± 0,17 | 17,04 (16,63 bis 17,35) | 0,29 (0,24 bis 0,37) | 100 % |
| lernprozess | 2,07 ± 0,21 | 15,90 (15,53 bis 16,29) | 0,16 (0,12 bis 0,21) | 74 % |
| facharbeitsweise | 1,78 ± 0,19 | 14,03 (13,76 bis 14,32) | 0,13 (0,10 bis 0,15) | 93 % |
| fach | 1,75 ± 0,16 | 11,83 (11,50 bis 12,15) | 0,29 (0,24 bis 0,34) | 100 % |
| ansatz | 1,39 ± 0,14 | 11,42 (11,08 bis 11,75) | 0,09 (0,05 bis 0,13) | 66 % |
| erkenntnisweg | 1,30 ± 0,07 | 7,04 (6,83 bis 7,28) | 0,36 (0,31 bis 0,40) | 45 % |
| kompetenzbereich | 1,25 ± 0,13 | 10,22 (9,98 bis 10,52) | 0,06 (0,05 bis 0,08) | 89 % |
| stundenprodukt | 1,15 ± 0,11 | 10,50 (10,25 bis 10,77) | 0,12 (0,10 bis 0,15) | 100 % |
| wissensart | 1,13 ± 0,10 | 8,35 (8,12 bis 8,65) | 0,07 (0,05 bis 0,10) | 84 % |
| verfahren | 1,09 ± 0,08 | 6,39 (6,16 bis 6,69) | 0,16 (0,12 bis 0,20) | 57 % |
| fachbereich | 1,00 ± 0,11 | 8,82 (8,60 bis 9,07) | 0,04 (0,02 bis 0,05) | 83 % |

Übrige 69 Merkmale zusammen 17,32; 22 Merkmale unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 24,18 | 49 % |
| Kern der Stunde (7) | 12,41 | 25 % |
| Ziel (2) | 7,79 | 16 % |
| Rahmen | 3,88 | 8 % |
| Ansatz (gelesen) | 1,39 | 3 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 8): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| rueckmeldeform | 2 % | 0,37 (0,32 bis 0,42) | −0,00 (−0,01 bis 0,01) | ja |
| vorliebe | 1 % | 0,20 (0,16 bis 0,25) | 0,00 (−0,01 bis 0,01) | ja |
| differenzierungsart | 4 % | 0,17 (0,14 bis 0,21) | −0,00 (−0,01 bis 0,00) | ja |
| unterschied | 0 % | 0,05 (0,03 bis 0,07) | −0,00 (−0,00 bis 0,00) | ja |
| heterogenitaet | 0 % | 0,04 (0,02 bis 0,07) | −0,00 (−0,00 bis 0,00) | ja |
| lernstandskenntnis | 0 % | 0,04 (0,02 bis 0,06) | −0,00 (−0,01 bis 0,00) | ja |
| zuweisung | 2 % | 0,03 (0,01 bis 0,04) | −0,00 (−0,01 bis 0,00) | ja |
| zielstruktur | 0 % | 0,00 (−0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | nein |

Lauf: Seed 20261229, 200 Reihenfolgen, 100 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 65bb1145c38897c51cafee23f80062359e800df6b791d957f9105cdba9ac7d25, python 3.13.15, numpy 2.5.5.

### Kette, echte Stunden

2518 Fälle, 94 Merkmale, 37 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **54,31 (53,02 bis 55,83) %**.

| Merkmale | erklärter Anteil | alle übrigen fügen hinzu |
|---|---:|---:|
| Kern 9 | 51,77 (49,84 bis 53,37) | 2,54 (1,48 bis 3,54) |
| Kern 9 und Ansatz | 52,69 (50,80 bis 54,16) | 1,62 (0,72 bis 2,46) |
| alle 94 | 54,31 (53,02 bis 55,83) | |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| hauptarbeitsform | 6,49 ± 0,50 | 33,28 (31,97 bis 34,64) | 1,54 (1,31 bis 1,77) | 100 % |
| arbeitsgegenstand | 5,24 ± 0,36 | 31,94 (30,18 bis 33,19) | 1,59 (1,28 bis 1,86) | 100 % |
| verfahren | 4,24 ± 0,38 | 17,61 (16,26 bis 19,12) | 0,58 (0,41 bis 0,76) | 50 % |
| zielart | 3,36 ± 0,28 | 20,79 (19,49 bis 21,87) | 0,96 (0,72 bis 1,17) | 100 % |
| handlung | 3,22 ± 0,42 | 21,94 (20,29 bis 23,48) | 0,48 (0,29 bis 0,67) | 100 % |
| facharbeitsweise | 3,13 ± 0,43 | 20,66 (19,63 bis 21,67) | 0,21 (−0,01 bis 0,35) | 92 % |
| ausgangspunkt | 2,75 ± 0,35 | 17,10 (15,69 bis 18,51) | 0,26 (0,08 bis 0,44) | 100 % |
| ansatz | 2,21 ± 0,29 | 17,56 (16,51 bis 18,78) | 0,21 (0,09 bis 0,34) | 71 % |
| lernprozess | 1,91 ± 0,28 | 14,78 (13,59 bis 15,86) | 0,23 (0,13 bis 0,36) | 75 % |
| kompetenzbereich | 1,33 ± 0,23 | 12,55 (11,54 bis 13,30) | 0,02 (−0,04 bis 0,10) | 86 % |
| stundenprodukt | 1,29 ± 0,19 | 8,95 (8,34 bis 9,80) | 0,04 (−0,04 bis 0,13) | 100 % |
| informationsverteilung | 1,13 ± 0,16 | 7,74 (6,88 bis 8,53) | 0,12 (0,01 bis 0,22) | 48 % |
| erkenntnisweg | 0,88 ± 0,13 | 7,27 (6,61 bis 8,02) | 0,04 (−0,02 bis 0,10) | 54 % |
| strittigkeit | 0,86 ± 0,15 | 6,31 (5,62 bis 7,11) | 0,04 (−0,02 bis 0,10) | 53 % |
| wissensart | 0,83 ± 0,13 | 6,72 (5,95 bis 7,56) | 0,02 (−0,06 bis 0,11) | 68 % |

Übrige 79 Merkmale zusammen 15,44; 33 Merkmale unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 28,50 | 52 % |
| Kern der Stunde (7) | 17,02 | 31 % |
| Ziel (2) | 6,57 | 12 % |
| Ansatz (gelesen) | 2,21 | 4 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 10): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| rueckmeldeform | 5 % | 0,76 (0,48 bis 1,09) | 0,01 (−0,02 bis 0,03) | ja |
| sicherung | 4 % | 0,46 (0,21 bis 0,71) | 0,07 (0,04 bis 0,11) | ja |
| vorgaben | 3 % | 0,38 (0,19 bis 0,68) | 0,01 (−0,02 bis 0,03) | ja |
| gruppensituation | 4 % | 0,22 (0,11 bis 0,38) | −0,02 (−0,03 bis 0,00) | ja |
| foerderbedarf | 4 % | 0,04 (0,00 bis 0,09) | −0,03 (−0,04 bis −0,01) | nein |
| selbststaendigkeit | 3 % | 0,04 (0,02 bis 0,11) | −0,00 (−0,02 bis 0,01) | ja |
| fehlvorstellungen | 3 % | 0,02 (−0,02 bis 0,08) | 0,00 (−0,01 bis 0,03) | nein |
| personal | 1 % | 0,01 (−0,00 bis 0,03) | −0,01 (−0,01 bis −0,00) | nein |
| aufwand | 0 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| motivation | 1 % | 0,00 (−0,01 bis 0,03) | −0,01 (−0,01 bis −0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 12e7050abb208b3b9f2ec93b94b85fca8823241a7b8a97e9c159d2b7e8ff6885, python 3.13.18, numpy 2.5.3.

### Didaktischer Ansatz, echte Stunden

2518 Fälle, 95 Merkmale, 39 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **39,25 (38,11 bis 41,40) %**.

| Merkmale | erklärter Anteil | alle übrigen fügen hinzu |
|---|---:|---:|
| Kern 9 | 31,47 (29,92 bis 32,98) | 7,78 (6,79 bis 8,67) |
| Kern 9 und Ansatz | 34,63 (33,02 bis 36,37) | 4,62 (3,83 bis 5,36) |
| Kern 9, Ansatz, Rahmen und Kette | 37,87 (35,96 bis 39,71) | 1,38 (0,04 bis 2,24) |
| alle 95 | 39,25 (38,11 bis 41,40) | |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| ablaufkette | 5,54 ± 0,41 | 27,79 (26,22 bis 30,34) | 1,49 (1,26 bis 1,76) | 100 % |
| ansatz | 2,82 ± 0,24 | 18,90 (17,84 bis 20,34) | 0,89 (0,72 bis 1,10) | 71 % |
| hauptarbeitsform | 2,76 ± 0,34 | 18,83 (17,73 bis 20,28) | 0,31 (0,16 bis 0,46) | 100 % |
| zielart | 2,08 ± 0,28 | 12,48 (11,44 bis 13,66) | 0,12 (−0,02 bis 0,23) | 100 % |
| arbeitsgegenstand | 1,85 ± 0,23 | 16,47 (15,26 bis 18,04) | 0,34 (0,19 bis 0,48) | 100 % |
| erkenntnisweg | 1,75 ± 0,21 | 10,67 (9,87 bis 11,60) | 0,21 (0,07 bis 0,31) | 54 % |
| handlung | 1,66 ± 0,27 | 15,63 (14,22 bis 17,18) | 0,18 (0,03 bis 0,39) | 100 % |
| facharbeitsweise | 1,42 ± 0,26 | 11,73 (11,08 bis 12,38) | −0,01 (−0,12 bis 0,11) | 92 % |
| verfahren | 1,36 ± 0,18 | 9,50 (8,68 bis 10,83) | 0,11 (−0,01 bis 0,24) | 50 % |
| ausgangspunkt | 0,88 ± 0,16 | 11,31 (10,39 bis 12,42) | 0,01 (−0,07 bis 0,12) | 100 % |
| reihenfolge | 0,83 ± 0,09 | 5,31 (4,69 bis 6,17) | 0,21 (0,09 bis 0,35) | 32 % |
| stundenfunktion | 0,82 ± 0,08 | 4,68 (4,10 bis 5,20) | 0,11 (0,01 bis 0,23) | 100 % |
| untersuchung | 0,81 ± 0,14 | 6,03 (5,28 bis 6,84) | 0,05 (−0,02 bis 0,12) | 51 % |
| lernprozess | 0,72 ± 0,11 | 10,42 (9,52 bis 11,53) | −0,08 (−0,15 bis 0,02) | 75 % |
| stundenprodukt | 0,68 ± 0,13 | 7,46 (6,52 bis 8,26) | 0,04 (−0,04 bis 0,14) | 100 % |

Übrige 80 Merkmale zusammen 13,28; 40 Merkmale unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 19,42 | 49 % |
| Kern der Stunde (7) | 7,73 | 20 % |
| Kette | 5,54 | 14 % |
| Ziel (2) | 3,74 | 10 % |
| Ansatz (gelesen) | 2,82 | 7 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 10): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| rueckmeldeform | 5 % | 0,75 (0,50 bis 1,03) | −0,01 (−0,03 bis 0,01) | ja |
| sicherung | 4 % | 0,42 (0,18 bis 0,66) | −0,03 (−0,05 bis −0,00) | ja |
| vorgaben | 3 % | 0,42 (0,15 bis 0,69) | 0,00 (−0,01 bis 0,02) | ja |
| selbststaendigkeit | 3 % | 0,09 (0,03 bis 0,18) | 0,00 (−0,02 bis 0,04) | ja |
| gruppensituation | 4 % | 0,08 (0,03 bis 0,26) | −0,02 (−0,04 bis 0,00) | ja |
| foerderbedarf | 4 % | 0,05 (−0,01 bis 0,13) | −0,03 (−0,05 bis −0,01) | nein |
| personal | 1 % | 0,04 (−0,00 bis 0,16) | 0,01 (−0,00 bis 0,02) | nein |
| fehlvorstellungen | 3 % | 0,03 (−0,01 bis 0,07) | 0,04 (0,01 bis 0,07) | nein |
| motivation | 1 % | 0,03 (0,01 bis 0,11) | 0,01 (0,00 bis 0,02) | ja |
| aufwand | 0 % | −0,00 (−0,00 bis −0,00) | −0,00 (−0,00 bis 0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle bb1994458dfc0a4f4db28ad500ce1ecb110f6201cd0d49e987f40311a596c504, python 3.13.18, numpy 2.5.3.

### Einzelmethoden, echte Stunden

1577 Fälle, 101 Merkmale, 213 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **13,51 (11,68 bis 14,91) %**.

| Merkmale | erklärter Anteil | alle übrigen fügen hinzu |
|---|---:|---:|
| Kern 9 | 10,01 (8,80 bis 10,98) | 3,49 (2,43 bis 4,39) |
| Kern 9 und Ansatz | 10,54 (9,34 bis 11,57) | 2,96 (1,99 bis 3,85) |
| Kern 9, Ansatz und Rahmen | 10,47 (9,18 bis 11,49) | 3,04 (2,06 bis 3,86) |
| Kern 9, Ansatz, Rahmen und Kette | 10,97 (9,55 bis 12,08) | 2,53 (1,62 bis 3,37) |
| alle 101 | 13,51 (11,68 bis 14,91) | |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| kette | 1,12 ± 0,09 | 7,99 (7,05 bis 9,21) | 0,18 (0,08 bis 0,27) | 100 % |
| hauptarbeitsform | 0,83 ± 0,07 | 7,60 (6,57 bis 8,49) | 0,13 (0,05 bis 0,22) | 100 % |
| verfahren | 0,74 ± 0,07 | 5,42 (4,52 bis 6,18) | 0,13 (0,04 bis 0,24) | 99 % |
| material | 0,67 ± 0,04 | 3,94 (3,39 bis 4,60) | 0,28 (0,19 bis 0,41) | 90 % |
| facharbeitsweise | 0,66 ± 0,06 | 5,59 (4,77 bis 6,45) | 0,15 (0,06 bis 0,23) | 97 % |
| arbeitsgegenstand | 0,63 ± 0,07 | 5,85 (4,92 bis 6,81) | 0,05 (−0,00 bis 0,12) | 100 % |
| ansatz | 0,55 ± 0,04 | 4,64 (4,00 bis 5,29) | 0,13 (0,06 bis 0,21) | 76 % |
| handlung | 0,53 ± 0,05 | 5,24 (4,41 bis 6,21) | 0,06 (−0,04 bis 0,17) | 100 % |
| ausdruck | 0,51 ± 0,05 | 3,43 (2,86 bis 4,18) | 0,07 (−0,00 bis 0,14) | 86 % |
| darstellungsform | 0,36 ± 0,01 | 1,18 (0,82 bis 1,71) | 0,20 (0,11 bis 0,28) | 42 % |
| produktart | 0,35 ± 0,02 | 1,94 (1,58 bis 2,43) | 0,12 (0,05 bis 0,20) | 78 % |
| praxis | 0,35 ± 0,03 | 2,32 (1,91 bis 2,79) | 0,07 (0,02 bis 0,15) | 95 % |
| sozialform | 0,34 ± 0,03 | 2,11 (1,72 bis 2,49) | 0,04 (−0,02 bis 0,11) | 100 % |
| informationsverteilung | 0,31 ± 0,03 | 2,47 (1,96 bis 2,98) | 0,03 (−0,04 bis 0,10) | 94 % |
| untersuchung | 0,30 ± 0,03 | 2,45 (1,90 bis 3,04) | 0,06 (0,00 bis 0,14) | 58 % |

Übrige 86 Merkmale zusammen 5,26; 61 Merkmale unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 8,90 | 66 % |
| Kern der Stunde (7) | 2,10 | 16 % |
| Kette | 1,12 | 8 % |
| Ziel (2) | 0,68 | 5 % |
| Ansatz (gelesen) | 0,55 | 4 % |
| Rahmen | 0,16 | 1 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 9): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| selbststaendigkeit | 3 % | 0,08 (0,02 bis 0,18) | 0,01 (−0,01 bis 0,02) | ja |
| aufwand | 0 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| fehlvorstellungen | 3 % | −0,00 (−0,02 bis 0,02) | −0,00 (−0,01 bis 0,01) | nein |
| gruppensituation | 3 % | −0,00 (−0,02 bis 0,01) | −0,00 (−0,01 bis 0,00) | nein |
| motivation | 0 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| personal | 1 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| vorgaben | 1 % | −0,00 (−0,01 bis 0,00) | −0,00 (−0,01 bis 0,00) | nein |
| foerderbedarf | 3 % | −0,01 (−0,03 bis 0,01) | −0,00 (−0,01 bis 0,01) | nein |
| heterogenitaet | 4 % | −0,01 (−0,03 bis 0,01) | −0,01 (−0,02 bis −0,00) | nein |

Lauf: Seed 20261229, 200 Reihenfolgen, 100 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle a30c8fe7eb21954b8fb2d220daef8a4110ddab0eaf59c4767bf65059fa509790, python 3.13.18, numpy 2.5.3.

### Großformen, echte Stunden

208 Fälle, 99 Merkmale, 30 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **34,32 (28,80 bis 41,27) %**.

| Merkmale | erklärter Anteil | alle übrigen fügen hinzu |
|---|---:|---:|
| Kern 9 | 36,39 (30,80 bis 44,55) | −2,07 (−4,78 bis 1,71) |
| Kern 9 und Ansatz | 35,70 (30,14 bis 43,26) | −1,38 (−3,71 bis 2,13) |
| Kern 9, Ansatz und Rahmen | 33,74 (28,18 bis 41,58) | 0,58 (−1,93 bis 4,10) |
| Kern 9, Ansatz, Rahmen und Kette | 36,00 (30,44 bis 43,73) | −1,68 (−4,01 bis 1,37) |
| alle 99 | 34,32 (28,80 bis 41,27) | |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| hauptarbeitsform | 5,06 ± 0,46 | 26,25 (19,84 bis 32,77) | 1,31 (0,82 bis 1,79) | 100 % |
| verfahren | 4,89 ± 0,47 | 27,89 (21,84 bis 35,80) | 0,99 (0,64 bis 1,42) | 99 % |
| kette | 3,95 ± 0,46 | 29,55 (22,22 bis 37,71) | 1,00 (0,60 bis 1,49) | 100 % |
| bewegungsmuster | 2,30 ± 0,21 | 10,51 (7,02 bis 16,68) | 0,56 (0,24 bis 0,94) | 40 % |
| sozialform | 2,08 ± 0,15 | 8,46 (5,01 bis 12,14) | 0,64 (0,26 bis 1,11) | 100 % |
| handlung | 1,97 ± 0,31 | 14,06 (10,06 bis 18,61) | 0,42 (0,02 bis 0,82) | 100 % |
| spielform | 1,81 ± 0,26 | 12,68 (8,89 bis 16,36) | 0,42 (0,07 bis 0,91) | 65 % |
| arbeitsgegenstand | 1,79 ± 0,27 | 18,76 (13,33 bis 25,55) | 0,29 (−0,04 bis 0,75) | 100 % |
| lernort | 1,52 ± 0,14 | 8,59 (4,22 bis 13,51) | 0,48 (0,26 bis 0,84) | 40 % |
| lernwegorganisation | 1,21 ± 0,16 | 12,21 (7,17 bis 17,94) | 0,03 (−0,29 bis 0,42) | 84 % |
| zielart | 1,02 ± 0,17 | 14,89 (10,17 bis 19,18) | 0,02 (−0,32 bis 0,29) | 100 % |
| facharbeitsweise | 0,82 ± 0,20 | 12,89 (8,40 bis 16,19) | −0,12 (−0,50 bis 0,31) | 95 % |
| ansatz | 0,82 ± 0,17 | 16,50 (12,62 bis 21,28) | 0,11 (−0,33 bis 0,45) | 87 % |
| zusammenarbeit | 0,78 ± 0,13 | 7,35 (3,99 bis 10,34) | 0,13 (−0,07 bis 0,46) | 85 % |
| informationsverteilung | 0,70 ± 0,07 | 5,16 (2,53 bis 8,61) | 0,24 (−0,07 bis 0,58) | 91 % |

Übrige 84 Merkmale zusammen 3,60; 59 Merkmale unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 17,01 | 50 % |
| Kern der Stunde (7) | 10,13 | 30 % |
| Kette | 3,95 | 12 % |
| Ziel (2) | 3,00 | 9 % |
| Ansatz (gelesen) | 0,82 | 2 % |
| Rahmen | −0,59 | -2 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 9): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| personal | 1 % | 0,30 (0,09 bis 1,05) | 0,05 (0,03 bis 0,14) | ja |
| heterogenitaet | 4 % | 0,04 (−0,14 bis 0,54) | 0,04 (−0,02 bis 0,11) | nein |
| foerderbedarf | 2 % | 0,03 (−0,10 bis 0,55) | −0,01 (−0,03 bis 0,01) | nein |
| beurteilung | 3 % | −0,00 (−0,01 bis 0,01) | 0,02 (−0,00 bis 0,04) | nein |
| gruppensituation | 1 % | −0,00 (−0,02 bis 0,02) | −0,02 (−0,05 bis −0,01) | nein |
| motivation | 0 % | −0,00 (−0,00 bis 0,01) | 0,00 (−0,00 bis 0,00) | nein |
| selbststaendigkeit | 3 % | −0,00 (−0,02 bis 0,02) | 0,01 (−0,01 bis 0,04) | nein |
| sicherheit | 1 % | −0,00 (−0,01 bis 0,01) | −0,00 (−0,01 bis 0,01) | nein |
| vorgaben | 0 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,01 bis −0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 3f190bb8a77ddb5edf0ce0848ed4b632e1c6660ef85baa690e674f8989a87838, python 3.13.18, numpy 2.5.3.

## Wirkung in der App

### Kette

2518 Fälle, Treffer mit allen Merkmalen 91,60 (90,50 bis 92,70) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −91,60 (−92,70 bis −90,50) | < 0,001 | 100 % |
| Ziel (2) | 13,5 % | 0,00 (−1,00 bis 0,90) | 1 | 100 % |
| weitere Merkmale | 11,3 % | −2,90 (−3,80 bis −2,00) | < 0,001 | 100 % |
| Ansatz (gelesen) | 1,0 % | −0,30 (−0,70 bis 0,10) | 0,453 | 71 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| zielart | 13,2 % | −0,50 (−1,50 bis 0,50) | 1 | 100 % |
| hauptarbeitsform | 11,8 % | −3,70 (−4,70 bis −2,80) | < 0,001 | 100 % |
| arbeitsgegenstand | 8,6 % | −2,20 (−3,00 bis −1,40) | < 0,001 | 100 % |
| ausgangspunkt | 8,1 % | 0,20 (−0,50 bis 1,00) | 1 | 100 % |
| handlung | 6,4 % | −0,70 (−1,30 bis 0,00) | 1 | 100 % |
| stundenfunktion | 5,7 % | 0,50 (−0,20 bis 1,10) | 1 | 100 % |
| stundenprodukt | 5,3 % | −0,30 (−0,90 bis 0,40) | 1 | 100 % |
| sozialform | 5,2 % | −1,00 (−1,60 bis −0,30) | 0,514 | 100 % |
| vorlauf | 3,8 % | 0,00 (−0,60 bis 0,50) | 1 | 100 % |
| stoffumfang | 3,0 % | 0,20 (−0,30 bis 0,70) | 1 | 90 % |
| wissensart | 2,7 % | 0,40 (−0,20 bis 1,10) | 1 | 68 % |
| lernzielniveau | 2,3 % | 0,00 (−0,40 bis 0,30) | 1 | 95 % |

74 Merkmale ändern die Wahl, 20 gelesene nie.

### Ansatz (unter den ersten zwei)

2518 Fälle, Treffer mit allen Merkmalen 96,90 (96,20 bis 97,60) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 46,5 % | −18,20 (−19,90 bis −16,70) | < 0,001 | 100 % |
| weitere Merkmale | 18,4 % | −4,70 (−5,60 bis −3,90) | < 0,001 | 100 % |
| Ziel (2) | 15,5 % | −1,90 (−2,60 bis −1,20) | < 0,001 | 100 % |
| Ansatz (gelesen) | 13,1 % | −2,70 (−3,60 bis −1,80) | < 0,001 | 71 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| sozialform | 14,2 % | −1,50 (−2,30 bis −0,80) | 0,014 | 100 % |
| ansatz | 13,1 % | −2,70 (−3,60 bis −1,90) | < 0,001 | 71 % |
| hauptarbeitsform | 12,9 % | −1,50 (−2,10 bis −0,80) | < 0,001 | 100 % |
| handlung | 12,2 % | −1,10 (−1,70 bis −0,40) | 0,191 | 100 % |
| zielart | 11,4 % | −0,60 (−1,10 bis 0,00) | 1 | 100 % |
| ausgangspunkt | 10,6 % | −0,10 (−0,60 bis 0,40) | 1 | 100 % |
| arbeitsgegenstand | 10,4 % | −1,00 (−1,60 bis −0,40) | 0,315 | 100 % |
| stundenprodukt | 10,3 % | −0,50 (−1,20 bis 0,10) | 1 | 100 % |
| stundenfunktion | 8,3 % | −0,90 (−1,50 bis −0,40) | 0,161 | 100 % |
| vorlauf | 5,1 % | −0,40 (−0,80 bis 0,00) | 1 | 100 % |
| anlass | 4,6 % | −0,60 (−1,10 bis −0,10) | 1 | 91 % |
| kompetenzbereich | 4,3 % | −0,40 (−0,80 bis 0,00) | 1 | 86 % |

65 Merkmale ändern die Wahl, 29 gelesene nie.

### Einzelmethoden (unter den ersten fünf)

1674 Fälle, Treffer mit allen Merkmalen 57,70 (49,80 bis 67,80) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −57,70 (−67,30 bis −49,40) | < 0,001 | 100 % |
| weitere Merkmale | 55,3 % | −6,20 (−7,90 bis −4,90) | < 0,001 | 100 % |
| Rahmen | 21,5 % | −1,60 (−2,40 bis −0,20) | 0,001 | 100 % |
| Ziel (2) | 17,0 % | −1,50 (−2,30 bis −0,50) | 0,005 | 100 % |
| Kette | 9,6 % | −0,30 (−1,00 bis 0,40) | 0,125 | 100 % |
| Ansatz (gelesen) | 3,9 % | −0,80 (−1,30 bis −0,10) | 0,005 | 77 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| sozialform | 20,0 % | −0,20 (−1,10 bis 1,00) | 1 | 100 % |
| fachbereich | 14,9 % | −0,80 (−1,40 bis −0,10) | 1 | 100 % |
| material | 13,6 % | −1,10 (−1,90 bis −0,20) | 0,661 | 89 % |
| repraesentation | 12,8 % | −0,50 (−1,30 bis 0,20) | 1 | 99 % |
| hauptarbeitsform | 12,7 % | −0,30 (−1,10 bis 0,70) | 1 | 100 % |
| arbeitsgegenstand | 12,0 % | −0,70 (−1,30 bis 0,30) | 1 | 100 % |
| zielart | 11,8 % | −0,90 (−1,60 bis 0,00) | 1 | 100 % |
| stundenprodukt | 11,7 % | −0,70 (−1,20 bis −0,10) | 1 | 100 % |
| handlung | 11,6 % | −0,10 (−0,70 bis 0,60) | 1 | 100 % |
| ausgangspunkt | 10,3 % | −0,60 (−1,10 bis −0,10) | 1 | 100 % |
| vorlauf | 10,1 % | −0,90 (−1,50 bis −0,30) | 1 | 100 % |
| facharbeitsweise | 9,9 % | −0,20 (−0,80 bis 0,60) | 1 | 97 % |

94 Merkmale ändern die Wahl, 7 gelesene nie.

### Großformen (unter den ersten drei)

1674 Fälle, Treffer mit allen Merkmalen 78,80 (73,20 bis 84,20) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −78,80 (−84,40 bis −72,80) | < 0,001 | 100 % |
| weitere Merkmale | 62,4 % | −6,70 (−11,70 bis −0,60) | 0,100 | 100 % |
| Rahmen | 24,0 % | −0,50 (−3,30 bis 2,40) | 1 | 100 % |
| Ziel (2) | 22,2 % | −2,90 (−6,10 bis −0,40) | 0,262 | 100 % |
| Kette | 13,7 % | −0,50 (−1,90 bis 0,00) | 1 | 100 % |
| Ansatz (gelesen) | 4,5 % | −0,60 (−1,70 bis 0,00) | 1 | 77 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| sozialform | 22,7 % | −6,00 (−10,40 bis −0,70) | 0,447 | 100 % |
| fachbereich | 17,7 % | −0,20 (−2,50 bis 1,80) | 1 | 100 % |
| handlung | 16,6 % | −2,20 (−4,30 bis −0,50) | 1 | 100 % |
| hauptarbeitsform | 16,4 % | −2,40 (−4,90 bis 0,00) | 1 | 100 % |
| planungsprofil | 15,9 % | 1,10 (−2,20 bis 4,70) | 1 | 96 % |
| kette | 13,7 % | −0,50 (−1,80 bis 0,00) | 1 | 100 % |
| material | 13,7 % | 1,60 (−0,70 bis 4,50) | 1 | 89 % |
| stundenprodukt | 13,7 % | −1,40 (−3,60 bis 0,60) | 1 | 100 % |
| arbeitsgegenstand | 13,0 % | 0,00 (−1,90 bis 3,90) | 1 | 100 % |
| stundenfunktion | 13,0 % | −0,70 (−2,70 bis 2,60) | 1 | 100 % |
| ausgangspunkt | 12,8 % | −1,90 (−4,80 bis 0,20) | 1 | 100 % |
| repraesentation | 12,5 % | 1,70 (−0,20 bis 3,20) | 1 | 99 % |

94 Merkmale ändern die Wahl, 7 gelesene nie.

## Grenzen

- **Gemeinsame Quelle.** Merkmale und Ketten der künstlichen Abläufe stammen beide von Sonnet; Zusammenhänge können davon mitgeprägt sein. Die echten
  Stunden tragen Sonnet-Lesungen als Merkmale, die Ziele (Kette, Ansatz, verwendete Methoden) stammen aus getrennten Lesungen bzw. den WLO-Angaben.
  Menschlich geprüfte Etiketten fehlen.
- **Vorhersagekraft ist linear.** Das Ridge-Modell sieht keine Wechselwirkungen zwischen Merkmalen. Ein Merkmal, das nur zusammen mit einem anderen
  wirkt, erscheint zu schwach.
- **Wirkung in der App bei Kette und Ansatz zu günstig.** Die ausgelieferten Tabellen sind an Fällen gelernt, die zu einem Teil unter den 2.518
  Prüffällen liegen (nur die 400 Fälle D2 sind ausgenommen). Die Trefferquoten sind dort zu hoch; wie oft die Wahl wechselt, ist davon weniger
  betroffen. Methoden und Großformen sind mit Falten-Tabellen sauber getrennt.
- **Test je Fall, Bereich je Anbieter.** McNemar zählt Fälle, als wären sie unabhängig; Fälle desselben Anbieters sind es nicht ganz. Die Bereiche
  ziehen deshalb nach Anbieter. Wo beide nicht übereinstimmen, zählt der Bereich.
- **Ansatz in der App ohne Elementteil.** Die Messung der Ansatzwahl nutzt die Werte-Tabelle; der Elementteil (`arten.ansatz` in
  `data/elementgewichte.json`), den die App dazurechnet, fehlt in diesem Weg.
- **Seltene Merkmale.** Merkmale, die in weniger als 5 % der Fälle belegt sind, haben weite Bereiche; je Satz steht ihre Untergrenze in einer
  eigenen Tabelle. „Keine belegte Wirkung“ heißt dort: mit diesen Daten nicht nachweisbar, nicht: wirkungslos.
- **Abgenutzte Prüffälle.** An D2 wurden schon viele Varianten verglichen. Testfälle (710) sind in keinem Satz und wurden nicht gelesen.
