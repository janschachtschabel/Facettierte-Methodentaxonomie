# Einfluss aller Merkmale auf die Wahl der Elemente (29.12.2026)

Frage (Jan, 29.12.2026): Welcher Parameter wirkt wie stark auf die Wahl der einzelnen Elemente, also Kette, didaktischer Ansatz, Einzelmethoden und
Großformen? Gerechnet mit allen Merkmalen, die die App heute liest (Stundenleser Fassung 4 mit 85 Köpfen, Sonnet-Lesungen der echten Stunden), nach dem
vorab geschriebenen Messplan [`docs/superpowers/plans/2026-12-29-einfluss-alle-merkmale.md`](../superpowers/plans/2026-12-29-einfluss-alle-merkmale.md).

Alle Zahlen: [`evaluation/einfluss/alle-merkmale.json`](../../evaluation/einfluss/alle-merkmale.json). Skripte: `scripts/einfluss/alle_faelle.py` (Fälle bauen),
`alle_merkmale.py` (Vorhersagekraft), `alle_merkmale_app.mts` (Wirkung in der App), `bericht_alle.py` (Zusammenfassung und Tabellen).

## Zwei Blickwinkel, getrennt ausgewiesen

1. **Vorhersagekraft bei bekannten Werten.** Wie viel der Streuung der Wahl lässt sich aus einem Merkmal vorhersagen, wenn seine Werte bekannt sind?
   Maß: Anteil der Streuung, den ein lineares Modell (eine 0/1-Spalte je Wert, Ridge) auf nicht gelernten Fällen erklärt, fünf Falten. Je Merkmal:
   - **Shapley**: sein fairer Anteil am Erklärten, gemittelt über 200 (künstliche Abläufe) bzw. 100 (echte Stunden und WLO-Beiträge) zufällige Reihenfolgen,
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
   getrennt für Merkmale und Gruppen. Kette und Ansatz mit den ausgelieferten Tabellen samt Elementteil (Stand PR 181, alle 85 Köpfe gewichtet); Methoden und
   Großformen mit Tabellen, die je Falte ohne die gemessenen Fälle gelernt sind (die ausgelieferte Methodentabelle kennt diese Fälle).

Die **technische Erkennung** der Merkmale (wie gut der Stundenleser einen Wert aus dem Text liest) ist ein dritter, getrennter Wert. Wie gut die App die Elemente
mit korrekten Merkmalen und mit der eigenen Erkennung trifft, steht in [`2026-12-29-vorhersage-elemente.md`](2026-12-29-vorhersage-elemente.md), die Erkennung je
Kopf auch in der Modellkarte des Stundenlesers (huggingface.co/JanSchachtschabel/fmt-stundenleser-geistbert-base, Fassung 4). Hier zählen nur bekannte Werte.

## Daten

| Satz | Fälle | Merkmale | Ziel | Falten |
|---|---:|---:|---|---|
| Künstliche Abläufe (Trainingspaket Fassung 4, ohne Kita) | 29.712 | 84 | Kette (36) | je Fall |
| Echte Stunden, Prüffälle der Parameterlisten | 2.518 | 94 bzw. 95 | Kette (erste Wahl), Ansatz (erste Wahl) | je Fall |
| Echte WLO-Beiträge mit Sonnet-Lesung | 1.577 bzw. 208 | 107 bzw. 104 | verwendete Einzelmethoden bzw. Großformen | nach Anbieter |

Die echten Stunden tragen keine Bildungsstufe und kein Fach; dafür stehen die künstlichen Abläufe. Bei den Methoden sind Kette, Bildungsstufe, Fachbereich,
Planungsprofil, das Fach (aus den WLO-Metadaten) und die sechs Köpfe der Binnendifferenzierung (Sonnet-Lesung GD-E) Merkmale, wie in der App. Den zurückgehaltenen Abläufen fehlen sechs Köpfe (differenzierungsart, heterogenitaet, lernstandskenntnis,
unterschied, zielstruktur, zuweisung); die tragen nur Lernfälle. Testfälle (710) sind in keinem Satz.

## Ergebnis in Kürze

Alle Prozentangaben der Vorhersagekraft sind Anteile der erklärten Streuung auf nicht gelernten Fällen; die Wirkung in der App ist in
Prozentpunkten der Trefferquote. „Gesichert“ heißt: p nach Holm unter 0,05 und der Bereich schließt null aus. Die App rechnet bei Kette,
Ansatz und Methoden mit allen 85 gelesenen Köpfen und dem Elementteil (Merkmale der Ketten, Ansätze und Methoden).

1. **Kette.** Aus allen Merkmalen lässt sich die Kette zur Hälfte vorhersagen: 49,6 % an den künstlichen Abläufen, 54,3 % an echten Stunden.
   Am stärksten wirken Hauptarbeitsform, Arbeitsgegenstand, Zielart, Lernhandlung und Ausgangspunkt, an echten Stunden auch das genannte
   Verfahren. Die Merkmale außerhalb von Kern und Ziel tragen über Shapley rund die Hälfte des Erklärten; was jedes einzelne zuletzt noch
   hinzufügt, ist klein, weil sie sich stark überschneiden. In der App fällt die Trefferquote gesichert, wenn Hauptarbeitsform
   (−3,3 Punkte), Arbeitsgegenstand (−2,2) oder alle weiteren Merkmale zusammen (−2,7) fehlen. Ohne Zielart wechselt die Wahl in 12 % der Fälle,
   ohne dass der Treffer im Mittel gesichert sinkt.
2. **Didaktischer Ansatz.** 39,3 % erklärt. Die Kette wirkt am stärksten, dann der direkt gelesene Ansatz und die Hauptarbeitsform. Die Merkmale
   außerhalb von Kern und Ziel tragen die Hälfte des Erklärten. In der App wirken der Kern (−7,1), die weiteren Merkmale (−7,6) und der gelesene
   Ansatz (−1,6) gesichert. Die Tabelle gewichtet alle Köpfe; fällt eine Gruppe weg, tragen die übrigen viel davon mit.
3. **Einzelmethoden.** Nur 13,6 % erklärbar (11,8 bis 15,1); welche Methode eine Stunde nutzt, folgt aus den Merkmalen nur schwach. Am stärksten
   wirken Hauptarbeitsform, Kette, Verfahren, Material, Lernhandlung, Facharbeitsweise und das Fach. In der App sinkt der Treffer gesichert
   ohne die weiteren Merkmale (−4,8), ohne Ziel (−1,8) und ohne Rahmen (−1,5); kein einzelnes Merkmal ist nach der Korrektur allein gesichert.
4. **Großformen.** 34,0 % erklärt (28,4 bis 41,0), aber an nur 208 Fällen; was ein einzelnes Merkmal zuletzt noch hinzufügt, ist meist nicht von null zu unterscheiden. Kette, Verfahren und Hauptarbeitsform wirken am stärksten, danach Sozialform, Bewegungsmuster und Arbeitsgegenstand. In der App ist nur der Kern als Gruppe gesichert.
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

1577 Fälle, 107 Merkmale, 213 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **13,64 (11,78 bis 15,06) %**.

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| hauptarbeitsform | 1,01 ± 0,13 | 7,60 (6,86 bis 8,47) | 0,12 (0,04 bis 0,21) | 100 % |
| kette | 0,90 ± 0,10 | 7,99 (7,17 bis 8,99) | 0,16 (0,07 bis 0,25) | 100 % |
| verfahren | 0,76 ± 0,09 | 5,42 (4,61 bis 6,25) | 0,13 (0,05 bis 0,20) | 99 % |
| material | 0,75 ± 0,06 | 3,94 (3,42 bis 4,67) | 0,27 (0,18 bis 0,37) | 90 % |
| handlung | 0,65 ± 0,10 | 5,24 (4,42 bis 6,24) | 0,06 (−0,03 bis 0,17) | 100 % |
| facharbeitsweise | 0,64 ± 0,09 | 5,59 (4,86 bis 6,50) | 0,13 (0,06 bis 0,21) | 97 % |
| ausdruck | 0,58 ± 0,06 | 3,43 (3,03 bis 4,24) | 0,07 (−0,00 bis 0,14) | 86 % |
| ansatz | 0,55 ± 0,07 | 4,64 (4,05 bis 5,18) | 0,13 (0,06 bis 0,20) | 76 % |
| arbeitsgegenstand | 0,51 ± 0,08 | 5,85 (4,97 bis 6,87) | 0,05 (0,00 bis 0,09) | 100 % |
| fach | 0,42 ± 0,04 | 2,59 (2,01 bis 3,26) | 0,14 (−0,03 bis 0,27) | 91 % |
| produktart | 0,36 ± 0,03 | 1,94 (1,66 bis 2,51) | 0,12 (0,05 bis 0,19) | 78 % |
| darstellungsform | 0,36 ± 0,01 | 1,18 (0,82 bis 1,64) | 0,19 (0,09 bis 0,27) | 42 % |
| informationsverteilung | 0,34 ± 0,04 | 2,47 (2,04 bis 3,24) | 0,03 (−0,03 bis 0,08) | 94 % |
| praxis | 0,33 ± 0,05 | 2,32 (1,93 bis 2,79) | 0,07 (0,02 bis 0,15) | 95 % |
| wissensquelle | 0,30 ± 0,06 | 3,39 (2,83 bis 4,05) | −0,02 (−0,09 bis 0,03) | 86 % |
| repraesentation | 0,28 ± 0,03 | 1,72 (1,39 bis 2,09) | 0,05 (0,00 bis 0,10) | 99 % |
| untersuchung | 0,27 ± 0,03 | 2,45 (1,91 bis 3,09) | 0,06 (0,01 bis 0,11) | 58 % |
| interaktion | 0,27 ± 0,03 | 1,46 (1,12 bis 1,86) | 0,06 (0,02 bis 0,10) | 82 % |
| spielform | 0,26 ± 0,03 | 1,97 (1,55 bis 2,40) | 0,05 (−0,01 bis 0,11) | 68 % |
| lernendenrolle | 0,25 ± 0,03 | 2,15 (1,71 bis 2,59) | 0,05 (0,00 bis 0,08) | 64 % |
| sozialform | 0,25 ± 0,03 | 2,11 (1,77 bis 2,50) | 0,03 (−0,03 bis 0,10) | 100 % |
| zielart | 0,22 ± 0,04 | 2,07 (1,73 bis 2,53) | 0,00 (−0,04 bis 0,06) | 100 % |
| lernprozess | 0,20 ± 0,04 | 2,28 (1,94 bis 2,64) | −0,02 (−0,08 bis 0,05) | 100 % |
| wer-mit-wem | 0,19 ± 0,02 | 1,22 (0,92 bis 1,56) | 0,04 (0,00 bis 0,08) | 65 % |
| vorliebe | 0,19 ± 0,02 | 1,21 (0,80 bis 1,63) | 0,04 (0,01 bis 0,07) | 15 % |
| differenzierungsart | 0,16 ± 0,02 | 1,04 (0,82 bis 1,41) | 0,02 (−0,01 bis 0,06) | 25 % |
| arbeitsteilung | 0,16 ± 0,02 | 1,06 (0,79 bis 1,36) | −0,01 (−0,04 bis 0,02) | 63 % |
| perspektiven | 0,14 ± 0,02 | 1,13 (0,87 bis 1,36) | 0,04 (−0,02 bis 0,13) | 47 % |
| sicherheit | 0,13 ± 0,02 | 1,42 (0,88 bis 2,05) | 0,04 (−0,01 bis 0,10) | 6 % |
| erfahrungslernen | 0,13 ± 0,02 | 1,61 (1,23 bis 1,99) | 0,00 (−0,06 bis 0,05) | 72 % |
| kompetenzbereich | 0,12 ± 0,04 | 1,93 (1,60 bis 2,35) | −0,00 (−0,07 bis 0,05) | 98 % |
| stundenprodukt | 0,12 ± 0,02 | 1,26 (0,96 bis 1,49) | 0,01 (−0,04 bis 0,06) | 100 % |
| erkenntnisweg | 0,12 ± 0,02 | 1,76 (1,44 bis 2,02) | −0,01 (−0,05 bis 0,04) | 62 % |
| lernwegorganisation | 0,12 ± 0,02 | 1,04 (0,76 bis 1,26) | 0,01 (−0,04 bis 0,07) | 76 % |
| ausgangspunkt | 0,12 ± 0,02 | 2,07 (1,77 bis 2,35) | 0,00 (−0,04 bis 0,04) | 100 % |
| bewegungsmuster | 0,11 ± 0,01 | 0,50 (0,36 bis 0,64) | 0,03 (−0,04 bis 0,09) | 46 % |
| sozialformwechsel | 0,11 ± 0,01 | 0,87 (0,66 bis 1,04) | 0,04 (−0,02 bis 0,09) | 49 % |
| fachbereich | 0,11 ± 0,04 | 2,57 (2,04 bis 3,15) | −0,03 (−0,07 bis 0,04) | 100 % |
| sprachanforderung | 0,11 ± 0,02 | 1,13 (0,92 bis 1,42) | 0,03 (−0,04 bis 0,09) | 68 % |
| aufhaenger | 0,11 ± 0,01 | 0,89 (0,65 bis 1,16) | −0,01 (−0,08 bis 0,07) | 80 % |
| strittigkeit | 0,10 ± 0,04 | 1,66 (1,37 bis 1,94) | −0,06 (−0,12 bis 0,00) | 79 % |
| lernort | 0,10 ± 0,02 | 1,45 (1,09 bis 1,85) | 0,02 (−0,04 bis 0,08) | 46 % |
| rolle | 0,10 ± 0,01 | 0,83 (0,58 bis 1,15) | 0,01 (−0,05 bis 0,08) | 78 % |
| reihenfolge | 0,10 ± 0,01 | 1,43 (1,10 bis 1,69) | 0,00 (−0,06 bis 0,07) | 87 % |
| abhaengigkeit | 0,09 ± 0,01 | 0,85 (0,63 bis 1,11) | 0,01 (−0,02 bis 0,06) | 71 % |
| zusammenfuehrung | 0,08 ± 0,01 | 0,70 (0,54 bis 0,91) | 0,00 (−0,04 bis 0,06) | 30 % |
| anlass | 0,07 ± 0,02 | 0,79 (0,59 bis 0,96) | −0,02 (−0,07 bis 0,03) | 100 % |
| aktivitaet | 0,07 ± 0,01 | 0,80 (0,61 bis 1,02) | 0,01 (−0,03 bis 0,06) | 95 % |
| zusammenarbeit | 0,07 ± 0,01 | 0,87 (0,65 bis 1,08) | 0,01 (−0,04 bis 0,05) | 83 % |
| komplexitaet | 0,07 ± 0,02 | 1,08 (0,84 bis 1,33) | −0,01 (−0,07 bis 0,03) | 91 % |
| wissensart | 0,06 ± 0,01 | 0,93 (0,73 bis 1,20) | 0,00 (−0,06 bis 0,06) | 98 % |
| rueckmeldung | 0,06 ± 0,01 | 0,31 (0,18 bis 0,50) | 0,03 (−0,02 bis 0,09) | 20 % |
| anleitung | 0,06 ± 0,01 | 0,39 (0,27 bis 0,57) | 0,03 (−0,01 bis 0,08) | 100 % |
| regelung | 0,06 ± 0,01 | 0,97 (0,66 bis 1,22) | −0,02 (−0,05 bis 0,02) | 63 % |
| weltbezug | 0,06 ± 0,02 | 0,96 (0,79 bis 1,20) | −0,01 (−0,06 bis 0,05) | 100 % |
| kreativitaet | 0,05 ± 0,01 | 0,78 (0,58 bis 1,00) | −0,01 (−0,05 bis 0,04) | 63 % |
| rueckmeldeform | 0,05 ± 0,01 | 0,34 (0,23 bis 0,45) | 0,01 (−0,02 bis 0,04) | 16 % |
| zerlegbarkeit | 0,04 ± 0,01 | 0,70 (0,51 bis 0,92) | −0,03 (−0,08 bis 0,02) | 55 % |
| entdeckbarkeit | 0,04 ± 0,01 | 0,75 (0,57 bis 1,02) | −0,01 (−0,04 bis 0,04) | 59 % |
| problemstruktur | 0,04 ± 0,02 | 1,32 (1,07 bis 1,61) | −0,02 (−0,06 bis 0,01) | 99 % |
| lernzielniveau | 0,04 ± 0,02 | 1,13 (0,93 bis 1,35) | −0,05 (−0,11 bis −0,00) | 98 % |
| beteiligung | 0,03 ± 0,01 | 0,27 (0,13 bis 0,46) | 0,00 (−0,03 bis 0,04) | 55 % |
| input | 0,03 ± 0,01 | 0,40 (0,26 bis 0,61) | −0,02 (−0,08 bis 0,04) | 57 % |
| loesungsweg | 0,03 ± 0,01 | 0,46 (0,31 bis 0,62) | 0,00 (−0,03 bis 0,03) | 19 % |
| beurteilung | 0,02 ± 0,00 | 0,06 (0,03 bis 0,10) | 0,01 (−0,00 bis 0,04) | 6 % |
| unterstuetzung | 0,02 ± 0,00 | 0,01 (−0,06 bis 0,09) | 0,01 (−0,03 bis 0,05) | 22 % |
| oeffentlichkeit | 0,01 ± 0,01 | 0,51 (0,37 bis 0,64) | −0,01 (−0,05 bis 0,04) | 34 % |
| gruppenbildung | 0,01 ± 0,01 | 0,36 (0,25 bis 0,48) | −0,01 (−0,04 bis 0,03) | 34 % |
| problemfunktion | 0,01 ± 0,00 | 0,19 (0,09 bis 0,32) | −0,01 (−0,05 bis 0,04) | 22 % |
| selbststaendigkeit | 0,01 ± 0,00 | 0,08 (0,03 bis 0,16) | 0,00 (−0,01 bis 0,02) | 3 % |
| sicherung | 0,01 ± 0,00 | 0,14 (0,07 bis 0,21) | −0,01 (−0,05 bis 0,03) | 19 % |
| diskurs | 0,01 ± 0,01 | 0,91 (0,73 bis 1,13) | −0,02 (−0,06 bis 0,02) | 65 % |
| anwendungsfeld | 0,00 ± 0,01 | 0,55 (0,38 bis 0,76) | −0,03 (−0,10 bis 0,03) | 92 % |
| anforderungsbereich | 0,00 ± 0,01 | 0,64 (0,40 bis 0,87) | −0,02 (−0,06 bis 0,03) | 95 % |
| aufwand | 0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 0 % |
| motivation | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 0 % |
| lernstandskenntnis | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 1 % |
| personal | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 1 % |
| zielstruktur | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | −0,00 (−0,00 bis 0,01) | 1 % |
| entscheidungsrecht | −0,00 ± 0,00 | 0,13 (0,07 bis 0,22) | −0,01 (−0,04 bis 0,03) | 97 % |
| vorgaben | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | −0,00 (−0,01 bis 0,00) | 1 % |
| vorlauf | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | −0,00 (−0,01 bis −0,00) | 100 % |
| ergebnistraeger | −0,01 ± 0,01 | 0,55 (0,38 bis 0,73) | −0,05 (−0,08 bis −0,02) | 59 % |
| fehlvorstellungen | −0,01 ± 0,00 | −0,00 (−0,02 bis 0,02) | −0,00 (−0,01 bis 0,01) | 3 % |
| gruppensituation | −0,01 ± 0,00 | −0,00 (−0,02 bis 0,01) | −0,00 (−0,01 bis 0,00) | 3 % |
| planungsprofil | −0,01 ± 0,00 | 0,03 (−0,01 bis 0,07) | −0,01 (−0,03 bis 0,02) | 96 % |
| foerderbedarf | −0,01 ± 0,00 | −0,01 (−0,03 bis 0,01) | −0,00 (−0,01 bis 0,00) | 3 % |
| informationsfluss | −0,01 ± 0,01 | 0,36 (0,24 bis 0,48) | −0,03 (−0,06 bis 0,02) | 27 % |
| zuweisung | −0,01 ± 0,00 | 0,01 (−0,02 bis 0,03) | −0,01 (−0,02 bis 0,01) | 8 % |
| unterschied | −0,01 ± 0,00 | −0,00 (−0,02 bis 0,00) | −0,01 (−0,01 bis 0,00) | 3 % |
| aktivierung | −0,02 ± 0,00 | 0,06 (−0,04 bis 0,17) | −0,02 (−0,06 bis 0,02) | 43 % |
| uebung | −0,02 ± 0,01 | 0,56 (0,37 bis 0,76) | −0,05 (−0,11 bis 0,00) | 52 % |
| nachbereitung | −0,02 ± 0,00 | −0,01 (−0,05 bis 0,01) | −0,01 (−0,03 bis 0,00) | 5 % |
| stoffumfang | −0,02 ± 0,01 | 0,32 (0,18 bis 0,56) | −0,05 (−0,08 bis 0,01) | 99 % |
| gruppengroesse | −0,02 ± 0,00 | 0,01 (−0,04 bis 0,08) | −0,02 (−0,05 bis 0,02) | 46 % |
| konzentration | −0,02 ± 0,00 | 0,04 (0,00 bis 0,10) | −0,01 (−0,03 bis 0,00) | 9 % |
| begleitziel | −0,02 ± 0,00 | 0,09 (0,04 bis 0,16) | −0,01 (−0,03 bis 0,03) | 19 % |
| affektives-ziel | −0,02 ± 0,00 | 0,38 (0,28 bis 0,49) | −0,03 (−0,07 bis 0,01) | 31 % |
| heterogenitaet | −0,02 ± 0,00 | −0,01 (−0,03 bis 0,01) | −0,01 (−0,03 bis −0,00) | 4 % |
| reflexion | −0,03 ± 0,00 | 0,10 (0,03 bis 0,20) | −0,04 (−0,08 bis 0,01) | 26 % |
| vorwissen | −0,03 ± 0,00 | 0,02 (−0,04 bis 0,08) | −0,02 (−0,05 bis 0,02) | 25 % |
| phasenfolge | −0,04 ± 0,00 | 0,17 (0,05 bis 0,30) | −0,04 (−0,10 bis 0,00) | 97 % |
| differenzierung | −0,04 ± 0,00 | 0,14 (0,03 bis 0,24) | −0,06 (−0,10 bis 0,00) | 40 % |
| stundenfunktion | −0,05 ± 0,01 | 0,33 (0,19 bis 0,50) | −0,04 (−0,08 bis 0,01) | 100 % |
| transfer | −0,05 ± 0,00 | 0,20 (0,05 bis 0,31) | −0,06 (−0,11 bis −0,01) | 39 % |
| bildungsstufe | −0,07 ± 0,00 | 0,01 (−0,09 bis 0,13) | −0,07 (−0,14 bis 0,00) | 85 % |
| granularitaet | −0,11 ± 0,01 | −0,08 (−0,18 bis 0,05) | −0,07 (−0,14 bis 0,01) | 49 % |

65 der 107 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 8,92 | 65 % |
| Kern der Stunde (7) | 1,96 | 14 % |
| Kette | 0,90 | 7 % |
| Ziel (2) | 0,86 | 6 % |
| Ansatz (gelesen) | 0,55 | 4 % |
| Rahmen | 0,46 | 3 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 12): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| selbststaendigkeit | 3 % | 0,08 (0,03 bis 0,16) | 0,00 (−0,01 bis 0,02) | ja |
| aufwand | 0 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| fehlvorstellungen | 3 % | −0,00 (−0,02 bis 0,02) | −0,00 (−0,01 bis 0,01) | nein |
| gruppensituation | 3 % | −0,00 (−0,02 bis 0,01) | −0,00 (−0,01 bis 0,00) | nein |
| lernstandskenntnis | 1 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| motivation | 0 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| personal | 1 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| unterschied | 3 % | −0,00 (−0,02 bis 0,00) | −0,01 (−0,01 bis 0,00) | nein |
| vorgaben | 1 % | −0,00 (−0,01 bis 0,00) | −0,00 (−0,01 bis 0,00) | nein |
| zielstruktur | 1 % | −0,00 (−0,01 bis 0,00) | −0,00 (−0,00 bis 0,01) | nein |
| foerderbedarf | 3 % | −0,01 (−0,03 bis 0,01) | −0,00 (−0,01 bis 0,00) | nein |
| heterogenitaet | 4 % | −0,01 (−0,03 bis 0,01) | −0,01 (−0,03 bis −0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle f36d1d8246e35bae9e00e4a252405da92ee592d462cb8b053266209ad492b703, python 3.13.18, numpy 2.5.3.

### Großformen, echte Stunden

208 Fälle, 104 Merkmale, 30 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **33,99 (28,44 bis 40,98) %**.

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| kette | 4,89 ± 0,52 | 29,55 (22,22 bis 37,71) | 0,99 (0,60 bis 1,49) | 100 % |
| verfahren | 4,59 ± 0,48 | 27,89 (21,84 bis 35,80) | 1,00 (0,65 bis 1,44) | 99 % |
| hauptarbeitsform | 3,99 ± 0,41 | 26,25 (19,84 bis 32,77) | 1,24 (0,76 bis 1,66) | 100 % |
| sozialform | 2,16 ± 0,14 | 8,46 (5,01 bis 12,14) | 0,63 (0,23 bis 1,07) | 100 % |
| bewegungsmuster | 2,00 ± 0,17 | 10,51 (7,02 bis 16,68) | 0,57 (0,25 bis 0,96) | 40 % |
| arbeitsgegenstand | 1,91 ± 0,21 | 18,76 (13,33 bis 25,55) | 0,32 (−0,02 bis 0,68) | 100 % |
| lernwegorganisation | 1,75 ± 0,22 | 12,21 (7,17 bis 17,94) | 0,05 (−0,31 bis 0,43) | 84 % |
| lernort | 1,53 ± 0,15 | 8,59 (4,22 bis 13,51) | 0,51 (0,29 bis 0,87) | 40 % |
| ansatz | 1,48 ± 0,29 | 16,50 (12,62 bis 21,28) | 0,15 (−0,27 bis 0,48) | 87 % |
| handlung | 1,44 ± 0,20 | 14,06 (10,06 bis 18,61) | 0,41 (0,02 bis 0,87) | 100 % |
| zielart | 1,17 ± 0,23 | 14,89 (10,17 bis 19,18) | 0,02 (−0,31 bis 0,29) | 100 % |
| spielform | 1,17 ± 0,14 | 12,68 (8,89 bis 16,36) | 0,39 (0,03 bis 0,91) | 65 % |
| weltbezug | 0,76 ± 0,09 | 5,61 (3,32 bis 7,36) | 0,22 (−0,10 bis 0,49) | 100 % |
| zusammenarbeit | 0,74 ± 0,13 | 7,35 (3,99 bis 10,34) | 0,11 (−0,06 bis 0,39) | 85 % |
| informationsverteilung | 0,70 ± 0,07 | 5,16 (2,53 bis 8,61) | 0,29 (0,01 bis 0,60) | 91 % |
| facharbeitsweise | 0,63 ± 0,18 | 12,89 (8,40 bis 16,19) | −0,13 (−0,47 bis 0,26) | 95 % |
| ausdruck | 0,61 ± 0,06 | 4,41 (2,13 bis 7,68) | 0,17 (−0,08 bis 0,43) | 86 % |
| vorlauf | 0,60 ± 0,01 | 1,47 (0,25 bis 4,12) | 0,37 (0,14 bis 0,78) | 100 % |
| praxis | 0,54 ± 0,22 | 10,35 (7,50 bis 14,46) | −0,15 (−0,46 bis 0,07) | 97 % |
| ausgangspunkt | 0,53 ± 0,13 | 7,50 (4,08 bis 10,63) | −0,15 (−0,41 bis 0,02) | 100 % |
| produktart | 0,52 ± 0,05 | 3,97 (1,35 bis 6,02) | 0,25 (0,02 bis 0,62) | 78 % |
| erfahrungslernen | 0,51 ± 0,08 | 2,94 (1,32 bis 4,81) | −0,04 (−0,34 bis 0,17) | 86 % |
| darstellungsform | 0,38 ± 0,04 | 3,02 (1,33 bis 4,90) | 0,13 (−0,02 bis 0,32) | 38 % |
| begleitziel | 0,33 ± 0,02 | 1,92 (0,55 bis 4,25) | 0,14 (−0,04 bis 0,37) | 23 % |
| perspektiven | 0,32 ± 0,15 | 8,69 (6,46 bis 11,66) | −0,11 (−0,34 bis 0,11) | 59 % |
| anlass | 0,29 ± 0,04 | 2,06 (0,97 bis 4,92) | 0,06 (−0,15 bis 0,40) | 100 % |
| regelung | 0,29 ± 0,08 | 6,56 (3,73 bis 10,94) | 0,10 (−0,13 bis 0,37) | 70 % |
| diskurs | 0,29 ± 0,09 | 5,03 (2,44 bis 7,08) | 0,05 (−0,09 bis 0,19) | 76 % |
| lernendenrolle | 0,28 ± 0,11 | 7,83 (4,36 bis 11,08) | −0,07 (−0,30 bis 0,11) | 63 % |
| strittigkeit | 0,27 ± 0,14 | 6,86 (4,16 bis 11,00) | −0,17 (−0,39 bis 0,01) | 69 % |
| abhaengigkeit | 0,25 ± 0,08 | 4,37 (2,29 bis 6,79) | 0,08 (−0,19 bis 0,34) | 72 % |
| vorliebe | 0,22 ± 0,04 | 2,90 (1,09 bis 5,27) | 0,06 (−0,03 bis 0,19) | 19 % |
| repraesentation | 0,21 ± 0,03 | 2,96 (1,56 bis 5,13) | 0,09 (−0,21 bis 0,40) | 100 % |
| rolle | 0,19 ± 0,09 | 4,40 (1,70 bis 7,61) | −0,00 (−0,30 bis 0,38) | 86 % |
| lernprozess | 0,18 ± 0,07 | 4,91 (2,43 bis 8,19) | −0,10 (−0,36 bis 0,10) | 100 % |
| wer-mit-wem | 0,16 ± 0,11 | 7,26 (3,94 bis 10,96) | −0,06 (−0,19 bis 0,06) | 68 % |
| sprachanforderung | 0,16 ± 0,05 | 3,68 (1,53 bis 5,90) | −0,05 (−0,22 bis 0,13) | 61 % |
| rueckmeldung | 0,15 ± 0,01 | 0,40 (0,06 bis 1,31) | 0,07 (−0,01 bis 0,19) | 16 % |
| affektives-ziel | 0,15 ± 0,02 | 1,13 (0,12 bis 3,38) | −0,05 (−0,30 bis 0,11) | 34 % |
| interaktion | 0,14 ± 0,12 | 6,86 (4,45 bis 10,33) | −0,14 (−0,27 bis −0,01) | 80 % |
| problemfunktion | 0,12 ± 0,02 | 1,20 (0,30 bis 2,95) | −0,01 (−0,26 bis 0,25) | 29 % |
| zusammenfuehrung | 0,11 ± 0,04 | 1,89 (0,40 bis 3,89) | 0,01 (−0,17 bis 0,32) | 40 % |
| konzentration | 0,10 ± 0,01 | 0,81 (0,18 bis 2,69) | 0,02 (−0,06 bis 0,19) | 9 % |
| personal | 0,09 ± 0,01 | 0,30 (0,09 bis 1,05) | 0,05 (0,03 bis 0,14) | 1 % |
| zerlegbarkeit | 0,07 ± 0,03 | 1,10 (0,30 bis 2,16) | −0,04 (−0,13 bis 0,10) | 52 % |
| zuweisung | 0,07 ± 0,01 | 0,33 (−0,01 bis 1,25) | 0,06 (−0,02 bis 0,16) | 12 % |
| loesungsweg | 0,05 ± 0,00 | −0,00 (−0,27 bis 0,93) | 0,06 (−0,02 bis 0,20) | 12 % |
| informationsfluss | 0,04 ± 0,04 | 3,08 (0,92 bis 5,98) | −0,07 (−0,21 bis 0,04) | 32 % |
| heterogenitaet | 0,04 ± 0,00 | 0,04 (−0,14 bis 0,54) | 0,03 (−0,03 bis 0,12) | 4 % |
| rueckmeldeform | 0,04 ± 0,02 | 0,72 (−0,09 bis 2,19) | −0,02 (−0,09 bis 0,06) | 15 % |
| wissensquelle | 0,04 ± 0,09 | 3,82 (1,76 bis 7,00) | −0,17 (−0,41 bis 0,02) | 76 % |
| lernzielniveau | 0,03 ± 0,04 | 2,32 (0,97 bis 4,23) | −0,05 (−0,23 bis 0,16) | 99 % |
| stoffumfang | 0,03 ± 0,01 | 0,17 (−0,34 bis 0,68) | 0,00 (−0,29 bis 0,35) | 99 % |
| unterschied | 0,01 ± 0,00 | 0,21 (0,01 bis 1,16) | −0,00 (−0,02 bis 0,02) | 4 % |
| arbeitsteilung | 0,00 ± 0,03 | 0,87 (0,24 bis 1,89) | −0,04 (−0,22 bis 0,18) | 64 % |
| beurteilung | 0,00 ± 0,00 | −0,00 (−0,01 bis 0,01) | 0,02 (−0,01 bis 0,05) | 3 % |
| motivation | 0,00 ± 0,00 | −0,00 (−0,00 bis 0,01) | 0,00 (−0,00 bis 0,01) | 0 % |
| foerderbedarf | −0,00 ± 0,00 | 0,03 (−0,10 bis 0,55) | −0,01 (−0,03 bis 0,01) | 2 % |
| zielstruktur | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,02) | −0,00 (−0,01 bis −0,00) | 0 % |
| selbststaendigkeit | −0,01 ± 0,00 | −0,00 (−0,02 bis 0,02) | 0,01 (−0,00 bis 0,03) | 3 % |
| vorgaben | −0,01 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,01 bis −0,00) | 0 % |
| sicherheit | −0,01 ± 0,00 | −0,00 (−0,01 bis 0,01) | −0,00 (−0,01 bis 0,00) | 1 % |
| entdeckbarkeit | −0,01 ± 0,01 | 0,85 (0,05 bis 2,47) | −0,02 (−0,21 bis 0,15) | 49 % |
| anleitung | −0,02 ± 0,01 | 0,30 (0,01 bis 0,78) | 0,02 (−0,05 bis 0,10) | 100 % |
| gruppensituation | −0,03 ± 0,00 | −0,00 (−0,02 bis 0,02) | −0,02 (−0,04 bis −0,01) | 1 % |
| ergebnistraeger | −0,03 ± 0,03 | 1,29 (0,47 bis 3,08) | −0,05 (−0,25 bis 0,10) | 61 % |
| material | −0,04 ± 0,04 | 3,02 (1,23 bis 6,19) | −0,21 (−0,55 bis 0,03) | 76 % |
| input | −0,04 ± 0,01 | 0,21 (−0,21 bis 1,29) | −0,01 (−0,15 bis 0,17) | 47 % |
| anforderungsbereich | −0,04 ± 0,01 | 0,82 (−0,03 bis 1,80) | −0,04 (−0,25 bis 0,23) | 91 % |
| anwendungsfeld | −0,04 ± 0,06 | 3,00 (1,43 bis 5,20) | −0,12 (−0,34 bis 0,11) | 88 % |
| kreativitaet | −0,05 ± 0,02 | 0,97 (0,25 bis 2,08) | −0,01 (−0,16 bis 0,23) | 59 % |
| stundenfunktion | −0,05 ± 0,01 | 0,30 (−0,13 bis 1,25) | −0,08 (−0,25 bis 0,08) | 100 % |
| differenzierung | −0,06 ± 0,01 | 0,38 (−0,06 bis 1,37) | 0,02 (−0,18 bis 0,27) | 36 % |
| reihenfolge | −0,06 ± 0,03 | 0,74 (−0,15 bis 2,02) | −0,10 (−0,35 bis 0,14) | 91 % |
| vorwissen | −0,06 ± 0,00 | −0,02 (−0,30 bis 0,30) | −0,03 (−0,11 bis 0,06) | 21 % |
| uebung | −0,07 ± 0,02 | 0,64 (0,18 bis 1,55) | 0,03 (−0,16 bis 0,19) | 41 % |
| unterstuetzung | −0,07 ± 0,01 | 0,07 (−0,13 bis 0,40) | 0,01 (−0,09 bis 0,12) | 18 % |
| untersuchung | −0,07 ± 0,03 | 1,46 (0,23 bis 2,97) | −0,12 (−0,32 bis 0,04) | 38 % |
| oeffentlichkeit | −0,07 ± 0,01 | −0,02 (−0,33 bis 0,35) | −0,00 (−0,11 bis 0,12) | 41 % |
| wissensart | −0,07 ± 0,03 | 1,06 (0,23 bis 2,09) | −0,07 (−0,24 bis 0,07) | 98 % |
| differenzierungsart | −0,08 ± 0,01 | 0,39 (−0,23 bis 2,02) | −0,00 (−0,13 bis 0,24) | 38 % |
| nachbereitung | −0,09 ± 0,01 | −0,01 (−0,14 bis 0,13) | −0,06 (−0,14 bis −0,00) | 10 % |
| granularitaet | −0,09 ± 0,02 | 0,07 (−0,43 bis 0,57) | 0,03 (−0,18 bis 0,32) | 54 % |
| fachbereich | −0,11 ± 0,03 | 1,09 (−0,21 bis 2,94) | −0,02 (−0,31 bis 0,21) | 100 % |
| sicherung | −0,11 ± 0,01 | 0,09 (−0,35 bis 0,98) | −0,04 (−0,17 bis 0,07) | 27 % |
| gruppenbildung | −0,12 ± 0,01 | 0,07 (−0,11 bis 0,46) | −0,01 (−0,12 bis 0,10) | 24 % |
| reflexion | −0,12 ± 0,01 | 0,06 (−0,25 bis 0,55) | −0,05 (−0,22 bis 0,08) | 29 % |
| stundenprodukt | −0,12 ± 0,06 | 5,07 (2,79 bis 7,66) | −0,16 (−0,47 bis 0,10) | 100 % |
| beteiligung | −0,12 ± 0,01 | −0,05 (−0,33 bis 0,28) | −0,08 (−0,21 bis 0,05) | 51 % |
| problemstruktur | −0,13 ± 0,03 | 1,66 (0,47 bis 3,69) | −0,08 (−0,29 bis 0,20) | 98 % |
| erkenntnisweg | −0,13 ± 0,06 | 2,89 (1,01 bis 5,71) | −0,15 (−0,35 bis 0,01) | 54 % |
| aktivierung | −0,15 ± 0,02 | 0,34 (−0,07 bis 1,28) | −0,14 (−0,25 bis −0,03) | 39 % |
| komplexitaet | −0,16 ± 0,02 | 1,41 (0,57 bis 2,63) | −0,10 (−0,23 bis 0,08) | 91 % |
| transfer | −0,17 ± 0,01 | 0,64 (0,14 bis 1,50) | −0,07 (−0,29 bis 0,12) | 40 % |
| phasenfolge | −0,17 ± 0,01 | −0,09 (−0,54 bis 0,27) | −0,09 (−0,22 bis 0,01) | 97 % |
| planungsprofil | −0,18 ± 0,01 | −0,12 (−0,29 bis 0,03) | −0,11 (−0,22 bis −0,01) | 91 % |
| bildungsstufe | −0,19 ± 0,03 | 0,12 (−0,25 bis 0,47) | 0,04 (−0,20 bis 0,34) | 81 % |
| kompetenzbereich | −0,20 ± 0,06 | 4,07 (1,57 bis 7,21) | −0,24 (−0,44 bis −0,01) | 96 % |
| sozialformwechsel | −0,20 ± 0,01 | −0,06 (−0,47 bis 0,71) | −0,12 (−0,24 bis 0,04) | 38 % |
| gruppengroesse | −0,22 ± 0,01 | −0,05 (−0,41 bis 0,34) | −0,12 (−0,28 bis 0,04) | 48 % |
| aktivitaet | −0,22 ± 0,04 | 1,65 (0,49 bis 3,31) | −0,20 (−0,38 bis −0,02) | 98 % |
| entscheidungsrecht | −0,37 ± 0,01 | 0,04 (−0,43 bis 0,52) | −0,25 (−0,50 bis −0,06) | 93 % |
| aufhaenger | −0,44 ± 0,02 | 0,04 (−0,60 bis 1,26) | −0,28 (−0,58 bis −0,07) | 85 % |
| fach | −0,56 ± 0,06 | 1,47 (0,34 bis 4,52) | −0,36 (−0,74 bis 0,03) | 93 % |

62 der 104 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 17,02 | 50 % |
| Kern der Stunde (7) | 9,02 | 27 % |
| Kette | 4,89 | 14 % |
| Ziel (2) | 2,62 | 8 % |
| Ansatz (gelesen) | 1,48 | 4 % |
| Rahmen | −1,04 | -3 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 11): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| personal | 1 % | 0,30 (0,09 bis 1,05) | 0,05 (0,03 bis 0,14) | ja |
| unterschied | 4 % | 0,21 (0,01 bis 1,16) | −0,00 (−0,02 bis 0,02) | ja |
| heterogenitaet | 4 % | 0,04 (−0,14 bis 0,54) | 0,03 (−0,03 bis 0,12) | nein |
| foerderbedarf | 2 % | 0,03 (−0,10 bis 0,55) | −0,01 (−0,03 bis 0,01) | nein |
| beurteilung | 3 % | −0,00 (−0,01 bis 0,01) | 0,02 (−0,01 bis 0,05) | nein |
| gruppensituation | 1 % | −0,00 (−0,02 bis 0,02) | −0,02 (−0,04 bis −0,01) | nein |
| motivation | 0 % | −0,00 (−0,00 bis 0,01) | 0,00 (−0,00 bis 0,01) | nein |
| selbststaendigkeit | 3 % | −0,00 (−0,02 bis 0,02) | 0,01 (−0,00 bis 0,03) | nein |
| sicherheit | 1 % | −0,00 (−0,01 bis 0,01) | −0,00 (−0,01 bis 0,00) | nein |
| vorgaben | 0 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,01 bis −0,00) | nein |
| zielstruktur | 0 % | −0,00 (−0,00 bis 0,02) | −0,00 (−0,01 bis −0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 5c88d500192ac3807a0f0a36fc6bbfc84aa79ab27462ee6a6952763d6188a80f, python 3.13.18, numpy 2.5.3.

## Wirkung in der App

### Kette

2518 Fälle, Treffer mit allen Merkmalen 91,90 (90,90 bis 93,00) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −91,90 (−93,00 bis −90,90) | < 0,001 | 100 % |
| Ziel (2) | 13,5 % | −0,50 (−1,40 bis 0,40) | 0,349 | 100 % |
| weitere Merkmale | 10,4 % | −2,70 (−3,60 bis −1,90) | < 0,001 | 100 % |
| Ansatz (gelesen) | 1,1 % | −0,30 (−0,70 bis 0,00) | 0,292 | 71 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| zielart | 12,3 % | −0,60 (−1,60 bis 0,30) | 1 | 100 % |
| hauptarbeitsform | 11,4 % | −3,30 (−4,20 bis −2,30) | < 0,001 | 100 % |
| arbeitsgegenstand | 8,3 % | −2,20 (−3,00 bis −1,40) | < 0,001 | 100 % |
| ausgangspunkt | 8,3 % | 0,60 (−0,10 bis 1,30) | 1 | 100 % |
| handlung | 5,7 % | −0,70 (−1,30 bis −0,10) | 1 | 100 % |
| stundenfunktion | 5,0 % | 0,80 (0,20 bis 1,40) | 0,835 | 100 % |
| sozialform | 4,6 % | −0,70 (−1,30 bis −0,10) | 1 | 100 % |
| stundenprodukt | 4,5 % | 0,00 (−0,60 bis 0,50) | 1 | 100 % |
| vorlauf | 3,4 % | 0,00 (−0,40 bis 0,60) | 1 | 100 % |
| lernzielniveau | 2,3 % | 0,00 (−0,30 bis 0,20) | 1 | 95 % |
| wissensart | 2,3 % | 0,50 (−0,10 bis 1,10) | 1 | 68 % |
| stoffumfang | 2,3 % | 0,40 (0,00 bis 0,90) | 1 | 90 % |
| anlass | 1,5 % | −0,10 (−0,40 bis 0,20) | 1 | 91 % |
| kompetenzbereich | 1,5 % | 0,00 (−0,40 bis 0,30) | 1 | 86 % |
| weltbezug | 1,5 % | −0,20 (−0,50 bis 0,20) | 1 | 100 % |
| anleitung | 1,4 % | 0,10 (−0,10 bis 0,40) | 1 | 91 % |
| lernprozess | 1,3 % | 0,00 (−0,20 bis 0,30) | 1 | 75 % |
| facharbeitsweise | 1,2 % | −0,20 (−0,50 bis 0,10) | 1 | 92 % |
| repraesentation | 1,2 % | −0,20 (−0,50 bis 0,00) | 1 | 97 % |
| komplexitaet | 1,2 % | 0,30 (−0,20 bis 0,70) | 1 | 60 % |
| verfahren | 1,2 % | −0,60 (−1,10 bis −0,10) | 1 | 50 % |
| ansatz | 1,1 % | −0,30 (−0,70 bis 0,00) | 1 | 71 % |
| anwendungsfeld | 1,1 % | 0,10 (−0,30 bis 0,50) | 1 | 67 % |
| praxis | 1,0 % | 0,10 (−0,30 bis 0,40) | 1 | 62 % |
| aufhaenger | 1,0 % | −0,30 (−0,90 bis 0,30) | 1 | 40 % |
| erkenntnisweg | 0,9 % | 0,00 (−0,40 bis 0,40) | 1 | 54 % |
| material | 0,9 % | 0,10 (−0,20 bis 0,30) | 1 | 78 % |
| anforderungsbereich | 0,9 % | 0,30 (−0,10 bis 0,70) | 1 | 62 % |
| problemstruktur | 0,8 % | 0,30 (−0,10 bis 0,70) | 1 | 58 % |
| strittigkeit | 0,8 % | −0,40 (−0,70 bis −0,10) | 1 | 53 % |
| informationsverteilung | 0,8 % | −0,30 (−0,70 bis 0,00) | 1 | 48 % |
| wissensquelle | 0,8 % | −0,30 (−0,50 bis 0,00) | 1 | 74 % |
| wer-mit-wem | 0,8 % | 0,00 (−0,40 bis 0,40) | 1 | 56 % |
| aktivitaet | 0,7 % | 0,20 (−0,10 bis 0,50) | 1 | 57 % |
| reihenfolge | 0,7 % | −0,20 (−1,00 bis 0,40) | 1 | 32 % |
| untersuchung | 0,6 % | 0,20 (−0,20 bis 0,50) | 1 | 51 % |
| sprachanforderung | 0,6 % | 0,40 (0,00 bis 0,80) | 1 | 43 % |
| ausdruck | 0,6 % | −0,20 (−0,50 bis 0,10) | 1 | 72 % |
| produktart | 0,6 % | −0,10 (−0,40 bis 0,10) | 1 | 54 % |
| spielform | 0,6 % | −0,10 (−0,40 bis 0,20) | 1 | 61 % |
| ergebnistraeger | 0,6 % | −0,20 (−0,70 bis 0,20) | 1 | 35 % |
| zusammenarbeit | 0,6 % | −0,30 (−0,80 bis 0,20) | 1 | 46 % |
| erfahrungslernen | 0,5 % | −0,30 (−0,70 bis 0,10) | 1 | 45 % |
| lernwegorganisation | 0,5 % | −0,20 (−0,60 bis 0,30) | 1 | 45 % |
| kreativitaet | 0,4 % | 0,00 (−0,60 bis 0,60) | 1 | 26 % |
| entscheidungsrecht | 0,4 % | 0,10 (−0,20 bis 0,60) | 1 | 34 % |
| uebung | 0,3 % | 1,10 (0,20 bis 2,30) | 1 | 18 % |
| aktivierung | 0,3 % | 0,00 (−0,40 bis 0,40) | 1 | 31 % |
| darstellungsform | 0,3 % | −0,10 (−0,70 bis 0,30) | 1 | 28 % |
| perspektiven | 0,3 % | 0,20 (0,00 bis 0,60) | 1 | 19 % |
| entdeckbarkeit | 0,2 % | −0,20 (−0,50 bis 0,00) | 1 | 24 % |
| transfer | 0,2 % | 0,30 (0,00 bis 0,80) | 1 | 15 % |
| vorwissen | 0,2 % | 0,00 (−0,50 bis 0,50) | 1 | 23 % |
| begleitziel | 0,2 % | −0,20 (−0,60 bis 0,00) | 1 | 18 % |
| rueckmeldung | 0,2 % | 0,00 (−1,00 bis 1,00) | 1 | 12 % |
| zerlegbarkeit | 0,2 % | 0,60 (0,00 bis 1,50) | 1 | 13 % |
| diskurs | 0,2 % | −0,10 (−0,30 bis 0,00) | 1 | 42 % |
| informationsfluss | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 25 % |
| gruppenbildung | 0,2 % | −0,20 (−0,80 bis 0,40) | 1 | 19 % |
| abhaengigkeit | 0,2 % | −0,40 (−0,90 bis 0,00) | 1 | 23 % |
| zusammenfuehrung | 0,2 % | 0,00 (−0,60 bis 0,60) | 1 | 19 % |
| beurteilung | 0,1 % | 0,80 (0,00 bis 2,30) | 1 | 5 % |
| input | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 18 % |
| bewegungsmuster | 0,1 % | −0,40 (−1,90 bis 0,80) | 1 | 10 % |
| loesungsweg | 0,1 % | 0,20 (0,00 bis 0,70) | 1 | 17 % |
| vorliebe | 0,1 % | −0,50 (−1,40 bis 0,00) | 1 | 8 % |
| problemfunktion | 0,1 % | 0,40 (0,00 bis 0,90) | 1 | 22 % |
| lernendenrolle | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 16 % |
| reflexion | 0,1 % | 0,00 (−0,80 bis 0,80) | 1 | 15 % |
| rueckmeldeform | 0,1 % | −0,80 (−2,40 bis 0,00) | 1 | 5 % |
| sicherung | 0,1 % | −1,00 (−2,90 bis 0,00) | 1 | 4 % |
| regelung | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 26 % |
| unterstuetzung | 0,1 % | 0,00 (−1,70 bis 1,70) | 1 | 7 % |
| granularitaet | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 60 % |
| lernort | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 50 % |
| phasenfolge | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 95 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 56 % |
| heterogenitaet | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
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
| differenzierung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 36 % |
| selbststaendigkeit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| rolle | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 11 % |
| nachbereitung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| aufwand | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |

73 Merkmale ändern die Wahl, 21 gelesene nie.

### Ansatz (unter den ersten zwei)

2518 Fälle, Treffer mit allen Merkmalen 96,10 (95,40 bis 96,90) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 28,8 % | −7,10 (−8,30 bis −6,00) | < 0,001 | 100 % |
| weitere Merkmale | 24,3 % | −7,60 (−8,70 bis −6,60) | < 0,001 | 100 % |
| Ziel (2) | 12,5 % | −0,60 (−1,20 bis 0,00) | 0,109 | 100 % |
| Ansatz (gelesen) | 10,0 % | −1,60 (−2,40 bis −0,90) | < 0,001 | 71 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| arbeitsgegenstand | 12,4 % | −0,80 (−1,50 bis −0,20) | 1 | 100 % |
| hauptarbeitsform | 11,0 % | −0,80 (−1,50 bis −0,20) | 1 | 100 % |
| sozialform | 11,0 % | −0,60 (−1,30 bis 0,00) | 1 | 100 % |
| ansatz | 10,0 % | −1,60 (−2,40 bis −0,90) | 0,005 | 71 % |
| handlung | 9,8 % | −0,30 (−0,90 bis 0,30) | 1 | 100 % |
| zielart | 9,8 % | −0,10 (−0,70 bis 0,40) | 1 | 100 % |
| ausgangspunkt | 7,8 % | 0,10 (−0,50 bis 0,70) | 1 | 100 % |
| stundenprodukt | 7,8 % | 0,00 (−0,50 bis 0,60) | 1 | 100 % |
| stundenfunktion | 6,7 % | −0,60 (−1,20 bis −0,10) | 1 | 100 % |
| vorlauf | 4,7 % | −0,80 (−1,40 bis −0,30) | 0,340 | 100 % |
| anlass | 4,6 % | −0,60 (−1,10 bis −0,10) | 1 | 91 % |
| weltbezug | 4,3 % | −0,40 (−0,90 bis 0,00) | 1 | 100 % |
| anforderungsbereich | 4,3 % | −0,30 (−0,80 bis 0,10) | 1 | 62 % |
| wissensquelle | 4,3 % | −0,30 (−0,80 bis 0,20) | 1 | 74 % |
| anleitung | 4,2 % | −0,20 (−0,70 bis 0,20) | 1 | 91 % |
| lernzielniveau | 4,2 % | −0,10 (−0,40 bis 0,20) | 1 | 95 % |
| wissensart | 3,8 % | −0,40 (−0,80 bis 0,20) | 1 | 68 % |
| facharbeitsweise | 3,3 % | −0,30 (−0,70 bis 0,10) | 1 | 92 % |
| anwendungsfeld | 3,2 % | −0,10 (−0,70 bis 0,40) | 1 | 67 % |
| lernprozess | 3,2 % | −0,40 (−1,00 bis 0,10) | 1 | 75 % |
| stoffumfang | 3,2 % | −0,50 (−1,00 bis 0,00) | 1 | 90 % |
| erfahrungslernen | 2,9 % | −0,80 (−1,40 bis −0,30) | 1 | 45 % |
| kompetenzbereich | 2,8 % | −0,20 (−0,70 bis 0,30) | 1 | 86 % |
| komplexitaet | 2,8 % | −0,50 (−1,00 bis 0,00) | 1 | 60 % |
| untersuchung | 2,7 % | 0,10 (−0,50 bis 0,70) | 1 | 51 % |
| sprachanforderung | 2,7 % | −0,80 (−1,50 bis −0,30) | 1 | 43 % |
| wer-mit-wem | 2,7 % | 0,20 (−0,40 bis 0,70) | 1 | 56 % |
| verfahren | 2,6 % | −0,30 (−0,90 bis 0,20) | 1 | 50 % |
| ausdruck | 2,6 % | −0,30 (−0,70 bis 0,10) | 1 | 72 % |
| aktivitaet | 2,5 % | −0,10 (−0,60 bis 0,40) | 1 | 57 % |
| repraesentation | 2,5 % | −0,10 (−0,40 bis 0,20) | 1 | 97 % |
| reihenfolge | 2,3 % | −0,40 (−0,90 bis 0,00) | 1 | 32 % |
| praxis | 2,3 % | 0,10 (−0,40 bis 0,60) | 1 | 62 % |
| aufhaenger | 2,2 % | −0,30 (−1,00 bis 0,40) | 1 | 40 % |
| erkenntnisweg | 2,1 % | −0,80 (−1,50 bis −0,20) | 1 | 54 % |
| informationsverteilung | 2,1 % | −0,70 (−1,40 bis 0,00) | 1 | 48 % |
| problemstruktur | 2,0 % | −0,30 (−0,80 bis 0,20) | 1 | 58 % |
| material | 2,0 % | 0,10 (−0,20 bis 0,40) | 1 | 78 % |
| strittigkeit | 1,8 % | 0,10 (−0,20 bis 0,50) | 1 | 53 % |
| diskurs | 1,6 % | −0,10 (−0,70 bis 0,50) | 1 | 42 % |
| aktivierung | 1,5 % | −0,30 (−0,80 bis 0,30) | 1 | 31 % |
| spielform | 1,5 % | 0,00 (−0,30 bis 0,30) | 1 | 61 % |
| ergebnistraeger | 1,5 % | −0,20 (−0,80 bis 0,40) | 1 | 35 % |
| zusammenarbeit | 1,5 % | 0,10 (−0,30 bis 0,50) | 1 | 46 % |
| entscheidungsrecht | 1,5 % | −0,10 (−0,80 bis 0,60) | 1 | 34 % |
| produktart | 1,4 % | 0,10 (−0,30 bis 0,40) | 1 | 54 % |
| lernwegorganisation | 1,3 % | −0,30 (−0,80 bis 0,30) | 1 | 45 % |
| darstellungsform | 1,3 % | −0,30 (−1,00 bis 0,30) | 1 | 28 % |
| regelung | 1,2 % | 0,00 (−0,60 bis 0,60) | 1 | 26 % |
| uebung | 1,1 % | −0,50 (−1,40 bis 0,50) | 1 | 18 % |
| begleitziel | 1,0 % | −1,90 (−3,20 bis −0,90) | 0,359 | 18 % |
| problemfunktion | 1,0 % | 0,00 (0,00 bis 0,00) | 1 | 22 % |
| zusammenfuehrung | 0,9 % | −0,40 (−1,10 bis 0,00) | 1 | 19 % |
| loesungsweg | 0,8 % | −0,20 (−0,70 bis 0,00) | 1 | 17 % |
| reflexion | 0,8 % | −0,30 (−1,30 bis 0,50) | 1 | 15 % |
| abhaengigkeit | 0,8 % | −0,20 (−0,70 bis 0,40) | 1 | 23 % |
| entdeckbarkeit | 0,7 % | −0,70 (−1,30 bis −0,20) | 1 | 24 % |
| perspektiven | 0,7 % | −0,20 (−0,60 bis 0,00) | 1 | 19 % |
| lernendenrolle | 0,7 % | 0,00 (0,00 bis 0,00) | 1 | 16 % |
| vorwissen | 0,6 % | 0,20 (0,00 bis 0,50) | 1 | 23 % |
| kreativitaet | 0,6 % | 0,10 (−0,60 bis 0,90) | 1 | 26 % |
| zerlegbarkeit | 0,5 % | −0,30 (−1,20 bis 0,60) | 1 | 13 % |
| informationsfluss | 0,5 % | 0,20 (0,00 bis 0,50) | 1 | 25 % |
| gruppenbildung | 0,5 % | 0,00 (−0,60 bis 0,60) | 1 | 19 % |
| vorliebe | 0,4 % | 0,00 (0,00 bis 0,00) | 1 | 8 % |
| transfer | 0,3 % | −0,30 (−0,80 bis 0,00) | 1 | 15 % |
| rolle | 0,3 % | 0,00 (−1,40 bis 1,40) | 1 | 11 % |
| input | 0,2 % | −0,20 (−1,10 bis 0,40) | 1 | 18 % |
| bewegungsmuster | 0,2 % | −0,40 (−1,20 bis 0,00) | 1 | 10 % |
| unterstuetzung | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 7 % |
| rueckmeldung | 0,1 % | −0,30 (−1,30 bis 0,00) | 1 | 12 % |
| sicherung | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| granularitaet | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 60 % |
| lernort | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 50 % |
| phasenfolge | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 95 % |
| beurteilung | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 56 % |
| heterogenitaet | 0,0 % | 0,00 (−2,30 bis 2,30) | 1 | 5 % |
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

72 Merkmale ändern die Wahl, 22 gelesene nie.

### Einzelmethoden (unter den ersten fünf)

1674 Fälle, Treffer mit allen Merkmalen 58,30 (50,90 bis 68,30) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −58,30 (−68,10 bis −50,90) | < 0,001 | 100 % |
| weitere Merkmale | 45,1 % | −4,80 (−6,40 bis −3,50) | < 0,001 | 100 % |
| Rahmen | 29,7 % | −1,50 (−2,60 bis −0,20) | 0,007 | 100 % |
| Ziel (2) | 21,5 % | −1,80 (−2,80 bis −0,70) | 0,002 | 100 % |
| Kette | 18,0 % | −0,70 (−1,60 bis 0,30) | 0,157 | 100 % |
| Ansatz (gelesen) | 3,2 % | −0,40 (−0,80 bis 0,10) | 0,405 | 77 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| sozialform | 24,6 % | −0,80 (−1,90 bis 0,40) | 1 | 100 % |
| hauptarbeitsform | 20,7 % | −0,40 (−1,30 bis 0,70) | 1 | 100 % |
| fachbereich | 18,8 % | −0,30 (−1,10 bis 0,50) | 1 | 100 % |
| kette | 18,0 % | −0,70 (−1,50 bis 0,40) | 1 | 100 % |
| stundenprodukt | 17,5 % | −0,70 (−1,70 bis 0,50) | 1 | 100 % |
| handlung | 16,1 % | −0,50 (−1,50 bis 0,40) | 1 | 100 % |
| arbeitsgegenstand | 15,8 % | −0,30 (−1,00 bis 0,70) | 1 | 100 % |
| ausgangspunkt | 14,6 % | −0,50 (−1,40 bis 0,30) | 1 | 100 % |
| planungsprofil | 14,3 % | −0,20 (−0,90 bis 0,40) | 1 | 96 % |
| zielart | 13,6 % | −0,10 (−0,90 bis 0,50) | 1 | 100 % |
| stundenfunktion | 13,5 % | 0,10 (−0,80 bis 1,00) | 1 | 100 % |
| material | 13,0 % | −0,30 (−1,20 bis 0,50) | 1 | 89 % |
| vorlauf | 11,7 % | −0,10 (−0,90 bis 0,60) | 1 | 100 % |
| bildungsstufe | 10,6 % | −0,30 (−1,00 bis 0,60) | 1 | 85 % |
| repraesentation | 9,1 % | −0,30 (−1,10 bis 0,60) | 1 | 99 % |
| ausdruck | 7,8 % | 0,60 (−0,10 bis 1,30) | 1 | 86 % |
| verfahren | 7,4 % | −0,10 (−0,50 bis 0,30) | 1 | 99 % |
| weltbezug | 7,1 % | −0,10 (−0,60 bis 0,60) | 1 | 100 % |
| aufhaenger | 6,9 % | −0,10 (−0,70 bis 0,70) | 1 | 80 % |
| facharbeitsweise | 6,9 % | 0,10 (−0,50 bis 0,90) | 1 | 97 % |
| reihenfolge | 6,7 % | −0,10 (−0,60 bis 0,40) | 1 | 87 % |
| stoffumfang | 6,2 % | 0,30 (−0,40 bis 0,90) | 1 | 99 % |
| praxis | 5,6 % | 0,00 (−0,40 bis 0,40) | 1 | 95 % |
| wissensquelle | 5,6 % | −0,10 (−0,70 bis 0,50) | 1 | 85 % |
| zusammenarbeit | 5,6 % | 0,30 (−0,20 bis 0,90) | 1 | 83 % |
| spielform | 5,6 % | −0,40 (−1,00 bis 0,20) | 1 | 68 % |
| lernwegorganisation | 5,4 % | 0,40 (−0,20 bis 0,90) | 1 | 76 % |
| aktivitaet | 5,3 % | 0,30 (−0,10 bis 0,90) | 1 | 95 % |
| kompetenzbereich | 5,1 % | 0,50 (0,10 bis 0,80) | 1 | 97 % |
| wissensart | 5,1 % | −0,20 (−0,70 bis 0,40) | 1 | 98 % |
| darstellungsform | 5,1 % | −0,70 (−2,30 bis 0,90) | 1 | 42 % |
| anwendungsfeld | 5,0 % | 0,30 (−0,20 bis 0,90) | 1 | 91 % |
| komplexitaet | 5,0 % | 0,20 (−0,30 bis 0,80) | 1 | 91 % |
| sprachanforderung | 4,9 % | 0,20 (−0,40 bis 0,80) | 1 | 68 % |
| phasenfolge | 4,7 % | −0,10 (−0,50 bis 0,40) | 1 | 96 % |
| lernzielniveau | 4,4 % | 0,10 (−0,20 bis 0,50) | 1 | 98 % |
| bewegungsmuster | 4,4 % | 0,10 (−0,80 bis 1,10) | 1 | 46 % |
| perspektiven | 4,3 % | 0,30 (−0,30 bis 0,90) | 1 | 48 % |
| anleitung | 4,2 % | 0,00 (−0,30 bis 0,40) | 1 | 100 % |
| entscheidungsrecht | 4,2 % | −0,10 (−0,40 bis 0,30) | 1 | 96 % |
| lernprozess | 4,2 % | 0,30 (0,00 bis 0,70) | 1 | 100 % |
| anforderungsbereich | 4,1 % | −0,10 (−0,40 bis 0,40) | 1 | 95 % |
| anlass | 4,1 % | −0,10 (−0,60 bis 0,40) | 1 | 100 % |
| uebung | 3,9 % | 0,10 (−0,40 bis 0,90) | 1 | 51 % |
| produktart | 3,8 % | 0,10 (−0,60 bis 0,70) | 1 | 78 % |
| rolle | 3,8 % | −0,40 (−1,00 bis 0,10) | 1 | 79 % |
| strittigkeit | 3,8 % | −0,10 (−0,60 bis 0,40) | 1 | 78 % |
| input | 3,6 % | 0,10 (−0,70 bis 1,00) | 1 | 56 % |
| lernendenrolle | 3,6 % | −0,10 (−0,60 bis 0,30) | 1 | 64 % |
| beteiligung | 3,6 % | −0,30 (−0,90 bis 0,40) | 1 | 54 % |
| granularitaet | 3,5 % | 0,10 (−0,50 bis 1,10) | 1 | 49 % |
| diskurs | 3,4 % | −0,10 (−0,60 bis 0,80) | 1 | 66 % |
| oeffentlichkeit | 3,4 % | 0,00 (−0,80 bis 1,00) | 1 | 34 % |
| regelung | 3,2 % | 0,00 (−0,60 bis 0,50) | 1 | 64 % |
| ansatz | 3,2 % | −0,40 (−0,80 bis 0,10) | 1 | 77 % |
| problemstruktur | 3,1 % | 0,10 (−0,30 bis 0,60) | 1 | 99 % |
| zerlegbarkeit | 3,1 % | 0,30 (−0,30 bis 1,00) | 1 | 54 % |
| erfahrungslernen | 3,1 % | 0,30 (−0,10 bis 0,70) | 1 | 73 % |
| entdeckbarkeit | 3,0 % | 0,10 (−0,40 bis 0,80) | 1 | 59 % |
| untersuchung | 3,0 % | 0,40 (−0,20 bis 1,00) | 1 | 57 % |
| aktivierung | 3,0 % | 0,40 (−0,60 bis 1,40) | 1 | 42 % |
| ergebnistraeger | 2,9 % | 0,20 (−0,40 bis 1,00) | 1 | 59 % |
| kreativitaet | 2,9 % | 0,40 (−0,20 bis 1,10) | 1 | 63 % |
| abhaengigkeit | 2,8 % | 0,10 (−0,40 bis 0,60) | 1 | 71 % |
| arbeitsteilung | 2,6 % | 0,50 (−0,10 bis 1,10) | 1 | 63 % |
| informationsfluss | 2,6 % | 0,30 (−0,70 bis 1,40) | 1 | 28 % |
| informationsverteilung | 2,6 % | 0,20 (−0,20 bis 0,70) | 1 | 94 % |
| erkenntnisweg | 2,3 % | 0,00 (−0,70 bis 0,70) | 1 | 61 % |
| sozialformwechsel | 2,2 % | 0,10 (−0,60 bis 1,00) | 1 | 48 % |
| rueckmeldung | 2,2 % | −1,30 (−4,10 bis 0,40) | 1 | 20 % |
| lernort | 2,2 % | 0,20 (−0,50 bis 1,00) | 1 | 46 % |
| reflexion | 2,0 % | 0,10 (−0,70 bis 0,90) | 1 | 26 % |
| fach | 1,7 % | 0,00 (−0,30 bis 0,40) | 1 | 91 % |
| transfer | 1,7 % | 0,30 (−0,40 bis 1,00) | 1 | 39 % |
| unterstuetzung | 1,7 % | −1,40 (−2,60 bis 0,10) | 1 | 22 % |
| affektives-ziel | 1,4 % | −0,30 (−1,50 bis 0,30) | 1 | 31 % |
| differenzierungsart | 1,3 % | 0,60 (−0,40 bis 1,60) | 1 | 26 % |
| zusammenfuehrung | 1,2 % | −0,20 (−0,50 bis 0,20) | 1 | 31 % |
| differenzierung | 1,2 % | 0,00 (−0,60 bis 0,40) | 1 | 40 % |
| rueckmeldeform | 1,2 % | −0,80 (−3,10 bis 0,70) | 1 | 16 % |
| gruppenbildung | 1,0 % | −0,10 (−0,60 bis 0,50) | 1 | 34 % |
| vorliebe | 0,9 % | 0,10 (−1,10 bis 1,40) | 1 | 15 % |
| sicherung | 0,8 % | 0,20 (−1,00 bis 1,10) | 1 | 19 % |
| vorwissen | 0,8 % | −0,20 (−0,90 bis 0,50) | 1 | 25 % |
| interaktion | 0,7 % | 0,10 (−0,10 bis 0,40) | 1 | 82 % |
| problemfunktion | 0,6 % | 0,00 (−0,80 bis 1,10) | 1 | 22 % |
| loesungsweg | 0,5 % | 0,10 (−1,20 bis 1,90) | 1 | 18 % |
| beurteilung | 0,5 % | −2,40 (−7,70 bis 1,70) | 1 | 6 % |
| konzentration | 0,5 % | 1,50 (−0,30 bis 4,40) | 1 | 8 % |
| zuweisung | 0,5 % | −0,40 (−2,10 bis 1,10) | 1 | 8 % |
| begleitziel | 0,4 % | 0,00 (0,00 bis 0,00) | 1 | 19 % |
| nachbereitung | 0,4 % | 2,40 (−0,70 bis 8,20) | 1 | 6 % |
| heterogenitaet | 0,4 % | 0,70 (−4,40 bis 6,90) | 1 | 4 % |
| sicherheit | 0,4 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| wer-mit-wem | 0,1 % | 0,00 (−0,30 bis 0,10) | 1 | 65 % |
| fehlvorstellungen | 0,1 % | −1,10 (−3,70 bis 0,00) | 1 | 3 % |
| unterschied | 0,1 % | 0,90 (−2,30 bis 4,90) | 1 | 3 % |
| zielstruktur | 0,1 % | 0,00 (−6,80 bis 7,10) | 1 | 1 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 46 % |
| selbststaendigkeit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| vorgaben | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| gruppensituation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| aufwand | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| lernstandskenntnis | 0,0 % | −11,10 (−20,00 bis 0,00) | 1 | 0 % |

98 Merkmale ändern die Wahl, 9 gelesene nie.

### Großformen (unter den ersten drei)

1674 Fälle, Treffer mit allen Merkmalen 79,80 (74,60 bis 84,60) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −79,80 (−84,70 bis −74,40) | < 0,001 | 100 % |
| weitere Merkmale | 50,2 % | −5,30 (−10,50 bis 1,50) | 0,216 | 100 % |
| Ziel (2) | 28,0 % | −2,90 (−5,30 bis 0,00) | 0,584 | 100 % |
| Rahmen | 27,5 % | −1,40 (−4,50 bis 1,80) | 1 | 100 % |
| Kette | 20,5 % | 0,50 (−2,00 bis 3,40) | 1 | 100 % |
| Ansatz (gelesen) | 3,6 % | −0,60 (−2,20 bis 0,00) | 1 | 77 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| sozialform | 28,3 % | −4,80 (−9,30 bis 0,60) | 1 | 100 % |
| hauptarbeitsform | 21,4 % | −2,20 (−4,80 bis 0,80) | 1 | 100 % |
| fachbereich | 21,0 % | −2,40 (−4,50 bis −0,70) | 1 | 100 % |
| kette | 20,5 % | 0,50 (−2,10 bis 3,30) | 1 | 100 % |
| handlung | 20,0 % | −1,40 (−3,70 bis 0,70) | 1 | 100 % |
| stundenprodukt | 19,8 % | −1,00 (−2,70 bis 1,90) | 1 | 100 % |
| vorlauf | 19,5 % | −1,00 (−3,30 bis 1,90) | 1 | 100 % |
| arbeitsgegenstand | 18,9 % | −1,90 (−4,80 bis 2,60) | 1 | 100 % |
| ausgangspunkt | 17,9 % | 0,00 (−2,20 bis 2,50) | 1 | 100 % |
| zielart | 17,0 % | −1,40 (−4,20 bis 1,70) | 1 | 100 % |
| planungsprofil | 16,7 % | 0,50 (−1,50 bis 2,40) | 1 | 96 % |
| stundenfunktion | 16,7 % | −0,70 (−2,20 bis 1,20) | 1 | 100 % |
| bildungsstufe | 13,4 % | 1,80 (−1,80 bis 5,50) | 1 | 85 % |
| material | 11,4 % | 0,00 (−2,00 bis 1,90) | 1 | 89 % |
| aufhaenger | 9,1 % | 1,10 (0,00 bis 3,40) | 1 | 80 % |
| ausdruck | 8,8 % | −1,10 (−2,50 bis 0,00) | 1 | 86 % |
| praxis | 8,2 % | 0,00 (−1,30 bis 1,70) | 1 | 95 % |
| repraesentation | 8,2 % | 0,50 (0,00 bis 1,50) | 1 | 99 % |
| weltbezug | 7,9 % | 0,50 (−1,00 bis 2,70) | 1 | 100 % |
| reihenfolge | 7,0 % | 1,10 (0,00 bis 3,40) | 1 | 87 % |
| stoffumfang | 6,8 % | −0,50 (−1,90 bis 0,00) | 1 | 99 % |
| verfahren | 6,3 % | 0,00 (−1,70 bis 1,50) | 1 | 99 % |
| facharbeitsweise | 6,2 % | 0,00 (0,00 bis 0,00) | 1 | 97 % |
| kompetenzbereich | 6,2 % | 0,50 (0,00 bis 2,00) | 1 | 97 % |
| darstellungsform | 6,1 % | −2,50 (−7,70 bis 0,00) | 1 | 42 % |
| anlass | 6,0 % | −0,50 (−1,60 bis 0,00) | 1 | 100 % |
| lernwegorganisation | 5,9 % | 1,10 (0,00 bis 3,30) | 1 | 76 % |
| lernzielniveau | 5,9 % | 0,50 (0,00 bis 2,00) | 1 | 98 % |
| anwendungsfeld | 5,7 % | 0,50 (0,00 bis 2,20) | 1 | 91 % |
| spielform | 5,7 % | −0,70 (−2,80 bis 0,00) | 1 | 68 % |
| bewegungsmuster | 5,7 % | −1,20 (−3,80 bis 0,00) | 1 | 46 % |
| aktivitaet | 5,4 % | −0,50 (−1,20 bis 0,00) | 1 | 95 % |
| zerlegbarkeit | 5,3 % | 0,00 (0,00 bis 0,00) | 1 | 54 % |
| wissensquelle | 5,1 % | 1,90 (0,00 bis 4,50) | 1 | 85 % |
| zusammenarbeit | 5,1 % | 0,60 (0,00 bis 2,10) | 1 | 83 % |
| entscheidungsrecht | 5,0 % | −0,50 (−2,60 bis 1,40) | 1 | 96 % |
| lernendenrolle | 4,7 % | 1,50 (0,00 bis 4,50) | 1 | 64 % |
| problemstruktur | 4,5 % | 0,50 (0,00 bis 2,00) | 1 | 99 % |
| sprachanforderung | 4,5 % | 0,00 (0,00 bis 0,00) | 1 | 68 % |
| informationsverteilung | 4,5 % | 0,00 (0,00 bis 0,00) | 1 | 94 % |
| untersuchung | 4,4 % | 0,00 (0,00 bis 0,00) | 1 | 57 % |
| strittigkeit | 4,4 % | 0,70 (0,00 bis 2,90) | 1 | 78 % |
| entdeckbarkeit | 4,2 % | 1,00 (0,00 bis 4,00) | 1 | 59 % |
| phasenfolge | 4,2 % | 0,00 (0,00 bis 0,00) | 1 | 96 % |
| wissensart | 4,2 % | 0,00 (0,00 bis 0,00) | 1 | 98 % |
| anforderungsbereich | 4,1 % | 0,50 (0,00 bis 1,90) | 1 | 95 % |
| input | 4,1 % | 0,00 (0,00 bis 0,00) | 1 | 56 % |
| kreativitaet | 4,1 % | −1,60 (−4,70 bis 0,00) | 1 | 63 % |
| lernprozess | 4,1 % | 1,00 (0,00 bis 2,90) | 1 | 100 % |
| abhaengigkeit | 3,9 % | 0,00 (0,00 bis 0,00) | 1 | 71 % |
| komplexitaet | 3,9 % | 0,50 (0,00 bis 2,20) | 1 | 91 % |
| produktart | 3,9 % | 0,00 (−1,90 bis 1,90) | 1 | 78 % |
| rolle | 3,9 % | 1,10 (0,00 bis 2,70) | 1 | 79 % |
| beteiligung | 3,9 % | 0,90 (0,00 bis 3,40) | 1 | 54 % |
| erkenntnisweg | 3,8 % | 0,00 (0,00 bis 0,00) | 1 | 61 % |
| ansatz | 3,6 % | −0,60 (−2,10 bis 0,00) | 1 | 77 % |
| erfahrungslernen | 3,6 % | 0,60 (0,00 bis 2,30) | 1 | 73 % |
| diskurs | 3,3 % | 0,00 (0,00 bis 0,00) | 1 | 66 % |
| anleitung | 3,2 % | 0,50 (0,00 bis 1,80) | 1 | 100 % |
| aktivierung | 3,2 % | 0,00 (0,00 bis 0,00) | 1 | 42 % |
| arbeitsteilung | 3,1 % | −0,80 (−1,70 bis 0,00) | 1 | 63 % |
| ergebnistraeger | 3,0 % | 0,00 (0,00 bis 0,00) | 1 | 59 % |
| lernort | 3,0 % | 2,40 (0,00 bis 6,00) | 1 | 46 % |
| regelung | 2,7 % | 1,40 (0,00 bis 3,70) | 1 | 64 % |
| fach | 2,5 % | 0,00 (0,00 bis 0,00) | 1 | 91 % |
| oeffentlichkeit | 2,4 % | 0,00 (0,00 bis 0,00) | 1 | 34 % |
| sozialformwechsel | 2,4 % | −1,20 (−3,60 bis 0,00) | 1 | 48 % |
| rueckmeldung | 2,4 % | −2,90 (−9,70 bis 0,00) | 1 | 20 % |
| granularitaet | 2,3 % | 2,70 (0,00 bis 6,90) | 1 | 49 % |
| uebung | 2,2 % | −1,20 (−3,60 bis 0,00) | 1 | 51 % |
| informationsfluss | 2,1 % | 0,00 (0,00 bis 0,00) | 1 | 28 % |
| perspektiven | 2,0 % | 0,80 (0,00 bis 3,60) | 1 | 48 % |
| unterstuetzung | 1,9 % | 0,00 (0,00 bis 0,00) | 1 | 22 % |
| rueckmeldeform | 1,9 % | −6,50 (−13,20 bis 0,00) | 1 | 16 % |
| loesungsweg | 1,8 % | 0,00 (0,00 bis 0,00) | 1 | 18 % |
| gruppenbildung | 1,7 % | 0,00 (0,00 bis 0,00) | 1 | 34 % |
| transfer | 1,6 % | 0,00 (0,00 bis 0,00) | 1 | 39 % |
| reflexion | 1,4 % | 0,00 (0,00 bis 0,00) | 1 | 26 % |
| vorwissen | 1,4 % | 2,30 (0,00 bis 8,10) | 1 | 25 % |
| zusammenfuehrung | 1,3 % | −1,20 (−4,80 bis 0,00) | 1 | 31 % |
| differenzierung | 1,3 % | −1,30 (−4,30 bis 0,00) | 1 | 40 % |
| differenzierungsart | 1,3 % | 1,30 (0,00 bis 4,40) | 1 | 26 % |
| problemfunktion | 1,3 % | −1,70 (−5,30 bis 0,00) | 1 | 22 % |
| interaktion | 1,0 % | 0,00 (0,00 bis 0,00) | 1 | 82 % |
| vorliebe | 0,9 % | −2,50 (−9,10 bis 0,00) | 1 | 15 % |
| affektives-ziel | 0,8 % | 2,90 (0,00 bis 9,10) | 1 | 31 % |
| sicherung | 0,8 % | −1,80 (−5,90 bis 0,00) | 1 | 19 % |
| beurteilung | 0,7 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| nachbereitung | 0,5 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| heterogenitaet | 0,5 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| sicherheit | 0,5 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| begleitziel | 0,4 % | 0,00 (0,00 bis 0,00) | 1 | 19 % |
| zuweisung | 0,3 % | 0,00 (0,00 bis 0,00) | 1 | 8 % |
| wer-mit-wem | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 65 % |
| konzentration | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 8 % |
| fehlvorstellungen | 0,1 % | – (– bis –) | 1 | 3 % |
| selbststaendigkeit | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| unterschied | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| vorgaben | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 46 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| zielstruktur | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| gruppensituation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| aufwand | 0,0 % | – (– bis –) | 1 | 0 % |
| lernstandskenntnis | 0,0 % | – (– bis –) | 1 | 0 % |

99 Merkmale ändern die Wahl, 8 gelesene nie.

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
- **Seltene Merkmale.** Merkmale, die in weniger als 5 % der Fälle belegt sind, haben weite Bereiche; je Satz steht ihre Untergrenze in einer
  eigenen Tabelle. „Keine belegte Wirkung“ heißt dort: mit diesen Daten nicht nachweisbar, nicht: wirkungslos.
- **Abgenutzte Prüffälle.** An D2 wurden schon viele Varianten verglichen. Testfälle (710) sind in keinem Satz und wurden nicht gelesen.
