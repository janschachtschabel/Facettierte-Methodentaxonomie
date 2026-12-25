# Auftrag PC 5: Abläufe in einem Aufruf vollständig beschriften (24.12.2026)

Jan will mehr der 34.689 Abläufe nutzen: je Ablauf Stundenmerkmale, Kurzanfrage und Kette **und im selben Aufruf** die
FMT-Elemente (Phasen, Methoden, Handlungen, Hilfen, Ansätze), dazu einen Wert, wie gut das vorhandene Element passt. Schnell
durch Parallelität, sparsam durch nur den nötigen Kontext, über Jans Abo (`claude -p`). Laufende Trainings gehen vor und
werden nicht unterbrochen. Texte, Eingaben und Ergebnisse bleiben lokal (`modellvergleich-lokal\beschriftung\`).

## 1. Eingaben und Anweisung
- `eingaben-*.jsonl` für `scripts/kettenfix/vergleich/beschriften.py` (Format im Kopf des Skripts). Der gekürzte
  Ablauftext wie bei `stundenmerkmale_800`. Stellen und Kandidaten aus `annotation\ablaeufe.jsonl.gz` (LIESMICH daneben):
  je Stelle höchstens 5 Kandidaten, sortiert nach Sicherheitswert, der Wert selbst wird **nicht** mitgegeben. Stellen, die
  automatisch schon sicher zugeordnet sind (Wert ab 0,8), nur bei jedem zehnten Ablauf zur Kontrolle mitgeben, sonst
  weglassen und die Zuordnung später übernehmen. Text nicht doppelt schicken: Steht die Stelle wörtlich im Ablauf, genügt
  ein kurzer Verweis (etwa die Phasennummer).
- `anweisung.md`: die bewährte Sonnet-Anweisung für Merkmale, Kurzanfrage und Kette (heutige 37 Ketten), dazu die
  Zuordnung mit der Passungsskala aus dem Skriptkopf. Nur Vokabulare mit Kurzdefinition, die das Modell braucht. Klarstellen:
  Passung meint das Element, nicht die eigene Sicherheit; „nichts passt“ ist eine gute Antwort; jedes vergebene Merkmal
  muss aus der Kurzanfrage erkennbar sein; Antwort ist nur die JSON-Liste, ohne Erklärung. Je Elementart eine Zeile, was gemeint ist.

## 2. Probe (ersetzt die reine Haiku-Probe; dort schon Fertiges mitverwenden)
- 150 schon von Sonnet beschriftete Abläufe (alle Merkmalswerte vertreten) und die 50 echten WLO-Pläne ohne
  KI-Vorbehalt mit **Haiku 5.5** (`--grenze=700000`), davon 40 Abläufe und die 50 WLO-Pläne zusätzlich mit **Sonnet 5.6**
  (`--grenze=400000`), beide mit derselben Anweisung. WLO-Pläne nie ins Training.
- Zuerst je ein Stapel zum Prüfen der Form. Ist die Zahl ungültiger Antworten über 5 %, Anweisung verbessern.
- Auswerten: Merkmale Haiku gegen Sonnet (Anteil gleich, Kappa je Feld), neue Sonnet-Antworten gegen die früheren (so gut
  stimmt Sonnet mit sich selbst überein), Kette beider Modelle auf den WLO-Plänen gegen `ketten-gold.jsonl` (beste oder
  auch_gut), Elemente: gleiche Wahl je Elementart, Verteilung der Passung je Modell und wie oft beide „0 oder 1“ sagen.
  15 Passungswerte 0 oder 1 je Modell von Hand lesen: berechtigt oder nicht?
- Tokens je Ablauf getrennt nach Eingabe, Cache und Ausgabe, Dauer je Stapel; Hochrechnung für 2.000 und 34.689 Abläufe.
- Lernkurve der n-Gramme aus dem vorigen Auftrag, falls noch nicht gerechnet.
- Protokoll (nur Zahlen) pushen, kurz melden und **auf die Freigabe der Portion warten**.

## 3. Portion von 2.000 Abläufen (erst nach der Freigabe)
- 1.600 gezielt: Ein n-Gramm-Modell aus allen beschrifteten Fällen sagt die Merkmale der übrigen Abläufe vorher; gewählt
  wird nach seltenen Werten und Ketten (unter 100 Trainingsfälle zuerst), höchstens 150 je Wert, alle Bildungsstufen.
- 400 zufällig: für ein unverzerrtes Bild, wie oft FMT-Elemente fehlen, und als Gegengewicht zur gezielten Wahl.
- Bereits beschriftete Abläufe und die Testfälle ausschließen. `--parallel` so hoch, wie es ohne Fehler und ohne Störung
  des Rechners geht (mit 6 beginnen). Feste Grenze per `--grenze`; bei „angehalten“ melden.

## 4. Schwache Stellen
`--schwach=` schreibt die Stellen mit Passung 0 oder 1 nach Elementart und Stichwort. Die Gruppen danach mit dem **ganzen**
Katalog (Namen, Alternativnamen, Kurzbeschreibung) abgleichen: gibt es den Eintrag doch, war nur der Kandidat nicht dabei.
Ergebnis: Liste je Elementart mit Anzahl, nächstem Element und Urteil „fehlt im Katalog“, „Kandidat war nicht dabei“ oder
„unklar“, als `/evaluation/kettenfix/setfit/schwache-stellen.md` (nur Stichwörter und Zahlen, keine Ablauftexte).
