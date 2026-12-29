# Ketten- und Ansatzwahl mit allen Merkmalen (29.12.2026)

Anlass: Jan (29.12., 10:39 und 10:40): Die Kettenwahl mit neun Merkmalen ist nicht der Arbeitsstand; alle Merkmale sollen gewichtet in die Wahl
eingehen, in App und Bericht, und bei allen Elementen ist zu prüfen, ob sie alle Merkmale richtig nutzen.

**Entscheidungsregel** (gegenüber `PLAN.md` geändert, weil alle Merkmale ausdrücklich gewollt sind): Eine Tabelle mit allen Merkmalen ersetzt die
bisherige, wenn sie bei keinem Leser an den 400 Prüffällen (D2) und bei der Kette auch nicht an den 6.863 zurückgehaltenen Abläufen gesichert
schlechter wählt, und wenn sie mit nur den neun Kernmerkmalen nicht gesichert schlechter wählt (lückenfest). Testsatz nicht gelesen.

## Kette: `data/kettenwerte.json` neu gelernt

Gelernt an allen Merkmalen mit `scripts/kettenmodell/trainiere_alle_werte.py` (538 Spalten statt 94, dieselben 38 Ketten; Lernfälle, Gitter und
Prüfsummen in `evaluation/kettenwahl-alle/LIESMICH.md`). Die 400 Prüffälle waren nicht im Training.

An den 400 Prüffällen mit den Lesern der App (`scripts/kettenfix/vergleich/kandidat_messen.py`, `evaluation/kettenwahl-alle/messung-d2-leser.json`;
passende Kette oder zweite Kette, erste Wahl, gepaart, 95-%-Bereich):

| Leser | bisher (9 Merkmale) | alle Merkmale | Unterschied |
|---|---:|---:|---:|
| Haiku | 83,0 | 87,8 | **+4,8 (+1,3 bis +8,2)** |
| Haiku und GeistBERT | 87,5 | 92,5 | **+5,0 (+2,1 bis +7,9)** |
| GeistBERT (alle Köpfe, Dev-Modell) | 86,8 | 89,5 | **+2,8 (+0,6 bis +4,9)** |
| GeistBERT nur mit neun Merkmalen und Ansatz | 86,8 | 87,0 | +0,2 (−1,8 bis +2,3) |

An den 6.863 zurückgehaltenen Abläufen (GeistBERT Fassung 4): mit allen Köpfen 87,3 → 92,0 (+4,7, +4,0 bis +5,5), nur mit den neun Kernköpfen
87,3 → 88,9 (+1,6, +0,9 bis +2,2). Ergebnis: überall gesichert besser oder gleich, eingebaut.

## Ansatz: `data/ansatzwerte.json` und `arten.ansatz` in `data/elementgewichte.json`

Die bisherige Tabelle (neun Merkmale und Ansatzfeld) bleibt stehen; dazu kommen Gewichte für alle übrigen Merkmale und der Elementteil der Ansätze
(Merkmale aus `data/elementmerkmale.json`), gelernt mit `scripts/kettenfix/vergleich/aufsatz.py` (Strafe fünffach gewählt). Fehlen die übrigen
Merkmale, wählt die Tabelle wie bisher (lückenfest). Ein eigenes Ansatzetikett haben nur die WLO-Stunden; gelernt an 2.118 von ihnen ohne die 400
Prüffälle, ausgeliefert an allen 2.518. Messung (`kette-ansatz-aufsatz.json`, einer der zwei Vorschläge passt):

| Leser | bisher | alle Merkmale und Elemente | Unterschied |
|---|---:|---:|---:|
| Sonnet | 94,0 | 94,5 | +0,5 (−1,5 bis +2,5) |
| Haiku | 82,2 | 88,2 | **+6,0 (+2,7 bis +9,3)** |
| Haiku und GeistBERT | 91,2 | 92,5 | +1,2 (−1,1 bis +3,6) |
| GeistBERT | 90,0 | 91,2 | +1,2 (−0,9 bis +3,4) |

Ergebnis: nirgends schlechter, mit Haiku gesichert besser, eingebaut.

## Andere Elemente

- **Methoden und Großformen** (`data/methodenwerte.json`, `arten.methode` in `data/elementgewichte.json`, seit 29.12. nachmittags): Die Tabelle
  gewichtet alle 85 gelesenen Köpfe, also jetzt auch fach und die vier Köpfe der Binnendifferenzierung (lernstandskenntnis, unterschied,
  zielstruktur, zuweisung aus der Sonnet-Lesung GD-E), dazu die Kette; der Elementteil nutzt 99 Merkmale der Methoden. Das Fach ist kein
  Merkmal der Elemente und geht nur in die Tabelle (OEH-Name, wie der Stundenleser es liefert; `tabellenStunde` in `zuordnung.ts`).
  Gelernt lückenfest: jeder Fall zusätzlich nur mit den bisherigen Feldern (`scripts/methodenwahl/alle_koepfe.py`). Gemessen an denselben
  1.674 WLO-Beiträgen, fünf Falten nach Anbieter, gepaart, Bereich über Anbieter (`methoden-alle-koepfe-kopie.json`):

  | Prüfung | heute | alle Köpfe | Unterschied |
  |---|---:|---:|---:|
  | Einzelmethoden unter den ersten 5, alle Köpfe gelesen | 58,6 | 57,8 | −0,8 (−2,5 bis +0,3) |
  | Großformen unter den ersten 3, alle Köpfe gelesen | 78,6 | 80,3 | +1,7 (−0,6 bis +3,7) |
  | Einzelmethoden, nur die bisherigen Felder gelesen | 34,8 | 52,3 | +17,4 (+14,4 bis +20,8) |
  | Großformen, nur die bisherigen Felder gelesen | 70,7 | 73,6 | +2,9 (−0,8 bis +5,7) |

  Ohne das lückenfeste Lernen (`methoden-alle-koepfe.json`) war die Tabelle mit allen Köpfen gleich gut (+0,1, −0,6 bis +0,7), mit nur den
  bisherigen Feldern aber schlechter (−1,1, −1,8 bis −0,0). Die Abweichung kam vom Fach: 1.437 der 1.577 Fälle nennen es, und die Tabelle
  stützte sich darauf. Lückenfest gelernt ist die Tabelle nirgends gesichert schlechter und eingebaut.
- **Binnendifferenzierung** (Teilgruppen und Hilfen, `lerngruppe.ts`, `teilgruppen.ts`): nutzt seit 29.12. die sechs gelesenen Köpfe
  (differenzierungsart, heterogenitaet, unterschied, zielstruktur, zuweisung, lernstandskenntnis). Bei Art, Unterschieden und Lernstand gilt der
  Leser, bei Ziel und Zuteilung geht der Text vor. Gemessen an D2 und 200 geschriebenen Texten: Art der Differenzierung bestätigt 90 % statt 33 %
  mit Regeln allein, gefunden 78 % statt 6 %. Einzelheiten: [`evaluation/merkmale-texte/BINNENDIFFERENZIERUNG.md`](../merkmale-texte/BINNENDIFFERENZIERUNG.md).

## Grenzen

Etiketten und Lesungen stammen von Claude-Modellen, nicht von Menschen. Abläufe im Lernen und die zurückgehaltenen Abläufe sind gleich erzeugt und
beschriftet. An den 400 Prüffällen wurden schon viele Varianten verglichen; die Werte dort fallen eher zu günstig aus. GeistBERT liest die Prüffälle
mit dem Dev-Modell, weil Fassung 4 sie im Training gesehen hat.
