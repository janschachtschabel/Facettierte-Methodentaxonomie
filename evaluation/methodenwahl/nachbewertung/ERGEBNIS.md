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
Antworten (rund 12 % der Versuche, meist ein erfundener Wert) wurden neu gestellt. Verbrauch: rund 36 % eines Ultra-Wochenkontingents.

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
- Verwendete Methoden mit „passt gut“ je Stufe (Abläufe): Elementar 56,4, Primar 60,7, Sek I 56,0, Sek II 63,2, Beruf 64,4, Hochschule 63,5,
  Erwachsene 64,9 %.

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
Kontrolle: Die bisherige Messung (`methoden-alle-koepfe-kopie.json`, 1.674 Fälle) auf dem Nachbau wiederholt ergibt 1.675 Fälle und
Werte bis etwa einen Punkt daneben (Einzelmethoden unter 5, heute 57,6 statt 58,6; alle Köpfe 57,3 statt 57,8; Vorsprung nur Kern +15,5
statt +17,4). Alle Varianten unten laufen auf genau diesem Nachbau und sind gepaart.

**Varianten.** Alle mit 85 Köpfen und Fach, lückenfest gelernt (jeder Fall zusätzlich nur mit den Kernfeldern), Elementteil an den WLO-Lernfällen.
- *heute*: an WLO gelernt, Ziel verwendete Methoden (Passung ab 6).
- *wlo-passt*: an WLO, Ziel Urteil 2 voll, 1 halb.
- *abl-passt*: an den 27.815 Trainingsabläufen, Ziel je Methode das höchste Urteil über die Phasen.
- *abl+wlo*: beides.

**Maße.** Je Fall der Anteil der gesuchten Methoden unter den ersten 5 (Einzelmethoden) bzw. Großformen unter den ersten 3. Gesucht sind die
verwendeten Methoden (bisheriger Maßstab, unabhängig von den Urteilen) oder die mit 2 beurteilten (neuer Maßstab). WLO: fünf Falten nach
Anbieter, 95-%-Bereich über Anbieter gezogen (2.000 Ziehungen). Zurückgehaltene: an allen WLO- und Trainingsfällen gelernt, Bereich über Fälle.

### WLO, fünf Falten (1.675 Beiträge; Großformen 208 bzw. 322 Fälle)

| Maß | heute | wlo-passt | abl-passt | abl+wlo |
|---|---:|---:|---:|---:|
| verwendet, Einzel unter 5, alle Köpfe | 57,3 | 62,7 | 61,0 | 66,1 |
| verwendet, Groß unter 3, alle Köpfe | 78,6 | 79,6 | 79,3 | 80,5 |
| verwendet, Einzel unter 5, nur Kern | 51,2 | 56,2 | 49,0 | 52,4 |
| verwendet, Groß unter 3, nur Kern | 75,2 | 78,4 | 73,6 | 75,7 |
| passt gut, Einzel unter 5, alle Köpfe | 54,9 | 66,5 | 62,2 | 68,5 |
| passt gut, Groß unter 3, alle Köpfe | 84,3 | 87,5 | 83,3 | 90,0 |
| passt gut, Einzel unter 5, nur Kern | 48,5 | 59,7 | 51,8 | 56,9 |
| passt gut, Groß unter 3, nur Kern | 77,7 | 85,9 | 74,5 | 81,3 |

Unterschied zu heute, gepaart (Mittel, 95-%-Bereich):

| Maß | wlo-passt | abl-passt | abl+wlo |
|---|---|---|---|
| verwendet, Einzel, alle Köpfe | **+5,2 (+3,2 bis +6,8)** | **+3,5 (+0,3 bis +5,9)** | **+8,6 (+6,1 bis +10,5)** |
| verwendet, Groß, alle Köpfe | +1,0 (−2,4 bis +6,1) | +0,7 (−5,0 bis +9,3) | +1,9 (−3,3 bis +9,9) |
| verwendet, Einzel, nur Kern | **+4,8 (+3,1 bis +6,3)** | −2,4 (−7,1 bis +0,6) | +1,0 (−2,6 bis +3,1) |
| verwendet, Groß, nur Kern | +3,1 (−2,1 bis +9,7) | −1,7 (−6,8 bis +4,3) | +0,5 (−4,3 bis +6,6) |
| passt gut, Einzel, alle Köpfe | **+11,7 (+9,3 bis +13,7)** | **+7,3 (+3,7 bis +9,8)** | **+13,6 (+11,3 bis +15,0)** |
| passt gut, Groß, alle Köpfe | **+3,3 (+0,1 bis +8,0)** | −1,0 (−6,1 bis +5,5) | **+5,7 (+1,6 bis +11,0)** |
| passt gut, Einzel, nur Kern | **+11,2 (+9,3 bis +13,2)** | +3,2 (−1,0 bis +5,9) | **+8,4 (+4,8 bis +10,4)** |
| passt gut, Groß, nur Kern | **+8,2 (+4,3 bis +14,1)** | −3,2 (−7,3 bis +1,5) | +3,6 (−0,5 bis +7,2) |

### D2 (325 der 400 Prüffälle, die unter den WLO-Beiträgen sind; Merkmale aus den Sonnet-Lesungen)

| Maß | wlo-passt | abl-passt | abl+wlo |
|---|---|---|---|
| verwendet, Einzel, alle Köpfe | **+5,5 (+1,4 bis +9,1)** | +1,5 (−3,9 bis +7,3) | **+8,5 (+4,0 bis +12,8)** |
| verwendet, Groß, alle Köpfe (44) | −3,4 (−12,5 bis +5,0) | −1,1 (−8,0 bis +6,7) | +1,1 (−2,1 bis +8,7) |
| verwendet, Einzel, nur Kern | **+5,4 (+1,9 bis +8,6)** | −4,2 (−12,9 bis +2,9) | −0,5 (−7,0 bis +4,3) |
| verwendet, Groß, nur Kern (44) | 0,0 (−8,1 bis +6,2) | −6,8 (−18,2 bis +3,1) | +1,1 (−10,0 bis +10,5) |
| passt gut, Einzel, alle Köpfe | **+11,6 (+6,6 bis +16,6)** | +4,1 (−1,0 bis +9,3) | **+12,9 (+8,7 bis +16,7)** |
| passt gut, Groß, alle Köpfe (63) | +4,8 (−4,3 bis +21,0) | −1,6 (−11,8 bis +14,3) | +6,3 (−4,3 bis +24,2) |
| passt gut, Einzel, nur Kern | **+11,1 (+7,6 bis +15,1)** | +2,0 (−4,4 bis +6,3) | **+7,0 (+0,8 bis +10,9)** |
| passt gut, Groß, nur Kern (63) | +5,6 (−1,9 bis +15,4) | −8,7 (−19,6 bis +2,6) | +1,3 (−9,1 bis +11,5) |

Mit dem Stundenleser GeistBERT wurde D2 hier nicht gemessen; das braucht die App (`scripts/einfluss/alle_merkmale_app.mts`) mit den neuen Tabellen.

### Zurückgehaltene Abläufe (6.860, nie gelernt)

| Maß | heute | wlo-passt | abl-passt | abl+wlo |
|---|---:|---:|---:|---:|
| verwendet, Einzel unter 5, alle Köpfe | 11,7 | 14,1 | 20,7 | 24,8 |
| verwendet, Groß unter 3, alle Köpfe | 66,0 | 67,0 | 83,3 | 85,5 |
| verwendet, Einzel unter 5, nur Kern | 10,5 | 12,1 | 22,3 | 23,5 |
| verwendet, Groß unter 3, nur Kern | 63,1 | 64,3 | 83,1 | 82,8 |
| passt gut, Einzel unter 5, alle Köpfe | 22,7 | 26,3 | 33,7 | 37,9 |
| passt gut, Groß unter 3, alle Köpfe | 79,1 | 82,7 | 92,8 | 93,5 |
| passt gut, Einzel unter 5, nur Kern | 18,3 | 22,8 | 34,1 | 35,2 |
| passt gut, Groß unter 3, nur Kern | 71,9 | 77,9 | 92,0 | 92,2 |

Unterschiede zu heute: abl+wlo und abl-passt überall gesichert positiv (+9,0 bis +20,2); wlo-passt bei Einzelmethoden und beim neuen
Maßstab gesichert positiv (+1,7 bis +5,9), bei Großformen nach dem bisherigen Maßstab ohne gesicherten Unterschied (+1,0 und +1,2, untere
Grenze −0,7 bzw. −0,5). Alle Bereiche in der JSON-Datei.
Die Abläufe sind gleich erzeugt und beschriftet wie die Trainingsabläufe; die Zahlen zeigen, dass das Gelernte innerhalb der synthetischen
Welt trägt, nicht, dass es auf echte Stunden übergeht. Dafür gelten WLO und D2.

### Phasenwert

Je zurückgehaltener Phase mit Lernfunktion (51.666 Phasen): Anteil der mit 2 beurteilten Kandidaten unter den ersten drei, allein nach dem
Phasenwert geordnet. Häufigkeit (verwendete Methoden je Lernfunktion, wie heute): 68,0 %; aus den Urteilen (2 voll, 1 halb): 64,7 %;
Unterschied **−3,4 (−3,7 bis −3,1)**, gesichert schlechter. Vermutete Ursache: Die verwendeten Methoden sind immer Kandidat und zu 61 % mit 2
beurteilt; die Häufigkeit zählt genau sie, die Urteile verteilen das Gewicht auch auf Vorschläge der App, die selbst schon nach dem heutigen
Phasenwert gezogen sind. Nicht eingebaut; der Phasenteil der Tabellen bleibt der heutige.

## Entscheidung

Regel aus dem Plan: Einbau, wenn nirgends gesichert schlechter und lückenfest. Erfüllt von zwei Varianten:

- **Eingebaut: abl+wlo** (`tabellen/abl+wlo/`, gelernt an 27.815 Trainingsabläufen und 1.675 WLO-Beiträgen). Die App liest alle 85 Köpfe;
  dort ist abl+wlo nach dem bisherigen Maßstab an WLO (+8,6, +6,1 bis +10,5) und an D2 (+8,5, +4,0 bis +12,8) am stärksten, nirgends
  gesichert schlechter, lückenfest gelernt, und es nutzt beide Datenquellen. Mit nur den Kernfeldern bleibt es gleichauf mit heute (WLO +1,0,
  −2,6 bis +3,1; D2 −0,5, −7,0 bis +4,3).
- **Zweitbeste: wlo-passt** (`tabellen/wlo-passt/`, nur WLO). Ebenfalls nirgends gesichert schlechter und bei allen Einzelmethoden gesichert
  besser, auch mit nur den Kernfeldern: WLO +5,2 (+3,2 bis +6,8) und +4,8 (+3,1 bis +6,3), D2 +5,5 (+1,4 bis +9,1) und +5,4 (+1,9 bis +8,6).
  Mit allen Köpfen schwächer als abl+wlo.
- **Nicht in Frage: abl-passt** allein (nur Kern an WLO −2,4, −7,1 bis +0,6).
- **Phasenwert:** bleibt der heutige; der Wert aus den Urteilen ist gesichert schlechter (−3,4, −3,7 bis −3,1). Beide Tabellen enthalten den
  heutigen Abschnitt `phasen` unverändert.
- **Offen:** D2 mit dem Stundenleser GeistBERT folgt nach dem Einbau in der App.

## Grenzen

- Ein Modell, eine Lesung; die Gegenlesung prüft Übereinstimmung zweier Modelle, nicht Richtigkeit.
- Der neue Maßstab nutzt dieselben Urteile, an denen die Varianten gelernt sind, und die Kandidaten kamen zum Teil aus der heutigen App.
  Der bisherige Maßstab (verwendet) ist davon frei und zeigt dieselbe Richtung.
- Die Eingänge sind ein Nachbau; die Abweichung zur bisherigen Messung liegt bei etwa einem Punkt.
- An den 400 Prüffällen wurde schon vieles verglichen; Werte dort fallen eher zu günstig aus.
- Materialart: nur ausgezählt (`auszaehlung.json`), ihr Nutzen für die Materialvorschläge ist ein eigener Schritt.
