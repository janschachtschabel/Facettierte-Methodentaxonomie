# Durchlauf für die Phasentexte

Vorbereitung für ein kleines Modell, das im letzten Baukastenschritt je Phase einen kurzen Text schreibt. Der Durchlauf schickt die
synthetischen Abläufe ohne Sprachmodell durch die App und ergibt eine Zeile je Phase mit der Eingabe des Modells. Schritt 4 schreibt und beurteilt Zieltexte; er kostet Geld.

| Schritt | Skript | Läuft auf | Ergebnis |
|---|---|---|---|
| 1a | `vorbereiten.py` (pyarrow) | beliebig | Planung, Kurzanfrage, Fach, Etiketten und Suchbegriffe je Ablauf |
| 1b | `plane.mts` (nach `npm run build:data`) | beliebig, mit `TEIL=i/n` parallel | Phasen je Ablauf |
| 1c | `suchen.mts` | beliebig | Pläne mit Suchkennung, WLO-Suchen ohne Doppelte |
| 2 | `wlo_abruf.py` (nur Standardbibliothek) | Rechner mit Zugang zu WLO | Trefferlisten, setzt nach Abbruch fort |
| 3 | `zusammenstellen.mts` | beliebig | eine Zeile je Phase: Eingabetext und 0 bis 2 Materialien, dazu die Stichprobe für den Versuch |
| 4a | `vorpruefung.mts` | beliebig | 30 Phasen aus dem Trainingsteil mit der heutigen Ausarbeitung, für die Vorprüfung |
| 4b | `zieltexte.py` (Paket `anthropic`, `ANTHROPIC_API_KEY`) | Rechner mit dem Schlüssel | Zieltexte (Haiku), automatische Prüfung, blinde Urteile (Sonnet), alles als Batches zu höchstens 1.000 Anfragen |
| 4c | `app-vergleich.mts`, `zieltexte.py antworten` und `urteile` | Cloud, dann Rechner mit dem Schlüssel | Vergleicht zwei Fassungen der LLM-Ausarbeitung in der App an denselben Phasen: Anfragen der App, Antworten von Haiku, blinde Urteile |
| 4d | `zieltexte.py nachschreiben`, `uebernehmen` | Rechner mit dem Schlüssel | Texte ohne ihr Material oder mit zu wenig Themenbezug neu schreiben und einsetzen |
| 4e | `zieltexte.py pakete`, `auswerten` | überall | Urteile von Unteragenten statt über die API; `erfunden` und `vergleichen` testen Haiku als Prüfer |
| 5 | `datensatz.py` (pyarrow) | Rechner mit den Texten | Datensatz mit Zieltext, Mängeln und Angabe, ob das Material im Text vorkommt, je Phase |
| 6 | `training.py` (torch, transformers, datasets, sentencepiece, protobuf) | GPU 0 der Workstation, Tempo auf der CPU | Vokabular kürzen, Längen, Training, Texte erzeugen, Rechenzeit |

- Kette und Merkmale kommen aus den vorhandenen Etiketten, nicht aus dem Stundenleser. Das prüft also nicht, wie gut die App liest.
- Material wählt `waehlePhasenmaterial` aus `@fmt/core`, dieselbe Funktion wie in der App. Unsichere Treffer kommen nicht in die Daten.
- `teil` trennt nach Thema: Training, Auswahl und Test (90/5/5) haben keinen stärksten Themenbegriff gemeinsam.
- Zu allgemein ist ein Text, der weniger als `THEMA_MIN` Begriffe aus Thema und Zielen aufgreift; Wörter der Methode und der bloße Titel zählen nicht. `themenschwelle` stellt die Zahl der Begriffe Sonnets Note gegenüber.
- `anweisungen/zieltext.md` ist der Auftrag für die Zieltexte, `anweisungen/bewertung.md` der für das blinde Urteil.
- Gewählt ist diese Fassung von `zieltext.md` nach fünf Testrunden (27.12.2026). Eine strengere machte die Texte allgemeiner (Themenbezug 2,96 statt 3,24), eine freiere brachte in 33 statt 11 von 60 Phasen Erfundenes. Danach wurde der Maßstab für Erfundenes genauer gefasst; an 60 neuen Phasen: Themenbezug 3,23 (heutiger Text ohne LLM 1,35), 6 Phasen mit Erfundenem, 120 von 120 Urteilen für den neuen Text.
- Nachlauf (27.12.2026): 79 % der Phasen mit Material nennen es (vorher 48 %), bei weiteren 18 % hielt Haiku es für unpassend; dort steht in der Eingabe `Material: keines`. Neu geschriebene Texte mit Zielen: Themenbezug 3,87 statt 2,78, 53 von 60 Vergleichen gewonnen, Erfundenes in 10 statt 7 Phasen. Ohne Ziele stieg der Themenbezug ebenso (3,77 statt 2,63), aber 24 statt 3 von 60 Texten erfanden Fachinhalt; diese Phasen sind deshalb nicht `fuersTraining`.
- App-Anweisung (27.12.2026): Eine Pflicht, jedes Material mit Titel in einem Schritt zu nennen, wurde in drei Fassungen geprüft und nicht übernommen. Die mildeste nannte den Titel in 73 statt 29 von 120 Phasen, setzte Material aber öfter falsch ein (24 und 25 statt 13 und 16) und gewann nicht (54 und 55 gegen 66 und 65 Urteile). Die heutige Anweisung baut das Material meist umschreibend ein.
- Haiku taugt nicht als Prüfer für Erfundenes: 13 der 24 sicheren Fälle gefunden, 29 von 45 Meldungen unbestätigt.
- Planungstexte, Trefferlisten und Ergebnisse bleiben außerhalb des Repos.
- Für das Training des Modells: `TRAINING.md`.
- Tests: `npx vitest run test/phasentexte.test.ts` in `apps/server`, `python -m unittest test_wlo_abruf test_zieltexte test_datensatz test_training` in diesem Ordner.
