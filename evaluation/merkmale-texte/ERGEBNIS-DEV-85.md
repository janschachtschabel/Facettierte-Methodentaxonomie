# GeistBERT mit 85 Merkmalen: Vergleichsläufe (27.12.2026)

Vorab festgelegt in `evaluation/kettenfix/setfit/AUFTRAG-GPU-ALLES.md`. Vier Läufe auf GPU 0 der Workstation: `dev-alles` (nicht genannte Merkmale als eigener Wert „keine-angabe“) und `dev-maske` (nicht genannte Merkmale ohne Etikett), Seeds 42 und 7, 3 Epochen, je rund 40 Minuten. Gemessen an den 400 WLO-Entwicklungsfällen; die sechs Differenzierungsmerkmale zusätzlich an den 200 geschriebenen Prüftexten (BE, Vorhersagedateien `-s2`). Die 710 Testfälle wurden nicht berührt.

## Ergebnis

| Maß | dev-alles | dev-maske |
|---|---:|---:|
| Erkennen, ob ein Merkmal genannt ist (F1, Mittel ab 20 Nennungen) | 0,72 | 0,57 |
| Wert, wenn genannt (Maß 3) | 87,1 % | 87,1 % |
| von Sonnet bestätigte Werte, die GeistBERT behauptet | 75 % | 39 % |
| neue Merkmale ohne Sprachmodell lesbar (≥ 70 %, ≥ 20 Angaben), Seed 42 / 7 | 43 / 47 | 6 / 7 |

Regel 1: Beim Wert liegt `dev-maske` nicht mehr als 2 Punkte vorn, also gilt `dev-alles`. Ohne den Wert „keine-angabe“ lernt das Modell nicht, wann ein Merkmal fehlt, und behauptet zu viel.

Regel 2, alte Merkmale gegen das veröffentlichte Modell (`dev-basis`, gepaart, 95-%-Bereich per Bootstrap):
- 20 alte Merkmale (Auswertung auf der Workstation): im Mittel +0,27 Punkte (−0,32 bis +0,85), schwächstes Kettenmerkmal stundenprodukt −0,74 (−2,68 bis +1,08). `dev-maske`: −0,71, handlung −2,93.
- Nachgerechnet hier an den neun Kettenmerkmalen mit den Etiketten von 399 Fällen: +0,35 (−0,45 bis +1,15), kein Merkmal schlechter als −0,63 (`messung-dev-85-kettenmerkmale.json`).

Damit darf das neue Modell die alten Merkmale übernehmen.

Regel 3: In beiden Seeds lesbar sind 41 der 59 Textmerkmale und von den sechs Differenzierungsmerkmalen differenzierungsart und zuweisung (BE 85–89 %, Entwicklungsfälle 79–94 %). Grenzfälle mit nur einem Seed: transfer, spielform, informationsverteilung, bewegungsmuster; sie entscheidet der Endlauf mit drei Seeds. unterschied, zielstruktur, lernstandskenntnis und heterogenitaet bleiben Vorschlag mit Rückfrage (zu wenige Entwicklungsfälle, an BE 73–99 %). Sprachmodell, Formular oder Rückfrage brauchen weiter begleitziel, reihenfolge, untersuchung, input, reflexion, entscheidungsrecht, loesungsweg, rolle, regelung, sicherung, rueckmeldung, rueckmeldeform, beurteilung und unterstuetzung. Zum Vergleich: Haiku schafft die Schwelle bei 12 von 65 Merkmalen.

Je Merkmal: `messung-dev-85-neue-merkmale.json`. Gold sind die Sonnet-Lesungen GE-G1 bis G3 und GD-E, also keine menschlichen Urteile.

## Nächster Schritt

Endläufe mit `alles/`, Seeds 42, 7 und 13, alle Trainingsfälle, einmal gemessen an den 710 Testfällen und den 6.863 zurückgehaltenen Abläufen.
