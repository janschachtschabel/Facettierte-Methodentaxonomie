# Schrittwahl: Ergebnis (31.12.2026)

Messplan: `PLAN.md`. Zahlen: `messung.json`, nur Anteile und Zählungen. Gemessen am Stand main a5a86eaf mit den Schaltern
`FMT_SCHRITTWAHL` und `FMT_WERTE_GELESEN`. Skripte: `scripts/methodenwahl/schrittwahl/` (`messen.mts`, `messen_leser.mts`,
`auswerten.py`). Der Bereich ist eine Ziehung über Anbieter (WLO), Gruppen (D2) oder Abläufe (zurückgehalten).

## Entscheidung

- **Schrittwahl v3.** Die Regel aus dem Plan ist erfüllt:
  - Maß 1 an WLO hat bei v3 den größten Gewinn, und er ist gesichert.
  - Maß 2 ist an WLO und D2 nicht gesichert schlechter.
  - Maß 5 hält.
- **`FMT_WERTE_GELESEN` bleibt aus.**
  - An D2 mit Eingängen wie in der App bringt der Schalter keinen gesicherten Gewinn.
  - An WLO wirkt er nicht, weil dort alle Stundenmerkmale gesetzt sind.
  - Er schadet aber auch nicht.

## Maße 1 bis 4

Varianten aus `PLAN.md`: heute, v1, v2, v3. Gepaart gegen heute, mit gleichen Merkmalen und Tabellen je Falte ohne den Fall.

| | heute | v1 | v2 | v3 |
|---|---:|---:|---:|---:|
| **Maß 1 WLO** (1.675): verwendete Einzelmethode im Plan | 6,3 % | 7,5 % | 8,2 % | 8,7 % |
| gegen heute | | +1,2 (0,3 bis 2,0) | +1,9 (0,6 bis 2,8) | **+2,4 (0,8 bis 3,5)** |
| **Maß 1 D2** (325) | 5,6 % | 6,0 % | 6,6 % | 7,5 % |
| gegen heute | | +0,4 (−1,0 bis 1,9) | +1,1 (−0,9 bis 2,8) | +1,9 (−0,8 bis 4,2) |
| **Maß 2 WLO**: passt gut unter beurteilten Planmethoden | 28,1 % | 27,8 % | 28,5 % | 28,2 % |
| gegen heute, je Fall | | +0,7 (−0,7 bis 2,0) | +1,4 (−0,4 bis 2,8) | +1,6 (−0,2 bis 3,1) |
| Deckung (beurteilt) | 15,6 % | 17,7 % | 18,5 % | 19,4 % |
| **Maß 2 D2** | 28,6 % | 25,3 % | 25,5 % | 25,7 % |
| gegen heute, je Fall | | −1,7 (−4,4 bis 3,5) | −2,6 (−6,3 bis 3,6) | −2,0 (−5,9 bis 4,3) |
| **Maß 4** zurückgehaltene Abläufe (6.863): Planschritte im Ablauf | 7,3 % | 11,4 % | 11,6 % | 12,0 % |
| gegen heute | | +4,0 (3,8 bis 4,3) | +4,2 (4,0 bis 4,5) | +4,7 (4,4 bis 5,0) |
| Maß 2 dort: passt gut | 49,6 % | 57,1 % | 57,5 % | 57,9 % |
| gegen heute, je Ablauf | | +7,4 (6,7 bis 8,2) | +8,1 (7,3 bis 8,8) | +8,4 (7,6 bis 9,2) |
| Plan gleich heute (WLO) | 100 % | 41,1 % | 23,8 % | 13,5 % |
| mittlere Planzeit (WLO) | 48,8 min | 48,8 min | 48,8 min | 48,8 min |

**Maß 3, Vielfalt.**
- An WLO sinkt die Zahl verschiedener Methoden über alle Pläne nicht: 122 bei heute, 124 bei v3.
- Stummer Impuls steht seltener im Plan: in 42,3 % der Pläne bei heute, in 14,9 % bei v3.
- Partnerarbeit steht in 33,9 % (heute) und 30,1 % (v3) der Pläne, Blitzanwendung in 34,6 % und 35,3 %.
- An den zurückgehaltenen Abläufen ist das Bild gleich.

**Ablehnungen.** Die App lehnt zwei Werte der zurückgehaltenen Abläufe als Anfrage ab. Sie sind vor dem Planen entfernt worden:
- vorwissen=keine-angabe: 4.385-mal
- handlung=act.communicate: 95-mal

## Eingänge wie in der App (D2, 325 Fälle)

**Eingänge:**
- Ein Stundenmerkmal ist gesetzt, wenn der gelesene oberste Wert p ≥ 0,5 hat. Das ist die Schwelle des Stundenlesers.
- `merkmalsverteilung` ist die gelesene Verteilung (`parameterlisten/lesungen/W.jsonl`).
- Bildungsstufe, Fachbereich und Kette kommen aus dem Fall. Elementmerkmale gibt es keine.
- Gesetzt sind 2.033 von 2.275 Feldern. Jeder Fall hat mindestens drei Merkmale, im Mittel 6,3.

| | verwendete Einzelmethode im Plan | Rangfolge zur Stunde unter 5 | passt gut |
|---|---:|---:|---:|
| heute, gelesen aus | 4,1 % | 19,7 % | 32,9 % |
| heute, gelesen an | 4,1 % (±0) | 20,1 % (+0,4; −0,6 bis 1,5) | 32,9 % |
| v3, gelesen aus | 4,7 % (+0,6; −1,0 bis 2,5) | 19,7 % (±0) | 29,7 % (−1,8; −9,9 bis 6,1) |
| v3, gelesen an | 4,9 % (+0,9; −0,9 bis 2,7) | 20,1 % (+0,4; −0,6 bis 1,5) | 29,4 % (−2,2; −10,5 bis 6,0) |

**Rangfolge zur Stunde.**
- Die Schrittwahl ändert die Rangfolge nicht.
- Mit `FMT_WERTE_GELESEN` ist sie an D2 nicht gesichert schlechter: +0,4 (−0,6 bis 1,5).
- An WLO sind alle Merkmale gesetzt, die Rangfolge bleibt dort gleich. Die Zusatzregel ist damit erfüllt.

**Ohne Elementmerkmale trifft die Rangfolge viel seltener.** Unter 5 liegen hier 19,7 %, mit allen Merkmalen 62 % (`verbesserung/ERGEBNIS.md`, A1).
- Die Methodenwerte hängen stark an den Elementmerkmalen.
- Die liest der Stundenleser bisher nicht.

## Maß 5: Tests

Grundlage: `npm run build:data` und `vitest` je Paket, mit `FMT_SCHRITTWAHL=heute` und `v3`.

| | heute | v3 |
|---|---|---|
| @fmt/core | 2 von 2.542 Tests fehlgeschlagen, 4 Dateien | 4 von 2.542 Tests fehlgeschlagen, 6 Dateien |
| @fmt/server | 0 von 651 Tests fehlgeschlagen; 1 Datei mit Zeitgrenze im Aufbau | gleich |

**Fehler in beiden Läufen**, also nicht durch die Schrittwahl:
- fmt2-daten: `teilgruppen.json` im bisherigen Format. Ursache sind die Zeilenenden CRLF der Arbeitskopie.
- vokabular-verzeichnis: `docs/vokabulare/README.md` ist veraltet.
- `fmt4/kern.test.ts` und `fmt4/verlusttest-korrekturen.test.ts`: SyntaxError beim Laden.
- server `szenariotest`: Der Aufbau dauert unter Last länger als 10 s. Einzeln ist er grün, mit heute und v3: 17 bestanden, 4 offen.

**Nur bei v3:**
- `methodenwerte.test.ts` „heute ist der Standard“: Der Test prüft den Standard des Schalters. Mit `FMT_SCHRITTWAHL=v3` schlägt er deshalb erwartungsgemäß fehl. Beim Einbau ist der Test anzupassen.
- `qualitaet.test.ts` Testreihe 2: Zeitgrenze von 5 s unter Last. Einzeln ist er mit heute und v3 grün: 136 bestanden, je 13 s.

**Grün mit heute und v3:**
- die `wlo-real`-Grenzen (`wlo-real-lesen`)
- die 300er-Szenarien (`teilgruppen-test300`)
- die Goldszenarien

Die Zeitdeckung ist unverändert.

Keiner der Fehler ist geändert worden.

## Vermerk zu früheren Planmessungen

- **A2 in `verbesserung/ERGEBNIS.md` lief ohne Methodenwerte.**
  - Dort stand der Wert 4,9 %. Die Stundenmerkmale standen in den Fällen nur unter `merkmale` oder als Listen, so dass `stundeFuerWerte` nichts fand.
  - Der richtige Wert für heute ist 6,3 % (Maß 1 oben).
- **Die Planmessung vom 25.12. ist davon nicht betroffen.** Sie ergab 7,0 → 7,8 % in `docs/qualitaet/2026-12-25-methodenwahl-aus-merkmalen.md`.
  - `trainiere.py falten` schreibt die Stundenmerkmale als einzelne Werte in `m`, und `messen.mts wlo` gibt sie so an die App weiter.
  - Dort griffen die Methodenwerte also.
  - Die Fälle unterschieden sich: 1.674 Fälle mit Text, ohne Elementmerkmale.

## Grenzen

- **Wenig Urteile für Maß 2.** Nur 16 bis 19 % der Planmethoden an WLO und D2 sind in der Nachbewertung beurteilt. Maß 2 ist dort deshalb ungenau.
- **WLO ohne Lesung.** An WLO gibt es keine Ausgaben des Stundenlesers. Merkmale und verwendete Methoden kommen dort aus derselben Lesung durch Sonnet.
- **Kleine absolute Werte.** Auch mit v3 steht die verwendete Einzelmethode nur in 8,7 % der WLO-Pläne. Die Fehleranalyse (A) zeigt den Grund: In 82 % der Nichttreffer steht eine andere Methode unter den ersten 5, die ebenfalls gut passt.

## Phasenteil B-ohne (31.12., Stand main 9239a68a)

Plan: `PLAN.md`, Abschnitt „Phasenteil B-ohne“. Zahlen: `messung.json`, Schlüssel `phasenteil`. Ohne = `FMT_PHASENTEIL` aus, mit = an, Schrittwahl v3.

| | ohne | mit | Unterschied |
|---|---:|---:|---:|
| Maß 1 WLO: verwendete Einzelmethode im Plan | 8,7 % | 4,7 % | **−4,0 (−5,3 bis −2,5)** |
| Maß 1 D2 | 7,5 % | 3,4 % | **−4,1 (−6,5 bis −1,6)** |
| Maß 2 WLO: passt gut, je Fall | 28,2 % | 28,9 % | −1,2 (−4,1 bis 2,0) |
| Maß 4 zurückgehaltene Abläufe: Planschritte im Ablauf | 12,0 % | 7,7 % | **−4,3 (−4,6 bis −4,1)** |
| Maß 2 dort: passt gut, je Ablauf | 57,9 % | 54,0 % | **−3,2 (−3,9 bis −2,5)** |
| Deckung (beurteilt), zurückgehalten | 41,8 % | 32,4 % | |
| verschiedene Methoden (WLO) | 124 | 100 | |
| Pläne mit stummem Impuls (WLO) | 14,9 % | 37,9 % | |
| D2 mit Eingängen wie in der App: Plan | 4,7 % | 1,9 % | **−2,8 (−3,9 bis −1,4)** |

**Entscheidung: Der Phasenteil bleibt aus.**
- Die Regel ist nicht erfüllt. Er ist überall gesichert schlechter, Maß 5 ist deshalb nicht mehr gerechnet.
- Die Planzeit ist gleich (48,7 statt 48,8 min).

**Gegenproben:**
- **Nur die ersten 8 Kandidaten umordnen**, nach Stundenwert und Phasenwert, wie in der Nachbewertung. Lokal gerechnet und nicht eingecheckt. Ergebnis fast gleich: Maß 1 WLO −3,7, Maß 4 −4,2, passt gut an den zurückgehaltenen Abläufen −3,0.
- **Mit den zufälligen Kontrollmethoden nachgelernt:** β sinkt von 0,18 auf 0,14.

**Warum die Messung an den Phasen nicht trägt:**
- Der Phasenteil lernte, welche der ersten 8 Methoden nach Stundenwert Sonnet als „passt gut“ beurteilt. Darunter trennt der Stundenwert kaum, β ist klein. Der Teil zu Lernfunktion und Stelle bevorzugt dann allgemein passende Methoden, im Einstieg etwa den stummen Impuls.
- Im Plan sinkt dadurch die Vielfalt. Häufiger stehen Methoden im Plan, die in der Nachbewertung nicht beurteilt sind (Deckung 42 → 32 %).
- Der Gewinn an den Phasen (unter 3, `../verbesserung/ERGEBNIS.md`) zählt jede gut passende Methode unter den ersten 3. Der Plan nimmt nur eine je Schritt, und die soll die Vielfalt der Stunde erhalten. Das Maß an den Phasen sagt deshalb wenig über den Plan.
