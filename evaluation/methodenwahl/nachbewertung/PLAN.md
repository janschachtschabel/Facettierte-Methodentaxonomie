# Nachbewertung der Methoden je Phase: Messplan (vor dem Lesen festgelegt, 29.12.2026)

Auftrag Jan (29.12.2026, 18:02 und 18:03): alle Trainingsabläufe je Phase nachbewerten lassen, über das Abo mit parallelen
Abfragen, die WLO-Beiträge ergänzen, und je Phase weitere Merkmale mitlesen.

## Warum

Die Methodentabelle (`data/methodenwerte.json`) lernt an 3.123 WLO-Beiträgen mit dem Ziel „vom Beitrag verwendet“. Die
synthetischen Abläufe tragen bisher nur den Phasenwert bei, weil ihre verwendeten Methoden den Generator spiegeln: an Abläufen
gelernt trifft die Tabelle an WLO 14,2 % unter den ersten fünf, „immer die häufigsten“ 13,3 %
(`evaluation/methodenwahl/kreuzpruefung.json`). Ein Urteil „passt“ statt „verwendet“ soll die Abläufe als Lernmenge brauchbar
machen und an WLO einen fairen Maßstab geben, der vertretbare, aber nicht verwendete Methoden nicht als Fehler zählt.

## Daten

- Lernmenge: alle synthetischen Trainingsabläufe des Trainingspakets (Kennung `u-…`, Teil `train`). Nicht gelesen werden die
  6.863 zurückgehaltenen Abläufe und die 710 Testfälle.
- Prüfstein: die 3.123 WLO-Beiträge der Methodentabelle (Kennung `x-…`), je Beitrag eine Einheit ohne Phasen. Die 400 Prüffälle
  der Parameterlisten (D2) werden mitgelesen, aber nie zum Lernen verwendet.
- Keine Texte, keine Urteile je Fall und keine Kandidatenlisten ins öffentliche Repo. Ins Repo kommen nur Plan, Skripte,
  Anweisung und Zusammenzählungen.

## Was je Phase gelesen wird

Je Ablauf und Phase, in einem Aufruf je Stapel von zehn Abläufen:

| Feld | Werte |
|---|---|
| `u` Urteil je Kandidat | 2 passt gut (würde hier eingesetzt), 1 vertretbar mit Abstrichen, 0 passt nicht |
| `lf` Lernfunktion | orientierung, erwerb, verstehen, anwendung, problemloesen, konsolidierung, metakognition, diagnose, organisation |
| `sf` Sozialform | einzeln, partner, gruppen-gleich, gruppen-arbeitsteilig, stationen, plenum, keine-angabe |
| `af` Arbeitsform | die 13 Werte von `hauptarbeitsform`, keine-angabe |
| `ma` Materialart | bis zu zwei WLO-Inhaltstypen aus `data/crosswalk/wlo-materialrollen.json` oder `keins` |

Kandidaten je Phase, in gemischter Reihenfolge (Seed 42), damit die verwendete Methode nicht auffällt:

1. die in der Phase verwendeten Methoden (Zuordnung mit Passung ab 6 oder sichere Zuordnung; ohne Phasennummer gelten sie für alle Phasen des Ablaufs),
2. die ersten acht Einzelmethoden und Großformen der App für diese Stunde und Phase (Methodenwert mit allen Köpfen, Phasenwert
   und Elementteil wie `nachMethodenwert`),
3. eine zufällige Katalogmethode als Kontrolle.

Bei WLO gilt dasselbe für den ganzen Beitrag, mit den ersten zehn der App.

## Modell und Lauf

- Sonnet 5.5 (`claude-sonnet-5-5`) über `claude -p` im Abo, Aufwand niedrig, ohne Werkzeuge, mit `beschriften.py` (Drossel,
  Fortsetzen, Kontingentschutz). Parallel so viele Aufrufe, wie die Workstation unter halber Last trägt.
- Halt bei 98 % des Wochenkontingents (gilt für alle Threads zusammen), Fortsetzung nach dem Reset.
- Probelauf mit 100 Abläufen und 50 WLO-Beiträgen vorab: Format, Tokens je Ablauf, Urteil der Kontrollmethode. Daraus die
  Hochrechnung des Verbrauchs.
- Reihenfolge der Portionen: gleich viele je Bildungsstufe, seltene Ketten zuerst, damit ein vorzeitiger Halt ausgewogen bleibt.

## Prüfung der Urteile (vor jedem Lernen)

- Gegenlesung: 200 zufällige Einheiten (100 Ablaufphasen, 100 WLO-Beiträge), blind und mit derselben Anweisung von Opus 5.5
  (`claude-opus-5-5`). Ausgewiesen: Übereinstimmung und gewichtetes Kappa je Feld.
- Kontrolle: Die zufällige Katalogmethode darf höchstens in 10 % der Phasen „passt gut“ bekommen.
- Grenze: Liegt das gewichtete Kappa der Urteile unter 0,4 oder verfehlt die Kontrolle die Grenze, wird nicht gelernt. Dann
  Bericht an Jan mit Ursache.

## Lernen und Messen

- Methodentabelle neu mit dem Ziel „passt“ (Urteil 2 voll, 1 halb), alle Köpfe, lückenfest mit Kopie wie
  `scripts/methodenwahl/alle_koepfe.py`, gelernt an den Abläufen, an den Abläufen und WLO zusammen, und zum Vergleich an WLO allein.
- Phasenwert aus den Urteilen statt aus der Häufigkeit, je Lernfunktion der Phase.
- Messung, gepaart gegen die heutige Tabelle, Bereich über Anbieter gezogen:
  - WLO, fünf Falten nach Anbieter: Anteil „passt gut“ unter den ersten fünf (neuer Maßstab) und „verwendet unter den ersten
    fünf“ (bisheriger Maßstab), Großformen unter den ersten drei,
  - D2: dieselben Maße mit Stundenleser GeistBERT und mit bekannten Merkmalen,
  - nur Kernfelder (lückenfest).
- Entscheidungsregel wie bei Kette und Ansatz: Einbau, wenn nirgends gesichert schlechter und lückenfest; bei gesichert schlechter
  Ursache suchen und offen melden.

## Materialart

Die Materialart je Phase wird zuerst nur ausgezählt (je Lernfunktion, Methode und Stufe). Ob sie die Materialvorschläge
(`packages/fmt-core/src/phasenmaterial.ts`) verbessert, ist ein eigener Schritt mit eigener Messung.
