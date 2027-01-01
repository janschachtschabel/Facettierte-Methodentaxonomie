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

## Sozialform je Schritt (31.12., Stand main fca116d5)

Plan: `PLAN.md`, Abschnitt „Sozialform je Schritt“. Zahlen: `messung.json`, Schlüssel `sozialform_je_schritt`.

**Gemessen** wird je Schritt an der zugeordneten Phase, gepaart gegen „ohne Wahl, Phasenteil aus“, an den Schritten mit gesetzter Form:
- „passt gut“: Urteil dieser Phase, unter den beurteilten
- „verwendet“: Methode in der Phase verwendet, bei WLO im Beitrag

**Zurückgehaltene Abläufe (6.860):**

| Variante | Schritte mit Form | verwendet | passt gut |
|---|---:|---:|---:|
| Form aus dem Urteil (Obergrenze), Phasenteil aus | 98,7 % | 6,4 → 7,6 % (**+1,3**; 1,1 bis 1,4) | 49,9 → 56,4 % (**+6,5**; 5,8 bis 7,1) |
| Form aus dem Urteil, Phasenteil an | 98,7 % | 6,4 → 6,3 % (−0,1; −0,4 bis 0,2) | 50,5 → 59,3 % (**+8,7**; 7,6 bis 9,8) |
| Form nach Regeln aus dem Phasentext, Phasenteil aus | 38,8 % | 9,1 → 12,7 % (**+3,7**; 3,1 bis 4,2) | 62,9 → 69,7 % (**+6,8**; 5,6 bis 8,0) |
| Form nach Regeln, Phasenteil an | 38,8 % | 9,1 → 10,3 % (+1,2; 0,5 bis 1,9) | 62,3 → 70,6 % (**+8,2**; 6,5 bis 10,0) |
| ohne Wahl, Phasenteil an (alle Schritte) | 100 % | 6,3 → 4,4 % (**−2,0**; −2,2 bis −1,7) | 48,5 → 50,4 % (+1,9; 1,1 bis 2,7) |

**WLO-Beiträge mit Phasen (1.142):**

| Variante | Schritte mit Form | verwendet | passt gut |
|---|---:|---:|---:|
| Form aus dem Urteil, Phasenteil aus | 99,3 % | 3,2 → 3,0 % (−0,2; −0,6 bis 0,3) | 25,0 → 31,8 % (**+6,8**; 4,9 bis 9,5) |
| Form aus dem Urteil, Phasenteil an | 99,3 % | 3,2 → 1,8 % (**−1,4**) | 24,8 → 34,2 % (**+9,3**) |
| Form nach Regeln, Phasenteil aus | 47,6 % | 5,0 → 4,3 % (−0,7; −1,3 bis 0,2) | 30,6 → 33,3 % (+2,7; 0,0 bis 4,7) |
| Form nach Regeln, Phasenteil an | 47,6 % | 5,0 → 3,4 % (**−1,6**) | 31,2 → 38,4 % (**+7,2**) |
| ohne Wahl, Phasenteil an | 100 % | 3,2 → 1,7 % (**−1,5**) | 23,0 → 25,8 % (+2,8; 1,0 bis 4,8) |

Die Schrittzahlen von „passt gut“ sind kleiner, weil nur beurteilte Schritte zählen: 4.951 bzw. 805 gepaarte Fälle bei der Form aus dem Urteil.

**Folgerung:**
- **Die gewählte Sozialform hilft in ihrem Schritt.**
  - Ohne Phasenteil passt die Methode gesichert öfter zur Phase: +6,5 bis +6,8 Punkte.
  - An den Abläufen ist sie auch öfter die verwendete.
  - Die Form aus dem Urteil ist zirkulär, also eine Obergrenze. Die Regel-Lesung aus dem Text liegt in derselben Größe, an ihren Schritten (39 % bzw. 48 %).
- **Die freiwillige Wahl im Baukasten lohnt sich.** Sie bleibt, wie eingebaut, mit dem Phasenteil aus.
- **Der Phasenteil zeigt dasselbe Muster wie oben.**
  - Er hebt „passt gut“ der zugeordneten Phase. So gemessen ist er an der Phase sogar besser, je Plan über alle Phasen aber nicht (Maß 2 oben).
  - Er senkt „verwendet“ gesichert.
  - Er wählt passende, aber weniger typische Methoden. Das ist Ursache 2 der Fehlersuche unten.

## Fehlersuche am Phasenteil (31.12., Stand main fca116d5)

Plan: `PLAN.md`, Abschnitt „Fehlersuche am Phasenteil“. Zahlen: `messung.json`, Schlüssel `fehlersuche_phasenteil`, und `fehlersuche/`.

**Wahl von λ an 1.000 Trainingsabläufen** (`fehlersuche/lambda-wahl-training.json`):
- A: λ = 1,0
- B: λ = 0,05
- C: λ = 0,1

Für B und C erfüllt nur ein sehr kleines λ die Bedingung „passt gut nicht unter ohne“:
- B mit λ = 1,0: passt gut −1,3 (−2,5 bis −0,1), gesichert schlechter
- Stummer Impuls bei B mit λ = 1,0: in 55 % statt 39 % der Pläne

**Messung, gepaart gegen ohne (2.000 Ziehungen):**

| Maß | ohne | A (λ 1,0) | B (λ 0,05) | C (λ 0,1) |
|---|---:|---:|---:|---:|
| WLO Maß 1 | 8,7 % | 7,9 % (−0,8; −1,5 bis 0,0) | 8,8 % (+0,1) | 8,7 % (0,0) |
| WLO Maß 2 (passt gut) | 28,2 % | 30,8 % (−0,3 je Fall; −2,5 bis 2,0) | 28,0 % | 28,2 % |
| D2 Maß 1 | 7,5 % | 6,0 % (−1,5; −3,5 bis 0,7) | 7,5 % | 7,5 % |
| Lesereingänge D2, Plan (gelesen an) | 5,0 % | 3,7 % (**−1,3**; −3,2 bis −0,3) | 5,0 % | 5,0 % |
| Maß 4, zurückgehaltene Abläufe | 12,0 % | 12,3 % (**+0,3**; 0,2 bis 0,4) | 12,0 % | 12,0 % |
| Maß 2, zurückgehaltene Abläufe | 57,9 % | 59,0 % (**+1,1**; 0,8 bis 1,4) | 57,8 % (−0,1) | 57,8 % |
| Deckung, zurückgehaltene Abläufe | 41,8 % | 40,7 % | 41,8 % | 41,8 % |
| Stummer Impuls, WLO | 14,9 % | 20,1 % | 15,8 % | 15,2 % |
| Verschiedene Methoden, WLO | 124 | 121 | 126 | 125 |
| Pläne gleich ohne, WLO | 100 % | 55,5 % | 96,5 % | 98,9 % |

**Ursachen:**
- **Ursache 1 (Gewicht des Stundenwerts) trägt den größten Teil des Schadens.**
  - Mit vollem Stundenwert (A) schrumpft der Verlust deutlich:
    - WLO Maß 1: von −4,0 auf −0,8, nicht mehr gesichert
    - Maß 4: von −4,3 auf +0,3, gesichert besser
    - Maß 2 an den zurückgehaltenen Abläufen: von −3,2 auf +1,1, gesichert besser
- **Ursache 2 (Ziel „passt gut“) trifft teilweise zu, aber anders als vermutet.**
  - Fast alles Nutzbare im Phasenteil ist die Konstante je Methode, also eine allgemeine Güte der Methode.
  - Was nach Abzug dieser Konstante bleibt, die Abweichung je Funktion und Stelle, hilft nicht:
    - B und C mit kleinem λ: wirkungslos
    - mit größerem λ: passt gut sinkt, und der stumme Impuls wird überall gewählt
  - Auch bei A geht dieselbe Methode wie im echten Ablauf zurück (WLO, Lesereingänge). Der Phasenteil wählt also passende, aber weniger typische Methoden, wie bei der Sozialform-Messung.
- **Ursache 3 (Zahl der Merkmale) ist widerlegt.**
  - Das Mittel des Phasenteils je Methode und die Zahl ihrer Merkmale hängen negativ zusammen: Pearson −0,35, Spearman −0,37 (`fehlersuche/ursache3.json`).

**Regel:** Keine Variante erfüllt sie.
- A ist an den zurückgehaltenen Abläufen gesichert besser, an den Lesereingängen D2 aber gesichert schlechter.
- B und C ändern bei ihrem λ fast nichts.
- Der Phasenteil bleibt aus. Die Entscheidung liegt bei Jan.
- Eine Lernung mit dem Ziel „verwendet“ (D) prüft als Nächstes, ob sich die Abweichung von den echten Abläufen beheben lässt.

## Ideen testen, Punkte 1 und 2: Verlustanalyse und Reichweite (31.12., Stand main fca116d5)

Plan: `PLAN.md`, Abschnitt „Ideen testen“. Zahlen: `fehlersuche/verlust.json`.

**Gemessen:**
- Schrittwahl wie ausgeliefert, mit lokalem Messpunkt, nicht committet.
- Je verwendete Methode zählt der beste Stand über alle Schritte des Plans.

| Stand der verwendeten Methode | WLO (2.364) | davon D2 (467) | Training (4.882) |
|---|---:|---:|---:|
| gewählt (Maß 1 bzw. 4) | 8,7 % | 7,5 % | 9,6 % |
| vor der gewählten verworfen | 7,4 % | 7,1 % | 5,7 % |
| nach der gewählten, frei, Platz 2 bis 5 | 7,0 % | 7,1 % | 12,3 % |
| nach der gewählten, frei, Platz 6 bis 15 | 3,6 % | 4,3 % | 7,2 % |
| nach der gewählten, frei, ab Platz 16 | 0,8 % | 0,4 % | 1,0 % |
| **zurückgestellt durch eine Regel** | **67,5 %** | **69,2 %** | **33,6 %** |
| in keinem Schritt Kandidat, Lernfunktion passt zu einem Schritt | 4,1 % | 3,9 % | 24,8 % |
| in keinem Schritt Kandidat, Lernfunktion passt nicht | 0,8 % | 0,6 % | 5,7 % |

**Gründe der Zurückstellung.** Mehrfachnennung je zurückgestellter Methode; an WLO steht dahinter der Anteil, der allein an diesem Grund hängt.

| Grund | WLO | allein, WLO | Training |
|---|---:|---:|---:|
| Mindestdauer länger als die Zeit des Schritts (Schrittzeit) | 78,3 % | 23,9 % | 55,2 % (allein 39,2 %) |
| spezialisiert ohne Anlass | 30,1 % | 9,0 % | 42,0 % (allein 29,4 %) |
| vom Kontext zurückgestellt | 31,3 % | | 15,2 % |
| passt nicht in die verbleibende Stundenzeit | 26,8 % | | 5,5 % |
| Technik, fremdes Fach, Raum, Handlung, Warnung | je 4 bis 8 % | | je unter 10 % |

- **Mindestdauer:** Der Median der wegen Schrittzeit zurückgestellten Methoden liegt an WLO bei 20 Minuten, an den Trainingsabläufen bei 10 Minuten.

**Folgerungen:**
- **Die Ordnung der Kandidaten ist nicht der Engpass.**
  - Nach der gewählten Methode stehen frei nur 11 % (WLO) bzw. 21 % (Training) der verwendeten Methoden.
  - Zwei Drittel der an WLO verwendeten Methoden stellt eine harte Regel zurück. Allen voran steht die Schrittzeit, dann „spezialisiert ohne Anlass“.
- Das erklärt, warum Gewichtungen (Phasenteil A bis D, Abfolge) nur um wenige Punkte ausschlagen.
- Je Schritt steht an WLO nur in 13,7 % der Schritte überhaupt eine verwendete Methode unter den ersten 15 der Versuchsfolge, im Training in 24,3 %.

**Punkt 2, Reichweite der Methodenwerte:**
- `stundeFuerWerte` ist in 100 % der Anfragen nicht null.
  - WLO mit vollen Merkmalen: aus dem Messpunkt
  - D2 mit den Eingängen der App: im Mittel 6,3 gesetzte Stundenmerkmale, mindestens 3
- Eine Trennung des Maßes 1 nach erreicht und nicht erreicht entfällt, weil es keine nicht erreichten Anfragen gibt.
- Die Methodenwerte wirken also überall. Ihr Spielraum ist durch die Regeln begrenzt, nicht durch fehlende Eingänge.

## Fehlersuche am Phasenteil, D: neu gelernt mit dem Ziel „verwendet“ (31.12., Stand main fca116d5)

Plan: `PLAN.md`, „D: Wahl des Gewichts“, mit der dort vermerkten Abweichung bei der Wahl von c.

**Gelernt** an den Kandidaten, die die App je Schritt ordnet: 10.856 Schritte aus den Trainingsabläufen 1.001 bis 9.000.
- Stundenwert und Phasenwert bleiben fest (β = γ = 1).
- Die Tabelle hat das Format von `data/phasenteil.json`: `fehlersuche/phasenteil-d-0.01.json`. Die App rechnet sie mit `FMT_PHASENTEIL=an` ohne Codeänderung.

**Messung, gepaart gegen ohne:**

| Maß | ohne | D (c 0,01) | D (c 0,1) |
|---|---:|---:|---:|
| WLO Maß 1 | 8,7 % | 8,2 % (−0,5; −1,1 bis 0,2) | 8,3 % (−0,4; −1,0 bis 0,4) |
| WLO Maß 2 (passt gut) | 28,2 % | 31,9 % (+1,9; 0,0 bis 3,5) | 32,2 % (**+1,6**; 0,4 bis 2,5) |
| D2 Maß 1 | 7,5 % | 6,9 % (−0,6; −1,8 bis 0,6) | 6,4 % (−1,1; −2,0 bis 0,0) |
| Lesereingänge D2, gelesen aus | 4,8 % | 4,3 % (−0,5; −1,4 bis 0,3) | 3,5 % (**−1,3**; −2,7 bis −0,4) |
| Lesereingänge D2, gelesen an | 5,0 % | 4,3 % (−0,7; −1,2 bis 0,0) | 3,9 % (**−1,2**; −2,3 bis −0,2) |
| Maß 4, zurückgehaltene Abläufe | 12,0 % | 14,4 % (**+2,3**; 2,1 bis 2,5) | 14,0 % (**+2,0**) |
| Maß 2, zurückgehaltene Abläufe | 57,9 % | 59,8 % (**+1,9**; 1,3 bis 2,4) | 59,7 % (**+1,8**) |
| Stummer Impuls, WLO | 14,9 % | 7,3 % | 8,0 % |
| Verschiedene Methoden, WLO | 124 | 124 | 131 |
| Pläne gleich ohne, WLO | 100 % | 46,1 % | 53,1 % |

**Befund:**
- **D mit c = 0,01 erfüllt die Regel formal.**
  - Gesichert besser: Maß 2 und Maß 4 an den zurückgehaltenen Abläufen.
  - Nirgends gesichert schlechter.
  - Die Lesereingänge D2 (gelesen an) liegen mit −0,7 (−1,2 bis 0,0) genau an der Grenze. Es ändern sich nur 5 Fälle, davon 4 zum Schlechteren.
- **D mit c = 0,1** ist an den Lesereingängen gesichert schlechter.
- **Einschränkungen:**
  - c = 0,01 ist nicht nach der Regel für A bis C gewählt (siehe PLAN.md).
  - An den echten Beiträgen (WLO, D2, Lesereingänge) liegt Maß 1 im Punktwert überall leicht unter ohne. Gesichert besser wird es nur an den synthetischen Abläufen, an denen gelernt wurde (andere Fälle, gleicher Erzeuger).
  - Das passt zur Vermutung, dass „verwendet“ in den synthetischen Abläufen auch Gewohnheiten des Erzeugers trägt.
- **Was D sicher bringt:**
  - Der stumme Impuls halbiert sich (WLO 14,9 → 7,3 %).
  - „Passt gut“ an WLO steigt um etwa 2 Punkte.
- **Entscheidung:** offen, Jan entscheidet.

## Ideen testen, Punkt 3: Abfolge zwischen Schritten (31.12., Stand main fca116d5)

**Gezählt** wurde an 8.000 Trainingsabläufen, welche Sozialform auf welche folgt (`fehlersuche/folge-sozialform.json`).
- Am häufigsten bleibt die Form gleich.
  - PMI auf der Diagonale: Stationen 4,6, arbeitsteilige Gruppen 3,8, gleiche Gruppen 1,5
  - Nach Einzelarbeit folgt eher Partnerarbeit (0,36) als Gruppenarbeit (−1,0).
- **Getestet** als Zusatz zum Wert: λ · PMI(Sozialform der vorigen Methode → Sozialform der Kandidatin), über einen lokalen Messpunkt.
- **Wahl von λ** an den Trainingsabläufen 1 bis 1.000 (`fehlersuche/folge-wahl-training.json`):
  - λ = 1, mit Maß 4 +0,02 und passt gut +0,04
  - λ = 8: Maß 4 −0,3, gesichert schlechter

| Maß | ohne | Abfolge (λ 1) |
|---|---:|---:|
| WLO Maß 1 | 8,7 % | 8,6 % (0,0; −0,2 bis 0,2) |
| D2 Maß 1 | 7,5 % | 7,5 % (0,0) |
| Lesereingänge D2 | 5,0 % | 5,0 % (kein Fall geändert) |
| Maß 4, zurückgehaltene Abläufe | 12,0 % | 12,0 % (0,0; −0,1 bis 0,0) |
| Maß 2, zurückgehaltene Abläufe | 57,9 % | 57,9 % (0,0) |
| Pläne gleich ohne, WLO | 100 % | 91,0 % |

**Befund:**
- Die Abfolge der Sozialformen trägt nichts bei. Kein Maß bewegt sich.
- In den Abläufen bedeutet „gleiche Form folgt“ oft eine Tätigkeit über zwei Phasen. In der App ist das eine einzige Methode.
- Nicht übernehmen.

## Ideen testen, Punkt 4: Alternativen je Schritt, vorher gegen nachher (31.12.)

**Verglichen** werden zwei Stände:
- vorher: main 6d8c2e43, Alternativen aus der Regelreihenfolge
- nachher: main 48097a7a, PR 198, Alternativen in der Ordnung der Wahl

**Gemessen:**
- Je Schritt die gewählte Methode und die 3 Alternativen, wie die App sie ausgibt.
- Urteile wie bei Maß 2: das beste Urteil der Methode im Fall.
- Nicht beurteilte zählen getrennt, kein Sprachmodell wurde nachgefragt.
- Anteil der Schritte je Fall, gepaart, 2.000 Ziehungen.

Zahlen: `fehlersuche/alternativen.json`.

| Maß je Schritt | WLO vorher | WLO nachher | zurückgehaltene vorher | zurückgehaltene nachher |
|---|---:|---:|---:|---:|
| mindestens eine „passt gut“ unter Wahl + 3 Alternativen | 9,6 % | 11,5 % (**+1,9**; 0,9 bis 3,0) | 40,9 % | 45,6 % (**+4,7**; 4,3 bis 5,2) |
| dasselbe, nur Schritte mit mindestens einer beurteilten der vier | 32,2 % (1.966) | 35,4 % (2.167) | 63,7 % (20.224) | 68,4 % (20.832) |
| keine der vier beurteilt | 71,5 % | 68,4 % (−3,1) | 35,5 % | 32,9 % (−2,5) |
| beurteilte unter den vier, im Mittel | 0,34 | 0,44 | 0,93 | 1,15 |
| im Beitrag verwendete Einzelmethode unter den vier | 5,0 % | 6,2 % (**+1,2**; 0,7 bis 1,7) | – | – |
| Wahl selbst passt gut (unverändert) | 5,9 % | 5,9 % | 26,6 % | 26,6 % |

**Befund:**
- Die neuen Alternativen sind gesichert besser.
  - Öfter ist eine gut passende Methode dabei.
  - An WLO ist auch öfter die tatsächlich verwendete dabei.
- Ein Teil des Zuwachses kommt daher, dass die neuen Alternativen öfter beurteilt sind. Sie stammen aus derselben Ordnung wie die Kandidaten der Nachbewertung.
- Auch unter den Schritten mit Urteil steigt der Anteil, um 3,2 bzw. 4,7 Punkte.
- Die Wahl selbst ändert PR 198 nicht.

## Ideen testen, 1b: Regeln lockern (31.12., Stand main fca116d5)

**Plan:** PLAN.md, Abschnitt „1b: Regeln lockern“.
- Summenwerte: `fehlersuche/regeln.json` (Pläne) und `fehlersuche/regeln-lesereingaenge-d2.json` (Eingänge wie in der App).
- Messpunkte: `fehlersuche/messpunkte.patch`, nur lokal angewandt, nicht im App-Code.
  - `__fmtSchrittFaktor` multipliziert die Schrittzeit in `passtSchritt`.
  - `__fmtOhneSpezial` schaltet `spezialOhneAnlass` ab.
  - Beide Funktionen wirken an allen Aufrufstellen: in der Umordnung (`geordnet` bzw. `geordnetAnlass`) und in `werteFest`. Die Methodenwerte selbst ändern sich nicht.
- Phasenteil aus, wie heute ausgeliefert.

| Stufe gegen heute | WLO Maß 1 (heute 8,7) | WLO „passt gut“ (28,2) | D2 Maß 1 (7,5) | zurück Maß 4 (12,0) | zurück „passt gut“ (57,9) | stummer Impuls WLO (14,9 %) | spezialisiert je Schritt WLO (11,3 %) |
|---|---:|---:|---:|---:|---:|---:|---:|
| ×1,5 | 11,1 (+2,5; 1,7 bis 3,2) | 31,8 (+4,0 je Fall) | 10,7 (+3,2; 1,4 bis 4,7) | 13,0 (+0,9) | 60,5 (+2,2) | 15,2 | 11,7 |
| ×2 | 11,5 (+2,8; 1,8 bis 3,7) | 33,0 (+4,9) | 10,9 (+3,4) | 13,2 (+1,2) | 61,2 (+3,0) | 15,0 | 10,8 |
| ganz aus | 11,8 (+3,2; 1,1 bis 4,6) | 36,7 (+6,8) | 12,0 (+4,5) | 13,5 (+1,4) | 61,5 (+3,9) | **27,0** | 10,5 |
| „spezialisiert“ aus | 10,6 (+1,9; 0,8 bis 3,5) | 36,2 (+8,0) | 9,4 (+1,9; −0,2 bis 4,7) | 15,0 (+3,0) | 61,8 (+3,9) | 14,9 | 24,3 |
| **×1,5 + „spezialisiert“ aus** | **16,0 (+7,4; 4,2 bis 12,2)** | **42,8 (+11,7)** | **14,6 (+7,1; 4,1 bis 10,4)** | **16,2 (+4,1; 3,9 bis 4,4)** | **64,2 (+5,7)** | 15,2 | **28,3** |

**Eingänge wie in der App (D2, 303 Fälle, Maß 1, gelesen aus):**

| Stufe | heute | Stufe | Unterschied |
|---|---:|---:|---|
| ×1,5 | 4,8 | 7,7 | +2,9 (0,8 bis 4,7) |
| ×2 | 4,8 | 7,7 | +2,9 (0,8 bis 4,7) |
| ganz aus | 4,8 | 7,8 | +3,0 (0,0 bis 5,4) |
| „spezialisiert“ aus | 4,8 | 3,7 | −1,2 (−3,7 bis 0,8) |
| ×1,5 + „spezialisiert“ aus | 4,8 | 8,9 | +4,0 (0,5 bis 8,2); gelesen an +4,4 (1,0 bis 8,6) |

**Prüfungen:**
- Keine Methode wird unter ihre Mindestdauer gedrückt. Der Anteil der Pläne, in denen die Mindestdauern zusammen die Planzeit übersteigen, ist in allen Stufen 0,0 %. Die Minuten bleiben bei 48,8 (WLO).
- Der Anteil beurteilter Methoden im Plan sinkt nicht, sondern steigt: WLO 19,4 % heute, 23,3 % bei ×1,5 + „spezialisiert“ aus. Der Gewinn an „passt gut“ kommt also nicht aus fehlenden Urteilen.
- Vielfalt bei WLO: 124 verschiedene Methoden heute, 153 bei ×1,5 + „spezialisiert“ aus.

**Bewertung nach der Regel:** ×1,5, ×2 und ×1,5 + „spezialisiert“ aus sind gesichert besser an WLO und an den zurückgehaltenen Abläufen und nirgends gesichert schlechter.
- „Ganz aus“ scheidet aus: Der stumme Impuls steigt auf 27 %.
- Die beiden Lockerungen verstärken sich: zusammen +7,4, getrennt +2,5 und +1,9.

**Offen vor einer Übernahme:**
- Ohne die Spezialregel steigt der Anteil spezialisierter Methoden je Schritt von 11 auf 28 % (WLO) bzw. 14 auf 34 % (zurück).
- Die Regel kam aus echten Fehlgriffen (11.12.). Rund drei Viertel der Methoden im Plan haben kein Urteil.
- Eine Gegenprobe beurteilt die neu gewählten Methoden ohne Urteil nach.

### Gegenprobe zur Spezialregel (31.12.)

**Ablauf:** Sonnet 5.5 beurteilt mit derselben Anweisung wie die Nachbewertung (`scripts/methodenwahl/nachbewertung/anweisung.md`) die Methoden ohne Urteil in den Plänen der Stufe ×1,5 + „spezialisiert“ aus.
- Fälle: 130 WLO und 130 zurückgehaltene Abläufe, zufällig unter denen mit einer neu gewählten spezialisierten Methode (Seed 42). 257 Fälle beurteilt.
- Kandidaten je Fall, gemischt:
  - neu gewählte spezialisierte Methoden
  - übrige Methoden ohne Urteil
  - bis zu zwei Methoden mit Urteil aus dem Hauptlauf als Anker
- Prüffälle D2 sind nur markiert. Testfälle sind nicht dabei.
- Zahlen: `fehlersuche/gegenprobe-spezialregel.json`. Skript: `scripts/methodenwahl/schrittwahl/auswerten_gegenprobe.py`.

| | neue spezialisierte: passt gut | übrige ohne Urteil: passt gut | Unterschied (95 %) | neue spezialisierte: passt nicht | übrige: passt nicht |
|---|---:|---:|---|---:|---:|
| WLO | 28,1 % (146) | 14,0 % (307) | +14,1 (1,4 bis 27,8) | 46,6 % | 51,5 % |
| zurück | 46,5 % (142) | 46,1 % (219) | +0,4 (−10,2 bis 10,7) | 21,1 % | 19,2 % |
| beide | 37,2 % (288) | 27,4 % (526) | +9,8 (1,2 bis 18,2) | 34,0 % | 38,0 % |

- **Anker:** 73 % bekommen dasselbe Urteil wie im Hauptlauf. Methoden mit Urteil passen weit öfter (WLO 61 %, zurück 85 % „passt gut“) als alle ohne Urteil. Das war zu erwarten, weil die Kandidaten der Nachbewertung die ersten acht der App waren.
- **Ergebnis:** Die neu gewählten spezialisierten Methoden passen nicht schlechter als die übrigen Methoden ohne Urteil, an WLO sogar besser. Die Lockerung ist gedeckt.
- **Häufigste Fehlgriffe** („passt nicht“ / beurteilt):

  | Methode | passt nicht | beurteilt | vor allem in |
  |---|---:|---:|---|
  | soll-ist-folgerung | 26 | 67 | Chemie 14, Physik 6 |
  | ablaufkarten | 22 | 29 | Religion 6, Physik 5 |
  | referenz-selbstabgleich | 9 | 24 | |

  „schreiben-mit-schreibrahmen“, Anlass der Regel am 11.12., war nur 1 von 7 Mal ein Fehlgriff.

### 1c und „eng“: Phasenteil D unter gelockerten Regeln; Spezialregel nur für einzelne Methoden (1.1.2027)

Zahlen: `fehlersuche/eng-und-d.json`. Der Bericht fürs Paper steht in `docs/qualitaet/2027-01-01-schrittwahl-messungen.md`, Abschnitte 2 und 6.

**Stufen:**
- **„eng“:** Schrittzeit × 1,5. `spezialOhneAnlass` gilt nur für ablaufkarten, soll-ist-folgerung und referenz-selbstabgleich (`FMT_MESS_SPEZIAL_BLEIBT`, Messpunkt in `messpunkte.patch`).
- **„eng4“:** wie „eng“, dazu input-anwendungs-wechsel. Die Pläne sind in allen 8.538 Fällen und 303 App-Eingängen gleich „eng“.

| „eng“ | gegen heute | gegen „× 1,5 und Spezialregel aus“ |
|---|---|---|
| WLO Maß 1 | 15,8 % (+7,1; 4,3 bis 11,7) | −0,3 (−1,6 bis 0,7) |
| WLO Maß 2, je Fall | +5,9 (3,9 bis 7,6) | −4,5 (−9,3 bis −1,5) |
| D2 Maß 1 | 15,0 % (+7,5; 4,4 bis 10,6) | +0,4 (−0,9 bis 1,6) |
| D2 Maß 2, je Fall | +7,0 (1,5 bis 10,6) | −4,0 (−8,9 bis −0,6) |
| zurück Maß 4 | 16,7 % (+4,6; 4,3 bis 4,9) | +0,5 (0,3 bis 0,6) |
| zurück Maß 2, je Ablauf | +7,7 (7,0 bis 8,3) | +2,0 (1,7 bis 2,3) |
| App-Eingänge D2 | 9,5 % (+4,7; 1,5 bis 8,7) | +0,7 (0,0 bis 1,8) |

- Der Rückgang von Maß 2 an WLO und D2 gegen „Spezialregel aus“ ist vor allem eine Frage der Deckung:
  - soll-ist-folgerung (240 Pläne an WLO) hat dort kein Urteil.
  - An ihre Stelle treten versuchsplanung (227) und bedingung-veraendern (193). Beide sind meist beurteilt, versuchsplanung zu 64 % mit „passt nicht“.
  - In der Gegenprobe ist soll-ist-folgerung an WLO zu 63 % „passt nicht“.

**Phasenteil D obendrauf, gegen dieselbe Stufe ohne D:**

| | × 1,5 | „eng“ (= „eng4“) |
|---|---|---|
| WLO Maß 1 | −0,2 (−0,8 bis 0,6) | −0,8 (−1,4 bis 0,0) |
| WLO Maß 2, je Fall | +2,9 (1,3 bis 4,2) | +2,1 (0,7 bis 3,4) |
| D2 Maß 2, je Fall | +3,9 (0,0 bis 6,7) | +4,1 (1,4 bis 6,7) |
| zurück Maß 4 | +2,2 (2,0 bis 2,4) | +1,3 (1,1 bis 1,5) |
| zurück Maß 2 | +1,4 (0,8 bis 1,9) | +0,8 (0,3 bis 1,2) |
| App-Eingänge D2, gelesen an | −0,3 (−0,9 bis 0,9) | −0,3 (−1,6 bis 1,4) |
| Stummer Impuls WLO | 15,2 → 7,2 % | 15,2 → 7,2 % |

Bei „× 1,5 und Spezialregel aus“ bringt D: WLO Maß 1 −0,5 (−1,3 bis 0,4), Maß 2 +0,9 n.s., zurück +1,5 und +2,0, App-Eingänge +0,2.
