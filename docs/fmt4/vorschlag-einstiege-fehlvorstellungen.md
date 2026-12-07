# Vorschlag: weitere Einstiegsmethoden für „Fehlvorstellungen sichtbar“ (Entscheidung 1)

Stand 2026-12-07 · Freigabeliste `data/fmt4/freigabe/einstiege-fehlvorstellungen.json` (`freigegeben: null`, wirkt erst nach Freigabe)

## Anlass

Jan (2026-12-07): „Weitere Einstiegsmethoden zuordnen – vorhandene Methoden vorschlagen, die ‚Fehlvorstellungen sichtbar‘
erzeugen; wirkt nach Freigabe der Daten.“ Hintergrund: Der erste Schritt der Kette Konzeptaufbau (`k1`) hat das Ziel
`fehlvorstellungen-sichtbar`. Heute liefern 17 Profile diesen Zustand; nach den Regeln gegen Positionslinie,
Vier-Ecken-Methode und Live-Abstimmung bleiben als kurze, allgemeine Einstiege fast nur Ampelspiel und Concept Cartoon.
Das Ampelspiel eröffnet 18 von 30 Themenszenarien (golden „Einstiege wechseln“: 0,6, Grenze 0,5).

## Auswahl

Kandidaten unter den 345 Profilen: liefern den Zustand heute nicht, keine Vorbedingung, `dauerMin` ≤ 15, kein
„ungeeignet bei Stufe“, Lernfunktion Orientierung oder Diagnose, kein Raum- oder Technikbedarf über den Schreibplatz
hinaus. Vorgeschlagen ist nur, wo die Durchführung der Methode Vorstellungen der Lernenden offenlegt (nicht nur
Vorwissen aktiviert).

| Methode | Dauer | Warum sie Fehlvorstellungen sichtbar macht |
|---|---|---|
| `entry-ticket` | 3–7 | Diagnosefragen zu Stundenbeginn, alle antworten einzeln schriftlich; die Schnellsichtung zeigt jede Vorstellung, auch die falschen. |
| `kwl-methode` | 8–15 | Spalte K hält fest, was die Lernenden zu wissen glauben; die Durchführung sieht vor, Fehlvorstellungen in K zu markieren. |
| `rosenshine-daily-review` | 5–10 | Kernfragen still schriftlich oder auf Mini-Whiteboards, Abgleich mit „Fehlerquellen direkt klären“; schon als Einstieg positioniert. |
| `tps` | 5–12 | Jede Person legt sich in der Denkzeit schriftlich auf eine Erklärung fest, die im Tandem und in der Vorstellung offen wird. |
| `erotematik` | 5–15 | Offene Warum-Fragen mit Wartezeit, Antworten gehen an andere Lernende statt bewertet zu werden; Alltagsvorstellungen werden hörbar. |
| `freihandexperiment` | 5–20 | Die Klasse versucht ein Alltagsphänomen zu erklären, Erklärungsversuche werden als Vermutungen festgehalten (nur Naturwissenschaft/Technik). |

Geprüft, aber nicht vorgeschlagen (Begründung in der Liste): `numbered-heads-together` (als Einstieg bleibt der
90-Minuten-Plan Chemie „Periodensystem“ bei 80 Minuten, golden „zeitbudget“ rot), `blitzlicht`, `abc-liste`,
`soziometrie-aufstellung`, `wortwolke`.

## Wirkung (simuliert)

Simulation: Aussage `learning_state.produces = fehlvorstellungen-sichtbar` an den sechs Profilen ergänzt, projiziert,
`npm run build:data`, gemessen, danach Profile und Bausteine zurückgesetzt. Ohne E5 (`FMT_E5_MODEL_DIR=none`).

**golden „Einstiege wechseln“** (30 Themenszenarien, 90 Minuten): grün.

| Einstieg | heute | mit Vorschlag |
|---|---:|---:|
| Ampelspiel | 18 | 5 |
| Concept Cartoon | 6 | 1 |
| Rosenshine Daily Review | – | 6 |
| KWL-Methode | – | 4 |
| Erotematik | – | 3 |
| Think-Pair-Share, Entry-Ticket, Stummer Impuls | – / – / 2 | je 2 |
| übrige (Murmelgruppe, Freihandexperiment, Vorhersage-Aufgabe, Aktuelle Stunde, Aufwärmen) | 4 | 5 |
| **höchster Anteil** | **0,60** | **0,20** |

In 45 Minuten ebenfalls 0,60 → 0,20. Die übrigen golden-Tests bleiben grün (mit `numbered-heads-together` wurde
„zeitbudget“ rot, deshalb ist die Methode nicht in der Liste).

**300er-Messung** (`npx tsx scripts/fmt4/messung-300.mts pr1-t3sim`, Vergleich Stand HEAD nach Task 1 und 2):

| Kennzahl | HEAD | mit Vorschlag |
|---|---:|---:|
| Fehlbesetzungen laut Gutachten, die bleiben | 128/469 | **126/469** |
| leere Pläne | 0 | 0 |
| Stufenverstöße | 0 | 0 |
| Pläne unter 85 % der Zeit | 1 | 1 |
| fachfremde Methoden | 12 | 12 |
| verschiedene Methoden | 150 | 149 |
| geänderte Pläne | – | 77 von 300 |
| Ampelspiel als erster Schritt | 40 | 19 |

Zwei Fehlbesetzungen fallen weg (Fälle 30 und 67: Ampelspiel), drei kommen hinzu (247, 248, 277: andere Wahl im
Hauptteil nach dem neuen Einstieg, u. a. `productive-failure`, `entdeckendes-lernen`, `kooperatives-skript`).

## Folgen vor der Freigabe

- **Kernsuite:** Mit dem Vorschlag wird `qualitaet` Fall `bs-it-netzwerk-ohneinternet` rot: Mit Erotematik als
  Einstieg ändert sich der ganze Plan (heute `placemat > entdeckendes-lernen > fehleranalyse > brain-dump >
  blitz-anwendung > reflexionsprompt`, dann `erotematik > fehleranalyse > numbered-heads-together > experiment >
  reflexionsprompt`); mit der Methode `experiment` meldet er einen Sicherheitshinweis, den der Fall ausschließt. Vor der
  Freigabe prüfen (Experiment im Computerraum ohne Experimentanlass).
- **Ausgangsvergleich:** `ausgang.test.ts` bleibt mit und ohne Vorschlag bei denselben drei Abweichungen.
- **FMT-3-Abgleich:** `fmt3/ergaenzungen.test.ts` verlangt für jede Abweichung vom FMT-3-Referenzbaustein einen
  Eintrag in `data/fmt3/ergaenzungen/abweichungen.json`; die Liste nennt dafür je Eintrag `fmt3_abweichung`.
- **Anwenden:** `scripts/fmt4/freigabe-anwenden.mjs` liest diese Liste nicht. Freigegebene Einträge als Korrektur in
  `datenkorrekturen.json` übernehmen (`facette: learning_state.produces`, `hinzufuegen: ["fehlvorstellungen-sichtbar"]`,
  `fmt3_abweichung` wie angegeben), dann `node scripts/fmt4/freigabe-anwenden.mjs && npm run build:data`.
