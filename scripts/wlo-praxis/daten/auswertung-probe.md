# Probe der WLO-Auswertung (25.12.2026)

149 Einträge: 100 zufällige Abläufe und 49 Testfälle (ein gezogener Testfall hat unter 600 Zeichen Text). Modell claude-sonnet-5-6, Aufwand low, Stapel 8.

## Form und Verbrauch

| | |
|---|---|
| gültig | 149 von 149; im ersten Anlauf 1 ungültig, bei der Wiederholung gültig |
| Elemente | 1.132 gültig, 3 verworfen (leere Kennung mit Passung 2 oder 3; Skript danach korrigiert) |
| Tokens je Eintrag | 9.024: neue Eingabe 0,3, Cache schreiben 3.574, Cache lesen 4.632, Ausgabe 817 (davon Denken 197) |
| Tokens gesamt | 1.344.522 |
| Wochenkontingent | vorher 72 %, nachher 73 % |
| Dauer | 141 Einträge in 4,9 Minuten bei 2 bis 3 Aufrufen |

Hochrechnung auf die übrigen 4.681 Einträge: rund 42 Mio. Tokens, knapp 3 Stunden. Beim Kontingent schätzungsweise 6 bis 7 Punkte, gerechnet mit dem Verbrauch je Punkt aus dem großen Lauf (Cache lesen 0,1, Cache schreiben 2, Ausgabe 5 gewichtet). Die Texte der übrigen Einträge sind im Mittel 10 % kürzer als in der Probe.

## Art

| | Abläufe | Testfälle |
|---|---|---|
| brauchbar | 84 von 100 | 49 von 49 |
| stunde | 29 | 24 |
| reihe-stunde | 7 | 18 |
| reihe | 28 | 7 |
| aktivitaet | 17 | 0 |
| methode | 3 | 0 |
| Text passt nicht zum Titel | 1 | 0 |
| keine Kette | 11 | 0 |

## Testfälle gegen Gold

| | Anzahl | Kette beste oder auch_gut | Merkmale gleich |
|---|---|---|---|
| alle | 49 | 38 (78 %), beste 24 (49 %) | 298 von 441 (68 %) |
| stunde | 24 | 21 (88 %) | 76 % |
| reihe-stunde | 18 | 13 (72 %) | 60 % |
| reihe | 7 | 4 (57 %) | 56 % |

Zum Vergleich, bisherige Anweisung: Kette 92 %, Merkmale rund 85 %.

Der Rückstand bei Reihen misst vor allem etwas anderes: Das Modell sieht die ganze Seite und wählt selbst eine Stunde, der Testfall beschreibt eine festgelegte. Bei 4 der 5 Fehlgriffe unter reihe-stunde ist es erkennbar eine andere Stunde. Fair vergleichbar sind nur die 24 Einzelstunden.

| Merkmal | gleich | häufigste Abweichung (Gold → Sonnet) |
|---|---|---|
| vorlauf | 96 % | selbstlernphase → keiner |
| ausgangspunkt | 84 % | sachfrage → vorhaben |
| stundenfunktion | 73 % | erarbeitung → vertiefung |
| zielart | 71 % | konzepte → gestalten |
| arbeitsgegenstand | 69 % | sachinformation → eigenes-produkt |
| stundenprodukt | 65 % | keines → ergebnissicherung |
| hauptarbeitsform | 59 % | zuhoeren-erarbeiten → recherchieren-praesentieren |
| handlung | 47 % | act.explain → act.investigate |
| sozialform | 43 % | plenum → partner oder gruppen |

## Passung und Lücke (84 brauchbare Abläufe)

| Elementart | Anzahl | Passung 8–10 | 5–7 | 1–4 | 0 | Lücke 0–2 | 3–5 | 6 | 7–8 |
|---|---|---|---|---|---|---|---|---|---|
| kette | 78 | 18 | 53 | 2 | 5 | 6 | 1 | 0 | 0 |
| phase | 259 | 141 | 111 | 7 | 0 | 7 | 0 | 0 | 0 |
| methode | 130 | 71 | 42 | 9 | 8 | 4 | 7 | 2 | 4 |
| ansatz | 53 | 35 | 17 | 1 | 0 | 1 | 0 | 0 | 0 |
| lernhandlung | 145 | 103 | 41 | 1 | 0 | 1 | 0 | 0 | 0 |
| hilfe | 22 | 13 | 4 | 2 | 3 | 5 | 0 | 0 | 0 |

Einträge mit Lücke ab 6: 5 von 84 (6 %), ab 7: 4 (5 %). Ziel war höchstens 25 %.

## Von Hand gelesen

Alle 9 Lücken ab 6 (6 aus Abläufen, 3 aus Testfällen). Keine steht schon im Katalog, keine ist Unsinn:

- eigenes Element: Blitzlesen von Wortbildern, begehbarer Zeitstrahl, didaktischer Doppeldecker, schrittweises Aufdecken eines Bildes
- klein, mit dem Aufdecken zu einem Element zusammenzufassen: Bildpuzzle, Bildausschnitt ergänzen
- Nebensache oder fachgebunden: Teamrollen-Selbsttest, Croquis-Kurzzeitzeichnen, Werk sprechen lassen

Zehn Einträge „nicht brauchbar“: 9 zu Recht. x-4b0ddbbc ist ein Grenzfall, dort steht ein Schülerexperiment in Stichworten.

Zehn Anfragen: Die Merkmale sind bei 9 ablesbar. Bei x-5f38e5cc bleibt die Sozialform offen („in Partnern oder kleinen Gruppen“). Abgeschrieben ist nichts: Die längsten gemeinsamen Wortfolgen aller 133 Anfragen haben 9 Wörter (drei Personennamen) und 8 Wörter (ein Lernziel), sonst höchstens 7.

## Abweichende Merkmale an den 24 Einzelstunden

Sozialform, Hauptarbeitsform und Handlung stimmen in 43 von 72 Werten überein (60 %). Alle 29 Abweichungen am Verlauf des Testfalls und am Text gelesen, mit Blick auf beide Werte, also nicht blind:

| Merkmal | Abweichungen | Sonnet falsch | Gold falsch | beides vertretbar | andere Stunde |
|---|---|---|---|---|---|
| sozialform | 12 | 1 | 7 | 2 | 2 |
| hauptarbeitsform | 8 | 0 | 2 | 5 | 1 |
| handlung | 9 | 0 | 2 | 5 | 2 |
| zusammen | 29 | 1 | 11 | 12 | 5 |

- „Gold falsch“ heißt: Der im Testfall gespeicherte Verlauf widerspricht dem Etikett. Häufigster Fall: Etikett plenum oder einzeln, obwohl der längste Abschnitt Partner- oder arbeitsteilige Gruppenarbeit ist (x-548f5450, x-548b097a, x-a2d1dc58, x-d72848b5, x-6050cc2f).
- „Andere Stunde“ (x-8ff6e3b2, x-9cb82f19): Die Seite enthält zwei Stunden, der Testfall beschreibt nur die erste.
- Sonnet falsch: x-e9143650, arbeitsteilige Einzelarbeit als Gruppenarbeit eingeordnet.
- An der Kurzanfrage liegt keine Abweichung. Sie entsteht nach den Merkmalen und passt in diesen Fällen zu ihnen.

Diese 24 Testfälle stehen in `daten-final.jsonl` im Trainingsteil. Dort sind demnach 11 von 72 geprüften Werten (15 %) falsch.
