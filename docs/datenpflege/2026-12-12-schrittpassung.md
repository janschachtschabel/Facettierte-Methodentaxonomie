# Schrittbezogene Planung (2026-12-12)

Umsetzung des Konzepts „Schrittbezogene Planung“ (freigegeben von Jan am 2026-12-12). Alle neuen Daten haben den Status **Entwurf**.

## Was neu ist

- **Auszeichnung je Methode** (`data/entwurf/schrittpassung.json`): Klasse (methode, grossform, sozialform, hilfe, werkzeug), Kernhandlungen, Nebenhandlungen und Aufgabentypen (Konfrontation … Transfer, nach Leisen 2015). Zwei Modelle kodierten unabhängig. Übereinstimmung: Klasse 329/346, Kern α = 0,79. Uneinigkeiten in 15 Fällen hat Claude entschieden (`entschieden_von: claude`, Skript `scripts/fmt4/schrittpassung/zusammenfuehren.py`). Die Projektion schreibt `handlung`, `handlungNeben`, `aufgabentyp`, `schrittklasse` in die Bausteine.
- **Schrittprofile** (`data/ketten.json`): jeder Kettenschritt nennt Handlung, Aufgabentyp und Lernprodukt.
- **Matching je Schritt** (`ranking.ts`, `zuordnung.ts`): in Arbeitsschritten (haupt, sicherung) kostet eine Methode ohne passende Kernhandlung (Gewicht 5, nur Nebenhandlung zählt halb) bzw. ohne passenden Aufgabentyp (3). Genannte und typische Methoden des Schritts sind ausgenommen. Ein Malus für „Rahmenmethoden“ wurde geprüft und verworfen (verlor im Blindurteil).
- **Lernzustände**: `problem-erschlossen` und `erstwissen-ungesichert` schließen `vorwissen-aktiviert` ein.
- **PS-I-Regel**: In der Grundschule wird eine aus der Zielart gewählte Erkundungskette (5E, Problemlösen, Siebensprung) durch Konzeptaufbau ersetzt (Sinha & Kapur 2021). Nur bei Wahl über die Zielart, nicht bei ausdrücklich erkundenden Aufgaben.
- **Neue Zielarten und Ketten** (Entwurf): Erfahrung reflektieren, Simulieren, Werke erschließen (Rezeption), dazu passende Ablaufmuster.

## Messung

- Phasenurteil (Fable blind, 150 feste Fälle): passende Phasen 50,2 → 51,6 %, unpassende 17,7 → 16,3 %, Note 3,48 → 3,36, Planvergleich 23:12 für neu.
- Abschluss auf 130 geänderten, vorher ungenutzten Plänen: Note 3,63 → 3,62, passend 44,3 → 45,4 %, 33:29. Pläne mit neuer Kette 7:4 (Note 3,75 → 3,60), Pläne mit nur anderen Methoden 26:25. Die Gewichte allein verbessern die Methodenwahl also kaum messbar; sie verschlechtern sie aber auch nicht.
- Kettenwahl: dev 189 → 186/278, Frisch 126 → 121/192 gegen die alten Labels. Der Rückgang sind überwiegend Fälle ohne passende alte Kette, die jetzt auf die neuen Ketten gehen.

## Bewusst nicht umgesetzt

- Objektliste braucht/erzeugt je Schritt: deckt `fmt4/schrittfluss.ts` und die Ablaufprüfung schon ab.
- Neuer Abschlusssatz aus ZUM-Lernpfaden: offen.
