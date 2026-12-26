# Nachbildungstest, Schlussvergleich: Was haben Ketten- und Methodenwahl gebracht? (26.12.2026)

Verglichen werden der Ausgangsstand 49c23f0 und main 1b98ebf9 (PR 118, 121, 123, 124, 126, 127) an denselben Fällen, Etiketten und Maßen. Verfahren und
Ausgangswerte: [Nachbildungstest](2026-12-26-nachbildungstest.md). Alle Etiketten und Urteile stammen von Claude-Modellen, kein Mensch hat sie geprüft.

## Ergebnis in Kürze
- **Den groben Ablauf trifft die App in etwa drei von vier Fällen:** passende Kette bei WLO 75 %, bei synthetischen Abläufen 78 %.
- **Synthetisch ist sie deutlich besser geworden** (66 auf 78 %), vor allem in der Hochschule. Bei WLO hat sich die Kettenwahl nicht gesichert verändert.
- **Die tatsächlich verwendeten Methoden trifft sie etwa doppelt so oft, aber weiter selten:** gut 7 % stehen im Plan, mit Alternativen 13 bis 17 %.
- **Inhaltlich grob derselbe Unterricht ist es bei 26 von 100 WLO-Stunden,** vorher 20, beim Plan eines fremden Falls 9. Der Zuwachs ist nicht gesichert (p = 0,11).

## Zahlen
In Klammern der 95-%-Bereich der Differenz je Fall in Prozentpunkten.

| | WLO vorher | nachher | Differenz | synthetisch vorher | nachher | Differenz |
|---|---:|---:|---|---:|---:|---|
| passende Kette | 75,8 % | 74,9 % | −0,9 (−3,3 bis 1,5) | 66,0 % | 77,8 % | +11,8 (10,5 bis 13,1) |
| grob nachgebildet (Kette und Phasenfolge ab 2/3) | 62,2 % | 61,1 % | −1,1 (−3,5 bis 1,1) | 59,0 % | 71,0 % | +12,0 (10,8 bis 13,4) |
| verwendete Methoden im Plan | 3,6 % | 7,1 % | +3,5 (2,2 bis 4,9) | 3,9 % | 7,4 % | +3,5 (3,1 bis 3,9) |
| mit angebotenen Alternativen | 9,8 % | 13,2 % | +3,4 (1,9 bis 4,9) | 11,1 % | 17,4 % | +6,3 (5,8 bis 6,8) |
| Zeitanteile der Phasengruppen | 0,64 | 0,62 | −0,02 (−0,04 bis −0,01) | 0,69 | 0,70 | +0,01 (0,01 bis 0,02) |

WLO: 458 Fälle (Methoden 429, Zeit 231). Synthetisch: 3.395 Fälle (Methoden 3.372, Zeit 3.076).

**Zum Einordnen, neuer Stand**

| | Kette WLO | Methoden WLO | Kette synthetisch | Methoden synthetisch |
|---|---:|---:|---:|---:|
| App | 74,9 % | 7,1 % | 77,8 % | 7,4 % |
| App, Kette vorgegeben | 99,8 % | 7,3 % | 93,2 % | 8,1 % |
| immer Konzeptaufbau | 54,6 % | 5,7 % | 34,5 % | 9,6 % |
| Plan eines fremden Falls | 32,1 % | 3,5 % | 17,9 % | 4,8 % |

Zwei echte Abläufe mit gleicher Kette teilen selbst nur 14 % (WLO) und 26 % (synthetisch) ihrer Methoden. Mehr ist also auch von einem guten Plan nicht zu
erwarten. Synthetisch trifft ein immer gleicher Konzeptaufbau die Methoden sogar etwas öfter als die App.

**Inhaltlicher Vergleich** (100 WLO-Stunden wie im Ausgangsstand, Sonnet, alter und neuer Plan im selben Durchgang verdeckt nebeneinander)

| | Ablauf grob gleich | Tätigkeit im Hauptteil verwandt | beides |
|---|---:|---:|---:|
| App, neuer Stand | 36 % | 33 % | 26 % |
| App, Ausgangsstand | 32 % | 31 % | 20 % |
| App, Kette vorgegeben | 46 % | 41 % | 34 % |
| Plan eines fremden Falls | 16 % | 17 % | 9 % |

Neu gegen alt: 8 Stunden gewonnen, 2 verloren. Häufigste Abweichung bleibt die Tätigkeit im Hauptteil (47 von 100), dann eine unpassende Methode (23).

**Passende Kette je Bildungsstufe, synthetisch:** Hochschule 46 auf 79 %, Elementarbereich 37 auf 53 %, Sekundarstufe II 73 auf 83 %, Erwachsenenbildung 74 auf 82 %,
Sekundarstufe I 79 auf 85 %, Berufsbildung 72 auf 77 %, Primarstufe 81 auf 85 %.

## Wo noch Verbesserungsbedarf ist
1. **WLO: Im Zweifel wird es Konzeptaufbau.** Fast alle häufigen Verwechslungen enden dort. Am schwächsten sind Prozedur (35 %, 20 Fälle), Spiel (44 %, 9),
   Projekt (46 %, 13), Quellenarbeit (50 %, 10) und Bewegungsfertigkeit (54 %, 13). Die Fallzahlen sind klein.
2. **Alltagsmethoden fehlen in den Plänen.** WLO-Stunden nutzen Ergebnissicherung im Plenum in 157 Fällen (App 11), Klassendiskussion 42 (0), Lehrervortrag
   42 (2), Brainstorming 42 (5). In den synthetischen Abläufen kommt das Exit-Ticket 2.438-mal vor, in den Plänen 59-mal.
3. **Einige Methoden kommen viel zu oft:** Blitz-Anwendung 148-mal bei WLO (echt nie), Abrufquiz 125 (3), Numbered Heads Together 90 (0). Das kann didaktisch gewollt sein,
   weil die App wirksame Methoden bevorzugt; dem üblichen Unterricht entspricht es nicht. Ob üblich oder wirksam Vorrang hat, ist eine fachliche Entscheidung.
4. **Angebote für unter Dreijährige:** Nur 20 % passen (105 Fälle), in den meisten übrigen schlägt die App statt eines Ablaufs nur eine einzelne Phase vor.
   Insgesamt bekommen 201 von 3.441 synthetischen Fällen keinen Ablauf.

## Grenzen
- **Ähnlich heißt nicht gut.** Zu einer Anfrage gibt es mehrere gute Stunden; der Test misst nur die Nähe zum vorhandenen Ablauf.
- Bei den synthetischen Abläufen entstanden Anfrage, Kette und Merkmale im selben Aufruf, und die neue Kettentabelle ist an anderen Abläufen derselben Herkunft gelernt.
  Der Zuwachs ist dort deshalb eher zu günstig. WLO ist der strengere Maßstab, und dort gibt es bei der Kette keinen gesicherten Gewinn.
- WLO wurde mit Tabellen gerechnet, die ohne die geprüften Fälle gelernt sind. Die Lernphase je Methode in `data/methodenwerte.json` war an allen synthetischen
  Abläufen gezählt; für diesen Test wurde sie ohne die 3.441 Prüffälle neu gezählt.
- Gemessen ohne das Textmodell des Servers; im Betrieb können einzelne Methoden abweichen. Die 100 Stunden wurden diesmal nicht doppelt beurteilt.

## Dateien
`evaluation/nachbildung/schluss-*.json`, `staende-wlo.json`, `staende-synth.json`; Skript `scripts/nachbildung/staende.py`. Pläne und Einzelurteile liegen im
Projektordner unter `nachbildung/end-1b98ebf9`.
