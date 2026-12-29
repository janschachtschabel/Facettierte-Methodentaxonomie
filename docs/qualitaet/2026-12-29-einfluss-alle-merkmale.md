# Einfluss aller Merkmale auf die Wahl der Elemente (29.12.2026)

Frage (Jan, 29.12.2026): Welcher Parameter wirkt wie stark auf die Wahl der einzelnen Elemente, also Kette, didaktischer Ansatz, Einzelmethoden und
Großformen? Gerechnet mit allen Merkmalen, die die App heute liest (Stundenleser Fassung 4 mit 85 Köpfen, Sonnet-Lesungen der echten Stunden), nach dem
vorab geschriebenen Messplan [`docs/superpowers/plans/2026-12-29-einfluss-alle-merkmale.md`](../superpowers/plans/2026-12-29-einfluss-alle-merkmale.md).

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
   Verfahren. Die Merkmale außerhalb von Kern und Ziel tragen über Shapley rund die Hälfte des Erklärten; was jedes einzelne zuletzt noch
   hinzufügt, ist klein, weil sie sich stark überschneiden. In der App fällt die Trefferquote gesichert, wenn Hauptarbeitsform
   (−3,7 Punkte), Arbeitsgegenstand (−2,2) oder alle weiteren Merkmale zusammen (−2,9) fehlen. Ohne Zielart wechselt die Wahl in 13 % der Fälle,
   ohne dass der Treffer im Mittel sinkt.
2. **Didaktischer Ansatz.** 39,3 % erklärt. Die Kette wirkt am stärksten, dann der direkt gelesene Ansatz und die Hauptarbeitsform. Die Merkmale
   außerhalb von Kern und Ziel tragen die Hälfte des Erklärten. In der App ist jede Gruppe gesichert wirksam: Kern −18,2,
   weitere Merkmale −4,7, gelesener Ansatz −2,7, Ziel −1,9; einzeln Hauptarbeitsform und Sozialform je −1,5.
3. **Einzelmethoden.** Nur 13,5 % erklärbar; welche Methode eine Stunde nutzt, folgt aus den Merkmalen nur schwach. Am stärksten wirken die Kette,
   Hauptarbeitsform, Verfahren, Material und Facharbeitsweise. In der App sinkt der Treffer gesichert ohne die weiteren Merkmale (−6,2), ohne
   Rahmen (−1,6), ohne Ziel (−1,5) und ohne gelesenen Ansatz (−0,8); kein einzelnes Merkmal ist nach der Korrektur allein gesichert.
4. **Großformen.** 34,3 % erklärt, aber an nur 208 Fällen. Der Bereich ist entsprechend weit (28,8 bis 41,3 %), und was
   ein einzelnes Merkmal zuletzt noch hinzufügt, ist meist nicht von null zu unterscheiden. Hauptarbeitsform, Verfahren und Kette wirken am stärksten. In der App ist nur der Kern als
   Gruppe gesichert.
5. **Seltene Merkmale.** Die sechs Merkmale der Binnendifferenzierung und weitere seltene Angaben sind in höchstens 5 % der Fälle belegt. Ihre
   Wirkung auf Kette, Ansatz und Methoden ist klein und meist nicht nachweisbar; je Satz steht die Untergrenze in einer eigenen Tabelle. Für die
   Binnendifferenzierung selbst gehen sie in die App ein (`evaluation/merkmale-texte/BINNENDIFFERENZIERUNG.md`).

Für die Aussage „welcher Parameter wirkt wie stark“ taugt Shapley am besten; „allein“ überschätzt Merkmale, die mit anderen zusammenhängen, und
„zuletzt hinzu“ unterschätzt sie. Die Wirkung in der App zeigt, was die ausgelieferten Tabellen tatsächlich aus einem Merkmal machen.

## Vorhersagekraft bei bekannten Werten

### Kette, künstliche Abläufe

29712 Fälle, 84 Merkmale, 36 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **49,64 (49,16 bis 50,15) %**.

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
| lernzielniveau | 0,82 ± 0,11 | 7,38 (7,15 bis 7,60) | 0,04 (0,02 bis 0,07) | 100 % |
| strittigkeit | 0,69 ± 0,07 | 6,34 (6,05 bis 6,64) | 0,06 (0,03 bis 0,08) | 56 % |
| bildungsstufe | 0,64 ± 0,08 | 6,23 (6,02 bis 6,39) | 0,01 (0,00 bis 0,02) | 100 % |
| sicherung | 0,64 ± 0,02 | 2,30 (2,14 bis 2,56) | 0,35 (0,29 bis 0,40) | 12 % |
| produktart | 0,62 ± 0,08 | 6,79 (6,56 bis 7,03) | 0,02 (0,00 bis 0,03) | 68 % |
| anlass | 0,58 ± 0,07 | 5,00 (4,80 bis 5,22) | 0,02 (0,01 bis 0,03) | 96 % |
| ausdruck | 0,54 ± 0,07 | 5,06 (4,88 bis 5,24) | 0,02 (0,00 bis 0,03) | 73 % |
| informationsverteilung | 0,52 ± 0,06 | 4,93 (4,74 bis 5,14) | 0,02 (0,00 bis 0,03) | 61 % |
| aufhaenger | 0,51 ± 0,04 | 3,99 (3,86 bis 4,12) | 0,14 (0,11 bis 0,17) | 45 % |
| sozialform | 0,49 ± 0,06 | 4,84 (4,67 bis 5,04) | 0,02 (0,01 bis 0,03) | 100 % |
| planungsprofil | 0,49 ± 0,07 | 5,59 (5,39 bis 5,76) | −0,00 (−0,01 bis 0,00) | 100 % |
| anwendungsfeld | 0,48 ± 0,06 | 5,14 (4,97 bis 5,29) | 0,03 (0,01 bis 0,05) | 74 % |
| aktivitaet | 0,45 ± 0,05 | 3,77 (3,63 bis 3,90) | 0,01 (0,00 bis 0,03) | 69 % |
| lernendenrolle | 0,45 ± 0,04 | 2,87 (2,71 bis 3,01) | 0,05 (0,03 bis 0,08) | 17 % |
| wissensquelle | 0,43 ± 0,06 | 4,40 (4,24 bis 4,58) | 0,01 (−0,00 bis 0,03) | 67 % |
| repraesentation | 0,41 ± 0,05 | 3,99 (3,84 bis 4,15) | 0,02 (0,01 bis 0,03) | 100 % |
| material | 0,40 ± 0,05 | 4,56 (4,42 bis 4,69) | 0,02 (0,00 bis 0,03) | 67 % |
| praxis | 0,39 ± 0,05 | 3,81 (3,70 bis 3,93) | 0,03 (0,01 bis 0,04) | 76 % |
| reihenfolge | 0,37 ± 0,03 | 2,68 (2,57 bis 2,82) | 0,02 (0,00 bis 0,03) | 45 % |
| uebung | 0,35 ± 0,04 | 3,39 (3,29 bis 3,52) | 0,04 (0,02 bis 0,07) | 40 % |
| zerlegbarkeit | 0,34 ± 0,03 | 1,87 (1,71 bis 1,98) | 0,05 (0,03 bis 0,07) | 21 % |
| untersuchung | 0,34 ± 0,03 | 2,60 (2,46 bis 2,74) | 0,03 (0,02 bis 0,05) | 54 % |
| wer-mit-wem | 0,34 ± 0,04 | 2,86 (2,71 bis 3,00) | 0,01 (−0,00 bis 0,03) | 82 % |
| anleitung | 0,33 ± 0,04 | 2,68 (2,56 bis 2,81) | 0,02 (0,00 bis 0,03) | 99 % |
| problemstruktur | 0,32 ± 0,04 | 4,30 (4,16 bis 4,47) | 0,01 (−0,00 bis 0,02) | 63 % |
| weltbezug | 0,32 ± 0,04 | 3,30 (3,14 bis 3,44) | 0,01 (0,00 bis 0,03) | 100 % |
| anforderungsbereich | 0,30 ± 0,05 | 3,68 (3,56 bis 3,81) | 0,01 (−0,00 bis 0,02) | 86 % |
| zusammenfuehrung | 0,28 ± 0,02 | 1,86 (1,73 bis 1,99) | 0,04 (0,03 bis 0,07) | 19 % |
| komplexitaet | 0,27 ± 0,04 | 3,02 (2,93 bis 3,12) | 0,02 (0,01 bis 0,03) | 80 % |
| darstellungsform | 0,27 ± 0,03 | 2,19 (2,05 bis 2,33) | 0,01 (−0,01 bis 0,03) | 23 % |
| problemfunktion | 0,27 ± 0,03 | 2,61 (2,46 bis 2,72) | 0,01 (−0,00 bis 0,02) | 40 % |
| ergebnistraeger | 0,25 ± 0,03 | 2,30 (2,21 bis 2,40) | 0,01 (0,00 bis 0,02) | 40 % |
| kreativitaet | 0,25 ± 0,04 | 2,76 (2,64 bis 2,89) | 0,00 (−0,00 bis 0,01) | 27 % |
| beurteilung | 0,23 ± 0,01 | 1,12 (1,03 bis 1,21) | 0,10 (0,07 bis 0,13) | 10 % |
| entdeckbarkeit | 0,22 ± 0,02 | 1,98 (1,86 bis 2,10) | 0,02 (0,01 bis 0,03) | 22 % |
| perspektiven | 0,20 ± 0,03 | 2,47 (2,35 bis 2,62) | 0,00 (−0,00 bis 0,01) | 18 % |
| abhaengigkeit | 0,20 ± 0,03 | 1,80 (1,69 bis 1,93) | 0,00 (−0,01 bis 0,01) | 14 % |
| erfahrungslernen | 0,19 ± 0,03 | 2,51 (2,42 bis 2,60) | 0,00 (−0,01 bis 0,02) | 39 % |
| sprachanforderung | 0,18 ± 0,03 | 3,62 (3,48 bis 3,78) | 0,01 (0,00 bis 0,03) | 65 % |
| diskurs | 0,17 ± 0,03 | 2,59 (2,48 bis 2,73) | −0,00 (−0,01 bis 0,01) | 39 % |
| transfer | 0,15 ± 0,01 | 0,89 (0,83 bis 0,94) | 0,06 (0,04 bis 0,08) | 25 % |
| lernwegorganisation | 0,15 ± 0,02 | 1,86 (1,76 bis 1,97) | −0,01 (−0,02 bis −0,00) | 64 % |
| stundenfunktion | 0,13 ± 0,00 | 0,63 (0,56 bis 0,69) | 0,06 (0,04 bis 0,08) | 100 % |
| loesungsweg | 0,13 ± 0,02 | 1,59 (1,51 bis 1,68) | 0,01 (−0,00 bis 0,02) | 22 % |
| rueckmeldung | 0,13 ± 0,02 | 1,56 (1,46 bis 1,66) | 0,02 (0,01 bis 0,03) | 12 % |
| zusammenarbeit | 0,12 ± 0,02 | 1,15 (1,09 bis 1,24) | 0,01 (−0,00 bis 0,02) | 78 % |
| input | 0,12 ± 0,02 | 1,22 (1,12 bis 1,33) | 0,01 (−0,00 bis 0,02) | 22 % |
| rolle | 0,09 ± 0,01 | 0,88 (0,78 bis 0,98) | 0,01 (−0,00 bis 0,02) | 6 % |
| spielform | 0,09 ± 0,01 | 0,88 (0,79 bis 0,95) | 0,00 (−0,01 bis 0,02) | 62 % |
| entscheidungsrecht | 0,08 ± 0,01 | 1,06 (0,97 bis 1,16) | 0,00 (−0,01 bis 0,01) | 55 % |
| stoffumfang | 0,08 ± 0,01 | 1,04 (0,97 bis 1,11) | 0,01 (−0,00 bis 0,02) | 98 % |
| bewegungsmuster | 0,08 ± 0,01 | 1,04 (0,94 bis 1,15) | 0,00 (−0,01 bis 0,01) | 6 % |
| vorwissen | 0,07 ± 0,01 | 0,65 (0,59 bis 0,71) | 0,00 (−0,00 bis 0,01) | 42 % |
| unterstuetzung | 0,07 ± 0,01 | 0,64 (0,56 bis 0,69) | 0,00 (−0,01 bis 0,01) | 6 % |
| informationsfluss | 0,06 ± 0,01 | 0,79 (0,72 bis 0,85) | −0,01 (−0,02 bis −0,00) | 15 % |
| reflexion | 0,06 ± 0,01 | 0,75 (0,69 bis 0,82) | −0,00 (−0,01 bis 0,01) | 14 % |
| regelung | 0,04 ± 0,01 | 0,48 (0,44 bis 0,54) | −0,00 (−0,01 bis 0,01) | 25 % |
| begleitziel | 0,04 ± 0,00 | 0,41 (0,37 bis 0,46) | −0,01 (−0,02 bis 0,00) | 14 % |
| gruppenbildung | 0,03 ± 0,01 | 0,48 (0,42 bis 0,54) | −0,01 (−0,02 bis 0,01) | 11 % |
| aktivierung | 0,03 ± 0,00 | 0,25 (0,22 bis 0,29) | −0,00 (−0,01 bis 0,00) | 31 % |
| vorliebe | 0,02 ± 0,00 | 0,20 (0,16 bis 0,25) | 0,00 (−0,01 bis 0,01) | 1 % |
| rueckmeldeform | 0,02 ± 0,00 | 0,37 (0,32 bis 0,42) | −0,00 (−0,01 bis 0,01) | 2 % |
| differenzierungsart | 0,01 ± 0,00 | 0,17 (0,14 bis 0,21) | −0,00 (−0,01 bis 0,00) | 4 % |
| lernstandskenntnis | 0,01 ± 0,00 | 0,04 (0,02 bis 0,06) | −0,00 (−0,01 bis 0,00) | 0 % |
| heterogenitaet | 0,00 ± 0,00 | 0,04 (0,02 bis 0,07) | −0,00 (−0,00 bis 0,00) | 0 % |
| unterschied | 0,00 ± 0,00 | 0,05 (0,03 bis 0,07) | −0,00 (−0,00 bis 0,00) | 0 % |
| vorlauf | 0,00 ± 0,00 | 0,01 (0,00 bis 0,02) | −0,00 (−0,00 bis 0,00) | 100 % |
| zielstruktur | −0,00 ± 0,00 | 0,00 (−0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | 0 % |
| zuweisung | −0,00 ± 0,00 | 0,03 (0,01 bis 0,04) | −0,00 (−0,01 bis 0,00) | 2 % |

22 der 84 Merkmale haben einen Shapley-Wert unter 0,1.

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
| wissensquelle | 0,79 ± 0,16 | 9,39 (8,71 bis 10,28) | −0,00 (−0,06 bis 0,06) | 74 % |
| lernzielniveau | 0,72 ± 0,15 | 8,27 (7,37 bis 9,22) | 0,00 (−0,07 bis 0,12) | 95 % |
| spielform | 0,63 ± 0,09 | 4,81 (4,04 bis 5,59) | 0,02 (−0,03 bis 0,10) | 61 % |
| erfahrungslernen | 0,59 ± 0,13 | 5,25 (4,63 bis 5,86) | −0,00 (−0,05 bis 0,05) | 45 % |
| produktart | 0,56 ± 0,13 | 6,54 (5,85 bis 7,47) | −0,02 (−0,10 bis 0,03) | 54 % |
| stundenfunktion | 0,54 ± 0,05 | 3,52 (2,82 bis 4,08) | 0,10 (0,04 bis 0,16) | 100 % |
| anlass | 0,53 ± 0,09 | 5,30 (4,77 bis 5,91) | 0,03 (−0,05 bis 0,12) | 91 % |
| weltbezug | 0,52 ± 0,10 | 4,43 (3,86 bis 4,85) | −0,04 (−0,09 bis 0,00) | 100 % |
| praxis | 0,51 ± 0,10 | 6,65 (6,02 bis 7,39) | −0,02 (−0,07 bis 0,03) | 62 % |
| ausdruck | 0,51 ± 0,13 | 7,14 (6,36 bis 7,83) | −0,07 (−0,12 bis −0,02) | 72 % |
| problemstruktur | 0,50 ± 0,14 | 5,76 (5,12 bis 6,34) | −0,06 (−0,11 bis −0,02) | 58 % |
| material | 0,46 ± 0,14 | 7,33 (6,76 bis 7,96) | 0,00 (−0,08 bis 0,07) | 78 % |
| untersuchung | 0,46 ± 0,07 | 4,74 (4,25 bis 5,38) | 0,00 (−0,04 bis 0,05) | 51 % |
| wer-mit-wem | 0,41 ± 0,07 | 3,65 (2,91 bis 4,37) | 0,00 (−0,04 bis 0,05) | 56 % |
| vorliebe | 0,40 ± 0,06 | 2,89 (2,28 bis 3,59) | 0,04 (−0,02 bis 0,10) | 8 % |
| aufhaenger | 0,38 ± 0,03 | 3,21 (2,79 bis 3,66) | 0,10 (0,04 bis 0,19) | 40 % |
| sozialform | 0,36 ± 0,07 | 3,93 (3,51 bis 4,40) | −0,06 (−0,10 bis −0,02) | 100 % |
| vorlauf | 0,35 ± 0,01 | 0,61 (0,32 bis 1,08) | 0,16 (0,07 bis 0,32) | 100 % |
| lernort | 0,33 ± 0,06 | 3,77 (3,18 bis 4,51) | −0,03 (−0,09 bis 0,05) | 50 % |
| lernendenrolle | 0,31 ± 0,05 | 3,20 (2,38 bis 3,84) | 0,01 (−0,03 bis 0,06) | 16 % |
| anforderungsbereich | 0,28 ± 0,07 | 3,75 (3,25 bis 4,26) | −0,03 (−0,07 bis 0,02) | 62 % |
| beurteilung | 0,28 ± 0,02 | 1,10 (0,67 bis 1,56) | 0,04 (−0,01 bis 0,07) | 5 % |
| repraesentation | 0,26 ± 0,06 | 3,68 (3,18 bis 4,17) | −0,04 (−0,08 bis 0,00) | 97 % |
| sprachanforderung | 0,24 ± 0,06 | 3,37 (2,90 bis 3,75) | −0,04 (−0,09 bis 0,02) | 43 % |
| diskurs | 0,23 ± 0,06 | 3,85 (3,25 bis 4,51) | −0,02 (−0,05 bis 0,01) | 42 % |
| kreativitaet | 0,23 ± 0,06 | 2,96 (2,52 bis 3,45) | −0,01 (−0,03 bis 0,01) | 26 % |
| reihenfolge | 0,22 ± 0,04 | 2,75 (2,30 bis 3,24) | 0,02 (−0,01 bis 0,06) | 32 % |
| aktivitaet | 0,21 ± 0,05 | 2,65 (2,23 bis 3,08) | −0,02 (−0,05 bis 0,02) | 57 % |
| stoffumfang | 0,18 ± 0,04 | 1,97 (1,63 bis 2,24) | −0,01 (−0,05 bis 0,05) | 90 % |
| uebung | 0,17 ± 0,04 | 1,75 (1,45 bis 1,96) | 0,02 (−0,02 bis 0,05) | 18 % |
| komplexitaet | 0,17 ± 0,04 | 3,10 (2,72 bis 3,48) | −0,03 (−0,07 bis 0,02) | 60 % |
| sicherung | 0,17 ± 0,01 | 0,46 (0,21 bis 0,71) | 0,07 (0,04 bis 0,11) | 4 % |
| darstellungsform | 0,17 ± 0,04 | 2,82 (2,32 bis 3,17) | −0,02 (−0,06 bis 0,02) | 28 % |
| rueckmeldung | 0,17 ± 0,02 | 1,19 (0,85 bis 1,49) | 0,03 (−0,01 bis 0,08) | 12 % |
| zusammenfuehrung | 0,17 ± 0,03 | 1,49 (1,19 bis 1,85) | 0,01 (−0,02 bis 0,06) | 19 % |
| sicherheit | 0,16 ± 0,04 | 1,77 (1,36 bis 2,34) | −0,01 (−0,02 bis 0,02) | 6 % |
| perspektiven | 0,16 ± 0,04 | 2,50 (1,91 bis 3,13) | −0,02 (−0,04 bis 0,01) | 19 % |
| anwendungsfeld | 0,15 ± 0,03 | 2,57 (2,23 bis 2,87) | −0,03 (−0,08 bis 0,02) | 67 % |
| entdeckbarkeit | 0,14 ± 0,04 | 3,58 (3,08 bis 4,12) | 0,01 (−0,03 bis 0,05) | 24 % |
| zerlegbarkeit | 0,14 ± 0,03 | 1,13 (0,79 bis 1,46) | −0,02 (−0,06 bis 0,02) | 13 % |
| lernwegorganisation | 0,14 ± 0,04 | 2,15 (1,47 bis 2,64) | −0,05 (−0,08 bis −0,02) | 45 % |
| abhaengigkeit | 0,13 ± 0,03 | 1,70 (1,36 bis 2,05) | −0,03 (−0,05 bis −0,01) | 23 % |
| regelung | 0,12 ± 0,02 | 1,79 (1,31 bis 2,20) | −0,00 (−0,04 bis 0,04) | 26 % |
| input | 0,11 ± 0,02 | 1,22 (0,98 bis 1,43) | 0,01 (−0,02 bis 0,05) | 18 % |
| oeffentlichkeit | 0,10 ± 0,03 | 1,42 (1,18 bis 1,70) | −0,03 (−0,05 bis 0,01) | 30 % |
| vorgaben | 0,10 ± 0,01 | 0,38 (0,19 bis 0,68) | 0,01 (−0,02 bis 0,03) | 3 % |
| arbeitsteilung | 0,10 ± 0,02 | 1,48 (1,20 bis 1,81) | −0,02 (−0,05 bis 0,02) | 54 % |
| rueckmeldeform | 0,09 ± 0,01 | 0,76 (0,48 bis 1,09) | 0,01 (−0,02 bis 0,03) | 5 % |
| zusammenarbeit | 0,09 ± 0,03 | 1,63 (1,11 bis 2,12) | −0,05 (−0,08 bis −0,01) | 46 % |
| problemfunktion | 0,09 ± 0,02 | 1,02 (0,76 bis 1,26) | −0,03 (−0,06 bis 0,02) | 22 % |
| bewegungsmuster | 0,09 ± 0,01 | 0,80 (0,55 bis 1,04) | 0,00 (−0,03 bis 0,04) | 10 % |
| affektives-ziel | 0,08 ± 0,02 | 2,04 (1,66 bis 2,47) | −0,02 (−0,06 bis 0,03) | 28 % |
| ergebnistraeger | 0,08 ± 0,03 | 1,53 (1,26 bis 1,80) | −0,04 (−0,08 bis −0,01) | 35 % |
| rolle | 0,08 ± 0,01 | 0,62 (0,41 bis 0,87) | −0,00 (−0,04 bis 0,02) | 11 % |
| anleitung | 0,06 ± 0,02 | 1,69 (1,40 bis 1,99) | −0,04 (−0,09 bis 0,00) | 91 % |
| loesungsweg | 0,05 ± 0,02 | 1,02 (0,79 bis 1,30) | −0,02 (−0,05 bis 0,00) | 17 % |
| begleitziel | 0,04 ± 0,02 | 1,07 (0,76 bis 1,43) | −0,05 (−0,08 bis −0,01) | 18 % |
| gruppenbildung | 0,04 ± 0,02 | 0,82 (0,57 bis 1,12) | −0,04 (−0,06 bis −0,02) | 19 % |
| aktivierung | 0,03 ± 0,01 | 0,51 (0,34 bis 0,65) | −0,02 (−0,07 bis 0,02) | 31 % |
| entscheidungsrecht | 0,03 ± 0,01 | 0,97 (0,75 bis 1,23) | −0,02 (−0,06 bis 0,02) | 34 % |
| granularitaet | 0,03 ± 0,01 | 0,75 (0,53 bis 0,96) | −0,04 (−0,10 bis 0,02) | 60 % |
| reflexion | 0,03 ± 0,01 | 0,66 (0,42 bis 0,99) | −0,02 (−0,05 bis 0,00) | 15 % |
| differenzierung | 0,02 ± 0,01 | 0,60 (0,42 bis 0,75) | −0,05 (−0,08 bis −0,02) | 36 % |
| informationsfluss | 0,02 ± 0,03 | 1,35 (1,12 bis 1,60) | −0,04 (−0,07 bis −0,01) | 25 % |
| konzentration | 0,01 ± 0,01 | 0,27 (0,16 bis 0,41) | 0,00 (−0,02 bis 0,03) | 8 % |
| transfer | 0,01 ± 0,01 | 0,51 (0,34 bis 0,75) | −0,01 (−0,05 bis 0,03) | 15 % |
| heterogenitaet | 0,01 ± 0,00 | 0,16 (0,10 bis 0,23) | −0,01 (−0,03 bis 0,01) | 5 % |
| nachbereitung | 0,01 ± 0,00 | 0,14 (0,09 bis 0,22) | −0,01 (−0,03 bis 0,01) | 6 % |
| unterstuetzung | 0,01 ± 0,00 | 0,23 (0,12 bis 0,43) | −0,01 (−0,03 bis 0,02) | 7 % |
| vorwissen | 0,00 ± 0,01 | 0,32 (0,22 bis 0,48) | −0,02 (−0,06 bis 0,01) | 23 % |
| fehlvorstellungen | −0,00 ± 0,00 | 0,02 (−0,02 bis 0,08) | 0,00 (−0,01 bis 0,03) | 3 % |
| phasenfolge | 0,00 ± 0,01 | 0,60 (0,47 bis 0,81) | −0,04 (−0,08 bis −0,01) | 95 % |
| aufwand | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 0 % |
| gruppensituation | −0,00 ± 0,00 | 0,22 (0,11 bis 0,38) | −0,02 (−0,03 bis 0,00) | 4 % |
| selbststaendigkeit | −0,01 ± 0,00 | 0,04 (0,02 bis 0,11) | −0,00 (−0,02 bis 0,01) | 3 % |
| motivation | −0,01 ± 0,00 | 0,00 (−0,01 bis 0,03) | −0,01 (−0,01 bis −0,00) | 1 % |
| personal | −0,01 ± 0,00 | 0,01 (−0,00 bis 0,03) | −0,01 (−0,01 bis −0,00) | 1 % |
| gruppengroesse | −0,02 ± 0,01 | 0,17 (0,07 bis 0,27) | −0,04 (−0,07 bis −0,01) | 56 % |
| foerderbedarf | −0,02 ± 0,00 | 0,04 (0,00 bis 0,09) | −0,03 (−0,04 bis −0,01) | 4 % |

33 der 94 Merkmale haben einen Shapley-Wert unter 0,1.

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
| spielform | 0,66 ± 0,09 | 4,31 (3,60 bis 5,13) | 0,08 (0,01 bis 0,18) | 61 % |
| wer-mit-wem | 0,61 ± 0,07 | 3,94 (3,46 bis 4,61) | 0,07 (−0,02 bis 0,18) | 56 % |
| kompetenzbereich | 0,57 ± 0,13 | 9,61 (8,81 bis 10,63) | −0,02 (−0,09 bis 0,06) | 86 % |
| produktart | 0,55 ± 0,10 | 5,80 (4,91 bis 6,61) | −0,06 (−0,14 bis 0,03) | 54 % |
| wissensquelle | 0,55 ± 0,12 | 6,09 (5,45 bis 6,61) | −0,07 (−0,16 bis 0,03) | 74 % |
| lernzielniveau | 0,47 ± 0,12 | 6,94 (6,08 bis 7,60) | −0,08 (−0,14 bis 0,00) | 95 % |
| sozialform | 0,47 ± 0,05 | 3,68 (3,25 bis 4,22) | 0,01 (−0,07 bis 0,12) | 100 % |
| ausdruck | 0,42 ± 0,09 | 4,59 (4,12 bis 5,15) | −0,05 (−0,12 bis 0,03) | 72 % |
| lernwegorganisation | 0,38 ± 0,05 | 2,79 (2,27 bis 3,32) | 0,01 (−0,06 bis 0,10) | 45 % |
| anleitung | 0,36 ± 0,04 | 3,21 (2,66 bis 3,86) | 0,06 (−0,01 bis 0,14) | 91 % |
| informationsverteilung | 0,36 ± 0,07 | 3,65 (3,04 bis 4,18) | −0,07 (−0,12 bis −0,01) | 48 % |
| praxis | 0,36 ± 0,07 | 4,31 (3,56 bis 4,93) | −0,01 (−0,06 bis 0,07) | 62 % |
| lernendenrolle | 0,34 ± 0,05 | 2,63 (2,02 bis 3,16) | 0,10 (0,06 bis 0,15) | 16 % |
| uebung | 0,33 ± 0,07 | 3,56 (3,04 bis 4,03) | −0,03 (−0,06 bis 0,02) | 18 % |
| anlass | 0,33 ± 0,04 | 2,80 (2,35 bis 3,26) | 0,09 (−0,01 bis 0,19) | 91 % |
| rolle | 0,33 ± 0,04 | 2,05 (1,59 bis 2,60) | −0,01 (−0,06 bis 0,04) | 11 % |
| wissensart | 0,31 ± 0,07 | 3,93 (3,60 bis 4,26) | 0,04 (−0,02 bis 0,14) | 68 % |
| problemfunktion | 0,30 ± 0,03 | 1,64 (1,29 bis 1,97) | 0,05 (−0,01 bis 0,16) | 22 % |
| darstellungsform | 0,29 ± 0,05 | 2,28 (1,75 bis 2,94) | −0,00 (−0,07 bis 0,08) | 28 % |
| problemstruktur | 0,29 ± 0,07 | 3,81 (3,40 bis 4,23) | −0,02 (−0,10 bis 0,06) | 58 % |
| strittigkeit | 0,29 ± 0,07 | 4,28 (3,72 bis 5,04) | −0,02 (−0,09 bis 0,05) | 53 % |
| vorlauf | 0,27 ± 0,01 | 0,69 (0,33 bis 1,11) | 0,06 (−0,00 bis 0,14) | 100 % |
| erfahrungslernen | 0,25 ± 0,04 | 3,22 (2,83 bis 3,53) | 0,02 (−0,05 bis 0,10) | 45 % |
| anforderungsbereich | 0,25 ± 0,06 | 3,91 (3,45 bis 4,24) | −0,01 (−0,07 bis 0,09) | 62 % |
| begleitziel | 0,25 ± 0,01 | 1,06 (0,84 bis 1,33) | 0,17 (0,09 bis 0,33) | 18 % |
| sprachanforderung | 0,22 ± 0,05 | 2,86 (2,50 bis 3,37) | 0,01 (−0,07 bis 0,10) | 43 % |
| aktivitaet | 0,22 ± 0,04 | 3,06 (2,51 bis 3,61) | 0,00 (−0,05 bis 0,08) | 57 % |
| repraesentation | 0,20 ± 0,04 | 2,27 (1,91 bis 2,62) | 0,01 (−0,06 bis 0,08) | 97 % |
| vorliebe | 0,20 ± 0,03 | 1,95 (1,59 bis 2,40) | 0,02 (−0,03 bis 0,08) | 8 % |
| komplexitaet | 0,19 ± 0,04 | 2,45 (2,14 bis 2,84) | −0,01 (−0,11 bis 0,08) | 60 % |
| entdeckbarkeit | 0,18 ± 0,06 | 3,92 (3,43 bis 4,47) | −0,04 (−0,09 bis 0,04) | 24 % |
| weltbezug | 0,18 ± 0,04 | 3,05 (2,76 bis 3,44) | −0,02 (−0,07 bis 0,05) | 100 % |
| beurteilung | 0,16 ± 0,02 | 1,05 (0,61 bis 1,55) | 0,01 (−0,02 bis 0,03) | 5 % |
| kreativitaet | 0,15 ± 0,05 | 2,64 (2,12 bis 3,11) | −0,07 (−0,11 bis −0,03) | 26 % |
| aufhaenger | 0,15 ± 0,03 | 2,08 (1,63 bis 2,40) | −0,02 (−0,10 bis 0,05) | 40 % |
| anwendungsfeld | 0,15 ± 0,03 | 2,21 (1,85 bis 2,50) | −0,03 (−0,10 bis 0,03) | 67 % |
| arbeitsteilung | 0,14 ± 0,02 | 1,21 (0,90 bis 1,48) | −0,04 (−0,09 bis 0,03) | 54 % |
| input | 0,12 ± 0,03 | 1,77 (1,32 bis 2,12) | −0,02 (−0,06 bis 0,02) | 18 % |
| perspektiven | 0,11 ± 0,04 | 2,59 (2,03 bis 3,16) | −0,03 (−0,08 bis 0,04) | 19 % |
| zusammenarbeit | 0,10 ± 0,02 | 1,15 (0,80 bis 1,43) | −0,06 (−0,09 bis −0,00) | 46 % |
| ergebnistraeger | 0,09 ± 0,03 | 1,26 (1,09 bis 1,44) | −0,06 (−0,09 bis −0,01) | 35 % |
| abhaengigkeit | 0,08 ± 0,02 | 1,19 (0,86 bis 1,45) | −0,03 (−0,05 bis −0,01) | 23 % |
| rueckmeldeform | 0,08 ± 0,01 | 0,75 (0,50 bis 1,03) | −0,01 (−0,03 bis 0,01) | 5 % |
| informationsfluss | 0,08 ± 0,03 | 1,55 (1,34 bis 1,81) | −0,05 (−0,08 bis −0,01) | 25 % |
| zerlegbarkeit | 0,07 ± 0,01 | 0,71 (0,47 bis 0,93) | −0,00 (−0,04 bis 0,06) | 13 % |
| transfer | 0,07 ± 0,02 | 1,21 (0,82 bis 1,70) | −0,05 (−0,10 bis −0,00) | 15 % |
| zusammenfuehrung | 0,07 ± 0,02 | 1,08 (0,80 bis 1,44) | −0,05 (−0,10 bis 0,01) | 19 % |
| loesungsweg | 0,06 ± 0,01 | 0,85 (0,65 bis 1,07) | −0,00 (−0,04 bis 0,05) | 17 % |
| rueckmeldung | 0,06 ± 0,02 | 1,15 (0,89 bis 1,49) | −0,05 (−0,08 bis −0,03) | 12 % |
| regelung | 0,05 ± 0,02 | 1,15 (0,74 bis 1,50) | −0,05 (−0,11 bis 0,01) | 26 % |
| entscheidungsrecht | 0,05 ± 0,02 | 0,83 (0,57 bis 1,07) | −0,04 (−0,08 bis 0,01) | 34 % |
| diskurs | 0,05 ± 0,04 | 3,27 (2,79 bis 3,76) | −0,09 (−0,13 bis −0,04) | 42 % |
| unterstuetzung | 0,05 ± 0,01 | 0,43 (0,22 bis 0,74) | −0,01 (−0,05 bis 0,01) | 7 % |
| sicherung | 0,04 ± 0,01 | 0,42 (0,18 bis 0,66) | −0,03 (−0,05 bis −0,00) | 4 % |
| affektives-ziel | 0,04 ± 0,03 | 1,69 (1,28 bis 2,05) | −0,08 (−0,12 bis −0,04) | 28 % |
| phasenfolge | 0,04 ± 0,01 | 0,78 (0,54 bis 1,05) | −0,04 (−0,09 bis 0,00) | 95 % |
| vorwissen | 0,04 ± 0,02 | 0,96 (0,62 bis 1,30) | −0,06 (−0,08 bis −0,03) | 23 % |
| lernort | 0,04 ± 0,03 | 1,78 (1,47 bis 2,06) | −0,05 (−0,10 bis 0,01) | 50 % |
| vorgaben | 0,04 ± 0,01 | 0,42 (0,15 bis 0,69) | 0,00 (−0,01 bis 0,02) | 3 % |
| aktivierung | 0,03 ± 0,01 | 0,66 (0,46 bis 0,84) | −0,02 (−0,04 bis 0,01) | 31 % |
| bewegungsmuster | 0,03 ± 0,01 | 0,50 (0,32 bis 0,69) | −0,00 (−0,03 bis 0,02) | 10 % |
| reflexion | 0,03 ± 0,00 | 0,34 (0,23 bis 0,50) | 0,00 (−0,03 bis 0,05) | 15 % |
| fehlvorstellungen | 0,03 ± 0,00 | 0,03 (−0,01 bis 0,07) | 0,04 (0,01 bis 0,07) | 3 % |
| differenzierung | 0,03 ± 0,01 | 0,48 (0,36 bis 0,64) | −0,03 (−0,08 bis 0,04) | 36 % |
| nachbereitung | 0,02 ± 0,00 | 0,16 (0,08 bis 0,25) | 0,01 (−0,02 bis 0,04) | 6 % |
| material | 0,02 ± 0,05 | 3,35 (2,97 bis 3,77) | −0,18 (−0,24 bis −0,13) | 78 % |
| gruppenbildung | 0,01 ± 0,01 | 0,56 (0,40 bis 0,81) | −0,01 (−0,04 bis 0,01) | 19 % |
| oeffentlichkeit | 0,01 ± 0,02 | 1,14 (0,90 bis 1,40) | −0,06 (−0,09 bis −0,01) | 30 % |
| personal | 0,01 ± 0,00 | 0,04 (−0,00 bis 0,16) | 0,01 (−0,00 bis 0,02) | 1 % |
| motivation | 0,01 ± 0,00 | 0,03 (0,01 bis 0,11) | 0,01 (0,00 bis 0,02) | 1 % |
| selbststaendigkeit | 0,01 ± 0,00 | 0,09 (0,03 bis 0,18) | 0,00 (−0,02 bis 0,04) | 3 % |
| aufwand | −0,00 ± 0,00 | −0,00 (−0,00 bis −0,00) | −0,00 (−0,00 bis 0,00) | 0 % |
| sicherheit | −0,00 ± 0,01 | 0,41 (0,24 bis 0,65) | −0,02 (−0,04 bis −0,01) | 6 % |
| stoffumfang | −0,00 ± 0,01 | 0,85 (0,63 bis 1,11) | −0,06 (−0,10 bis −0,03) | 90 % |
| gruppengroesse | −0,01 ± 0,00 | 0,20 (0,09 bis 0,32) | −0,03 (−0,07 bis 0,01) | 56 % |
| heterogenitaet | −0,02 ± 0,00 | 0,11 (0,03 bis 0,19) | −0,02 (−0,04 bis 0,01) | 5 % |
| gruppensituation | −0,02 ± 0,00 | 0,08 (0,03 bis 0,26) | −0,02 (−0,04 bis 0,00) | 4 % |
| foerderbedarf | −0,03 ± 0,00 | 0,05 (−0,01 bis 0,13) | −0,03 (−0,05 bis −0,01) | 4 % |
| konzentration | −0,04 ± 0,01 | 0,20 (0,11 bis 0,31) | −0,06 (−0,09 bis −0,04) | 8 % |
| granularitaet | −0,04 ± 0,01 | 0,54 (0,36 bis 0,70) | −0,09 (−0,15 bis −0,04) | 60 % |

40 der 95 Merkmale haben einen Shapley-Wert unter 0,1.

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
| spielform | 0,29 ± 0,02 | 1,97 (1,54 bis 2,48) | 0,05 (−0,01 bis 0,11) | 68 % |
| lernendenrolle | 0,28 ± 0,02 | 2,15 (1,69 bis 2,62) | 0,05 (−0,00 bis 0,09) | 64 % |
| wissensquelle | 0,27 ± 0,04 | 3,39 (2,82 bis 4,04) | −0,03 (−0,09 bis 0,03) | 86 % |
| interaktion | 0,26 ± 0,02 | 1,46 (1,11 bis 1,86) | 0,06 (0,01 bis 0,10) | 82 % |
| repraesentation | 0,25 ± 0,02 | 1,72 (1,32 bis 2,09) | 0,05 (0,00 bis 0,10) | 99 % |
| fachbereich | 0,23 ± 0,03 | 2,57 (2,08 bis 3,10) | 0,00 (−0,07 bis 0,08) | 100 % |
| ausgangspunkt | 0,21 ± 0,03 | 2,07 (1,80 bis 2,36) | 0,00 (−0,04 bis 0,05) | 100 % |
| lernprozess | 0,21 ± 0,03 | 2,28 (1,92 bis 2,64) | −0,01 (−0,07 bis 0,05) | 100 % |
| wer-mit-wem | 0,19 ± 0,02 | 1,22 (0,91 bis 1,61) | 0,04 (−0,01 bis 0,09) | 65 % |
| sicherheit | 0,19 ± 0,02 | 1,42 (0,86 bis 1,99) | 0,07 (0,00 bis 0,15) | 6 % |
| vorliebe | 0,18 ± 0,01 | 1,21 (0,79 bis 1,65) | 0,04 (0,01 bis 0,07) | 15 % |
| arbeitsteilung | 0,17 ± 0,01 | 1,06 (0,76 bis 1,39) | −0,00 (−0,04 bis 0,04) | 63 % |
| erfahrungslernen | 0,17 ± 0,02 | 1,61 (1,25 bis 2,00) | 0,01 (−0,05 bis 0,05) | 72 % |
| erkenntnisweg | 0,15 ± 0,02 | 1,76 (1,43 bis 2,05) | −0,01 (−0,05 bis 0,05) | 62 % |
| zielart | 0,15 ± 0,02 | 2,07 (1,76 bis 2,42) | 0,00 (−0,05 bis 0,06) | 100 % |
| stundenprodukt | 0,14 ± 0,01 | 1,26 (0,95 bis 1,50) | 0,01 (−0,05 bis 0,06) | 100 % |
| perspektiven | 0,14 ± 0,01 | 1,13 (0,87 bis 1,35) | 0,03 (−0,03 bis 0,13) | 47 % |
| lernwegorganisation | 0,13 ± 0,01 | 1,04 (0,77 bis 1,42) | 0,01 (−0,04 bis 0,06) | 76 % |
| aufhaenger | 0,12 ± 0,01 | 0,89 (0,65 bis 1,12) | −0,00 (−0,08 bis 0,09) | 80 % |
| kompetenzbereich | 0,12 ± 0,03 | 1,93 (1,55 bis 2,26) | −0,01 (−0,07 bis 0,06) | 98 % |
| lernort | 0,12 ± 0,02 | 1,45 (1,09 bis 1,85) | 0,02 (−0,04 bis 0,08) | 46 % |
| bewegungsmuster | 0,12 ± 0,01 | 0,50 (0,35 bis 0,67) | 0,03 (−0,03 bis 0,10) | 46 % |
| rolle | 0,11 ± 0,01 | 0,83 (0,60 bis 1,21) | 0,01 (−0,05 bis 0,08) | 78 % |
| sozialformwechsel | 0,11 ± 0,01 | 0,87 (0,62 bis 1,25) | 0,03 (−0,02 bis 0,09) | 49 % |
| problemstruktur | 0,10 ± 0,02 | 1,32 (1,08 bis 1,61) | −0,02 (−0,06 bis 0,01) | 99 % |
| zusammenfuehrung | 0,10 ± 0,01 | 0,70 (0,55 bis 0,90) | −0,00 (−0,05 bis 0,05) | 30 % |
| reihenfolge | 0,10 ± 0,01 | 1,43 (1,13 bis 1,75) | 0,00 (−0,07 bis 0,08) | 87 % |
| sprachanforderung | 0,10 ± 0,01 | 1,13 (0,89 bis 1,43) | 0,02 (−0,04 bis 0,09) | 68 % |
| wissensart | 0,09 ± 0,01 | 0,93 (0,70 bis 1,23) | −0,00 (−0,07 bis 0,05) | 98 % |
| zusammenarbeit | 0,09 ± 0,01 | 0,87 (0,64 bis 1,16) | 0,01 (−0,04 bis 0,05) | 83 % |
| abhaengigkeit | 0,09 ± 0,01 | 0,85 (0,63 bis 1,09) | 0,01 (−0,02 bis 0,06) | 71 % |
| aktivitaet | 0,08 ± 0,01 | 0,80 (0,60 bis 1,02) | 0,01 (−0,04 bis 0,07) | 95 % |
| strittigkeit | 0,08 ± 0,02 | 1,66 (1,38 bis 1,93) | −0,07 (−0,12 bis −0,01) | 79 % |
| regelung | 0,06 ± 0,01 | 0,97 (0,64 bis 1,27) | −0,02 (−0,07 bis 0,03) | 63 % |
| anleitung | 0,06 ± 0,00 | 0,39 (0,24 bis 0,60) | 0,03 (−0,01 bis 0,07) | 100 % |
| rueckmeldung | 0,06 ± 0,00 | 0,31 (0,18 bis 0,46) | 0,04 (−0,01 bis 0,09) | 20 % |
| zerlegbarkeit | 0,06 ± 0,01 | 0,70 (0,49 bis 0,92) | −0,02 (−0,08 bis 0,03) | 55 % |
| komplexitaet | 0,06 ± 0,01 | 1,08 (0,84 bis 1,38) | −0,02 (−0,07 bis 0,03) | 91 % |
| anlass | 0,05 ± 0,01 | 0,79 (0,58 bis 0,99) | −0,03 (−0,08 bis 0,03) | 100 % |
| entdeckbarkeit | 0,05 ± 0,01 | 0,75 (0,55 bis 0,94) | −0,01 (−0,05 bis 0,04) | 59 % |
| diskurs | 0,04 ± 0,01 | 0,91 (0,69 bis 1,20) | −0,02 (−0,07 bis 0,02) | 65 % |
| rueckmeldeform | 0,04 ± 0,00 | 0,34 (0,21 bis 0,47) | 0,01 (−0,02 bis 0,04) | 16 % |
| kreativitaet | 0,04 ± 0,01 | 0,78 (0,57 bis 0,98) | −0,01 (−0,05 bis 0,03) | 63 % |
| lernzielniveau | 0,03 ± 0,01 | 1,13 (0,90 bis 1,42) | −0,06 (−0,11 bis −0,00) | 98 % |
| weltbezug | 0,03 ± 0,01 | 0,96 (0,79 bis 1,13) | −0,01 (−0,06 bis 0,07) | 100 % |
| loesungsweg | 0,03 ± 0,00 | 0,46 (0,29 bis 0,66) | 0,00 (−0,03 bis 0,04) | 19 % |
| beteiligung | 0,02 ± 0,00 | 0,27 (0,13 bis 0,48) | 0,01 (−0,04 bis 0,05) | 55 % |
| beurteilung | 0,02 ± 0,00 | 0,06 (0,03 bis 0,11) | 0,01 (−0,01 bis 0,04) | 6 % |
| input | 0,02 ± 0,01 | 0,40 (0,26 bis 0,62) | −0,02 (−0,08 bis 0,03) | 57 % |
| unterstuetzung | 0,02 ± 0,00 | 0,01 (−0,06 bis 0,10) | 0,01 (−0,03 bis 0,05) | 22 % |
| oeffentlichkeit | 0,01 ± 0,01 | 0,51 (0,37 bis 0,64) | −0,01 (−0,05 bis 0,03) | 34 % |
| sicherung | 0,01 ± 0,00 | 0,14 (0,06 bis 0,22) | −0,00 (−0,04 bis 0,03) | 19 % |
| selbststaendigkeit | 0,01 ± 0,00 | 0,08 (0,02 bis 0,18) | 0,01 (−0,01 bis 0,02) | 3 % |
| ergebnistraeger | 0,01 ± 0,01 | 0,55 (0,38 bis 0,73) | −0,06 (−0,10 bis −0,02) | 59 % |
| gruppenbildung | 0,01 ± 0,01 | 0,36 (0,23 bis 0,50) | −0,00 (−0,04 bis 0,03) | 34 % |
| anforderungsbereich | 0,01 ± 0,01 | 0,64 (0,45 bis 0,89) | −0,02 (−0,06 bis 0,02) | 95 % |
| problemfunktion | 0,01 ± 0,00 | 0,19 (0,09 bis 0,33) | −0,01 (−0,05 bis 0,03) | 22 % |
| aufwand | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 0 % |
| motivation | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 0 % |
| personal | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 1 % |
| anwendungsfeld | −0,00 ± 0,01 | 0,55 (0,38 bis 0,77) | −0,02 (−0,09 bis 0,04) | 92 % |
| vorgaben | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | −0,00 (−0,01 bis 0,00) | 1 % |
| vorlauf | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | −0,00 (−0,01 bis 0,00) | 100 % |
| fehlvorstellungen | −0,00 ± 0,00 | −0,00 (−0,02 bis 0,02) | −0,00 (−0,01 bis 0,01) | 3 % |
| gruppensituation | −0,01 ± 0,00 | −0,00 (−0,02 bis 0,01) | −0,00 (−0,01 bis 0,00) | 3 % |
| planungsprofil | −0,01 ± 0,00 | 0,03 (−0,01 bis 0,08) | −0,01 (−0,03 bis 0,02) | 96 % |
| foerderbedarf | −0,01 ± 0,00 | −0,01 (−0,03 bis 0,01) | −0,00 (−0,01 bis 0,01) | 3 % |
| informationsfluss | −0,01 ± 0,00 | 0,36 (0,23 bis 0,48) | −0,03 (−0,06 bis 0,01) | 27 % |
| entscheidungsrecht | −0,01 ± 0,00 | 0,13 (0,06 bis 0,22) | −0,01 (−0,05 bis 0,02) | 97 % |
| affektives-ziel | −0,01 ± 0,00 | 0,38 (0,28 bis 0,49) | −0,03 (−0,07 bis 0,02) | 31 % |
| begleitziel | −0,02 ± 0,00 | 0,09 (0,03 bis 0,16) | −0,01 (−0,04 bis 0,03) | 19 % |
| gruppengroesse | −0,02 ± 0,00 | 0,01 (−0,04 bis 0,08) | −0,01 (−0,06 bis 0,03) | 46 % |
| heterogenitaet | −0,02 ± 0,00 | −0,01 (−0,03 bis 0,01) | −0,01 (−0,02 bis −0,00) | 4 % |
| stoffumfang | −0,02 ± 0,01 | 0,32 (0,16 bis 0,50) | −0,05 (−0,09 bis 0,00) | 99 % |
| aktivierung | −0,02 ± 0,00 | 0,06 (−0,04 bis 0,16) | −0,02 (−0,06 bis 0,02) | 43 % |
| nachbereitung | −0,02 ± 0,00 | −0,01 (−0,04 bis 0,01) | −0,01 (−0,03 bis 0,01) | 5 % |
| konzentration | −0,02 ± 0,00 | 0,04 (0,00 bis 0,09) | −0,02 (−0,03 bis 0,01) | 9 % |
| uebung | −0,02 ± 0,01 | 0,56 (0,33 bis 0,77) | −0,05 (−0,10 bis 0,01) | 52 % |
| reflexion | −0,03 ± 0,00 | 0,10 (0,03 bis 0,17) | −0,04 (−0,08 bis −0,00) | 26 % |
| vorwissen | −0,03 ± 0,00 | 0,02 (−0,06 bis 0,09) | −0,02 (−0,05 bis 0,01) | 25 % |
| phasenfolge | −0,03 ± 0,00 | 0,17 (0,06 bis 0,30) | −0,04 (−0,10 bis 0,00) | 97 % |
| differenzierung | −0,04 ± 0,00 | 0,14 (0,02 bis 0,25) | −0,06 (−0,11 bis 0,01) | 40 % |
| stundenfunktion | −0,05 ± 0,00 | 0,33 (0,19 bis 0,53) | −0,04 (−0,08 bis 0,01) | 100 % |
| transfer | −0,06 ± 0,00 | 0,20 (0,07 bis 0,36) | −0,06 (−0,11 bis −0,01) | 39 % |
| bildungsstufe | −0,07 ± 0,00 | 0,01 (−0,10 bis 0,13) | −0,06 (−0,13 bis 0,02) | 85 % |
| granularitaet | −0,10 ± 0,00 | −0,08 (−0,23 bis 0,06) | −0,07 (−0,16 bis −0,00) | 49 % |

61 der 101 Merkmale haben einen Shapley-Wert unter 0,1.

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
| weltbezug | 0,67 ± 0,08 | 5,61 (3,32 bis 7,36) | 0,27 (−0,11 bis 0,56) | 100 % |
| vorlauf | 0,64 ± 0,02 | 1,47 (0,25 bis 4,12) | 0,38 (0,15 bis 0,73) | 100 % |
| lernendenrolle | 0,56 ± 0,15 | 7,83 (4,36 bis 11,08) | −0,06 (−0,31 bis 0,13) | 63 % |
| ausdruck | 0,55 ± 0,03 | 4,41 (2,13 bis 7,68) | 0,18 (−0,05 bis 0,43) | 86 % |
| produktart | 0,54 ± 0,07 | 3,97 (1,35 bis 6,02) | 0,18 (−0,05 bis 0,55) | 78 % |
| ausgangspunkt | 0,53 ± 0,14 | 7,50 (4,08 bis 10,63) | −0,17 (−0,39 bis 0,03) | 100 % |
| darstellungsform | 0,49 ± 0,05 | 3,02 (1,33 bis 4,90) | 0,12 (−0,06 bis 0,31) | 38 % |
| praxis | 0,48 ± 0,20 | 10,35 (7,50 bis 14,46) | −0,14 (−0,46 bis 0,09) | 97 % |
| regelung | 0,45 ± 0,12 | 6,56 (3,73 bis 10,94) | 0,15 (−0,09 bis 0,45) | 70 % |
| begleitziel | 0,41 ± 0,03 | 1,92 (0,55 bis 4,25) | 0,14 (−0,04 bis 0,37) | 23 % |
| erfahrungslernen | 0,29 ± 0,06 | 2,94 (1,32 bis 4,81) | −0,11 (−0,41 bis 0,12) | 86 % |
| repraesentation | 0,25 ± 0,04 | 2,96 (1,56 bis 5,13) | 0,04 (−0,26 bis 0,35) | 100 % |
| abhaengigkeit | 0,24 ± 0,08 | 4,37 (2,29 bis 6,79) | 0,08 (−0,18 bis 0,39) | 72 % |
| perspektiven | 0,20 ± 0,12 | 8,69 (6,46 bis 11,66) | −0,10 (−0,33 bis 0,12) | 59 % |
| anlass | 0,20 ± 0,04 | 2,06 (0,97 bis 4,92) | 0,02 (−0,22 bis 0,31) | 100 % |
| interaktion | 0,20 ± 0,13 | 6,86 (4,45 bis 10,33) | −0,16 (−0,30 bis −0,03) | 80 % |
| vorliebe | 0,16 ± 0,02 | 2,90 (1,09 bis 5,27) | 0,07 (−0,02 bis 0,23) | 19 % |
| problemfunktion | 0,14 ± 0,02 | 1,20 (0,30 bis 2,95) | −0,00 (−0,21 bis 0,29) | 29 % |
| affektives-ziel | 0,13 ± 0,02 | 1,13 (0,12 bis 3,38) | −0,04 (−0,30 bis 0,13) | 34 % |
| rueckmeldung | 0,13 ± 0,01 | 0,40 (0,06 bis 1,31) | 0,05 (−0,04 bis 0,15) | 16 % |
| strittigkeit | 0,12 ± 0,11 | 6,86 (4,16 bis 11,00) | −0,15 (−0,46 bis 0,05) | 69 % |
| diskurs | 0,11 ± 0,06 | 5,03 (2,44 bis 7,08) | 0,03 (−0,11 bis 0,17) | 76 % |
| lernprozess | 0,11 ± 0,05 | 4,91 (2,43 bis 8,19) | −0,11 (−0,42 bis 0,08) | 100 % |
| konzentration | 0,11 ± 0,02 | 0,81 (0,18 bis 2,69) | 0,01 (−0,06 bis 0,11) | 9 % |
| sprachanforderung | 0,11 ± 0,04 | 3,68 (1,53 bis 5,90) | −0,05 (−0,21 bis 0,13) | 61 % |
| personal | 0,10 ± 0,01 | 0,30 (0,09 bis 1,05) | 0,05 (0,03 bis 0,14) | 1 % |
| wissensquelle | 0,09 ± 0,09 | 3,82 (1,76 bis 7,00) | −0,22 (−0,52 bis −0,00) | 76 % |
| zerlegbarkeit | 0,09 ± 0,03 | 1,10 (0,30 bis 2,16) | −0,03 (−0,20 bis 0,13) | 52 % |
| stundenprodukt | 0,09 ± 0,12 | 5,07 (2,79 bis 7,66) | −0,17 (−0,52 bis 0,11) | 100 % |
| kompetenzbereich | 0,08 ± 0,10 | 4,07 (1,57 bis 7,21) | −0,25 (−0,48 bis −0,02) | 96 % |
| rolle | 0,08 ± 0,06 | 4,40 (1,70 bis 7,61) | −0,01 (−0,31 bis 0,39) | 86 % |
| zusammenfuehrung | 0,05 ± 0,03 | 1,89 (0,40 bis 3,89) | 0,01 (−0,17 bis 0,33) | 40 % |
| rueckmeldeform | 0,05 ± 0,02 | 0,72 (−0,09 bis 2,19) | −0,03 (−0,11 bis 0,05) | 15 % |
| wer-mit-wem | 0,04 ± 0,08 | 7,26 (3,94 bis 10,96) | −0,05 (−0,18 bis 0,09) | 68 % |
| loesungsweg | 0,04 ± 0,01 | −0,00 (−0,27 bis 0,93) | 0,05 (−0,03 bis 0,20) | 12 % |
| heterogenitaet | 0,04 ± 0,00 | 0,04 (−0,14 bis 0,54) | 0,04 (−0,02 bis 0,11) | 4 % |
| stoffumfang | 0,04 ± 0,01 | 0,17 (−0,34 bis 0,68) | 0,03 (−0,26 bis 0,43) | 99 % |
| material | 0,02 ± 0,06 | 3,02 (1,23 bis 6,19) | −0,25 (−0,59 bis 0,00) | 76 % |
| ergebnistraeger | 0,01 ± 0,04 | 1,29 (0,47 bis 3,08) | −0,07 (−0,27 bis 0,11) | 61 % |
| entdeckbarkeit | 0,00 ± 0,02 | 0,85 (0,05 bis 2,47) | −0,02 (−0,19 bis 0,18) | 49 % |
| motivation | 0,00 ± 0,00 | −0,00 (−0,00 bis 0,01) | 0,00 (−0,00 bis 0,00) | 0 % |
| selbststaendigkeit | −0,00 ± 0,00 | −0,00 (−0,02 bis 0,02) | 0,01 (−0,01 bis 0,04) | 3 % |
| beurteilung | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,01) | 0,02 (−0,00 bis 0,04) | 3 % |
| informationsfluss | −0,00 ± 0,03 | 3,08 (0,92 bis 5,98) | −0,07 (−0,21 bis 0,04) | 32 % |
| vorgaben | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,01 bis −0,00) | 0 % |
| foerderbedarf | −0,01 ± 0,00 | 0,03 (−0,10 bis 0,55) | −0,01 (−0,03 bis 0,01) | 2 % |
| sicherheit | −0,01 ± 0,00 | −0,00 (−0,01 bis 0,01) | −0,00 (−0,01 bis 0,01) | 1 % |
| arbeitsteilung | −0,02 ± 0,03 | 0,87 (0,24 bis 1,89) | −0,11 (−0,28 bis 0,14) | 64 % |
| gruppensituation | −0,03 ± 0,00 | −0,00 (−0,02 bis 0,02) | −0,02 (−0,05 bis −0,01) | 1 % |
| anleitung | −0,03 ± 0,01 | 0,30 (0,01 bis 0,78) | 0,03 (−0,04 bis 0,12) | 100 % |
| kreativitaet | −0,03 ± 0,02 | 0,97 (0,25 bis 2,08) | −0,02 (−0,15 bis 0,26) | 59 % |
| wissensart | −0,04 ± 0,03 | 1,06 (0,23 bis 2,09) | −0,05 (−0,24 bis 0,12) | 98 % |
| stundenfunktion | −0,04 ± 0,01 | 0,30 (−0,13 bis 1,25) | −0,07 (−0,26 bis 0,07) | 100 % |
| oeffentlichkeit | −0,06 ± 0,01 | −0,02 (−0,33 bis 0,35) | −0,00 (−0,12 bis 0,16) | 41 % |
| differenzierung | −0,06 ± 0,01 | 0,38 (−0,06 bis 1,37) | 0,02 (−0,19 bis 0,28) | 36 % |
| lernzielniveau | −0,07 ± 0,03 | 2,32 (0,97 bis 4,23) | −0,06 (−0,27 bis 0,16) | 99 % |
| input | −0,07 ± 0,01 | 0,21 (−0,21 bis 1,29) | −0,02 (−0,16 bis 0,14) | 47 % |
| unterstuetzung | −0,08 ± 0,01 | 0,07 (−0,13 bis 0,40) | 0,01 (−0,10 bis 0,13) | 18 % |
| anforderungsbereich | −0,08 ± 0,01 | 0,82 (−0,03 bis 1,80) | −0,07 (−0,29 bis 0,17) | 91 % |
| granularitaet | −0,08 ± 0,02 | 0,07 (−0,43 bis 0,57) | 0,04 (−0,19 bis 0,35) | 54 % |
| nachbereitung | −0,08 ± 0,01 | −0,01 (−0,14 bis 0,13) | −0,05 (−0,12 bis 0,04) | 10 % |
| vorwissen | −0,09 ± 0,01 | −0,02 (−0,30 bis 0,30) | −0,03 (−0,11 bis 0,05) | 21 % |
| uebung | −0,09 ± 0,02 | 0,64 (0,18 bis 1,55) | 0,07 (−0,14 bis 0,26) | 41 % |
| anwendungsfeld | −0,10 ± 0,05 | 3,00 (1,43 bis 5,20) | −0,12 (−0,36 bis 0,12) | 88 % |
| beteiligung | −0,11 ± 0,01 | −0,05 (−0,33 bis 0,28) | −0,09 (−0,23 bis 0,07) | 51 % |
| sicherung | −0,12 ± 0,01 | 0,09 (−0,35 bis 0,98) | −0,03 (−0,15 bis 0,14) | 27 % |
| gruppenbildung | −0,12 ± 0,01 | 0,07 (−0,11 bis 0,46) | −0,03 (−0,13 bis 0,08) | 24 % |
| untersuchung | −0,12 ± 0,03 | 1,46 (0,23 bis 2,97) | −0,15 (−0,34 bis 0,01) | 38 % |
| reflexion | −0,12 ± 0,01 | 0,06 (−0,25 bis 0,55) | −0,02 (−0,20 bis 0,17) | 29 % |
| transfer | −0,14 ± 0,02 | 0,64 (0,14 bis 1,50) | −0,07 (−0,32 bis 0,18) | 40 % |
| phasenfolge | −0,15 ± 0,01 | −0,09 (−0,54 bis 0,27) | −0,08 (−0,21 bis 0,13) | 97 % |
| aktivierung | −0,16 ± 0,01 | 0,34 (−0,07 bis 1,28) | −0,14 (−0,25 bis −0,02) | 39 % |
| problemstruktur | −0,16 ± 0,03 | 1,66 (0,47 bis 3,69) | −0,08 (−0,39 bis 0,24) | 98 % |
| komplexitaet | −0,16 ± 0,01 | 1,41 (0,57 bis 2,63) | −0,12 (−0,28 bis 0,04) | 91 % |
| reihenfolge | −0,16 ± 0,03 | 0,74 (−0,15 bis 2,02) | −0,16 (−0,42 bis 0,09) | 91 % |
| bildungsstufe | −0,18 ± 0,03 | 0,12 (−0,25 bis 0,47) | 0,09 (−0,16 bis 0,43) | 81 % |
| sozialformwechsel | −0,20 ± 0,01 | −0,06 (−0,47 bis 0,71) | −0,11 (−0,25 bis 0,05) | 38 % |
| fachbereich | −0,20 ± 0,03 | 1,09 (−0,21 bis 2,94) | −0,01 (−0,30 bis 0,25) | 100 % |
| planungsprofil | −0,21 ± 0,01 | −0,12 (−0,29 bis 0,03) | −0,13 (−0,24 bis −0,02) | 91 % |
| gruppengroesse | −0,23 ± 0,01 | −0,05 (−0,41 bis 0,34) | −0,11 (−0,29 bis 0,05) | 48 % |
| erkenntnisweg | −0,24 ± 0,07 | 2,89 (1,01 bis 5,71) | −0,18 (−0,37 bis −0,01) | 54 % |
| aktivitaet | −0,30 ± 0,03 | 1,65 (0,49 bis 3,31) | −0,23 (−0,46 bis −0,06) | 98 % |
| entscheidungsrecht | −0,39 ± 0,01 | 0,04 (−0,43 bis 0,52) | −0,25 (−0,50 bis −0,04) | 93 % |
| aufhaenger | −0,51 ± 0,03 | 0,04 (−0,60 bis 1,26) | −0,32 (−0,65 bis −0,08) | 85 % |

59 der 99 Merkmale haben einen Shapley-Wert unter 0,1.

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
| anlass | 2,2 % | 0,00 (−0,40 bis 0,50) | 1 | 91 % |
| kompetenzbereich | 2,1 % | −0,20 (−0,70 bis 0,20) | 1 | 86 % |
| lernprozess | 1,9 % | 0,10 (−0,40 bis 0,50) | 1 | 75 % |
| facharbeitsweise | 1,8 % | −0,40 (−0,80 bis 0,00) | 1 | 92 % |
| anleitung | 1,6 % | 0,20 (−0,20 bis 0,50) | 1 | 91 % |
| komplexitaet | 1,6 % | 0,30 (−0,20 bis 0,90) | 1 | 60 % |
| weltbezug | 1,5 % | 0,00 (−0,30 bis 0,30) | 1 | 100 % |
| repraesentation | 1,4 % | −0,30 (−0,60 bis 0,00) | 1 | 97 % |
| aktivitaet | 1,2 % | 0,40 (−0,10 bis 0,90) | 1 | 57 % |
| anwendungsfeld | 1,2 % | −0,20 (−0,70 bis 0,30) | 1 | 67 % |
| anforderungsbereich | 1,2 % | 0,20 (−0,30 bis 0,70) | 1 | 62 % |
| problemstruktur | 1,1 % | 0,10 (−0,30 bis 0,60) | 1 | 58 % |
| strittigkeit | 1,1 % | 0,10 (−0,40 bis 0,50) | 1 | 53 % |
| sprachanforderung | 1,1 % | 0,00 (−0,70 bis 0,70) | 1 | 43 % |
| ansatz | 1,0 % | −0,30 (−0,60 bis 0,10) | 1 | 71 % |
| material | 1,0 % | −0,30 (−0,60 bis 0,00) | 1 | 78 % |
| wissensquelle | 1,0 % | −0,30 (−0,70 bis 0,00) | 1 | 74 % |
| ausdruck | 0,9 % | −0,20 (−0,50 bis 0,10) | 1 | 72 % |
| produktart | 0,9 % | −0,40 (−0,90 bis 0,10) | 1 | 54 % |
| erkenntnisweg | 0,8 % | −0,10 (−0,70 bis 0,30) | 1 | 54 % |
| erfahrungslernen | 0,8 % | −0,40 (−0,80 bis 0,00) | 1 | 45 % |
| verfahren | 0,8 % | −0,30 (−0,70 bis 0,00) | 1 | 50 % |
| informationsverteilung | 0,8 % | −0,10 (−0,50 bis 0,30) | 1 | 48 % |
| praxis | 0,8 % | −0,10 (−0,40 bis 0,30) | 1 | 62 % |
| aufhaenger | 0,8 % | −0,20 (−0,80 bis 0,40) | 1 | 40 % |
| spielform | 0,8 % | −0,10 (−0,40 bis 0,30) | 1 | 61 % |
| wer-mit-wem | 0,7 % | 0,10 (−0,40 bis 0,60) | 1 | 56 % |
| lernwegorganisation | 0,7 % | 0,50 (0,00 bis 1,10) | 1 | 45 % |
| zusammenarbeit | 0,7 % | 0,30 (−0,20 bis 0,70) | 1 | 46 % |
| aktivierung | 0,6 % | −0,40 (−0,90 bis 0,00) | 1 | 31 % |
| input | 0,6 % | −0,40 (−1,60 bis 0,90) | 1 | 18 % |
| reihenfolge | 0,6 % | −0,20 (−0,90 bis 0,40) | 1 | 32 % |
| untersuchung | 0,6 % | 0,20 (−0,10 bis 0,60) | 1 | 51 % |
| ergebnistraeger | 0,5 % | 0,10 (−0,30 bis 0,70) | 1 | 35 % |
| perspektiven | 0,5 % | 0,00 (−1,00 bis 1,00) | 1 | 19 % |
| kreativitaet | 0,4 % | 0,30 (−0,30 bis 1,00) | 1 | 26 % |
| darstellungsform | 0,4 % | −0,40 (−1,20 bis 0,10) | 1 | 28 % |
| problemfunktion | 0,4 % | 0,20 (−0,60 bis 0,90) | 1 | 22 % |
| regelung | 0,4 % | −0,30 (−0,90 bis 0,30) | 1 | 26 % |
| uebung | 0,3 % | 0,50 (−0,50 bis 1,40) | 1 | 18 % |
| zerlegbarkeit | 0,3 % | −1,50 (−3,00 bis −0,30) | 1 | 13 % |
| diskurs | 0,3 % | 0,00 (−0,40 bis 0,40) | 1 | 42 % |
| informationsfluss | 0,3 % | 0,00 (0,00 bis 0,00) | 1 | 25 % |
| sicherung | 0,3 % | 1,00 (−1,90 bis 3,80) | 1 | 4 % |
| entscheidungsrecht | 0,3 % | −0,10 (−0,60 bis 0,20) | 1 | 34 % |
| entdeckbarkeit | 0,2 % | −0,30 (−0,80 bis 0,00) | 1 | 24 % |
| vorwissen | 0,2 % | −0,20 (−0,70 bis 0,30) | 1 | 23 % |
| begleitziel | 0,2 % | 0,00 (−0,90 bis 0,90) | 1 | 18 % |
| loesungsweg | 0,2 % | −0,50 (−1,20 bis 0,00) | 1 | 17 % |
| rueckmeldung | 0,2 % | −0,60 (−1,90 bis 0,60) | 1 | 12 % |
| vorliebe | 0,2 % | −1,40 (−3,30 bis 0,00) | 1 | 8 % |
| lernendenrolle | 0,2 % | −0,30 (−1,00 bis 0,50) | 1 | 16 % |
| gruppenbildung | 0,2 % | 0,20 (0,00 bis 0,60) | 1 | 19 % |
| rolle | 0,2 % | −0,40 (−1,10 bis 0,00) | 1 | 11 % |
| abhaengigkeit | 0,2 % | −0,20 (−0,50 bis 0,00) | 1 | 23 % |
| zusammenfuehrung | 0,2 % | 0,20 (0,00 bis 0,60) | 1 | 19 % |
| beurteilung | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| heterogenitaet | 0,1 % | −1,50 (−3,80 bis 0,00) | 1 | 5 % |
| transfer | 0,1 % | −0,30 (−1,30 bis 0,50) | 1 | 15 % |
| bewegungsmuster | 0,1 % | −0,40 (−1,20 bis 0,00) | 1 | 10 % |
| reflexion | 0,1 % | 0,30 (0,00 bis 0,80) | 1 | 15 % |
| unterstuetzung | 0,1 % | −0,60 (−1,70 bis 0,00) | 1 | 7 % |
| granularitaet | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 60 % |
| lernort | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 50 % |
| phasenfolge | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 95 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 56 % |
| konzentration | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 8 % |
| vorgaben | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| affektives-ziel | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 28 % |
| fehlvorstellungen | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| arbeitsteilung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 54 % |
| sicherheit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| gruppensituation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| oeffentlichkeit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 30 % |
| rueckmeldeform | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| differenzierung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 36 % |
| selbststaendigkeit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| nachbereitung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| aufwand | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |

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
| wissensart | 3,8 % | −0,10 (−0,40 bis 0,10) | 1 | 68 % |
| wissensquelle | 3,8 % | −0,30 (−0,70 bis 0,10) | 1 | 74 % |
| stoffumfang | 3,7 % | −0,50 (−0,90 bis −0,10) | 1 | 90 % |
| komplexitaet | 3,3 % | −0,20 (−0,70 bis 0,30) | 1 | 60 % |
| material | 2,7 % | −0,10 (−0,50 bis 0,40) | 1 | 78 % |
| lernprozess | 2,6 % | −0,20 (−0,50 bis 0,20) | 1 | 75 % |
| anwendungsfeld | 2,4 % | −0,20 (−0,70 bis 0,30) | 1 | 67 % |
| facharbeitsweise | 2,4 % | −0,40 (−0,80 bis −0,10) | 1 | 92 % |
| erfahrungslernen | 2,4 % | −0,10 (−0,60 bis 0,40) | 1 | 45 % |
| anforderungsbereich | 2,4 % | −0,10 (−0,60 bis 0,30) | 1 | 62 % |
| reihenfolge | 2,1 % | 0,00 (−0,50 bis 0,60) | 1 | 32 % |
| erkenntnisweg | 2,0 % | −0,30 (−0,70 bis 0,10) | 1 | 54 % |
| praxis | 1,9 % | −0,30 (−0,60 bis 0,00) | 1 | 62 % |
| spielform | 1,9 % | 0,00 (−0,30 bis 0,30) | 1 | 61 % |
| wer-mit-wem | 1,9 % | 0,10 (−0,40 bis 0,50) | 1 | 56 % |
| verfahren | 1,7 % | −0,20 (−0,60 bis 0,00) | 1 | 50 % |
| sprachanforderung | 1,6 % | −0,10 (−0,60 bis 0,40) | 1 | 43 % |
| aktivitaet | 1,5 % | −0,10 (−0,60 bis 0,30) | 1 | 57 % |
| problemstruktur | 1,5 % | −0,20 (−0,50 bis 0,10) | 1 | 58 % |
| ausdruck | 1,4 % | −0,30 (−0,70 bis 0,10) | 1 | 72 % |
| produktart | 1,4 % | −0,10 (−0,40 bis 0,20) | 1 | 54 % |
| zusammenarbeit | 1,4 % | 0,10 (0,00 bis 0,30) | 1 | 46 % |
| informationsverteilung | 1,2 % | −0,10 (−0,50 bis 0,20) | 1 | 48 % |
| lernwegorganisation | 1,1 % | −0,30 (−0,80 bis 0,20) | 1 | 45 % |
| strittigkeit | 1,0 % | −0,10 (−0,50 bis 0,40) | 1 | 53 % |
| kreativitaet | 1,0 % | −0,40 (−1,00 bis 0,10) | 1 | 26 % |
| aufhaenger | 1,0 % | −0,50 (−1,10 bis 0,00) | 1 | 40 % |
| ergebnistraeger | 1,0 % | −0,60 (−1,20 bis 0,00) | 1 | 35 % |
| entscheidungsrecht | 1,0 % | −0,50 (−0,90 bis −0,10) | 1 | 34 % |
| regelung | 1,0 % | −0,30 (−0,80 bis 0,00) | 1 | 26 % |
| diskurs | 0,9 % | −0,20 (−0,60 bis 0,20) | 1 | 42 % |
| untersuchung | 0,8 % | −0,40 (−0,90 bis 0,00) | 1 | 51 % |
| begleitziel | 0,8 % | −0,90 (−2,20 bis 0,20) | 1 | 18 % |
| darstellungsform | 0,8 % | −0,10 (−0,70 bis 0,40) | 1 | 28 % |
| aktivierung | 0,7 % | 0,00 (−0,80 bis 0,80) | 1 | 31 % |
| loesungsweg | 0,7 % | −0,20 (−0,70 bis 0,00) | 1 | 17 % |
| problemfunktion | 0,7 % | 0,20 (0,00 bis 0,60) | 1 | 22 % |
| perspektiven | 0,6 % | 0,20 (0,00 bis 0,60) | 1 | 19 % |
| uebung | 0,5 % | −0,20 (−0,70 bis 0,00) | 1 | 18 % |
| zerlegbarkeit | 0,5 % | −0,30 (−0,90 bis 0,00) | 1 | 13 % |
| reflexion | 0,5 % | −0,80 (−1,80 bis 0,00) | 1 | 15 % |
| input | 0,4 % | −0,40 (−1,30 bis 0,40) | 1 | 18 % |
| rueckmeldung | 0,4 % | −1,00 (−2,20 bis 0,00) | 1 | 12 % |
| lernendenrolle | 0,4 % | 0,30 (0,00 bis 0,80) | 1 | 16 % |
| zusammenfuehrung | 0,4 % | −0,40 (−1,30 bis 0,40) | 1 | 19 % |
| entdeckbarkeit | 0,3 % | −0,70 (−1,30 bis −0,20) | 1 | 24 % |
| transfer | 0,3 % | −0,50 (−1,30 bis 0,00) | 1 | 15 % |
| informationsfluss | 0,3 % | 0,00 (0,00 bis 0,00) | 1 | 25 % |
| gruppenbildung | 0,3 % | 0,20 (0,00 bis 0,80) | 1 | 19 % |
| rolle | 0,3 % | −0,70 (−1,80 bis 0,00) | 1 | 11 % |
| abhaengigkeit | 0,3 % | −0,20 (−0,90 bis 0,40) | 1 | 23 % |
| unterstuetzung | 0,2 % | −0,60 (−1,70 bis 0,00) | 1 | 7 % |
| vorliebe | 0,1 % | 0,50 (0,00 bis 1,40) | 1 | 8 % |
| anleitung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 91 % |
| granularitaet | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 60 % |
| lernort | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 50 % |
| lernzielniveau | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 95 % |
| phasenfolge | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 95 % |
| repraesentation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 97 % |
| weltbezug | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 100 % |
| beurteilung | 0,0 % | −0,80 (−2,30 bis 0,00) | 1 | 5 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 56 % |
| heterogenitaet | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| konzentration | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 8 % |
| vorgaben | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| vorwissen | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 23 % |
| affektives-ziel | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 28 % |
| fehlvorstellungen | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| bewegungsmuster | 0,0 % | −0,40 (−1,20 bis 0,00) | 1 | 10 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| arbeitsteilung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 54 % |
| sicherheit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| gruppensituation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| oeffentlichkeit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 30 % |
| rueckmeldeform | 0,0 % | −0,80 (−2,40 bis 0,00) | 1 | 5 % |
| differenzierung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 36 % |
| sicherung | 0,0 % | −1,00 (−2,90 bis 0,00) | 1 | 4 % |
| selbststaendigkeit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| nachbereitung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| aufwand | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |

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
| planungsprofil | 9,9 % | −0,60 (−1,30 bis 0,50) | 1 | 96 % |
| kette | 9,6 % | −0,30 (−1,00 bis 0,40) | 1 | 100 % |
| stundenfunktion | 9,2 % | −0,30 (−1,10 bis 0,60) | 1 | 100 % |
| verfahren | 8,7 % | −0,20 (−1,00 bis 0,50) | 1 | 99 % |
| bildungsstufe | 8,6 % | 0,00 (−0,60 bis 0,50) | 1 | 85 % |
| aufhaenger | 8,5 % | −0,40 (−1,20 bis 0,80) | 1 | 80 % |
| ausdruck | 8,4 % | −0,30 (−0,90 bis 0,40) | 1 | 86 % |
| weltbezug | 8,1 % | 0,10 (−0,70 bis 0,90) | 1 | 100 % |
| reihenfolge | 7,3 % | −0,20 (−1,00 bis 0,70) | 1 | 87 % |
| stoffumfang | 7,3 % | 0,10 (−0,50 bis 0,70) | 1 | 99 % |
| wissensquelle | 7,2 % | 0,00 (−0,70 bis 0,70) | 1 | 85 % |
| praxis | 6,8 % | −0,30 (−0,90 bis 0,30) | 1 | 95 % |
| aktivitaet | 6,6 % | 0,20 (−0,30 bis 0,80) | 1 | 95 % |
| anwendungsfeld | 6,4 % | 0,20 (−0,20 bis 0,70) | 1 | 91 % |
| lernwegorganisation | 6,2 % | −0,40 (−0,80 bis 0,20) | 1 | 76 % |
| zusammenarbeit | 6,2 % | −0,30 (−0,90 bis 0,30) | 1 | 83 % |
| spielform | 6,2 % | −0,10 (−0,90 bis 0,70) | 1 | 68 % |
| komplexitaet | 6,0 % | −0,30 (−1,00 bis 0,40) | 1 | 91 % |
| phasenfolge | 6,0 % | 0,10 (−0,40 bis 0,60) | 1 | 96 % |
| darstellungsform | 5,9 % | −0,40 (−1,80 bis 1,30) | 1 | 42 % |
| kompetenzbereich | 5,7 % | −0,10 (−0,70 bis 0,40) | 1 | 97 % |
| wissensart | 5,7 % | −0,30 (−0,60 bis 0,30) | 1 | 98 % |
| entscheidungsrecht | 5,5 % | 0,10 (−0,40 bis 0,70) | 1 | 96 % |
| anlass | 5,3 % | 0,20 (−0,40 bis 0,70) | 1 | 100 % |
| lernprozess | 5,3 % | 0,10 (−0,40 bis 0,50) | 1 | 100 % |
| informationsverteilung | 5,2 % | −0,10 (−0,50 bis 0,50) | 1 | 94 % |
| anleitung | 5,1 % | 0,00 (−0,50 bis 0,50) | 1 | 100 % |
| produktart | 5,0 % | −0,70 (−1,30 bis 0,00) | 0,522 | 78 % |
| sprachanforderung | 5,0 % | −0,20 (−0,90 bis 0,40) | 1 | 68 % |
| input | 4,9 % | −0,20 (−0,90 bis 0,70) | 1 | 56 % |
| abhaengigkeit | 4,7 % | 0,00 (−0,70 bis 0,90) | 1 | 71 % |
| zerlegbarkeit | 4,6 % | 0,30 (−0,30 bis 1,00) | 1 | 54 % |
| lernzielniveau | 4,5 % | −0,40 (−0,90 bis 0,00) | 1 | 98 % |
| lernendenrolle | 4,5 % | 0,10 (−0,80 bis 0,90) | 1 | 64 % |
| aktivierung | 4,4 % | −0,50 (−1,60 bis 0,60) | 1 | 42 % |
| bewegungsmuster | 4,4 % | 0,50 (−0,60 bis 1,80) | 1 | 46 % |
| anforderungsbereich | 4,2 % | −0,10 (−0,60 bis 0,40) | 1 | 95 % |
| regelung | 4,2 % | −0,20 (−0,80 bis 0,80) | 1 | 64 % |
| rolle | 4,2 % | 0,20 (−0,50 bis 0,80) | 1 | 79 % |
| strittigkeit | 4,2 % | 0,20 (−0,60 bis 1,00) | 1 | 78 % |
| erfahrungslernen | 4,2 % | −0,10 (−0,60 bis 0,60) | 1 | 73 % |
| problemstruktur | 4,1 % | 0,00 (−0,40 bis 0,40) | 1 | 99 % |
| perspektiven | 4,0 % | 0,60 (−0,30 bis 1,40) | 1 | 48 % |
| beteiligung | 4,0 % | −0,30 (−0,80 bis 0,50) | 1 | 54 % |
| kreativitaet | 3,9 % | 0,10 (−0,50 bis 0,60) | 1 | 63 % |
| untersuchung | 3,9 % | −0,10 (−0,90 bis 0,70) | 1 | 57 % |
| ansatz | 3,9 % | −0,80 (−1,30 bis −0,20) | 0,153 | 77 % |
| entdeckbarkeit | 3,8 % | −0,20 (−0,70 bis 0,50) | 1 | 59 % |
| arbeitsteilung | 3,8 % | −0,20 (−0,90 bis 0,60) | 1 | 63 % |
| granularitaet | 3,5 % | −0,30 (−1,40 bis 0,30) | 1 | 49 % |
| diskurs | 3,3 % | −0,40 (−1,00 bis 0,30) | 1 | 66 % |
| sozialformwechsel | 3,1 % | 0,00 (−1,00 bis 1,10) | 1 | 48 % |
| uebung | 3,1 % | 0,70 (−0,70 bis 1,90) | 1 | 51 % |
| ergebnistraeger | 2,9 % | −0,20 (−0,70 bis 0,60) | 1 | 59 % |
| oeffentlichkeit | 2,9 % | 0,10 (−1,20 bis 1,30) | 1 | 34 % |
| differenzierung | 2,9 % | 0,00 (−1,30 bis 1,40) | 1 | 40 % |
| reflexion | 2,5 % | 0,80 (−0,70 bis 2,40) | 1 | 26 % |
| rueckmeldung | 2,5 % | −0,90 (−2,20 bis 0,70) | 1 | 20 % |
| zusammenfuehrung | 2,2 % | −0,10 (−1,10 bis 1,70) | 1 | 31 % |
| informationsfluss | 2,2 % | 0,70 (−0,30 bis 2,20) | 1 | 28 % |
| erkenntnisweg | 2,1 % | 0,00 (−0,50 bis 0,50) | 1 | 61 % |
| lernort | 2,1 % | 0,30 (−0,60 bis 1,30) | 1 | 46 % |
| transfer | 1,9 % | −0,10 (−0,90 bis 0,70) | 1 | 39 % |
| unterstuetzung | 1,6 % | −0,20 (−0,90 bis 0,40) | 1 | 22 % |
| rueckmeldeform | 1,6 % | −0,30 (−1,70 bis 1,60) | 1 | 16 % |
| affektives-ziel | 1,5 % | −0,20 (−0,50 bis 0,40) | 1 | 31 % |
| sicherung | 1,5 % | −0,20 (−2,40 bis 1,50) | 1 | 19 % |
| gruppenbildung | 1,5 % | 0,60 (−0,30 bis 1,40) | 1 | 34 % |
| vorwissen | 1,4 % | −0,40 (−1,20 bis 0,50) | 1 | 25 % |
| problemfunktion | 1,4 % | 0,60 (−0,60 bis 1,70) | 1 | 22 % |
| interaktion | 1,3 % | −0,20 (−0,30 bis 0,00) | 1 | 82 % |
| vorliebe | 1,2 % | −1,80 (−3,80 bis 0,80) | 1 | 15 % |
| loesungsweg | 1,1 % | 0,10 (−1,40 bis 2,00) | 1 | 18 % |
| beurteilung | 0,8 % | 0,50 (−3,80 bis 3,10) | 1 | 6 % |
| begleitziel | 0,7 % | 0,00 (−1,10 bis 1,20) | 1 | 19 % |
| nachbereitung | 0,7 % | 0,40 (−2,00 bis 2,20) | 1 | 6 % |
| konzentration | 0,5 % | 0,00 (0,00 bis 0,00) | 1 | 8 % |
| wer-mit-wem | 0,4 % | 0,00 (−0,10 bis 0,00) | 1 | 65 % |
| heterogenitaet | 0,4 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| fehlvorstellungen | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| selbststaendigkeit | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| sicherheit | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 46 % |
| vorgaben | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| gruppensituation | 0,0 % | −2,30 (−12,50 bis 0,00) | 1 | 3 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| aufwand | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |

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
| vorlauf | 12,5 % | −1,20 (−3,40 bis 0,70) | 1 | 100 % |
| zielart | 12,2 % | −1,70 (−3,60 bis 0,70) | 1 | 100 % |
| bildungsstufe | 11,2 % | 0,30 (−0,70 bis 1,80) | 1 | 85 % |
| aufhaenger | 10,0 % | −0,60 (−2,10 bis 0,00) | 1 | 80 % |
| facharbeitsweise | 10,0 % | −0,80 (−3,00 bis 1,00) | 1 | 97 % |
| ausdruck | 9,3 % | 1,70 (−1,00 bis 4,60) | 1 | 86 % |
| weltbezug | 9,1 % | −1,20 (−2,40 bis 0,00) | 1 | 100 % |
| praxis | 9,0 % | −1,00 (−3,40 bis 1,00) | 1 | 95 % |
| stoffumfang | 8,7 % | −2,00 (−3,70 bis −0,50) | 1 | 99 % |
| reihenfolge | 8,3 % | 1,10 (−0,70 bis 4,00) | 1 | 87 % |
| entscheidungsrecht | 8,2 % | −0,50 (−2,80 bis 2,80) | 1 | 96 % |
| anlass | 7,9 % | 0,50 (0,00 bis 1,60) | 1 | 100 % |
| verfahren | 7,8 % | −0,50 (−1,70 bis 1,40) | 1 | 99 % |
| lernprozess | 7,2 % | 0,00 (0,00 bis 0,00) | 1 | 100 % |
| bewegungsmuster | 7,1 % | −1,20 (−3,70 bis 0,00) | 1 | 46 % |
| problemstruktur | 7,0 % | 0,50 (−1,40 bis 2,40) | 1 | 99 % |
| anwendungsfeld | 6,9 % | 0,50 (0,00 bis 1,80) | 1 | 91 % |
| kompetenzbereich | 6,9 % | −1,00 (−2,40 bis 0,00) | 1 | 97 % |
| aktivitaet | 6,8 % | 0,50 (−1,40 bis 3,40) | 1 | 95 % |
| wissensquelle | 6,6 % | 0,00 (−1,40 bis 2,00) | 1 | 85 % |
| zerlegbarkeit | 6,6 % | −1,80 (−4,30 bis 0,00) | 1 | 54 % |
| zusammenarbeit | 6,5 % | −1,70 (−4,90 bis 0,70) | 1 | 83 % |
| informationsverteilung | 6,5 % | 0,00 (0,00 bis 0,00) | 1 | 94 % |
| phasenfolge | 6,3 % | −1,50 (−2,90 bis 0,00) | 1 | 96 % |
| wissensart | 6,3 % | −0,20 (−1,90 bis 1,30) | 1 | 98 % |
| erfahrungslernen | 6,1 % | 0,60 (0,00 bis 1,30) | 1 | 73 % |
| lernwegorganisation | 6,0 % | −0,60 (−2,30 bis 0,00) | 1 | 76 % |
| lernzielniveau | 5,9 % | 0,50 (0,00 bis 1,90) | 1 | 98 % |
| spielform | 5,9 % | 0,70 (−1,60 bis 3,70) | 1 | 68 % |
| strittigkeit | 5,7 % | 0,70 (0,00 bis 2,20) | 1 | 78 % |
| anleitung | 5,5 % | 0,20 (−0,60 bis 1,60) | 1 | 100 % |
| arbeitsteilung | 5,5 % | −1,10 (−3,30 bis 0,00) | 1 | 63 % |
| entdeckbarkeit | 5,4 % | −0,50 (−1,20 bis 0,00) | 1 | 59 % |
| produktart | 5,4 % | 0,90 (−1,70 bis 3,40) | 1 | 78 % |
| lernendenrolle | 5,3 % | −0,80 (−1,70 bis 0,00) | 1 | 64 % |
| anforderungsbereich | 5,1 % | −1,60 (−3,10 bis 0,00) | 1 | 95 % |
| input | 5,1 % | 1,00 (0,00 bis 3,70) | 1 | 56 % |
| komplexitaet | 5,0 % | −0,80 (−1,50 bis 0,00) | 1 | 91 % |
| untersuchung | 4,9 % | 0,00 (0,00 bis 0,00) | 1 | 57 % |
| regelung | 4,8 % | 1,40 (0,00 bis 3,30) | 1 | 64 % |
| beteiligung | 4,8 % | 0,00 (0,00 bis 0,00) | 1 | 54 % |
| darstellungsform | 4,7 % | 1,30 (−5,40 bis 8,90) | 1 | 42 % |
| ansatz | 4,5 % | −0,60 (−1,80 bis 0,00) | 1 | 77 % |
| rolle | 4,4 % | 0,60 (0,00 bis 1,70) | 1 | 79 % |
| abhaengigkeit | 4,2 % | 0,30 (−0,80 bis 2,20) | 1 | 71 % |
| kreativitaet | 4,2 % | 0,00 (0,00 bis 0,00) | 1 | 63 % |
| sprachanforderung | 4,2 % | −0,80 (−2,50 bis 0,00) | 1 | 68 % |
| erkenntnisweg | 3,3 % | 0,90 (0,00 bis 2,60) | 1 | 61 % |
| uebung | 3,3 % | 0,00 (0,00 bis 0,00) | 1 | 51 % |
| lernort | 3,1 % | 0,00 (0,00 bis 0,00) | 1 | 46 % |
| ergebnistraeger | 3,0 % | 0,40 (−0,90 bis 2,60) | 1 | 59 % |
| rueckmeldeform | 3,0 % | 0,00 (0,00 bis 0,00) | 1 | 16 % |
| diskurs | 2,9 % | 0,60 (0,00 bis 2,20) | 1 | 66 % |
| perspektiven | 2,9 % | 0,00 (0,00 bis 0,00) | 1 | 48 % |
| aktivierung | 2,8 % | 1,20 (−2,90 bis 5,30) | 1 | 42 % |
| granularitaet | 2,8 % | 2,70 (0,00 bis 5,70) | 1 | 49 % |
| differenzierung | 2,4 % | 0,00 (0,00 bis 0,00) | 1 | 40 % |
| sozialformwechsel | 2,3 % | 0,00 (−3,80 bis 4,30) | 1 | 48 % |
| rueckmeldung | 2,3 % | 0,00 (0,00 bis 0,00) | 1 | 20 % |
| loesungsweg | 2,3 % | −4,20 (−16,70 bis 0,00) | 1 | 18 % |
| transfer | 2,2 % | 0,00 (−2,90 bis 3,80) | 1 | 39 % |
| unterstuetzung | 2,1 % | 2,70 (0,00 bis 7,50) | 1 | 22 % |
| oeffentlichkeit | 1,6 % | 1,20 (0,00 bis 4,70) | 1 | 34 % |
| informationsfluss | 1,6 % | −1,50 (−3,90 bis 0,00) | 1 | 28 % |
| problemfunktion | 1,5 % | 0,00 (0,00 bis 0,00) | 1 | 22 % |
| reflexion | 1,4 % | 0,00 (0,00 bis 0,00) | 1 | 26 % |
| gruppenbildung | 1,4 % | 0,00 (0,00 bis 0,00) | 1 | 34 % |
| vorliebe | 1,4 % | −2,50 (−10,00 bis 0,00) | 1 | 15 % |
| zusammenfuehrung | 1,3 % | 0,00 (0,00 bis 0,00) | 1 | 31 % |
| vorwissen | 1,3 % | −2,30 (−5,70 bis 0,00) | 1 | 25 % |
| affektives-ziel | 1,2 % | 0,00 (0,00 bis 0,00) | 1 | 31 % |
| interaktion | 1,1 % | 0,00 (0,00 bis 0,00) | 1 | 82 % |
| sicherung | 1,1 % | 0,00 (0,00 bis 0,00) | 1 | 19 % |
| konzentration | 0,7 % | −5,60 (−16,70 bis 0,00) | 1 | 8 % |
| sicherheit | 0,7 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| nachbereitung | 0,6 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| beurteilung | 0,6 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| begleitziel | 0,5 % | 2,10 (0,00 bis 8,30) | 1 | 19 % |
| heterogenitaet | 0,4 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| wer-mit-wem | 0,2 % | −0,70 (−2,60 bis 0,00) | 1 | 65 % |
| fehlvorstellungen | 0,2 % | – (– bis –) | 1 | 3 % |
| selbststaendigkeit | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 46 % |
| vorgaben | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| gruppensituation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| aufwand | 0,0 % | – (– bis –) | 1 | 0 % |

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
