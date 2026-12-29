# Elementmerkmale gewichtet in der Wahl: Ergebnis (29.12.2026)

Messplan vorab: `PLAN.md`. Hier die Zahlen, die Entscheidung je Elementart nach der Regel dort und die Abweichungen vom Plan.
Alle Werte in Prozent, Bereiche 95 % (gepaart, Bootstrap über Fälle bzw. Anbieter).

## Entscheidung

| Elementart | ausgeliefert | Grund |
|---|---|---|
| Kette | **heute** (`data/kettenwerte.json` unverändert) | an den 400 Prüffällen gesichert besser (Haiku und GeistBERT +5,8, +2,9 bis +8,6), aber an den 6.863 zurückgehaltenen Abläufen ohne Sprachmodell gesichert schlechter: −2,3 (−3,0 bis −1,5) |
| Ansatz | **heute** (`data/ansatzwerte.json` unverändert) | neue Merkmale nur +1,0 (−1,1 bis +3,1), mit Elementen +1,2 (−1,1 bis +3,6): nicht gesichert |
| Einzelmethoden, Großformen | **Tabelle neu und Elemente** (`data/methodenwerte.json`, `data/elementgewichte.json`) | Einzelmethoden unter fünf +6,7 (+5,5 bis +8,2); Großformen +4,3 (−0,8 bis +8,6); im Plan der App und am Methoden-Gold nicht gesichert anders |

Die Merkmale der Elemente (`data/elementmerkmale.json`) gehen damit gewichtet in die Wahl der Methoden und Großformen ein. Bei Kette und Ansatz
trugen sie nichts Gesichertes bei und bleiben dort Anzeige. Die neuen Merkmale der Stunde wählen die Kette noch nicht mit: Die an WLO-Stunden gelernten
Gewichte verschieben die Wahl bei den künstlichen Abläufen zum Schlechteren. Der Kern liest sie schon (Anfragefeld `merkmale`, alle Köpfe des Stundenlesers),
eine Tabelle, die sie gewichtet, wirkt also ohne Codeänderung.

## Kette und Ansatz (`kette-ansatz-aufsatz.json`)

Gelernt an 2.118 WLO-Stunden mit Sonnet-Lesung ohne die 400 Prüffälle, dazu dieselben Fälle mit Haikus Lesung, wo vorhanden. Geprüft an den 400
Prüffällen. GeistBERT liest mit dem Dev-Modell, das diese Fälle nicht gesehen hat (`v5-geistbert-base-dev-alt2-s42`, `geistbert-d2-dev.jsonl`).
„Haiku und GeistBERT“ zählt jeden Wert zur Hälfte, wenn beide ein Merkmal lesen.

| Leser | Kette heute | Tabelle neu | gegen heute | Ansatz heute (einer von zwei) | Tabelle neu | gegen heute | und Elemente | gegen heute |
|---|---|---|---|---|---|---|---|---|
| Sonnet | 86,0 | 91,8 | +5,8 (+2,6 bis +8,9) | 94,0 | 94,8 | +0,8 (−1,1 bis +2,6) | 94,5 | +0,5 (−1,5 bis +2,5) |
| Haiku | 83,0 | 87,2 | +4,2 (+0,8 bis +7,7) | 82,2 | 86,8 | +4,5 (+1,7 bis +7,3) | 88,2 | +6,0 (+2,7 bis +9,3) |
| **Haiku und GeistBERT** | 87,5 | **93,2** | **+5,8 (+2,9 bis +8,6)** | 91,2 | 92,2 | +1,0 (−1,1 bis +3,1) | 92,5 | +1,2 (−1,1 bis +3,6) |
| GeistBERT (ohne Sprachmodell) | 86,8 | 90,8 | +4,0 (+1,4 bis +6,6) | 90,0 | 91,0 | +1,0 (−1,0 bis +3,0) | 91,2 | +1,2 (−0,9 bis +3,4) |

Kette mit Elementen: Haiku und GeistBERT 92,8 (+5,2), ohne Sprachmodell 91,2 (+4,5); gegen Tabelle neu nicht gesichert.

**Zurückgehaltene Abläufe** (`kette-zurueckgehalten.json`, Regel 2): 6.863 künstliche Abläufe, nie im Training, GeistBERT Fassung 4 ohne Sprachmodell,
Maßstab die Ketten des Pakets (`kette_ok`). Heute 87,3, Tabelle neu 85,1, −2,3 (−3,0 bis −1,5), in 717 Fällen eine andere Kette. Damit scheidet
Tabelle neu nach der Regel aus. Wahrscheinlicher Grund: Die ausgelieferte Tabelle ist zum größten Teil an künstlichen Abläufen gelernt, der Aufsatz nur an
WLO-Stunden. Ein Aufsatz, der auch an den Trainingsabläufen lernt, ist ungemessen. Der Testsatz wurde deshalb nicht gelesen.

Rechenweg: `scripts/kettenfix/vergleich/aufsatz.py … --basis=<ausgelieferte Tabellen>`, `zurueckgehalten_kette.py`. Die App rechnet dasselbe: An den
400 Prüffällen wählte `werteKette` mit der neuen Tabelle und GeistBERTs Lesung in allen 400 Fällen dieselbe Kette wie das Skript.

## Methoden und Großformen (`methoden-bekannt.json`, `methoden-app.json`)

1.674 WLO-Stunden mit Sonnet-Lesung, fünf Falten nach Anbieter, Maßstab die im Beitrag verwendeten Methoden.

| Variante | Einzel unter 5 | gegen heute | Groß unter 3 | gegen heute |
|---|---|---|---|---|
| heute | 51,9 | | 74,3 | |
| heute und Elemente | 56,7 | +4,8 | 76,9 | +2,6 |
| Tabelle neu | 56,9 | +4,9 (+3,2 bis +6,8) | 74,5 | +0,2 |
| **Tabelle neu und Elemente** | 58,6 | **+6,7 (+5,5 bis +8,2)** | 78,6 | +4,3 (−0,8 bis +8,6) |

Im ganzen Plan der App (3.123 WLO-Fälle, Tabellen je Falte ohne die Fälle gelernt): Anteil verwendeter Methoden im Plan +0,03 (−0,17 bis +0,16),
Großform unter drei 69,8 → 71,0, +1,2 (−0,5 bis +2,5). Methoden-Gold (259 Schritte, 60 Fälle): akzeptabel 64,9 → 62,9, −1,9 (−4,6 bis +0,4),
neun Schritte anders. Beides nicht gesichert anders.

## Abweichungen vom Plan

- **Tabelle neu als Aufsatz.** Statt die Tabellen ganz neu zu lernen, bleiben die ausgelieferten Gewichte stehen; gelernt werden nur Gewichte für Merkmale,
  die sie nicht kennen (L2-Strafe fünffach gewählt). Das ist lückenfest: Nennt eine Anfrage keins der neuen Merkmale, wählt die App wie bisher. Die
  ausgelieferte Kettentabelle ist an 27.872 Abläufen gelernt, die hier nicht vorliegen.
- **Ansatz als Merkmal.** Die App gibt den gelesenen Ansatz (Stundenmerkmal `ansatz`) an Ketten- und Ansatzwahl. Eine erste Rechnung ohne ihn zeigte für den
  Ansatz gesicherte Gewinne (+5,8 mit Haiku und GeistBERT), weil „heute“ dort ohne dieses Merkmal zu schwach war. Entschieden ist nach der zweiten Rechnung,
  die wie die App rechnet (oben).
- **GeistBERT** liest die Prüffälle mit dem Dev-Modell statt mit Fassung 4, die sie im Training gesehen hat.
- **Methoden** wurden an WLO-Beiträgen gemessen; die Methoden der künstlichen Abläufe sind bewusst unabhängig von der FMT und taugen nicht als Maßstab.
  Der Weg ohne Sprachmodell ist bei den Methoden deshalb nur an den Prüffällen geprüft.
- **Zurückgehaltene Abläufe**: geprüft wird nur die Kette (Etiketten der Abläufe); für den Ansatz tragen sie kein Etikett im Sinn des Registers.
- **Testsatz**: nicht gelesen, weil keine Kette oder kein Ansatz wechselt; die Methoden hat der Testsatz nicht als Maßstab.

## Grenzen

Musterlösungen, Lesungen und Elementangaben stammen von Claude-Modellen. An den 400 Prüffällen wurden schon viele Varianten verglichen.
