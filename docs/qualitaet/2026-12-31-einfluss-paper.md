# Einfluss der Merkmale auf die Wahl der Elemente, nach der Nachbewertung je Phase (31.12.2026)

**Frage (Jan, 31.12.2026):** Welche Parameter beeinflussen was?
- Gemeint sind Tabellen fürs Paper, wie am 29.12., erweitert um die Nachbewertung je Phase.
- Messplan, vor der Rechnung geschrieben: [`docs/superpowers/plans/2026-12-31-einfluss-nachbewertung.md`](../superpowers/plans/2026-12-31-einfluss-nachbewertung.md).
- Alle Summenwerte stehen in [`evaluation/einfluss/nachbewertung/einfluss.json`](../../evaluation/einfluss/nachbewertung/einfluss.json).
- Skripte:
  - `scripts/methodenwahl/nachbewertung/lauf/einfluss_nb.py`: Fälle, Phasen und Falten
  - `scripts/einfluss/alle_merkmale.py`: Vorhersagekraft
  - `scripts/einfluss/alle_merkmale_app.mts`: Wirkung in der App
  - `scripts/methodenwahl/nachbewertung/lauf/bericht_einfluss_nb.py`: Tabellen

**Neu gegenüber dem 29.12.:**
- Methoden und Großformen werden mit dem Urteil „passt gut“ der Nachbewertung gemessen. „Verwendet“ läuft zum Vergleich mit.
- Dazu kommen vier Felder je Phase: Lernfunktion, Sozialform, Arbeitsform und Materialart.
- Kette und Ansatz sind unverändert übernommen.

Maße und Glättung wie am 29.12. (Abschnitt „Zwei Blickwinkel“ dort):
- **Vorhersagekraft:** erklärter Anteil der Streuung auf nicht gelernten Fällen. Je Merkmal Shapley, allein und zuletzt hinzu.
- **Wirkung in der App:** Merkmal oder Gruppe weglassen. McNemar nach Holm, 2.000 Ziehungen nach Anbieter.

**Rangfolge** nach Shapley. „Ohne messbaren Einfluss“ heißt:
- der Bereich von „zuletzt hinzu“ schließt null ein,
- und Shapley liegt unter 0,1 Prozentpunkten.

## Daten

| Ziel | Satz | Fälle | Zielwerte | Falten |
|---|---|---:|---:|---|
| Einzelmethoden „passt gut“ | WLO-Beiträge | 1.633 | 224 | nach Anbieter |
| Einzelmethoden „verwendet“ (Vergleich) | WLO-Beiträge | 1.578 | 213 | nach Anbieter |
| Einzelmethoden „passt gut“ | künstliche Trainingsabläufe | 27.813 | 303 | je Ablauf |
| Großformen „passt gut“ | WLO-Beiträge mit beurteilter Großform | 322 | 36 | nach Anbieter |
| Lernfunktion, Sozialform, Arbeitsform, Materialart der Phase | künstliche Abläufe, je Phase | 266.782 bis 274.623 Phasen | 9 / 6 / 13 / 28 | je Ablauf |
| dieselben vier Felder | WLO, je Beitrag | 1.674 bis 1.675 | 9 / 6 / 13 / 27 | nach Anbieter |

- **Zurückgehaltene Abläufe** (6.863) und die **710 Testfälle** sind in keinem Satz.
- **Bei den Phasen** ist die Gruppe „Phase“ ein Merkmal wie die anderen: Funktion der Phase laut Ablauf und Stelle (erste, mittlere, letzte).

## Ergebnis in Kürze

**1. Einzelmethoden.**
- Gemessen an „passt gut“ sind sie deutlich besser vorhersagbar als an „verwendet“:
  - WLO: 25,5 % (24,3 bis 26,9) gegen 13,6 % (12,3 bis 15,0)
  - künstliche Abläufe: 31,4 %
- An WLO wirken am stärksten: Hauptarbeitsform, Kette, Lernhandlung, Verfahren, Facharbeitsweise, Ansatz, Material.
- An den künstlichen Abläufen stehen Kette und Fach vorn.
- „Verwendet“ unterschätzt die Steuerbarkeit: Es gibt je Beitrag nur eine von vielen passenden Methoden wieder.

**2. Großformen.**
- 44,8 % erklärt (40,0 bis 49,1), an nur 322 Fällen.
- Kette und Hauptarbeitsform tragen am meisten, danach Verfahren, Arbeitsgegenstand und Lernhandlung.

**3. Lernfunktion der Phase.**
- An den Abläufen fast ganz durch die Phase selbst bestimmt: 56,7 % erklärt, davon Shapley 49,1 aus der Phasenfunktion und 6,1 aus der Stelle.
- Die Merkmale der Stunde allein erklären nur 1,8 %.
- An WLO (ein Feld je Beitrag) erklären die Stundenmerkmale 35,3 %. Vorn stehen Stundenfunktion, Zielart und Kette.

**4. Sozialform der Phase.**
- An den Abläufen 34,8 % erklärt, aber nur 7,7 % aus den Merkmalen der Stunde. Den Rest trägt die Funktion der Phase.
- An WLO erklären die Merkmale 65,6 %, fast ganz die gelesene Sozialform, Interaktion und „wer mit wem“. Gruppengröße und Lernort tragen fast nichts:
  - Gruppengröße allein 1,0 %, Lernort allein 2,8 %
  - zuletzt hinzu jeweils 0,0
- Die Sozialform je Phase ist also eine eigene didaktische Entscheidung. Aus der Stunde lässt sie sich kaum ableiten. Das stützt die freiwillige Wahl je Schritt im Baukasten (`evaluation/methodenwahl/schrittwahl/ERGEBNIS.md`, Abschnitt Sozialform).

**5. Arbeitsform der Phase.**
- Abläufe: 31,9 % erklärt, aus der Stunde allein 6,9 %.
- WLO: 60,8 %, vor allem die Hauptarbeitsform der Stunde, dann Kette und Lernhandlung.

**6. Materialart der Phase.**
- Am schwächsten: Abläufe 20,6 %, aus der Stunde allein 9,1 %; WLO 30,5 %.
- Vorn stehen das gelesene Material, Hauptarbeitsform und Kette.

**7. Wirkung in der App (Einzelmethoden, unter den ersten fünf).**
- Gesichert sinkt der Treffer, wenn fehlen:
  - der Rahmen: −13,2 Punkte („passt gut“) bzw. −10,8 („verwendet“), allein schon das Planungsprofil −10,6 bzw. −8,7
  - die weiteren Merkmale: −8,3 bzw. −9,8
  - Vorlauf, Hauptarbeitsform, Sozialform, Ziel, Arbeitsgegenstand, Phasenfolge, Kette
- **Der Kern der Stunde als Gruppe (−66 bzw. −65) ist ein Grenzfall der Rechnung:**
  - Ohne seine sieben Merkmale sind weniger als drei Stundenmerkmale gesetzt, und die Methodenwerte greifen gar nicht.
  - Die Zahl zeigt also, dass die Methodenwahl an diesen Merkmalen hängt. Sie misst nicht ihren Anteil.

**8. Kette und Ansatz:** unverändert, siehe 29.12. Die Abschnitte sind unten ungekürzt übernommen.

## Vorhersagekraft bei bekannten Werten

### Kette und Ansatz (übernommen vom 29.12.2026)

#### Kette, künstliche Abläufe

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

#### Kette, echte Stunden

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

#### Didaktischer Ansatz, echte Stunden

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


### Methoden, Großformen und Phasenfelder nach der Nachbewertung

#### Einzelmethoden „passt gut“, echte Stunden (WLO)

1633 Fälle, 107 Merkmale, 224 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **25,47 (24,32 bis 26,87) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Kern 9 | 19,95 (18,56 bis 21,31) | 5,52 (4,67 bis 6,32) |
| Kern 9 und Ansatz | 20,98 (19,56 bis 22,27) | 4,49 (3,66 bis 5,19) |
| Kern 9, Ansatz und Rahmen | 20,64 (19,43 bis 21,67) | 4,84 (3,92 bis 5,47) |
| Kern 9, Ansatz, Rahmen und Kette | 21,49 (20,36 bis 22,54) | 3,98 (3,12 bis 4,55) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| hauptarbeitsform | 1,95 ± 0,24 | 14,01 (12,90 bis 15,02) | 0,31 (0,24 bis 0,40) | 100 % |
| kette | 1,90 ± 0,19 | 15,50 (14,48 bis 16,73) | 0,43 (0,34 bis 0,52) | 100 % |
| handlung | 1,42 ± 0,20 | 10,18 (8,75 bis 11,19) | 0,27 (0,19 bis 0,37) | 100 % |
| verfahren | 1,32 ± 0,18 | 9,73 (9,01 bis 10,58) | 0,17 (0,11 bis 0,24) | 99 % |
| facharbeitsweise | 1,08 ± 0,17 | 10,63 (9,88 bis 11,65) | 0,16 (0,08 bis 0,28) | 97 % |
| ansatz | 1,06 ± 0,13 | 8,95 (8,13 bis 9,72) | 0,26 (0,19 bis 0,34) | 76 % |
| material | 1,01 ± 0,10 | 6,20 (5,46 bis 6,91) | 0,35 (0,26 bis 0,47) | 89 % |
| arbeitsgegenstand | 1,00 ± 0,16 | 11,10 (10,05 bis 12,39) | 0,14 (0,08 bis 0,21) | 100 % |
| ausdruck | 0,97 ± 0,12 | 6,36 (5,57 bis 7,23) | 0,09 (0,03 bis 0,13) | 86 % |
| produktart | 0,65 ± 0,07 | 4,10 (3,32 bis 4,69) | 0,17 (0,10 bis 0,25) | 78 % |
| sozialform | 0,64 ± 0,05 | 3,70 (3,07 bis 4,37) | 0,22 (0,14 bis 0,32) | 100 % |
| fach | 0,59 ± 0,08 | 4,74 (4,29 bis 5,30) | 0,21 (0,07 bis 0,41) | 91 % |
| informationsverteilung | 0,56 ± 0,08 | 4,01 (3,28 bis 4,88) | 0,05 (−0,01 bis 0,10) | 94 % |
| zielart | 0,54 ± 0,10 | 4,66 (3,94 bis 5,48) | 0,06 (0,01 bis 0,12) | 100 % |
| wissensquelle | 0,52 ± 0,11 | 5,89 (5,05 bis 6,65) | 0,01 (−0,06 bis 0,06) | 85 % |
| praxis | 0,47 ± 0,09 | 4,26 (3,72 bis 4,90) | 0,05 (0,00 bis 0,09) | 95 % |
| repraesentation | 0,46 ± 0,06 | 3,04 (2,62 bis 3,57) | 0,10 (0,05 bis 0,14) | 99 % |
| darstellungsform | 0,42 ± 0,03 | 1,91 (1,31 bis 2,45) | 0,17 (0,09 bis 0,26) | 42 % |
| lernendenrolle | 0,42 ± 0,05 | 3,50 (2,98 bis 4,22) | 0,06 (0,02 bis 0,11) | 64 % |
| untersuchung | 0,41 ± 0,05 | 3,83 (3,12 bis 4,53) | 0,09 (0,05 bis 0,13) | 57 % |
| interaktion | 0,40 ± 0,05 | 2,27 (1,76 bis 2,82) | 0,05 (0,02 bis 0,08) | 82 % |
| spielform | 0,39 ± 0,05 | 3,00 (2,41 bis 3,70) | 0,10 (0,05 bis 0,15) | 68 % |
| wer-mit-wem | 0,35 ± 0,04 | 2,14 (1,67 bis 2,69) | 0,06 (0,03 bis 0,10) | 65 % |
| fachbereich | 0,34 ± 0,07 | 4,62 (3,92 bis 5,53) | 0,05 (−0,00 bis 0,11) | 100 % |
| kompetenzbereich | 0,31 ± 0,08 | 4,62 (3,89 bis 5,32) | 0,01 (−0,04 bis 0,06) | 97 % |
| lernprozess | 0,30 ± 0,06 | 3,56 (3,20 bis 3,99) | 0,00 (−0,04 bis 0,05) | 100 % |
| vorliebe | 0,28 ± 0,04 | 1,83 (1,46 bis 2,33) | 0,05 (0,01 bis 0,09) | 15 % |
| aufhaenger | 0,27 ± 0,02 | 1,72 (1,46 bis 2,12) | 0,10 (0,04 bis 0,17) | 80 % |
| perspektiven | 0,26 ± 0,04 | 2,48 (2,01 bis 2,93) | 0,05 (0,01 bis 0,10) | 48 % |
| strittigkeit | 0,26 ± 0,07 | 2,96 (2,56 bis 3,40) | −0,02 (−0,06 bis 0,04) | 79 % |
| arbeitsteilung | 0,24 ± 0,03 | 1,65 (1,26 bis 2,15) | 0,00 (−0,03 bis 0,03) | 63 % |
| differenzierungsart | 0,24 ± 0,03 | 1,58 (1,21 bis 1,96) | 0,02 (0,00 bis 0,04) | 25 % |
| zusammenfuehrung | 0,23 ± 0,03 | 1,58 (1,20 bis 1,92) | 0,04 (−0,00 bis 0,10) | 31 % |
| erfahrungslernen | 0,23 ± 0,04 | 2,86 (2,45 bis 3,32) | 0,02 (−0,03 bis 0,07) | 73 % |
| stundenprodukt | 0,23 ± 0,04 | 2,83 (2,42 bis 3,20) | 0,03 (−0,02 bis 0,09) | 100 % |
| ausgangspunkt | 0,22 ± 0,04 | 3,69 (3,15 bis 4,23) | 0,02 (−0,02 bis 0,06) | 100 % |
| erkenntnisweg | 0,21 ± 0,04 | 3,30 (2,70 bis 3,96) | 0,01 (−0,04 bis 0,06) | 61 % |
| rolle | 0,20 ± 0,02 | 1,61 (1,31 bis 1,97) | 0,04 (−0,01 bis 0,09) | 78 % |
| sozialformwechsel | 0,18 ± 0,02 | 1,19 (0,77 bis 1,63) | 0,08 (0,03 bis 0,14) | 48 % |
| bewegungsmuster | 0,18 ± 0,01 | 0,75 (0,55 bis 1,09) | 0,05 (0,01 bis 0,11) | 45 % |
| wissensart | 0,17 ± 0,03 | 2,00 (1,59 bis 2,46) | 0,02 (−0,02 bis 0,06) | 98 % |
| aktivitaet | 0,17 ± 0,03 | 1,64 (1,30 bis 1,95) | 0,03 (−0,04 bis 0,07) | 95 % |
| lernzielniveau | 0,17 ± 0,04 | 2,69 (2,22 bis 3,21) | −0,00 (−0,07 bis 0,05) | 98 % |
| lernort | 0,16 ± 0,04 | 2,88 (2,31 bis 3,53) | 0,03 (−0,02 bis 0,09) | 46 % |
| abhaengigkeit | 0,15 ± 0,02 | 1,33 (1,02 bis 1,56) | 0,02 (−0,02 bis 0,06) | 71 % |
| reihenfolge | 0,15 ± 0,02 | 1,74 (1,33 bis 2,28) | 0,03 (−0,03 bis 0,08) | 34 % |
| sprachanforderung | 0,15 ± 0,04 | 2,36 (2,08 bis 2,70) | −0,01 (−0,06 bis 0,04) | 68 % |
| sicherheit | 0,14 ± 0,03 | 2,09 (1,46 bis 2,73) | 0,03 (0,00 bis 0,06) | 6 % |
| lernwegorganisation | 0,13 ± 0,03 | 1,67 (1,29 bis 2,08) | −0,02 (−0,06 bis 0,02) | 76 % |
| diskurs | 0,12 ± 0,02 | 2,53 (1,96 bis 3,04) | 0,02 (−0,02 bis 0,07) | 66 % |
| weltbezug | 0,12 ± 0,04 | 1,92 (1,57 bis 2,28) | 0,02 (−0,04 bis 0,06) | 100 % |
| regelung | 0,10 ± 0,02 | 1,53 (1,22 bis 1,97) | −0,01 (−0,05 bis 0,02) | 63 % |
| komplexitaet | 0,10 ± 0,04 | 1,93 (1,53 bis 2,19) | −0,02 (−0,06 bis 0,02) | 91 % |
| problemstruktur | 0,10 ± 0,04 | 3,02 (2,65 bis 3,39) | −0,02 (−0,06 bis 0,03) | 63 % |
| ergebnistraeger | 0,10 ± 0,02 | 0,90 (0,67 bis 1,07) | 0,01 (−0,02 bis 0,05) | 59 % |
| rueckmeldeform | 0,10 ± 0,01 | 0,64 (0,50 bis 0,79) | 0,02 (−0,01 bis 0,05) | 16 % |
| input | 0,10 ± 0,01 | 0,75 (0,51 bis 0,98) | 0,03 (−0,02 bis 0,08) | 56 % |
| beteiligung | 0,09 ± 0,01 | 0,57 (0,37 bis 0,87) | 0,01 (−0,02 bis 0,05) | 54 % |
| rueckmeldung | 0,09 ± 0,01 | 0,70 (0,55 bis 0,91) | 0,04 (−0,01 bis 0,08) | 20 % |
| kreativitaet | 0,08 ± 0,03 | 1,62 (1,26 bis 2,00) | −0,01 (−0,05 bis 0,04) | 63 % |
| loesungsweg | 0,08 ± 0,01 | 0,93 (0,59 bis 1,19) | 0,02 (−0,01 bis 0,05) | 18 % |
| anlass | 0,07 ± 0,02 | 1,07 (0,85 bis 1,34) | −0,02 (−0,05 bis 0,02) | 91 % |
| zerlegbarkeit | 0,07 ± 0,01 | 0,95 (0,63 bis 1,21) | −0,01 (−0,04 bis 0,06) | 54 % |
| informationsfluss | 0,06 ± 0,01 | 0,82 (0,65 bis 0,97) | 0,01 (−0,03 bis 0,06) | 27 % |
| zusammenarbeit | 0,06 ± 0,01 | 0,64 (0,49 bis 0,84) | 0,01 (−0,02 bis 0,05) | 54 % |
| anforderungsbereich | 0,06 ± 0,02 | 1,53 (1,22 bis 1,88) | −0,02 (−0,05 bis 0,02) | 95 % |
| anleitung | 0,05 ± 0,01 | 0,59 (0,45 bis 0,81) | 0,01 (−0,01 bis 0,04) | 100 % |
| stoffumfang | 0,04 ± 0,01 | 0,81 (0,58 bis 1,08) | −0,02 (−0,05 bis 0,03) | 99 % |
| gruppenbildung | 0,04 ± 0,01 | 0,42 (0,25 bis 0,60) | 0,00 (−0,04 bis 0,03) | 34 % |
| entdeckbarkeit | 0,04 ± 0,01 | 1,22 (1,02 bis 1,47) | −0,00 (−0,03 bis 0,03) | 59 % |
| beurteilung | 0,04 ± 0,00 | 0,07 (0,03 bis 0,17) | 0,02 (0,01 bis 0,05) | 3 % |
| uebung | 0,03 ± 0,02 | 0,85 (0,61 bis 1,16) | −0,02 (−0,06 bis 0,02) | 51 % |
| oeffentlichkeit | 0,03 ± 0,01 | 1,01 (0,78 bis 1,23) | −0,02 (−0,04 bis 0,01) | 34 % |
| sicherung | 0,02 ± 0,00 | 0,06 (0,03 bis 0,17) | 0,01 (−0,01 bis 0,02) | 4 % |
| entscheidungsrecht | 0,02 ± 0,01 | 0,25 (0,12 bis 0,39) | −0,00 (−0,03 bis 0,03) | 39 % |
| problemfunktion | 0,02 ± 0,01 | 0,30 (0,15 bis 0,39) | 0,01 (−0,02 bis 0,03) | 22 % |
| anwendungsfeld | 0,01 ± 0,02 | 1,06 (0,82 bis 1,41) | −0,04 (−0,08 bis 0,00) | 92 % |
| aktivierung | 0,01 ± 0,01 | 0,16 (0,06 bis 0,31) | −0,01 (−0,04 bis 0,03) | 42 % |
| zuweisung | 0,01 ± 0,00 | 0,03 (−0,01 bis 0,06) | 0,01 (−0,01 bis 0,02) | 8 % |
| stundenfunktion | 0,00 ± 0,01 | 0,65 (0,46 bis 0,88) | −0,01 (−0,05 bis 0,02) | 100 % |
| differenzierung | 0,00 ± 0,01 | 0,31 (0,18 bis 0,45) | −0,02 (−0,05 bis 0,02) | 40 % |
| unterstuetzung | 0,00 ± 0,00 | 0,11 (0,02 bis 0,21) | −0,00 (−0,04 bis 0,02) | 22 % |
| zielstruktur | 0,00 ± 0,00 | 0,00 (−0,01 bis 0,02) | 0,00 (−0,00 bis 0,01) | 1 % |
| aufwand | 0,00 ± 0,00 | 0,01 (0,00 bis 0,04) | −0,00 (−0,00 bis 0,00) | 0 % |
| fehlvorstellungen | −0,00 ± 0,00 | 0,01 (−0,01 bis 0,03) | 0,00 (−0,01 bis 0,01) | 3 % |
| lernstandskenntnis | −0,00 ± 0,00 | 0,00 (−0,00 bis 0,01) | 0,00 (−0,00 bis 0,01) | 1 % |
| motivation | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 0 % |
| planungsprofil | −0,00 ± 0,00 | 0,07 (0,01 bis 0,14) | −0,00 (−0,02 bis 0,02) | 96 % |
| selbststaendigkeit | −0,00 ± 0,00 | 0,02 (0,00 bis 0,06) | −0,00 (−0,01 bis 0,01) | 3 % |
| vorlauf | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | 0,00 (−0,00 bis 0,00) | 100 % |
| personal | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 1 % |
| vorgaben | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 1 % |
| heterogenitaet | −0,01 ± 0,00 | 0,02 (−0,00 bis 0,06) | −0,00 (−0,01 bis 0,01) | 4 % |
| foerderbedarf | −0,01 ± 0,00 | 0,00 (−0,01 bis 0,02) | −0,00 (−0,01 bis 0,01) | 3 % |
| unterschied | −0,01 ± 0,00 | 0,00 (−0,00 bis 0,01) | −0,00 (−0,01 bis 0,00) | 3 % |
| gruppensituation | −0,01 ± 0,00 | 0,01 (−0,00 bis 0,02) | −0,00 (−0,01 bis 0,00) | 3 % |
| konzentration | −0,01 ± 0,00 | 0,11 (0,05 bis 0,17) | −0,00 (−0,02 bis 0,02) | 8 % |
| nachbereitung | −0,01 ± 0,00 | −0,02 (−0,05 bis 0,00) | −0,01 (−0,02 bis 0,01) | 5 % |
| reflexion | −0,02 ± 0,01 | 0,25 (0,12 bis 0,35) | −0,01 (−0,05 bis 0,02) | 26 % |
| affektives-ziel | −0,03 ± 0,01 | 0,86 (0,70 bis 1,09) | −0,03 (−0,07 bis 0,01) | 31 % |
| gruppengroesse | −0,03 ± 0,00 | 0,02 (−0,05 bis 0,10) | −0,03 (−0,05 bis −0,00) | 46 % |
| vorwissen | −0,04 ± 0,00 | 0,02 (−0,07 bis 0,07) | −0,01 (−0,04 bis 0,00) | 25 % |
| phasenfolge | −0,04 ± 0,01 | 0,25 (0,12 bis 0,38) | −0,03 (−0,07 bis 0,01) | 96 % |
| transfer | −0,04 ± 0,01 | 0,30 (0,16 bis 0,53) | −0,03 (−0,06 bis 0,01) | 39 % |
| bildungsstufe | −0,04 ± 0,01 | 0,08 (−0,08 bis 0,25) | −0,01 (−0,08 bis 0,05) | 85 % |
| begleitziel | −0,04 ± 0,01 | 0,16 (0,05 bis 0,28) | −0,02 (−0,05 bis −0,00) | 19 % |
| granularitaet | −0,14 ± 0,01 | −0,07 (−0,22 bis 0,10) | −0,07 (−0,13 bis −0,01) | 49 % |

52 der 107 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 15,64 | 61 % |
| Kern der Stunde (7) | 4,04 | 16 % |
| Ziel (2) | 1,96 | 8 % |
| Kette | 1,90 | 7 % |
| Ansatz (gelesen) | 1,06 | 4 % |
| Rahmen | 0,88 | 3 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 14): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| beurteilung | 3 % | 0,07 (0,03 bis 0,17) | 0,02 (0,01 bis 0,05) | ja |
| sicherung | 4 % | 0,06 (0,03 bis 0,17) | 0,01 (−0,01 bis 0,02) | ja |
| heterogenitaet | 4 % | 0,02 (−0,00 bis 0,06) | −0,00 (−0,01 bis 0,01) | nein |
| selbststaendigkeit | 3 % | 0,02 (0,00 bis 0,06) | −0,00 (−0,01 bis 0,01) | nein |
| aufwand | 0 % | 0,01 (0,00 bis 0,04) | −0,00 (−0,00 bis 0,00) | nein |
| fehlvorstellungen | 3 % | 0,01 (−0,01 bis 0,03) | 0,00 (−0,01 bis 0,01) | nein |
| gruppensituation | 3 % | 0,01 (−0,00 bis 0,02) | −0,00 (−0,01 bis 0,00) | nein |
| foerderbedarf | 3 % | 0,00 (−0,01 bis 0,02) | −0,00 (−0,01 bis 0,01) | nein |
| lernstandskenntnis | 1 % | 0,00 (−0,00 bis 0,01) | 0,00 (−0,00 bis 0,01) | nein |
| motivation | 0 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| personal | 1 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| unterschied | 3 % | 0,00 (−0,00 bis 0,01) | −0,00 (−0,01 bis 0,00) | nein |
| vorgaben | 1 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| zielstruktur | 1 % | 0,00 (−0,01 bis 0,02) | 0,00 (−0,00 bis 0,01) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 876c2387afd96e3b131848bac818d7abc8d72a6fb50ec01337228a28b84ec895, python 3.14.7, numpy 2.5.4.

#### Einzelmethoden „verwendet“, echte Stunden (WLO), dieselben Merkmale

1578 Fälle, 107 Merkmale, 213 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **13,56 (12,33 bis 14,99) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Kern 9 | 9,76 (8,94 bis 10,53) | 3,80 (2,97 bis 4,66) |
| Kern 9 und Ansatz | 10,25 (9,34 bis 11,03) | 3,31 (2,52 bis 4,05) |
| Kern 9, Ansatz und Rahmen | 10,51 (9,70 bis 11,43) | 3,05 (2,31 bis 3,75) |
| Kern 9, Ansatz, Rahmen und Kette | 11,08 (10,21 bis 12,01) | 2,48 (1,69 bis 3,13) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| hauptarbeitsform | 0,96 ± 0,12 | 7,41 (6,57 bis 8,35) | 0,10 (0,06 bis 0,15) | 100 % |
| kette | 0,95 ± 0,10 | 7,99 (7,04 bis 8,88) | 0,21 (0,11 bis 0,31) | 100 % |
| verfahren | 0,77 ± 0,09 | 5,41 (4,68 bis 6,10) | 0,13 (0,05 bis 0,20) | 99 % |
| material | 0,77 ± 0,06 | 3,93 (3,51 bis 4,43) | 0,29 (0,20 bis 0,40) | 90 % |
| facharbeitsweise | 0,64 ± 0,09 | 5,58 (5,12 bis 6,18) | 0,13 (0,06 bis 0,19) | 97 % |
| handlung | 0,60 ± 0,10 | 4,89 (4,06 bis 5,82) | 0,06 (−0,02 bis 0,15) | 100 % |
| ausdruck | 0,58 ± 0,06 | 3,43 (2,93 bis 3,90) | 0,08 (−0,00 bis 0,15) | 86 % |
| ansatz | 0,54 ± 0,07 | 4,64 (3,96 bis 5,11) | 0,12 (0,07 bis 0,19) | 76 % |
| arbeitsgegenstand | 0,47 ± 0,08 | 5,44 (4,77 bis 6,08) | 0,05 (−0,01 bis 0,13) | 100 % |
| fach | 0,42 ± 0,04 | 2,58 (2,16 bis 2,99) | 0,13 (0,00 bis 0,30) | 91 % |
| darstellungsform | 0,36 ± 0,01 | 1,17 (0,83 bis 1,66) | 0,20 (0,10 bis 0,31) | 42 % |
| produktart | 0,36 ± 0,03 | 1,95 (1,62 bis 2,39) | 0,10 (0,01 bis 0,20) | 78 % |
| informationsverteilung | 0,35 ± 0,04 | 2,47 (2,10 bis 2,82) | 0,03 (−0,03 bis 0,07) | 94 % |
| praxis | 0,33 ± 0,05 | 2,31 (1,90 bis 2,71) | 0,07 (0,03 bis 0,12) | 95 % |
| wissensquelle | 0,30 ± 0,06 | 3,39 (2,86 bis 4,01) | −0,02 (−0,09 bis 0,04) | 86 % |
| repraesentation | 0,28 ± 0,03 | 1,72 (1,43 bis 2,00) | 0,05 (−0,01 bis 0,08) | 99 % |
| sozialform | 0,28 ± 0,03 | 2,22 (1,83 bis 2,53) | 0,04 (−0,01 bis 0,10) | 100 % |
| untersuchung | 0,28 ± 0,03 | 2,45 (1,88 bis 3,08) | 0,06 (−0,01 bis 0,10) | 58 % |
| interaktion | 0,27 ± 0,03 | 1,46 (1,17 bis 1,88) | 0,05 (−0,00 bis 0,10) | 82 % |
| spielform | 0,26 ± 0,03 | 1,96 (1,57 bis 2,43) | 0,06 (0,01 bis 0,11) | 68 % |
| lernendenrolle | 0,25 ± 0,03 | 2,15 (1,73 bis 2,72) | 0,04 (0,00 bis 0,09) | 64 % |
| lernprozess | 0,22 ± 0,04 | 2,28 (1,96 bis 2,60) | −0,01 (−0,07 bis 0,07) | 100 % |
| vorliebe | 0,19 ± 0,02 | 1,21 (0,90 bis 1,65) | 0,04 (0,01 bis 0,08) | 15 % |
| wer-mit-wem | 0,19 ± 0,02 | 1,22 (0,98 bis 1,54) | 0,03 (−0,01 bis 0,08) | 65 % |
| zielart | 0,17 ± 0,04 | 1,94 (1,64 bis 2,25) | −0,02 (−0,06 bis 0,02) | 100 % |
| differenzierungsart | 0,16 ± 0,02 | 1,04 (0,79 bis 1,29) | 0,02 (−0,02 bis 0,05) | 25 % |
| arbeitsteilung | 0,16 ± 0,02 | 1,06 (0,84 bis 1,34) | −0,01 (−0,04 bis 0,02) | 63 % |
| perspektiven | 0,14 ± 0,02 | 1,13 (0,94 bis 1,37) | 0,04 (−0,01 bis 0,12) | 47 % |
| sicherheit | 0,14 ± 0,02 | 1,42 (0,90 bis 1,87) | 0,05 (−0,00 bis 0,09) | 6 % |
| kompetenzbereich | 0,13 ± 0,04 | 1,93 (1,54 bis 2,30) | 0,00 (−0,05 bis 0,05) | 98 % |
| sozialformwechsel | 0,13 ± 0,01 | 0,87 (0,66 bis 1,14) | 0,05 (−0,02 bis 0,11) | 49 % |
| erfahrungslernen | 0,12 ± 0,02 | 1,61 (1,38 bis 1,84) | 0,00 (−0,04 bis 0,05) | 72 % |
| fachbereich | 0,12 ± 0,04 | 2,56 (2,14 bis 3,04) | −0,02 (−0,09 bis 0,05) | 100 % |
| erkenntnisweg | 0,12 ± 0,02 | 1,76 (1,43 bis 2,05) | −0,01 (−0,08 bis 0,04) | 62 % |
| lernwegorganisation | 0,12 ± 0,02 | 1,04 (0,74 bis 1,30) | 0,01 (−0,04 bis 0,09) | 76 % |
| sprachanforderung | 0,12 ± 0,02 | 1,13 (0,90 bis 1,37) | 0,03 (−0,03 bis 0,09) | 68 % |
| aufhaenger | 0,11 ± 0,01 | 0,88 (0,62 bis 1,16) | 0,00 (−0,06 bis 0,06) | 80 % |
| bewegungsmuster | 0,11 ± 0,01 | 0,50 (0,37 bis 0,66) | 0,03 (−0,04 bis 0,09) | 46 % |
| strittigkeit | 0,11 ± 0,04 | 1,66 (1,38 bis 1,90) | −0,07 (−0,12 bis −0,01) | 79 % |
| rolle | 0,10 ± 0,01 | 0,84 (0,64 bis 1,09) | 0,01 (−0,04 bis 0,07) | 78 % |
| lernort | 0,10 ± 0,02 | 1,45 (1,22 bis 1,71) | 0,02 (−0,04 bis 0,12) | 46 % |
| abhaengigkeit | 0,10 ± 0,01 | 0,84 (0,62 bis 1,05) | 0,02 (−0,02 bis 0,07) | 71 % |
| stundenprodukt | 0,10 ± 0,02 | 1,19 (0,95 bis 1,44) | 0,00 (−0,05 bis 0,04) | 100 % |
| zusammenfuehrung | 0,08 ± 0,01 | 0,70 (0,54 bis 0,85) | −0,00 (−0,06 bis 0,05) | 30 % |
| reihenfolge | 0,08 ± 0,01 | 1,04 (0,80 bis 1,39) | 0,02 (−0,03 bis 0,09) | 34 % |
| aktivitaet | 0,08 ± 0,01 | 0,80 (0,61 bis 1,02) | 0,02 (−0,03 bis 0,07) | 95 % |
| zusammenarbeit | 0,07 ± 0,01 | 0,48 (0,34 bis 0,69) | 0,04 (−0,01 bis 0,08) | 54 % |
| ausgangspunkt | 0,07 ± 0,02 | 1,83 (1,53 bis 2,11) | −0,03 (−0,07 bis 0,01) | 100 % |
| anlass | 0,07 ± 0,02 | 0,83 (0,67 bis 1,05) | −0,03 (−0,07 bis 0,04) | 91 % |
| komplexitaet | 0,06 ± 0,02 | 1,09 (0,85 bis 1,39) | −0,02 (−0,07 bis 0,02) | 91 % |
| rueckmeldung | 0,06 ± 0,01 | 0,31 (0,19 bis 0,42) | 0,04 (−0,02 bis 0,09) | 20 % |
| anleitung | 0,06 ± 0,01 | 0,39 (0,23 bis 0,56) | 0,03 (−0,01 bis 0,07) | 100 % |
| regelung | 0,06 ± 0,01 | 0,97 (0,76 bis 1,25) | −0,02 (−0,07 bis 0,03) | 63 % |
| wissensart | 0,06 ± 0,01 | 0,93 (0,69 bis 1,14) | −0,00 (−0,04 bis 0,03) | 98 % |
| weltbezug | 0,06 ± 0,02 | 0,96 (0,75 bis 1,14) | −0,00 (−0,07 bis 0,08) | 100 % |
| kreativitaet | 0,05 ± 0,01 | 0,78 (0,61 bis 0,97) | −0,01 (−0,04 bis 0,03) | 63 % |
| rueckmeldeform | 0,05 ± 0,01 | 0,33 (0,24 bis 0,42) | 0,01 (−0,03 bis 0,04) | 16 % |
| zerlegbarkeit | 0,05 ± 0,01 | 0,70 (0,49 bis 0,92) | −0,03 (−0,08 bis 0,02) | 55 % |
| entdeckbarkeit | 0,04 ± 0,01 | 0,75 (0,54 bis 0,98) | −0,00 (−0,05 bis 0,05) | 59 % |
| lernzielniveau | 0,04 ± 0,02 | 1,13 (0,94 bis 1,38) | −0,05 (−0,11 bis 0,01) | 98 % |
| input | 0,04 ± 0,01 | 0,40 (0,26 bis 0,53) | −0,01 (−0,07 bis 0,05) | 57 % |
| problemstruktur | 0,03 ± 0,02 | 1,44 (1,18 bis 1,69) | −0,04 (−0,07 bis −0,00) | 63 % |
| beteiligung | 0,03 ± 0,01 | 0,27 (0,14 bis 0,46) | 0,00 (−0,03 bis 0,04) | 55 % |
| loesungsweg | 0,02 ± 0,01 | 0,46 (0,31 bis 0,68) | −0,00 (−0,04 bis 0,04) | 19 % |
| unterstuetzung | 0,02 ± 0,00 | 0,01 (−0,11 bis 0,09) | 0,01 (−0,03 bis 0,06) | 22 % |
| oeffentlichkeit | 0,01 ± 0,01 | 0,51 (0,41 bis 0,63) | −0,02 (−0,05 bis 0,02) | 34 % |
| selbststaendigkeit | 0,01 ± 0,00 | 0,08 (0,03 bis 0,21) | 0,00 (−0,01 bis 0,02) | 3 % |
| diskurs | 0,01 ± 0,01 | 0,91 (0,70 bis 1,12) | −0,02 (−0,05 bis 0,02) | 65 % |
| gruppenbildung | 0,01 ± 0,01 | 0,36 (0,23 bis 0,47) | −0,01 (−0,04 bis 0,02) | 34 % |
| problemfunktion | 0,01 ± 0,00 | 0,19 (0,08 bis 0,32) | −0,01 (−0,05 bis 0,04) | 22 % |
| sicherung | 0,01 ± 0,00 | 0,01 (−0,01 bis 0,04) | 0,01 (−0,01 bis 0,02) | 4 % |
| anforderungsbereich | 0,01 ± 0,01 | 0,64 (0,47 bis 0,81) | −0,02 (−0,05 bis 0,03) | 95 % |
| beurteilung | 0,00 ± 0,00 | 0,01 (−0,01 bis 0,04) | 0,00 (−0,01 bis 0,03) | 3 % |
| anwendungsfeld | 0,00 ± 0,01 | 0,55 (0,34 bis 0,74) | −0,03 (−0,09 bis 0,03) | 92 % |
| aufwand | 0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 0 % |
| motivation | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 0 % |
| personal | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 1 % |
| ergebnistraeger | −0,00 ± 0,01 | 0,55 (0,35 bis 0,70) | −0,05 (−0,09 bis 0,02) | 59 % |
| lernstandskenntnis | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 1 % |
| zielstruktur | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | −0,00 (−0,00 bis 0,01) | 1 % |
| vorgaben | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | −0,00 (−0,01 bis −0,00) | 1 % |
| vorlauf | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | −0,00 (−0,01 bis 0,00) | 100 % |
| entscheidungsrecht | −0,01 ± 0,00 | 0,16 (0,07 bis 0,26) | −0,03 (−0,05 bis 0,01) | 40 % |
| fehlvorstellungen | −0,01 ± 0,00 | −0,00 (−0,03 bis 0,02) | −0,00 (−0,01 bis 0,02) | 3 % |
| gruppensituation | −0,01 ± 0,00 | −0,00 (−0,01 bis 0,01) | −0,00 (−0,01 bis 0,00) | 3 % |
| planungsprofil | −0,01 ± 0,00 | 0,03 (−0,03 bis 0,08) | −0,01 (−0,03 bis 0,02) | 96 % |
| foerderbedarf | −0,01 ± 0,00 | −0,01 (−0,03 bis 0,01) | −0,00 (−0,02 bis 0,00) | 3 % |
| informationsfluss | −0,01 ± 0,01 | 0,36 (0,24 bis 0,47) | −0,03 (−0,07 bis 0,01) | 27 % |
| unterschied | −0,01 ± 0,00 | −0,00 (−0,01 bis 0,00) | −0,01 (−0,01 bis 0,00) | 3 % |
| zuweisung | −0,01 ± 0,00 | 0,01 (−0,02 bis 0,03) | −0,01 (−0,02 bis 0,01) | 8 % |
| aktivierung | −0,01 ± 0,00 | 0,06 (−0,04 bis 0,21) | −0,02 (−0,06 bis 0,01) | 43 % |
| uebung | −0,01 ± 0,01 | 0,56 (0,41 bis 0,74) | −0,05 (−0,09 bis 0,01) | 52 % |
| stoffumfang | −0,02 ± 0,01 | 0,32 (0,16 bis 0,49) | −0,04 (−0,09 bis 0,00) | 99 % |
| nachbereitung | −0,02 ± 0,00 | −0,01 (−0,04 bis 0,00) | −0,01 (−0,03 bis 0,01) | 5 % |
| konzentration | −0,02 ± 0,00 | 0,04 (−0,01 bis 0,09) | −0,02 (−0,04 bis 0,01) | 9 % |
| affektives-ziel | −0,02 ± 0,00 | 0,38 (0,26 bis 0,50) | −0,03 (−0,10 bis 0,02) | 31 % |
| heterogenitaet | −0,02 ± 0,00 | −0,01 (−0,04 bis 0,01) | −0,01 (−0,03 bis −0,00) | 4 % |
| begleitziel | −0,02 ± 0,00 | 0,09 (0,03 bis 0,18) | −0,01 (−0,04 bis 0,02) | 19 % |
| gruppengroesse | −0,02 ± 0,00 | 0,01 (−0,04 bis 0,07) | −0,02 (−0,07 bis 0,01) | 46 % |
| reflexion | −0,03 ± 0,00 | 0,11 (0,03 bis 0,20) | −0,03 (−0,06 bis −0,00) | 26 % |
| vorwissen | −0,03 ± 0,00 | 0,02 (−0,05 bis 0,09) | −0,02 (−0,04 bis 0,01) | 25 % |
| stundenfunktion | −0,03 ± 0,01 | 0,39 (0,24 bis 0,57) | −0,03 (−0,06 bis 0,00) | 100 % |
| phasenfolge | −0,04 ± 0,00 | 0,17 (0,03 bis 0,28) | −0,05 (−0,10 bis −0,01) | 97 % |
| differenzierung | −0,04 ± 0,00 | 0,14 (0,04 bis 0,23) | −0,06 (−0,09 bis −0,02) | 40 % |
| transfer | −0,05 ± 0,01 | 0,20 (0,07 bis 0,32) | −0,06 (−0,11 bis −0,02) | 39 % |
| bildungsstufe | −0,07 ± 0,00 | 0,01 (−0,11 bis 0,10) | −0,07 (−0,13 bis −0,00) | 85 % |
| granularitaet | −0,11 ± 0,01 | −0,08 (−0,18 bis 0,04) | −0,08 (−0,14 bis −0,00) | 49 % |

66 der 107 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 8,99 | 66 % |
| Kern der Stunde (7) | 1,84 | 14 % |
| Kette | 0,95 | 7 % |
| Ziel (2) | 0,77 | 6 % |
| Ansatz (gelesen) | 0,54 | 4 % |
| Rahmen | 0,47 | 3 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 14): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| selbststaendigkeit | 3 % | 0,08 (0,03 bis 0,21) | 0,00 (−0,01 bis 0,02) | ja |
| beurteilung | 3 % | 0,01 (−0,01 bis 0,04) | 0,00 (−0,01 bis 0,03) | nein |
| sicherung | 4 % | 0,01 (−0,01 bis 0,04) | 0,01 (−0,01 bis 0,02) | nein |
| aufwand | 0 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| fehlvorstellungen | 3 % | −0,00 (−0,03 bis 0,02) | −0,00 (−0,01 bis 0,02) | nein |
| gruppensituation | 3 % | −0,00 (−0,01 bis 0,01) | −0,00 (−0,01 bis 0,00) | nein |
| lernstandskenntnis | 1 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| motivation | 0 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| personal | 1 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| unterschied | 3 % | −0,00 (−0,01 bis 0,00) | −0,01 (−0,01 bis 0,00) | nein |
| vorgaben | 1 % | −0,00 (−0,01 bis 0,00) | −0,00 (−0,01 bis −0,00) | nein |
| zielstruktur | 1 % | −0,00 (−0,01 bis 0,00) | −0,00 (−0,00 bis 0,01) | nein |
| foerderbedarf | 3 % | −0,01 (−0,03 bis 0,01) | −0,00 (−0,02 bis 0,00) | nein |
| heterogenitaet | 4 % | −0,01 (−0,04 bis 0,01) | −0,01 (−0,03 bis −0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle f3a3a0e81fc4ffa50db11b212656842b93a4655d844b55b24510bfd41305c8ee, python 3.14.7, numpy 2.5.4.

#### Einzelmethoden „passt gut“, künstliche Abläufe

27813 Fälle, 85 Merkmale, 303 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **31,41 (31,24 bis 31,63) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Kern 9 | 23,29 (23,13 bis 23,46) | 8,12 (8,02 bis 8,26) |
| Kern 9 und Ansatz | 23,83 (23,66 bis 24,01) | 7,58 (7,49 bis 7,70) |
| Kern 9, Ansatz und Rahmen | 27,42 (27,25 bis 27,59) | 3,99 (3,88 bis 4,06) |
| Kern 9, Ansatz, Rahmen und Kette | 28,48 (28,27 bis 28,65) | 2,94 (2,83 bis 3,00) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| kette | 2,73 ± 0,29 | 16,04 (15,88 bis 16,23) | 0,58 (0,56 bis 0,61) | 100 % |
| fach | 1,38 ± 0,13 | 10,49 (10,36 bis 10,62) | 0,35 (0,32 bis 0,36) | 100 % |
| hauptarbeitsform | 1,35 ± 0,17 | 10,75 (10,59 bis 10,98) | 0,20 (0,18 bis 0,21) | 100 % |
| facharbeitsweise | 1,30 ± 0,23 | 10,73 (10,61 bis 10,86) | 0,11 (0,10 bis 0,12) | 92 % |
| sozialform | 1,22 ± 0,09 | 7,44 (7,31 bis 7,62) | 0,50 (0,47 bis 0,53) | 100 % |
| handlung | 1,20 ± 0,13 | 11,84 (11,61 bis 12,01) | 0,35 (0,33 bis 0,37) | 100 % |
| bildungsstufe | 1,19 ± 0,13 | 9,76 (9,58 bis 9,88) | 0,19 (0,17 bis 0,20) | 86 % |
| zielart | 1,09 ± 0,19 | 11,04 (10,87 bis 11,21) | 0,13 (0,12 bis 0,15) | 100 % |
| arbeitsgegenstand | 1,06 ± 0,19 | 12,06 (11,88 bis 12,26) | 0,21 (0,19 bis 0,23) | 100 % |
| stundenprodukt | 0,83 ± 0,12 | 8,36 (8,24 bis 8,53) | 0,20 (0,19 bis 0,22) | 100 % |
| ausgangspunkt | 0,81 ± 0,14 | 8,69 (8,51 bis 8,83) | 0,11 (0,10 bis 0,13) | 100 % |
| fachbereich | 0,79 ± 0,12 | 6,13 (6,00 bis 6,25) | 0,07 (0,07 bis 0,08) | 78 % |
| ansatz | 0,79 ± 0,12 | 6,51 (6,38 bis 6,63) | 0,05 (0,04 bis 0,06) | 66 % |
| planungsprofil | 0,68 ± 0,06 | 8,71 (8,55 bis 8,83) | 0,03 (0,03 bis 0,03) | 86 % |
| produktart | 0,68 ± 0,10 | 6,52 (6,40 bis 6,65) | 0,05 (0,04 bis 0,06) | 66 % |
| material | 0,60 ± 0,08 | 5,13 (5,03 bis 5,26) | 0,14 (0,13 bis 0,15) | 69 % |
| kompetenzbereich | 0,59 ± 0,13 | 7,30 (7,15 bis 7,49) | 0,02 (0,01 bis 0,03) | 88 % |
| verfahren | 0,52 ± 0,07 | 4,63 (4,51 bis 4,73) | 0,09 (0,08 bis 0,10) | 54 % |
| anforderungsbereich | 0,49 ± 0,10 | 5,28 (5,12 bis 5,40) | 0,03 (0,02 bis 0,03) | 77 % |
| ausdruck | 0,43 ± 0,08 | 5,79 (5,67 bis 5,93) | 0,06 (0,05 bis 0,07) | 75 % |
| lernprozess | 0,43 ± 0,10 | 7,82 (7,66 bis 7,98) | 0,01 (0,00 bis 0,02) | 75 % |
| repraesentation | 0,43 ± 0,07 | 4,90 (4,77 bis 5,00) | 0,08 (0,07 bis 0,09) | 100 % |
| informationsverteilung | 0,42 ± 0,06 | 4,48 (4,36 bis 4,59) | 0,02 (0,01 bis 0,03) | 56 % |
| erkenntnisweg | 0,42 ± 0,06 | 4,72 (4,60 bis 4,83) | 0,06 (0,05 bis 0,07) | 46 % |
| wissensart | 0,40 ± 0,10 | 5,77 (5,64 bis 5,95) | 0,02 (0,02 bis 0,03) | 80 % |
| sprachanforderung | 0,39 ± 0,07 | 5,82 (5,70 bis 5,93) | 0,02 (0,02 bis 0,03) | 64 % |
| komplexitaet | 0,37 ± 0,08 | 4,40 (4,27 bis 4,53) | 0,04 (0,03 bis 0,04) | 74 % |
| problemstruktur | 0,34 ± 0,07 | 4,82 (4,68 bis 4,96) | 0,03 (0,02 bis 0,04) | 62 % |
| lernzielniveau | 0,34 ± 0,07 | 5,17 (5,06 bis 5,29) | 0,02 (0,01 bis 0,02) | 99 % |
| wer-mit-wem | 0,34 ± 0,06 | 3,43 (3,31 bis 3,55) | 0,01 (0,01 bis 0,02) | 80 % |
| wissensquelle | 0,33 ± 0,07 | 3,34 (3,24 bis 3,43) | 0,02 (0,01 bis 0,02) | 62 % |
| praxis | 0,33 ± 0,08 | 4,50 (4,41 bis 4,62) | 0,03 (0,03 bis 0,04) | 74 % |
| erfahrungslernen | 0,32 ± 0,08 | 4,16 (4,03 bis 4,29) | 0,01 (0,00 bis 0,01) | 46 % |
| aktivitaet | 0,32 ± 0,07 | 2,94 (2,86 bis 3,03) | 0,02 (0,02 bis 0,03) | 67 % |
| anwendungsfeld | 0,31 ± 0,06 | 3,81 (3,73 bis 3,88) | 0,03 (0,02 bis 0,04) | 71 % |
| weltbezug | 0,31 ± 0,07 | 4,00 (3,90 bis 4,11) | 0,04 (0,03 bis 0,05) | 100 % |
| darstellungsform | 0,28 ± 0,04 | 2,37 (2,27 bis 2,47) | 0,05 (0,04 bis 0,06) | 23 % |
| reihenfolge | 0,28 ± 0,05 | 1,96 (1,90 bis 2,02) | 0,01 (0,00 bis 0,01) | 42 % |
| lernwegorganisation | 0,28 ± 0,04 | 3,35 (3,24 bis 3,48) | 0,02 (0,01 bis 0,02) | 62 % |
| zusammenarbeit | 0,23 ± 0,05 | 3,22 (3,12 bis 3,32) | 0,02 (0,01 bis 0,03) | 73 % |
| aufhaenger | 0,23 ± 0,03 | 3,11 (3,02 bis 3,23) | 0,07 (0,06 bis 0,08) | 44 % |
| untersuchung | 0,22 ± 0,03 | 1,44 (1,38 bis 1,50) | 0,04 (0,03 bis 0,05) | 54 % |
| ergebnistraeger | 0,22 ± 0,03 | 1,98 (1,90 bis 2,05) | 0,02 (0,01 bis 0,02) | 38 % |
| uebung | 0,22 ± 0,03 | 2,14 (2,08 bis 2,20) | 0,02 (0,01 bis 0,03) | 37 % |
| bewegungsmuster | 0,21 ± 0,04 | 3,54 (3,41 bis 3,71) | 0,04 (0,03 bis 0,05) | 12 % |
| lernendenrolle | 0,20 ± 0,03 | 1,97 (1,90 bis 2,07) | 0,01 (0,01 bis 0,01) | 15 % |
| spielform | 0,20 ± 0,03 | 1,90 (1,81 bis 1,98) | 0,02 (0,01 bis 0,02) | 58 % |
| anlass | 0,19 ± 0,04 | 3,07 (2,98 bis 3,18) | 0,02 (0,01 bis 0,02) | 92 % |
| problemfunktion | 0,19 ± 0,04 | 2,50 (2,42 bis 2,58) | 0,02 (0,01 bis 0,02) | 38 % |
| anleitung | 0,19 ± 0,04 | 1,87 (1,81 bis 1,96) | 0,01 (0,00 bis 0,01) | 99 % |
| begleitziel | 0,17 ± 0,04 | 2,78 (2,68 bis 2,89) | 0,01 (0,00 bis 0,02) | 21 % |
| strittigkeit | 0,17 ± 0,03 | 2,44 (2,37 bis 2,52) | 0,01 (0,01 bis 0,02) | 53 % |
| rueckmeldung | 0,15 ± 0,02 | 1,09 (1,02 bis 1,16) | 0,04 (0,04 bis 0,05) | 11 % |
| zusammenfuehrung | 0,15 ± 0,02 | 1,09 (1,04 bis 1,16) | 0,02 (0,01 bis 0,03) | 18 % |
| vorwissen | 0,14 ± 0,02 | 1,14 (1,09 bis 1,18) | 0,03 (0,02 bis 0,03) | 36 % |
| input | 0,14 ± 0,01 | 1,24 (1,17 bis 1,31) | 0,03 (0,02 bis 0,04) | 20 % |
| kreativitaet | 0,13 ± 0,03 | 1,96 (1,86 bis 2,03) | 0,01 (0,00 bis 0,01) | 28 % |
| vorliebe | 0,12 ± 0,02 | 1,19 (1,12 bis 1,28) | 0,02 (0,01 bis 0,02) | 4 % |
| entdeckbarkeit | 0,12 ± 0,02 | 1,23 (1,17 bis 1,29) | 0,01 (0,01 bis 0,02) | 22 % |
| diskurs | 0,12 ± 0,03 | 1,61 (1,55 bis 1,70) | 0,01 (0,00 bis 0,01) | 36 % |
| perspektiven | 0,11 ± 0,02 | 1,76 (1,71 bis 1,86) | 0,01 (0,00 bis 0,01) | 17 % |
| beurteilung | 0,11 ± 0,02 | 1,05 (0,97 bis 1,09) | 0,02 (0,01 bis 0,03) | 9 % |
| rolle | 0,10 ± 0,02 | 0,96 (0,88 bis 1,04) | 0,01 (0,00 bis 0,01) | 7 % |
| stoffumfang | 0,09 ± 0,01 | 1,44 (1,36 bis 1,51) | 0,02 (0,01 bis 0,02) | 95 % |
| abhaengigkeit | 0,09 ± 0,02 | 1,05 (1,00 bis 1,10) | 0,00 (−0,00 bis 0,01) | 14 % |
| zerlegbarkeit | 0,09 ± 0,01 | 1,19 (1,12 bis 1,25) | 0,01 (0,00 bis 0,01) | 19 % |
| transfer | 0,09 ± 0,01 | 0,92 (0,88 bis 0,97) | 0,03 (0,02 bis 0,03) | 22 % |
| sicherung | 0,08 ± 0,01 | 0,96 (0,90 bis 1,00) | 0,00 (−0,00 bis 0,01) | 10 % |
| gruppenbildung | 0,08 ± 0,02 | 0,96 (0,89 bis 1,03) | 0,00 (−0,00 bis 0,01) | 12 % |
| entscheidungsrecht | 0,06 ± 0,02 | 0,98 (0,92 bis 1,03) | 0,00 (0,00 bis 0,01) | 52 % |
| aktivierung | 0,06 ± 0,01 | 0,56 (0,52 bis 0,60) | −0,00 (−0,00 bis 0,00) | 28 % |
| stundenfunktion | 0,05 ± 0,00 | 0,43 (0,41 bis 0,48) | 0,02 (0,02 bis 0,03) | 100 % |
| loesungsweg | 0,05 ± 0,01 | 0,74 (0,71 bis 0,78) | 0,00 (−0,00 bis 0,01) | 20 % |
| informationsfluss | 0,05 ± 0,01 | 0,45 (0,43 bis 0,49) | 0,01 (0,00 bis 0,01) | 14 % |
| reflexion | 0,04 ± 0,01 | 0,48 (0,44 bis 0,52) | 0,01 (0,00 bis 0,01) | 13 % |
| regelung | 0,04 ± 0,01 | 0,69 (0,64 bis 0,73) | 0,01 (−0,00 bis 0,01) | 22 % |
| unterstuetzung | 0,04 ± 0,01 | 0,39 (0,35 bis 0,42) | 0,01 (0,00 bis 0,01) | 6 % |
| rueckmeldeform | 0,03 ± 0,00 | 0,26 (0,24 bis 0,30) | 0,01 (0,00 bis 0,01) | 2 % |
| differenzierungsart | 0,02 ± 0,00 | 0,27 (0,24 bis 0,31) | 0,00 (−0,00 bis 0,00) | 5 % |
| unterschied | 0,01 ± 0,00 | 0,26 (0,23 bis 0,30) | 0,00 (−0,00 bis 0,00) | 1 % |
| heterogenitaet | 0,01 ± 0,00 | 0,15 (0,12 bis 0,17) | −0,00 (−0,00 bis 0,00) | 1 % |
| zuweisung | 0,01 ± 0,00 | 0,10 (0,08 bis 0,13) | −0,00 (−0,00 bis 0,00) | 2 % |
| vorlauf | 0,00 ± 0,00 | 0,01 (0,00 bis 0,02) | 0,00 (−0,00 bis 0,00) | 100 % |
| lernstandskenntnis | 0,00 ± 0,00 | 0,03 (0,02 bis 0,04) | 0,00 (−0,00 bis 0,00) | 0 % |
| zielstruktur | −0,00 ± 0,00 | 0,00 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | 0 % |

23 der 85 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 16,23 | 52 % |
| Kern der Stunde (7) | 5,33 | 17 % |
| Rahmen | 4,05 | 13 % |
| Kette | 2,73 | 9 % |
| Ziel (2) | 2,29 | 7 % |
| Ansatz (gelesen) | 0,79 | 3 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 8): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| vorliebe | 4 % | 1,19 (1,12 bis 1,28) | 0,02 (0,01 bis 0,02) | ja |
| differenzierungsart | 5 % | 0,27 (0,24 bis 0,31) | 0,00 (−0,00 bis 0,00) | ja |
| rueckmeldeform | 2 % | 0,26 (0,24 bis 0,30) | 0,01 (0,00 bis 0,01) | ja |
| unterschied | 1 % | 0,26 (0,23 bis 0,30) | 0,00 (−0,00 bis 0,00) | ja |
| heterogenitaet | 1 % | 0,15 (0,12 bis 0,17) | −0,00 (−0,00 bis 0,00) | ja |
| zuweisung | 2 % | 0,10 (0,08 bis 0,13) | −0,00 (−0,00 bis 0,00) | ja |
| lernstandskenntnis | 0 % | 0,03 (0,02 bis 0,04) | 0,00 (−0,00 bis 0,00) | ja |
| zielstruktur | 0 % | 0,00 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 6b44dff4ce6a36e1eb61e1ebc703acda2a03bc6e4aa2585dccedfde3926987d6, python 3.14.7, numpy 2.5.4.

#### Großformen „passt gut“, echte Stunden (WLO)

322 Fälle, 106 Merkmale, 36 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **44,80 (40,03 bis 49,11) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Kern 9 | 43,02 (38,35 bis 48,44) | 1,78 (−0,57 bis 4,43) |
| Kern 9 und Ansatz | 42,96 (38,74 bis 47,45) | 1,83 (−0,23 bis 4,43) |
| Kern 9, Ansatz und Rahmen | 40,91 (35,90 bis 45,83) | 3,89 (1,40 bis 6,73) |
| Kern 9, Ansatz, Rahmen und Kette | 43,50 (38,22 bis 48,09) | 1,29 (−0,87 bis 3,80) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| kette | 6,42 ± 0,59 | 35,45 (29,96 bis 41,46) | 1,22 (0,65 bis 1,83) | 100 % |
| hauptarbeitsform | 5,21 ± 0,54 | 31,08 (26,52 bis 36,66) | 1,35 (0,80 bis 2,01) | 100 % |
| verfahren | 3,37 ± 0,35 | 22,35 (18,02 bis 27,86) | 0,90 (0,45 bis 1,32) | 99 % |
| arbeitsgegenstand | 2,56 ± 0,30 | 22,25 (18,41 bis 27,93) | 0,52 (0,26 bis 0,79) | 100 % |
| handlung | 2,44 ± 0,38 | 20,53 (15,87 bis 26,10) | 0,38 (−0,00 bis 0,96) | 100 % |
| zielart | 2,01 ± 0,33 | 16,25 (12,89 bis 20,71) | 0,07 (−0,15 bis 0,31) | 100 % |
| facharbeitsweise | 1,88 ± 0,33 | 18,67 (14,36 bis 23,19) | 0,11 (−0,19 bis 0,54) | 95 % |
| sozialform | 1,73 ± 0,14 | 7,91 (5,74 bis 10,66) | 0,34 (0,01 bis 0,68) | 100 % |
| wissensquelle | 1,69 ± 0,22 | 12,26 (8,50 bis 15,99) | 0,06 (−0,24 bis 0,53) | 81 % |
| lernwegorganisation | 1,59 ± 0,17 | 10,76 (7,57 bis 13,60) | 0,39 (0,13 bis 0,66) | 82 % |
| informationsverteilung | 1,43 ± 0,21 | 11,41 (7,92 bis 15,02) | −0,07 (−0,34 bis 0,25) | 92 % |
| lernort | 1,22 ± 0,13 | 6,37 (3,61 bis 9,52) | 0,35 (0,05 bis 0,59) | 37 % |
| bewegungsmuster | 1,08 ± 0,11 | 7,28 (4,84 bis 9,38) | 0,16 (−0,02 bis 0,36) | 43 % |
| ausgangspunkt | 1,05 ± 0,20 | 10,63 (7,46 bis 13,21) | −0,01 (−0,25 bis 0,16) | 100 % |
| produktart | 1,03 ± 0,15 | 10,65 (7,84 bis 16,03) | 0,16 (−0,10 bis 0,54) | 83 % |
| ansatz | 0,87 ± 0,20 | 15,51 (12,31 bis 19,33) | 0,04 (−0,21 bis 0,40) | 88 % |
| lernprozess | 0,79 ± 0,16 | 9,71 (7,17 bis 12,55) | 0,00 (−0,16 bis 0,18) | 100 % |
| material | 0,71 ± 0,09 | 6,03 (4,24 bis 7,76) | 0,13 (−0,20 bis 0,53) | 80 % |
| stundenprodukt | 0,67 ± 0,07 | 6,56 (4,39 bis 8,73) | 0,29 (0,05 bis 0,61) | 100 % |
| darstellungsform | 0,65 ± 0,06 | 4,12 (2,29 bis 6,35) | 0,19 (−0,03 bis 0,40) | 41 % |
| spielform | 0,61 ± 0,13 | 9,49 (5,98 bis 12,72) | 0,04 (−0,21 bis 0,33) | 65 % |
| wer-mit-wem | 0,56 ± 0,15 | 7,36 (4,83 bis 10,48) | −0,04 (−0,13 bis 0,05) | 70 % |
| erkenntnisweg | 0,51 ± 0,12 | 5,57 (3,05 bis 7,98) | 0,09 (−0,09 bis 0,28) | 54 % |
| zusammenarbeit | 0,50 ± 0,07 | 3,88 (1,41 bis 5,74) | 0,11 (−0,02 bis 0,27) | 58 % |
| praxis | 0,49 ± 0,15 | 9,78 (6,02 bis 13,27) | −0,03 (−0,25 bis 0,26) | 96 % |
| ausdruck | 0,45 ± 0,04 | 3,54 (2,12 bis 6,20) | 0,12 (−0,14 bis 0,45) | 87 % |
| erfahrungslernen | 0,43 ± 0,10 | 5,77 (3,63 bis 7,85) | −0,05 (−0,25 bis 0,21) | 76 % |
| weltbezug | 0,42 ± 0,06 | 4,32 (2,81 bis 5,92) | 0,20 (−0,08 bis 0,44) | 100 % |
| diskurs | 0,42 ± 0,11 | 6,10 (4,26 bis 8,60) | −0,06 (−0,21 bis 0,12) | 75 % |
| abhaengigkeit | 0,36 ± 0,07 | 4,37 (2,17 bis 7,33) | 0,09 (−0,08 bis 0,26) | 76 % |
| informationsfluss | 0,34 ± 0,07 | 3,46 (1,34 bis 6,32) | 0,06 (−0,07 bis 0,22) | 31 % |
| anlass | 0,31 ± 0,06 | 2,96 (1,52 bis 4,83) | 0,07 (−0,24 bis 0,32) | 89 % |
| vorlauf | 0,30 ± 0,01 | 0,60 (0,02 bis 2,39) | 0,19 (−0,00 bis 0,52) | 100 % |
| repraesentation | 0,30 ± 0,05 | 3,29 (2,26 bis 4,25) | 0,06 (−0,15 bis 0,34) | 99 % |
| kompetenzbereich | 0,28 ± 0,10 | 7,39 (5,13 bis 9,88) | −0,10 (−0,32 bis 0,12) | 97 % |
| zerlegbarkeit | 0,28 ± 0,06 | 3,28 (1,67 bis 5,26) | −0,04 (−0,24 bis 0,19) | 56 % |
| aktivitaet | 0,23 ± 0,07 | 3,97 (2,12 bis 5,83) | −0,05 (−0,26 bis 0,16) | 99 % |
| begleitziel | 0,21 ± 0,02 | 1,66 (0,59 bis 3,06) | 0,12 (−0,07 bis 0,31) | 21 % |
| interaktion | 0,19 ± 0,06 | 7,27 (4,72 bis 10,60) | −0,04 (−0,12 bis 0,04) | 84 % |
| untersuchung | 0,18 ± 0,06 | 3,56 (1,99 bis 5,43) | −0,02 (−0,25 bis 0,13) | 41 % |
| fachbereich | 0,14 ± 0,02 | 1,92 (1,04 bis 3,79) | 0,11 (−0,17 bis 0,37) | 100 % |
| rueckmeldung | 0,14 ± 0,02 | 0,91 (0,17 bis 1,86) | 0,02 (−0,14 bis 0,21) | 20 % |
| affektives-ziel | 0,14 ± 0,02 | 1,25 (0,47 bis 2,62) | −0,00 (−0,16 bis 0,21) | 33 % |
| wissensart | 0,14 ± 0,07 | 3,15 (1,82 bis 4,28) | −0,01 (−0,24 bis 0,17) | 97 % |
| problemstruktur | 0,14 ± 0,04 | 3,73 (2,31 bis 5,36) | 0,03 (−0,13 bis 0,26) | 58 % |
| rolle | 0,12 ± 0,06 | 4,11 (1,53 bis 6,30) | −0,00 (−0,20 bis 0,18) | 88 % |
| anleitung | 0,12 ± 0,04 | 2,35 (1,41 bis 3,35) | −0,02 (−0,15 bis 0,09) | 100 % |
| vorliebe | 0,12 ± 0,04 | 2,19 (0,59 bis 4,00) | −0,04 (−0,10 bis 0,03) | 17 % |
| ergebnistraeger | 0,11 ± 0,03 | 1,92 (0,90 bis 3,75) | −0,00 (−0,11 bis 0,13) | 68 % |
| anwendungsfeld | 0,09 ± 0,05 | 2,62 (1,64 bis 4,16) | 0,01 (−0,20 bis 0,23) | 89 % |
| lernendenrolle | 0,08 ± 0,09 | 6,06 (3,69 bis 8,84) | −0,09 (−0,22 bis 0,04) | 62 % |
| arbeitsteilung | 0,08 ± 0,04 | 1,66 (0,80 bis 2,27) | −0,11 (−0,26 bis 0,06) | 66 % |
| loesungsweg | 0,08 ± 0,01 | 0,40 (0,09 bis 0,90) | 0,06 (−0,06 bis 0,18) | 14 % |
| konzentration | 0,07 ± 0,02 | 0,58 (−0,03 bis 1,58) | 0,01 (−0,09 bis 0,12) | 8 % |
| regelung | 0,07 ± 0,07 | 4,22 (2,00 bis 7,51) | −0,12 (−0,29 bis 0,13) | 68 % |
| zusammenfuehrung | 0,06 ± 0,04 | 2,84 (1,62 bis 4,68) | 0,00 (−0,20 bis 0,19) | 44 % |
| lernzielniveau | 0,05 ± 0,06 | 3,79 (2,17 bis 6,03) | −0,02 (−0,17 bis 0,10) | 97 % |
| selbststaendigkeit | 0,04 ± 0,01 | 0,41 (0,06 bis 1,14) | 0,01 (−0,03 bis 0,04) | 3 % |
| sprachanforderung | 0,04 ± 0,07 | 3,07 (1,67 bis 4,79) | −0,15 (−0,31 bis −0,03) | 60 % |
| rueckmeldeform | 0,04 ± 0,02 | 0,97 (0,41 bis 1,94) | −0,03 (−0,14 bis 0,08) | 16 % |
| zielstruktur | 0,03 ± 0,00 | 0,11 (0,02 bis 0,39) | 0,02 (0,00 bis 0,05) | 1 % |
| problemfunktion | 0,03 ± 0,03 | 1,58 (0,65 bis 3,18) | −0,08 (−0,30 bis 0,10) | 29 % |
| strittigkeit | 0,02 ± 0,07 | 4,17 (2,33 bis 6,01) | −0,07 (−0,23 bis 0,08) | 66 % |
| differenzierungsart | 0,02 ± 0,03 | 1,29 (0,40 bis 2,46) | −0,10 (−0,20 bis 0,01) | 40 % |
| gruppenbildung | 0,02 ± 0,01 | 1,07 (0,42 bis 1,89) | 0,06 (−0,04 bis 0,18) | 30 % |
| personal | 0,02 ± 0,00 | 0,03 (0,01 bis 0,07) | 0,01 (−0,00 bis 0,04) | 2 % |
| aktivierung | 0,01 ± 0,01 | 0,30 (−0,08 bis 0,95) | 0,04 (−0,10 bis 0,20) | 40 % |
| motivation | 0,01 ± 0,00 | −0,00 (−0,01 bis 0,01) | 0,01 (−0,00 bis 0,03) | 1 % |
| aufhaenger | 0,01 ± 0,03 | 1,16 (0,20 bis 2,88) | −0,03 (−0,22 bis 0,21) | 80 % |
| vorgaben | 0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | 0,01 (−0,00 bis 0,02) | 1 % |
| perspektiven | 0,00 ± 0,07 | 6,33 (3,93 bis 9,36) | −0,17 (−0,33 bis −0,01) | 56 % |
| sicherheit | 0,00 ± 0,00 | −0,00 (−0,01 bis 0,04) | 0,00 (−0,01 bis 0,01) | 1 % |
| beurteilung | −0,01 ± 0,00 | 0,08 (−0,00 bis 0,57) | −0,01 (−0,06 bis 0,03) | 2 % |
| heterogenitaet | −0,01 ± 0,00 | 0,08 (−0,04 bis 0,42) | −0,00 (−0,07 bis 0,07) | 5 % |
| lernstandskenntnis | −0,01 ± 0,00 | 0,00 (−0,00 bis 0,00) | 0,00 (−0,01 bis 0,01) | 1 % |
| foerderbedarf | −0,01 ± 0,00 | 0,02 (−0,06 bis 0,30) | −0,00 (−0,04 bis 0,03) | 3 % |
| zuweisung | −0,01 ± 0,01 | 0,17 (−0,08 bis 1,03) | 0,00 (−0,05 bis 0,07) | 12 % |
| unterschied | −0,02 ± 0,00 | 0,00 (−0,05 bis 0,20) | −0,02 (−0,06 bis −0,00) | 5 % |
| anforderungsbereich | −0,02 ± 0,02 | 2,35 (1,05 bis 3,59) | −0,02 (−0,18 bis 0,12) | 94 % |
| gruppensituation | −0,03 ± 0,00 | −0,00 (−0,02 bis 0,01) | −0,01 (−0,04 bis 0,00) | 2 % |
| fehlvorstellungen | −0,03 ± 0,00 | −0,00 (−0,04 bis 0,14) | −0,02 (−0,05 bis 0,01) | 2 % |
| entdeckbarkeit | −0,04 ± 0,02 | 2,44 (1,27 bis 3,73) | −0,06 (−0,22 bis 0,15) | 53 % |
| planungsprofil | −0,04 ± 0,01 | 0,03 (−0,32 bis 0,52) | −0,02 (−0,16 bis 0,08) | 93 % |
| stundenfunktion | −0,04 ± 0,01 | 0,71 (0,30 bis 1,43) | −0,01 (−0,21 bis 0,21) | 100 % |
| entscheidungsrecht | −0,04 ± 0,01 | 0,67 (0,22 bis 1,37) | −0,04 (−0,27 bis 0,19) | 37 % |
| stoffumfang | −0,05 ± 0,01 | 0,68 (0,04 bis 1,68) | −0,08 (−0,34 bis 0,18) | 98 % |
| sicherung | −0,05 ± 0,00 | 0,01 (−0,10 bis 0,31) | −0,04 (−0,10 bis 0,01) | 4 % |
| phasenfolge | −0,07 ± 0,01 | 0,07 (−0,24 bis 0,35) | 0,01 (−0,21 bis 0,22) | 97 % |
| input | −0,08 ± 0,01 | 0,33 (−0,07 bis 0,77) | −0,03 (−0,15 bis 0,16) | 49 % |
| oeffentlichkeit | −0,08 ± 0,01 | 0,60 (0,03 bis 1,75) | −0,01 (−0,13 bis 0,15) | 46 % |
| nachbereitung | −0,08 ± 0,01 | 0,01 (−0,16 bis 0,28) | −0,06 (−0,13 bis 0,04) | 10 % |
| granularitaet | −0,09 ± 0,01 | 0,02 (−0,39 bis 0,62) | −0,00 (−0,24 bis 0,22) | 57 % |
| uebung | −0,10 ± 0,04 | 1,77 (0,71 bis 2,95) | −0,17 (−0,41 bis 0,03) | 46 % |
| unterstuetzung | −0,12 ± 0,01 | 0,09 (−0,21 bis 0,60) | −0,06 (−0,16 bis 0,11) | 20 % |
| vorwissen | −0,12 ± 0,01 | 0,01 (−0,20 bis 0,22) | −0,07 (−0,15 bis 0,02) | 22 % |
| transfer | −0,13 ± 0,03 | 1,34 (0,56 bis 2,75) | −0,12 (−0,33 bis 0,17) | 43 % |
| gruppengroesse | −0,13 ± 0,01 | −0,02 (−0,26 bis 0,29) | −0,12 (−0,24 bis 0,04) | 43 % |
| differenzierung | −0,14 ± 0,01 | 0,62 (0,01 bis 1,69) | −0,10 (−0,27 bis 0,05) | 41 % |
| kreativitaet | −0,15 ± 0,02 | 1,26 (0,72 bis 2,17) | −0,08 (−0,21 bis 0,07) | 63 % |
| reflexion | −0,16 ± 0,01 | 0,00 (−0,23 bis 0,28) | −0,08 (−0,21 bis 0,07) | 29 % |
| komplexitaet | −0,16 ± 0,04 | 1,79 (0,98 bis 2,65) | −0,20 (−0,38 bis 0,03) | 92 % |
| sozialformwechsel | −0,16 ± 0,01 | 1,24 (0,66 bis 2,64) | −0,08 (−0,22 bis 0,04) | 45 % |
| reihenfolge | −0,17 ± 0,02 | 0,81 (0,23 bis 1,88) | −0,13 (−0,31 bis 0,01) | 31 % |
| bildungsstufe | −0,18 ± 0,01 | 0,21 (−0,14 bis 0,82) | −0,14 (−0,36 bis 0,07) | 79 % |
| beteiligung | −0,19 ± 0,01 | −0,03 (−0,37 bis 0,30) | −0,17 (−0,31 bis 0,00) | 55 % |
| fach | −0,34 ± 0,06 | 2,27 (1,14 bis 4,66) | −0,18 (−0,68 bis 0,23) | 91 % |

57 der 106 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 21,98 | 49 % |
| Kern der Stunde (7) | 11,49 | 26 % |
| Kette | 6,42 | 14 % |
| Ziel (2) | 4,46 | 10 % |
| Ansatz (gelesen) | 0,87 | 2 % |
| Rahmen | −0,42 | -1 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 14): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| selbststaendigkeit | 3 % | 0,41 (0,06 bis 1,14) | 0,01 (−0,03 bis 0,04) | ja |
| zielstruktur | 1 % | 0,11 (0,02 bis 0,39) | 0,02 (0,00 bis 0,05) | ja |
| beurteilung | 2 % | 0,08 (−0,00 bis 0,57) | −0,01 (−0,06 bis 0,03) | nein |
| heterogenitaet | 5 % | 0,08 (−0,04 bis 0,42) | −0,00 (−0,07 bis 0,07) | nein |
| personal | 2 % | 0,03 (0,01 bis 0,07) | 0,01 (−0,00 bis 0,04) | ja |
| foerderbedarf | 3 % | 0,02 (−0,06 bis 0,30) | −0,00 (−0,04 bis 0,03) | nein |
| sicherung | 4 % | 0,01 (−0,10 bis 0,31) | −0,04 (−0,10 bis 0,01) | nein |
| fehlvorstellungen | 2 % | −0,00 (−0,04 bis 0,14) | −0,02 (−0,05 bis 0,01) | nein |
| gruppensituation | 2 % | −0,00 (−0,02 bis 0,01) | −0,01 (−0,04 bis 0,00) | nein |
| lernstandskenntnis | 1 % | 0,00 (−0,00 bis 0,00) | 0,00 (−0,01 bis 0,01) | nein |
| motivation | 1 % | −0,00 (−0,01 bis 0,01) | 0,01 (−0,00 bis 0,03) | nein |
| sicherheit | 1 % | −0,00 (−0,01 bis 0,04) | 0,00 (−0,01 bis 0,01) | nein |
| unterschied | 5 % | 0,00 (−0,05 bis 0,20) | −0,02 (−0,06 bis −0,00) | nein |
| vorgaben | 1 % | −0,00 (−0,01 bis 0,00) | 0,01 (−0,00 bis 0,02) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 8508076251eb20f14f96e643aa6a9f729d7cba3f4fd1392433eb61fe1925464b, python 3.14.7, numpy 2.5.4.

#### Lernfunktion der Phase, künstliche Abläufe (je Phase)

274623 Fälle, 87 Merkmale, 9 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **56,73 (56,49 bis 56,91) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Merkmale der Stunde | 1,76 (1,73 bis 1,80) | 54,98 (54,75 bis 55,17) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| phasenfunktion | 49,06 ± 0,01 | 55,50 (55,24 bis 55,70) | 43,41 (43,17 bis 43,56) | 93 % |
| phasenstelle | 6,05 ± 0,00 | 11,57 (11,45 bis 11,68) | 0,53 (0,50 bis 0,54) | 100 % |
| kette | 0,17 ± 0,02 | 1,12 (1,10 bis 1,15) | 0,03 (0,03 bis 0,04) | 100 % |
| fach | 0,09 ± 0,01 | 0,62 (0,60 bis 0,64) | 0,01 (0,00 bis 0,01) | 100 % |
| hauptarbeitsform | 0,09 ± 0,01 | 0,72 (0,70 bis 0,74) | 0,00 (−0,00 bis 0,00) | 100 % |
| ansatz | 0,06 ± 0,01 | 0,47 (0,45 bis 0,48) | 0,00 (−0,00 bis 0,00) | 68 % |
| arbeitsgegenstand | 0,05 ± 0,01 | 0,73 (0,72 bis 0,75) | 0,00 (−0,00 bis 0,00) | 100 % |
| facharbeitsweise | 0,05 ± 0,01 | 0,71 (0,69 bis 0,72) | 0,00 (−0,00 bis 0,00) | 92 % |
| lernzielniveau | 0,05 ± 0,01 | 0,48 (0,46 bis 0,50) | 0,00 (0,00 bis 0,01) | 99 % |
| zielart | 0,05 ± 0,01 | 0,83 (0,81 bis 0,85) | −0,00 (−0,00 bis 0,00) | 100 % |
| planungsprofil | 0,04 ± 0,01 | 0,44 (0,43 bis 0,46) | −0,00 (−0,00 bis 0,00) | 90 % |
| bildungsstufe | 0,04 ± 0,01 | 0,46 (0,45 bis 0,48) | 0,00 (0,00 bis 0,00) | 90 % |
| wissensart | 0,04 ± 0,01 | 0,51 (0,50 bis 0,53) | −0,00 (−0,00 bis 0,00) | 81 % |
| lernprozess | 0,04 ± 0,01 | 0,71 (0,69 bis 0,73) | 0,00 (0,00 bis 0,01) | 75 % |
| ausgangspunkt | 0,04 ± 0,01 | 0,67 (0,65 bis 0,70) | 0,00 (−0,00 bis 0,00) | 100 % |
| handlung | 0,04 ± 0,01 | 0,68 (0,66 bis 0,71) | 0,00 (−0,00 bis 0,00) | 100 % |
| sozialform | 0,03 ± 0,01 | 0,29 (0,28 bis 0,30) | 0,00 (−0,00 bis 0,00) | 100 % |
| erkenntnisweg | 0,03 ± 0,01 | 0,39 (0,37 bis 0,41) | 0,00 (−0,00 bis 0,00) | 46 % |
| fachbereich | 0,03 ± 0,01 | 0,40 (0,39 bis 0,42) | −0,00 (−0,00 bis −0,00) | 78 % |
| verfahren | 0,03 ± 0,01 | 0,24 (0,22 bis 0,25) | −0,00 (−0,00 bis 0,00) | 56 % |
| problemstruktur | 0,03 ± 0,00 | 0,24 (0,23 bis 0,25) | 0,00 (−0,00 bis 0,00) | 61 % |
| uebung | 0,03 ± 0,01 | 0,31 (0,29 bis 0,32) | −0,00 (−0,00 bis 0,00) | 39 % |
| kompetenzbereich | 0,02 ± 0,01 | 0,44 (0,42 bis 0,45) | −0,00 (−0,00 bis 0,00) | 89 % |
| stundenprodukt | 0,02 ± 0,01 | 0,52 (0,50 bis 0,53) | −0,00 (−0,00 bis 0,00) | 100 % |
| anlass | 0,02 ± 0,00 | 0,27 (0,26 bis 0,29) | 0,00 (−0,00 bis 0,00) | 93 % |
| ausdruck | 0,02 ± 0,01 | 0,26 (0,25 bis 0,28) | −0,00 (−0,00 bis −0,00) | 75 % |
| produktart | 0,02 ± 0,01 | 0,36 (0,34 bis 0,37) | −0,00 (−0,00 bis 0,00) | 66 % |
| sprachanforderung | 0,02 ± 0,01 | 0,25 (0,24 bis 0,26) | −0,00 (−0,00 bis 0,00) | 64 % |
| komplexitaet | 0,02 ± 0,00 | 0,26 (0,25 bis 0,27) | 0,00 (−0,00 bis 0,00) | 76 % |
| untersuchung | 0,02 ± 0,00 | 0,16 (0,15 bis 0,17) | 0,00 (0,00 bis 0,00) | 54 % |
| reihenfolge | 0,02 ± 0,00 | 0,13 (0,13 bis 0,14) | 0,00 (0,00 bis 0,00) | 43 % |
| anforderungsbereich | 0,02 ± 0,00 | 0,27 (0,26 bis 0,28) | 0,00 (0,00 bis 0,00) | 79 % |
| erfahrungslernen | 0,02 ± 0,00 | 0,23 (0,21 bis 0,24) | 0,00 (−0,00 bis 0,00) | 45 % |
| praxis | 0,02 ± 0,00 | 0,23 (0,22 bis 0,24) | 0,00 (−0,00 bis 0,00) | 75 % |
| strittigkeit | 0,02 ± 0,00 | 0,20 (0,19 bis 0,21) | −0,00 (−0,00 bis 0,00) | 53 % |
| aktivitaet | 0,02 ± 0,00 | 0,21 (0,20 bis 0,22) | −0,00 (−0,00 bis 0,00) | 67 % |
| repraesentation | 0,02 ± 0,00 | 0,20 (0,18 bis 0,21) | −0,00 (−0,00 bis 0,00) | 100 % |
| weltbezug | 0,02 ± 0,00 | 0,21 (0,20 bis 0,22) | −0,00 (−0,00 bis 0,00) | 100 % |
| material | 0,01 ± 0,00 | 0,23 (0,22 bis 0,24) | −0,00 (−0,00 bis −0,00) | 68 % |
| wer-mit-wem | 0,01 ± 0,00 | 0,18 (0,18 bis 0,19) | −0,00 (−0,00 bis −0,00) | 79 % |
| ergebnistraeger | 0,01 ± 0,00 | 0,14 (0,13 bis 0,15) | 0,00 (0,00 bis 0,00) | 39 % |
| anwendungsfeld | 0,01 ± 0,00 | 0,23 (0,22 bis 0,24) | 0,00 (−0,00 bis 0,00) | 72 % |
| aufhaenger | 0,01 ± 0,00 | 0,28 (0,27 bis 0,30) | −0,00 (−0,00 bis 0,00) | 43 % |
| informationsverteilung | 0,01 ± 0,00 | 0,21 (0,19 bis 0,22) | −0,00 (−0,00 bis −0,00) | 57 % |
| lernwegorganisation | 0,01 ± 0,00 | 0,17 (0,16 bis 0,18) | −0,00 (−0,00 bis 0,00) | 63 % |
| problemfunktion | 0,01 ± 0,00 | 0,14 (0,13 bis 0,14) | 0,00 (−0,00 bis 0,00) | 39 % |
| darstellungsform | 0,01 ± 0,00 | 0,11 (0,11 bis 0,12) | −0,00 (−0,00 bis 0,00) | 23 % |
| lernendenrolle | 0,01 ± 0,00 | 0,15 (0,14 bis 0,16) | −0,00 (−0,00 bis 0,00) | 18 % |
| anleitung | 0,01 ± 0,00 | 0,14 (0,14 bis 0,15) | −0,00 (−0,00 bis 0,00) | 99 % |
| vorwissen | 0,01 ± 0,00 | 0,09 (0,08 bis 0,10) | −0,00 (−0,00 bis 0,00) | 39 % |
| wissensquelle | 0,01 ± 0,00 | 0,20 (0,19 bis 0,21) | −0,00 (−0,00 bis 0,00) | 63 % |
| perspektiven | 0,01 ± 0,00 | 0,13 (0,12 bis 0,14) | 0,00 (−0,00 bis 0,00) | 18 % |
| begleitziel | 0,01 ± 0,00 | 0,11 (0,10 bis 0,12) | −0,00 (−0,01 bis −0,00) | 19 % |
| entdeckbarkeit | 0,01 ± 0,00 | 0,10 (0,10 bis 0,11) | −0,00 (−0,00 bis 0,00) | 21 % |
| loesungsweg | 0,01 ± 0,00 | 0,10 (0,10 bis 0,11) | 0,00 (−0,00 bis 0,00) | 21 % |
| spielform | 0,01 ± 0,00 | 0,08 (0,07 bis 0,09) | −0,00 (−0,00 bis 0,00) | 59 % |
| stoffumfang | 0,01 ± 0,00 | 0,05 (0,05 bis 0,06) | 0,00 (0,00 bis 0,00) | 96 % |
| bewegungsmuster | 0,01 ± 0,00 | 0,15 (0,14 bis 0,16) | −0,00 (−0,00 bis −0,00) | 11 % |
| diskurs | 0,01 ± 0,00 | 0,12 (0,11 bis 0,13) | −0,00 (−0,00 bis 0,00) | 37 % |
| kreativitaet | 0,01 ± 0,00 | 0,13 (0,12 bis 0,14) | 0,00 (−0,00 bis 0,00) | 28 % |
| rueckmeldung | 0,01 ± 0,00 | 0,09 (0,08 bis 0,10) | 0,00 (−0,00 bis 0,00) | 12 % |
| stundenfunktion | 0,01 ± 0,00 | 0,07 (0,06 bis 0,07) | −0,00 (−0,00 bis 0,00) | 100 % |
| abhaengigkeit | 0,01 ± 0,00 | 0,07 (0,06 bis 0,08) | 0,00 (−0,00 bis 0,00) | 15 % |
| zusammenarbeit | 0,01 ± 0,00 | 0,10 (0,09 bis 0,11) | −0,00 (−0,00 bis 0,00) | 73 % |
| beurteilung | 0,01 ± 0,00 | 0,07 (0,06 bis 0,07) | −0,00 (−0,00 bis −0,00) | 10 % |
| entscheidungsrecht | 0,01 ± 0,00 | 0,07 (0,06 bis 0,08) | −0,00 (−0,00 bis 0,00) | 52 % |
| transfer | 0,01 ± 0,00 | 0,06 (0,06 bis 0,07) | 0,00 (−0,00 bis 0,00) | 23 % |
| zerlegbarkeit | 0,01 ± 0,00 | 0,07 (0,06 bis 0,08) | −0,00 (−0,00 bis 0,00) | 20 % |
| zusammenfuehrung | 0,01 ± 0,00 | 0,08 (0,07 bis 0,09) | −0,00 (−0,00 bis 0,00) | 19 % |
| aktivierung | 0,00 ± 0,00 | 0,04 (0,03 bis 0,04) | −0,00 (−0,00 bis 0,00) | 29 % |
| input | 0,00 ± 0,00 | 0,05 (0,04 bis 0,05) | −0,00 (−0,00 bis 0,00) | 20 % |
| reflexion | 0,00 ± 0,00 | 0,05 (0,05 bis 0,06) | −0,00 (−0,00 bis 0,00) | 14 % |
| rolle | 0,00 ± 0,00 | 0,06 (0,05 bis 0,06) | −0,00 (−0,00 bis 0,00) | 7 % |
| gruppenbildung | 0,00 ± 0,00 | 0,04 (0,03 bis 0,04) | −0,00 (−0,00 bis 0,00) | 12 % |
| regelung | 0,00 ± 0,00 | 0,05 (0,05 bis 0,06) | −0,00 (−0,00 bis 0,00) | 23 % |
| sicherung | 0,00 ± 0,00 | 0,05 (0,04 bis 0,06) | −0,00 (−0,00 bis 0,00) | 10 % |
| vorliebe | 0,00 ± 0,00 | 0,03 (0,03 bis 0,03) | −0,00 (−0,00 bis −0,00) | 3 % |
| informationsfluss | 0,00 ± 0,00 | 0,03 (0,02 bis 0,03) | −0,00 (−0,00 bis −0,00) | 15 % |
| rueckmeldeform | 0,00 ± 0,00 | 0,03 (0,02 bis 0,03) | −0,00 (−0,00 bis 0,00) | 3 % |
| heterogenitaet | −0,00 ± 0,00 | 0,00 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | 1 % |
| lernstandskenntnis | −0,00 ± 0,00 | 0,00 (0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 0 % |
| unterschied | −0,00 ± 0,00 | 0,01 (0,01 bis 0,01) | −0,00 (−0,00 bis −0,00) | 1 % |
| unterstuetzung | 0,00 ± 0,00 | 0,04 (0,04 bis 0,05) | −0,00 (−0,00 bis −0,00) | 6 % |
| vorlauf | −0,00 ± 0,00 | 0,00 (0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 100 % |
| zielstruktur | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 0 % |
| differenzierungsart | −0,00 ± 0,00 | 0,01 (0,01 bis 0,02) | −0,00 (−0,00 bis −0,00) | 5 % |
| zuweisung | −0,00 ± 0,00 | 0,00 (0,00 bis 0,00) | −0,00 (−0,00 bis −0,00) | 2 % |

84 der 87 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| Phase (Funktion und Stelle) | 55,11 | 97 % |
| weitere Merkmale | 0,87 | 2 % |
| Kern der Stunde (7) | 0,24 | 0 % |
| Rahmen | 0,20 | 0 % |
| Kette | 0,17 | 0 % |
| Ziel (2) | 0,09 | 0 % |
| Ansatz (gelesen) | 0,06 | 0 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 8): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| rueckmeldeform | 3 % | 0,03 (0,02 bis 0,03) | −0,00 (−0,00 bis 0,00) | ja |
| vorliebe | 3 % | 0,03 (0,03 bis 0,03) | −0,00 (−0,00 bis −0,00) | ja |
| differenzierungsart | 5 % | 0,01 (0,01 bis 0,02) | −0,00 (−0,00 bis −0,00) | ja |
| unterschied | 1 % | 0,01 (0,01 bis 0,01) | −0,00 (−0,00 bis −0,00) | ja |
| heterogenitaet | 1 % | 0,00 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | nein |
| lernstandskenntnis | 0 % | 0,00 (0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| zielstruktur | 0 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| zuweisung | 2 % | 0,00 (0,00 bis 0,00) | −0,00 (−0,00 bis −0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 9897fa0c0804be31261d83ca273cfdb493fc27a5916e01c72c27742c6dbabb57, python 3.14.7, numpy 2.5.4.

#### Sozialform der Phase, künstliche Abläufe (je Phase)

270767 Fälle, 87 Merkmale, 6 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **34,80 (34,64 bis 34,98) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Merkmale der Stunde | 7,72 (7,60 bis 7,80) | 27,08 (26,92 bis 27,26) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| phasenfunktion | 25,01 ± 0,01 | 27,13 (26,92 bis 27,33) | 23,18 (23,05 bis 23,36) | 93 % |
| phasenstelle | 2,12 ± 0,00 | 4,00 (3,93 bis 4,07) | 0,32 (0,31 bis 0,35) | 100 % |
| sozialform | 1,80 ± 0,08 | 5,57 (5,46 bis 5,65) | 0,97 (0,93 bis 0,99) | 100 % |
| kette | 0,39 ± 0,05 | 2,71 (2,65 bis 2,76) | 0,10 (0,08 bis 0,11) | 100 % |
| bildungsstufe | 0,34 ± 0,04 | 2,61 (2,52 bis 2,69) | 0,05 (0,04 bis 0,06) | 90 % |
| planungsprofil | 0,30 ± 0,04 | 2,41 (2,32 bis 2,47) | 0,00 (0,00 bis 0,00) | 90 % |
| wer-mit-wem | 0,28 ± 0,03 | 1,96 (1,90 bis 2,02) | 0,01 (0,01 bis 0,02) | 79 % |
| ansatz | 0,25 ± 0,03 | 1,47 (1,43 bis 1,51) | 0,02 (0,01 bis 0,02) | 68 % |
| lernwegorganisation | 0,25 ± 0,03 | 1,89 (1,84 bis 1,94) | 0,01 (0,00 bis 0,01) | 63 % |
| informationsverteilung | 0,21 ± 0,02 | 1,28 (1,23 bis 1,32) | 0,00 (−0,00 bis 0,00) | 57 % |
| ergebnistraeger | 0,20 ± 0,02 | 1,24 (1,20 bis 1,30) | 0,02 (0,02 bis 0,03) | 39 % |
| hauptarbeitsform | 0,18 ± 0,03 | 1,48 (1,44 bis 1,53) | 0,01 (0,00 bis 0,02) | 100 % |
| bewegungsmuster | 0,18 ± 0,02 | 1,46 (1,40 bis 1,49) | 0,03 (0,03 bis 0,04) | 11 % |
| fach | 0,18 ± 0,03 | 1,56 (1,52 bis 1,61) | 0,01 (0,00 bis 0,02) | 100 % |
| facharbeitsweise | 0,14 ± 0,03 | 1,75 (1,70 bis 1,79) | 0,01 (0,00 bis 0,01) | 92 % |
| arbeitsgegenstand | 0,12 ± 0,03 | 1,81 (1,76 bis 1,86) | −0,00 (−0,01 bis 0,00) | 100 % |
| ausdruck | 0,12 ± 0,02 | 1,04 (0,99 bis 1,07) | 0,01 (0,00 bis 0,01) | 75 % |
| handlung | 0,10 ± 0,01 | 1,63 (1,58 bis 1,68) | 0,01 (0,00 bis 0,02) | 100 % |
| aktivitaet | 0,09 ± 0,02 | 0,72 (0,69 bis 0,77) | 0,00 (−0,00 bis 0,00) | 67 % |
| zielart | 0,09 ± 0,02 | 1,85 (1,81 bis 1,90) | −0,00 (−0,01 bis 0,00) | 100 % |
| fachbereich | 0,09 ± 0,02 | 1,06 (1,02 bis 1,10) | 0,00 (−0,00 bis 0,00) | 78 % |
| begleitziel | 0,09 ± 0,02 | 0,90 (0,86 bis 0,94) | 0,00 (−0,00 bis 0,01) | 19 % |
| abhaengigkeit | 0,08 ± 0,01 | 0,51 (0,49 bis 0,54) | 0,00 (−0,00 bis 0,00) | 15 % |
| produktart | 0,08 ± 0,01 | 0,91 (0,87 bis 0,95) | 0,00 (−0,00 bis 0,01) | 66 % |
| verfahren | 0,08 ± 0,02 | 0,73 (0,69 bis 0,76) | 0,00 (−0,00 bis 0,01) | 56 % |
| gruppenbildung | 0,07 ± 0,01 | 0,50 (0,46 bis 0,53) | 0,00 (−0,00 bis 0,01) | 12 % |
| lernendenrolle | 0,07 ± 0,01 | 0,72 (0,68 bis 0,75) | 0,00 (−0,00 bis 0,01) | 18 % |
| wissensart | 0,07 ± 0,02 | 0,89 (0,85 bis 0,93) | −0,00 (−0,00 bis 0,00) | 81 % |
| problemstruktur | 0,07 ± 0,02 | 0,88 (0,83 bis 0,92) | 0,00 (−0,00 bis 0,00) | 61 % |
| zerlegbarkeit | 0,07 ± 0,01 | 0,58 (0,55 bis 0,61) | 0,00 (0,00 bis 0,01) | 20 % |
| material | 0,07 ± 0,01 | 0,84 (0,79 bis 0,88) | 0,00 (−0,00 bis 0,01) | 67 % |
| sprachanforderung | 0,07 ± 0,01 | 0,78 (0,74 bis 0,82) | 0,00 (−0,00 bis 0,01) | 64 % |
| kompetenzbereich | 0,07 ± 0,02 | 1,13 (1,09 bis 1,18) | −0,00 (−0,00 bis 0,00) | 89 % |
| zusammenarbeit | 0,07 ± 0,01 | 0,79 (0,75 bis 0,82) | 0,00 (−0,00 bis 0,00) | 73 % |
| repraesentation | 0,06 ± 0,01 | 0,60 (0,57 bis 0,63) | −0,00 (−0,00 bis 0,00) | 100 % |
| ausgangspunkt | 0,06 ± 0,02 | 1,30 (1,25 bis 1,34) | −0,00 (−0,00 bis 0,00) | 100 % |
| erfahrungslernen | 0,06 ± 0,01 | 0,80 (0,76 bis 0,84) | 0,00 (−0,00 bis 0,00) | 45 % |
| spielform | 0,06 ± 0,01 | 0,41 (0,38 bis 0,43) | 0,00 (−0,00 bis 0,01) | 59 % |
| komplexitaet | 0,05 ± 0,01 | 0,80 (0,77 bis 0,84) | −0,00 (−0,00 bis 0,00) | 76 % |
| lernzielniveau | 0,05 ± 0,01 | 0,81 (0,77 bis 0,85) | −0,00 (−0,01 bis −0,00) | 99 % |
| uebung | 0,05 ± 0,01 | 0,54 (0,52 bis 0,57) | −0,00 (−0,00 bis 0,00) | 39 % |
| darstellungsform | 0,05 ± 0,01 | 0,39 (0,37 bis 0,42) | 0,00 (−0,00 bis 0,00) | 23 % |
| weltbezug | 0,05 ± 0,01 | 0,58 (0,56 bis 0,61) | 0,00 (0,00 bis 0,01) | 100 % |
| lernprozess | 0,05 ± 0,01 | 1,27 (1,22 bis 1,31) | −0,00 (−0,01 bis 0,00) | 75 % |
| praxis | 0,05 ± 0,01 | 0,60 (0,58 bis 0,62) | −0,00 (−0,00 bis 0,00) | 75 % |
| stundenprodukt | 0,04 ± 0,01 | 0,82 (0,79 bis 0,86) | 0,00 (−0,00 bis 0,01) | 100 % |
| zusammenfuehrung | 0,04 ± 0,01 | 0,39 (0,37 bis 0,41) | 0,00 (−0,00 bis 0,01) | 19 % |
| anforderungsbereich | 0,04 ± 0,01 | 0,90 (0,87 bis 0,95) | 0,00 (−0,00 bis 0,01) | 79 % |
| erkenntnisweg | 0,04 ± 0,01 | 0,76 (0,73 bis 0,80) | −0,00 (−0,01 bis 0,00) | 46 % |
| aufhaenger | 0,04 ± 0,01 | 0,84 (0,81 bis 0,88) | 0,00 (−0,00 bis 0,01) | 43 % |
| anlass | 0,04 ± 0,01 | 0,57 (0,55 bis 0,60) | 0,00 (−0,00 bis 0,01) | 93 % |
| anleitung | 0,04 ± 0,01 | 0,32 (0,31 bis 0,34) | 0,00 (−0,00 bis 0,00) | 99 % |
| vorwissen | 0,03 ± 0,01 | 0,25 (0,23 bis 0,27) | 0,00 (0,00 bis 0,01) | 39 % |
| anwendungsfeld | 0,03 ± 0,01 | 0,70 (0,67 bis 0,73) | −0,00 (−0,00 bis 0,00) | 72 % |
| rueckmeldung | 0,03 ± 0,01 | 0,30 (0,28 bis 0,32) | 0,00 (−0,00 bis 0,00) | 12 % |
| stoffumfang | 0,03 ± 0,01 | 0,26 (0,25 bis 0,28) | −0,00 (−0,00 bis −0,00) | 96 % |
| wissensquelle | 0,03 ± 0,01 | 0,44 (0,41 bis 0,47) | −0,00 (−0,00 bis 0,00) | 63 % |
| perspektiven | 0,03 ± 0,01 | 0,36 (0,34 bis 0,39) | 0,00 (−0,00 bis 0,00) | 18 % |
| vorliebe | 0,03 ± 0,01 | 0,27 (0,25 bis 0,30) | −0,00 (−0,00 bis 0,00) | 3 % |
| rolle | 0,03 ± 0,01 | 0,38 (0,35 bis 0,41) | 0,00 (−0,00 bis 0,00) | 7 % |
| strittigkeit | 0,02 ± 0,01 | 0,39 (0,36 bis 0,41) | −0,00 (−0,00 bis 0,00) | 53 % |
| problemfunktion | 0,02 ± 0,01 | 0,34 (0,31 bis 0,35) | −0,00 (−0,00 bis 0,00) | 39 % |
| beurteilung | 0,02 ± 0,00 | 0,27 (0,24 bis 0,29) | −0,00 (−0,00 bis 0,00) | 10 % |
| reihenfolge | 0,02 ± 0,00 | 0,11 (0,09 bis 0,13) | −0,00 (−0,00 bis 0,00) | 43 % |
| untersuchung | 0,02 ± 0,00 | 0,15 (0,14 bis 0,17) | 0,00 (−0,00 bis 0,00) | 54 % |
| differenzierungsart | 0,02 ± 0,00 | 0,15 (0,14 bis 0,17) | −0,00 (−0,00 bis 0,00) | 5 % |
| diskurs | 0,02 ± 0,00 | 0,22 (0,21 bis 0,24) | 0,00 (−0,00 bis 0,00) | 37 % |
| informationsfluss | 0,02 ± 0,00 | 0,19 (0,17 bis 0,21) | −0,00 (−0,00 bis 0,00) | 15 % |
| regelung | 0,02 ± 0,00 | 0,18 (0,16 bis 0,19) | 0,00 (−0,00 bis 0,00) | 23 % |
| reflexion | 0,01 ± 0,00 | 0,13 (0,12 bis 0,15) | 0,00 (−0,00 bis 0,00) | 14 % |
| sicherung | 0,01 ± 0,00 | 0,20 (0,19 bis 0,22) | −0,00 (−0,00 bis 0,00) | 10 % |
| stundenfunktion | 0,01 ± 0,00 | 0,15 (0,13 bis 0,16) | 0,00 (−0,00 bis 0,00) | 100 % |
| kreativitaet | 0,01 ± 0,00 | 0,22 (0,20 bis 0,24) | −0,00 (−0,00 bis 0,00) | 28 % |
| aktivierung | 0,01 ± 0,00 | 0,12 (0,10 bis 0,13) | −0,00 (−0,00 bis 0,00) | 29 % |
| entdeckbarkeit | 0,01 ± 0,00 | 0,14 (0,14 bis 0,16) | 0,00 (−0,00 bis 0,00) | 21 % |
| unterschied | 0,01 ± 0,00 | 0,11 (0,09 bis 0,12) | −0,00 (−0,00 bis 0,00) | 1 % |
| input | 0,01 ± 0,00 | 0,05 (0,05 bis 0,06) | 0,00 (−0,00 bis 0,00) | 20 % |
| entscheidungsrecht | 0,01 ± 0,00 | 0,07 (0,06 bis 0,08) | 0,00 (−0,00 bis 0,00) | 52 % |
| loesungsweg | 0,01 ± 0,00 | 0,13 (0,12 bis 0,15) | 0,00 (−0,00 bis 0,00) | 20 % |
| unterstuetzung | 0,01 ± 0,00 | 0,10 (0,09 bis 0,12) | 0,00 (−0,00 bis 0,00) | 6 % |
| zuweisung | 0,01 ± 0,00 | 0,06 (0,05 bis 0,07) | −0,00 (−0,00 bis 0,00) | 2 % |
| transfer | 0,01 ± 0,00 | 0,09 (0,08 bis 0,11) | 0,00 (−0,00 bis 0,00) | 23 % |
| heterogenitaet | 0,00 ± 0,00 | 0,01 (0,01 bis 0,02) | 0,00 (−0,00 bis 0,00) | 1 % |
| lernstandskenntnis | −0,00 ± 0,00 | 0,01 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | 0 % |
| rueckmeldeform | −0,00 ± 0,00 | 0,05 (0,04 bis 0,06) | −0,00 (−0,01 bis −0,00) | 3 % |
| vorlauf | −0,00 ± 0,00 | 0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 100 % |
| zielstruktur | 0,00 ± 0,00 | 0,00 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | 0 % |

70 der 87 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| Phase (Funktion und Stelle) | 27,13 | 78 % |
| weitere Merkmale | 3,71 | 11 % |
| Kern der Stunde (7) | 2,22 | 6 % |
| Rahmen | 0,91 | 3 % |
| Kette | 0,39 | 1 % |
| Ansatz (gelesen) | 0,25 | 1 % |
| Ziel (2) | 0,19 | 1 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 8): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| vorliebe | 3 % | 0,27 (0,25 bis 0,30) | −0,00 (−0,00 bis 0,00) | ja |
| differenzierungsart | 5 % | 0,15 (0,14 bis 0,17) | −0,00 (−0,00 bis 0,00) | ja |
| unterschied | 1 % | 0,11 (0,09 bis 0,12) | −0,00 (−0,00 bis 0,00) | ja |
| zuweisung | 2 % | 0,06 (0,05 bis 0,07) | −0,00 (−0,00 bis 0,00) | ja |
| rueckmeldeform | 3 % | 0,05 (0,04 bis 0,06) | −0,00 (−0,01 bis −0,00) | ja |
| heterogenitaet | 1 % | 0,01 (0,01 bis 0,02) | 0,00 (−0,00 bis 0,00) | ja |
| lernstandskenntnis | 0 % | 0,01 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | nein |
| zielstruktur | 0 % | 0,00 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 3dc566db7d8343bcc444d65b3d9eb4d358704ee037ac284702b2fb160b676abb, python 3.14.7, numpy 2.5.4.

#### Arbeitsform der Phase, künstliche Abläufe (je Phase)

266782 Fälle, 87 Merkmale, 13 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **31,87 (31,71 bis 32,04) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Merkmale der Stunde | 6,92 (6,78 bis 7,02) | 24,95 (24,80 bis 25,12) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| phasenfunktion | 23,47 ± 0,01 | 25,93 (25,79 bis 26,12) | 21,92 (21,77 bis 22,10) | 93 % |
| phasenstelle | 1,60 ± 0,00 | 3,05 (3,01 bis 3,10) | 0,17 (0,15 bis 0,18) | 100 % |
| hauptarbeitsform | 0,64 ± 0,08 | 3,89 (3,80 bis 3,98) | 0,08 (0,07 bis 0,08) | 100 % |
| kette | 0,59 ± 0,09 | 4,43 (4,33 bis 4,52) | 0,06 (0,05 bis 0,07) | 100 % |
| facharbeitsweise | 0,34 ± 0,06 | 3,52 (3,45 bis 3,59) | 0,03 (0,02 bis 0,03) | 92 % |
| fach | 0,30 ± 0,04 | 2,19 (2,14 bis 2,24) | 0,05 (0,05 bis 0,06) | 100 % |
| arbeitsgegenstand | 0,27 ± 0,06 | 3,31 (3,25 bis 3,37) | 0,01 (0,01 bis 0,01) | 100 % |
| handlung | 0,25 ± 0,04 | 3,36 (3,28 bis 3,42) | 0,03 (0,02 bis 0,04) | 100 % |
| ansatz | 0,22 ± 0,04 | 1,90 (1,86 bis 1,95) | 0,00 (−0,00 bis 0,01) | 68 % |
| ausdruck | 0,19 ± 0,04 | 1,86 (1,81 bis 1,90) | 0,01 (0,01 bis 0,02) | 75 % |
| zielart | 0,17 ± 0,03 | 2,70 (2,63 bis 2,76) | 0,00 (0,00 bis 0,01) | 100 % |
| produktart | 0,16 ± 0,03 | 2,00 (1,95 bis 2,04) | 0,01 (0,00 bis 0,01) | 66 % |
| wissensart | 0,15 ± 0,03 | 1,55 (1,50 bis 1,59) | −0,00 (−0,00 bis 0,00) | 81 % |
| bildungsstufe | 0,14 ± 0,02 | 1,49 (1,47 bis 1,53) | 0,02 (0,02 bis 0,02) | 90 % |
| material | 0,14 ± 0,02 | 1,47 (1,44 bis 1,50) | 0,01 (0,01 bis 0,02) | 67 % |
| fachbereich | 0,14 ± 0,03 | 1,66 (1,61 bis 1,71) | 0,00 (0,00 bis 0,01) | 78 % |
| sozialform | 0,13 ± 0,03 | 1,21 (1,19 bis 1,24) | 0,01 (0,01 bis 0,01) | 100 % |
| stundenprodukt | 0,12 ± 0,03 | 2,26 (2,22 bis 2,31) | 0,01 (0,00 bis 0,01) | 100 % |
| verfahren | 0,12 ± 0,02 | 1,11 (1,08 bis 1,14) | 0,00 (−0,00 bis 0,00) | 56 % |
| problemstruktur | 0,12 ± 0,03 | 1,44 (1,40 bis 1,47) | 0,00 (0,00 bis 0,00) | 61 % |
| repraesentation | 0,11 ± 0,02 | 1,13 (1,11 bis 1,15) | 0,01 (0,00 bis 0,01) | 100 % |
| kompetenzbereich | 0,11 ± 0,03 | 1,76 (1,71 bis 1,79) | 0,00 (−0,00 bis 0,00) | 89 % |
| planungsprofil | 0,11 ± 0,02 | 1,24 (1,21 bis 1,26) | −0,00 (−0,00 bis 0,00) | 90 % |
| sprachanforderung | 0,11 ± 0,03 | 1,33 (1,31 bis 1,37) | 0,00 (−0,00 bis 0,00) | 64 % |
| lernzielniveau | 0,10 ± 0,02 | 1,25 (1,22 bis 1,28) | 0,01 (0,00 bis 0,01) | 99 % |
| weltbezug | 0,10 ± 0,02 | 1,15 (1,12 bis 1,18) | 0,01 (0,01 bis 0,01) | 100 % |
| praxis | 0,09 ± 0,02 | 1,06 (1,03 bis 1,08) | 0,00 (0,00 bis 0,01) | 75 % |
| spielform | 0,09 ± 0,01 | 0,56 (0,53 bis 0,58) | 0,00 (0,00 bis 0,01) | 59 % |
| ausgangspunkt | 0,08 ± 0,03 | 1,68 (1,64 bis 1,71) | 0,00 (−0,00 bis 0,00) | 100 % |
| strittigkeit | 0,08 ± 0,02 | 0,94 (0,92 bis 0,98) | 0,00 (−0,00 bis 0,00) | 53 % |
| komplexitaet | 0,07 ± 0,01 | 1,00 (0,98 bis 1,03) | 0,00 (0,00 bis 0,01) | 76 % |
| lernprozess | 0,07 ± 0,02 | 1,78 (1,74 bis 1,81) | −0,00 (−0,00 bis 0,00) | 75 % |
| informationsverteilung | 0,06 ± 0,01 | 0,91 (0,89 bis 0,93) | −0,00 (−0,00 bis 0,00) | 57 % |
| anforderungsbereich | 0,06 ± 0,02 | 1,24 (1,20 bis 1,27) | 0,00 (0,00 bis 0,01) | 79 % |
| darstellungsform | 0,06 ± 0,01 | 0,59 (0,57 bis 0,61) | 0,00 (−0,00 bis 0,01) | 23 % |
| reihenfolge | 0,06 ± 0,01 | 0,49 (0,47 bis 0,51) | 0,00 (−0,00 bis 0,00) | 43 % |
| aktivitaet | 0,06 ± 0,01 | 0,65 (0,64 bis 0,67) | −0,00 (−0,00 bis 0,00) | 67 % |
| bewegungsmuster | 0,06 ± 0,01 | 0,86 (0,83 bis 0,89) | 0,00 (−0,00 bis 0,00) | 11 % |
| erfahrungslernen | 0,06 ± 0,01 | 0,84 (0,82 bis 0,86) | 0,00 (−0,00 bis 0,00) | 45 % |
| erkenntnisweg | 0,06 ± 0,01 | 0,91 (0,89 bis 0,93) | −0,00 (−0,00 bis 0,00) | 46 % |
| wissensquelle | 0,06 ± 0,01 | 0,91 (0,88 bis 0,93) | 0,00 (−0,00 bis 0,00) | 63 % |
| anleitung | 0,05 ± 0,01 | 0,57 (0,55 bis 0,59) | 0,00 (−0,00 bis 0,00) | 99 % |
| wer-mit-wem | 0,05 ± 0,01 | 0,64 (0,62 bis 0,66) | −0,00 (−0,00 bis 0,00) | 79 % |
| anlass | 0,05 ± 0,01 | 0,71 (0,70 bis 0,73) | 0,00 (−0,00 bis 0,00) | 93 % |
| uebung | 0,05 ± 0,01 | 0,65 (0,63 bis 0,68) | 0,00 (−0,00 bis 0,00) | 39 % |
| perspektiven | 0,05 ± 0,01 | 0,59 (0,57 bis 0,62) | 0,00 (−0,00 bis 0,00) | 18 % |
| lernendenrolle | 0,04 ± 0,01 | 0,56 (0,54 bis 0,59) | 0,00 (−0,00 bis 0,00) | 18 % |
| begleitziel | 0,04 ± 0,01 | 0,58 (0,56 bis 0,61) | 0,00 (−0,00 bis 0,00) | 19 % |
| anwendungsfeld | 0,04 ± 0,01 | 0,88 (0,86 bis 0,91) | 0,00 (−0,00 bis 0,00) | 72 % |
| untersuchung | 0,04 ± 0,01 | 0,31 (0,29 bis 0,32) | 0,00 (−0,00 bis 0,00) | 54 % |
| vorliebe | 0,04 ± 0,01 | 0,32 (0,30 bis 0,33) | 0,00 (0,00 bis 0,01) | 3 % |
| kreativitaet | 0,04 ± 0,01 | 0,64 (0,61 bis 0,66) | −0,00 (−0,00 bis 0,00) | 28 % |
| vorwissen | 0,04 ± 0,01 | 0,32 (0,30 bis 0,34) | 0,00 (−0,00 bis 0,00) | 39 % |
| lernwegorganisation | 0,03 ± 0,01 | 0,55 (0,54 bis 0,57) | −0,00 (−0,00 bis 0,00) | 63 % |
| diskurs | 0,03 ± 0,01 | 0,45 (0,43 bis 0,47) | −0,00 (−0,00 bis 0,00) | 37 % |
| rueckmeldung | 0,03 ± 0,00 | 0,23 (0,21 bis 0,24) | 0,00 (0,00 bis 0,01) | 12 % |
| entdeckbarkeit | 0,03 ± 0,01 | 0,33 (0,32 bis 0,34) | 0,00 (−0,00 bis 0,00) | 21 % |
| aufhaenger | 0,03 ± 0,01 | 0,58 (0,56 bis 0,60) | 0,00 (0,00 bis 0,01) | 43 % |
| ergebnistraeger | 0,03 ± 0,01 | 0,31 (0,30 bis 0,32) | 0,00 (0,00 bis 0,00) | 39 % |
| zerlegbarkeit | 0,03 ± 0,01 | 0,35 (0,33 bis 0,37) | 0,00 (0,00 bis 0,00) | 20 % |
| zusammenarbeit | 0,02 ± 0,01 | 0,52 (0,50 bis 0,54) | −0,00 (−0,00 bis 0,00) | 73 % |
| zusammenfuehrung | 0,02 ± 0,00 | 0,29 (0,27 bis 0,31) | 0,00 (−0,00 bis 0,00) | 19 % |
| problemfunktion | 0,02 ± 0,01 | 0,37 (0,36 bis 0,38) | −0,00 (−0,00 bis 0,00) | 39 % |
| abhaengigkeit | 0,02 ± 0,00 | 0,26 (0,25 bis 0,27) | −0,00 (−0,00 bis 0,00) | 15 % |
| stoffumfang | 0,02 ± 0,00 | 0,20 (0,20 bis 0,21) | −0,00 (−0,00 bis 0,00) | 96 % |
| beurteilung | 0,02 ± 0,00 | 0,19 (0,18 bis 0,21) | 0,00 (−0,00 bis 0,00) | 10 % |
| entscheidungsrecht | 0,02 ± 0,01 | 0,39 (0,37 bis 0,41) | −0,00 (−0,00 bis −0,00) | 52 % |
| aktivierung | 0,01 ± 0,00 | 0,16 (0,15 bis 0,17) | −0,00 (−0,00 bis 0,00) | 29 % |
| reflexion | 0,01 ± 0,00 | 0,14 (0,13 bis 0,15) | 0,00 (−0,00 bis 0,00) | 14 % |
| rolle | 0,01 ± 0,00 | 0,22 (0,21 bis 0,23) | −0,00 (−0,00 bis 0,00) | 7 % |
| gruppenbildung | 0,01 ± 0,00 | 0,15 (0,14 bis 0,16) | −0,00 (−0,00 bis 0,00) | 12 % |
| informationsfluss | 0,01 ± 0,00 | 0,16 (0,15 bis 0,17) | −0,00 (−0,00 bis 0,00) | 15 % |
| input | 0,01 ± 0,00 | 0,14 (0,13 bis 0,15) | −0,00 (−0,00 bis 0,00) | 20 % |
| transfer | 0,01 ± 0,00 | 0,26 (0,24 bis 0,28) | 0,00 (−0,00 bis 0,00) | 23 % |
| regelung | 0,01 ± 0,00 | 0,14 (0,13 bis 0,15) | −0,00 (−0,00 bis 0,00) | 23 % |
| loesungsweg | 0,01 ± 0,00 | 0,25 (0,24 bis 0,27) | −0,00 (−0,00 bis −0,00) | 20 % |
| sicherung | 0,01 ± 0,00 | 0,17 (0,16 bis 0,19) | −0,00 (−0,00 bis −0,00) | 10 % |
| differenzierungsart | 0,01 ± 0,00 | 0,08 (0,07 bis 0,09) | 0,00 (−0,00 bis 0,00) | 5 % |
| stundenfunktion | 0,01 ± 0,00 | 0,07 (0,07 bis 0,08) | 0,00 (−0,00 bis 0,00) | 100 % |
| unterschied | 0,01 ± 0,00 | 0,07 (0,06 bis 0,07) | 0,00 (−0,00 bis 0,00) | 1 % |
| unterstuetzung | 0,01 ± 0,00 | 0,10 (0,09 bis 0,12) | 0,00 (−0,00 bis 0,00) | 6 % |
| rueckmeldeform | 0,00 ± 0,00 | 0,04 (0,04 bis 0,05) | −0,00 (−0,00 bis 0,00) | 3 % |
| heterogenitaet | 0,00 ± 0,00 | 0,02 (0,02 bis 0,02) | −0,00 (−0,00 bis 0,00) | 1 % |
| lernstandskenntnis | 0,00 ± 0,00 | 0,02 (0,02 bis 0,02) | −0,00 (−0,00 bis 0,00) | 0 % |
| vorlauf | −0,00 ± 0,00 | 0,00 (0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 100 % |
| zielstruktur | −0,00 ± 0,00 | 0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 0 % |
| zuweisung | −0,00 ± 0,00 | 0,01 (0,01 bis 0,01) | −0,00 (−0,00 bis 0,00) | 2 % |

61 der 87 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| Phase (Funktion und Stelle) | 25,07 | 79 % |
| weitere Merkmale | 3,64 | 11 % |
| Kern der Stunde (7) | 1,26 | 4 % |
| Rahmen | 0,69 | 2 % |
| Kette | 0,59 | 2 % |
| Ziel (2) | 0,41 | 1 % |
| Ansatz (gelesen) | 0,22 | 1 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 8): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| vorliebe | 3 % | 0,32 (0,30 bis 0,33) | 0,00 (0,00 bis 0,01) | ja |
| differenzierungsart | 5 % | 0,08 (0,07 bis 0,09) | 0,00 (−0,00 bis 0,00) | ja |
| unterschied | 1 % | 0,07 (0,06 bis 0,07) | 0,00 (−0,00 bis 0,00) | ja |
| rueckmeldeform | 3 % | 0,04 (0,04 bis 0,05) | −0,00 (−0,00 bis 0,00) | ja |
| heterogenitaet | 1 % | 0,02 (0,02 bis 0,02) | −0,00 (−0,00 bis 0,00) | ja |
| lernstandskenntnis | 0 % | 0,02 (0,02 bis 0,02) | −0,00 (−0,00 bis 0,00) | ja |
| zuweisung | 2 % | 0,01 (0,01 bis 0,01) | −0,00 (−0,00 bis 0,00) | ja |
| zielstruktur | 0 % | 0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 7779a8893504969e4a700d211749ba4f378efe24c5f68596fe1f9e387cbec05d, python 3.14.7, numpy 2.5.4.

#### Materialart der Phase, künstliche Abläufe (je Phase)

274623 Fälle, 87 Merkmale, 28 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **20,58 (20,44 bis 20,77) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Merkmale der Stunde | 9,05 (8,94 bis 9,16) | 11,53 (11,42 bis 11,66) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| phasenfunktion | 10,19 ± 0,01 | 11,38 (11,27 bis 11,52) | 9,30 (9,19 bis 9,40) | 93 % |
| phasenstelle | 1,41 ± 0,00 | 2,37 (2,32 bis 2,42) | 0,56 (0,53 bis 0,59) | 100 % |
| fach | 0,60 ± 0,05 | 3,38 (3,33 bis 3,47) | 0,14 (0,13 bis 0,16) | 100 % |
| material | 0,54 ± 0,03 | 2,57 (2,52 bis 2,63) | 0,17 (0,16 bis 0,18) | 68 % |
| kette | 0,53 ± 0,08 | 4,02 (3,97 bis 4,09) | 0,08 (0,07 bis 0,08) | 100 % |
| bildungsstufe | 0,51 ± 0,05 | 3,29 (3,24 bis 3,33) | 0,10 (0,09 bis 0,11) | 90 % |
| repraesentation | 0,42 ± 0,03 | 2,16 (2,11 bis 2,21) | 0,12 (0,11 bis 0,13) | 100 % |
| arbeitsgegenstand | 0,40 ± 0,06 | 3,68 (3,64 bis 3,73) | 0,07 (0,06 bis 0,08) | 100 % |
| facharbeitsweise | 0,38 ± 0,05 | 3,46 (3,41 bis 3,54) | 0,06 (0,05 bis 0,06) | 92 % |
| ausdruck | 0,36 ± 0,05 | 2,67 (2,61 bis 2,71) | 0,04 (0,03 bis 0,04) | 75 % |
| hauptarbeitsform | 0,32 ± 0,05 | 2,40 (2,35 bis 2,46) | 0,02 (0,01 bis 0,03) | 100 % |
| planungsprofil | 0,32 ± 0,05 | 2,61 (2,58 bis 2,64) | 0,00 (−0,00 bis 0,00) | 90 % |
| handlung | 0,23 ± 0,03 | 3,29 (3,24 bis 3,36) | 0,03 (0,03 bis 0,04) | 100 % |
| fachbereich | 0,23 ± 0,03 | 2,01 (1,96 bis 2,07) | 0,02 (0,01 bis 0,02) | 78 % |
| zielart | 0,21 ± 0,04 | 3,19 (3,13 bis 3,24) | 0,01 (0,00 bis 0,01) | 100 % |
| wissensart | 0,19 ± 0,04 | 1,84 (1,79 bis 1,89) | 0,00 (0,00 bis 0,01) | 81 % |
| ansatz | 0,19 ± 0,03 | 1,37 (1,33 bis 1,41) | 0,01 (0,01 bis 0,02) | 68 % |
| sozialform | 0,18 ± 0,04 | 1,71 (1,67 bis 1,75) | 0,01 (0,01 bis 0,01) | 100 % |
| weltbezug | 0,17 ± 0,03 | 1,53 (1,49 bis 1,57) | 0,02 (0,02 bis 0,03) | 100 % |
| darstellungsform | 0,16 ± 0,02 | 0,94 (0,92 bis 0,97) | 0,02 (0,02 bis 0,03) | 23 % |
| produktart | 0,15 ± 0,03 | 1,93 (1,89 bis 1,97) | 0,00 (−0,00 bis 0,01) | 66 % |
| sprachanforderung | 0,15 ± 0,03 | 1,71 (1,67 bis 1,74) | 0,00 (−0,00 bis 0,00) | 64 % |
| problemstruktur | 0,15 ± 0,03 | 1,69 (1,64 bis 1,72) | 0,00 (0,00 bis 0,01) | 61 % |
| kompetenzbereich | 0,14 ± 0,03 | 1,97 (1,92 bis 2,02) | 0,01 (0,00 bis 0,01) | 89 % |
| praxis | 0,12 ± 0,02 | 1,11 (1,09 bis 1,13) | 0,02 (0,01 bis 0,02) | 75 % |
| verfahren | 0,12 ± 0,02 | 0,95 (0,92 bis 0,98) | 0,01 (0,00 bis 0,01) | 56 % |
| ausgangspunkt | 0,12 ± 0,03 | 1,83 (1,79 bis 1,86) | 0,01 (0,00 bis 0,01) | 100 % |
| lernzielniveau | 0,10 ± 0,02 | 1,23 (1,20 bis 1,27) | 0,00 (−0,00 bis 0,00) | 99 % |
| komplexitaet | 0,09 ± 0,02 | 1,33 (1,29 bis 1,35) | 0,00 (−0,00 bis 0,00) | 76 % |
| anforderungsbereich | 0,09 ± 0,02 | 1,61 (1,58 bis 1,65) | 0,01 (0,00 bis 0,01) | 79 % |
| problemfunktion | 0,09 ± 0,01 | 0,95 (0,93 bis 0,98) | 0,01 (0,01 bis 0,01) | 39 % |
| anwendungsfeld | 0,09 ± 0,01 | 1,20 (1,16 bis 1,24) | 0,01 (0,01 bis 0,01) | 72 % |
| bewegungsmuster | 0,07 ± 0,02 | 1,21 (1,17 bis 1,24) | 0,00 (−0,00 bis 0,01) | 11 % |
| stundenprodukt | 0,07 ± 0,02 | 1,64 (1,60 bis 1,68) | 0,00 (0,00 bis 0,01) | 100 % |
| begleitziel | 0,07 ± 0,01 | 0,95 (0,92 bis 0,97) | −0,00 (−0,01 bis 0,00) | 19 % |
| erfahrungslernen | 0,07 ± 0,02 | 0,93 (0,90 bis 0,95) | 0,00 (0,00 bis 0,01) | 45 % |
| strittigkeit | 0,07 ± 0,01 | 0,83 (0,81 bis 0,87) | 0,00 (0,00 bis 0,01) | 53 % |
| lernprozess | 0,07 ± 0,02 | 1,63 (1,60 bis 1,66) | −0,00 (−0,00 bis 0,00) | 75 % |
| wissensquelle | 0,07 ± 0,01 | 0,76 (0,73 bis 0,78) | 0,01 (0,01 bis 0,01) | 63 % |
| anlass | 0,07 ± 0,01 | 0,82 (0,79 bis 0,85) | 0,01 (0,01 bis 0,01) | 93 % |
| erkenntnisweg | 0,07 ± 0,01 | 0,94 (0,91 bis 0,97) | 0,00 (−0,00 bis 0,00) | 46 % |
| spielform | 0,06 ± 0,01 | 0,50 (0,48 bis 0,52) | 0,00 (−0,00 bis 0,00) | 59 % |
| vorwissen | 0,06 ± 0,01 | 0,46 (0,44 bis 0,49) | 0,01 (0,00 bis 0,01) | 39 % |
| wer-mit-wem | 0,06 ± 0,01 | 0,87 (0,83 bis 0,89) | −0,00 (−0,01 bis −0,00) | 79 % |
| untersuchung | 0,05 ± 0,01 | 0,33 (0,31 bis 0,35) | 0,00 (0,00 bis 0,01) | 54 % |
| informationsverteilung | 0,05 ± 0,01 | 0,73 (0,71 bis 0,74) | −0,00 (−0,00 bis 0,00) | 57 % |
| lernwegorganisation | 0,05 ± 0,01 | 0,83 (0,81 bis 0,85) | −0,00 (−0,00 bis 0,00) | 63 % |
| reihenfolge | 0,04 ± 0,01 | 0,38 (0,37 bis 0,40) | 0,00 (−0,00 bis 0,00) | 43 % |
| entdeckbarkeit | 0,04 ± 0,01 | 0,43 (0,41 bis 0,45) | 0,00 (0,00 bis 0,00) | 21 % |
| aktivitaet | 0,04 ± 0,01 | 0,46 (0,45 bis 0,48) | 0,00 (−0,00 bis 0,00) | 67 % |
| vorliebe | 0,04 ± 0,01 | 0,38 (0,36 bis 0,39) | 0,00 (−0,00 bis 0,01) | 3 % |
| ergebnistraeger | 0,04 ± 0,01 | 0,50 (0,48 bis 0,52) | 0,00 (0,00 bis 0,01) | 39 % |
| zusammenarbeit | 0,04 ± 0,01 | 0,77 (0,74 bis 0,80) | −0,00 (−0,00 bis 0,00) | 73 % |
| anleitung | 0,03 ± 0,01 | 0,34 (0,33 bis 0,36) | 0,00 (0,00 bis 0,01) | 99 % |
| stoffumfang | 0,03 ± 0,01 | 0,33 (0,31 bis 0,35) | 0,00 (−0,00 bis 0,00) | 96 % |
| uebung | 0,03 ± 0,01 | 0,40 (0,38 bis 0,41) | −0,00 (−0,00 bis −0,00) | 39 % |
| perspektiven | 0,03 ± 0,01 | 0,39 (0,37 bis 0,41) | 0,00 (−0,00 bis 0,00) | 18 % |
| lernendenrolle | 0,03 ± 0,01 | 0,39 (0,37 bis 0,41) | −0,00 (−0,00 bis 0,00) | 18 % |
| rueckmeldung | 0,02 ± 0,00 | 0,21 (0,20 bis 0,22) | 0,00 (−0,00 bis 0,00) | 12 % |
| aufhaenger | 0,02 ± 0,01 | 0,55 (0,53 bis 0,58) | −0,00 (−0,00 bis 0,00) | 43 % |
| diskurs | 0,02 ± 0,01 | 0,39 (0,37 bis 0,40) | −0,00 (−0,00 bis 0,00) | 37 % |
| input | 0,02 ± 0,00 | 0,19 (0,18 bis 0,20) | −0,00 (−0,00 bis 0,00) | 20 % |
| aktivierung | 0,02 ± 0,01 | 0,21 (0,19 bis 0,22) | −0,00 (−0,00 bis 0,00) | 29 % |
| gruppenbildung | 0,02 ± 0,01 | 0,27 (0,25 bis 0,28) | −0,01 (−0,01 bis −0,00) | 12 % |
| abhaengigkeit | 0,02 ± 0,00 | 0,23 (0,22 bis 0,24) | −0,00 (−0,00 bis −0,00) | 15 % |
| beurteilung | 0,02 ± 0,00 | 0,27 (0,25 bis 0,28) | −0,00 (−0,00 bis −0,00) | 10 % |
| kreativitaet | 0,01 ± 0,00 | 0,25 (0,24 bis 0,27) | −0,00 (−0,00 bis 0,00) | 28 % |
| zerlegbarkeit | 0,01 ± 0,00 | 0,20 (0,18 bis 0,21) | −0,00 (−0,00 bis 0,00) | 20 % |
| reflexion | 0,01 ± 0,00 | 0,18 (0,16 bis 0,20) | −0,00 (−0,00 bis 0,00) | 14 % |
| sicherung | 0,01 ± 0,00 | 0,18 (0,16 bis 0,19) | −0,00 (−0,00 bis −0,00) | 10 % |
| transfer | 0,01 ± 0,00 | 0,27 (0,25 bis 0,28) | −0,00 (−0,00 bis 0,00) | 23 % |
| rolle | 0,01 ± 0,00 | 0,23 (0,22 bis 0,25) | −0,00 (−0,00 bis 0,00) | 7 % |
| entscheidungsrecht | 0,01 ± 0,00 | 0,28 (0,26 bis 0,30) | −0,00 (−0,00 bis 0,00) | 52 % |
| regelung | 0,01 ± 0,00 | 0,22 (0,21 bis 0,24) | −0,00 (−0,00 bis 0,00) | 23 % |
| zusammenfuehrung | 0,01 ± 0,00 | 0,17 (0,16 bis 0,18) | −0,00 (−0,01 bis 0,00) | 19 % |
| stundenfunktion | 0,01 ± 0,00 | 0,13 (0,12 bis 0,15) | −0,00 (−0,00 bis 0,00) | 100 % |
| rueckmeldeform | 0,01 ± 0,00 | 0,06 (0,05 bis 0,07) | 0,00 (−0,00 bis 0,00) | 3 % |
| unterstuetzung | 0,01 ± 0,00 | 0,12 (0,10 bis 0,13) | −0,00 (−0,00 bis 0,00) | 6 % |
| differenzierungsart | 0,01 ± 0,00 | 0,08 (0,07 bis 0,09) | −0,00 (−0,00 bis 0,00) | 5 % |
| loesungsweg | 0,01 ± 0,00 | 0,13 (0,12 bis 0,14) | −0,00 (−0,00 bis −0,00) | 21 % |
| unterschied | 0,01 ± 0,00 | 0,09 (0,08 bis 0,10) | −0,00 (−0,00 bis 0,00) | 1 % |
| heterogenitaet | 0,00 ± 0,00 | 0,02 (0,02 bis 0,03) | −0,00 (−0,00 bis 0,00) | 1 % |
| informationsfluss | 0,00 ± 0,00 | 0,07 (0,06 bis 0,08) | −0,00 (−0,01 bis −0,00) | 15 % |
| lernstandskenntnis | 0,00 ± 0,00 | 0,01 (0,01 bis 0,02) | −0,00 (−0,00 bis 0,00) | 0 % |
| vorlauf | −0,00 ± 0,00 | 0,00 (0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 100 % |
| zielstruktur | −0,00 ± 0,00 | 0,00 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | 0 % |
| zuweisung | −0,00 ± 0,00 | 0,02 (0,02 bis 0,03) | −0,00 (−0,00 bis 0,00) | 2 % |

59 der 87 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| Phase (Funktion und Stelle) | 11,60 | 56 % |
| weitere Merkmale | 5,07 | 25 % |
| Rahmen | 1,65 | 8 % |
| Kern der Stunde (7) | 1,09 | 5 % |
| Kette | 0,53 | 3 % |
| Ziel (2) | 0,44 | 2 % |
| Ansatz (gelesen) | 0,19 | 1 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 8): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| vorliebe | 3 % | 0,38 (0,36 bis 0,39) | 0,00 (−0,00 bis 0,01) | ja |
| unterschied | 1 % | 0,09 (0,08 bis 0,10) | −0,00 (−0,00 bis 0,00) | ja |
| differenzierungsart | 5 % | 0,08 (0,07 bis 0,09) | −0,00 (−0,00 bis 0,00) | ja |
| rueckmeldeform | 3 % | 0,06 (0,05 bis 0,07) | 0,00 (−0,00 bis 0,00) | ja |
| heterogenitaet | 1 % | 0,02 (0,02 bis 0,03) | −0,00 (−0,00 bis 0,00) | ja |
| zuweisung | 2 % | 0,02 (0,02 bis 0,03) | −0,00 (−0,00 bis 0,00) | ja |
| lernstandskenntnis | 0 % | 0,01 (0,01 bis 0,02) | −0,00 (−0,00 bis 0,00) | ja |
| zielstruktur | 0 % | 0,00 (0,00 bis 0,01) | −0,00 (−0,00 bis 0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 3c5229e1eac57fc21c58982452a45117eb76450f1fdd892c37c0a1c211cf0701, python 3.14.7, numpy 2.5.4.

#### Lernfunktion des Beitrags, echte Stunden (WLO)

1675 Fälle, 107 Merkmale, 9 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **35,26 (31,93 bis 37,64) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Kern 9 | 32,40 (29,36 bis 35,62) | 2,86 (0,89 bis 5,23) |
| Kern 9 und Ansatz | 33,17 (30,17 bis 36,20) | 2,09 (0,50 bis 4,64) |
| Kern 9, Ansatz und Rahmen | 32,44 (29,75 bis 35,93) | 2,83 (0,72 bis 5,37) |
| Kern 9, Ansatz, Rahmen und Kette | 33,59 (30,67 bis 36,36) | 1,67 (−0,36 bis 3,86) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| stundenfunktion | 3,10 ± 0,15 | 11,21 (9,26 bis 12,94) | 1,69 (1,06 bis 2,25) | 100 % |
| zielart | 2,35 ± 0,38 | 17,69 (15,56 bis 20,54) | 0,30 (0,10 bis 0,47) | 100 % |
| kette | 2,20 ± 0,26 | 21,25 (18,38 bis 23,82) | 0,51 (0,24 bis 0,73) | 100 % |
| lernprozess | 1,92 ± 0,27 | 16,32 (14,54 bis 18,71) | 0,26 (0,03 bis 0,40) | 100 % |
| ausgangspunkt | 1,67 ± 0,20 | 17,84 (15,27 bis 20,54) | 0,32 (0,09 bis 0,63) | 100 % |
| handlung | 1,63 ± 0,28 | 14,50 (12,47 bis 16,50) | 0,21 (−0,01 bis 0,42) | 100 % |
| hauptarbeitsform | 1,44 ± 0,26 | 16,92 (15,08 bis 18,95) | 0,11 (−0,05 bis 0,32) | 100 % |
| arbeitsgegenstand | 1,34 ± 0,25 | 15,38 (12,72 bis 18,45) | 0,10 (−0,06 bis 0,30) | 100 % |
| ansatz | 1,16 ± 0,18 | 13,04 (11,03 bis 15,38) | 0,20 (−0,09 bis 0,41) | 77 % |
| aufhaenger | 0,98 ± 0,08 | 6,73 (5,15 bis 8,16) | 0,39 (0,10 bis 0,75) | 80 % |
| erkenntnisweg | 0,92 ± 0,14 | 8,86 (7,05 bis 11,51) | 0,11 (−0,08 bis 0,31) | 61 % |
| anlass | 0,90 ± 0,13 | 6,66 (5,44 bis 7,98) | 0,05 (−0,17 bis 0,31) | 91 % |
| reihenfolge | 0,82 ± 0,10 | 6,37 (4,70 bis 8,16) | 0,15 (−0,04 bis 0,40) | 34 % |
| strittigkeit | 0,78 ± 0,14 | 6,05 (4,54 bis 7,32) | 0,08 (−0,10 bis 0,28) | 78 % |
| wissensart | 0,77 ± 0,14 | 8,71 (7,10 bis 10,58) | 0,02 (−0,11 bis 0,18) | 98 % |
| informationsverteilung | 0,69 ± 0,09 | 3,78 (2,73 bis 4,92) | 0,10 (−0,10 bis 0,31) | 94 % |
| facharbeitsweise | 0,66 ± 0,17 | 10,69 (8,94 bis 12,69) | −0,05 (−0,20 bis 0,22) | 97 % |
| anforderungsbereich | 0,61 ± 0,08 | 5,64 (4,75 bis 6,60) | 0,14 (−0,05 bis 0,44) | 95 % |
| uebung | 0,58 ± 0,11 | 6,22 (4,84 bis 7,68) | 0,02 (−0,17 bis 0,21) | 51 % |
| lernzielniveau | 0,55 ± 0,14 | 7,50 (6,36 bis 9,06) | 0,08 (−0,15 bis 0,33) | 98 % |
| wissensquelle | 0,50 ± 0,10 | 5,05 (4,03 bis 6,27) | 0,02 (−0,17 bis 0,25) | 85 % |
| input | 0,47 ± 0,08 | 4,67 (3,69 bis 5,81) | −0,03 (−0,20 bis 0,19) | 56 % |
| fachbereich | 0,46 ± 0,09 | 5,28 (3,97 bis 7,10) | 0,12 (−0,11 bis 0,35) | 100 % |
| wer-mit-wem | 0,43 ± 0,08 | 4,01 (2,94 bis 5,39) | 0,08 (−0,02 bis 0,24) | 65 % |
| praxis | 0,42 ± 0,10 | 4,37 (3,46 bis 5,47) | −0,09 (−0,24 bis 0,08) | 95 % |
| entdeckbarkeit | 0,40 ± 0,04 | 3,69 (3,07 bis 4,64) | 0,09 (−0,07 bis 0,36) | 59 % |
| komplexitaet | 0,39 ± 0,07 | 3,91 (2,79 bis 5,03) | 0,03 (−0,10 bis 0,16) | 91 % |
| aktivitaet | 0,38 ± 0,09 | 4,75 (3,87 bis 6,25) | 0,02 (−0,17 bis 0,21) | 95 % |
| interaktion | 0,37 ± 0,09 | 3,82 (2,54 bis 5,02) | −0,04 (−0,12 bis 0,06) | 82 % |
| problemfunktion | 0,36 ± 0,06 | 3,22 (2,41 bis 4,31) | 0,03 (−0,06 bis 0,16) | 22 % |
| aktivierung | 0,35 ± 0,03 | 1,39 (0,81 bis 2,11) | 0,08 (−0,15 bis 0,31) | 42 % |
| perspektiven | 0,32 ± 0,07 | 3,63 (2,69 bis 5,11) | 0,08 (−0,07 bis 0,23) | 48 % |
| sozialform | 0,31 ± 0,05 | 3,24 (2,33 bis 4,37) | 0,09 (−0,06 bis 0,30) | 100 % |
| verfahren | 0,31 ± 0,09 | 5,25 (4,22 bis 6,83) | −0,09 (−0,24 bis 0,07) | 99 % |
| kompetenzbereich | 0,31 ± 0,12 | 6,11 (4,85 bis 7,63) | −0,10 (−0,23 bis 0,01) | 97 % |
| material | 0,30 ± 0,09 | 5,43 (4,07 bis 6,75) | 0,00 (−0,18 bis 0,19) | 89 % |
| sprachanforderung | 0,29 ± 0,04 | 2,61 (1,90 bis 3,50) | 0,17 (−0,14 bis 0,50) | 68 % |
| erfahrungslernen | 0,29 ± 0,07 | 4,93 (3,75 bis 6,19) | −0,05 (−0,24 bis 0,10) | 73 % |
| stoffumfang | 0,27 ± 0,02 | 0,73 (0,03 bis 1,62) | 0,12 (−0,11 bis 0,47) | 99 % |
| stundenprodukt | 0,27 ± 0,08 | 5,11 (4,21 bis 6,28) | 0,02 (−0,07 bis 0,19) | 100 % |
| spielform | 0,26 ± 0,06 | 3,96 (2,81 bis 5,30) | 0,06 (−0,14 bis 0,34) | 68 % |
| kreativitaet | 0,26 ± 0,05 | 3,67 (2,41 bis 4,75) | 0,03 (−0,18 bis 0,20) | 63 % |
| lernendenrolle | 0,23 ± 0,04 | 3,29 (2,03 bis 4,49) | 0,02 (−0,14 bis 0,23) | 64 % |
| beteiligung | 0,22 ± 0,04 | 2,19 (0,90 bis 3,10) | 0,04 (−0,09 bis 0,23) | 54 % |
| produktart | 0,22 ± 0,08 | 4,39 (3,33 bis 5,83) | 0,01 (−0,21 bis 0,21) | 78 % |
| zerlegbarkeit | 0,21 ± 0,03 | 1,37 (0,63 bis 2,31) | −0,00 (−0,16 bis 0,22) | 54 % |
| affektives-ziel | 0,19 ± 0,03 | 2,73 (1,78 bis 4,00) | 0,00 (−0,20 bis 0,23) | 31 % |
| loesungsweg | 0,19 ± 0,03 | 2,01 (1,19 bis 3,11) | −0,01 (−0,13 bis 0,13) | 18 % |
| untersuchung | 0,19 ± 0,03 | 2,04 (1,16 bis 2,92) | 0,05 (−0,13 bis 0,22) | 57 % |
| darstellungsform | 0,17 ± 0,04 | 2,39 (1,57 bis 3,25) | −0,00 (−0,13 bis 0,19) | 42 % |
| rolle | 0,17 ± 0,04 | 3,00 (2,14 bis 3,98) | −0,05 (−0,23 bis 0,14) | 79 % |
| transfer | 0,17 ± 0,05 | 3,09 (2,32 bis 4,19) | −0,05 (−0,17 bis 0,12) | 39 % |
| problemstruktur | 0,16 ± 0,06 | 3,87 (2,87 bis 5,16) | −0,02 (−0,16 bis 0,13) | 63 % |
| anleitung | 0,15 ± 0,05 | 2,47 (1,83 bis 3,14) | −0,00 (−0,06 bis 0,09) | 100 % |
| begleitziel | 0,15 ± 0,02 | 1,24 (0,60 bis 2,31) | 0,03 (−0,08 bis 0,16) | 19 % |
| rueckmeldeform | 0,15 ± 0,04 | 1,88 (1,17 bis 2,60) | 0,01 (−0,06 bis 0,08) | 16 % |
| beurteilung | 0,13 ± 0,01 | 0,44 (0,11 bis 0,98) | 0,06 (0,02 bis 0,11) | 3 % |
| arbeitsteilung | 0,13 ± 0,02 | 0,40 (−0,07 bis 0,97) | 0,03 (−0,12 bis 0,18) | 63 % |
| ausdruck | 0,11 ± 0,05 | 2,25 (1,10 bis 3,08) | −0,10 (−0,31 bis 0,11) | 86 % |
| weltbezug | 0,10 ± 0,02 | 1,02 (0,06 bis 2,38) | 0,07 (−0,16 bis 0,31) | 100 % |
| nachbereitung | 0,09 ± 0,00 | 0,19 (−0,02 bis 0,51) | 0,06 (−0,05 bis 0,23) | 6 % |
| phasenfolge | 0,09 ± 0,01 | 0,48 (−0,19 bis 0,93) | 0,08 (−0,16 bis 0,37) | 96 % |
| unterstuetzung | 0,08 ± 0,01 | 0,84 (0,38 bis 1,47) | 0,02 (−0,11 bis 0,21) | 22 % |
| diskurs | 0,07 ± 0,03 | 1,57 (0,92 bis 2,31) | −0,05 (−0,15 bis 0,11) | 66 % |
| lernwegorganisation | 0,07 ± 0,09 | 4,61 (3,55 bis 5,83) | −0,16 (−0,35 bis 0,03) | 76 % |
| differenzierungsart | 0,06 ± 0,02 | 0,47 (0,17 bis 0,92) | −0,02 (−0,10 bis 0,04) | 26 % |
| entscheidungsrecht | 0,05 ± 0,02 | 1,12 (0,64 bis 1,56) | −0,01 (−0,09 bis 0,09) | 40 % |
| informationsfluss | 0,05 ± 0,01 | 0,49 (0,05 bis 0,91) | 0,02 (−0,08 bis 0,17) | 28 % |
| sicherheit | 0,04 ± 0,00 | 0,14 (−0,03 bis 0,38) | 0,02 (−0,03 bis 0,07) | 5 % |
| lernstandskenntnis | 0,04 ± 0,00 | 0,14 (0,02 bis 0,36) | 0,02 (0,00 bis 0,04) | 0 % |
| reflexion | 0,04 ± 0,01 | 0,84 (0,31 bis 1,49) | 0,00 (−0,14 bis 0,12) | 26 % |
| repraesentation | 0,03 ± 0,03 | 1,31 (0,84 bis 2,09) | −0,03 (−0,20 bis 0,09) | 99 % |
| regelung | 0,03 ± 0,03 | 2,79 (1,68 bis 4,01) | −0,07 (−0,32 bis 0,20) | 64 % |
| abhaengigkeit | 0,03 ± 0,02 | 0,87 (0,29 bis 1,58) | −0,03 (−0,12 bis 0,10) | 71 % |
| selbststaendigkeit | 0,03 ± 0,00 | 0,10 (0,03 bis 0,30) | 0,01 (−0,03 bis 0,05) | 3 % |
| vorliebe | 0,03 ± 0,04 | 1,86 (1,13 bis 2,58) | −0,04 (−0,09 bis 0,03) | 15 % |
| vorlauf | 0,03 ± 0,00 | 0,15 (0,01 bis 0,43) | 0,01 (−0,00 bis 0,05) | 100 % |
| lernort | 0,02 ± 0,01 | 0,89 (0,17 bis 1,81) | 0,01 (−0,14 bis 0,17) | 46 % |
| unterschied | 0,02 ± 0,00 | 0,13 (0,02 bis 0,34) | 0,00 (−0,02 bis 0,02) | 3 % |
| rueckmeldung | 0,01 ± 0,02 | 0,86 (0,48 bis 1,39) | 0,00 (−0,09 bis 0,10) | 20 % |
| bewegungsmuster | 0,01 ± 0,01 | 0,59 (0,07 bis 1,28) | −0,06 (−0,24 bis 0,10) | 46 % |
| personal | 0,01 ± 0,00 | 0,04 (−0,00 bis 0,19) | 0,00 (−0,01 bis 0,03) | 1 % |
| ergebnistraeger | 0,00 ± 0,02 | 1,02 (0,31 bis 1,92) | −0,04 (−0,17 bis 0,06) | 59 % |
| zielstruktur | 0,00 ± 0,00 | 0,01 (−0,04 bis 0,30) | 0,00 (−0,01 bis 0,02) | 1 % |
| aufwand | 0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | 0 % |
| vorgaben | −0,00 ± 0,00 | −0,00 (−0,02 bis 0,08) | 0,00 (−0,01 bis 0,01) | 1 % |
| motivation | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,00) | 0,00 (−0,00 bis 0,01) | 0 % |
| sicherung | −0,01 ± 0,00 | 0,01 (−0,10 bis 0,37) | −0,00 (−0,03 bis 0,05) | 4 % |
| granularitaet | −0,02 ± 0,01 | 0,47 (0,07 bis 0,92) | 0,04 (−0,15 bis 0,30) | 49 % |
| heterogenitaet | −0,02 ± 0,00 | 0,00 (−0,08 bis 0,16) | −0,01 (−0,04 bis 0,01) | 4 % |
| konzentration | −0,02 ± 0,00 | 0,19 (0,00 bis 0,49) | −0,02 (−0,07 bis 0,03) | 8 % |
| gruppensituation | −0,03 ± 0,00 | −0,01 (−0,07 bis 0,12) | −0,02 (−0,05 bis 0,01) | 3 % |
| zusammenfuehrung | −0,04 ± 0,03 | 1,43 (0,74 bis 2,33) | −0,12 (−0,28 bis 0,01) | 31 % |
| differenzierung | −0,04 ± 0,01 | 0,17 (−0,14 bis 0,62) | −0,02 (−0,19 bis 0,14) | 40 % |
| fehlvorstellungen | −0,04 ± 0,00 | 0,00 (−0,07 bis 0,12) | −0,02 (−0,06 bis 0,01) | 3 % |
| oeffentlichkeit | −0,05 ± 0,01 | 0,03 (−0,12 bis 0,26) | −0,00 (−0,13 bis 0,14) | 34 % |
| vorwissen | −0,05 ± 0,03 | 1,32 (0,57 bis 2,14) | −0,09 (−0,21 bis 0,04) | 25 % |
| zusammenarbeit | −0,05 ± 0,01 | 0,12 (−0,27 bis 0,55) | −0,00 (−0,16 bis 0,15) | 54 % |
| gruppenbildung | −0,06 ± 0,01 | 0,27 (−0,04 bis 0,68) | −0,03 (−0,12 bis 0,07) | 34 % |
| zuweisung | −0,06 ± 0,00 | 0,04 (−0,11 bis 0,31) | −0,03 (−0,08 bis 0,03) | 8 % |
| gruppengroesse | −0,07 ± 0,01 | 0,29 (−0,16 bis 0,88) | −0,06 (−0,22 bis 0,13) | 46 % |
| foerderbedarf | −0,07 ± 0,00 | −0,05 (−0,10 bis 0,01) | −0,04 (−0,11 bis −0,01) | 3 % |
| anwendungsfeld | −0,09 ± 0,01 | 0,17 (−0,58 bis 0,78) | −0,06 (−0,22 bis 0,10) | 91 % |
| sozialformwechsel | −0,11 ± 0,01 | 0,24 (−0,19 bis 0,82) | −0,06 (−0,24 bis 0,17) | 48 % |
| planungsprofil | −0,11 ± 0,01 | −0,29 (−0,59 bis −0,11) | −0,02 (−0,11 bis 0,07) | 96 % |
| bildungsstufe | −0,15 ± 0,02 | −0,60 (−1,14 bis −0,15) | −0,02 (−0,14 bis 0,13) | 85 % |
| fach | −0,38 ± 0,04 | 1,19 (−0,13 bis 2,39) | −0,26 (−0,66 bis 0,16) | 91 % |

47 der 107 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 19,94 | 57 % |
| Kern der Stunde (7) | 8,16 | 23 % |
| Ziel (2) | 3,99 | 11 % |
| Kette | 2,20 | 6 % |
| Ansatz (gelesen) | 1,16 | 3 % |
| Rahmen | −0,18 | 0 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 14): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| beurteilung | 3 % | 0,44 (0,11 bis 0,98) | 0,06 (0,02 bis 0,11) | ja |
| lernstandskenntnis | 0 % | 0,14 (0,02 bis 0,36) | 0,02 (0,00 bis 0,04) | ja |
| unterschied | 3 % | 0,13 (0,02 bis 0,34) | 0,00 (−0,02 bis 0,02) | ja |
| selbststaendigkeit | 3 % | 0,10 (0,03 bis 0,30) | 0,01 (−0,03 bis 0,05) | ja |
| personal | 1 % | 0,04 (−0,00 bis 0,19) | 0,00 (−0,01 bis 0,03) | nein |
| sicherung | 4 % | 0,01 (−0,10 bis 0,37) | −0,00 (−0,03 bis 0,05) | nein |
| zielstruktur | 1 % | 0,01 (−0,04 bis 0,30) | 0,00 (−0,01 bis 0,02) | nein |
| aufwand | 0 % | −0,00 (−0,00 bis 0,00) | 0,00 (−0,00 bis 0,00) | nein |
| fehlvorstellungen | 3 % | 0,00 (−0,07 bis 0,12) | −0,02 (−0,06 bis 0,01) | nein |
| heterogenitaet | 4 % | 0,00 (−0,08 bis 0,16) | −0,01 (−0,04 bis 0,01) | nein |
| motivation | 0 % | −0,00 (−0,01 bis 0,00) | 0,00 (−0,00 bis 0,01) | nein |
| vorgaben | 1 % | −0,00 (−0,02 bis 0,08) | 0,00 (−0,01 bis 0,01) | nein |
| gruppensituation | 3 % | −0,01 (−0,07 bis 0,12) | −0,02 (−0,05 bis 0,01) | nein |
| foerderbedarf | 3 % | −0,05 (−0,10 bis 0,01) | −0,04 (−0,11 bis −0,01) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle c762f05d3df3a1dda1a799e850ca780184fdccb6ff8ac32ee267690f11538418, python 3.14.7, numpy 2.5.4.

#### Sozialform des Beitrags, echte Stunden (WLO)

1674 Fälle, 107 Merkmale, 6 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **65,58 (63,64 bis 68,10) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Kern 9 | 63,92 (61,13 bis 66,87) | 1,66 (0,25 bis 3,39) |
| Kern 9 und Ansatz | 64,50 (61,62 bis 67,56) | 1,08 (−0,68 bis 2,75) |
| Kern 9, Ansatz und Rahmen | 63,73 (60,25 bis 66,95) | 1,85 (0,15 bis 3,80) |
| Kern 9, Ansatz, Rahmen und Kette | 63,69 (59,98 bis 66,90) | 1,89 (0,26 bis 4,06) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| sozialform | 17,67 ± 0,77 | 63,74 (60,58 bis 66,44) | 9,86 (8,58 bis 11,28) | 100 % |
| interaktion | 6,86 ± 0,91 | 42,10 (39,37 bis 44,78) | 0,51 (0,28 bis 0,77) | 82 % |
| wer-mit-wem | 5,29 ± 0,85 | 38,37 (35,62 bis 40,71) | 0,36 (0,17 bis 0,56) | 65 % |
| abhaengigkeit | 3,02 ± 0,49 | 23,58 (21,46 bis 26,39) | 0,08 (−0,01 bis 0,24) | 71 % |
| ergebnistraeger | 2,52 ± 0,51 | 25,32 (22,81 bis 27,36) | 0,04 (−0,09 bis 0,17) | 59 % |
| lernendenrolle | 2,10 ± 0,30 | 17,92 (16,13 bis 19,84) | 0,26 (0,12 bis 0,47) | 64 % |
| ausdruck | 1,61 ± 0,29 | 13,35 (10,71 bis 15,03) | 0,01 (−0,08 bis 0,15) | 86 % |
| lernwegorganisation | 1,49 ± 0,31 | 15,82 (13,54 bis 18,49) | 0,03 (−0,07 bis 0,16) | 76 % |
| gruppenbildung | 1,49 ± 0,30 | 14,12 (12,27 bis 16,83) | −0,02 (−0,06 bis 0,04) | 34 % |
| arbeitsteilung | 1,46 ± 0,19 | 8,84 (7,56 bis 10,54) | 0,07 (−0,03 bis 0,20) | 63 % |
| ansatz | 1,43 ± 0,24 | 17,48 (15,35 bis 19,16) | 0,14 (−0,06 bis 0,32) | 77 % |
| differenzierungsart | 1,43 ± 0,16 | 8,51 (6,89 bis 10,29) | 0,14 (0,03 bis 0,29) | 26 % |
| zusammenarbeit | 1,39 ± 0,32 | 18,17 (15,27 bis 20,67) | 0,02 (−0,08 bis 0,11) | 54 % |
| informationsverteilung | 1,37 ± 0,20 | 9,60 (7,61 bis 11,16) | 0,03 (−0,09 bis 0,13) | 94 % |
| aktivitaet | 1,28 ± 0,25 | 10,91 (9,46 bis 13,62) | −0,04 (−0,14 bis 0,08) | 95 % |
| diskurs | 1,24 ± 0,28 | 19,12 (17,17 bis 21,08) | −0,00 (−0,07 bis 0,07) | 66 % |
| hauptarbeitsform | 1,18 ± 0,25 | 14,36 (11,96 bis 16,56) | −0,02 (−0,13 bis 0,08) | 100 % |
| beteiligung | 0,93 ± 0,18 | 8,17 (6,42 bis 9,73) | 0,02 (−0,04 bis 0,09) | 54 % |
| kette | 0,90 ± 0,25 | 16,95 (14,15 bis 20,29) | −0,00 (−0,10 bis 0,10) | 100 % |
| facharbeitsweise | 0,90 ± 0,21 | 12,63 (10,71 bis 14,67) | 0,08 (−0,02 bis 0,21) | 97 % |
| bewegungsmuster | 0,87 ± 0,16 | 7,99 (5,79 bis 9,63) | 0,05 (−0,04 bis 0,15) | 46 % |
| verfahren | 0,86 ± 0,14 | 7,31 (5,79 bis 9,09) | 0,04 (−0,08 bis 0,16) | 99 % |
| informationsfluss | 0,78 ± 0,19 | 10,91 (8,92 bis 12,44) | 0,02 (−0,03 bis 0,09) | 28 % |
| rolle | 0,77 ± 0,15 | 8,23 (6,13 bis 10,50) | 0,05 (−0,07 bis 0,20) | 79 % |
| zusammenfuehrung | 0,56 ± 0,14 | 7,31 (5,78 bis 8,48) | −0,00 (−0,08 bis 0,08) | 31 % |
| wissensquelle | 0,52 ± 0,14 | 7,96 (6,10 bis 10,12) | −0,07 (−0,16 bis 0,02) | 85 % |
| sozialformwechsel | 0,52 ± 0,12 | 6,44 (4,75 bis 8,28) | 0,03 (−0,06 bis 0,10) | 48 % |
| material | 0,46 ± 0,14 | 7,10 (5,26 bis 8,85) | −0,09 (−0,15 bis 0,01) | 89 % |
| handlung | 0,44 ± 0,17 | 8,15 (6,21 bis 10,05) | −0,06 (−0,15 bis 0,06) | 100 % |
| oeffentlichkeit | 0,44 ± 0,11 | 5,92 (4,52 bis 7,47) | 0,03 (−0,05 bis 0,13) | 34 % |
| zuweisung | 0,40 ± 0,03 | 1,41 (0,67 bis 2,26) | 0,08 (0,05 bis 0,13) | 8 % |
| arbeitsgegenstand | 0,39 ± 0,12 | 9,67 (6,71 bis 12,04) | 0,01 (−0,08 bis 0,12) | 100 % |
| aufhaenger | 0,33 ± 0,06 | 4,77 (3,67 bis 5,96) | 0,02 (−0,08 bis 0,15) | 80 % |
| regelung | 0,33 ± 0,07 | 4,27 (3,06 bis 5,53) | 0,01 (−0,11 bis 0,16) | 64 % |
| repraesentation | 0,31 ± 0,10 | 4,22 (2,82 bis 5,31) | −0,02 (−0,09 bis 0,07) | 99 % |
| darstellungsform | 0,28 ± 0,08 | 4,12 (2,57 bis 5,95) | −0,02 (−0,12 bis 0,07) | 42 % |
| untersuchung | 0,25 ± 0,06 | 3,50 (2,40 bis 4,79) | −0,00 (−0,06 bis 0,08) | 57 % |
| praxis | 0,25 ± 0,10 | 4,02 (2,70 bis 5,33) | −0,04 (−0,09 bis 0,04) | 95 % |
| differenzierung | 0,24 ± 0,07 | 4,34 (3,00 bis 5,88) | −0,03 (−0,11 bis 0,06) | 40 % |
| zerlegbarkeit | 0,24 ± 0,05 | 2,34 (1,58 bis 3,25) | −0,02 (−0,10 bis 0,06) | 54 % |
| erfahrungslernen | 0,20 ± 0,07 | 4,62 (3,55 bis 5,79) | −0,03 (−0,09 bis 0,04) | 73 % |
| weltbezug | 0,14 ± 0,03 | 1,47 (0,69 bis 2,08) | 0,05 (−0,11 bis 0,16) | 100 % |
| produktart | 0,14 ± 0,08 | 4,92 (3,64 bis 6,65) | −0,07 (−0,13 bis 0,01) | 78 % |
| fachbereich | 0,13 ± 0,03 | 1,87 (0,79 bis 3,47) | 0,06 (−0,03 bis 0,16) | 100 % |
| rueckmeldung | 0,11 ± 0,06 | 2,92 (1,57 bis 4,27) | −0,02 (−0,08 bis 0,04) | 20 % |
| anleitung | 0,09 ± 0,02 | 0,47 (0,21 bis 0,84) | 0,01 (−0,03 bis 0,06) | 100 % |
| komplexitaet | 0,08 ± 0,02 | 1,12 (0,48 bis 1,88) | 0,00 (−0,07 bis 0,09) | 91 % |
| uebung | 0,08 ± 0,04 | 2,28 (1,33 bis 3,73) | −0,04 (−0,12 bis 0,04) | 51 % |
| erkenntnisweg | 0,07 ± 0,07 | 4,36 (3,16 bis 5,93) | −0,07 (−0,12 bis −0,01) | 61 % |
| input | 0,07 ± 0,04 | 2,10 (1,11 bis 2,84) | −0,02 (−0,10 bis 0,10) | 56 % |
| rueckmeldeform | 0,07 ± 0,02 | 1,00 (0,34 bis 1,90) | −0,01 (−0,04 bis 0,03) | 16 % |
| entscheidungsrecht | 0,07 ± 0,01 | 0,88 (0,23 bis 1,49) | 0,05 (−0,03 bis 0,15) | 40 % |
| kompetenzbereich | 0,06 ± 0,05 | 2,88 (1,74 bis 3,81) | −0,06 (−0,17 bis 0,02) | 97 % |
| sicherung | 0,06 ± 0,00 | 0,10 (−0,04 bis 0,33) | 0,02 (−0,00 bis 0,07) | 4 % |
| gruppengroesse | 0,06 ± 0,02 | 0,99 (0,46 bis 1,59) | −0,00 (−0,06 bis 0,07) | 46 % |
| vorliebe | 0,06 ± 0,03 | 1,18 (0,55 bis 2,05) | −0,00 (−0,06 bis 0,06) | 15 % |
| zielart | 0,06 ± 0,05 | 2,13 (1,16 bis 3,16) | −0,03 (−0,10 bis 0,03) | 100 % |
| problemfunktion | 0,05 ± 0,02 | 1,07 (0,60 bis 2,09) | −0,00 (−0,06 bis 0,10) | 22 % |
| konzentration | 0,05 ± 0,01 | 0,83 (0,28 bis 1,52) | 0,02 (−0,03 bis 0,12) | 8 % |
| wissensart | 0,04 ± 0,04 | 2,09 (1,12 bis 3,17) | −0,03 (−0,10 bis 0,02) | 98 % |
| spielform | 0,04 ± 0,04 | 1,89 (1,05 bis 3,14) | −0,06 (−0,15 bis 0,02) | 68 % |
| lernort | 0,04 ± 0,03 | 2,83 (1,63 bis 4,17) | −0,03 (−0,10 bis 0,07) | 46 % |
| strittigkeit | 0,04 ± 0,02 | 0,86 (0,09 bis 1,61) | −0,02 (−0,08 bis 0,04) | 79 % |
| beurteilung | 0,04 ± 0,00 | 0,21 (−0,02 bis 0,69) | 0,01 (−0,00 bis 0,05) | 3 % |
| affektives-ziel | 0,03 ± 0,04 | 3,51 (2,36 bis 4,87) | −0,03 (−0,10 bis 0,10) | 31 % |
| begleitziel | 0,03 ± 0,02 | 1,47 (0,61 bis 2,44) | −0,02 (−0,05 bis 0,04) | 19 % |
| personal | 0,03 ± 0,00 | 0,12 (0,03 bis 0,31) | 0,00 (−0,00 bis 0,01) | 1 % |
| sicherheit | 0,03 ± 0,02 | 1,12 (0,34 bis 1,89) | −0,02 (−0,07 bis 0,01) | 5 % |
| problemstruktur | 0,02 ± 0,03 | 1,77 (0,91 bis 2,51) | −0,03 (−0,12 bis 0,05) | 63 % |
| selbststaendigkeit | 0,01 ± 0,00 | 0,15 (0,00 bis 0,56) | 0,00 (−0,01 bis 0,01) | 3 % |
| anlass | 0,00 ± 0,02 | 0,72 (0,18 bis 1,30) | 0,01 (−0,08 bis 0,09) | 91 % |
| gruppensituation | 0,00 ± 0,00 | 0,09 (−0,05 bis 0,53) | 0,00 (−0,01 bis 0,02) | 3 % |
| stoffumfang | 0,00 ± 0,01 | 0,25 (−0,31 bis 0,78) | 0,01 (−0,05 bis 0,09) | 99 % |
| unterschied | 0,00 ± 0,01 | 0,32 (0,12 bis 0,68) | −0,00 (−0,01 bis 0,01) | 3 % |
| vorwissen | 0,00 ± 0,01 | 0,23 (−0,12 bis 0,53) | −0,00 (−0,04 bis 0,04) | 25 % |
| lernstandskenntnis | 0,00 ± 0,00 | 0,07 (−0,02 bis 0,32) | −0,00 (−0,00 bis 0,00) | 0 % |
| lernzielniveau | 0,00 ± 0,02 | 1,53 (0,57 bis 2,26) | −0,02 (−0,09 bis 0,05) | 98 % |
| sprachanforderung | 0,00 ± 0,01 | 0,61 (0,06 bis 1,29) | −0,00 (−0,09 bis 0,06) | 68 % |
| vorgaben | −0,00 ± 0,00 | 0,06 (−0,04 bis 0,27) | −0,00 (−0,00 bis 0,00) | 1 % |
| motivation | −0,00 ± 0,00 | −0,00 (−0,02 bis 0,08) | −0,00 (−0,00 bis 0,00) | 0 % |
| aufwand | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 0 % |
| unterstuetzung | −0,00 ± 0,02 | 0,96 (0,29 bis 1,76) | −0,03 (−0,10 bis 0,03) | 22 % |
| aktivierung | −0,00 ± 0,01 | 0,01 (−0,27 bis 0,26) | 0,01 (−0,04 bis 0,07) | 42 % |
| zielstruktur | −0,01 ± 0,00 | 0,01 (−0,03 bis 0,11) | −0,00 (−0,01 bis 0,01) | 1 % |
| planungsprofil | −0,01 ± 0,01 | 0,12 (−0,17 bis 0,49) | −0,00 (−0,06 bis 0,04) | 96 % |
| stundenprodukt | −0,01 ± 0,04 | 2,98 (1,84 bis 4,24) | −0,08 (−0,17 bis 0,05) | 100 % |
| heterogenitaet | −0,01 ± 0,00 | 0,00 (−0,10 bis 0,20) | −0,01 (−0,03 bis 0,02) | 4 % |
| reihenfolge | −0,01 ± 0,01 | 1,27 (0,69 bis 2,08) | −0,02 (−0,06 bis 0,04) | 34 % |
| perspektiven | −0,01 ± 0,03 | 1,78 (0,93 bis 3,15) | −0,04 (−0,09 bis 0,02) | 48 % |
| lernprozess | −0,01 ± 0,03 | 1,48 (0,58 bis 2,22) | −0,01 (−0,10 bis 0,06) | 100 % |
| loesungsweg | −0,02 ± 0,01 | 0,73 (0,13 bis 1,32) | −0,00 (−0,05 bis 0,06) | 18 % |
| vorlauf | −0,02 ± 0,00 | −0,01 (−0,05 bis 0,05) | −0,00 (−0,02 bis 0,01) | 100 % |
| kreativitaet | −0,02 ± 0,01 | 0,36 (−0,11 bis 0,86) | −0,00 (−0,08 bis 0,13) | 63 % |
| reflexion | −0,02 ± 0,01 | −0,07 (−0,35 bis 0,28) | 0,01 (−0,06 bis 0,08) | 26 % |
| foerderbedarf | −0,02 ± 0,00 | −0,00 (−0,07 bis 0,12) | −0,01 (−0,02 bis 0,01) | 3 % |
| nachbereitung | −0,02 ± 0,00 | −0,07 (−0,22 bis 0,07) | −0,00 (−0,03 bis 0,02) | 6 % |
| ausgangspunkt | −0,03 ± 0,03 | 2,42 (1,45 bis 3,67) | −0,04 (−0,10 bis 0,03) | 100 % |
| stundenfunktion | −0,03 ± 0,01 | 0,17 (−0,19 bis 0,56) | 0,00 (−0,06 bis 0,10) | 100 % |
| entdeckbarkeit | −0,05 ± 0,01 | 0,26 (−0,16 bis 0,85) | −0,04 (−0,10 bis 0,03) | 58 % |
| fehlvorstellungen | −0,05 ± 0,00 | −0,03 (−0,11 bis 0,06) | −0,01 (−0,03 bis 0,00) | 3 % |
| transfer | −0,05 ± 0,01 | 0,57 (0,08 bis 1,04) | −0,02 (−0,13 bis 0,06) | 39 % |
| anforderungsbereich | −0,07 ± 0,01 | 0,52 (0,10 bis 1,00) | −0,06 (−0,17 bis 0,06) | 95 % |
| anwendungsfeld | −0,07 ± 0,02 | 1,19 (0,33 bis 2,04) | −0,06 (−0,16 bis 0,07) | 91 % |
| bildungsstufe | −0,08 ± 0,01 | −0,13 (−0,76 bis 0,61) | −0,01 (−0,18 bis 0,16) | 85 % |
| phasenfolge | −0,12 ± 0,01 | −0,21 (−0,67 bis 0,13) | −0,05 (−0,15 bis 0,05) | 96 % |
| granularitaet | −0,13 ± 0,01 | −0,11 (−0,83 bis 0,58) | −0,02 (−0,11 bis 0,07) | 49 % |
| fach | −0,36 ± 0,06 | 2,76 (1,69 bis 3,87) | −0,13 (−0,38 bis 0,04) | 91 % |

62 der 107 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 43,91 | 67 % |
| Kern der Stunde (7) | 19,15 | 29 % |
| Ansatz (gelesen) | 1,43 | 2 % |
| Kette | 0,90 | 1 % |
| Ziel (2) | 0,50 | 1 % |
| Rahmen | −0,32 | 0 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 14): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| unterschied | 3 % | 0,32 (0,12 bis 0,68) | −0,00 (−0,01 bis 0,01) | ja |
| beurteilung | 3 % | 0,21 (−0,02 bis 0,69) | 0,01 (−0,00 bis 0,05) | nein |
| selbststaendigkeit | 3 % | 0,15 (0,00 bis 0,56) | 0,00 (−0,01 bis 0,01) | nein |
| personal | 1 % | 0,12 (0,03 bis 0,31) | 0,00 (−0,00 bis 0,01) | ja |
| sicherung | 4 % | 0,10 (−0,04 bis 0,33) | 0,02 (−0,00 bis 0,07) | nein |
| gruppensituation | 3 % | 0,09 (−0,05 bis 0,53) | 0,00 (−0,01 bis 0,02) | nein |
| lernstandskenntnis | 0 % | 0,07 (−0,02 bis 0,32) | −0,00 (−0,00 bis 0,00) | nein |
| vorgaben | 1 % | 0,06 (−0,04 bis 0,27) | −0,00 (−0,00 bis 0,00) | nein |
| zielstruktur | 1 % | 0,01 (−0,03 bis 0,11) | −0,00 (−0,01 bis 0,01) | nein |
| aufwand | 0 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| foerderbedarf | 3 % | −0,00 (−0,07 bis 0,12) | −0,01 (−0,02 bis 0,01) | nein |
| heterogenitaet | 4 % | 0,00 (−0,10 bis 0,20) | −0,01 (−0,03 bis 0,02) | nein |
| motivation | 0 % | −0,00 (−0,02 bis 0,08) | −0,00 (−0,00 bis 0,00) | nein |
| fehlvorstellungen | 3 % | −0,03 (−0,11 bis 0,06) | −0,01 (−0,03 bis 0,00) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle ef123ba0748baee37ef8b986fa24315f6becb3d73af6643df4502534483d828e, python 3.14.7, numpy 2.5.4.

#### Arbeitsform des Beitrags, echte Stunden (WLO)

1675 Fälle, 107 Merkmale, 13 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **60,81 (58,30 bis 63,02) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Kern 9 | 62,65 (59,62 bis 65,74) | −1,84 (−3,71 bis −0,24) |
| Kern 9 und Ansatz | 62,90 (59,81 bis 66,17) | −2,09 (−4,02 bis −0,61) |
| Kern 9, Ansatz und Rahmen | 61,42 (58,43 bis 64,44) | −0,60 (−2,04 bis 0,83) |
| Kern 9, Ansatz, Rahmen und Kette | 62,59 (59,41 bis 65,56) | −1,78 (−2,96 bis −0,26) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| hauptarbeitsform | 11,92 ± 0,90 | 58,35 (55,58 bis 61,84) | 3,30 (2,86 bis 4,01) | 100 % |
| kette | 5,96 ± 0,70 | 49,91 (46,66 bis 52,87) | 0,70 (0,46 bis 0,99) | 100 % |
| handlung | 4,12 ± 0,65 | 32,11 (29,40 bis 35,31) | 0,49 (0,24 bis 0,76) | 100 % |
| verfahren | 3,94 ± 0,56 | 28,94 (26,24 bis 32,54) | 0,15 (−0,01 bis 0,33) | 99 % |
| arbeitsgegenstand | 3,46 ± 0,58 | 37,48 (34,46 bis 40,20) | 0,31 (0,07 bis 0,55) | 100 % |
| facharbeitsweise | 2,99 ± 0,58 | 34,53 (32,22 bis 37,12) | 0,05 (−0,12 bis 0,27) | 97 % |
| wissensquelle | 2,03 ± 0,36 | 18,91 (17,16 bis 20,70) | −0,00 (−0,09 bis 0,11) | 85 % |
| ansatz | 1,87 ± 0,39 | 24,72 (22,75 bis 27,09) | 0,05 (−0,05 bis 0,19) | 77 % |
| ausdruck | 1,72 ± 0,29 | 14,30 (12,26 bis 16,21) | −0,01 (−0,09 bis 0,08) | 86 % |
| material | 1,65 ± 0,29 | 16,27 (14,72 bis 18,61) | 0,18 (−0,01 bis 0,35) | 89 % |
| zielart | 1,51 ± 0,39 | 17,27 (15,65 bis 19,69) | −0,12 (−0,20 bis −0,03) | 100 % |
| lernprozess | 1,25 ± 0,28 | 16,56 (14,43 bis 18,13) | −0,04 (−0,14 bis 0,08) | 100 % |
| informationsverteilung | 1,18 ± 0,21 | 10,28 (8,95 bis 11,50) | −0,11 (−0,21 bis 0,01) | 94 % |
| praxis | 0,94 ± 0,24 | 10,72 (9,22 bis 12,23) | −0,02 (−0,07 bis 0,04) | 95 % |
| spielform | 0,89 ± 0,17 | 9,29 (7,91 bis 10,64) | 0,08 (−0,01 bis 0,17) | 68 % |
| kompetenzbereich | 0,84 ± 0,24 | 13,25 (11,19 bis 15,42) | −0,06 (−0,15 bis 0,05) | 97 % |
| strittigkeit | 0,71 ± 0,20 | 8,01 (7,08 bis 9,28) | −0,05 (−0,13 bis 0,02) | 78 % |
| ausgangspunkt | 0,71 ± 0,20 | 16,82 (15,13 bis 18,49) | −0,07 (−0,15 bis 0,01) | 100 % |
| produktart | 0,68 ± 0,19 | 10,29 (8,60 bis 11,74) | −0,10 (−0,18 bis −0,02) | 78 % |
| vorliebe | 0,64 ± 0,12 | 5,52 (3,96 bis 6,78) | 0,03 (−0,05 bis 0,09) | 15 % |
| erfahrungslernen | 0,58 ± 0,13 | 8,93 (7,38 bis 10,29) | 0,01 (−0,09 bis 0,10) | 73 % |
| stundenprodukt | 0,53 ± 0,17 | 10,10 (9,09 bis 11,42) | −0,07 (−0,16 bis 0,02) | 100 % |
| input | 0,52 ± 0,04 | 2,96 (2,40 bis 3,53) | 0,20 (0,08 bis 0,29) | 56 % |
| perspektiven | 0,52 ± 0,12 | 6,72 (5,53 bis 8,05) | −0,01 (−0,07 bis 0,06) | 48 % |
| anlass | 0,49 ± 0,13 | 5,97 (4,70 bis 7,32) | −0,07 (−0,12 bis −0,02) | 91 % |
| erkenntnisweg | 0,48 ± 0,12 | 9,20 (8,16 bis 10,40) | −0,04 (−0,11 bis 0,03) | 61 % |
| lernzielniveau | 0,48 ± 0,16 | 9,76 (8,72 bis 10,88) | −0,09 (−0,16 bis −0,00) | 98 % |
| repraesentation | 0,46 ± 0,12 | 6,18 (4,96 bis 7,37) | −0,00 (−0,09 bis 0,06) | 99 % |
| fach | 0,45 ± 0,20 | 10,87 (8,37 bis 13,37) | −0,25 (−0,39 bis −0,01) | 91 % |
| fachbereich | 0,43 ± 0,19 | 11,63 (9,97 bis 14,03) | −0,16 (−0,26 bis −0,04) | 100 % |
| untersuchung | 0,41 ± 0,09 | 6,98 (5,96 bis 8,49) | −0,01 (−0,06 bis 0,05) | 57 % |
| regelung | 0,40 ± 0,09 | 5,36 (4,06 bis 6,29) | −0,04 (−0,15 bis 0,07) | 64 % |
| lernendenrolle | 0,39 ± 0,08 | 5,29 (4,03 bis 7,04) | −0,04 (−0,13 bis 0,04) | 64 % |
| problemstruktur | 0,38 ± 0,13 | 9,04 (7,77 bis 10,47) | −0,01 (−0,07 bis 0,06) | 63 % |
| interaktion | 0,36 ± 0,08 | 3,29 (2,28 bis 4,40) | −0,06 (−0,12 bis −0,02) | 82 % |
| aktivitaet | 0,36 ± 0,08 | 4,17 (3,44 bis 4,97) | −0,06 (−0,15 bis 0,03) | 95 % |
| lernwegorganisation | 0,32 ± 0,10 | 5,11 (4,16 bis 6,27) | 0,01 (−0,07 bis 0,10) | 76 % |
| zusammenfuehrung | 0,29 ± 0,06 | 3,15 (2,21 bis 4,07) | 0,03 (−0,02 bis 0,09) | 31 % |
| sozialform | 0,28 ± 0,07 | 4,19 (3,44 bis 4,98) | 0,01 (−0,08 bis 0,09) | 100 % |
| sprachanforderung | 0,25 ± 0,09 | 5,46 (4,52 bis 6,84) | −0,05 (−0,14 bis 0,07) | 68 % |
| wer-mit-wem | 0,25 ± 0,07 | 2,97 (1,65 bis 4,16) | −0,02 (−0,08 bis 0,05) | 65 % |
| komplexitaet | 0,24 ± 0,09 | 4,41 (3,45 bis 5,67) | −0,02 (−0,10 bis 0,04) | 91 % |
| wissensart | 0,24 ± 0,10 | 6,10 (5,11 bis 6,89) | −0,06 (−0,11 bis −0,00) | 98 % |
| darstellungsform | 0,24 ± 0,08 | 5,02 (4,07 bis 6,25) | −0,05 (−0,10 bis 0,01) | 42 % |
| lernort | 0,24 ± 0,08 | 5,90 (4,52 bis 7,53) | −0,01 (−0,08 bis 0,05) | 46 % |
| kreativitaet | 0,21 ± 0,07 | 5,11 (4,38 bis 6,09) | −0,04 (−0,09 bis 0,02) | 63 % |
| anleitung | 0,20 ± 0,05 | 2,82 (2,03 bis 3,59) | 0,02 (−0,03 bis 0,10) | 100 % |
| uebung | 0,19 ± 0,07 | 3,74 (3,04 bis 4,54) | −0,10 (−0,19 bis −0,03) | 51 % |
| weltbezug | 0,19 ± 0,11 | 5,51 (4,58 bis 6,41) | −0,12 (−0,18 bis −0,06) | 100 % |
| rolle | 0,18 ± 0,06 | 4,05 (3,41 bis 5,02) | −0,05 (−0,13 bis 0,04) | 79 % |
| rueckmeldeform | 0,17 ± 0,04 | 1,91 (1,35 bis 2,69) | 0,01 (−0,03 bis 0,05) | 16 % |
| anwendungsfeld | 0,16 ± 0,06 | 3,25 (2,55 bis 3,99) | −0,01 (−0,10 bis 0,06) | 91 % |
| anforderungsbereich | 0,16 ± 0,06 | 4,50 (3,87 bis 5,16) | −0,03 (−0,10 bis 0,04) | 95 % |
| entdeckbarkeit | 0,15 ± 0,05 | 4,23 (3,47 bis 5,26) | −0,03 (−0,12 bis 0,09) | 59 % |
| reihenfolge | 0,15 ± 0,05 | 4,41 (3,73 bis 5,32) | −0,03 (−0,09 bis 0,03) | 34 % |
| aufhaenger | 0,14 ± 0,05 | 3,77 (3,06 bis 4,63) | −0,03 (−0,13 bis 0,05) | 80 % |
| bewegungsmuster | 0,14 ± 0,03 | 1,11 (0,44 bis 1,72) | −0,03 (−0,06 bis 0,02) | 46 % |
| stoffumfang | 0,12 ± 0,03 | 1,89 (1,26 bis 2,50) | 0,01 (−0,05 bis 0,08) | 99 % |
| sicherheit | 0,11 ± 0,05 | 3,39 (2,16 bis 4,13) | −0,01 (−0,01 bis 0,00) | 5 % |
| entscheidungsrecht | 0,10 ± 0,04 | 2,11 (1,44 bis 2,94) | −0,04 (−0,09 bis 0,01) | 40 % |
| diskurs | 0,10 ± 0,04 | 4,37 (3,35 bis 5,51) | −0,04 (−0,11 bis 0,06) | 66 % |
| beteiligung | 0,10 ± 0,03 | 1,13 (0,60 bis 1,65) | 0,00 (−0,05 bis 0,04) | 54 % |
| loesungsweg | 0,09 ± 0,02 | 2,07 (1,62 bis 2,53) | 0,01 (−0,04 bis 0,05) | 18 % |
| stundenfunktion | 0,08 ± 0,06 | 3,63 (2,76 bis 4,43) | −0,11 (−0,15 bis −0,04) | 100 % |
| arbeitsteilung | 0,08 ± 0,03 | 1,28 (0,78 bis 1,66) | −0,01 (−0,05 bis 0,02) | 63 % |
| differenzierungsart | 0,06 ± 0,03 | 1,44 (0,99 bis 2,12) | −0,01 (−0,04 bis 0,01) | 26 % |
| aktivierung | 0,05 ± 0,01 | 0,56 (0,19 bis 0,97) | −0,01 (−0,08 bis 0,05) | 42 % |
| rueckmeldung | 0,04 ± 0,03 | 1,51 (1,01 bis 2,27) | −0,03 (−0,07 bis 0,02) | 20 % |
| informationsfluss | 0,04 ± 0,02 | 1,84 (1,39 bis 2,44) | −0,02 (−0,05 bis 0,03) | 28 % |
| unterstuetzung | 0,04 ± 0,01 | 0,35 (0,06 bis 0,73) | 0,02 (−0,05 bis 0,08) | 22 % |
| zerlegbarkeit | 0,03 ± 0,02 | 1,47 (1,00 bis 2,13) | −0,03 (−0,09 bis 0,03) | 54 % |
| abhaengigkeit | 0,03 ± 0,01 | 1,05 (0,36 bis 1,56) | 0,00 (−0,05 bis 0,05) | 71 % |
| transfer | 0,03 ± 0,02 | 0,96 (0,51 bis 1,35) | −0,01 (−0,07 bis 0,05) | 39 % |
| ergebnistraeger | 0,02 ± 0,02 | 0,87 (0,36 bis 1,47) | −0,01 (−0,07 bis 0,03) | 59 % |
| gruppensituation | 0,02 ± 0,00 | 0,18 (0,03 bis 0,41) | 0,01 (−0,00 bis 0,02) | 3 % |
| beurteilung | 0,01 ± 0,00 | 0,13 (0,01 bis 0,33) | 0,00 (−0,01 bis 0,02) | 3 % |
| lernstandskenntnis | 0,01 ± 0,00 | 0,05 (0,00 bis 0,22) | 0,00 (−0,00 bis 0,01) | 0 % |
| heterogenitaet | 0,00 ± 0,00 | 0,07 (−0,01 bis 0,21) | 0,00 (−0,02 bis 0,02) | 4 % |
| aufwand | 0,00 ± 0,00 | 0,04 (−0,00 bis 0,16) | −0,00 (−0,00 bis 0,00) | 0 % |
| reflexion | −0,00 ± 0,02 | 1,11 (0,66 bis 1,60) | −0,06 (−0,11 bis −0,02) | 26 % |
| vorlauf | −0,00 ± 0,00 | 0,00 (−0,02 bis 0,05) | 0,00 (−0,01 bis 0,01) | 100 % |
| motivation | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,06) | −0,00 (−0,00 bis 0,00) | 0 % |
| vorgaben | −0,00 ± 0,00 | −0,00 (−0,03 bis 0,12) | 0,00 (−0,00 bis 0,01) | 1 % |
| differenzierung | −0,01 ± 0,01 | 0,87 (0,59 bis 1,28) | −0,05 (−0,10 bis 0,02) | 40 % |
| phasenfolge | −0,01 ± 0,01 | 0,76 (0,37 bis 1,07) | −0,06 (−0,12 bis 0,00) | 96 % |
| zielstruktur | −0,01 ± 0,00 | −0,00 (−0,02 bis 0,04) | −0,00 (−0,01 bis 0,01) | 1 % |
| personal | −0,01 ± 0,00 | −0,00 (−0,02 bis 0,00) | −0,00 (−0,01 bis 0,00) | 1 % |
| fehlvorstellungen | −0,01 ± 0,00 | −0,00 (−0,03 bis 0,03) | −0,00 (−0,01 bis 0,01) | 3 % |
| nachbereitung | −0,02 ± 0,00 | 0,02 (−0,08 bis 0,10) | −0,01 (−0,03 bis 0,01) | 6 % |
| zuweisung | −0,02 ± 0,00 | 0,14 (0,03 bis 0,34) | −0,01 (−0,02 bis 0,01) | 8 % |
| foerderbedarf | −0,03 ± 0,00 | −0,00 (−0,04 bis 0,05) | −0,01 (−0,03 bis 0,02) | 3 % |
| begleitziel | −0,03 ± 0,02 | 1,19 (0,60 bis 1,84) | −0,05 (−0,08 bis 0,00) | 19 % |
| selbststaendigkeit | −0,03 ± 0,00 | 0,01 (−0,03 bis 0,11) | −0,01 (−0,01 bis 0,00) | 3 % |
| oeffentlichkeit | −0,03 ± 0,02 | 1,50 (0,88 bis 2,03) | −0,05 (−0,11 bis −0,01) | 34 % |
| vorwissen | −0,03 ± 0,01 | 0,14 (−0,15 bis 0,44) | −0,01 (−0,06 bis 0,04) | 25 % |
| affektives-ziel | −0,03 ± 0,03 | 2,90 (2,07 bis 3,49) | −0,07 (−0,13 bis −0,02) | 31 % |
| unterschied | −0,03 ± 0,00 | 0,07 (−0,01 bis 0,22) | −0,01 (−0,02 bis 0,00) | 3 % |
| zusammenarbeit | −0,04 ± 0,01 | 0,07 (−0,66 bis 0,52) | 0,00 (−0,05 bis 0,06) | 54 % |
| granularitaet | −0,04 ± 0,01 | 0,69 (0,10 bis 1,20) | −0,06 (−0,14 bis 0,04) | 49 % |
| sicherung | −0,04 ± 0,00 | −0,02 (−0,09 bis 0,05) | −0,01 (−0,02 bis 0,01) | 4 % |
| konzentration | −0,05 ± 0,01 | 0,53 (0,30 bis 0,78) | −0,04 (−0,07 bis −0,00) | 8 % |
| gruppenbildung | −0,05 ± 0,01 | −0,19 (−0,69 bis 0,29) | −0,00 (−0,05 bis 0,03) | 34 % |
| planungsprofil | −0,05 ± 0,00 | 0,08 (−0,13 bis 0,25) | −0,03 (−0,05 bis 0,01) | 96 % |
| gruppengroesse | −0,06 ± 0,00 | 0,07 (−0,14 bis 0,27) | −0,04 (−0,08 bis 0,00) | 46 % |
| problemfunktion | −0,07 ± 0,02 | 0,75 (0,41 bis 1,11) | −0,09 (−0,13 bis −0,04) | 22 % |
| bildungsstufe | −0,10 ± 0,01 | 0,09 (−0,30 bis 0,43) | −0,07 (−0,15 bis 0,03) | 85 % |
| sozialformwechsel | −0,23 ± 0,01 | 0,31 (−0,20 bis 0,85) | −0,14 (−0,21 bis −0,06) | 48 % |

46 der 107 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 29,63 | 49 % |
| Kern der Stunde (7) | 16,98 | 28 % |
| Kette | 5,96 | 10 % |
| Ziel (2) | 5,63 | 9 % |
| Ansatz (gelesen) | 1,87 | 3 % |
| Rahmen | 0,73 | 1 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 14): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| gruppensituation | 3 % | 0,18 (0,03 bis 0,41) | 0,01 (−0,00 bis 0,02) | ja |
| beurteilung | 3 % | 0,13 (0,01 bis 0,33) | 0,00 (−0,01 bis 0,02) | ja |
| heterogenitaet | 4 % | 0,07 (−0,01 bis 0,21) | 0,00 (−0,02 bis 0,02) | nein |
| unterschied | 3 % | 0,07 (−0,01 bis 0,22) | −0,01 (−0,02 bis 0,00) | nein |
| lernstandskenntnis | 0 % | 0,05 (0,00 bis 0,22) | 0,00 (−0,00 bis 0,01) | nein |
| aufwand | 0 % | 0,04 (−0,00 bis 0,16) | −0,00 (−0,00 bis 0,00) | nein |
| selbststaendigkeit | 3 % | 0,01 (−0,03 bis 0,11) | −0,01 (−0,01 bis 0,00) | nein |
| fehlvorstellungen | 3 % | −0,00 (−0,03 bis 0,03) | −0,00 (−0,01 bis 0,01) | nein |
| foerderbedarf | 3 % | −0,00 (−0,04 bis 0,05) | −0,01 (−0,03 bis 0,02) | nein |
| motivation | 0 % | −0,00 (−0,01 bis 0,06) | −0,00 (−0,00 bis 0,00) | nein |
| personal | 1 % | −0,00 (−0,02 bis 0,00) | −0,00 (−0,01 bis 0,00) | nein |
| vorgaben | 1 % | −0,00 (−0,03 bis 0,12) | 0,00 (−0,00 bis 0,01) | nein |
| zielstruktur | 1 % | −0,00 (−0,02 bis 0,04) | −0,00 (−0,01 bis 0,01) | nein |
| sicherung | 4 % | −0,02 (−0,09 bis 0,05) | −0,01 (−0,02 bis 0,01) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle 193aa1dbf2a7181fb51e3e8dd4902f04edbc1ab8a61f10d0e5babee702f98486, python 3.14.7, numpy 2.5.4.

#### Materialart des Beitrags, echte Stunden (WLO)

1675 Fälle, 107 Merkmale, 27 Zielwerte. Erklärter Anteil aller Merkmale zusammen: **30,50 (28,46 bis 32,20) %**.

| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |
|---|---:|---:|
| Kern 9 | 19,94 (18,37 bis 22,11) | 10,56 (9,13 bis 11,68) |
| Kern 9 und Ansatz | 21,50 (19,95 bis 23,74) | 9,01 (7,83 bis 10,10) |
| Kern 9, Ansatz und Rahmen | 21,54 (19,72 bis 23,59) | 8,97 (7,99 bis 9,99) |
| Kern 9, Ansatz, Rahmen und Kette | 22,59 (20,74 bis 24,65) | 7,92 (6,63 bis 8,85) |

| Merkmal | Shapley | allein | zuletzt hinzu | belegt |
|---|---:|---:|---:|---:|
| material | 4,74 ± 0,21 | 15,90 (14,90 bis 16,96) | 2,22 (1,87 bis 2,57) | 89 % |
| hauptarbeitsform | 2,15 ± 0,27 | 15,75 (14,13 bis 17,82) | 0,29 (0,17 bis 0,46) | 100 % |
| kette | 1,99 ± 0,21 | 17,23 (15,46 bis 18,96) | 0,37 (0,25 bis 0,59) | 100 % |
| ausdruck | 1,71 ± 0,17 | 9,45 (8,10 bis 10,88) | 0,13 (−0,03 bis 0,29) | 86 % |
| verfahren | 1,62 ± 0,21 | 11,44 (10,13 bis 13,13) | 0,20 (0,06 bis 0,33) | 99 % |
| facharbeitsweise | 1,62 ± 0,23 | 14,40 (12,63 bis 15,55) | 0,27 (0,08 bis 0,45) | 97 % |
| repraesentation | 1,44 ± 0,07 | 4,86 (4,08 bis 5,63) | 0,52 (0,36 bis 0,74) | 99 % |
| wissensquelle | 1,31 ± 0,15 | 8,68 (7,21 bis 9,95) | 0,31 (0,14 bis 0,49) | 85 % |
| arbeitsgegenstand | 1,29 ± 0,18 | 12,58 (11,30 bis 14,17) | 0,29 (0,16 bis 0,44) | 100 % |
| ansatz | 0,92 ± 0,13 | 9,19 (8,04 bis 10,37) | 0,15 (0,02 bis 0,30) | 77 % |
| handlung | 0,89 ± 0,18 | 8,92 (7,64 bis 10,19) | 0,03 (−0,08 bis 0,17) | 100 % |
| darstellungsform | 0,87 ± 0,06 | 4,26 (3,64 bis 5,09) | 0,23 (0,08 bis 0,37) | 42 % |
| produktart | 0,65 ± 0,08 | 5,13 (4,16 bis 5,85) | 0,10 (−0,01 bis 0,29) | 78 % |
| informationsverteilung | 0,59 ± 0,09 | 4,52 (3,43 bis 5,57) | 0,01 (−0,14 bis 0,15) | 94 % |
| fachbereich | 0,54 ± 0,10 | 6,66 (5,79 bis 7,57) | 0,09 (−0,03 bis 0,25) | 100 % |
| praxis | 0,49 ± 0,10 | 4,65 (3,80 bis 5,75) | 0,06 (−0,02 bis 0,16) | 95 % |
| vorliebe | 0,48 ± 0,06 | 3,25 (2,54 bis 4,05) | 0,08 (0,02 bis 0,15) | 15 % |
| strittigkeit | 0,46 ± 0,09 | 4,06 (3,50 bis 4,58) | 0,02 (−0,08 bis 0,11) | 78 % |
| zielart | 0,41 ± 0,11 | 5,28 (4,31 bis 5,92) | −0,04 (−0,15 bis 0,06) | 100 % |
| aufhaenger | 0,37 ± 0,04 | 3,08 (2,38 bis 3,62) | −0,01 (−0,16 bis 0,20) | 80 % |
| lernprozess | 0,36 ± 0,06 | 4,00 (3,28 bis 4,73) | 0,04 (−0,04 bis 0,13) | 100 % |
| erkenntnisweg | 0,29 ± 0,04 | 3,64 (3,16 bis 4,38) | 0,06 (−0,06 bis 0,26) | 61 % |
| anlass | 0,26 ± 0,04 | 2,18 (1,62 bis 2,69) | 0,03 (−0,07 bis 0,12) | 91 % |
| uebung | 0,25 ± 0,04 | 2,14 (1,57 bis 2,61) | 0,07 (−0,03 bis 0,21) | 51 % |
| problemstruktur | 0,24 ± 0,05 | 4,27 (3,64 bis 5,07) | 0,03 (−0,04 bis 0,13) | 63 % |
| ausgangspunkt | 0,23 ± 0,05 | 4,87 (4,14 bis 5,49) | 0,00 (−0,08 bis 0,09) | 100 % |
| spielform | 0,23 ± 0,06 | 3,35 (2,64 bis 4,05) | −0,02 (−0,12 bis 0,11) | 68 % |
| reihenfolge | 0,23 ± 0,02 | 2,20 (1,85 bis 2,76) | 0,08 (−0,01 bis 0,17) | 34 % |
| sozialform | 0,22 ± 0,04 | 2,55 (1,93 bis 3,35) | 0,03 (−0,10 bis 0,16) | 100 % |
| regelung | 0,22 ± 0,05 | 3,17 (2,45 bis 3,98) | −0,05 (−0,13 bis 0,08) | 64 % |
| lernwegorganisation | 0,21 ± 0,05 | 2,89 (2,23 bis 3,74) | 0,01 (−0,10 bis 0,17) | 76 % |
| sprachanforderung | 0,21 ± 0,05 | 2,88 (2,25 bis 3,58) | −0,01 (−0,10 bis 0,10) | 68 % |
| erfahrungslernen | 0,20 ± 0,05 | 3,49 (2,77 bis 4,24) | −0,03 (−0,12 bis 0,05) | 73 % |
| wissensart | 0,20 ± 0,04 | 3,05 (2,24 bis 3,77) | 0,00 (−0,09 bis 0,10) | 98 % |
| rolle | 0,19 ± 0,03 | 2,26 (1,69 bis 2,75) | 0,00 (−0,08 bis 0,11) | 79 % |
| lernort | 0,18 ± 0,04 | 3,30 (2,77 bis 4,07) | 0,05 (−0,07 bis 0,15) | 46 % |
| komplexitaet | 0,17 ± 0,05 | 2,74 (2,05 bis 3,68) | −0,03 (−0,12 bis 0,03) | 91 % |
| perspektiven | 0,17 ± 0,04 | 2,54 (1,95 bis 3,10) | 0,02 (−0,09 bis 0,12) | 48 % |
| rueckmeldeform | 0,16 ± 0,03 | 1,43 (0,95 bis 1,91) | −0,02 (−0,09 bis 0,03) | 16 % |
| stundenprodukt | 0,15 ± 0,05 | 3,29 (2,62 bis 3,80) | 0,02 (−0,08 bis 0,14) | 100 % |
| kompetenzbereich | 0,15 ± 0,07 | 3,78 (2,76 bis 4,66) | −0,06 (−0,16 bis 0,05) | 97 % |
| input | 0,14 ± 0,01 | 0,95 (0,73 bis 1,24) | 0,02 (−0,07 bis 0,11) | 56 % |
| fach | 0,14 ± 0,10 | 5,46 (4,41 bis 6,67) | −0,22 (−0,64 bis 0,13) | 91 % |
| untersuchung | 0,14 ± 0,04 | 3,20 (2,49 bis 4,15) | −0,01 (−0,12 bis 0,09) | 57 % |
| bewegungsmuster | 0,13 ± 0,02 | 0,78 (0,37 bis 1,12) | 0,00 (−0,07 bis 0,08) | 46 % |
| interaktion | 0,13 ± 0,04 | 1,57 (1,01 bis 2,24) | −0,04 (−0,10 bis 0,04) | 82 % |
| aktivitaet | 0,13 ± 0,02 | 1,10 (0,76 bis 1,44) | 0,05 (−0,08 bis 0,17) | 95 % |
| wer-mit-wem | 0,12 ± 0,03 | 1,36 (0,83 bis 1,90) | 0,00 (−0,05 bis 0,07) | 65 % |
| problemfunktion | 0,12 ± 0,01 | 0,61 (0,38 bis 0,89) | 0,06 (−0,03 bis 0,18) | 22 % |
| bildungsstufe | 0,11 ± 0,01 | 0,17 (−0,33 bis 0,55) | 0,08 (−0,12 bis 0,24) | 85 % |
| arbeitsteilung | 0,11 ± 0,02 | 0,99 (0,72 bis 1,35) | 0,01 (−0,06 bis 0,06) | 63 % |
| sicherheit | 0,10 ± 0,03 | 2,12 (1,41 bis 2,71) | 0,01 (−0,01 bis 0,04) | 5 % |
| rueckmeldung | 0,10 ± 0,03 | 1,26 (0,91 bis 1,59) | −0,01 (−0,06 bis 0,07) | 20 % |
| weltbezug | 0,09 ± 0,05 | 2,65 (2,13 bis 3,34) | −0,06 (−0,18 bis 0,08) | 100 % |
| unterstuetzung | 0,09 ± 0,01 | 0,86 (0,48 bis 1,32) | −0,03 (−0,11 bis 0,07) | 22 % |
| kreativitaet | 0,08 ± 0,02 | 1,54 (1,09 bis 1,97) | 0,01 (−0,08 bis 0,10) | 63 % |
| loesungsweg | 0,07 ± 0,02 | 1,30 (0,94 bis 1,80) | 0,01 (−0,05 bis 0,07) | 18 % |
| stundenfunktion | 0,07 ± 0,02 | 1,30 (0,87 bis 1,74) | 0,00 (−0,10 bis 0,11) | 100 % |
| lernendenrolle | 0,06 ± 0,02 | 1,86 (1,27 bis 2,58) | −0,01 (−0,08 bis 0,07) | 64 % |
| entscheidungsrecht | 0,06 ± 0,01 | 0,59 (0,34 bis 0,91) | 0,00 (−0,08 bis 0,10) | 40 % |
| begleitziel | 0,06 ± 0,01 | 0,75 (0,35 bis 1,20) | 0,04 (−0,03 bis 0,11) | 19 % |
| informationsfluss | 0,06 ± 0,01 | 0,81 (0,47 bis 1,23) | 0,02 (−0,06 bis 0,13) | 28 % |
| oeffentlichkeit | 0,06 ± 0,01 | 0,95 (0,63 bis 1,30) | 0,03 (−0,04 bis 0,10) | 34 % |
| lernzielniveau | 0,05 ± 0,03 | 1,99 (1,39 bis 2,55) | 0,02 (−0,09 bis 0,14) | 98 % |
| differenzierung | 0,04 ± 0,01 | 0,57 (0,33 bis 0,93) | −0,01 (−0,08 bis 0,09) | 40 % |
| differenzierungsart | 0,04 ± 0,02 | 1,08 (0,59 bis 1,46) | −0,02 (−0,07 bis 0,02) | 26 % |
| anforderungsbereich | 0,04 ± 0,02 | 1,78 (1,32 bis 2,25) | −0,03 (−0,10 bis 0,04) | 95 % |
| planungsprofil | 0,03 ± 0,01 | 0,25 (0,12 bis 0,48) | 0,02 (−0,04 bis 0,09) | 96 % |
| stoffumfang | 0,03 ± 0,02 | 0,97 (0,60 bis 1,45) | −0,04 (−0,13 bis 0,07) | 99 % |
| zielstruktur | 0,02 ± 0,00 | 0,09 (0,04 bis 0,16) | 0,01 (−0,00 bis 0,03) | 1 % |
| ergebnistraeger | 0,02 ± 0,01 | 0,56 (0,15 bis 0,86) | −0,02 (−0,07 bis 0,05) | 59 % |
| heterogenitaet | 0,02 ± 0,00 | 0,08 (0,00 bis 0,19) | 0,01 (−0,02 bis 0,04) | 4 % |
| anleitung | 0,02 ± 0,01 | 0,74 (0,49 bis 1,05) | −0,02 (−0,07 bis 0,03) | 100 % |
| anwendungsfeld | 0,01 ± 0,03 | 1,59 (1,14 bis 2,14) | −0,07 (−0,21 bis 0,04) | 91 % |
| fehlvorstellungen | 0,01 ± 0,00 | 0,02 (−0,03 bis 0,08) | 0,01 (−0,01 bis 0,03) | 3 % |
| gruppensituation | 0,01 ± 0,00 | 0,23 (0,02 bis 0,56) | 0,00 (−0,02 bis 0,02) | 3 % |
| unterschied | 0,01 ± 0,00 | 0,11 (0,03 bis 0,29) | −0,00 (−0,02 bis 0,01) | 3 % |
| zerlegbarkeit | 0,01 ± 0,01 | 0,71 (0,44 bis 1,10) | −0,03 (−0,11 bis 0,05) | 54 % |
| beteiligung | 0,00 ± 0,01 | 0,57 (0,26 bis 0,95) | −0,03 (−0,09 bis 0,01) | 54 % |
| diskurs | 0,00 ± 0,01 | 1,69 (1,14 bis 2,33) | −0,03 (−0,12 bis 0,09) | 66 % |
| vorgaben | −0,00 ± 0,00 | 0,00 (−0,02 bis 0,14) | 0,00 (−0,00 bis 0,01) | 1 % |
| aufwand | −0,00 ± 0,00 | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | 0 % |
| motivation | −0,00 ± 0,00 | −0,00 (−0,01 bis 0,01) | −0,00 (−0,00 bis 0,00) | 0 % |
| personal | −0,00 ± 0,00 | 0,01 (0,00 bis 0,05) | −0,00 (−0,01 bis 0,00) | 1 % |
| selbststaendigkeit | −0,00 ± 0,00 | 0,02 (−0,03 bis 0,14) | 0,00 (−0,02 bis 0,02) | 3 % |
| foerderbedarf | −0,00 ± 0,00 | 0,02 (−0,02 bis 0,09) | −0,00 (−0,02 bis 0,02) | 3 % |
| lernstandskenntnis | −0,00 ± 0,00 | 0,02 (−0,00 bis 0,09) | −0,00 (−0,01 bis 0,00) | 0 % |
| vorlauf | −0,00 ± 0,00 | −0,00 (−0,02 bis 0,03) | −0,00 (−0,01 bis 0,02) | 100 % |
| sicherung | −0,01 ± 0,00 | 0,02 (−0,03 bis 0,07) | −0,01 (−0,03 bis 0,01) | 4 % |
| konzentration | −0,01 ± 0,00 | 0,22 (0,12 bis 0,41) | −0,01 (−0,04 bis 0,04) | 8 % |
| beurteilung | −0,01 ± 0,00 | 0,01 (−0,03 bis 0,10) | −0,00 (−0,02 bis 0,01) | 3 % |
| reflexion | −0,01 ± 0,00 | 0,20 (0,05 bis 0,32) | −0,02 (−0,10 bis 0,04) | 26 % |
| nachbereitung | −0,02 ± 0,00 | −0,01 (−0,07 bis 0,08) | −0,01 (−0,04 bis 0,02) | 6 % |
| entdeckbarkeit | −0,02 ± 0,01 | 1,42 (1,03 bis 1,78) | −0,04 (−0,11 bis 0,03) | 59 % |
| vorwissen | −0,02 ± 0,00 | 0,16 (−0,04 bis 0,35) | −0,01 (−0,07 bis 0,05) | 25 % |
| zusammenfuehrung | −0,02 ± 0,01 | 0,55 (0,33 bis 0,82) | −0,01 (−0,10 bis 0,08) | 31 % |
| phasenfolge | −0,03 ± 0,01 | 0,31 (0,07 bis 0,52) | −0,03 (−0,10 bis 0,06) | 96 % |
| aktivierung | −0,04 ± 0,01 | 0,13 (−0,04 bis 0,34) | −0,03 (−0,12 bis 0,06) | 42 % |
| abhaengigkeit | −0,04 ± 0,01 | 0,50 (0,15 bis 0,91) | −0,02 (−0,10 bis 0,07) | 71 % |
| zuweisung | −0,04 ± 0,00 | 0,03 (−0,04 bis 0,10) | −0,02 (−0,06 bis 0,01) | 8 % |
| gruppenbildung | −0,04 ± 0,01 | −0,12 (−0,31 bis 0,19) | 0,00 (−0,06 bis 0,08) | 34 % |
| zusammenarbeit | −0,05 ± 0,01 | 0,10 (−0,15 bis 0,47) | −0,05 (−0,14 bis 0,03) | 54 % |
| transfer | −0,06 ± 0,01 | 0,37 (0,11 bis 0,71) | −0,06 (−0,14 bis 0,04) | 39 % |
| gruppengroesse | −0,06 ± 0,00 | −0,02 (−0,17 bis 0,11) | −0,05 (−0,13 bis 0,01) | 46 % |
| affektives-ziel | −0,10 ± 0,01 | 1,16 (0,69 bis 1,83) | −0,06 (−0,14 bis 0,01) | 31 % |
| sozialformwechsel | −0,18 ± 0,01 | 0,11 (−0,12 bis 0,42) | −0,11 (−0,21 bis −0,00) | 48 % |
| granularitaet | −0,28 ± 0,01 | 0,03 (−0,29 bis 0,29) | −0,20 (−0,32 bis −0,02) | 49 % |

55 der 107 Merkmale haben einen Shapley-Wert unter 0,1.

| Gruppe | Shapley zusammen | Anteil am Erklärten |
|---|---:|---:|
| weitere Merkmale | 21,37 | 70 % |
| Kern der Stunde (7) | 4,11 | 13 % |
| Kette | 1,99 | 7 % |
| Ziel (2) | 1,30 | 4 % |
| Ansatz (gelesen) | 0,92 | 3 % |
| Rahmen | 0,82 | 3 % |

Seltene Merkmale (in weniger als 5 % der Fälle belegt, 14): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.

| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |
|---|---:|---:|---:|---:|
| gruppensituation | 3 % | 0,23 (0,02 bis 0,56) | 0,00 (−0,02 bis 0,02) | ja |
| unterschied | 3 % | 0,11 (0,03 bis 0,29) | −0,00 (−0,02 bis 0,01) | ja |
| zielstruktur | 1 % | 0,09 (0,04 bis 0,16) | 0,01 (−0,00 bis 0,03) | ja |
| heterogenitaet | 4 % | 0,08 (0,00 bis 0,19) | 0,01 (−0,02 bis 0,04) | nein |
| fehlvorstellungen | 3 % | 0,02 (−0,03 bis 0,08) | 0,01 (−0,01 bis 0,03) | nein |
| foerderbedarf | 3 % | 0,02 (−0,02 bis 0,09) | −0,00 (−0,02 bis 0,02) | nein |
| lernstandskenntnis | 0 % | 0,02 (−0,00 bis 0,09) | −0,00 (−0,01 bis 0,00) | nein |
| selbststaendigkeit | 3 % | 0,02 (−0,03 bis 0,14) | 0,00 (−0,02 bis 0,02) | nein |
| sicherung | 4 % | 0,02 (−0,03 bis 0,07) | −0,01 (−0,03 bis 0,01) | nein |
| beurteilung | 3 % | 0,01 (−0,03 bis 0,10) | −0,00 (−0,02 bis 0,01) | nein |
| personal | 1 % | 0,01 (0,00 bis 0,05) | −0,00 (−0,01 bis 0,00) | nein |
| aufwand | 0 % | −0,00 (−0,00 bis 0,00) | −0,00 (−0,00 bis 0,00) | nein |
| motivation | 0 % | −0,00 (−0,01 bis 0,01) | −0,00 (−0,00 bis 0,00) | nein |
| vorgaben | 1 % | 0,00 (−0,02 bis 0,14) | 0,00 (−0,00 bis 0,01) | nein |

Lauf: Seed 20261229, 100 Reihenfolgen, 50 Ziehungen, Glättung [5.0, 20.0, 100.0], Prüfsumme der Fälle b42d9abe992b9722a4283ef029849d49bc6eedea1ce42bb301fe5df08844965c, python 3.14.7, numpy 2.5.4.



## Wirkung in der App

### Kette und Ansatz (übernommen vom 29.12.2026)

#### Kette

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

#### Ansatz (unter den ersten zwei)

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


### Einzelmethoden und Großformen nach der Nachbewertung

- **Methodentabellen** je Falte ohne die gemessenen Fälle gelernt (abl+wlo samt Elementteil, `einfluss_nb.py falten`, fünf Falten nach Anbieter).
- **Gemessen:** WLO, 1.675 Fälle.
- **Treffer:**
  - Einzelmethoden: eine „passt gut“ bzw. verwendete Methode unter den ersten fünf
  - Großformen: unter den ersten drei

### Wirkung in der App, Maßstab „passt gut“

#### Einzelmethoden (unter den ersten fünf)

1675 Fälle, Treffer mit allen Merkmalen 66,00 (63,10 bis 69,60) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −66,00 (−69,70 bis −63,10) | < 0,001 | 100 % |
| Rahmen | 59,0 % | −13,20 (−17,20 bis −9,60) | < 0,001 | 100 % |
| weitere Merkmale | 54,1 % | −8,30 (−10,00 bis −7,00) | < 0,001 | 100 % |
| Ziel (2) | 31,9 % | −4,20 (−5,10 bis −3,00) | < 0,001 | 100 % |
| Kette | 20,7 % | −2,80 (−3,90 bis −1,90) | < 0,001 | 100 % |
| Ansatz (gelesen) | 6,3 % | −0,60 (−1,40 bis −0,10) | 0,397 | 77 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| planungsprofil | 50,7 % | −10,60 (−12,60 bis −8,20) | < 0,001 | 96 % |
| vorlauf | 36,2 % | −7,20 (−8,80 bis −5,30) | < 0,001 | 100 % |
| sozialform | 30,5 % | −5,60 (−7,20 bis −3,40) | < 0,001 | 100 % |
| hauptarbeitsform | 29,6 % | −5,80 (−6,60 bis −5,10) | < 0,001 | 100 % |
| phasenfolge | 28,5 % | −2,80 (−3,70 bis −1,80) | < 0,001 | 96 % |
| arbeitsgegenstand | 24,7 % | −3,10 (−4,00 bis −2,20) | < 0,001 | 100 % |
| bildungsstufe | 24,6 % | −1,40 (−3,50 bis 1,70) | 0,146 | 85 % |
| fachbereich | 23,0 % | −2,20 (−3,10 bis −1,40) | < 0,001 | 100 % |
| handlung | 21,2 % | −2,30 (−3,00 bis −1,20) | 0,002 | 100 % |
| stundenfunktion | 21,0 % | −2,70 (−3,70 bis −1,60) | < 0,001 | 100 % |
| stundenprodukt | 21,0 % | −2,70 (−3,60 bis −1,90) | < 0,001 | 100 % |
| kette | 20,7 % | −2,80 (−3,90 bis −2,00) | < 0,001 | 100 % |
| zielart | 19,5 % | −2,80 (−3,70 bis −1,90) | < 0,001 | 100 % |
| ausgangspunkt | 18,2 % | −1,40 (−2,50 bis −0,40) | 0,005 | 100 % |
| repraesentation | 16,4 % | −1,90 (−3,20 bis −1,10) | 0,004 | 99 % |
| material | 15,5 % | −2,40 (−3,30 bis −1,70) | 0,001 | 89 % |
| facharbeitsweise | 13,0 % | −0,50 (−1,30 bis 0,00) | 1 | 97 % |
| aufhaenger | 10,3 % | −1,40 (−1,90 bis −0,70) | 0,036 | 80 % |
| ausdruck | 10,1 % | −0,30 (−1,10 bis 0,60) | 1 | 86 % |
| weltbezug | 10,1 % | −1,00 (−1,60 bis −0,30) | 0,039 | 100 % |
| wissensquelle | 10,1 % | −1,00 (−1,80 bis −0,10) | 0,980 | 85 % |
| stoffumfang | 9,9 % | −0,50 (−1,00 bis 0,10) | 1 | 99 % |
| verfahren | 9,4 % | −0,30 (−0,90 bis 0,20) | 1 | 99 % |
| kompetenzbereich | 9,0 % | 0,40 (−0,10 bis 1,00) | 0,667 | 97 % |
| anleitung | 8,8 % | 0,00 (−0,60 bis 0,70) | 1 | 100 % |
| anlass | 8,4 % | 0,50 (−0,10 bis 1,10) | 1 | 91 % |
| praxis | 8,4 % | −1,40 (−2,10 bis −0,80) | 0,002 | 95 % |
| anwendungsfeld | 8,3 % | −0,60 (−1,10 bis −0,10) | 1 | 91 % |
| wissensart | 8,2 % | 0,10 (−0,50 bis 0,60) | 1 | 98 % |
| aktivitaet | 8,1 % | −0,60 (−1,20 bis 0,10) | 1 | 95 % |
| arbeitsteilung | 8,0 % | −1,10 (−2,00 bis 0,00) | 1 | 63 % |
| lernprozess | 7,7 % | −0,10 (−0,70 bis 0,50) | 1 | 100 % |
| komplexitaet | 7,3 % | 0,10 (−0,40 bis 0,70) | 1 | 91 % |
| fach | 7,2 % | −0,70 (−1,50 bis 0,10) | 1 | 91 % |
| lernwegorganisation | 7,2 % | −1,00 (−1,70 bis 0,00) | 1 | 76 % |
| lernzielniveau | 7,1 % | 0,10 (−0,60 bis 0,60) | 1 | 98 % |
| informationsverteilung | 7,0 % | 0,00 (−0,50 bis 0,60) | 1 | 94 % |
| spielform | 6,5 % | −1,10 (−2,00 bis −0,20) | 1 | 68 % |
| ansatz | 6,3 % | −0,60 (−1,40 bis −0,10) | 1 | 77 % |
| produktart | 6,2 % | −0,80 (−1,40 bis −0,30) | 1 | 78 % |
| anforderungsbereich | 6,1 % | 0,00 (−0,40 bis 0,40) | 1 | 95 % |
| sozialformwechsel | 5,9 % | −1,10 (−1,70 bis −0,40) | 1 | 48 % |
| lernort | 5,7 % | −1,10 (−2,10 bis −0,20) | 0,350 | 46 % |
| rolle | 5,6 % | −1,50 (−2,50 bis −0,80) | 0,007 | 79 % |
| erkenntnisweg | 5,4 % | −0,80 (−1,60 bis −0,10) | 1 | 61 % |
| untersuchung | 5,4 % | −0,90 (−1,80 bis −0,20) | 0,726 | 57 % |
| abhaengigkeit | 5,3 % | −0,30 (−1,10 bis 0,30) | 1 | 71 % |
| erfahrungslernen | 5,3 % | −0,50 (−1,00 bis 0,00) | 1 | 73 % |
| lernendenrolle | 5,1 % | −0,20 (−0,90 bis 0,50) | 1 | 64 % |
| input | 5,0 % | 0,10 (−0,90 bis 0,70) | 1 | 56 % |
| zusammenarbeit | 5,0 % | −1,00 (−1,60 bis −0,20) | 1 | 54 % |
| darstellungsform | 5,0 % | −1,30 (−2,30 bis −0,20) | 1 | 42 % |
| bewegungsmuster | 5,0 % | −0,50 (−1,90 bis 1,00) | 1 | 46 % |
| diskurs | 4,9 % | −0,60 (−1,30 bis −0,10) | 1 | 66 % |
| beteiligung | 4,9 % | −0,90 (−2,00 bis 0,10) | 1 | 54 % |
| regelung | 4,8 % | −0,40 (−1,20 bis 0,40) | 1 | 64 % |
| problemstruktur | 4,8 % | −0,60 (−1,50 bis 0,10) | 1 | 63 % |
| kreativitaet | 4,7 % | −0,60 (−1,50 bis −0,10) | 1 | 63 % |
| sprachanforderung | 4,7 % | −0,40 (−1,30 bis 0,30) | 1 | 68 % |
| strittigkeit | 4,7 % | 0,20 (−0,60 bis 0,90) | 1 | 78 % |
| aktivierung | 4,3 % | 0,20 (−0,80 bis 1,40) | 1 | 42 % |
| uebung | 4,2 % | 0,00 (−0,80 bis 0,90) | 1 | 51 % |
| ergebnistraeger | 4,1 % | −0,70 (−1,40 bis 0,00) | 1 | 59 % |
| oeffentlichkeit | 3,9 % | −0,80 (−1,70 bis 0,80) | 1 | 34 % |
| zerlegbarkeit | 3,9 % | −0,50 (−1,10 bis 0,10) | 1 | 54 % |
| granularitaet | 3,8 % | −0,70 (−1,50 bis 0,00) | 1 | 49 % |
| entdeckbarkeit | 3,5 % | −0,60 (−1,20 bis 0,00) | 1 | 59 % |
| perspektiven | 3,3 % | −1,20 (−2,00 bis −0,60) | 0,214 | 48 % |
| transfer | 3,3 % | 0,20 (−0,50 bis 0,90) | 1 | 39 % |
| reihenfolge | 3,2 % | −1,30 (−2,40 bis −0,20) | 0,955 | 34 % |
| zusammenfuehrung | 3,1 % | −1,10 (−2,50 bis −0,30) | 1 | 31 % |
| entscheidungsrecht | 2,7 % | −0,60 (−1,60 bis 0,50) | 1 | 40 % |
| informationsfluss | 2,7 % | −1,20 (−2,40 bis 0,10) | 1 | 28 % |
| gruppenbildung | 2,6 % | −0,40 (−1,30 bis 0,40) | 1 | 34 % |
| reflexion | 2,5 % | −0,40 (−1,40 bis 0,70) | 1 | 26 % |
| unterstuetzung | 2,5 % | −0,80 (−2,10 bis 0,30) | 1 | 22 % |
| problemfunktion | 2,3 % | −0,80 (−2,30 bis 0,80) | 1 | 22 % |
| vorwissen | 2,2 % | −1,00 (−2,00 bis 0,40) | 1 | 25 % |
| rueckmeldung | 2,1 % | −1,30 (−3,20 bis 0,60) | 1 | 20 % |
| vorliebe | 1,7 % | −2,20 (−4,60 bis −0,30) | 1 | 15 % |
| differenzierungsart | 1,5 % | −0,90 (−1,80 bis 0,00) | 1 | 26 % |
| rueckmeldeform | 1,5 % | −2,90 (−5,80 bis −0,90) | 1 | 16 % |
| loesungsweg | 1,4 % | −1,40 (−2,60 bis −0,20) | 1 | 18 % |
| interaktion | 1,3 % | 0,20 (0,00 bis 0,30) | 1 | 82 % |
| affektives-ziel | 1,1 % | −0,50 (−1,30 bis 0,10) | 1 | 31 % |
| differenzierung | 1,0 % | −0,20 (−0,70 bis 0,10) | 1 | 40 % |
| konzentration | 1,0 % | 0,60 (−0,90 bis 2,20) | 1 | 8 % |
| begleitziel | 0,8 % | −0,80 (−2,20 bis 0,10) | 1 | 19 % |
| zuweisung | 0,7 % | −0,30 (−1,70 bis 1,80) | 1 | 8 % |
| beurteilung | 0,5 % | −0,90 (−4,70 bis 1,40) | 1 | 3 % |
| wer-mit-wem | 0,4 % | 0,00 (−0,10 bis 0,10) | 1 | 65 % |
| unterschied | 0,4 % | −0,40 (−1,70 bis 0,00) | 1 | 3 % |
| sicherung | 0,4 % | 0,50 (−1,10 bis 2,90) | 1 | 4 % |
| fehlvorstellungen | 0,2 % | 0,00 (−1,80 bis 1,30) | 1 | 3 % |
| heterogenitaet | 0,2 % | 0,90 (−2,30 bis 2,50) | 1 | 4 % |
| sicherheit | 0,2 % | 0,40 (0,00 bis 1,70) | 1 | 5 % |
| nachbereitung | 0,1 % | −0,90 (−1,80 bis 0,00) | 1 | 6 % |
| selbststaendigkeit | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| gruppensituation | 0,1 % | −3,80 (−13,30 bis 0,00) | 1 | 3 % |
| lernstandskenntnis | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 46 % |
| vorgaben | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| zielstruktur | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| aufwand | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |

100 Merkmale ändern die Wahl, 7 gelesene nie.

#### Großformen (unter den ersten drei)

1675 Fälle, Treffer mit allen Merkmalen 86,40 (82,20 bis 89,20) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −86,40 (−89,30 bis −82,60) | < 0,001 | 100 % |
| Rahmen | 44,1 % | −7,80 (−10,60 bis −3,30) | < 0,001 | 100 % |
| weitere Merkmale | 39,8 % | −1,20 (−3,90 bis 2,30) | 0,750 | 100 % |
| Ziel (2) | 24,1 % | −2,60 (−5,00 bis −0,10) | 0,085 | 100 % |
| Kette | 16,9 % | 0,10 (−2,00 bis 2,00) | 1 | 100 % |
| Ansatz (gelesen) | 4,7 % | −1,10 (−2,70 bis 0,00) | 0,750 | 77 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| vorlauf | 39,3 % | −0,80 (−4,10 bis 1,90) | 1 | 100 % |
| planungsprofil | 35,5 % | −6,00 (−8,70 bis −1,30) | 0,054 | 96 % |
| sozialform | 29,1 % | −2,80 (−6,00 bis 1,00) | 1 | 100 % |
| hauptarbeitsform | 22,5 % | −6,80 (−9,50 bis −3,30) | 0,002 | 100 % |
| arbeitsgegenstand | 18,5 % | −3,00 (−5,00 bis −0,50) | 1 | 100 % |
| zielart | 18,2 % | −0,30 (−2,10 bis 1,30) | 1 | 100 % |
| fachbereich | 18,0 % | −1,10 (−2,70 bis 0,20) | 1 | 100 % |
| kette | 16,9 % | 0,10 (−2,10 bis 2,00) | 1 | 100 % |
| handlung | 16,2 % | −0,40 (−2,80 bis 2,30) | 1 | 100 % |
| bildungsstufe | 16,0 % | −0,60 (−2,80 bis 2,90) | 1 | 85 % |
| stundenprodukt | 15,9 % | 1,20 (0,00 bis 3,30) | 1 | 100 % |
| phasenfolge | 15,5 % | −1,80 (−3,40 bis −0,50) | 1 | 96 % |
| stundenfunktion | 11,6 % | 1,90 (0,80 bis 3,10) | 1 | 100 % |
| ausgangspunkt | 11,0 % | 0,50 (−0,50 bis 1,90) | 1 | 100 % |
| material | 11,0 % | −1,00 (−2,30 bis 0,30) | 1 | 89 % |
| repraesentation | 8,0 % | −0,80 (−2,40 bis 0,50) | 1 | 99 % |
| weltbezug | 7,9 % | 0,30 (−1,00 bis 1,80) | 1 | 100 % |
| facharbeitsweise | 7,6 % | −0,30 (−1,90 bis 1,40) | 1 | 97 % |
| praxis | 6,9 % | 0,30 (−1,60 bis 2,20) | 1 | 95 % |
| verfahren | 6,6 % | 0,00 (−1,20 bis 1,50) | 1 | 99 % |
| aufhaenger | 6,4 % | 0,40 (−1,00 bis 2,00) | 1 | 80 % |
| ausdruck | 6,3 % | −0,40 (−1,70 bis 0,90) | 1 | 86 % |
| rolle | 6,2 % | 0,40 (−1,30 bis 1,60) | 1 | 79 % |
| stoffumfang | 6,1 % | 0,30 (0,00 bis 1,20) | 1 | 99 % |
| lernwegorganisation | 5,9 % | 0,40 (−0,80 bis 1,90) | 1 | 76 % |
| lernprozess | 5,4 % | 0,00 (−1,20 bis 1,30) | 1 | 100 % |
| spielform | 5,4 % | 0,20 (−2,40 bis 3,50) | 1 | 68 % |
| fach | 5,3 % | 0,30 (−0,60 bis 1,80) | 1 | 91 % |
| beteiligung | 5,3 % | 0,60 (0,00 bis 1,60) | 1 | 54 % |
| informationsverteilung | 5,2 % | −0,30 (−1,30 bis 0,80) | 1 | 94 % |
| wissensquelle | 5,1 % | 0,00 (−1,40 bis 1,90) | 1 | 85 % |
| kompetenzbereich | 5,0 % | 0,00 (−1,10 bis 0,90) | 1 | 97 % |
| anforderungsbereich | 4,8 % | −0,30 (−1,30 bis 0,80) | 1 | 95 % |
| darstellungsform | 4,8 % | 1,90 (0,00 bis 3,80) | 1 | 42 % |
| anleitung | 4,7 % | 1,20 (0,30 bis 2,80) | 1 | 100 % |
| entdeckbarkeit | 4,7 % | −0,30 (−0,90 bis 0,00) | 1 | 59 % |
| ansatz | 4,7 % | −1,10 (−2,80 bis 0,00) | 1 | 77 % |
| aktivitaet | 4,5 % | 0,60 (−0,50 bis 2,20) | 1 | 95 % |
| anlass | 4,5 % | 0,70 (0,00 bis 2,10) | 1 | 91 % |
| anwendungsfeld | 4,5 % | −0,30 (−1,30 bis 1,00) | 1 | 91 % |
| komplexitaet | 4,5 % | 1,00 (−0,40 bis 2,50) | 1 | 91 % |
| lernzielniveau | 4,5 % | −0,50 (−1,70 bis 1,00) | 1 | 98 % |
| erfahrungslernen | 4,5 % | −0,80 (−1,60 bis 0,00) | 1 | 73 % |
| erkenntnisweg | 4,2 % | 0,60 (−1,10 bis 3,20) | 1 | 61 % |
| wissensart | 4,1 % | −0,30 (−1,70 bis 1,40) | 1 | 98 % |
| bewegungsmuster | 4,1 % | 0,70 (0,00 bis 2,80) | 1 | 46 % |
| arbeitsteilung | 3,9 % | −0,50 (−2,50 bis 2,00) | 1 | 63 % |
| produktart | 3,8 % | −0,40 (−1,60 bis 1,10) | 1 | 78 % |
| problemstruktur | 3,7 % | 0,50 (0,00 bis 1,30) | 1 | 63 % |
| untersuchung | 3,6 % | 0,80 (0,00 bis 3,00) | 1 | 57 % |
| abhaengigkeit | 3,3 % | 0,40 (0,00 bis 1,50) | 1 | 71 % |
| ergebnistraeger | 3,2 % | 1,80 (0,00 bis 4,20) | 1 | 59 % |
| kreativitaet | 3,2 % | 0,50 (0,00 bis 1,80) | 1 | 63 % |
| sozialformwechsel | 3,1 % | 0,70 (0,00 bis 2,50) | 1 | 48 % |
| zusammenarbeit | 3,0 % | 1,10 (0,00 bis 3,00) | 1 | 54 % |
| lernendenrolle | 3,0 % | −0,50 (−1,20 bis 0,00) | 1 | 64 % |
| strittigkeit | 2,9 % | 0,00 (−1,90 bis 2,80) | 1 | 78 % |
| reihenfolge | 2,9 % | −2,00 (−3,60 bis 0,00) | 1 | 34 % |
| oeffentlichkeit | 2,8 % | 0,70 (0,00 bis 2,70) | 1 | 34 % |
| regelung | 2,8 % | −0,50 (−1,20 bis 0,00) | 1 | 64 % |
| lernort | 2,7 % | 0,80 (0,00 bis 3,00) | 1 | 46 % |
| diskurs | 2,4 % | 0,00 (−0,90 bis 1,50) | 1 | 66 % |
| input | 2,4 % | 0,00 (0,00 bis 0,00) | 1 | 56 % |
| sprachanforderung | 2,3 % | −0,50 (−1,40 bis 0,00) | 1 | 68 % |
| aktivierung | 2,3 % | 0,00 (−2,10 bis 2,60) | 1 | 42 % |
| zerlegbarkeit | 2,3 % | 0,50 (0,00 bis 2,20) | 1 | 54 % |
| gruppenbildung | 2,2 % | 2,10 (0,00 bis 5,10) | 1 | 34 % |
| uebung | 2,0 % | −1,40 (−2,50 bis 0,00) | 1 | 51 % |
| transfer | 2,0 % | −1,10 (−2,20 bis 0,00) | 1 | 39 % |
| perspektiven | 1,8 % | 0,00 (0,00 bis 0,00) | 1 | 48 % |
| entscheidungsrecht | 1,7 % | −0,80 (−3,10 bis 0,00) | 1 | 40 % |
| granularitaet | 1,7 % | −1,10 (−2,50 bis 0,00) | 1 | 49 % |
| vorwissen | 1,7 % | −1,40 (−4,70 bis 0,00) | 1 | 25 % |
| unterstuetzung | 1,7 % | 0,00 (0,00 bis 0,00) | 1 | 22 % |
| problemfunktion | 1,7 % | −1,10 (−2,90 bis 0,00) | 1 | 22 % |
| loesungsweg | 1,6 % | 0,00 (0,00 bis 0,00) | 1 | 18 % |
| zusammenfuehrung | 1,5 % | 0,00 (0,00 bis 0,00) | 1 | 31 % |
| differenzierungsart | 1,4 % | 0,00 (−1,70 bis 2,50) | 1 | 26 % |
| informationsfluss | 1,4 % | 0,00 (0,00 bis 0,00) | 1 | 28 % |
| rueckmeldeform | 1,4 % | 0,00 (0,00 bis 0,00) | 1 | 16 % |
| rueckmeldung | 1,2 % | 1,60 (0,00 bis 5,70) | 1 | 20 % |
| differenzierung | 1,0 % | 0,00 (0,00 bis 0,00) | 1 | 40 % |
| begleitziel | 0,9 % | 0,00 (0,00 bis 0,00) | 1 | 19 % |
| vorliebe | 0,9 % | −1,80 (−6,20 bis 0,00) | 1 | 15 % |
| affektives-ziel | 0,7 % | −1,00 (−2,00 bis 0,00) | 1 | 31 % |
| reflexion | 0,7 % | 0,00 (0,00 bis 0,00) | 1 | 26 % |
| interaktion | 0,6 % | 0,40 (0,00 bis 1,40) | 1 | 82 % |
| konzentration | 0,5 % | 0,00 (0,00 bis 0,00) | 1 | 8 % |
| beurteilung | 0,4 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| zuweisung | 0,3 % | 2,70 (0,00 bis 6,80) | 1 | 8 % |
| fehlvorstellungen | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| heterogenitaet | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| sicherung | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| wer-mit-wem | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 65 % |
| nachbereitung | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| unterschied | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| zielstruktur | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| sicherheit | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| lernstandskenntnis | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 46 % |
| selbststaendigkeit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| vorgaben | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| gruppensituation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| aufwand | 0,0 % | – (– bis –) | 1 | 0 % |

99 Merkmale ändern die Wahl, 8 gelesene nie.

### Wirkung in der App, Maßstab „verwendet“

#### Einzelmethoden (unter den ersten fünf)

1675 Fälle, Treffer mit allen Merkmalen 64,80 (59,50 bis 71,90) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −64,80 (−71,80 bis −58,90) | < 0,001 | 100 % |
| Rahmen | 59,0 % | −10,80 (−14,00 bis −7,90) | < 0,001 | 100 % |
| weitere Merkmale | 54,1 % | −9,80 (−11,30 bis −8,20) | < 0,001 | 100 % |
| Ziel (2) | 31,9 % | −3,90 (−5,50 bis −2,80) | < 0,001 | 100 % |
| Kette | 20,7 % | −2,60 (−3,80 bis −1,70) | < 0,001 | 100 % |
| Ansatz (gelesen) | 6,3 % | −0,70 (−1,70 bis 0,20) | 0,135 | 77 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| planungsprofil | 50,7 % | −8,70 (−10,60 bis −6,10) | < 0,001 | 96 % |
| vorlauf | 36,2 % | −3,10 (−5,40 bis −1,20) | 0,004 | 100 % |
| sozialform | 30,5 % | −4,30 (−6,00 bis −2,40) | < 0,001 | 100 % |
| hauptarbeitsform | 29,6 % | −3,30 (−4,80 bis −2,30) | < 0,001 | 100 % |
| phasenfolge | 28,5 % | −3,20 (−4,50 bis −2,20) | < 0,001 | 96 % |
| arbeitsgegenstand | 24,7 % | −1,40 (−2,90 bis −0,30) | 1 | 100 % |
| bildungsstufe | 24,6 % | −1,00 (−3,20 bis 1,30) | 1 | 85 % |
| fachbereich | 23,0 % | −1,80 (−3,50 bis −0,30) | 0,164 | 100 % |
| handlung | 21,2 % | −2,50 (−3,30 bis −1,40) | 0,002 | 100 % |
| stundenfunktion | 21,0 % | −1,90 (−3,60 bis −0,60) | 0,044 | 100 % |
| stundenprodukt | 21,0 % | −1,40 (−2,70 bis −0,40) | 1 | 100 % |
| kette | 20,7 % | −2,60 (−3,80 bis −1,80) | 0,011 | 100 % |
| zielart | 19,5 % | −1,90 (−3,30 bis −1,00) | 0,437 | 100 % |
| ausgangspunkt | 18,2 % | −1,40 (−2,30 bis −0,50) | 0,255 | 100 % |
| repraesentation | 16,4 % | −2,30 (−3,70 bis −0,90) | < 0,001 | 99 % |
| material | 15,5 % | −2,60 (−3,90 bis −1,60) | 0,002 | 89 % |
| facharbeitsweise | 13,0 % | −1,10 (−1,90 bis −0,50) | 1 | 97 % |
| aufhaenger | 10,3 % | −0,70 (−1,60 bis 0,00) | 1 | 80 % |
| ausdruck | 10,1 % | −0,40 (−1,20 bis 0,40) | 1 | 86 % |
| weltbezug | 10,1 % | −0,40 (−1,00 bis 0,30) | 1 | 100 % |
| wissensquelle | 10,1 % | −0,20 (−0,70 bis 0,50) | 1 | 85 % |
| stoffumfang | 9,9 % | −0,40 (−1,10 bis 0,10) | 1 | 99 % |
| verfahren | 9,4 % | −0,80 (−1,40 bis −0,20) | 1 | 99 % |
| kompetenzbereich | 9,0 % | 0,00 (−0,60 bis 0,70) | 1 | 97 % |
| anleitung | 8,8 % | 0,10 (−0,50 bis 0,70) | 1 | 100 % |
| anlass | 8,4 % | 0,30 (−0,30 bis 0,90) | 1 | 91 % |
| praxis | 8,4 % | −1,30 (−2,10 bis −0,70) | 0,017 | 95 % |
| anwendungsfeld | 8,3 % | −0,50 (−1,00 bis 0,20) | 1 | 91 % |
| wissensart | 8,2 % | −0,50 (−1,10 bis 0,00) | 1 | 98 % |
| aktivitaet | 8,1 % | −0,80 (−1,70 bis −0,10) | 1 | 95 % |
| arbeitsteilung | 8,0 % | −1,30 (−2,30 bis −0,20) | 0,857 | 63 % |
| lernprozess | 7,7 % | −0,70 (−1,50 bis −0,10) | 1 | 100 % |
| komplexitaet | 7,3 % | 0,30 (−0,60 bis 1,10) | 1 | 91 % |
| fach | 7,2 % | −0,70 (−1,50 bis −0,10) | 1 | 91 % |
| lernwegorganisation | 7,2 % | 0,00 (−0,60 bis 0,80) | 1 | 76 % |
| lernzielniveau | 7,1 % | −0,20 (−0,90 bis 0,30) | 1 | 98 % |
| informationsverteilung | 7,0 % | −0,20 (−0,80 bis 0,50) | 1 | 94 % |
| spielform | 6,5 % | −1,30 (−2,20 bis −0,40) | 1 | 68 % |
| ansatz | 6,3 % | −0,70 (−1,70 bis 0,10) | 1 | 77 % |
| produktart | 6,2 % | −0,50 (−1,30 bis 0,20) | 1 | 78 % |
| anforderungsbereich | 6,1 % | −0,20 (−0,80 bis 0,40) | 1 | 95 % |
| sozialformwechsel | 5,9 % | −0,50 (−1,30 bis 0,30) | 1 | 48 % |
| lernort | 5,7 % | −0,60 (−1,90 bis 0,40) | 1 | 46 % |
| rolle | 5,6 % | −0,70 (−2,00 bis 0,00) | 1 | 79 % |
| erkenntnisweg | 5,4 % | −0,80 (−1,60 bis 0,00) | 1 | 61 % |
| untersuchung | 5,4 % | −0,70 (−1,80 bis 0,10) | 1 | 57 % |
| abhaengigkeit | 5,3 % | 0,00 (−0,70 bis 0,60) | 1 | 71 % |
| erfahrungslernen | 5,3 % | −0,60 (−1,70 bis 0,10) | 1 | 73 % |
| lernendenrolle | 5,1 % | −0,60 (−1,20 bis 0,20) | 1 | 64 % |
| input | 5,0 % | 0,70 (−0,30 bis 1,50) | 1 | 56 % |
| zusammenarbeit | 5,0 % | −0,80 (−1,50 bis 0,10) | 1 | 54 % |
| darstellungsform | 5,0 % | −1,50 (−2,70 bis −0,40) | 1 | 42 % |
| bewegungsmuster | 5,0 % | −0,70 (−1,80 bis 0,60) | 1 | 46 % |
| diskurs | 4,9 % | −0,80 (−1,80 bis 0,10) | 1 | 66 % |
| beteiligung | 4,9 % | −0,40 (−1,40 bis 0,40) | 1 | 54 % |
| regelung | 4,8 % | −0,50 (−1,40 bis 0,30) | 1 | 64 % |
| problemstruktur | 4,8 % | −0,80 (−1,70 bis 0,00) | 1 | 63 % |
| kreativitaet | 4,7 % | −0,70 (−1,60 bis 0,00) | 1 | 63 % |
| sprachanforderung | 4,7 % | −0,40 (−1,20 bis 0,20) | 1 | 68 % |
| strittigkeit | 4,7 % | 0,20 (−0,40 bis 0,60) | 1 | 78 % |
| aktivierung | 4,3 % | 0,10 (−1,10 bis 1,80) | 1 | 42 % |
| uebung | 4,2 % | 0,20 (−0,50 bis 1,00) | 1 | 51 % |
| ergebnistraeger | 4,1 % | −0,70 (−1,80 bis 0,30) | 1 | 59 % |
| oeffentlichkeit | 3,9 % | −0,30 (−2,10 bis 1,10) | 1 | 34 % |
| zerlegbarkeit | 3,9 % | −1,00 (−1,70 bis −0,50) | 0,977 | 54 % |
| granularitaet | 3,8 % | −1,10 (−2,50 bis −0,10) | 1 | 49 % |
| entdeckbarkeit | 3,5 % | 0,30 (−0,40 bis 1,00) | 1 | 59 % |
| perspektiven | 3,3 % | −0,50 (−1,70 bis 0,50) | 1 | 48 % |
| transfer | 3,3 % | 0,70 (−0,30 bis 1,70) | 1 | 39 % |
| reihenfolge | 3,2 % | −1,30 (−2,60 bis 0,10) | 1 | 34 % |
| zusammenfuehrung | 3,1 % | −0,90 (−2,60 bis 0,10) | 1 | 31 % |
| entscheidungsrecht | 2,7 % | −0,50 (−1,40 bis 0,40) | 1 | 40 % |
| informationsfluss | 2,7 % | −1,20 (−2,40 bis 0,00) | 1 | 28 % |
| gruppenbildung | 2,6 % | 0,00 (−0,70 bis 1,00) | 1 | 34 % |
| reflexion | 2,5 % | −0,70 (−2,00 bis 1,10) | 1 | 26 % |
| unterstuetzung | 2,5 % | −0,80 (−2,40 bis 0,60) | 1 | 22 % |
| problemfunktion | 2,3 % | −1,00 (−2,40 bis 0,60) | 1 | 22 % |
| vorwissen | 2,2 % | −0,70 (−1,80 bis 0,50) | 1 | 25 % |
| rueckmeldung | 2,1 % | −1,70 (−4,00 bis 0,40) | 1 | 20 % |
| vorliebe | 1,7 % | −2,80 (−4,80 bis −0,80) | 1 | 15 % |
| differenzierungsart | 1,5 % | −0,80 (−2,00 bis 0,10) | 1 | 26 % |
| rueckmeldeform | 1,5 % | −2,10 (−5,00 bis −0,10) | 1 | 16 % |
| loesungsweg | 1,4 % | −0,70 (−2,10 bis 0,30) | 1 | 18 % |
| interaktion | 1,3 % | 0,20 (0,00 bis 0,40) | 1 | 82 % |
| affektives-ziel | 1,1 % | −1,10 (−2,40 bis 0,00) | 1 | 31 % |
| differenzierung | 1,0 % | −0,20 (−0,60 bis 0,00) | 1 | 40 % |
| konzentration | 1,0 % | 0,10 (−1,00 bis 1,50) | 1 | 8 % |
| begleitziel | 0,8 % | −0,70 (−2,20 bis 0,40) | 1 | 19 % |
| zuweisung | 0,7 % | 0,00 (−1,10 bis 1,50) | 1 | 8 % |
| beurteilung | 0,5 % | −1,10 (−6,40 bis 2,80) | 1 | 3 % |
| wer-mit-wem | 0,4 % | 0,00 (−0,20 bis 0,00) | 1 | 65 % |
| unterschied | 0,4 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| sicherung | 0,4 % | 1,60 (0,00 bis 6,70) | 1 | 4 % |
| fehlvorstellungen | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| heterogenitaet | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| sicherheit | 0,2 % | −0,20 (−0,70 bis 0,00) | 1 | 5 % |
| nachbereitung | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| selbststaendigkeit | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| gruppensituation | 0,1 % | −2,30 (−11,50 bis 0,00) | 1 | 3 % |
| lernstandskenntnis | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 46 % |
| vorgaben | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| zielstruktur | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| aufwand | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |

100 Merkmale ändern die Wahl, 7 gelesene nie.

#### Großformen (unter den ersten drei)

1675 Fälle, Treffer mit allen Merkmalen 81,00 (76,20 bis 86,40) %.

| Gruppe weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| Kern der Stunde (7) | 100,0 % | −81,00 (−86,50 bis −76,10) | < 0,001 | 100 % |
| Rahmen | 44,1 % | −3,80 (−6,70 bis 0,00) | 0,307 | 100 % |
| weitere Merkmale | 39,8 % | −2,40 (−6,20 bis 1,70) | 0,438 | 100 % |
| Ziel (2) | 24,1 % | −3,40 (−5,80 bis −0,80) | 0,195 | 100 % |
| Kette | 16,9 % | −1,00 (−2,10 bis 0,00) | 1 | 100 % |
| Ansatz (gelesen) | 4,7 % | −0,60 (−2,20 bis 0,00) | 1 | 77 % |

| Merkmal weggelassen | erste Wahl wechselt | Treffer (Prozentpunkte) | p nach Holm | belegt |
|---|---:|---:|---:|---:|
| vorlauf | 39,3 % | −2,40 (−5,60 bis 0,00) | 1 | 100 % |
| planungsprofil | 35,5 % | −2,40 (−5,10 bis 1,70) | 1 | 96 % |
| sozialform | 29,1 % | −5,80 (−9,70 bis −0,30) | 1 | 100 % |
| hauptarbeitsform | 22,5 % | −3,80 (−6,70 bis −0,60) | 1 | 100 % |
| arbeitsgegenstand | 18,5 % | −4,30 (−6,60 bis −1,70) | 1 | 100 % |
| zielart | 18,2 % | −1,40 (−3,10 bis 0,00) | 1 | 100 % |
| fachbereich | 18,0 % | −1,00 (−2,90 bis 0,80) | 1 | 100 % |
| kette | 16,9 % | −1,00 (−2,20 bis 0,00) | 1 | 100 % |
| handlung | 16,2 % | −0,50 (−3,00 bis 2,90) | 1 | 100 % |
| bildungsstufe | 16,0 % | 0,00 (−3,30 bis 4,40) | 1 | 85 % |
| stundenprodukt | 15,9 % | 0,70 (−1,20 bis 3,50) | 1 | 100 % |
| phasenfolge | 15,5 % | −2,00 (−3,80 bis −0,50) | 1 | 96 % |
| stundenfunktion | 11,6 % | 0,00 (−1,00 bis 1,80) | 1 | 100 % |
| ausgangspunkt | 11,0 % | 0,20 (−1,80 bis 2,90) | 1 | 100 % |
| material | 11,0 % | −0,60 (−2,60 bis 1,60) | 1 | 89 % |
| repraesentation | 8,0 % | −0,20 (−1,40 bis 1,40) | 1 | 99 % |
| weltbezug | 7,9 % | −0,50 (−1,90 bis 1,40) | 1 | 100 % |
| facharbeitsweise | 7,6 % | −1,00 (−2,60 bis 0,00) | 1 | 97 % |
| praxis | 6,9 % | 0,50 (−2,00 bis 3,70) | 1 | 95 % |
| verfahren | 6,6 % | −0,50 (−1,10 bis 0,00) | 1 | 99 % |
| aufhaenger | 6,4 % | 0,00 (−1,70 bis 1,60) | 1 | 80 % |
| ausdruck | 6,3 % | −0,30 (−0,70 bis 0,00) | 1 | 86 % |
| rolle | 6,2 % | 0,00 (0,00 bis 0,00) | 1 | 79 % |
| stoffumfang | 6,1 % | 0,50 (0,00 bis 1,60) | 1 | 99 % |
| lernwegorganisation | 5,9 % | 0,60 (−1,20 bis 3,60) | 1 | 76 % |
| lernprozess | 5,4 % | −0,20 (−1,50 bis 1,50) | 1 | 100 % |
| spielform | 5,4 % | 0,00 (−2,90 bis 4,20) | 1 | 68 % |
| fach | 5,3 % | −0,50 (−1,20 bis 0,00) | 1 | 91 % |
| beteiligung | 5,3 % | 0,90 (0,00 bis 2,80) | 1 | 54 % |
| informationsverteilung | 5,2 % | −1,60 (−2,90 bis 0,00) | 1 | 94 % |
| wissensquelle | 5,1 % | 0,60 (−1,20 bis 3,20) | 1 | 85 % |
| kompetenzbereich | 5,0 % | 0,50 (0,00 bis 1,70) | 1 | 97 % |
| anforderungsbereich | 4,8 % | −0,80 (−1,90 bis 0,00) | 1 | 95 % |
| darstellungsform | 4,8 % | −0,60 (−1,60 bis 0,00) | 1 | 42 % |
| anleitung | 4,7 % | 1,20 (−0,20 bis 3,60) | 1 | 100 % |
| entdeckbarkeit | 4,7 % | 0,00 (0,00 bis 0,00) | 1 | 59 % |
| ansatz | 4,7 % | −0,60 (−2,00 bis 0,00) | 1 | 77 % |
| aktivitaet | 4,5 % | 0,20 (−0,50 bis 1,90) | 1 | 95 % |
| anlass | 4,5 % | 0,00 (−1,80 bis 1,60) | 1 | 91 % |
| anwendungsfeld | 4,5 % | −0,50 (−1,90 bis 0,00) | 1 | 91 % |
| komplexitaet | 4,5 % | 0,50 (−1,00 bis 3,00) | 1 | 91 % |
| lernzielniveau | 4,5 % | −0,50 (−1,10 bis 0,00) | 1 | 98 % |
| erfahrungslernen | 4,5 % | −1,10 (−2,20 bis 0,00) | 1 | 73 % |
| erkenntnisweg | 4,2 % | 0,00 (−1,90 bis 2,90) | 1 | 61 % |
| wissensart | 4,1 % | −1,70 (−3,30 bis 0,00) | 1 | 98 % |
| bewegungsmuster | 4,1 % | 0,60 (−1,20 bis 4,50) | 1 | 46 % |
| arbeitsteilung | 3,9 % | −2,30 (−4,40 bis 0,00) | 1 | 63 % |
| produktart | 3,8 % | −0,60 (−2,20 bis 0,00) | 1 | 78 % |
| problemstruktur | 3,7 % | 0,00 (0,00 bis 0,00) | 1 | 63 % |
| untersuchung | 3,6 % | 0,00 (0,00 bis 0,00) | 1 | 57 % |
| abhaengigkeit | 3,3 % | 0,00 (−1,40 bis 2,30) | 1 | 71 % |
| ergebnistraeger | 3,2 % | 1,60 (0,00 bis 5,50) | 1 | 59 % |
| kreativitaet | 3,2 % | 0,00 (0,00 bis 0,00) | 1 | 63 % |
| sozialformwechsel | 3,1 % | 0,00 (0,00 bis 0,00) | 1 | 48 % |
| zusammenarbeit | 3,0 % | 0,00 (0,00 bis 0,00) | 1 | 54 % |
| lernendenrolle | 3,0 % | −0,80 (−1,70 bis 0,00) | 1 | 64 % |
| strittigkeit | 2,9 % | −1,40 (−3,20 bis 0,00) | 1 | 78 % |
| reihenfolge | 2,9 % | −2,90 (−5,20 bis 0,00) | 1 | 34 % |
| oeffentlichkeit | 2,8 % | 0,00 (0,00 bis 0,00) | 1 | 34 % |
| regelung | 2,8 % | 0,00 (−1,50 bis 2,10) | 1 | 64 % |
| lernort | 2,7 % | 0,60 (−1,30 bis 3,70) | 1 | 46 % |
| diskurs | 2,4 % | 0,00 (−1,30 bis 2,20) | 1 | 66 % |
| input | 2,4 % | 0,00 (0,00 bis 0,00) | 1 | 56 % |
| sprachanforderung | 2,3 % | −0,80 (−2,10 bis 0,00) | 1 | 68 % |
| aktivierung | 2,3 % | 1,20 (0,00 bis 3,50) | 1 | 42 % |
| zerlegbarkeit | 2,3 % | 0,00 (0,00 bis 0,00) | 1 | 54 % |
| gruppenbildung | 2,2 % | 2,00 (0,00 bis 6,90) | 1 | 34 % |
| uebung | 2,0 % | −2,30 (−4,10 bis 0,00) | 1 | 51 % |
| transfer | 2,0 % | −1,20 (−3,00 bis 0,00) | 1 | 39 % |
| perspektiven | 1,8 % | −0,40 (−0,90 bis 0,00) | 1 | 48 % |
| entscheidungsrecht | 1,7 % | −1,40 (−5,10 bis 0,00) | 1 | 40 % |
| granularitaet | 1,7 % | −0,90 (−2,10 bis 0,00) | 1 | 49 % |
| vorwissen | 1,7 % | 2,30 (0,00 bis 5,80) | 1 | 25 % |
| unterstuetzung | 1,7 % | 0,00 (0,00 bis 0,00) | 1 | 22 % |
| problemfunktion | 1,7 % | −1,70 (−4,10 bis 0,00) | 1 | 22 % |
| loesungsweg | 1,6 % | 4,20 (0,00 bis 12,00) | 1 | 18 % |
| zusammenfuehrung | 1,5 % | 0,00 (0,00 bis 0,00) | 1 | 31 % |
| differenzierungsart | 1,4 % | −1,30 (−3,00 bis 0,00) | 1 | 26 % |
| informationsfluss | 1,4 % | 0,00 (0,00 bis 0,00) | 1 | 28 % |
| rueckmeldeform | 1,4 % | 0,00 (0,00 bis 0,00) | 1 | 16 % |
| rueckmeldung | 1,2 % | 2,90 (0,00 bis 10,50) | 1 | 20 % |
| differenzierung | 1,0 % | 0,00 (0,00 bis 0,00) | 1 | 40 % |
| begleitziel | 0,9 % | 0,00 (0,00 bis 0,00) | 1 | 19 % |
| vorliebe | 0,9 % | 0,00 (0,00 bis 0,00) | 1 | 15 % |
| affektives-ziel | 0,7 % | −1,40 (−2,80 bis 0,00) | 1 | 31 % |
| reflexion | 0,7 % | 0,00 (0,00 bis 0,00) | 1 | 26 % |
| interaktion | 0,6 % | 0,00 (0,00 bis 0,00) | 1 | 82 % |
| konzentration | 0,5 % | 0,00 (0,00 bis 0,00) | 1 | 8 % |
| beurteilung | 0,4 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| zuweisung | 0,3 % | 0,00 (0,00 bis 0,00) | 1 | 8 % |
| fehlvorstellungen | 0,2 % | – (– bis –) | 1 | 3 % |
| heterogenitaet | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| sicherung | 0,2 % | 0,00 (0,00 bis 0,00) | 1 | 4 % |
| wer-mit-wem | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 65 % |
| nachbereitung | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 6 % |
| unterschied | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| zielstruktur | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| sicherheit | 0,1 % | 0,00 (0,00 bis 0,00) | 1 | 5 % |
| lernstandskenntnis | 0,1 % | – (– bis –) | 1 | 0 % |
| gruppengroesse | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 46 % |
| selbststaendigkeit | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| vorgaben | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| foerderbedarf | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| personal | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 1 % |
| gruppensituation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 3 % |
| motivation | 0,0 % | 0,00 (0,00 bis 0,00) | 1 | 0 % |
| aufwand | 0,0 % | – (– bis –) | 1 | 0 % |

99 Merkmale ändern die Wahl, 8 gelesene nie.



## Grenzen

- **Gemeinsame Quelle.** Merkmale, Urteile und Phasenfelder stammen von Claude-Modellen, nicht von Menschen.
  - Sonnet 5.5, gegengelesen mit Opus 5.5.
  - Gewichtetes Kappa der Urteile 0,85 bis 0,87, der Phasenfelder 0,56 bis 0,87.
  - Die Merkmale der künstlichen Abläufe sind die Vorgaben der Erzeugung, nicht gelesen.
- **Kandidaten der Urteile.** Sie kamen zum Teil aus der App (die ersten acht nach dem Wert). Die Zielmenge „passt gut“ ist daher nicht unabhängig von der heutigen Wahl. Methoden ohne Urteil zählen als nicht passend.
- **Glättung abweichend vom Messplan**, aus Rechenzeit, vor der Auswertung:
  - überall 100 Reihenfolgen und 50 Ziehungen
  - geplant waren 200 Reihenfolgen und 100 Ziehungen bei Methoden und Großformen
  - Die Standardfehler von Shapley sind entsprechend etwas größer.
- **Phasenfunktion und Lernfunktion hängen eng zusammen** (Übereinstimmung 76,9 %). Deshalb steht bei den Phasen auch der Anteil aus den Merkmalen der Stunde allein.
- **Lineares Modell.** Ridge sieht keine Wechselwirkungen.
- **Kern als Gruppe in der App.** Ohne ihn greifen die Methodenwerte nicht (siehe oben). Die Zahl ist ein Grenzfall, kein Anteil.
- **Testfälle** (710) sind in keinem Satz und wurden nicht gelesen.
