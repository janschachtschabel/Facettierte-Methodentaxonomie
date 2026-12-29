# Vorhersage der Elemente aus den Merkmalen der Stunde (29.12.2026)

Wie gut bestimmen die Merkmale einer Stunde, welche Elemente der Taxonomie passen? Diese Datei trennt zwei Fragen:

1. **Mit korrekten Parametern:** Die Merkmale sind bekannt (Etiketten). Das ist eine Aussage über die Taxonomie selbst: Wie weit legen die
   Merkmale die Kette, den Ansatz und die übrigen Elemente fest?
2. **Technisch:** Die App liest die Merkmale selbst aus dem Text, mit GeistBERT, mit Haiku oder mit beiden. Wie viel geht dabei verloren?

Alle Zahlen gelten für den letzten Stand der App (Commit 3e21e6d9) mit allen Merkmalen. Die Wahl rechnet wie die App: die Summe der Tabelle
(`rangNachWerten` in `packages/fmt-core/src/kettenwerte.ts`) plus den Elementteil (`packages/fmt-core/src/elementgewichte.ts`) mit den Profilen
aus `data/elementmerkmale.json`. Rohzahlen: [`vorhersage-elemente.json`](../../evaluation/elementwahl/vorhersage-elemente.json), erzeugt mit
`scripts/kettenfix/vergleich/vorhersage_elemente.py`. Die Tabellen ab „Kette und Ansatz je Prüfsatz“ sind ungekürzt und mit
`vorhersage_elemente_bericht.py` aus dieser Datei erzeugt.

## Überblick

Treffer in Prozent, 95-%-Bereich über 4.000 Ziehungen der Fälle (Seed 42). Kette: „unter 1“ heißt, die erste Wahl der App passt, „unter 3“,
eine der ersten drei passt. Ansatz: „unter 2“ heißt, einer der ersten zwei Vorschläge ist erste oder zweite Wahl der Ansatzlesung.
Methoden: Anteil der in der Stunde verwendeten Einzelmethoden unter den ersten fünf Vorschlägen bzw. der verwendeten Großformen unter den
ersten drei; dort ist der Bereich über die Anbieter gezogen (2.000 Ziehungen), weil Beiträge eines Anbieters einander ähneln.

| Element | Prüfsatz | Fälle | Maß | korrekte Parameter | GeistBERT | Haiku | Haiku und GeistBERT |
|---|---|---:|---|---:|---:|---:|---:|
| Kette | zurückgehaltene Abläufe | 6.863 | unter 1 | 93,3 (92,7 bis 93,9) | 92,2 (91,5 bis 92,8) | – | – |
| Kette | zurückgehaltene Abläufe | 6.863 | unter 3 | 99,7 (99,6 bis 99,8) | 99,2 (99,0 bis 99,4) | – | – |
| Kette | WLO-Stunden (D2) | 400 | unter 1 | 93,8 (91,2 bis 96,0) | 90,5 (87,5 bis 93,2) | 88,0 (84,8 bis 91,0) | 92,0 (89,0 bis 94,5) |
| Kette | WLO-Stunden (D2) | 400 | unter 3 | 99,2 (98,2 bis 100,0) | 98,2 (96,8 bis 99,5) | 98,0 (96,5 bis 99,2) | 98,8 (97,5 bis 99,8) |
| Ansatz | WLO-Stunden (D2) | 400 | unter 2 | 93,2 (90,8 bis 95,5) | 91,2 (88,5 bis 94,0) | 88,5 (85,5 bis 91,5) | 92,2 (89,5 bis 94,8) |
| Ansatz | WLO-Stunden (D2) | 400 | unter 1 | 83,2 (79,8 bis 86,8) | 81,8 (78,0 bis 85,5) | 73,2 (69,0 bis 77,5) | 81,0 (77,2 bis 84,8) |
| Einzelmethoden | WLO-Beiträge, Falten nach Anbieter | 1.674 | unter 5 | 57,8 (52,0 bis 66,0) | – | – | – |
| Großformen | WLO-Beiträge, Falten nach Anbieter | 1.674 | unter 3 | 80,3 (73,8 bis 85,7) | – | – | – |
| Einzelmethoden | WLO-Stunden (D2) mit Methodenetiketten | 301 | unter 5 | 59,2 (49,1 bis 71,5) | 56,9 (47,5 bis 67,0) | nicht gemessen | nicht gemessen |
| Großformen | WLO-Stunden (D2) mit Methodenetiketten | 44 | unter 3 | 70,5 (54,0 bis 83,7) | 69,3 (56,0 bis 81,1) | nicht gemessen | nicht gemessen |

Verlust durch die Erkennung (Leser gegen korrekte Parameter, gepaart je Fall; Kette und Ansatz: Vorzeichentest mit Holm-Korrektur über 14 Vergleiche;
Methoden: Vorzeichentest auf den Fällen, in denen sich der Anteil unterscheidet, ohne Korrektur):

| Element | Prüfsatz | Maß | GeistBERT | Haiku | Haiku und GeistBERT |
|---|---|---|---:|---:|---:|
| Kette | Abläufe | unter 1 | −1,1 (−1,8 bis −0,5), p Holm 0,005 | – | – |
| Kette | Abläufe | unter 3 | −0,5 (−0,7 bis −0,3), p Holm < 0,001 | – | – |
| Kette | D2 | unter 1 | −3,2 (−6,0 bis −0,8), p Holm 0,17 | −5,8 (−8,8 bis −2,8), p Holm 0,005 | −1,8 (−4,2 bis +0,5), p Holm 1 |
| Kette | D2 | unter 3 | −1,0 (−2,5 bis +0,2), p Holm 1 | −1,2 (−2,8 bis +0,2), p Holm 1 | −0,5 (−1,8 bis +0,8), p Holm 1 |
| Ansatz | D2 | unter 2 | −2,0 (−4,5 bis +0,5), p Holm 1 | −4,8 (−7,8 bis −1,8), p Holm 0,026 | −1,0 (−3,5 bis +1,5), p Holm 1 |
| Ansatz | D2 | unter 1 | −1,5 (−5,2 bis +2,2), p Holm 1 | −10,0 (−14,2 bis −5,8), p Holm < 0,001 | −2,2 (−6,0 bis +1,5), p Holm 1 |
| Einzelmethoden | D2 | unter 5 | −2,3 (−6,8 bis +0,7); 17 besser, 27 schlechter, p 0,17 | nicht gemessen | nicht gemessen |
| Großformen | D2 | unter 3 | −1,1 (−6,5 bis +7,4); 3 besser, 3 schlechter, p 1 | nicht gemessen | nicht gemessen |

### Was das heißt

- **Für die Taxonomie:** Sind die Merkmale bekannt, legen sie die Kette weitgehend fest. An 6.863 Abläufen und an 400 echten WLO-Stunden
  passt die erste Wahl in 93 bis 94 % der Fälle, eine der ersten drei in über 99 %. Beim Ansatz ist einer der ersten zwei Vorschläge in 93 %
  der Fälle richtig, die erste Wahl allein in 83 %. Ansätze überlappen stärker als Ketten, eine Stunde trägt oft zwei. Unter den Ketten mit
  mindestens 30 Abläufen am schwächsten bestimmt sind aufgabenbasiert (76,5 %, 34 Fälle), sel-regulation (79,5 %, 39), abgleich-einzelpruefung
  (81,8 %, 351), problemloesen (83,9 %, 112) und spielbasiert (83,6 %, 55); am stärksten text-medienanalyse, experiment, quellenarbeit und
  angebot-unter-drei (99 bis 100 %). Alle Ketten und Ansätze stehen unten.
- **Methoden:** Mit bekannten Merkmalen stehen 57,8 % der verwendeten Einzelmethoden unter den ersten fünf Vorschlägen und 80,3 % der
  verwendeten Großformen unter den ersten drei (1.674 WLO-Beiträge). GeistBERT-Dev verliert an den 301 D2-Stunden 2,3 Punkte bei den
  Einzelmethoden, nicht gesichert.
- **Technisch:** GeistBERT verliert gegenüber korrekten Parametern an den Abläufen 1,1 Punkte (gesichert), an den WLO-Stunden 3,2 Punkte
  (nach Holm nicht gesichert). Haiku und GeistBERT zusammen liegen an den WLO-Stunden 1,8 Punkte (Kette) und 1,0 Punkte (Ansatz) unter
  korrekten Parametern, beides nicht gesichert. Haiku allein verliert gesichert, bei der Kette 5,8, beim Ansatz 4,8 Punkte unter zwei.
- **Elementteil:** Er ändert die Treffer höchstens um einen Punkt (Spalte „Elementteil gegen Tabelle“). Am meisten trägt er, wo GeistBERT liest
  (Kette D2 +1,0, Ansatz unter 1 +1,2, beide gesichert). Mit korrekten Parametern trägt er nichts.

## Daten und Maßstäbe

| Prüfsatz | Merkmale (korrekte Parameter) | Passend | Leser |
|---|---|---|---|
| 6.863 zurückgehaltene Abläufe, nie im Training | Etiketten des Pakets, 72 bis 79 Köpfe je Fall: die Erzeugungsparameter des Ablaufs und die Sonnet-Lesung der übrigen Merkmale | `kette_ok` (die erzeugende Kette und die als gleichwertig vermerkten) | GeistBERT Fassung 4, alle 85 Köpfe |
| 400 WLO-Stunden (D2), aus Tabelle, Elementteil und Dev-Modell herausgehalten | Etiketten des Pakets (Sonnet-Lesung), alle Köpfe | Kette: erste oder zweite Kette der Opus-Lesung (`K.jsonl`); Ansatz: erste oder zweite Wahl der Opus-Ansatzlesung (`A.jsonl`) | GeistBERT-Dev (ohne D2 gelernt), Haiku (`D2.jsonl` und GH-Lesungen), beide je zur Hälfte |

- **Tabellen:** Kette `data/kettenwerte.json` mit dem Elementteil `arten.kette` aus `data/elementgewichte.json`, ohne D2 gelernt. Ansatz:
  Die App liefert `data/ansatzwerte.json` aus, an allen 2.518 Fällen gelernt, also mit D2. An D2 gemessen ist deshalb die gleich gebaute Tabelle
  ohne D2 (`evaluation/ansatzwahl-alle/ansatzwerte-kandidat.json` und `elementgewichte-ansatz-kandidat.json`).
- **Korrekte Parameter** gehen so ein, wie die Lernfälle gebaut sind: jeder Wert mit 1, die Kette selbst nicht. **GeistBERT** geht mit den
  Wahrscheinlichkeiten seiner ersten drei Werte je Kopf ein, wie der Server sie weitergibt. **Haiku** gibt je Merkmal einen Wert oder keinen.
- **Etiketten sind Lesungen von Sprachmodellen**, keine Urteile von Menschen, außer den Erzeugungsparametern der Abläufe. Bei den WLO-Stunden
  heißt „korrekte Parameter“ deshalb: die Merkmale, wie Sonnet sie liest.
- Die 710 Testfälle sind nicht gelesen.

Prüfsummen (SHA-256, erste zwölf Zeichen, Zeilenenden LF):

| Datei | Prüfsumme |
|---|---|
| Paket `daten.jsonl` | f7f1563b8ef4 |
| Paket `daten-zurueckgehalten.jsonl` | 7ce18b5ccf38 |
| GeistBERT Fassung 4, Vorhersagen der 6.863 Abläufe | e1eb023f6cab |
| `evaluation/elementwahl/geistbert-d2-dev.jsonl` | bf92e8cdf32b |
| D2-Ketten aus `K.jsonl` (`fall`, `kette`, `kette_ok`) | c8017aa7be09 |
| `evaluation/kettenfix/parameterlisten/lesungen/D2.jsonl` | fcf95e9b80a7 |
| `evaluation/ansaetze/lesungen/A.jsonl` | 2161b0cbea9f |
| `evaluation/merkmale-texte/lesungen/GH-G1.jsonl`, `GH-G2.jsonl`, `GH-G3.jsonl` | b4b884c4d336, f9e9207f7577, 815e176496eb |
| `data/kettenwerte.json`, `data/elementgewichte.json`, `data/elementmerkmale.json` | be894b2bd9b4, e15222d75ab9, b256c1805759 |
| `ansatzwerte-kandidat.json`, `elementgewichte-ansatz-kandidat.json` | 83f89f2bc270, 2dfbce012cee |

## Binnendifferenzierung (Teilgruppen, Hilfen, Rückfrage)

Diese Felder liest die App direkt. Es gibt keinen Schritt von den Merkmalen zum Element, deshalb nur die technische Frage. Gezählt ist,
wie viele Behauptungen der App das Sonnet-Etikett tragen und wie viele Etiketten sie findet (Leser: GeistBERT-Dev, Stand Commit 81533995,
Messung 8fbf8856; Einzelheiten in [`2026-12-26-binnendifferenzierung.md`](2026-12-26-binnendifferenzierung.md) und
`evaluation/merkmale-texte/BINNENDIFFERENZIERUNG.md`). D2: 400 WLO-Stunden, 1 bis 29 Etiketten je Feld. BE: 200 eigens geschriebene Texte,
nicht ganz unabhängig, weil sie bei der Wahl der Epoche des Dev-Modells dienten.

Bestätigt % / gefunden %:

| Feld | D2 Regeln | D2 App (Regeln und Leser) | D2 Leser allein | BE Regeln | BE App (Regeln und Leser) | BE Leser allein |
|---|---|---|---|---|---|---|
| formen | 12,5 / 4,3 | 83,3 / 43,5 | 83,3 / 43,5 | 33,3 / 6,3 | 90,4 / 78,1 | 90,4 / 78,1 |
| spannweite | – / 0 | 80,0 / 53,3 | 80,0 / 53,3 | 88,2 / 10,5 | 96,3 / 90,2 | 96,3 / 90,2 |
| dimensionen | – / 0 | 87,5 / 53,8 | 87,5 / 53,8 | 56,3 / 5,1 | 90,8 / 88,8 | 90,8 / 88,8 |
| ziel | 50,0 / 20,0 | 66,7 / 40,0 | 100 / 20,0 | 91,3 / 34,4 | 94,8 / 90,2 | 96,4 / 86,9 |
| steuerung | 20,0 / 3,4 | 58,3 / 48,3 | 70,0 / 48,3 | 100 / 45,5 | 93,2 / 93,2 | 92,9 / 88,6 |
| grundlage | – / 0 | 33,3 / 100 | 33,3 / 100 | 63,6 / 16,3 | 79,5 / 81,4 | 79,5 / 81,4 |

## Hilfen nach den Merkmalen der Stunde

Die App ordnet die 172 Hilfen nach der Punkte-Matrix (Teilgruppe × Maßnahme). Bei gleicher Wertung entscheidet die Passung der Hilfe zu den
gelesenen Merkmalen. Die Gewichte sind gleich gesetzt, weil es keine Daten zur gewählten Hilfe gibt. Geprüft wurde im Blindurteil (Opus 5.5,
Reihenfolge zufällig), ob die ersten drei Hilfen mit Passung besser passen als ohne. Gezählt sind nur Fälle, in denen sich die drei
unterscheiden (`evaluation/merkmale-texte/hilfen-urteil.json`, Messplan `HILFEN.md`):

| Satz | Paare | mit Passung besser | ohne Passung besser | gleich | Vorzeichentest p (zweiseitig) |
|---|---:|---:|---:|---:|---:|
| BE, 200 Texte | 9 | 7 | 1 | 1 | 0,070 |
| D2, 400 WLO-Stunden | 3 | 3 | 0 | 0 | 0,25 |
| zusammen | 12 | 10 | 1 | 1 | 0,012 |

Es sind wenige Paare, weil die Passung nur bei gleicher Wertung der Matrix greift. Der Richter ist ein Sprachmodell.

## Methoden und Großformen

Gerechnet wie die App (`data/methodenwerte.json` und `arten.methode`, alle 85 Köpfe; Methodenwert plus Elementteil, Fach nur in der Tabelle),
mit Tabellen, die je Falte ohne ihre Fälle gelernt sind (fünf Falten nach Anbieter, `scripts/methodenwahl/alle_koepfe.py`,
`scripts/einfluss/alle_merkmale_app.mts`). Passend sind die Methoden, die der WLO-Beitrag tatsächlich verwendet.

- **Mit korrekten Parametern** (Sonnet-Lesungen G1 bis G3 und GD-E, Kernmerkmale der Beiträge, Fach aus den WLO-Metadaten), alle 1.674
  WLO-Beiträge: Einzelmethoden unter den ersten fünf 57,8 % (52,0 bis 66,0), Großformen unter den ersten drei 80,3 % (73,8 bis 85,7).
  Quelle: `evaluation/elementwahl/methoden-alle-koepfe-kopie.json`, Variante „alle Köpfe“.
- **Technisch** an den 324 D2-Stunden mit Methodenetiketten (`evaluation/elementwahl/methoden-technisch.json`, Commit ee0e2f42), GeistBERT-Dev
  gegen dieselben Fälle mit bekannten Merkmalen:

| Ziel | Fälle | Anbieter | bekannte Merkmale | GeistBERT-Dev | GeistBERT gegen bekannt | besser | schlechter |
|---|---:|---:|---:|---:|---:|---:|---:|
| Einzelmethoden unter 5 | 301 | 70 | 59,2 (49,1 bis 71,5) | 56,9 (47,5 bis 67,0) | −2,3 (−6,8 bis +0,7) | 17 | 27 |
| Großformen unter 3 | 44 | 20 | 70,5 (54,0 bis 83,7) | 69,3 (56,0 bis 81,1) | −1,1 (−6,5 bis +7,4) | 3 | 3 |

Haiku ist für die Methoden nicht gemessen. Die Zahlen sind mit Kette und Ansatz nicht direkt vergleichbar: Gewählt wird unter den 424
Methodenbausteinen, und passend ist nur, was der Beitrag tatsächlich verwendet, nicht jede Methode, die auch passen würde. Für Großformen
gibt es an D2 nur 44 Fälle, der Bereich ist entsprechend weit.

## Robustheit

Liest der Stundenleser nur die neun Kernköpfe (etwa eine API-Anfrage ohne die übrigen Merkmale), wählt die App weiter sinnvoll. Die Zahlen dazu
stehen in `vorhersage-elemente.json` unter `robustheit`.

## Kette und Ansatz je Prüfsatz, alle Leser

### Kette, zurückgehaltene Abläufe, 6863 Fälle

| Leser | App, unter 1 | App, unter 3 | nur Tabelle, unter 1 | nur Tabelle, unter 3 | Elementteil gegen Tabelle, unter 1 | Elementteil gegen Tabelle, unter 3 |
|---|---|---|---|---|---|---|
| korrekte Parameter | 93,3 (92,7 bis 93,9) | 99,7 (99,6 bis 99,8) | 93,4 (92,8 bis 94,0) | 99,7 (99,6 bis 99,8) | −0,1 (−0,4 bis +0,2) | +0,0 (−0,1 bis +0,1) |
| GeistBERT | 92,2 (91,5 bis 92,8) | 99,2 (99,0 bis 99,4) | 92,0 (91,4 bis 92,7) | 99,3 (99,1 bis 99,5) | +0,1 (−0,2 bis +0,4) | −0,1 (−0,2 bis −0,0) |

Erkennung gegen korrekte Parameter (App, gepaart je Fall; besser/schlechter: Fälle, in denen nur der Leser bzw. nur die korrekten Parameter treffen):

| Leser | unter | Unterschied in Punkten | besser | schlechter | p | p nach Holm |
|---|---:|---:|---:|---:|---:|---:|
| GeistBERT | 1 | −1,1 (−1,8 bis −0,5) | 210 | 289 | < 0,001 | 0,005 |
| GeistBERT | 3 | −0,5 (−0,7 bis −0,3) | 9 | 44 | < 0,001 | < 0,001 |

### Kette, WLO-Stunden (D2), 400 Fälle

| Leser | App, unter 1 | App, unter 3 | nur Tabelle, unter 1 | nur Tabelle, unter 3 | Elementteil gegen Tabelle, unter 1 | Elementteil gegen Tabelle, unter 3 |
|---|---|---|---|---|---|---|
| korrekte Parameter | 93,8 (91,2 bis 96,0) | 99,2 (98,2 bis 100,0) | 94,2 (92,0 bis 96,2) | 99,0 (98,0 bis 99,8) | −0,5 (−1,2 bis 0,0) | +0,2 (0,0 bis +0,8) |
| Haiku | 88,0 (84,8 bis 91,0) | 98,0 (96,5 bis 99,2) | 87,8 (84,5 bis 90,8) | 97,8 (96,2 bis 99,0) | +0,2 (−1,5 bis +1,8) | +0,2 (0,0 bis +0,8) |
| Haiku und GeistBERT | 92,0 (89,0 bis 94,5) | 98,8 (97,5 bis 99,8) | 92,5 (89,8 bis 95,0) | 98,5 (97,2 bis 99,5) | −0,5 (−1,5 bis +0,5) | +0,2 (0,0 bis +0,8) |
| GeistBERT | 90,5 (87,5 bis 93,2) | 98,2 (96,8 bis 99,5) | 89,5 (86,5 bis 92,5) | 98,5 (97,2 bis 99,5) | +1,0 (+0,2 bis +2,0) | −0,2 (−0,8 bis 0,0) |

Erkennung gegen korrekte Parameter (App, gepaart je Fall; besser/schlechter: Fälle, in denen nur der Leser bzw. nur die korrekten Parameter treffen):

| Leser | unter | Unterschied in Punkten | besser | schlechter | p | p nach Holm |
|---|---:|---:|---:|---:|---:|---:|
| Haiku | 1 | −5,8 (−8,8 bis −2,8) | 9 | 32 | < 0,001 | 0,005 |
| Haiku | 3 | −1,2 (−2,8 bis +0,2) | 2 | 7 | 0,180 | 1,000 |
| Haiku und GeistBERT | 1 | −1,8 (−4,2 bis +0,5) | 8 | 15 | 0,210 | 1,000 |
| Haiku und GeistBERT | 3 | −0,5 (−1,8 bis +0,8) | 2 | 4 | 0,688 | 1,000 |
| GeistBERT | 1 | −3,2 (−6,0 bis −0,8) | 7 | 20 | 0,019 | 0,172 |
| GeistBERT | 3 | −1,0 (−2,5 bis +0,2) | 2 | 6 | 0,289 | 1,000 |

### Ansatz, WLO-Stunden (D2), 400 Fälle

| Leser | App, unter 2 | App, unter 1 | nur Tabelle, unter 2 | nur Tabelle, unter 1 | Elementteil gegen Tabelle, unter 2 | Elementteil gegen Tabelle, unter 1 |
|---|---|---|---|---|---|---|
| korrekte Parameter | 93,2 (90,8 bis 95,5) | 83,2 (79,8 bis 86,8) | 93,5 (91,0 bis 95,8) | 83,0 (79,2 bis 86,5) | −0,2 (−0,8 bis 0,0) | +0,2 (−0,5 bis +1,2) |
| Haiku | 88,5 (85,5 bis 91,5) | 73,2 (69,0 bis 77,5) | 88,0 (84,8 bis 91,2) | 72,8 (68,5 bis 77,0) | +0,5 (0,0 bis +1,2) | +0,5 (−0,8 bis +1,8) |
| Haiku und GeistBERT | 92,2 (89,5 bis 94,8) | 81,0 (77,2 bis 84,8) | 92,5 (90,0 bis 95,0) | 80,5 (76,8 bis 84,2) | −0,2 (−1,0 bis +0,5) | +0,5 (0,0 bis +1,2) |
| GeistBERT | 91,2 (88,5 bis 94,0) | 81,8 (78,0 bis 85,5) | 91,2 (88,5 bis 94,0) | 80,5 (76,5 bis 84,2) | 0,0 (−0,8 bis +0,8) | +1,2 (+0,2 bis +2,5) |

Erkennung gegen korrekte Parameter (App, gepaart je Fall; besser/schlechter: Fälle, in denen nur der Leser bzw. nur die korrekten Parameter treffen):

| Leser | unter | Unterschied in Punkten | besser | schlechter | p | p nach Holm |
|---|---:|---:|---:|---:|---:|---:|
| Haiku | 2 | −4,8 (−7,8 bis −1,8) | 9 | 28 | 0,003 | 0,026 |
| Haiku | 1 | −10,0 (−14,2 bis −5,8) | 21 | 61 | < 0,001 | < 0,001 |
| Haiku und GeistBERT | 2 | −1,0 (−3,5 bis +1,5) | 11 | 15 | 0,557 | 1,000 |
| Haiku und GeistBERT | 1 | −2,2 (−6,0 bis +1,5) | 24 | 33 | 0,289 | 1,000 |
| GeistBERT | 2 | −2,0 (−4,5 bis +0,5) | 9 | 17 | 0,169 | 1,000 |
| GeistBERT | 1 | −1,5 (−5,2 bis +2,2) | 28 | 34 | 0,526 | 1,000 |

Holm über 14 Vergleiche.

## Treffer je Element

### Kette, 6.863 Abläufe: Treffer unter 1 je Kette (App)

| Kette | Fälle | korrekte Parameter | GeistBERT |
|---|---:|---:|---:|
| konzeptaufbau | 1146 | 96,2 | 94,8 |
| anwendung-sicherung-transfer | 751 | 91,9 | 91,2 |
| direkte-instruktion | 535 | 88,0 | 86,9 |
| vollstaendige-handlung | 404 | 96,8 | 96,8 |
| urteilsbildung | 399 | 97,7 | 94,7 |
| abgleich-einzelpruefung | 351 | 81,8 | 78,6 |
| produktion | 334 | 97,0 | 94,9 |
| kooperatives-lernen | 314 | 94,6 | 93,3 |
| experiment | 292 | 99,7 | 98,3 |
| fertigkeit-bewegung | 259 | 95,4 | 97,3 |
| angebot-unter-drei | 240 | 99,2 | 97,1 |
| sicherung-vor-anwendung | 233 | 87,6 | 88,8 |
| sprechen | 219 | 98,6 | 95,0 |
| text-medienanalyse | 189 | 100,0 | 97,9 |
| erfahrung | 188 | 86,2 | 87,8 |
| prozedur | 153 | 89,5 | 86,9 |
| quellenarbeit | 151 | 99,3 | 99,3 |
| rezeption | 144 | 93,1 | 91,0 |
| problemloesen | 112 | 83,9 | 87,5 |
| fuenf-e | 102 | 87,3 | 87,3 |
| simulation | 80 | 92,5 | 90,0 |
| spielbasiert | 55 | 83,6 | 83,6 |
| sel-regulation | 39 | 79,5 | 87,2 |
| aufgabenbasiert | 34 | 76,5 | 79,4 |
| design-zyklus | 32 | 93,8 | 93,8 |
| faktenwissen | 25 | 100,0 | 80,0 |
| projektlernen | 15 | 86,7 | 73,3 |
| diagnose-nachsteuerung | 14 | 64,3 | 71,4 |
| entscheiden | 11 | 81,8 | 54,5 |
| kondition-training | 11 | 90,9 | 100,0 |
| erkundung | 8 | 75,0 | 100,0 |
| pbl-siebensprung | 7 | 100,0 | 85,7 |
| recherche | 6 | 66,7 | 83,3 |
| pruefungsvorbereitung | 4 | 100,0 | 100,0 |
| diagnostizieren-foerdern | 3 | 66,7 | 66,7 |
| peer-review-feedback | 3 | 100,0 | 100,0 |

### Kette, D2: Treffer unter 1 je Kette (App)

| Kette | Fälle | korrekte Parameter | Haiku | Haiku und GeistBERT | GeistBERT |
|---|---:|---:|---:|---:|---:|
| konzeptaufbau | 44 | 93,2 | 93,2 | 88,6 | 95,5 |
| experiment | 40 | 97,5 | 97,5 | 97,5 | 97,5 |
| urteilsbildung | 37 | 97,3 | 100,0 | 97,3 | 94,6 |
| produktion | 36 | 97,2 | 88,9 | 88,9 | 83,3 |
| kooperatives-lernen | 34 | 91,2 | 73,5 | 88,2 | 82,4 |
| erfahrung | 25 | 96,0 | 96,0 | 92,0 | 92,0 |
| rezeption | 25 | 88,0 | 72,0 | 92,0 | 92,0 |
| spielbasiert | 25 | 96,0 | 84,0 | 96,0 | 92,0 |
| quellenarbeit | 21 | 100,0 | 90,5 | 100,0 | 95,2 |
| recherche | 18 | 100,0 | 94,4 | 94,4 | 88,9 |
| simulation | 16 | 93,8 | 81,2 | 93,8 | 93,8 |
| text-medienanalyse | 15 | 93,3 | 100,0 | 100,0 | 100,0 |
| faktenwissen | 11 | 100,0 | 100,0 | 100,0 | 100,0 |
| problemloesen | 11 | 81,8 | 63,6 | 72,7 | 63,6 |
| fuenf-e | 10 | 100,0 | 90,0 | 90,0 | 100,0 |
| auftakt | 5 | 80,0 | 100,0 | 100,0 | 80,0 |
| prozedur | 5 | 100,0 | 80,0 | 100,0 | 100,0 |
| erkundung | 4 | 100,0 | 100,0 | 100,0 | 100,0 |
| aufgabenbasiert | 3 | 66,7 | 33,3 | 33,3 | 66,7 |
| sicherung-vor-anwendung | 3 | 66,7 | 66,7 | 66,7 | 66,7 |
| anwendung-sicherung-transfer | 2 | 50,0 | 50,0 | 50,0 | 50,0 |
| design-zyklus | 2 | 100,0 | 100,0 | 100,0 | 100,0 |
| entscheiden | 2 | 0,0 | 0,0 | 50,0 | 0,0 |
| projektlernen | 2 | 50,0 | 50,0 | 50,0 | 50,0 |
| sprechen | 2 | 100,0 | 100,0 | 100,0 | 100,0 |
| fertigkeit-bewegung | 1 | 100,0 | 100,0 | 100,0 | 100,0 |
| vollstaendige-handlung | 1 | 100,0 | 100,0 | 100,0 | 100,0 |

### Ansatz, D2: Treffer unter 2 je Ansatz (erste Wahl) (App)

| Ansatz (erste Wahl) | Fälle | korrekte Parameter | Haiku | Haiku und GeistBERT | GeistBERT |
|---|---:|---:|---:|---:|---:|
| entdeckend | 65 | 96,9 | 93,8 | 98,5 | 95,4 |
| forschend | 44 | 93,2 | 90,9 | 93,2 | 93,2 |
| diskursiv | 42 | 97,6 | 95,2 | 97,6 | 95,2 |
| handlungsorientiert-werkstueck | 29 | 100,0 | 89,7 | 93,1 | 93,1 |
| kooperativ | 20 | 95,0 | 85,0 | 85,0 | 85,0 |
| biografieorientiert | 18 | 100,0 | 94,4 | 100,0 | 94,4 |
| uebend | 18 | 100,0 | 94,4 | 100,0 | 100,0 |
| fallbasiert | 17 | 88,2 | 82,4 | 88,2 | 88,2 |
| fragend-entwickelnd | 16 | 100,0 | 87,5 | 87,5 | 100,0 |
| spielbasiert | 16 | 100,0 | 87,5 | 100,0 | 100,0 |
| simulationsbasiert | 15 | 100,0 | 86,7 | 100,0 | 93,3 |
| sinnlich-aesthetisch | 15 | 80,0 | 73,3 | 100,0 | 100,0 |
| erfahrungsorientiert | 12 | 100,0 | 100,0 | 91,7 | 91,7 |
| lernen-durch-lehren | 10 | 100,0 | 100,0 | 90,0 | 90,0 |
| selbstgesteuert | 10 | 70,0 | 80,0 | 80,0 | 70,0 |
| kommunikativ-sprache | 8 | 100,0 | 75,0 | 100,0 | 100,0 |
| problemorientiert | 8 | 75,0 | 75,0 | 87,5 | 87,5 |
| kollaborativ | 7 | 85,7 | 85,7 | 85,7 | 85,7 |
| keiner | 5 | 80,0 | 60,0 | 60,0 | 80,0 |
| bilingualer-sachfachunterricht | 4 | 100,0 | 75,0 | 50,0 | 75,0 |
| direkte-instruktion | 4 | 50,0 | 75,0 | 75,0 | 50,0 |
| individualisiert | 4 | 75,0 | 75,0 | 75,0 | 75,0 |
| arbeitsprozessorientiert | 2 | 50,0 | 50,0 | 50,0 | 50,0 |
| aufgabenbasiert | 2 | 100,0 | 100,0 | 100,0 | 50,0 |
| kontrastbildung | 2 | 50,0 | 50,0 | 50,0 | 0,0 |
| konzeptwechsel-konflikt | 2 | 50,0 | 50,0 | 50,0 | 50,0 |
| projektorientiert | 2 | 100,0 | 100,0 | 50,0 | 100,0 |
| offener-unterricht | 1 | 100,0 | 100,0 | 100,0 | 100,0 |
| reflexiv | 1 | 0,0 | 100,0 | 100,0 | 100,0 |
| situationsorientiert | 1 | 0,0 | 100,0 | 0,0 | 0,0 |

## Erkennung je Kopf

„Angabe“: Anteil der Fälle mit Etikett, in denen der Leser einen Wert nennt (nicht „keine-angabe“). „gleich“: derselbe Wert (bei Köpfen mit mehreren Werten dieselbe Menge), bezogen auf alle Fälle mit Etikett; „gleich unter Angaben“: bezogen auf die Fälle, in denen der Leser einen Wert nennt. „nicht gelesen“: Der Leser hat diesen Kopf in keinem Fall genannt. Mehrheitsklasse: Anteil des häufigsten Etiketts.

### Zurückgehaltene Abläufe, GeistBERT (Fassung 4)

| Kopf | Fälle mit Etikett | mehrere Werte | Mehrheitsklasse | GeistBERT: Angabe | GeistBERT: gleich | GeistBERT: gleich unter Angaben |
|---|---:|---|---:|---:|---:|---:|
| abhaengigkeit | 1016 | nein | 41,9 | 61,6 | 59,2 | 96,0 |
| aktivierung | 1861 | nein | 93,9 | 89,9 | 89,9 | 100,0 |
| aktivitaet | 4608 | nein | 67,4 | 88,0 | 85,6 | 97,3 |
| anforderungsbereich | 5254 | nein | 56,2 | 94,0 | 86,1 | 91,6 |
| anlass | 6331 | nein | 67,0 | 95,7 | 87,1 | 91,0 |
| anleitung | 6762 | nein | 75,6 | 100,0 | 92,7 | 92,7 |
| ansatz | 4575 | ja | 28,4 | 89,4 | 75,9 | 84,8 |
| anwendungsfeld | 4875 | nein | 37,2 | 87,3 | 82,4 | 94,5 |
| arbeitsgegenstand | 6863 | nein | 27,7 | 100,0 | 87,9 | 87,9 |
| aufhaenger | 3029 | nein | 56,2 | 85,3 | 82,5 | 96,7 |
| ausdruck | 5171 | ja | 24,9 | 93,1 | 72,3 | 77,6 |
| ausgangspunkt | 6863 | nein | 38,6 | 100,0 | 87,1 | 87,1 |
| begleitziel | 1432 | ja | 30,7 | 47,0 | 32,5 | 69,2 |
| beurteilung | 650 | nein | 50,5 | 65,7 | 58,2 | 88,5 |
| bewegungsmuster | 794 | nein | 40,7 | 84,6 | 80,5 | 95,1 |
| bildungsstufe | 5894 | nein | 17,4 | 100,0 | 99,9 | 99,9 |
| darstellungsform | 1609 | ja | 40,3 | 76,8 | 70,5 | 91,8 |
| diskurs | 2516 | nein | 51,1 | 79,8 | 76,1 | 95,3 |
| entdeckbarkeit | 1458 | nein | 51,3 | 61,4 | 61,0 | 99,4 |
| entscheidungsrecht | 3544 | nein | 89,8 | 69,6 | 68,3 | 98,1 |
| erfahrungslernen | 3102 | nein | 66,6 | 77,9 | 72,6 | 93,2 |
| ergebnistraeger | 2626 | nein | 56,5 | 82,6 | 80,9 | 98,0 |
| erkenntnisweg | 3070 | nein | 29,3 | 80,4 | 76,1 | 94,6 |
| fach | 6863 | ja | 34,3 | 96,6 | 91,0 | 94,1 |
| facharbeitsweise | 6316 | ja | 10,0 | 93,2 | 70,4 | 75,5 |
| fachbereich | 5345 | nein | 28,9 | 100,0 | 97,1 | 97,1 |
| gruppenbildung | 820 | nein | 55,2 | 17,0 | 16,0 | 94,2 |
| handlung | 6863 | nein | 21,7 | 100,0 | 73,7 | 73,7 |
| hauptarbeitsform | 6863 | nein | 38,5 | 100,0 | 84,5 | 84,5 |
| informationsfluss | 981 | nein | 83,4 | 43,9 | 43,6 | 99,3 |
| informationsverteilung | 3887 | nein | 52,6 | 87,0 | 83,0 | 95,3 |
| input | 1359 | nein | 81,0 | 75,1 | 74,6 | 99,4 |
| kette | 6863 | nein | 16,7 | 100,0 | 72,0 | 72,0 |
| kompetenzbereich | 6130 | nein | 36,1 | 93,8 | 85,4 | 91,1 |
| komplexitaet | 5030 | nein | 54,2 | 89,4 | 79,8 | 89,2 |
| kreativitaet | 1896 | nein | 47,9 | 73,9 | 68,4 | 92,4 |
| lernendenrolle | 1076 | ja | 34,1 | 76,1 | 67,8 | 89,1 |
| lernprozess | 5192 | nein | 36,5 | 89,3 | 84,7 | 94,8 |
| lernwegorganisation | 4320 | nein | 77,3 | 89,2 | 86,5 | 96,9 |
| lernzielniveau | 6763 | nein | 34,6 | 100,0 | 85,3 | 85,3 |
| loesungsweg | 1459 | nein | 77,9 | 55,4 | 54,5 | 98,3 |
| material | 4749 | ja | 28,5 | 89,7 | 75,8 | 84,5 |
| perspektiven | 1169 | nein | 53,7 | 74,8 | 73,1 | 97,8 |
| planungsprofil | 5894 | nein | 50,6 | 100,0 | 99,6 | 99,6 |
| praxis | 5084 | nein | 51,9 | 90,9 | 85,8 | 94,4 |
| problemfunktion | 2608 | nein | 52,3 | 71,2 | 65,5 | 92,0 |
| problemstruktur | 4185 | nein | 44,1 | 85,4 | 82,7 | 96,9 |
| produktart | 4492 | nein | 28,5 | 88,1 | 81,4 | 92,4 |
| reflexion | 966 | nein | 68,9 | 50,9 | 47,8 | 93,9 |
| regelung | 1498 | nein | 61,0 | 33,2 | 31,8 | 96,0 |
| reihenfolge | 2875 | nein | 67,5 | 85,6 | 83,9 | 98,0 |
| repraesentation | 6846 | ja | 50,0 | 100,0 | 85,9 | 85,9 |
| rolle | 524 | nein | 31,7 | 48,1 | 42,9 | 89,3 |
| rueckmeldeform | 176 | ja | 40,3 | 46,0 | 44,3 | 96,3 |
| rueckmeldung | 865 | ja | 55,7 | 73,4 | 68,6 | 93,4 |
| sicherung | 729 | nein | 34,8 | 64,3 | 55,1 | 85,7 |
| sozialform | 6863 | nein | 30,4 | 100,0 | 94,5 | 94,5 |
| spielform | 3898 | nein | 82,8 | 75,9 | 74,6 | 98,3 |
| sprachanforderung | 4346 | ja | 34,9 | 85,3 | 72,2 | 84,7 |
| stoffumfang | 6539 | nein | 57,0 | 97,8 | 81,1 | 82,9 |
| strittigkeit | 3596 | nein | 71,9 | 79,0 | 76,9 | 97,4 |
| stundenfunktion | 6863 | nein | 94,6 | 100,0 | 97,7 | 97,7 |
| stundenprodukt | 6863 | nein | 29,0 | 100,0 | 84,8 | 84,8 |
| transfer | 1510 | nein | 59,9 | 57,5 | 46,5 | 80,8 |
| uebung | 2493 | nein | 54,4 | 82,8 | 73,2 | 88,5 |
| unterstuetzung | 387 | nein | 80,6 | 40,3 | 36,4 | 90,4 |
| untersuchung | 3760 | nein | 74,8 | 72,0 | 70,9 | 98,4 |
| verfahren | 3727 | nein | 38,6 | 64,2 | 59,4 | 92,5 |
| vorlauf | 6863 | nein | 99,9 | 100,0 | 100,0 | 100,0 |
| vorliebe | 261 | ja | 37,5 | 70,5 | 62,5 | 88,6 |
| vorwissen | 2478 | nein | 67,3 | 94,1 | 89,6 | 95,3 |
| weltbezug | 6862 | ja | 58,8 | 100,0 | 81,7 | 81,7 |
| wer-mit-wem | 5489 | nein | 76,2 | 94,8 | 91,8 | 96,9 |
| wissensart | 5558 | nein | 50,6 | 91,5 | 84,2 | 92,0 |
| wissensquelle | 4252 | ja | 19,4 | 87,7 | 59,3 | 67,6 |
| zerlegbarkeit | 1232 | nein | 53,0 | 53,8 | 52,6 | 97,7 |
| zielart | 6863 | nein | 33,1 | 100,0 | 84,9 | 84,9 |
| zusammenarbeit | 5022 | nein | 82,5 | 90,0 | 87,9 | 97,7 |
| zusammenfuehrung | 1256 | nein | 35,9 | 77,2 | 69,4 | 89,9 |

### WLO-Stunden (D2), GeistBERT-Dev und Haiku

| Kopf | Fälle mit Etikett | mehrere Werte | Mehrheitsklasse | GeistBERT: Angabe | GeistBERT: gleich | GeistBERT: gleich unter Angaben | Haiku: Angabe | Haiku: gleich | Haiku: gleich unter Angaben |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| abhaengigkeit | 106 | nein | 71,7 | 78,3 | 75,5 | 96,4 | 54,7 | 52,8 | 96,6 |
| aktivierung | 136 | nein | 96,3 | 83,8 | 83,8 | 100,0 | 68,4 | 66,2 | 96,8 |
| aktivitaet | 253 | nein | 50,6 | 87,4 | 83,0 | 95,0 | 98,4 | 81,0 | 82,3 |
| anforderungsbereich | 276 | nein | 51,1 | 87,7 | 80,8 | 92,1 | 96,4 | 86,2 | 89,5 |
| anlass | 356 | nein | 68,0 | 97,5 | 83,7 | 85,9 | 89,3 | 69,7 | 78,0 |
| anleitung | 399 | nein | 89,2 | 100,0 | 93,7 | 93,7 | nicht gelesen | – | – |
| ansatz | 297 | ja | 20,5 | 90,6 | 68,4 | 75,5 | nicht gelesen | – | – |
| anwendungsfeld | 271 | nein | 49,8 | 81,2 | 73,1 | 90,0 | 73,1 | 65,7 | 89,9 |
| arbeitsgegenstand | 352 | nein | 22,7 | 100,0 | 86,9 | 86,9 | 100,0 | 88,1 | 88,1 |
| aufhaenger | 176 | nein | 44,9 | 85,2 | 79,0 | 92,7 | 76,1 | 65,9 | 86,6 |
| ausdruck | 304 | ja | 27,3 | 94,1 | 69,7 | 74,1 | 96,7 | 68,4 | 70,7 |
| ausgangspunkt | 354 | nein | 47,5 | 100,0 | 87,6 | 87,6 | 100,0 | 83,6 | 83,6 |
| begleitziel | 70 | ja | 48,6 | 50,0 | 40,0 | 80,0 | 75,7 | 45,7 | 60,4 |
| beurteilung | 13 | nein | 30,8 | 23,1 | 7,7 | 33,3 | 61,5 | 53,8 | 87,5 |
| bewegungsmuster | 34 | nein | 38,2 | 61,8 | 55,9 | 90,5 | 73,5 | 70,6 | 96,0 |
| bildungsstufe | 345 | nein | 69,3 | 100,0 | 96,2 | 96,2 | nicht gelesen | – | – |
| darstellungsform | 123 | ja | 30,1 | 77,2 | 62,6 | 81,1 | 81,3 | 69,9 | 86,0 |
| differenzierungsart | 106 | ja | 55,7 | 72,6 | 67,9 | 93,5 | nicht gelesen | – | – |
| diskurs | 182 | nein | 42,3 | 89,6 | 86,3 | 96,3 | 89,0 | 82,4 | 92,6 |
| entdeckbarkeit | 86 | nein | 77,9 | 59,3 | 59,3 | 100,0 | 74,4 | 73,3 | 98,4 |
| entscheidungsrecht | 146 | nein | 71,9 | 69,9 | 62,3 | 89,2 | 38,4 | 26,7 | 69,6 |
| erfahrungslernen | 179 | nein | 53,6 | 73,7 | 72,1 | 97,7 | 77,1 | 70,4 | 91,3 |
| ergebnistraeger | 159 | nein | 49,7 | 79,9 | 78,0 | 97,6 | 82,4 | 79,9 | 96,9 |
| erkenntnisweg | 224 | nein | 36,6 | 76,3 | 67,9 | 88,9 | 91,5 | 77,2 | 84,4 |
| fach | 365 | ja | 21,9 | 97,8 | 56,4 | 57,7 | nicht gelesen | – | – |
| facharbeitsweise | 376 | ja | 14,6 | 95,7 | 69,4 | 72,5 | 94,9 | 55,6 | 58,5 |
| fachbereich | 399 | nein | 51,6 | 100,0 | 93,0 | 93,0 | nicht gelesen | – | – |
| gruppenbildung | 95 | nein | 70,5 | 61,1 | 60,0 | 98,3 | 35,8 | 34,7 | 97,1 |
| handlung | 290 | nein | 14,5 | 100,0 | 76,9 | 76,9 | 100,0 | 75,5 | 75,5 |
| hauptarbeitsform | 351 | nein | 15,4 | 100,0 | 85,8 | 85,8 | 100,0 | 88,9 | 88,9 |
| heterogenitaet | 8 | nein | 100,0 | 50,0 | 50,0 | 100,0 | nicht gelesen | – | – |
| informationsfluss | 118 | nein | 61,0 | 57,6 | 55,9 | 97,1 | 41,5 | 37,3 | 89,8 |
| informationsverteilung | 204 | nein | 41,2 | 75,0 | 69,1 | 92,2 | 55,9 | 46,1 | 82,5 |
| input | 64 | nein | 54,7 | 43,8 | 43,8 | 100,0 | 56,2 | 51,6 | 91,7 |
| kette | 400 | nein | 16,0 | 100,0 | 76,5 | 76,5 | nicht gelesen | – | – |
| kompetenzbereich | 352 | nein | 37,2 | 92,3 | 81,8 | 88,6 | 99,4 | 81,2 | 81,7 |
| komplexitaet | 264 | nein | 70,5 | 81,8 | 76,1 | 93,1 | 73,9 | 58,3 | 79,0 |
| kreativitaet | 103 | nein | 62,1 | 62,1 | 59,2 | 95,3 | 82,5 | 74,8 | 90,6 |
| lernendenrolle | 74 | ja | 33,8 | 68,9 | 64,9 | 94,1 | 62,2 | 47,3 | 76,1 |
| lernprozess | 305 | nein | 37,0 | 88,5 | 81,3 | 91,9 | 99,0 | 82,3 | 83,1 |
| lernstandskenntnis | 1 | ja | 100,0 | 100,0 | 100,0 | 100,0 | nicht gelesen | – | – |
| lernwegorganisation | 191 | nein | 69,6 | 79,6 | 70,7 | 88,8 | 76,4 | 52,9 | 69,2 |
| lernzielniveau | 390 | nein | 29,5 | 100,0 | 80,8 | 80,8 | nicht gelesen | – | – |
| loesungsweg | 68 | nein | 64,7 | 47,1 | 45,6 | 96,9 | 60,3 | 51,5 | 85,4 |
| material | 323 | ja | 18,0 | 92,9 | 74,0 | 79,7 | 95,0 | 74,9 | 78,8 |
| perspektiven | 86 | nein | 57,0 | 72,1 | 68,6 | 95,2 | 93,0 | 88,4 | 95,0 |
| planungsprofil | 382 | nein | 95,0 | 100,0 | 99,2 | 99,2 | nicht gelesen | – | – |
| praxis | 255 | nein | 54,5 | 86,3 | 82,7 | 95,9 | 75,7 | 68,6 | 90,7 |
| problemfunktion | 77 | nein | 58,4 | 48,1 | 44,2 | 91,9 | 62,3 | 54,5 | 87,5 |
| problemstruktur | 249 | nein | 49,8 | 82,7 | 77,5 | 93,7 | 77,9 | 65,5 | 84,0 |
| produktart | 228 | nein | 22,8 | 85,1 | 74,1 | 87,1 | 86,0 | 77,2 | 89,8 |
| reflexion | 62 | nein | 46,8 | 43,5 | 29,0 | 66,7 | 51,6 | 38,7 | 75,0 |
| regelung | 116 | nein | 57,8 | 56,0 | 50,9 | 90,8 | 49,1 | 35,3 | 71,9 |
| reihenfolge | 125 | nein | 46,4 | 64,8 | 60,8 | 93,8 | 75,2 | 65,6 | 87,2 |
| repraesentation | 394 | ja | 40,6 | 99,5 | 84,0 | 84,4 | nicht gelesen | – | – |
| rolle | 46 | nein | 56,5 | 47,8 | 43,5 | 90,9 | 45,7 | 39,1 | 85,7 |
| rueckmeldeform | 17 | ja | 64,7 | 23,5 | 23,5 | 100,0 | 41,2 | 35,3 | 85,7 |
| rueckmeldung | 45 | ja | 60,0 | 35,6 | 28,9 | 81,2 | 46,7 | 44,4 | 95,2 |
| sicherung | 15 | nein | 80,0 | 26,7 | 26,7 | 100,0 | 13,3 | 6,7 | 50,0 |
| sozialform | 285 | nein | 29,5 | 100,0 | 96,8 | 96,8 | 100,0 | 96,1 | 96,1 |
| spielform | 264 | nein | 74,6 | 85,6 | 80,3 | 93,8 | 36,0 | 33,3 | 92,6 |
| sprachanforderung | 175 | ja | 38,9 | 68,0 | 55,4 | 81,5 | 73,1 | 57,7 | 78,9 |
| stoffumfang | 358 | nein | 56,1 | 96,6 | 80,2 | 82,9 | 87,7 | 67,9 | 77,4 |
| strittigkeit | 223 | nein | 49,8 | 84,3 | 80,7 | 95,7 | 62,3 | 57,8 | 92,8 |
| stundenfunktion | 322 | nein | 78,9 | 100,0 | 89,8 | 89,8 | 100,0 | 92,9 | 92,9 |
| stundenprodukt | 272 | nein | 30,5 | 100,0 | 84,6 | 84,6 | 100,0 | 84,9 | 84,9 |
| transfer | 57 | nein | 63,2 | 45,6 | 38,6 | 84,6 | 54,4 | 42,1 | 77,4 |
| uebung | 59 | nein | 49,2 | 66,1 | 59,3 | 89,7 | 69,5 | 55,9 | 80,5 |
| unterschied | 15 | ja | 33,3 | 46,7 | 46,7 | 100,0 | nicht gelesen | – | – |
| unterstuetzung | 25 | nein | 96,0 | 60,0 | 60,0 | 100,0 | 84,0 | 84,0 | 100,0 |
| untersuchung | 207 | nein | 57,0 | 70,0 | 67,6 | 96,6 | 63,8 | 56,5 | 88,6 |
| verfahren | 208 | nein | 42,8 | 60,1 | 53,8 | 89,6 | 42,8 | 33,2 | 77,5 |
| vorlauf | 398 | nein | 100,0 | 100,0 | 99,7 | 99,7 | 100,0 | 99,5 | 99,5 |
| vorliebe | 38 | ja | 63,2 | 65,8 | 63,2 | 96,0 | 50,0 | 50,0 | 100,0 |
| vorwissen | 92 | nein | 70,7 | 82,6 | 68,5 | 82,9 | nicht gelesen | – | – |
| weltbezug | 400 | ja | 44,0 | 100,0 | 72,5 | 72,5 | nicht gelesen | – | – |
| wer-mit-wem | 258 | nein | 45,7 | 93,4 | 89,9 | 96,3 | 96,9 | 88,4 | 91,2 |
| wissensart | 266 | nein | 64,7 | 86,8 | 82,7 | 95,2 | 98,1 | 88,7 | 90,4 |
| wissensquelle | 331 | ja | 27,8 | 94,6 | 65,3 | 69,0 | 96,7 | 60,4 | 62,5 |
| zerlegbarkeit | 59 | nein | 78,0 | 62,7 | 61,0 | 97,3 | 62,7 | 62,7 | 100,0 |
| zielart | 346 | nein | 39,6 | 100,0 | 85,8 | 85,8 | 100,0 | 86,7 | 86,7 |
| zielstruktur | 5 | nein | 80,0 | 20,0 | 20,0 | 100,0 | nicht gelesen | – | – |
| zusammenarbeit | 219 | nein | 55,3 | 83,6 | 80,4 | 96,2 | 91,8 | 85,8 | 93,5 |
| zusammenfuehrung | 84 | nein | 39,3 | 73,8 | 64,3 | 87,1 | 85,7 | 75,0 | 87,5 |
| zuweisung | 43 | nein | 60,5 | 72,1 | 67,4 | 93,5 | nicht gelesen | – | – |
