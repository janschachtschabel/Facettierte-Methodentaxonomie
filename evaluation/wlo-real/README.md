# Realer Testsatz aus WLO-Unterrichtsplänen (2026-12-11)

Ergänzung zum synthetischen 300er-Satz: 178 echte Verlaufspläne von WirLernenOnline (Inhaltstyp „Unterrichtsplan“),
je Fall die Eingabe einer Lehrkraft (Fach, Stufe, Dauer, Thema, Ziele, Vorwissen, Ausstattung) und ihr Ablauf
(Phasen, Minuten, Sozialform, Methode). Volltexte liegen nicht im Repo; die Fälle enthalten nur abgeleitete
Strukturangaben und WLO-Metadaten (Kennung, Titel, Anbieter, Lizenz, URL).

## Herkunft

| Schritt | Ergebnis |
|---|---|
| Metadaten (edu-sharing ngsearch, feste Sortierung) | 2.436 Unterrichtspläne, 1.868 Methoden, 412 Lernobjekte/-pfade |
| Originale (Seite, verlinkte PDF/DOCX/ODT) | 2.401 von 2.848 mit Datei, 569 mit Dokument |
| Verlaufsplan-Signale (Phasenwörter, Minuten) | 617 Kandidaten |
| Geschichtete Stichprobe, gelesen | 309, davon 178 echte Stundenverläufe (131 verworfen: Reihenabläufe, Portalseiten, Materialsammlungen) |
| Doppelextraktion (10 Fälle) | Phasen, Minuten, Stundenwahl 10/10 gleich; Methodenname je Phase 22/39 |

Skripte und Arbeitsauftrag: `scripts/wlo-testsatz/` (Abruf und Extraktion liefen auf einem PC, weil WLO aus der
Cloud gesperrt ist). Der Textendpunkt `/textContent` ist anonym gesperrt (403); der Text kommt aus den Originalen.

## Messung (`npx tsx scripts/wlo-testsatz/messung.mts <label> [paare.jsonl]`)

| | Ausgang main 7a6038d (`ausgang-main.json`) | Nach Lesekorrektur (`nach-lesen.json`) |
|---|---|---|
| Stufe | 154/177 | 170/177 |
| Fachbereich | 137/140 | 137/140 |
| Dauer | 107/109 | 107/109 |
| Zeit gefüllt | 93/109 | 93/109 |
| Phasen je Plan (Lehrkraft / App) | 4,4 / 5,1 | 4,4 / 5,1 |

Lesekorrektur: „Klasse ab 9“ und die Schulformen Berufsfachschule/Handelsschule. Der 300er-Satz bleibt unverändert
(0 von 300 Plänen geändert). Test: `apps/server/test/wlo-real.test.ts` (Untergrenzen).

## Blindes Gutachten (`gutachten-ausgang.json`)

Je Fall zwei Abläufe A/B in zufälliger Reihenfolge, beurteilt von Fable 5.2 nach `scripts/wlo-testsatz/AUFTRAG-*.md`.

| Runde | Fälle | Lehrkraft besser | App besser | gleich | Gesamtnote Lehrkraft / App |
|---|---|---|---|---|---|
| 1: ganzer Ablauf | 178 | 173 | 1 | 4 | 2,13 / 4,06 |
| 2: nur Methodengerüst | 175 | 164 | 4 | 7 | 2,17 / 3,61 |

Einschränkung: Die Gutachter erkannten den App-Plan in 352 von 353 Fällen (Phasennamen, Methodennamen, Länge).
Das Urteil ist also nicht blind im strengen Sinn. Die Richtung ist trotzdem eindeutig, und die Mängel sind konkret:
zu generisch (166), Methode passt nicht (128), Ziel verfehlt (95), keine fachliche Arbeit (68).

## Befunde für die App

1. Wenige Ablaufvorlagen: 64 Pläne nutzen dieselben fünf Phasen (Vorwissen → Konzept → Konsolidieren → Transfer →
   Reflexion), 33 die Urteilsvorlage, 25 die Gestaltungsvorlage. Lehrkräfte planen meist drei bis vier Phasen
   (Einstieg, Erarbeitung, Sicherung).
2. Füllmethoden: `blitz-anwendung` steht in 62 % der Pläne, `stummer-impuls` in 25 %; als unpassend genannt werden
   vor allem Kurztransfer, Aktives Zuhören, Zielscheiben-Feedback, Freihandexperiment, Diagnosebogen, Votum-Ei.
3. Kurze Diagnose-, Feedback- und Abrufphasen verdrängen die fachliche Erarbeitung (Mangel „keine fachliche
   Arbeit“ 68-mal). Lehrkräfte geben Erarbeitungsphasen im Median die Hälfte der Zeit (84 Pläne mit Minuten).
4. Häufigste Methoden der Lehrkräfte (Katalogabgleich): Referat/Präsentation, Klassendiskussion, Lehrervortrag,
   Lehrgespräch, Stummer Impuls, Film, Brainstorming, Gruppenarbeit, Internetrecherche.

## Methodenabgleich

- Inhaltstyp „Methoden“ (1.868): 286 Treffer, 167 ähnlich, 38 fehlen, 98 Sammlungen, 1.279 ohne Methode
  (Arbeitsblätter, Werkzeuge, Fachinhalte). Fehlende sind meist Theater-, Sprach- und Aufwärmübungen
  (`scripts/wlo-testsatz/daten/methoden-abgleich.csv`).
- Methoden in den 178 Plänen (711 Nennungen): 289 Treffer, 254 ähnlich, 161 freie Umschreibung, 7 fehlen
  (`methoden-in-plaenen.csv`).

## Verbesserungen nach dem Gutachten (2026-12-11)

Gemessen auf den 178 Fällen und dem 300er-Satz (`nach-verbesserung.json`). Das Gutachten liegt als
`apps/server/test/wlo-real/gutachten.json` vor: 389 Methoden, die die Gutachter im App-Plan unpassend nannten.

| Stand | Zeit gedeckt | unpassende bleiben (WLO) | `blitz-anwendung` | 300er unpassend |
|---|---|---|---|---|
| Ausgang (main 0b943e7) | 93/109 | 389/389 | 110 | 120/469 |
| Kurzmethode füllt keine Arbeitsphase | 101/109 | 346/389 | 51 | 126/469 |
| + Spezialformat nur mit Anlass | 101/109 | 343/389 | 51 | 124/469 |
| + neue Methode Transferaufgabe | 101/109 | 335/389 | 47 | 117/469 |

- **Kurzmethode füllt keine Arbeitsphase:** In einem Hauptschritt ab 15 Minuten kommt eine Methode mit höchstens
  15 Minuten Höchstdauer zuletzt, wenn sie höchstens zwei Drittel der Schrittzeit tragen kann.
  Blindvergleich alt gegen neu (Fable, geänderte Fälle): WLO 36:24, 300er 45:40 für neu.
- **Spezialformat nur mit Anlass:** Eine spezialisierte Methode, die weder genannt noch für den Schritt typisch ist und
  im Text keinen Bezug hat (semantische Nähe unter 0,3), kommt in einem Hauptschritt nach allgemeinen Methoden.
  Grund: „Schreiben mit Schreibrahmen“ wurde nach der ersten Regel zum neuen Lückenfüller (46-mal unpassend).
- **Katalogslücke geschlossen:** Für einen Transferschritt von 20 bis 30 Minuten gab es kaum allgemeine Methoden; deshalb
  sprangen Spezialformate ein. Die neue Methode „Transferaufgabe“ (15–35 Minuten, Einzel- oder Partnerarbeit, alle
  Fachbereiche, Status Entwurf, Aufnahme von Jan am 2026-12-11 freigegeben) gewann im Blindvergleich gegen den Stand
  ohne sie WLO 54:14 und 300er 66:24 (Noten 3,72 → 3,10 und 3,45 → 2,92). Sie ist die erste Neuaufnahme nach der
  Migration (`provenienz.neu_4_1`); Tests, die mit Ausgangsständen vergleichen, lassen Neuaufnahmen aus
  (`packages/fmt-core/test/neuaufnahmen.ts`). Im 300er sinkt Experiment von 17 auf 16 von 19.
- **Nicht umgesetzt:** weniger Phasen je Plan. Das Weglassen von Rand- oder Nachschritten bricht die Ablaufprüfung
  (R-04: jede Funktion der Kette muss abgedeckt sein); das braucht eine Entscheidung über die Kettenvorlagen.

## Zurückgehaltener Prüfsatz (100 neue Pläne)

Vor den Änderungen gezogen (`apps/server/test/wlo-real/pruefsatz.json`, Herkunft `scripts/wlo-testsatz/pruefsatz.py`) und
erst danach gemessen, damit die Verbesserungen nicht auf ihn zugeschnitten sind. `pruef-vorher.json` ist main 0b943e7,
`pruef-nachher.json` der Stand dieses Abschnitts.

- Stufe 97/100 in beiden Ständen; Zeit gedeckt 67/71 → 69/71.
- 31 von 100 Plänen ändern sich. Blindvergleich alt gegen neu (Fable, nur geänderte Fälle): **29:2 für neu**,
  Noten 4,06 → 3,34. Am häufigsten unpassend im alten Stand: Kurztransfer (14); im neuen: Aktives Zuhören (4),
  Zielscheiben-Feedback (3), Transferaufgabe (2).

## Vorschläge V1 und V2 (von Jan am 2026-12-11 freigegeben)

- **V1 Kürzere Stunden ohne eigene Schlussreflexion:** Kettenschritte können `entfaelltBisMin` tragen. Bei Stunden bis
  50 Minuten entfällt die Schlussreflexion in fünf Ketten (Konzeptaufbau, PBL-Siebensprung, Projektlernen, Fertigkeit
  Bewegung, vollständige Handlung); R-04 verlangt sie dann nicht. Ob ein Zeitfenster für einen ganzen Ablauf reicht,
  zählt weiter alle Schritte der Kette. Bleibt ein Schritt nur deshalb offen, weil jede Methode mehr Minuten braucht,
  als das Fenster hat, antwortet `/api/plan` mit Methoden für eine Phase. Blindvergleich: WLO 27:16, Prüfsatz 19:10,
  300er 27:15 für neu; Phasen im Mittel 5,1 → 4,9 (Lehrkräfte 4,4).
- **V2 Spezialformate auch in Sicherung und Schluss nur mit Anlass:** Aktives Zuhören, Zielscheiben- und
  Fünf-Finger-Feedback sind als spezialisiert markiert (Entscheidung durch Claude); die Anlassregel gilt jetzt auch für
  Sicherungs- und spätere Randschritte. Blindvergleich: WLO 32:5, Prüfsatz 14:1, 300er 31:7 für neu.
- Gemeinsam: im Gutachten unpassend genannte Methoden 335 → 276 von 389; 300er 117 → 112. Zeit gedeckt 101 → 100/109
  (ein 90-Minuten-Plan kommt auf 81 Minuten, siehe Test).
- **Verworfen (V3):** dieselbe Regel für Einstiege und vier weitere Formate; auf dem Prüfsatz nur 15:13, überangepasst.
- Der Prüfsatz ist damit zweimal für Entscheidungen genutzt und nicht mehr unabhängig; die Schlusskontrolle läuft auf
  einem frisch gezogenen Satz.

## Frischer Testsatz (192 Pläne, Schlusskontrolle)

Nach V1/V2 neu aus WLO gezogen (`apps/server/test/wlo-real/frischsatz.json`, Herkunft `scripts/wlo-testsatz/AUFTRAG-FRISCHSATZ.md`,
`daten/LIESMICH.md`), dünne Fächer, Stufen und Dauern zuerst; vor der Messung von niemandem mit dem Planer angesehen.
Ziel waren 250 Pläne, der Pool war nach 605 gelesenen Kandidaten erschöpft. `frisch-alt.json` ist main 0b943e7
(vor allen Verbesserungen dieses Tages), `frisch-neu.json` main 1a3f9a0.

- Zeit gedeckt 129/150 → 137/150; Stufe 163/180 in beiden Ständen; Phasen im Mittel 5,0 → 4,9 (Lehrkräfte 4,8).
- 130 von 192 Plänen ändern sich. Blindvergleich (Fable, 6 Gutachten, nur geänderte Fälle): **95:30 für neu**, 5 gleich,
  Noten 3,79 → 3,36. Unpassend genannte Methoden 194 → 114. Am häufigsten unpassend im alten Stand: Zielscheiben-Feedback
  und Aktives Zuhören (je 20), Kurztransfer (19); im neuen: Abrufquiz (10), Daily Review (9), Kooperatives Skript (8),
  Freihandexperiment (8).
- Befund Stufenerkennung: von 17 Abweichungen sind mehrere ausdrückliche Angaben, die überstimmt werden
  („Erwachsenenbildung“, „Grundschule“, „Sekundarstufe II“ → sek1; „1. Ausbildungsjahr“ → primar).
