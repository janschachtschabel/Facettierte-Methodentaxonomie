# Nachbewertung je Phase: Ergebnis (31.12.2026)

Plan: [`PLAN.md`](PLAN.md). Alle Zahlen hier stammen aus den Dateien in diesem Ordner, Rechenwege in `scripts/methodenwahl/nachbewertung/lauf/` (Orte der Daten über Umgebungsvariablen, siehe `orte.py`).
Etiketten und Urteile sind Modellurteile (Claude Sonnet 5.5, eine Lesung), gegengelesen von Claude Opus 5.5 an 200 Einheiten. Kein Mensch hat sie geprüft.

## Lauf

| Teil | Fälle | mit gültigem Urteil | Phasen beurteilt |
|---|---:|---:|---:|
| Trainingsabläufe | 27.826 | 27.815 | 274.623 |
| zurückgehaltene Abläufe (nur Messung) | 6.863 | 6.860 | 67.792 |
| WLO-Beiträge (Methode ab Passung 6, Teil „offen“) | 3.124 | 3.124 | 3.124 (eine Phase je Beitrag) |

Je Phase urteilte das Modell über rund 9,6 Kandidaten (0 passt nicht, 1 teilweise, 2 gut) und nannte Lernfunktion, Sozialform, Arbeitsform
und Materialart. Kandidaten: die verwendeten Methoden der Phase, die ersten acht (WLO: zehn) Vorschläge der App und eine zufällige
Kontrollmethode. Aufruf: `claude -p --model claude-sonnet-5-5 --effort low`, Stapel 5, drei Versuche, bis 9 Aufrufe zugleich. Ungültige
Antworten (rund 12 % der Versuche, meist ein erfundener Wert) wurden neu gestellt. Verbrauch: rund 36 % des Wochenkontingents.

## Urteile nach Herkunft des Kandidaten

Anteile der Urteile 0 / 1 / 2 (`auszaehlung.json`):

| Herkunft | Trainingsabläufe | zurückgehaltene | WLO |
|---|---|---|---|
| verwendet | 24,1 / 14,5 / 61,4 | 24,3 / 14,3 / 61,3 | 3,9 / 14,6 / 81,5 |
| übrige Vorschläge der App | 75,9 / 16,1 / 8,0 | 75,8 / 16,2 / 8,0 | 50,9 / 33,6 / 15,5 |
| Kontrolle (zufällig) | 93,8 / 5,1 / 1,1 | 93,9 / 5,1 / 1,1 | 87,2 / 11,2 / 1,6 |

- Die Kontrolle bleibt weit unter der Grenze von 10 % „passt gut“.
- Ein Viertel der in den synthetischen Abläufen verwendeten Methoden passt nach dem Urteil nicht zur Phase. Bei WLO sind es 4 %.
- Die Lernfunktion des Urteils stimmt in 76,9 % der Phasen mit der Phasenfunktion des Datensatzes überein (254.384 vergleichbare Phasen).
- Verwendete Methoden mit „passt gut“ je Stufe (Abläufe): Elementar 56,4, Primar 60,7, Sek I 63,5, Sek II 64,4, Beruf 63,2, Hochschule 64,9,
  Erwachsene 56,0 %. (Berichtigt am 2.1.2027: Sek I bis Erwachsene waren vertauscht beschriftet.)

## Gegenlesung (Opus 5.5, blind, `gegenlesung.json`)

100 zufällige Trainingsabläufe (verglichen je eine zufällige Phase, dazu alle Phasen) und 100 WLO-Beiträge, Seed 42, dieselbe Anweisung und Eingabe, eigener Kontext je Aufruf.

| Feld | Abläufe, eine Phase | Abläufe, alle 998 Phasen | WLO |
|---|---|---|---|
| Methodenurteil, gewichtetes Kappa (quadratisch) | 0,85 (967 Urteile) | 0,87 (9.598) | 0,86 (1.257) |
| Methodenurteil, gleich | 87,3 % | 88,8 % | 82,2 % |
| Lernfunktion | 88 %, κ 0,86 | 83,6 %, κ 0,81 | 74 %, κ 0,67 |
| Sozialform | 90 %, κ 0,85 | 91,1 %, κ 0,87 | 81 %, κ 0,76 |
| Arbeitsform | 82 %, κ 0,78 | 79,7 %, κ 0,76 | 85 %, κ 0,83 |
| Materialart (gleiche Menge) | 66 %, κ 0,58 | 68,5 %, κ 0,61 | 57 %, κ 0,56 |

Opus vergibt „passt gut“ etwas seltener (Abläufe 10,6 statt 11,7 %). Grenze aus dem Plan: Kappa ab 0,4. Erfüllt.

## Messung der Methodentabelle (`messung-nachbewertung.json`)

**Eingänge.** Die ursprünglichen Eingänge lagen nicht vor und wurden nachgebaut (`lauf/bau_eingang.py`; Prüfsummen in `quellen-nachbau.json`).
- Kontrolle: Die bisherige Messung (`methoden-alle-koepfe-kopie.json`, 1.674 Fälle) wurde auf dem Nachbau wiederholt. Sie ergibt 1.675 Fälle und Werte bis etwa einen Punkt daneben:

  | Maß | Nachbau | bisher |
  |---|---:|---:|
  | Einzelmethoden unter 5, heute | 57,6 | 58,6 |
  | alle Köpfe | 57,3 | 57,8 |
  | Vorsprung nur Kern | +15,5 | +17,4 |

- Den WLO-Fällen fehlten im Nachbau zunächst sechs Köpfe; dazu der Abschnitt „Köpfe“. Die Zahlen unten sind auf dem vervollständigten Nachbau gerechnet, alle Varianten auf genau diesem Stand und gepaart.

**Varianten.** Alle mit allen Köpfen und Fach, lückenfest gelernt (jeder Fall zusätzlich nur mit den Kernfeldern), 400 Runden, Elementteil an den WLO-Lernfällen.
- *heute*: an WLO gelernt, Ziel verwendete Methoden (Passung ab 6).
- *wlo-passt*: an WLO, Ziel Urteil 2 voll, 1 halb.
- *abl-passt*: an den 27.815 Trainingsabläufen, Ziel je Methode das höchste Urteil über die Phasen.
- *abl+wlo*: beides.

**Maße.** Je Fall der Anteil der gesuchten Methoden unter den ersten 5 (Einzelmethoden) bzw. Großformen unter den ersten 3.
- Gesucht sind entweder die verwendeten Methoden (bisheriger Maßstab, unabhängig von den Urteilen) oder die mit 2 beurteilten (neuer Maßstab).
- WLO: fünf Falten nach Anbieter, 95-%-Bereich über Anbieter gezogen (2.000 Ziehungen).
- Zurückgehaltene Abläufe: an allen WLO- und Trainingsfällen gelernt, Bereich über Fälle.
- Fett: gesichert, der Bereich schließt null aus.

### Köpfe

Die heutigen Tabellen kennen 98 Köpfe in den Gewichten (`data/methodenwerte.json`) und 99 Merkmale im Elementteil (`data/elementgewichte.json`). Die erste Fassung dieser Auswertung (Commit 18470bad) hatte weniger, aus zwei Gründen.

1. **Sechs Köpfe fehlten im Nachbau der WLO-Merkmale:** anleitung, ansatz, lernzielniveau, repraesentation, vorwissen und weltbezug.
   - Sie kamen bisher aus zwei Lesungen (`merkmale-uebrige`, `merkmalskandidaten`), die weder im Repo noch auf dem Rechner liegen. `faelle_laden` überspringt fehlende Lesungen ohne Meldung.
   - Davon war auch „heute“ auf dem Nachbau betroffen; der Vergleich war gepaart fair, aber beide Seiten unvollständig.
   - Behoben: Die WLO-Fälle bekommen jetzt alle Köpfe des Trainingspakets (Fassung NM6, 85 Köpfe), die weder Lesung noch Kernfeld liefert (`mit_paket` in `messen_nb.py`, bei allen 1.675 Fällen).
2. **Zwölf Köpfe fielen in abl+wlo unter die Schwelle der Tabelle (Gewicht 0,05):** fehlvorstellungen, granularitaet, gruppensituation, konzentration, lernstandskenntnis, nachbereitung, selbststaendigkeit, sicherheit, sozialformwechsel, unterschied, zielstruktur und zuweisung.
   - Diese Köpfe kennen nur die WLO-Lesungen; zu den Abläufen gibt es sie nicht.
   - Neben 55.000 Ablaufzeilen kam die Optimierung nach 150 Runden für sie nicht weit genug: Ihre größten Gewichte lagen bei 0,015 bis 0,049.
   - Behoben: 400 Runden für alle Varianten, also auch für „heute“.

   | Lernen (Probe) | Köpfe in der Tabelle |
   |---|---:|
   | abl+wlo, 150 Runden | 85 |
   | abl+wlo, 400 Runden | 98 |
   | abl+wlo, WLO-Zeilen 16-fach gewichtet | 99 |

   Die Gewichtung der Zeilen bleibt unverändert.

| Tabelle | Köpfe in den Gewichten | Merkmale im Elementteil |
|---|---:|---:|
| heute (`data/`) | 98 | 99 |
| abl+wlo, erste Fassung (18470bad) | 86 | 93 |
| wlo-passt, erste Fassung (18470bad) | 92 | 93 |
| abl+wlo, jetzt | **98** | **99** |
| wlo-passt, jetzt | 98 | 99 |

- **abl+wlo** hat jetzt dieselben Köpfe wie die heutige Tabelle, in den Gewichten und im Elementteil; keiner fehlt, keiner kommt hinzu.
- **wlo-passt** hat ebenfalls 98 Köpfe, aber nicht dieselben:
  - Es fehlt lernstandskenntnis: nur 21 WLO-Fälle, größtes Gewicht 0,032, unter der Schwelle.
  - Dafür kommt personal hinzu.

### WLO, fünf Falten (1.675 Beiträge; Großformen 208 bzw. 322 Fälle)

| Maß | heute | wlo-passt | abl-passt | abl+wlo |
|---|---:|---:|---:|---:|
| verwendet, Einzel unter 5, alle Köpfe | 57,7 | 63,5 | 64,4 | 68,1 |
| verwendet, Groß unter 3, alle Köpfe | 79,6 | 80,0 | 82,0 | 83,4 |
| verwendet, Einzel unter 5, nur Kern | 51,5 | 56,4 | 49,6 | 54,4 |
| verwendet, Groß unter 3, nur Kern | 75,0 | 80,3 | 74,5 | 78,6 |
| passt gut, Einzel unter 5, alle Köpfe | 55,3 | 67,2 | 65,4 | 69,2 |
| passt gut, Groß unter 3, alle Köpfe | 84,1 | 87,7 | 87,3 | 89,2 |
| passt gut, Einzel unter 5, nur Kern | 48,9 | 60,0 | 52,7 | 58,0 |
| passt gut, Groß unter 3, nur Kern | 77,7 | 86,7 | 76,7 | 83,9 |

Unterschied zu heute, gepaart (Mittel, 95-%-Bereich):

| Maß | wlo-passt | abl-passt | abl+wlo |
|---|---|---|---|
| verwendet, Einzel, alle Köpfe | **+5,6 (+3,8 bis +7,0)** | **+6,5 (+3,2 bis +8,9)** | **+10,1 (+7,1 bis +12,3)** |
| verwendet, Groß, alle Köpfe | +0,5 (−3,5 bis +6,3) | +2,4 (−1,9 bis +9,1) | +3,8 (−0,8 bis +10,3) |
| verwendet, Einzel, nur Kern | **+4,7 (+3,1 bis +6,1)** | −2,0 (−6,4 bis +0,9) | +2,7 (−0,3 bis +4,6) |
| verwendet, Groß, nur Kern | **+5,3 (+1,2 bis +10,1)** | −0,5 (−6,5 bis +4,9) | +3,6 (−1,7 bis +9,9) |
| passt gut, Einzel, alle Köpfe | **+11,9 (+9,6 bis +14,0)** | **+10,1 (+7,4 bis +11,7)** | **+13,9 (+11,9 bis +15,1)** |
| passt gut, Groß, alle Köpfe | **+3,6 (+0,4 bis +8,0)** | +3,2 (−1,3 bis +8,0) | **+5,1 (+1,0 bis +9,9)** |
| passt gut, Einzel, nur Kern | **+11,1 (+9,2 bis +13,0)** | +3,8 (0,0 bis +6,5) | **+9,1 (+5,9 bis +11,0)** |
| passt gut, Groß, nur Kern | **+9,1 (+5,3 bis +14,3)** | −1,0 (−5,8 bis +3,2) | **+6,2 (+2,2 bis +10,4)** |

### D2 (325 der 400 Prüffälle, die unter den WLO-Beiträgen sind; Merkmale aus den Sonnet-Lesungen)

| Maß | wlo-passt | abl-passt | abl+wlo |
|---|---|---|---|
| verwendet, Einzel, alle Köpfe | **+5,1 (+1,1 bis +8,1)** | +3,4 (−0,7 bis +7,8) | **+8,4 (+3,8 bis +12,2)** |
| verwendet, Groß, alle Köpfe (44) | −3,4 (−12,5 bis +5,0) | −2,3 (−11,0 bis +12,1) | +3,4 (−5,4 bis +16,3) |
| verwendet, Einzel, nur Kern | **+5,3 (+1,7 bis +8,7)** | −2,4 (−10,0 bis +4,2) | +2,5 (−4,2 bis +7,2) |
| verwendet, Groß, nur Kern (44) | **+8,0 (+1,4 bis +16,7)** | −2,3 (−15,6 bis +10,7) | +8,0 (−1,2 bis +19,1) |
| passt gut, Einzel, alle Köpfe | **+11,1 (+6,7 bis +15,3)** | **+7,0 (+3,7 bis +10,6)** | **+11,2 (+7,0 bis +14,7)** |
| passt gut, Groß, alle Köpfe (63) | +3,2 (−5,5 bis +18,6) | +1,6 (−10,0 bis +19,5) | +1,6 (−8,6 bis +18,4) |
| passt gut, Einzel, nur Kern | **+11,0 (+7,6 bis +15,2)** | +3,1 (−2,2 bis +7,2) | **+7,8 (+2,2 bis +11,4)** |
| passt gut, Groß, nur Kern (63) | **+9,3 (+2,2 bis +20,8)** | −2,4 (−13,6 bis +10,7) | +7,7 (−0,3 bis +20,4) |

Mit dem Stundenleser GeistBERT wurde D2 hier nicht gemessen; das braucht die App (`scripts/einfluss/alle_merkmale_app.mts`) mit den neuen Tabellen.

### Zurückgehaltene Abläufe (6.860, nie gelernt)

| Maß | heute | wlo-passt | abl-passt | abl+wlo |
|---|---:|---:|---:|---:|
| verwendet, Einzel unter 5, alle Köpfe | 11,7 | 14,1 | 20,0 | 26,3 |
| verwendet, Groß unter 3, alle Köpfe | 61,9 | 67,3 | 85,2 | 87,0 |
| verwendet, Einzel unter 5, nur Kern | 10,8 | 12,0 | 22,1 | 23,8 |
| verwendet, Groß unter 3, nur Kern | 60,3 | 64,0 | 83,5 | 84,3 |
| passt gut, Einzel unter 5, alle Köpfe | 22,9 | 26,7 | 33,6 | 38,4 |
| passt gut, Groß unter 3, alle Köpfe | 75,8 | 81,9 | 93,3 | 93,8 |
| passt gut, Einzel unter 5, nur Kern | 18,7 | 22,9 | 34,1 | 35,5 |
| passt gut, Groß unter 3, nur Kern | 68,4 | 74,1 | 92,6 | 92,9 |

Alle Unterschiede zu heute sind hier gesichert positiv:

| Variante | Unterschied zu heute |
|---|---|
| wlo-passt | +1,2 bis +6,1 |
| abl-passt | +8,2 bis +24,2 |
| abl+wlo | +13,0 bis +25,1 |

Alle Bereiche stehen in der JSON-Datei.

Die Abläufe sind gleich erzeugt und beschriftet wie die Trainingsabläufe. Die Zahlen zeigen, dass das Gelernte innerhalb der synthetischen Welt trägt, nicht, dass es auf echte Stunden übergeht. Dafür gelten WLO und D2.

### Phasenwert

Gemessen je zurückgehaltener Phase mit Lernfunktion (51.666 Phasen): Anteil der mit 2 beurteilten Kandidaten unter den ersten drei, allein nach dem Phasenwert geordnet.

| Phasenwert | Anteil |
|---|---:|
| Häufigkeit (verwendete Methoden je Lernfunktion, wie heute) | 68,0 % |
| aus den Urteilen (2 voll, 1 halb) | 64,7 % |
| Unterschied | **−3,4 (−3,7 bis −3,1)** |

Der Phasenwert aus den Urteilen ist damit gesichert schlechter.

Vermutete Ursache:
- Die verwendeten Methoden sind immer Kandidat und zu 61 % mit 2 beurteilt; die Häufigkeit zählt genau sie.
- Die Urteile verteilen das Gewicht auch auf Vorschläge der App, die selbst schon nach dem heutigen Phasenwert gezogen sind.

Nicht eingebaut; der Phasenteil der Tabellen bleibt der heutige.

## Entscheidung

Regel aus dem Plan: Einbau, wenn nirgends gesichert schlechter und lückenfest. Zwei Varianten erfüllen sie; auf dem vervollständigten Nachbau gilt das unverändert.

- **Eingebaut: abl+wlo** (`tabellen/abl+wlo/`, gelernt an 27.815 Trainingsabläufen und 1.675 WLO-Beiträgen). Die App liest alle Köpfe. Dort ist abl+wlo nach dem bisherigen Maßstab am stärksten:

  | Satz | Unterschied zu heute |
  |---|---|
  | WLO | +10,1 (+7,1 bis +12,3) |
  | D2 | +8,4 (+3,8 bis +12,2) |

  abl+wlo ist nirgends gesichert schlechter, lückenfest gelernt und nutzt beide Datenquellen. Mit nur den Kernfeldern bleibt es gleichauf mit heute oder knapp darüber (WLO +2,7, −0,3 bis +4,6; D2 +2,5, −4,2 bis +7,2). Bei den Großformen nach dem neuen Maßstab ist es an WLO jetzt gesichert besser: alle Köpfe +5,1, nur Kern +6,2.
- **Zweitbeste: wlo-passt** (`tabellen/wlo-passt/`, nur WLO). Ebenfalls nirgends gesichert schlechter und bei allen Einzelmethoden gesichert besser, auch mit nur den Kernfeldern:

  | Satz | alle Köpfe | nur Kern |
  |---|---|---|
  | WLO | +5,6 (+3,8 bis +7,0) | +4,7 (+3,1 bis +6,1) |
  | D2 | +5,1 (+1,1 bis +8,1) | +5,3 (+1,7 bis +8,7) |

  Mit allen Köpfen schwächer als abl+wlo.
- **Nicht in Frage: abl-passt allein**, weil es mit nur den Kernfeldern an WLO schwächer ist (−2,0, −6,4 bis +0,9).
- **Phasenwert:** bleibt der heutige; der Wert aus den Urteilen ist gesichert schlechter (−3,4, −3,7 bis −3,1). Beide Tabellen enthalten den heutigen Abschnitt `phasen` unverändert.
- **Offen:** D2 mit dem Stundenleser GeistBERT folgt nach dem Einbau in der App.

## Grenzen

- Ein Modell, eine Lesung; die Gegenlesung prüft Übereinstimmung zweier Modelle, nicht Richtigkeit.
- Der neue Maßstab nutzt dieselben Urteile, an denen die Varianten gelernt sind, und die Kandidaten kamen zum Teil aus der heutigen App.
  Der bisherige Maßstab (verwendet) ist davon frei und zeigt dieselbe Richtung.
- Die Eingänge sind ein Nachbau; die Abweichung zur bisherigen Messung liegt bei etwa einem Punkt. Sechs Köpfe der WLO-Fälle kommen aus dem Trainingspaket statt aus den fehlenden Lesungen.
- An den 400 Prüffällen wurde schon vieles verglichen; Werte dort fallen eher zu günstig aus.
- Materialart: nur ausgezählt (`auszaehlung.json`), ihr Nutzen für die Materialvorschläge ist ein eigener Schritt.
