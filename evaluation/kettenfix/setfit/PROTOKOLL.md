# Protokoll PC: Stundenmerkmale ohne LLM lesen (17.12.2026)

Auftrag: `AUFTRAG-PC.md`. Gerät: Windows 11, CPU mit 8 Kernen / 16 Threads, keine GPU; Python 3.14, torch 2.15,
transformers 5.22, sentence-transformers 6.2, setfit 1.2, scikit-learn 1.9. Daten: `daten.jsonl`, train 668 (q+w+s),
test 292 (p+f); Texte lokal mit `scripts/kettenfix/texte.mts` erzeugt (960 Texte, Median 96 Tokens, max. 218;
nicht eingecheckt). Gemessen wird gegen die Haiku-Lesung (`labels`), nicht gegen menschliches Urteil.

## Abweichung vom Protokoll und Grund

Volles SetFit (Variante 1 wie beschrieben: je Ziel 20 Iterationen = 26.720 Paare, 1.670 Schritte) braucht auf dieser
CPU rund 10 s je Schritt, also ~4–5 h je Ziel und ~45 h für alle 10 Ziele (Lauf nach 5 Schritten abgebrochen). Darum:

- **V1a/V2a** – SetFit ohne Kontrastschritt (`num_iterations=0`): eingefrorener Encoder, je Ziel LogisticRegression;
  C per 5-fach-KV innerhalb train aus {0,5; 2; 8; 32} (makro-F1). Für alle 10 Ziele.
- **V1b** – echtes SetFit (Kontrastschritt + LogReg-Kopf), Schritte auf 200 gedeckelt (statt 1.670), nur für
  `handlung` und `kette`.
- **V3** – Sequenzklassifikator mit **einem gemeinsamen Encoder und 10 linearen Köpfen** (Mehraufgaben-Training,
  Mean-Pooling, Summe der Kreuzentropien, fehlende Werte ausgelassen, AdamW, Warmup 10 %, Batch 16, max 384 Tokens,
  Seed 42). Ein Modell je Ziel wäre 10-mal so teuer.
- `deepset/gbert-base` ließ sich nicht verwenden: das Repo hat nur `vocab.txt`, und transformers 5 baut daraus einen
  Tokenizer, der alle Wörter auf `[UNK]` abbildet. Ersatz: `FacebookAI/xlm-roberta-base` (im Auftrag als Alternative genannt).
- V3a (Lernrate 5e-5 auch für die zufällig initialisierten Köpfe, 4 Epochen) blieb unteranpasst: Trainingsverlust
  20,8 → 18,7, Vorhersage fast nur Mehrheitsklasse. V3a2/V3b bekommen eine eigene Kopf-Lernrate (2e-3) und 6 Epochen.
  Anlass war der Trainingsverlust; die Test-Zahlen von V3a waren dabei allerdings schon sichtbar. Es gab keine weitere
  Suche, die erste Wahl wurde behalten.
- Token-Klassifikator: nicht gebaut, weil es kein Spannen-Gold gibt (welche Wörter den Wert tragen).

## Ergebnisse auf test (Genauigkeit / Makro-F1)

Mehrheitsklasse = Genauigkeit, wenn man immer den häufigsten Testwert nimmt.

| Ziel | Klassen | Mehrheit | V1a e5-small Kopf | V2a mpnet Kopf | V3a2 e5-small fein | V3b xlm-r-base fein |
|---|---|---|---|---|---|---|
| ausgangspunkt | 8 | 0,52 | 0,61 / 0,33 | 0,58 / 0,34 | 0,63 / 0,34 | **0,64 / 0,51** |
| arbeitsgegenstand | 10 | 0,48 | 0,62 / 0,51 | 0,58 / 0,45 | 0,63 / 0,48 | **0,67 / 0,59** |
| hauptarbeitsform | 13 | 0,26 | 0,40 / 0,36 | 0,38 / 0,33 | 0,40 / 0,33 | **0,43 / 0,39** |
| stundenprodukt | 6 | 0,44 | 0,47 / 0,34 | 0,47 / 0,34 | **0,55** / 0,35 | 0,51 / **0,49** |
| stundenfunktion | 7 | 0,89 | 0,89 / 0,16 | 0,86 / 0,15 | 0,89 / 0,16 | 0,89 / **0,34** |
| sozialform | 6 | 0,45 | 0,48 / 0,29 | 0,43 / **0,30** | **0,53** / 0,25 | 0,48 / 0,26 |
| vorlauf | 2 | 0,98 | 0,98 / 0,50 | 0,98 / 0,50 | 0,98 / 0,50 | 0,99 / **0,66** |
| zielart | 12 | 0,46 | 0,52 / 0,27 | 0,51 / 0,32 | 0,54 / 0,24 | **0,59 / 0,41** |
| handlung | 24 | 0,22 | 0,29 / 0,14 | 0,27 / 0,16 | 0,33 / 0,16 | **0,35 / 0,26** |
| kette | 29 | 0,32 | 0,40 / 0,19 | 0,36 / 0,19 | 0,38 / 0,12 | **0,46 / 0,33** |

V3a (unteranpasst) steht nur in `metriken-v3a-e5-small-mehrkopf.json`: Genauigkeit ≈ Mehrheit, Makro-F1 0,03–0,17.

<!-- V1B -->

## Aufwand (CPU)

Inferenz = Median über 100 Testtexte, einzeln (Batch 1); „alle“ = 8 Threads. Größe = Gewichte fp32 im Speicher.

| Variante | Modell (Lizenz) | Größe | Training | Inferenz 1 Thread | Inferenz 8 Threads |
|---|---|---|---|---|---|
| V1a | `intfloat/multilingual-e5-small` (MIT) | 471 MB | 31 s Kodieren + 32 s Köpfe | 152 ms | 60 ms |
| V2a | `sentence-transformers/paraphrase-multilingual-mpnet-base-v2` (Apache-2.0) | 1.112 MB | 88 s + 58 s | 534 ms | 156 ms |
| V3a2 | `intfloat/multilingual-e5-small` (MIT) | 471 MB | 28,5 min | 197 ms | 93 ms |
| V3b | `FacebookAI/xlm-roberta-base` (MIT) | 1.113 MB | 77,5 min | 658 ms | 214 ms |

Zum Vergleich: Das E5-small-ONNX der App braucht ~22 ms je Text (ONNX-Laufzeit, 4 Threads, Batch 8).
Ein V3-Modell müsste für die App ebenfalls nach ONNX exportiert werden; die Köpfe sind lineare Schichten.

## Auffälligkeiten

- Kein Verfahren liest die Werte annähernd so, wie Haiku es tut. Das beste (V3b) liegt bei `kette` 14 Punkte über der
  Mehrheitsklasse (46 % gegen 32 %), bei `handlung` 13 Punkte (35 % gegen 22 %). Die seltenen Klassen werden kaum
  getroffen (Makro-F1 0,26–0,59).
- Eingefrorene Embeddings + LogReg (V1a) sind fast so gut wie feinabgestimmtes e5-small (V3a2) und kosten eine Minute
  statt einer halben Stunde. Erst der größere Encoder (xlm-r-base, 278 M Parameter) hebt sich ab, vor allem beim Makro-F1.
- `stundenfunktion` und `vorlauf` sind stark unausgewogen (89 % bzw. 98 % eine Klasse): Genauigkeit ist dort
  nichtssagend, nur Makro-F1 zählt.
- Bei 668 Trainingsfällen und bis zu 29 Klassen haben viele Klassen unter 10 Beispiele; mehr (synthetische) Fälle je
  seltener Klasse wären der naheliegende Hebel, bevor größere Modelle sich lohnen.
- Alle Testwerte kommen auch in train vor (keine unbekannten Klassen).

## Dateien

`vorhersagen-<variante>.jsonl` (je Testfall und Ziel `wert`, `p`, `top3`), `metriken-<variante>.json` (Zahlen oben,
Zeiten, Größe, Klassenzahl). Skripte: `scripts/kettenfix/kopf_lauf.py` (V1a/V2a), `setfit_lauf.py` (V1b),
`mehrkopf_lauf.py` (V3). `texte.mts` lädt `pruefe.ts` jetzt über `pathToFileURL` (unter Windows brach der Import ab).
Texte und Modellgewichte liegen nur lokal (`..\setfit-lokal\`).

# PC 2: deutsche und neuere Encoder, Kreuzvalidierung, Einsatzmodell (17./18.12.2026)

Auftrag: `AUFTRAG-PC-2.md`, unterwegs erweitert (Modellvergleich auf Jans Wunsch, Einsatzmodell auf `daten-final.jsonl`,
Messung im App-Code). Gleiches Gerät. Alle Läufe: gemeinsamer Encoder mit 10 Köpfen, 6 Epochen, LR 3e-5, Kopf-LR 2e-3,
Batch 16, Seed 42. Der Auftrag nennt LR 5e-5; V3b lief laut Metrikdatei mit 3e-5, also wurde 3e-5 genommen.

## Modellvergleich auf test (292 Fälle, Genauigkeit / Makro-F1)

| Modell (alle MIT) | Kette | Handlung | Mittel 10 Ziele | Training | Größe fp32 |
|---|---|---|---|---|---|
| xlm-roberta-base (V3b) | 0,464 / 0,329 | 0,346 / 0,261 | 0,600 / 0,424 | 78 min | 1.113 MB |
| mmBERT-small (V4a) | 0,433 / 0,272 | 0,346 / 0,233 | 0,592 / 0,383 | 25 min | 562 MB |
| mmBERT-base (V4b) | 0,505 / 0,324 | 0,387 / 0,250 | 0,630 / 0,417 | 48 min | 1.228 MB |
| gbert-base (V4c) | 0,471 / 0,373 | 0,360 / 0,219 | 0,629 / 0,462 | 35 min | 440 MB |
| **gbert-large (V4d)** | 0,485 / 0,341 | 0,421 / 0,322 | **0,653 / 0,487** | 82 min | 1.340 MB |

Wahl: gbert-large (von Jan bestätigt). Makro-F1 im Mittel aus Kette und Handlung 0,332 gegen 0,296 (gbert-base) und 0,287
(mmBERT-base). Bootstrap über die Testfälle, 95 %: Vorsprung vor gbert-base 0,002 bis 0,076, vor mmBERT-base -0,008 bis
0,093, also knapp bzw. nicht gesichert. ModernGBERT entfiel wegen der Lizenz (nur Forschung), gelectra nach Jans Auswahl.

## Kreuzvalidierte Lesungen

`vorhersagen-v4-gbert-large-oof.jsonl`: 3 Falten, alle 668 Trainingsfälle je einmal. Kette 0,583 / 0,539, Handlung
0,513 / 0,406. Je Falte 54 bis 58 min. `vorhersagen-v3b-oof.jsonl` enthält nur Falte 1 (xlm-roberta, abgebrochen).

## Einsatzmodell und ONNX

Training auf allen 1200 Fällen aus `daten-final.jsonl` (14 Arbeitsgegenstände, 33 Ketten), 5,4 h mit gedrosselter CPU.
Für dieses Modell gibt es keine ungesehenen Fälle und damit keine eigene Qualitätszahl. Es liegt nur lokal unter
`models/stundenleser/`; Prüfsummen und Parität: `export-stundenleser-gbert-large.json`. fp32 wählt auf 100 Texten immer
denselben Wert wie PyTorch. Die Zeiten in dieser Datei sind gedrosselt gemessen.

## Was die Verkleinerung kostet (Modell aus Falte 3, 222 ungesehene Fälle)

| Fassung | Kette | Handlung | Mittel 10 Ziele | Wert wie fp32 | Größe |
|---|---|---|---|---|---|
| fp32 | 0,585 / 0,523 | 0,487 / 0,392 | 0,677 / 0,567 | – | 1.340 MB |
| int8 dynamisch (wie exportiert) | 0,525 / 0,455 | 0,441 / 0,310 | 0,655 / 0,489 | 89,2 % | 337 MB |
| int8 je Kanal, reduzierter Bereich | 0,548 / 0,473 | 0,464 / 0,337 | 0,665 / 0,532 | 91,9 % | 338 MB |
| 8 Bit blockweise (MatMulNBits) | 0,580 / 0,516 | 0,482 / 0,381 | 0,676 / 0,562 | 99,6 % | 471 MB |
| 4 Bit blockweise | 0,534 / 0,484 | 0,460 / 0,353 | 0,670 / 0,557 | 93,9 % | 320 MB |

int8 je Kanal ohne reduzierten Bereich bricht ein (Mittel 0,351 / 0,100). 8 Bit blockweise hält die Qualität bei einem
Drittel der Größe, brauchte im selben Lauf aber rund doppelt so lange wie fp32 (473 gegen 232 ms, gedrosselt).
Empfehlung: fp32; bei knappem Speicher 8 Bit blockweise, nicht das exportierte int8.

## Messung im App-Code (Stand 4e8aae1)

Lesezeit je Text, 4 Threads, Median / 95 %:

| Bedingung | fp32 | int8 |
|---|---|---|
| normale Priorität, alle Kerne verfügbar (62 Texte) | 213 / 283 ms | 108 / 149 ms |
| niedrige Priorität, 9 von 16 logischen Kernen: p+f (292) | 1017 / 3338 ms | 1348 / 2374 ms |
| niedrige Priorität, 9 von 16 logischen Kernen: s (430) | 741 / 2691 ms | 969 / 1514 ms |

Die niedrige Priorität verlangsamt das Lesen etwa auf das Dreifache; für den Betrieb zählt die erste Zeile. Speicherspitze
des Node-Prozesses: 1,86 GB (fp32), 0,87 bis 0,91 GB (int8). fp32 und int8 wählen bei 90,1 % (p+f) bzw. 93,7 % (s)
dieselbe Kette. **Keine Qualitätsmessung:** Das Einsatzmodell wurde auf genau diesen Fällen trainiert.

Server mit fp32: 6 von 6 Abfragen an `POST /api/v1/plan` zeigen die Annahme „aus den Stundenmerkmalen gewählt“,
Antwortzeit 233 bis 274 ms, 1,66 GB Arbeitsspeicher (ohne E5).

## Auffälligkeiten

- `deepset/gbert-*`: `BertTokenizerFast` und `BertModel` direkt laden (`--tokenizer=bert`), dann keine [UNK].
- Ein Neustart des PCs brach Falte 1 ab; seither sichert `--zwischenstand` nach jeder Epoche (Fortsetzung bitgleich geprüft).
- `plaene.mts` braucht unter Windows `pathToFileURL` für die dynamischen Importe; hier nur lokal angepasst.

Dateien: `metriken-v4*`, `vorhersagen-v4*` (`-s2` = Zusatzfälle s-05 bis s-08), `vektoren-*.npz`, `int8-gbert-large-*.json`,
`server-gbert-large-*`. Skripte: `mehrkopf_lauf.py`, `vektoren.py`, `onnx_export.py`, `int8_pruefung.py`.

# PC 3: Modellvergleich einrichten (24.12.2026)

Auftrag: `AUFTRAG-PC-3.md`, Schritte 3 bis 5 nach Nachtrag gleich mit beiden neuen Dateien. Gleiches Gerät und dieselbe
Python-Umgebung wie bisher (Python 3.14, torch 2.15 CPU, transformers 5.22). Worktree `..\fmt-modellvergleich`.

## Lokale Dateien und Aufrufe

Alles unter `C:\Users\jan\github\modellvergleich-lokal\` (nicht im Repo): `texte.jsonl` (1.200 Texte),
`daten-v3-<name>.jsonl`, `texte-v3-<name>.jsonl`, `vektoren-moz-v3.npz`, Logdateien, `starten.py` (startet losgelöst, wo Windows das erlaubt, sonst im Job der Sitzung, mit
8 Threads und niedriger Priorität). Modelle liegen im Hugging-Face-Cache des Benutzers.

```
npm ci; npm run build:data
npx tsx scripts/kettenfix/texte.mts <lokal>/texte.jsonl
python scripts/kettenfix/vergleich/datensatz.py <lokal>/texte.jsonl <lokal>/daten-v3-<name>.jsonl <lokal>/texte-v3-<name>.jsonl [daten-ablaeufe.jsonl] [daten-anfragen.jsonl] --textfeld=text --herkunftfeld=herkunft.plan
python <lokal>/starten.py <lokal>/probe.log python scripts/kettenfix/vergleich/laeufe.py <lokal>/daten-v3-alle.jsonl <lokal>/texte-v3-alle.jsonl --probe=5
```

Felder: Kurzanfrage `text`; Herkunft ist ein Objekt. Abläufe haben `plan`, `auswahl`, `muster` (954 verschiedene Pläne,
keiner doppelt), die eigens geschriebenen Anfragen `art`, `ziel`, `stufe`, `fach` ohne Vorlage (jede gilt als eigene Herkunft).

## Datensätze

| Name | Test | Training | davon neu |
|---|---|---|---|
| alt | 710 (w 178, p 100, f 192, s 240) | 490 (q 300, s 190) | – |
| ablaeufe | dieselben 710 | 1.444 | u 954 |
| alle | dieselben 710 | 1.638 | u 954, a 194 |

Zahlen wie im Auftrag erwartet; keine doppelte Kennung, kein Wert außerhalb des Vokabulars, kein gleicher Text in Training
und Test. Nur in `alt` gibt es Testwerte, die im Training nie vorkommen: `stundenfunktion=einfuehrung` und die Ketten
`auftakt`, `entscheiden`, `erkundung`, `recherche`. Zahlen je Wert im Training von `alle`:

- ausgangspunkt: koennen 558, sachfrage 414, vorhaben 166, problemfall 146, erfahrung 109, lernstand 98, werk 74, streitfrage 73
- arbeitsgegenstand: fall-problem 296, aufgaben 239, eigenes-produkt 171, sachinformation 163, sprache 133, koerper 129, versuch 117, werk-medium 81, eigenes-erleben 80, quelle-daten 71, positionen 48, eigenes-lernen 46, produkte-anderer 34, ort-umgebung 30
- hauptarbeitsform: ueben-anwenden 527, gestalten-bauen 225, zuhoeren-erarbeiten 165, lesen-deuten 126, austauschen-reflektieren 90, rollenspiel-planspiel 85, experimentieren 81, diskutieren-abwaegen 81, erkunden 70, sprechen-ueben 67, trainieren 54, spielen-regeln 36, recherchieren-praesentieren 31
- stundenprodukt: loesung 396, ergebnissicherung 389, keines 348, eigenes-werk 333, urteil 133, gemeinsames-vorhaben 39
- stundenfunktion: erarbeitung 1274, vertiefung 103, ueben 88, pruefungsvorbereitung 51, diagnose 48, transfer 46, einfuehrung 28
- sozialform: gruppen-gleich 463, partner 385, einzeln 300, plenum 244, gruppen-arbeitsteilig 164, stationen 82
- vorlauf: keiner 1587, selbstlernphase 51
- zielart: konzepte 382, prozeduren 378, handlung 153, gestalten 132, urteilen 120, problemloesen 105, erfahrung 96, bewegung 83, rezeption 66, fakten 56, kondition 35, simulation 32
- handlung: act.execute_procedure 315, act.analyse 163, act.explain 159, act.judge 114, act.perform_movement 102, act.investigate 95, act.create 90, act.plan 83, act.write 66, act.describe 58, act.negotiate 54, act.compare 44, act.recall 39, act.ask 38, act.monitor_adjust 38, act.observe 31, act.give_feedback 29, act.read 24, act.justify 23, act.perform_artistic 22, act.explore 21, act.listen_watch 18, act.present 7, act.translate 5
- kette: konzeptaufbau 186, direkte-instruktion 137, vollstaendige-handlung 100, produktion 96, fertigkeit-bewegung 89, prozedur 88, problemloesen 65, experiment 62, erfahrung 58, urteilsbildung 57, sprechen 55, diagnostizieren-foerdern 49, simulation 47, pruefungsvorbereitung 43, text-medienanalyse 42, kooperatives-lernen 40, kondition-training 37, projektlernen 35, peer-review-feedback 35, spielbasiert 32, flipped-qa 32, rezeption 31, quellenarbeit 29, pbl-siebensprung 26, auftakt 26, design-zyklus 24, sel-regulation 23, aufgabenbasiert 23, fuenf-e 20, erkundung 20, recherche 16, faktenwissen 10, None 3, entscheiden 2

(`None`: keine passende Kette.) Weiter sehr selten: Kette `entscheiden` 2, `act.translate` 5, `act.present` 7, Kette
`faktenwissen` 10.

## Modelle und Zeitprobe

5 Schritte, Batch 16, 8 Threads, niedrige Priorität, Datensatz `alle` (618 Schritte für 6 Epochen). Lizenz laut
Modellkarte; MB = Gewichtsdatei.

| Modell | Commit | Lizenz | MB | s je Schritt | Stunden für 6 Epochen |
|---|---|---|---|---|---|
| `deepset/gbert-large` | b47b30ca | MIT | 1.347 | 19,95 | 3,4 |
| `deepset/gbert-base` | d50cb1df | MIT | 442 | 4,31 | 0,7 |
| `jhu-clsp/mmBERT-small` | abc32620 | MIT | 564 | 3,78 | 0,6 |
| `Mozilla/moz-embeddings-de-en` | 6fcc0112 | MIT | 123 | 2,01 | 0,3 |
| `jhu-clsp/mmBERT-base` | c5955035 | MIT | 1.231 | 24,27 | 4,2 |
| `GeistBERT/GeistBERT_base` | af3f6292 | MIT | 504 | 3,94 | 0,7 |
| `deepset/gelectra-large` | 0935e33b | MIT | 1.343 | 13,62 | 2,3 |

**Die Zeiten sind grobe Werte und nicht untereinander vergleichbar:** Andere Sitzungen rechneten mit (CPU gesamt 50 bis
90 %), und bei gbert-large war der Arbeitsspeicher fast voll (Prozess 5,7 GB, zeitweise 0,2 GB frei, Windows komprimierte
3,3 GB). gelectra-large ist gleich groß, brauchte aber ein Drittel weniger; mmBERT-base lag in PC 2 bei rund 11 s je Schritt.

Prüfung: Alle Repo-Namen stimmen, kein [UNK] im Probesatz (über alle 2.348 Texte höchstens 0,014 % der Tokens), Umlaute
bleiben erhalten, längster Text 218 Tokens (Grenze 384), Verluste endlich. Bei moz-embeddings und GeistBERT meldet
transformers neu initialisierte Gewichte, aber nur `pooler.dense`; der Pooler wird beim Mean-Pooling nicht benutzt. Die
übrigen Encoder-Gewichte sind bei allen sieben vollständig geladen. Der Anfangsverlust von mmBERT-small ist höher (35,7
gegen 22 bis 25), nach nur 5 Schritten aber ohne Aussage.

## Einschränkungen aus dem LIESMICH

- Alle neuen Fälle sind von Sonnet 5.6 beschriftet und nicht von Menschen geprüft; 151 der 954 Abläufe mit niedriger
  Sicherheit. Bei nur 15 doppelt bewerteten Fällen stimmten die Merkmale zu 67 bis 100 % überein, die beste Kette zu 67 %.
- Bei den 150 Fällen der Zufallsprobe war noch nicht verlangt, dass die Merkmale aus der Kurzanfrage erkennbar sind.
- Die eigens geschriebenen Anfragen ähneln in der Art den 240 seltenen Testfällen; der Gewinn an echten Anfragen kann
  kleiner sein. WLO-Fälle waren weder Vorlage noch Inhalt.

Die Funktionsprobe `ngramm` (PC 3, Schritt 6) ging in den Läufen von PC 4 auf.

# PC 4: Vorrunde (24./25.12.2026)

Auftrag: `AUFTRAG-PC-4.md`. Zuerst die günstigen Verfahren, die Trainingsläufe stehen darunter:

```
python scripts/kettenfix/vektoren.py moz-v3 Mozilla/moz-embeddings-de-en "query: " <lokal>/texte-v3-alle.jsonl <lokal>/daten-v3-alle.jsonl
python scripts/kettenfix/vergleich/guenstig_lauf.py <verfahren> v5-<verfahren>-<daten> <lokal>/texte-v3-<daten>.jsonl --daten=<lokal>/daten-v3-<daten>.jsonl --vektoren=<lokal>/vektoren-moz-v3.npz
```

Genauigkeit / Makro-F1 auf den 710 Testfällen, Mittel über zehn Ziele; „WLO“ = nur die 470 echten Fälle (w, p, f):

| Verfahren | Daten | Kette | Handlung | Mittel | Mittel WLO |
|---|---|---|---|---|---|
| ngramm | alt | 0,193 / 0,094 | 0,204 / 0,158 | 0,425 / 0,241 | 0,430 / 0,211 |
| ngramm | ablaeufe | 0,375 / 0,196 | 0,284 / 0,201 | 0,518 / 0,322 | 0,537 / 0,301 |
| ngramm | alle | 0,396 / 0,234 | 0,313 / 0,275 | 0,530 / 0,351 | 0,541 / 0,311 |
| logreg | alt | 0,212 / 0,163 | 0,251 / 0,184 | 0,446 / 0,295 | 0,455 / 0,276 |
| logreg | ablaeufe | 0,334 / 0,208 | 0,303 / 0,227 | 0,492 / 0,324 | 0,507 / 0,301 |
| logreg | alle | 0,295 / 0,196 | 0,291 / 0,231 | 0,488 / 0,332 | 0,493 / 0,292 |
| knn | alt | 0,111 / 0,091 | 0,176 / 0,138 | 0,376 / 0,233 | 0,384 / 0,233 |
| knn | ablaeufe | 0,253 / 0,156 | 0,223 / 0,166 | 0,442 / 0,280 | 0,453 / 0,259 |
| knn | alle | 0,230 / 0,139 | 0,241 / 0,186 | 0,435 / 0,281 | 0,443 / 0,258 |

- Die Abläufe helfen allen drei Verfahren, auch auf den echten WLO-Fällen (Mittel der Genauigkeit +5 bis +11 Punkte).
- Die 194 eigens geschriebenen Anfragen helfen nur den n-Grammen; bei logreg und knn sinkt die Genauigkeit leicht.
  Ohne Bootstrap ist offen, ob diese kleinen Unterschiede gesichert sind.
- Die Zahlen sind nicht mit den Tabellen von PC 1 und PC 2 vergleichbar (anderer Test, anderes Training).
- Dauer: Vektoren 59 s für 2.348 Texte; ngramm 7 bis 15 min je Datensatz (drei gleichzeitig), logreg unter 20 s, knn unter 10 s.
- `guenstig_lauf.py` schreibt keine Metriken; `metriken-v5-{ngramm,logreg,knn}-*.json` sind mit denselben Formeln wie in
  `mehrkopf_lauf.py` nachgerechnet, ohne Zeiten.

## Trainingsläufe (24./25.12.2026)

Genauigkeit / Makro-F1 auf denselben 710 Testfällen; Lesen = ein Text im Mittel mit 1 und mit 8 Threads.

| Modell | Daten | Kette | Handlung | Mittel | Mittel WLO | Training | Lesen 1 / 8 Threads | Größe |
|---|---|---|---|---|---|---|---|---|
| gbert-base | alt | 0,345 / 0,232 | 0,351 / 0,325 | 0,564 / 0,392 | 0,572 / 0,335 | 13 min | 300 / 105 ms | 440 MB |
| gbert-base | ablaeufe | 0,469 / 0,331 | 0,435 / 0,416 | 0,617 / 0,460 | 0,619 / 0,404 | 36 min | 307 / 106 ms | 440 MB |
| gbert-base | alle | 0,518 / 0,357 | 0,427 / 0,413 | 0,635 / 0,481 | 0,630 / 0,423 | 41 min | 279 / 98 ms | 440 MB |
| **geistbert-base** | alle | **0,537 / 0,371** | 0,445 / 0,392 | **0,644 / 0,494** | **0,643 / 0,442** | 41 min | 302 / 114 ms | 504 MB |
| gelectra-large | alle | 0,449 / 0,304 | 0,393 / 0,348 | 0,613 / 0,455 | 0,612 / 0,414 | 149 min | 1.296 / 410 ms | 1.339 MB |
| mmbert-small | alle | 0,456 / 0,319 | 0,376 / 0,366 | 0,600 / 0,445 | 0,602 / 0,389 | 30 min | 206 / 77 ms | 562 MB |
| moz-de-en | alle | 0,456 / 0,262 | 0,353 / 0,271 | 0,583 / 0,385 | 0,604 / 0,364 | 19 min | 101 / 40 ms | 124 MB |

Nicht gelaufen: gbert-large (nach Epoche 1 unterbrochen, Zwischenstand liegt lokal) und mmbert-base. Beide werden stattdessen auf dem
GPU-Rechner mit den neuen Daten trainiert; mit dieser Tabelle sind sie dann nicht direkt vergleichbar.

- GeistBERT liegt vorn, gbert-base knapp dahinter. Der Abstand (0,9 Punkte im Mittel) ist bei nur einem Startwert je Lauf nicht gesichert.
- Alle trainierten Modelle liegen vor den günstigen Verfahren (bestes Mittel dort 0,530 / 0,351).
- Mehr Daten helfen gbert-base deutlich: Mittel +7 Punkte Genauigkeit gegenüber `alt`. Gleiche Epochenzahl heißt dabei auch mehr Trainingsschritte.
- Der Trainingsverlust am Ende zeigt ungleiche Reife: 6,7 moz-de-en (fiel noch), 4,5 gelectra-large, 4,0 GeistBERT, 1,6 gbert-base,
  0,6 mmbert-small. Mit mehr Epochen könnten die ersten drei zulegen; die Einstellungen blieben wie festgelegt.
- gelectra-large wurde nach Epoche 4 unterbrochen und vom Zwischenstand fortgesetzt.
- Nicht mit den Tabellen von PC 1 und PC 2 vergleichbar (anderer Test, anderes Training).

# PC 5: Beschriftungsprobe mit Haiku und Sonnet (24.12.2026)

Auftrag: `AUFTRAG-PC-5.md`, Abschnitte 1 und 2. Merkmale, Kurzanfrage, Kette und FMT-Elemente in einem Aufruf je zehn Fälle,
über `claude -p` ohne Werkzeuge. Texte und Antworten liegen nur lokal.

**Umfang und Abweichungen**
- Sonnet 5.6: 88 von 90 geplanten Fällen gültig (38 Abläufe, 50 WLO-Pläne), 2 ungültig (2 %).
- Haiku 5.5: nur 47 von 200 (28 Abläufe, 19 WLO-Pläne). Haiku denkt trotz `--effort low` rund 5.000 Tokens je Fall, damit
  war der Rahmen von 700.000 Tokens verbraucht (644.725). `MAX_THINKING_TOKENS=0`, eine neuere Programmversion und die Bitte um
  zügiges Arbeiten änderten daran nichts.
- Sonnet hat 443.450 Tokens verbraucht und damit den Rahmen von 400.000 überschritten: Das Skript hält erst nach den laufenden
  Stapeln an, drei liefen parallel. Für die Portion `--grenze` entsprechend niedriger setzen.
- Die ersten 15 Haiku-Fälle entstanden ohne den Zusatz zum zügigen Arbeiten, alle übrigen mit ihm.
- Haiku nannte die beste Kette meist nicht in `kette_ok`; das Skript ergänzt sie jetzt selbst. Phase, Lernhandlung, Hilfe und Kette
  haben ein festes Vokabular in der Anweisung statt Kandidaten je Stelle. Eine abgelaufene Anmeldung hält den Lauf jetzt an.
- Phasen: Funktion, Organisation oder Alternative. Ob ein Schritt „haupt“ oder „teil“ ist, wird nicht neu beurteilt. Für Ansätze gibt es
  nur zwei bis drei Kandidaten, für WLO-Methoden stammen sie nur aus dem Textteil des Methodenmodells.

**Merkmale: Anteil gleich / Kappa**

| Feld | Haiku – Sonnet früher (47) | Haiku – Sonnet neu (37) | Sonnet neu – früher (88) |
|---|---|---|---|
| ausgangspunkt | 0,766 / 0,70 | 0,865 / 0,83 | 0,864 / 0,83 |
| arbeitsgegenstand | 0,723 / 0,69 | 0,892 / 0,88 | 0,784 / 0,76 |
| hauptarbeitsform | 0,723 / 0,68 | 0,865 / 0,84 | 0,795 / 0,77 |
| stundenprodukt | 0,809 / 0,75 | 0,757 / 0,68 | 0,852 / 0,81 |
| stundenfunktion | 0,915 / 0,77 | 0,865 / 0,70 | 0,943 / 0,84 |
| sozialform | 0,809 / 0,76 | 0,838 / 0,79 | 0,841 / 0,80 |
| vorlauf | 1,000 / – | 1,000 / – | 1,000 / – |
| zielart | 0,745 / 0,69 | 0,757 / 0,71 | 0,898 / 0,88 |
| handlung | 0,702 / 0,68 | 0,622 / 0,59 | 0,807 / 0,79 |
| kette | 0,574 / 0,56 | 0,514 / 0,49 | 0,739 / 0,73 |
| Mittel | 0,777 | 0,797 | 0,852 |
| Kette in `kette_ok` der anderen | 0,702 | 0,757 | 0,943 |

Auf denselben 37 Fällen stimmt Sonnet mit sich selbst zu 0,841 überein. „vorlauf“ hatte in allen Fällen denselben Wert.

**Kette auf WLO-Plänen gegen `ketten-gold.jsonl`**

| Modell | Fälle | beste | beste oder auch_gut |
|---|---|---|---|
| Haiku | 19 | 0,579 | 0,684 |
| Sonnet neu, dieselben Fälle | 19 | 0,579 | 0,842 |
| Sonnet neu | 50 | 0,740 | 0,920 |
| Sonnet früher | 50 | 0,660 | 0,840 |

19 Fälle sind wenig: Der Abstand zwischen den Modellen beträgt dort drei Pläne.

**Elemente auf gemeinsamen Stellen**

| Art | Stellen | gleiche Wahl | Haiku 0/1 | Sonnet 0/1 | beide 0/1 |
|---|---|---|---|---|---|
| kette | 37 | 0,49 | 0 | 0 | 0 |
| phase | 230 | 0,77 | 2 | 2 | 1 |
| methode | 147 | 0,67 | 10 | 38 | 10 |
| ansatz | 117 | 0,50 | 35 | 83 | 35 |
| lernhandlung | 74 | 0,66 | 0 | 12 | 0 |
| hilfe | 48 | 0,73 | 4 | 8 | 4 |

**Passung 0 / 1 / 2 / 3 in Prozent, alle Stellen**

| Art | Haiku | Sonnet |
|---|---|---|
| kette | 0 / 0 / 32 / 68 | 0 / 0 / 69 / 31 |
| phase | 0 / 1 / 26 / 73 | 0 / 1 / 42 / 56 |
| methode | 1 / 5 / 34 / 60 | 12 / 12 / 44 / 32 |
| ansatz | 13 / 18 / 42 / 26 | 57 / 13 / 18 / 11 |
| lernhandlung | 1 / 0 / 54 / 45 | 0 / 19 / 58 / 23 |
| hilfe | 1 / 7 / 43 / 48 | 4 / 18 / 44 / 34 |

Je 15 Stellen mit Passung 0 oder 1 gelesen (Urteil der auswertenden Sitzung, nicht fachlich geprüft): Die niedrige Bewertung ist bei
beiden Modellen in allen 15 berechtigt. Haiku nennt in 3 davon trotzdem ein Element, das nicht passt. Was Haiku übersieht, zeigt
diese Stichprobe nicht: Sonnet meldet bei Methoden und Ansätzen deutlich mehr schwache Stellen. Viele „Ansatz“-Stellen sind
Lernziele, Materialangaben oder Sicherheitsregeln, also gar kein Ansatz; ein Teil der 57 % ist deshalb keine Lücke im Katalog.

**Kurzanfragen:** Zehn Paare gelesen. Bei Sonnet stehen Sozialform und Stelle im Lernweg fast immer erkennbar im Text. Bei Haiku fehlt in
mindestens vier von zehn eines davon (etwa Stationen oder arbeitsteilige Gruppen vergeben, aber nicht erwähnt).

**Tokens je Fall** (Mittel; Abläufe sind etwa dreimal so lang wie WLO-Pläne)

| | Haiku 5.5 | Sonnet 5.6 |
|---|---|---|
| Anweisung je Aufruf, meist aus dem Cache | rund 9.900 | rund 7.400 |
| Text und Stellen je Fall | rund 2.700 | rund 2.800 |
| Ausgabe je Fall | 5.625 | 945 |
| davon Denken | 5.009 | 377 |
| Dauer je Stapel von zehn | rund 200 s | rund 52 s |

Der Grundaufwand von Claude Code liegt bei höchstens 980 Tokens je Aufruf (mit Haiku gemessen) und steckt in der ersten Zeile. Der Verbrauch der
früheren Sonnet-Beschriftung wurde nicht ermittelt.

**Hochrechnung nur für Abläufe** (nach Textlänge umgerechnet, grob; Listenpreise der API vom 24.12.2026, über das Abo fällt
stattdessen Kontingent an)

| | je Ablauf | 2.000 | 34.689 |
|---|---|---|---|
| Sonnet, Tokens | rund 6.600 | 13 Mio. | 230 Mio. |
| Sonnet, API-Preis | 0,023 $ | rund 46 $ | rund 800 $ |
| Haiku, Tokens | rund 12.400 | 25 Mio. | 430 Mio. |
| Haiku, API-Preis | 0,004 $ | rund 8 $ | rund 145 $ |

Über die Stapelschnittstelle der API kostet es die Hälfte. Dauer mit sechs parallelen Aufrufen, ohne Kontingentpausen und mit
längeren Abläufen als in der Probe: Sonnet etwa 45 bis 60 Minuten für 2.000.

**Lernkurve n-Gramme** (490 bisherige Fälle plus Anteil der 1.148 neuen, Seed 42, Test unverändert; Genauigkeit / Makro-F1 im Mittel)

| Anteil neu | Trainingsfälle | alle 710 | nur WLO |
|---|---|---|---|
| 0 % | 490 | 0,425 / 0,241 | – |
| 25 % | 777 | 0,482 / 0,290 | 0,500 / 0,272 |
| 50 % | 1.064 | 0,507 / 0,328 | 0,521 / 0,290 |
| 75 % | 1.351 | 0,522 / 0,350 | 0,536 / 0,308 |
| 100 % | 1.638 | 0,530 / 0,351 | 0,541 / – |

**Empfehlung:** Sonnet für die Portion. Es trifft die Kette auf den gemeinsamen WLO-Plänen öfter, schreibt brauchbarere Kurzanfragen und
verbraucht über das Abo etwa halb so viele Tokens. Haiku wäre nur über die API billiger. „Ansatz“-Stellen vorher aussieben oder
„kein Ansatz“ als eigene Antwort zulassen.

## Portion 1 mit Sonnet (24.12.2026)

Auswahl: 2.000 Abläufe als feste, gemischte Liste (1.600 gezielt nach 87 seltenen Werten, 400 zufällig), davon die ersten 700 (560 + 140)
beschriftet. Quelle ist nur der Trainingsteil der Abläufe, schon beschriftete sind ausgeschlossen. Für 12 der 87 seltenen Werte fand das
n-Gramm-Modell keine Kandidaten.

- **Gültig: 635 von 700** (508 gezielt, 127 zufällig). Beim Erreichen der Tokengrenze blieben 65 offen.
- **Tokens: 4.652.690** einschließlich Prüfstapel (Rahmen 5 Mio.), 7.300 je gültigem Ablauf. Vom großen Lauf (4.568.941 Tokens): 61 % neue Eingabe,
  17 % Cache, 22 % Ausgabe (davon 44 % Denken).
- **Dauer: 20 Minuten** mit fünf parallelen Aufrufen, im Mittel 75 s je Stapel von zehn.
- **125 ungültige Antworten** wurden verworfen oder wiederholt, deutlich mehr als in der Probe. 89 davon waren harmlose Formfehler (Name
  mitgeschrieben, Element trotz Passung 0). Das Skript bereinigt sie jetzt selbst, das spart bei der nächsten Portion Wiederholungen.
- Bei 363 von 508 gezielt gewählten Abläufen (71 %) vergab Sonnet den Wert, nach dem gesucht wurde.

**Passung in Prozent, nur die 127 zufällig gewählten Abläufe (unverzerrt)**

| Art | Stellen | 0 | 1 | 2 | 3 | kein Ansatz |
|---|---|---|---|---|---|---|
| kette | 127 | 0 | 1,6 | 55,1 | 43,3 | – |
| phase | 852 | 0 | 1,1 | 35,7 | 63,3 | – |
| methode | 449 | 7,3 | 15,4 | 53,7 | 23,6 | – |
| ansatz | 685 | 15,9 | 7,4 | 16,5 | 8,0 | 52,1 |
| lernhandlung | 416 | 0,5 | 12,3 | 60,1 | 27,2 | – |
| hilfe | 219 | 5,5 | 12,3 | 41,1 | 41,1 | – |

Bewertet sind vor allem Stellen, die automatisch nicht sicher zugeordnet waren; für alle Stellen fielen die Werte besser aus. Das Sieb
nahm vorab 11 % der Ansatz-Stellen heraus. Es ist an derselben Probe eingestellt und geprüft: Von 45 gesiebten Stellen hatte Sonnet
dort 8 doch ein passendes Element gegeben.

**Kontrolle der automatischen Zuordnung ab 0,8 (jeder zehnte Ablauf): gleiche Wahl wie Sonnet**

| phase | methode | ansatz | hilfe | lernhandlung |
|---|---|---|---|---|
| 167 von 190 (88 %) | 94 von 106 (89 %) | 49 von 52 (94 %) | 108 von 118 (92 %) | 74 von 133 (56 %) |

Die automatischen Lernhandlungen sollten deshalb nicht ungeprüft übernommen werden, auch nicht ab 0,8.

**Seltene Werte vorher und nachher** (Trainingsfälle; vorher 1.638)

- Unter 100 Fällen: vorher 87 Werte, 26 davon haben jetzt mindestens 100.
- Unter 30 Fällen: vorher 22, jetzt 12.
- Stark gewachsen: Streitfrage 73 auf 133, Urteilsbildung 57 auf 111, Sprechen 55 auf 104, Aushandeln 54 auf 95, Begründen 23 auf 46,
  Abgleich mit Einzelprüfung 18 auf 43.
- Ohne jeden neuen Fall: Selbstlernphase, Einführungsstunde, Arbeiten anderer, Peer-Review, Projektlernen, Flipped Classroom, Auftakt,
  Recherche, Übersetzen, Rückmeldung geben, Entscheiden, Diagnose und Nachsteuerung. Solche Fälle liefern die Abläufe kaum; sie müssen
  eigens geschrieben werden.

Schwache Stellen nach Themen: `schwache-stellen.md`.

## Neue Skala: Passung und Lücke getrennt (24.12.2026)

**Anlass:** Mit der alten Skala (0 bis 3) schlugen 94 % der 127 zufälligen Abläufe an (mindestens eine Stelle mit Passung 0 oder 1; mindestens
zwei: 75 %, drei: 53 %). Nur Passung 0: 72, 34 und 12 %. Bei allen 635: 95, 80, 59 % und 70, 35, 14 %. Eine Schwelle war damit nicht möglich.

**Neu:** Passung 0 bis 10 (wie gut das Element trifft) und, nur bei Passung bis 4, Lücke 0 bis 10 (ob dort ein eigenes, wiederverwendbares
Element fehlt). „Keine Lücke“ ist in der Anweisung der Normalfall. Kandidatennamen stehen je Stapel nur einmal, Stellen als knappe Zeilen.

**Erprobung:** 60 der 127 zufälligen Abläufe, 40 davon zweimal (geplant waren 20). Rund 530.000 Tokens. Die Grenzen standen vorher fest.

| Bedingung | Grenze | Ergebnis |
|---|---|---|
| (a) Werte streuen | nicht auf einem Wert | Passung streut über 0 bis 10; **Lücke ballt sich auf 0, 3 und 6** |
| (b) Anschlag je Ablauf an einer Schwelle | höchstens etwa 20 % | Lücke ab 6: 20 % (ab 3: 70 %, ab 7: 3 %) |
| (c) über der Schwelle berechtigt | 80 % von 30 | 17 von 19 (89 %): 13 echte Lücken, 4 mit fehlendem Kandidaten. **Es gab nur 19 Stellen** |
| (d) unter der Schwelle übersehen | höchstens 20 % von 30 | 4 von 30 (13 %) |
| (e) doppelte Bewertung gleich, gemeinsame schwache Stellen | 80 % | 49 von 54 (91 %) |
| (f) Passung 8 bis 10 berechtigt | 80 % von 30 | 28 von 30 (93 %) |
| Merkmale und Kette wie in der ersten Beschriftung | rund 0,84 | 0,877 |

**Einschränkungen**

- **(e) klingt besser, als es ist.** Die meisten Stellen liegen beide Male unter der Schwelle. Von 14 Stellen, die mindestens einmal
  darüber lagen, taten das nur 4 beide Male. Eine einzelne Meldung ist deshalb kein Beleg für eine Lücke; auszuwerten sind Themen, die in vielen
  Abläufen wiederkehren.
- **Die Lücke ist praktisch dreistufig.** Fast alle Werte sind 0, 3 oder 6, also die Anker der Anweisung. Eine feinere Schwelle als „ab 6“
  gibt es kaum.
- Die Stichproben hat eine KI gelesen, ohne die Werte vorher zu sehen (die letzten 7 Stellen über der Schwelle mit Werten). Vier Urteile
  („Kandidat fehlte“) stützen sich auf den Abgleich mit dem Katalog.

**Verbrauch der 635 Abläufe mit der alten Eingabe**

- Je gültigem Ablauf 7.195 Tokens im großen Lauf: neue Eingabe (Cache-Schreiben) 4.376, Cache-Lesen 1.224, Ausgabe 1.595, davon Denken 702.
- Eingabe 6.924 Zeichen je Ablauf: Ablauftext 28 %, Stellentexte 37 %, Kandidaten 20 % (Methoden 12, Ansätze 8), Form und Nummern 16 %.
- 25,1 Stellen je Ablauf; 4,0 Kandidaten je Methoden-Stelle, 2,0 je Ansatz-Stelle. 69 % der Kandidatenzeichen standen im selben Stapel mehrfach,
  über alle Abläufe 99 % (239 verschiedene Kandidaten).
- Ausgabe 1.410 Zeichen je Ablauf: Elemente 42 %, Merkmale und Ketten 23 %, Kurzanfrage 23 %, Stichwörter 7 %, Rest 5 %.
- Der Anteil verworfener Antworten ist nicht getrennt erfasst; der Lauf brauchte 75 Aufrufe, für 700 Abläufe wären 70 nötig gewesen.
- Mit der neuen Eingabe kostet ein Ablauf rund 5.600 Tokens (erste 140 des großen Laufs).

## Alle Abläufe beschriftet (24./25.12.2026)

- **Alle 34.689 Abläufe gültig.** Ein Ablauf (`B4-01467`) scheiterte im Lauf und gelang einzeln beim ersten Versuch. 843.487 Stellen; je
  Portion waren 1,1 bis 2,0 % davon ungültig und sind nicht auswertbar.
- Katalogstand der Kandidaten: Commit `071b49f8`. Ergebnisse liegen nur lokal, mit einer zweiten, per Prüfsumme verglichenen Kopie.
- Rund 182 Mio. Tokens über das Abo, 5.200 bis 5.500 je Ablauf. Das Wochenkontingent stieg von 23 auf 65 %.

| Abläufe | Anzahl | Lücke ab 6 | ab 7 | ab 8 |
|---|---|---|---|---|
| alle | 34.689 | 28,7 % | 7,7 % | 3,8 % |
| zufällig gewählt | 33.089 | 28,2 % | 7,5 % | 3,6 % |
| gezielt nach seltenen Merkmalen | 1.600 | 38,6 % | 11,9 % | 6,9 % |

Lücke ab 6 nach Stufe (alle Abläufe): Elementar 45 %, Erwachsenenbildung 34 %, Primar 28 %, Sek I 25 %, Berufsbildung 24 %, Sek II 23 %, Hochschule 20 %.

- **Die Schwelle „ab 6“ trennt schwächer als in der Probe** (dort 20 %). Sie trifft aber überwiegend berechtigte Stellen: in Stichproben
  aus drei Portionen rund 65 von 80 (KI-Urteil). Für eine strenge Auswahl eignet sich „ab 7“.
- Portion 18 (689 Abläufe) lag mit 35,1 % knapp über der Haltegrenze von 35 %. Sie enthält mehr Elementar- und Erwachsenenabläufe; die Stichprobe
  war unauffällig. Der Lauf war damit ohnehin zu Ende.
- Auswertung der Lücken: `luecken-gesamt.md`.

## Trainingspaket für den GPU-Rechner (25.12.2026)

Gebaut nach `AUFTRAG-GPU.md`, liegt nur lokal (`daten.jsonl` 16,0 MB, `texte.jsonl` 10,8 MB). **Noch nicht trainiert.**

- 28.510 Trainingsfälle: 27.826 Abläufe, 194 eigens geschriebene Anfragen, 490 bisherige Fälle. Vorher waren es 1.638.
- Geprüft: Test unverändert 710 Fälle mit gleichen Etiketten, kein Ablauf aus Test- oder Validierungsteil, kein gleicher Text in Training und
  Test, jeder Ablauf einmal. `gpu_pruefen.py` beanstandet hier nur die fehlende Grafikkarte und den Plattenplatz.
- Leer, weil nicht eindeutig zuzuordnen: Fachbereich 6.462, Bildungsstufe und Planungsprofil je 4.395 (vor allem Elementarbereich).
- Werte unter 30 Trainingsfällen: Kette 15 → 2 (Recherche 18, Auftakt 26), Handlung 9 → 1 (Übersetzen 21), Stundenfunktion 1 → 0.

**Neuere Ketten:** Vier neuere Ketten (Anwendung–Sicherung–Transfer 3.018, Abgleich mit Einzelprüfung 1.432, Sicherung vor Anwendung 931,
Diagnose und Nachsteuerung 64) haben zusammen 5.445 Trainingsfälle, also 19 %. Im Test kommen sie weder als beste noch als erlaubte Kette vor.
Liest das Modell eine davon, zählt das im Test immer als Fehler, auch wenn es fachlich stimmt. Die Kettenwerte fallen dadurch zu niedrig aus.
Darum liest jeder Lauf zusätzlich die 6.863 beschrifteten Abläufe außerhalb des Trainings (`AUFTRAG-GPU.md`, zweite Messung).

- Im Paket liegen dafür `texte-zurueckgehalten.jsonl` und `daten-zurueckgehalten.jsonl`: 3.441 Abläufe aus dem Test-, 3.422 aus dem Validierungsteil.
- Geprüft: kein gleicher Text und kein gleicher Ablauf im Training, auch kein gleicher Text im Test mit 710 Fällen; jeder vorkommende Wert hat
  Trainingsfälle. Die vier neueren Ketten kommen dort 1.349-mal vor (20 %).
- `LIESMICH.md` im Paket nennt Zeilenzahlen und SHA-256 jeder Datei.

## Nachbeschriftung und Trainingspaket (25.12.2026)

Die Einträge vom 25.12.2026 (29 Methoden, 8 Ansätze, `act.predict`, `angebot-unter-drei`) kamen in den Beschriftungen noch nicht vor. Nachgefragt
wurden nur die Stellen, die sie betreffen (`scripts/kettenfix/vergleich/nachbeschriften.py`). Texte und Ergebnisse liegen nur lokal, die
ursprünglichen Beschriftungen sind unverändert.

| Art | Fragen | nichts passt oder ungültig | Passung unter 6 | altes Element bleibt | übernommen |
|---|---|---|---|---|---|
| Methode | 7.922 | 5.103 | 768 | 0 | 2.051 |
| Ansatz | 5.016 | 3.481 | 495 | 0 | 1.040 |
| Lernhandlung (Vermuten) | 9.630 | 417 | 2.143 | 1.477 | 5.593 |
| Kette (unter drei) | 1.367 | 0 | – | 68 | 1.299 |
| Haupthandlung | 878 | 0 | – | 869 | 9 |

- 24.813 Fragen in 621 Paketen, alle beantwortet, 3 Stellen ungültig. 6,56 Mio. Tokens (264 je Frage), 47 Minuten. Das Wochenkontingent stand danach bei 10 %.
- 8.729 Abläufe haben mindestens einen neuen Wert. Schwelle: Methode, Ansatz und Lernhandlung ab Passung 6 und nur, wenn besser als das alte Element.
  In der Probe waren ab Passung 6 11 von 12 Übernahmen richtig, darunter 2 von 6.
- Methoden: `anfangs-abschlussritual` 360, `loesungsschema` 275, `handlungsbegleitendes-sprechen` 143, `sinneserkundung` 142, `nachsteuern-lernstand` 131,
  `korrektives-feedback` 121, `position-vorher-nachher` 116, `loesung-selbst-pruefen` 94, `begruenden-nach-schema` 72, `hoeren-und-handeln` 70,
  `stoerungssuche` 70, `informationsluecke` 63, `bewegungslied-geschichte` 58, `arbeitsplan-freigabe` 53, `pantomime-ratespiel` 49,
  `global-selektiv-lesen` 43, `schaetzen-nachmessen` 33, `saetze-bauen` 32, `strukturierte-uebergabe` 30, `gefuehlskarten` 26, `menschenmodell` 21,
  `lernende-erstellen-aufgaben` 18, `alltagsprotokoll` 9, `zeitstrahl` 8, `bibliolog` 6, `comic-fotostory` 5, `karten-auswerten` 3.
  Nie übernommen: `persona`, `virtuelle-ortserkundung`.
- Ansätze: multiperspektivisch 286, prozess-vor-produkt 228, diskriminierungssensibel 150, kommunikativ-sprache 147, ethisch-religioes 105,
  gesundheitsbildung 74, minimale-hilfe 48, bilingualer-sachfachunterricht 2.

**Güte (KI-Urteil, Antwort beim Lesen sichtbar)**

| Stichprobe | richtig | strittig | falsch |
|---|---|---|---|
| alle 9 übernommenen Haupthandlungen | 4 | 4 | 1 |
| 31 zufällige übrige Übernahmen | 27 | 4 | 0 |
| je 10 weitere der vier häufigsten Methoden und Ansätze | 34 | 6 | 0 |

- `loesungsschema` ist am weitesten gefasst (3 von 10 strittig): auch feste Gesprächsfolgen und Leitfragen fallen darunter.
- Bei der Haupthandlung ist `act.predict` am unsichersten; dort gilt keine Schwelle.

**Trainingspaket** (Ordner `training-paket-2026-12-25`, nur lokal; der Name bleibt beim Kopieren). **Noch nicht trainiert.**

- 30.538 Trainingsfälle: 27.826 Abläufe, 2.028 WLO-Fälle, 194 eigens geschriebene Anfragen, 490 bisherige. Vorher 28.510. Test 710, zurückgehalten 6.863.
- Geprüft: Etiketten und Texte des Tests per Prüfsumme gleich wie vorher; kein gleicher Text und keine gleiche Herkunft zwischen Training und Test
  oder zurückgehaltenen Abläufen; keine der 470 WLO-Testkennungen im Training; kein Wert außerhalb des Vokabulars. Die Trainingstexte haben höchstens
  140 Tokens (Grenze 384). `gpu_pruefen.py` beanstandet hier nur Grafikkarte und Plattenplatz.
- Werte unter 30 Trainingsfällen, vorher → nachher: Kette 3 → 0 (`angebot-unter-drei` 0 → 1.060, `auftakt` 26 → 32, `recherche` 18 → 86),
  Handlung 2 → 2 (`act.predict` 0 → 13, `act.translate` 21 → 22), alle anderen Köpfe 0 → 0. „Vorher“ zählt auch Werte ohne Trainingsfall.
- Leer, vorher → nachher: Stundenprodukt 0 → 654, Sozialform 0 → 573, Handlung 0 → 535, Stundenfunktion 0 → 375, Zielart 0 → 251, Hauptarbeitsform 0 → 245,
  Arbeitsgegenstand 0 → 220, Ausgangspunkt 0 → 202, Vorlauf 0 → 11 (WLO-Fälle, bei denen zwei Lesungen nicht übereinstimmten).

**Einschränkungen**

- `act.predict` hat als Haupthandlung nur 13 Trainingsfälle, davon 9 aus den Abläufen und 4 aus WLO, und keinen unter den zurückgehaltenen Abläufen.
  Ob das Modell es lesen lernt, ist fraglich und in der zweiten Messung nicht messbar.
- `angebot-unter-drei` kommt im Test mit 710 Fällen nicht vor und zählt dort immer als Fehler, wie die vier neueren Ketten. Bei den zurückgehaltenen
  Abläufen kommt es 240-mal vor.

## Training auf zwei Grafikkarten (25.12.2026)

Zwölf Läufe mit dem Paket vom 25.12.2026 auf zwei RTX 5060 Ti, drei Epochen, vorher festgelegt. Alle Angaben zur Wiederholung (Prüfsummen, Fassungen,
Modell-Hashes, Aufrufe) und alle Abstände mit 95-%-Bereich stehen in `nachweis-training-2026-12-25.json`. „voll“ hat die drei Probeköpfe, „voll10“ nicht.
Kettenwahl der App in % mit 95-%-Bereich (Bootstrap über Fälle), 470 echte WLO-Fälle, 234 geschriebene, zusammen 704 Fälle mit passender Kette:

| Lauf | Minuten | echt | geschrieben | gesamt |
|---|---|---|---|---|
| `v5-gbert-large-voll-s13` | 31 | 74,5 (70,4 bis 78,5) | 64,5 (58,1 bis 70,5) | 71,2 (67,8 bis 74,4) |
| `v5-gbert-large-voll-s42` | 35 | 75,3 (71,3 bis 79,4) | 62,4 (56,0 bis 68,4) | 71,0 (67,6 bis 74,4) |
| `v5-geistbert-base-voll-s42` | 18 | 75,1 (71,1 bis 78,9) | 62,0 (55,6 bis 68,4) | 70,7 (67,3 bis 74,0) |
| `v5-geistbert-base-voll-s7` | 23 | 75,3 (71,3 bis 79,2) | 61,5 (55,1 bis 68,0) | 70,7 (67,3 bis 74,2) |
| `v5-geistbert-base-voll-s13` | 22 | 76,0 (71,9 bis 79,8) | 60,3 (53,9 bis 66,7) | 70,7 (67,3 bis 74,2) |
| `v5-gbert-large-voll-s7` | 34 | 75,1 (71,3 bis 78,9) | 61,1 (54,7 bis 67,5) | 70,5 (67,2 bis 73,9) |
| `v5-gbert-base-voll10-s42` | 17 | 74,0 (69,8 bis 77,9) | 62,8 (56,4 bis 68,8) | 70,3 (66,9 bis 73,7) |
| `v5-gbert-large-voll10-s42` | 32 | 74,3 (70,2 bis 78,3) | 61,1 (54,7 bis 67,1) | 69,9 (66,5 bis 73,3) |
| `v5-gbert-base-voll-s13` | 18 | 73,0 (68,9 bis 77,0) | 60,7 (54,3 bis 66,7) | 68,9 (65,5 bis 72,3) |
| `v5-gbert-base-voll-s7` | 18 | 70,6 (66,4 bis 74,9) | 64,5 (58,1 bis 70,5) | 68,6 (65,2 bis 71,9) |
| `v5-gbert-base-voll-s42` | 19 | 70,8 (66,8 bis 74,9) | 63,7 (57,3 bis 69,7) | 68,5 (65,1 bis 71,9) |
| `v5-mmbert-base-voll-s42` | 32 | 71,9 (67,9 bis 76,0) | 61,5 (55,1 bis 67,5) | 68,5 (64,9 bis 71,7) |
| ohne Stundenleser | – | 66,6 (62,3 bis 70,8) | 33,3 (27,4 bis 39,7) | 55,5 (51,9 bis 59,2) |
| bisheriges gbert-large | – | 72,5 (68,7 bis 76,6) | 59,4 (53,0 bis 65,8) | 68,2 (64,8 bis 71,6) |

- Neu gegen bisheriges gbert-large, drei Seeds: +2,7 Punkte gesamt (−0,6 bis +6,1). Alle Seeds liegen vorn, gesichert ist der Abstand nicht.
- GeistBERT gegen gbert-large, drei Seeds: echt +0,5 (−2,1 bis +3,0), gesamt −0,1 (−2,1 bis +1,8), geschrieben −1,4 (−4,6 bis +1,7). Nach der Regel
  „leichter“ (Marge 3 Punkte) nicht entscheidbar, weil die Grenze bei den geschriebenen Fällen überschritten ist.
- GeistBERT gegen gbert-base: echt +4,0 (+1,5 bis +6,5). mmBERT-base liegt mit einem Seed etwa bei gbert-base.
- GeistBERT bekam die Seeds 7 und 13 erst, nachdem es mit Seed 42 vorn lag. So stand es vorher in `AUFTRAG-GPU.md`; mmBERT-base hat nur einen Seed.
- Alle Vergleiche nutzen denselben Testsatz, die Bereiche sind nicht für mehrfaches Vergleichen korrigiert.

**Verkleinern** (Seed 42, ONNX, Xeon E5-2698B v3 ohne VNNI, ein Text je Anfrage)

| Fassung | MB | ms, 1 Thread | ms, 4 Threads | Werte wie fp32 in % | echt | gesamt |
|---|---|---|---|---|---|---|
| gbert-large fp32 | 1340 | 820 | 247 | 100,0 | 74,7 | 70,5 |
| gbert-large int8 | 337 | 730 | 217 | 81,9 | 72,1 | 67,9 |
| gbert-large int8-kanal-rr | 435 | 738 | 218 | 83,39 | 74,0 | 69,3 |
| gbert-large q8-block | 472 | 1670 | 544 | 99,48 | 74,7 | 71,0 |
| gbert-large fp16 | 670 | 846 | 268 | 99,96 | 74,7 | 70,6 |
| geistbert-base fp32 | 502 | 206 | 68 | 100,0 | 75,1 | 70,7 |
| geistbert-base int8 | 126 | 190 | 61 | 85,86 | 68,9 | 65,1 |
| geistbert-base int8-kanal-rr | 248 | 192 | 61 | 91,23 | 72,8 | 69,5 |
| geistbert-base q8-block | 258 | 446 | 147 | 99,56 | 74,9 | 70,6 |
| geistbert-base fp16 | 251 | 216 | 74 | 99,96 | 75,1 | 70,7 |

fp16 halbiert die Datei ohne messbaren Verlust. Einfaches int8 kostet GeistBERT 5,7 Punkte und bringt auf dieser CPU kaum Tempo; auf CPUs mit VNNI kann
beides anders ausfallen.

## Sechs weitere Merkmale für alle Abläufe (25.12.2026)

Alle 34.689 Kurzanfragen haben zusätzlich Lernzielniveau, Weltbezug, Repräsentation, Vorwissen, Ansatz und Anleitungsgrad. Gelesen wurde nur
die Kurzanfrage, nicht der Ablauf. Unklare Fälle bleiben leer. Trainingspaket und Training sind unverändert; die Merkmale sind **noch nicht trainiert**.
Texte und Ergebnisse liegen nicht im Repo.

- Sonnet 5.6, Aufwand niedrig, 20 Anfragen je Aufruf. 1.734 Aufrufe, 16,96 Mio. Tokens (489 je Anfrage), drei Stunden. Alle Antworten formal gültig,
  einzelne nach Wiederholung.
- Auswahl aus 16 Merkmalen, die an 200 zufälligen Abläufen erprobt wurden (Seed 42).

| Merkmal | mit Wert | genannt / erschlossen | zwei Lesungen gleich | Kappa | Gesamtlauf gegen Lesung 1 / 2 |
|---|---|---|---|---|---|
| Vorwissen | 36,1 % | 11.059 / 1.450 | 97 % | 0,94 | 99 / 98 % |
| Anleitungsgrad | 98,8 % | 6.690 / 27.594 | 95 % | 0,87 | 95 / 92 % |
| Weltbezug | 100,0 % | 3.217 / 31.471 | 91 % | 0,85 | 85 / 82 % |
| Lernzielniveau | 98,6 % | 16.308 / 17.896 | 88 % | 0,84 | 86 / 87 % |
| Repräsentation | 99,8 % | 5.543 / 29.075 | 87 % | 0,81 | 87 / 84 % |
| Ansatz | 66,3 % | 6.897 / 16.091 | 81 % | 0,77 | 79 / 82 % |

Übereinstimmung: genau gleicher Wert bei 100 Anfragen, die vor dem Gesamtlauf mit denselben Definitionen zweimal gelesen wurden.

**Verteilung** (Anteil an allen Abläufen, bei Listen mehrfach)

- Lernzielniveau: anwenden 34,0 %, bewerten 25,3, verstehen 15,6, erschaffen 12,8, analysieren 9,5, erinnern 1,4
- Weltbezug: gegenstand 86,5 %, gesellschaft 19,6, andere 14,5, selbst 13,7
- Repräsentation: symbolisch 89,2 %, enaktiv 33,7, ikonisch 26,5
- Vorwissen: mittel 24,4 %, gering 9,2, hoch 2,4
- Ansatz: forschend 21,9 %, instruktion 12,3, kooperativ 11,0, spiel-simulation 10,1, kreativ 6,4, diskurs 5,1, uebung 3,1, offen 1,4,
  diagnose-feedback 1,4, reflexion 0,8, digital-ki 0,8, visualisierung 0,3
- Anleitungsgrad: geleitet 74,7 %, explizit 22,8, offen 1,4

**Einschränkungen**

- Beide Lesungen stammen vom selben Modell. Die Übereinstimmung zeigt, wie stabil es liest, nicht, ob es richtig liest. Von Menschen geprüft ist nichts.
  Beim Durchsehen von 40 zufälligen Anfragen (KI-Urteil, Antwort sichtbar) waren etwa 5 von 240 Angaben strittig.
- Die Kurzanfragen hat Sonnet zum fertigen Ablauf geschrieben, im selben Aufruf wie Kette und Stundenmerkmale. Zusammenhänge zwischen Merkmal und
  Kette können deshalb zu stark aussehen und belegen keine Ursache.
- Ansatz ist am unsichersten. Seltene Werte (`offen` beim Anleitungsgrad, `visualisierung`) reichen für Einzelaussagen kaum aus.

**SHA-256:** Eingabe `20fd2fb6b18cc86f745bb08631db8ae61e9c25e3642f85633ff2c3d535580b72`, Ergebnis
`1db66641800a5cbb905f460f150f310a0a702d5385ca8cff282135c8de0b495e`, Auftrag `a71fb5e45123925054fe45bc3c61066bef50b7cb086ee73cf1cc7010fcbfd5b6`.

**Übrige Fälle des Trainingspakets**

Mit demselben Auftrag gelesen: 2.712 Trainingsfälle ohne Ablauf (2.028 WLO, 194 eigens geschriebene, 490 bisherige) einmal, die 710 Testfälle zweimal
unabhängig. 4.132 Lesungen, 2,00 Mio. Tokens, alle Antworten formal gültig. Übereinstimmung der Testlesungen (470 WLO, 240 geschrieben), „mit Wert“ nach Lesung 1:

| Merkmal | WLO gleich | Kappa | mit Wert | geschrieben gleich | Kappa | mit Wert | Training mit Wert |
|---|---|---|---|---|---|---|---|
| Vorwissen | 95,1 % | 0,91 | 46,4 % | 94,2 % | 0,84 | 20,8 % | 24,4 % |
| Anleitungsgrad | 92,6 % | 0,58 | 94,5 % | 91,7 % | 0,76 | 95,4 % | 91,2 % |
| Weltbezug | 80,9 % | 0,76 | 100,0 % | 76,2 % | 0,69 | 100,0 % | 100,0 % |
| Lernzielniveau | 90,2 % | 0,87 | 98,9 % | 86,2 % | 0,83 | 95,0 % | 94,7 % |
| Repräsentation | 88,9 % | 0,83 | 99,8 % | 95,8 % | 0,93 | 99,6 % | 96,8 % |
| Ansatz | 82,3 % | 0,72 | 39,6 % | 88,3 % | 0,87 | 70,4 % | 71,8 % |

- Beim Anleitungsgrad sind 91 % der WLO-Testfälle „geleitet“. Trotz hoher Übereinstimmung ist Kappa dort nur 0,58; aussagekräftig ist nur eine
  Auswertung je Klasse.
- Vorwissen „hoch“ und Anleitungsgrad „offen“ kommen in den WLO-Testfällen fast nicht vor (0,2 und 0,4 %).
- Das Fach stammt ohne Modell aus WLO-Metadaten, Falldateien oder Schreibvorgaben. Den 430 geschriebenen Fällen `s-…` fehlt es.

**Auftrag im Wortlaut**

```text
Du liest kurze Anfragen, mit denen Lehrkräfte eine Unterrichtsstunde beschreiben, und trägst sechs Merkmale ein. Jeder Text steht für sich. Trage nur ein, was dieser Text hergibt, und rate nicht. Fehlt eine Angabe, ist null richtig.

Je Merkmal ein Paar [Wert, Grundlage]. Grundlage 2: Der Text nennt es ausdrücklich (auch mit anderen Worten). Grundlage 1: nicht genannt, folgt aber eindeutig aus dem Beschriebenen. Sonst null statt des Paars.
Merkmale mit „Liste“ tragen als Wert eine Liste von Kennungen, die übrigen genau eine Kennung.

lernzielniveau (eine Kennung): höchste Stufe, die die Lernenden in dieser Stunde erreichen sollen
  erinnern: wissen, wiedererkennen, benennen
  verstehen: erklären, zusammenfassen, vergleichen, einordnen
  anwenden: ein Verfahren ausführen, eine Regel auf Aufgaben oder Situationen anwenden, eine Fertigkeit üben
  analysieren: in Bestandteile zerlegen, Zusammenhänge, Fehler oder Ursachen aus Material erschließen
  bewerten: nach Kriterien prüfen, abwägen, begründet urteilen oder entscheiden
  erschaffen: etwas Eigenes entwerfen, verfassen oder gestalten, das nicht durch eine Vorlage feststeht
weltbezug (Liste): worauf sich die Lernhandlung richtet
  gegenstand: Sache, Material, Fachinhalt
  selbst: eigene Person, eigener Körper, eigene Gefühle, eigenes Lernen
  andere: Umgang mit bestimmten Menschen (Kundschaft, Pflege, Gespräch, Mitgefühl). Nicht schon wegen Partner- oder Gruppenarbeit.
  gesellschaft: Politik, Recht, Umwelt, Kultur oder Wirtschaft als gemeinsame Angelegenheit
repraesentation (Liste): Formen, in denen die Lernenden wesentlich arbeiten
  enaktiv: handelnd am Gegenstand oder mit dem Körper
  ikonisch: mit Bild, Grafik, Modell, Zeichnung, Video
  symbolisch: mit Sprache, Schrift, Formeln
vorwissen (eine Kennung): was die Gruppe zum Gegenstand schon mitbringt. Es zählt nur eine Aussage über die Lernenden. „Neu“, „neues Thema“, „neu einführen“ allein sagt nur, dass die Stunde einführt: dann null. Bildungsstufe, Alter und Lehrjahr allein: null.
  gering: Der Text sagt, dass die Gruppe keine oder kaum Vorkenntnisse hat (Einsteiger, Anfänger, ohne Vorkenntnisse, nur in Grundzügen bekannt).
  mittel: Der Text nennt Grundlagen, die die Gruppe schon kennt oder kann und auf denen die Stunde aufbaut, auch wenn das eigentliche Thema neu ist.
  hoch: Die Gruppe ist fortgeschritten oder beherrscht das Thema selbst schon; die Stunde vertieft, übt weiter oder prüft es.
ansatz (Liste, höchstens zwei): didaktischer Ansatz, der den größten Teil der Stunde prägt. Frage bei jedem Wert: Würde die Stunde ohne ihn ganz anders ablaufen? Prägt keiner deutlich: null.
  instruktion: Die Lehrkraft erklärt oder macht vor, danach üben die Lernenden es angeleitet nach. Ein „kurzer Input“ vor einer langen anderen Arbeit reicht nicht.
  kooperativ: Die Gruppe braucht einander: verschiedene Teilaufgaben oder Rollen, die zusammengeführt werden, Expertengruppen, gegenseitiges Lehren. Bloße Partner- oder Gruppenarbeit am selben Auftrag reicht nicht.
  forschend: Die Lernenden finden etwas selbst heraus, das ihnen vorher nicht gesagt wird: Versuch, Vermutung prüfen, Untersuchung, offenes Problem oder Fall lösen. Eine eben erklärte Regel auf einen Fall anwenden reicht nicht.
  offen: Freiarbeit, Stationen, Projekt, Werkstatt, freie Wahl von Aufgabe oder Weg
  diskurs: Debatte, Diskussion, Argumentieren, Perspektiven gegeneinander abwägen im Gespräch
  kreativ: eigene Ideen finden, frei gestalten
  visualisierung: Arbeit an Texten mit Lesestrategien, Begriffsnetze, Schaubilder erstellen
  uebung: Wiederholen, Festigen, Abrufen von schon Bekanntem
  diagnose-feedback: Lernstand feststellen, Rückmeldung geben und danach überarbeiten als Kern
  reflexion: das eigene Lernen, Handeln oder Erleben auswerten als Kern
  spiel-simulation: Rollenspiel, Gesprächssimulation, Planspiel, Lernspiel, Figurenspiel
  digital-ki: Lernen mit digitalen Werkzeugen oder KI als Kern
anleitung (eine Kennung): Woher kommt der Kerninhalt der Stunde? Entscheide nach dem Teil mit der meisten Zeit.
  explizit: Die Lehrkraft (oder ein vorgegebenes Schema) gibt Inhalt oder Vorgehen vollständig vor: erklären, vormachen, Regel nennen, erzählen, dann nachmachen oder anwenden.
  geleitet: Die Lernenden erarbeiten Inhalt oder Lösung selbst, aber mit vorgegebenem Material, Leitfragen, Fall, Versuch, Kriterien oder Arbeitsschritten.
  offen: Die Lernenden bestimmen Frage, Weg oder Ergebnis weitgehend selbst, ohne inhaltliche Vorgaben.
  null nur, wenn der Text nicht erkennen lässt, was Lehrkraft und Lernende tun.

Antworte nur mit einer JSON-Liste, ein Objekt je TEXT, alle sechs Merkmale, ohne Erklärung:
[{"fall": "X-1", "m": {"lernzielniveau": ["anwenden", 1], "weltbezug": [["gegenstand"], 1], "repraesentation": [["symbolisch"], 1], "vorwissen": null, "ansatz": [["forschend"], 1], "anleitung": ["geleitet", 1]}}]
```

## Weitere Merkmale fürs endgültige Modell (25.12.2026)

`merkmale_ergaenzen.py` ergänzt das Paket um Fach, Lernzielniveau, Weltbezug, Repräsentation, Vorwissen, Ansatz und Anleitungsgrad.

- Weltbezug, Repräsentation und Ansatz haben mehrere Werte je Fall.
- Vorwissen nennen 36 % der Anfragen. „keine-angabe“ ist deshalb ein eigener Wert, sonst würde das Modell immer ein Vorwissen behaupten. Beim Ansatz
  (66 % mit Wert) heißt die leere Liste „keiner“.
- Fächer mit weniger als 30 Trainingsfällen und Fächer ohne OEH-Zuordnung (berufliche Bildung, Erwachsenenbildung) heißen „anderes-fach“.
- Bei doppelt gelesenen Testfällen zählt ein Merkmal nur, wenn beide Lesungen gleich sind.

- Das Fach ist ein Merkmal mit mehreren Werten, weil WLO-Einträge oft mehrere Fächer nennen. Nennt die Quelle keines, fehlt das Etikett.

## Endgültiges Modell: GeistBERT mit 20 Merkmalen (25.12.2026)

Vorher festgelegt: GeistBERT-base, Seeds 42, 7 und 13, 3 Epochen, Lernrate 3e-5 (Köpfe 2e-3), Batch 16, 384 Tokens, ausgeliefert wird Seed 42.
30.538 Trainingsfälle: 27.826 synthetische Abläufe, 2.028 WLO, 684 geschriebene. Test: 710 Fälle, dazu 6.863 zurückgehaltene Abläufe. Metriken,
Vorhersagen und Nachweis: `metriken-…-final-s*.json`, `vorhersagen-v5-geistbert-base-final-s*.jsonl`, `nachweis-training-final-2026-12-25.json`.

**Passende Kette in %** (WLO / geschrieben / alle)

| Seed | 20 Merkmale | 13 Merkmale |
|---|---|---|
| 42 | 75,7 / 62,0 / 71,2 | 75,1 / 62,0 / 70,7 |
| 7 | 75,5 / 64,1 / 71,7 | 75,3 / 61,5 / 70,7 |
| 13 | 73,6 / 65,0 / 70,7 | 76,0 / 60,3 / 70,7 |
| Mittel | 75,0 / 63,7 / 71,2 | 75,5 / 61,3 / 70,7 |

- Die sieben neuen Köpfe schaden der Kettenwahl nicht (Regel „leichter“, Marge 3, drei Seeds): WLO −0,5 (−2,4 bis +1,4), geschrieben +2,4
  (−0,4 bis +5,4), alle +0,5 (−1,1 bis +2,1). Gegen das bisherige gbert-large alle +3,0 (−0,2 bis +6,3), knapp nicht gesichert.
- Gesichert schlechter auf WLO: Bildungsstufe −7,9 Punkte, Sozialform −4,8, Ausgangspunkt und Stundenfunktion je −1,7, Planungsprofil −1,6.
  Gesichert besser: Hauptarbeitsform +2,6. Warum, ist nicht untersucht.
- Neue Merkmale auf WLO (Seed 42, exakte Treffer; in Klammern der häufigste Trainingswert): Vorwissen 93,3 (53,0), Repräsentation 79,0 (38,8),
  Weltbezug 77,6 (42,4), Lernzielniveau 77,0 (14,0), Ansatz 75,4 (64,9), Anleitung 96,2 (96,9), Fach 27,9 (1,4). Außer beim Fach zählen nur
  Fälle mit zwei gleichen Lesungen; schwierige fehlen, die Werte sind eher zu günstig. Vollständige Tabelle: `modellkarte-geistbert.md`.
- Export Seed 42: fp32 503 MB, fp16 251 MB, 69 und 75 ms bei 4 Threads. Der Leser im Server weicht bei 27 (fp32) und 28 (fp16) von 14.200 Werten vom
  Training ab, fp16 von fp32 bei 5. int8 wurde für dieses Modell nicht gemessen und wird nicht ausgeliefert.

**Zielart vorgegeben, übrige Merkmale aus dem Leser.** Bisher las der Server gar nicht, sobald Zielart oder Kette vorgegeben waren. Gemessen mit den
Vorhersagen von `v5-geistbert-base-voll-s42` und der richtigen Zielart als Vorgabe (704 Fälle): nicht lesen 70,5 %, lesen 74,0 %, Abstand +3,6
(−0,1 bis +7,2); WLO +1,3 (−3,0 bis +5,7), geschrieben +8,1 (+0,9 bis +15,0). Seitdem liest der Server auch dann, nur nicht bei vorgegebener Kette.

## Kettenwahl: Gewichtstabelle und Leser zusammen (25.12.2026)

Der Leser schätzt neben den Stundenmerkmalen auch die Kette selbst (Kopf `kette`). Bisher nutzte die App nur die Merkmale. Gemessen mit den
Vorhersagen `v5-geistbert-base-voll-s*` (13 Merkmale, Seeds 42, 7, 13), 704 Testfälle, Tabellen je Gruppe ohne die geprüften Fälle.

**Vergleich ohne App** (Mittel der drei Seeds, passende Kette in %, WLO / geschrieben / alle)

| Weg | Ergebnis |
|---|---|
| Regeln und Mustererkennung, ohne Leser | 66,6 / 33,3 / 55,5 |
| nur Kettenkopf von GeistBERT | 76,6 / 74,1 / 75,7 |
| Tabelle mit gelesenen Merkmalen | 77,8 / 64,4 / 73,3 |
| **Tabelle × Kettenkopf, gleiche Gewichte** | **80,6 / 75,5 / 78,9** |
| dazu Stimme der Regeln (0,5 / 1) | 80,4 / 76,1 / 78,9 und 80,9 / 76,2 / 79,3 |
| dazu n-Gramm-Modell (0,5) | 80,9 / 75,5 / 79,1 |
| Tabelle mit Wahrscheinlichkeiten statt festen Werten | 80,9 / 76,5 / 79,5 |

Die Mischung ist gesichert besser als der Kettenkopf allein (+3,1; +1,3 bis +5,0). Regeln, n-Gramme und weiche Werte bringen darüber hinaus nichts
Gesichertes (höchstens +0,6; 0,0 bis +1,2) und bleiben deshalb weg.

**In der App** gemessen kam die Mischung auf 79,5 / 74,2 / 77,7 (bisher 75,5 / 61,3 / 70,7), mit den drei 20-Merkmale-Modellen auf 79,7 / 73,6 / 77,7
(bisher 75,0 / 63,7 / 71,2). In jedem der sechs Läufe gesichert besser.

**Entscheidung (Jan, 25.12.2026): nicht übernommen.** Die Zuordnung soll möglichst über die Merkmale laufen, damit sie erklärbar bleibt. Der
Kettenkopf nennt eine Kette, aber keinen Grund. Er läuft nur zur Kontrolle mit und wird in der App als abweichende Schätzung angezeigt.

## Kettenwahl nur über Merkmale, mit Wahrscheinlichkeiten (25.12.2026)

Die Gewichtstabelle rechnet jetzt mit allen gelesenen Werten je Merkmal, gewichtet mit ihrer Wahrscheinlichkeit, statt nur mit dem stärksten Wert ab
0,5. Unsicher Gelesenes wiegt damit weniger. Die Gewichte selbst sind unverändert. In der App, `v5-geistbert-base-voll-s*`:

| Seed | bisher (WLO / geschrieben / alle) | mit Wahrscheinlichkeiten | Abstand alle |
|---|---|---|---|
| 42 | 75,1 / 62,0 / 70,7 | 76,6 / 65,8 / 73,0 | +2,3 (+0,4 bis +4,1) |
| 7 | 75,3 / 61,5 / 70,7 | 76,6 / 65,0 / 72,7 | +2,0 (0,0 bis +4,0) |
| 13 | 76,0 / 60,3 / 70,7 | 78,1 / 68,4 / 74,9 | +4,1 (+2,3 bis +6,1) |
| Mittel | 75,5 / 61,3 / 70,7 | 77,1 / 66,4 / 73,5 | |

Auf WLO allein ist der Vorsprung in zwei der drei Läufe nicht gesichert.

**Was das Erkennen der Merkmale begrenzt** (außerhalb der App, dieselben 704 Fälle)

- Die Merkmalsetiketten der Testfälle sind reine Haiku-Lesungen. Mit ihnen statt der GeistBERT-Lesung trifft die Tabelle 78,3 %. Dieselbe
  Lesart steckt auch in den Trainingsfällen der Tabelle, das begünstigt Haiku.
- An 127 Fällen mit Fable-Lesung, gleicher Wert in % (Haiku–Fable / GeistBERT–Haiku / GeistBERT–Fable, Seed 42): Ausgangspunkt 85 / 76 / 81,
  Arbeitsgegenstand 76 / 77 / 67, Hauptarbeitsform 69 / 56 / 66, Stundenprodukt 66 / 53 / 74, Stundenfunktion 94 / 84 / 87, Sozialform 72 / 57 / 54.
- n-Gramme, logistische Regression auf Vektoren und nächste Nachbarn (Trainingsdaten „alle“) als Zusatz ändern die Merkmale um höchstens rund zwei
  Punkte in beide Richtungen; stark gewichtet schaden sie.
- Feste Textregeln gibt es nur für Zielart und Lernhandlung. Wo sie etwas lesen, liegen sie unter GeistBERT: Zielart WLO 53 gegen 60 %, geschrieben
  35 gegen 63 %; Lernhandlung 41 gegen 51 % und 42 gegen 59 %.

**Was die Gewichtung begrenzt** (außerhalb der App; Mittel der drei Seeds, WLO / geschrieben / alle)

| Tabelle, jeweils mit Wahrscheinlichkeiten | Ergebnis | gegen heutige Gewichte mit festen Werten |
|---|---|---|
| heutige Gewichte | 78,0 / 67,9 / 74,7 | +1,8 (+0,8 bis +3,1) |
| dazu 34.689 Abläufe und 2.028 WLO-Fälle (Gold-Fälle 20fach, WLO 3fach) | 77,4 / 72,1 / 75,6 | +2,8 (+0,8 bis +5,0) |
| dazu sechs Merkmalspaare | 77,4 / 72,8 / 75,9 | +3,0 (+0,9 bis +5,2) |

Weitere Merkmale zur zweiten Zeile, als Etikett gesetzt: Ansatz +1,2 (−0,1 bis +2,6), Lernzielniveau +1,1 (0,0 bis +2,2), alle sechs +1,5 (−0,3 bis
+3,3); Weltbezug, Repräsentation, Vorwissen und Anleitungsgrad einzeln nichts. Alle Varianten wurden am selben Testsatz verglichen; übernommen
sind bisher nur die Wahrscheinlichkeiten.

## Unabhängiger Maßstab: zwei Sonnet-Lesungen des Testsatzes (25.12.2026)

Sonnet 5.6 hat alle 710 Testfälle zweimal unabhängig gelesen und je Wert die Grundlage angegeben (2 = im Text genannt, 1 = erschlossen, 0 = nur
vermutet). Auftrag: `../llm/neun-merkmale-grundlage-AUFTRAG.md`, Werte: `../llm/neun-merkmale-sonnet-zweifach.jsonl` (SHA-256 f93b6cc6…), 1,12 Mio. Tokens.
Die Kette stand nicht im Auftrag, Merkmale und Gold-Kette sind also getrennt entstanden. Nachrechnen: `scripts/kettenfix/vergleich/merkmale_messen.py`.

Beide Lesungen gleich in % (WLO / geschrieben): Vorlauf 99,8 / 100, Stundenfunktion 95,1 / 94,6, Stundenprodukt 92,3 / 90,8, Ausgangspunkt 92,1 / 92,5,
Hauptarbeitsform 90,6 / 96,7, Zielart 90,2 / 92,5, Arbeitsgegenstand 88,1 / 93,8, Lernhandlung 85,1 / 88,3, Sozialform 83,6 / 89,2.

**GeistBERT (13 Merkmale, drei Seeds) gegen den gemeinsamen Wert, in % (Fälle), WLO**

| Merkmal | alle | im Text genannt | erschlossen | nur vermutet |
|---|---|---|---|---|
| Zielart | 79 (424) | 98 (130) | 73 (265) | 48 (29) |
| Ausgangspunkt | 82 (433) | 95 (201) | 71 (212) | 57 (20) |
| Arbeitsgegenstand | 76 (414) | 94 (103) | 72 (276) | 59 (35) |
| Hauptarbeitsform | 69 (426) | 94 (65) | 68 (271) | 56 (90) |
| Vorlauf | 98 (469) | 91 (45) | 99 (416) | 100 (8) |
| Stundenfunktion | 87 (447) | 89 (87) | 88 (333) | 70 (27) |
| Stundenprodukt | 78 (434) | 87 (61) | 81 (264) | 65 (109) |
| Lernhandlung | 62 (400) | 82 (119) | 57 (229) | 39 (52) |
| Sozialform | 42 (393) | 76 (42) | 52 (94) | 33 (257) |

Was im Text steht, liest GeistBERT auf WLO-Plänen meist richtig. Schwach ist es, wo erschlossen werden muss. Die Sozialform nennt der Text in 68 % der
WLO-Fälle gar nicht. Geschriebene Fälle: genannt 62 (Stundenfunktion) bis 94 % (Zielart).

**Passende Kette nur aus Merkmalen in %** (WLO / geschrieben / alle, außerhalb der App)

| Merkmale gelesen von | heutige Tabelle | dazu 34.689 Abläufe und 2.028 WLO-Fälle |
|---|---|---|
| Haiku | 78,5 / 77,4 / 78,1 | 76,8 / 77,4 / 77,0 |
| Sonnet, beide Lesungen | 80,0 / 72,6 / 77,6 | 78,7 / 81,2 / 79,5 |
| GeistBERT, mit Wahrscheinlichkeiten | 77,6 / 67,9 / 74,4 | 77,2 / 72,1 / 75,5 |

Allein über Merkmale sind also rund 80 % erreichbar, etwa so viel wie mit der nicht erklärbaren Mischung. Rund vier Punkte davon fehlen beim Lesen.

**Welche Merkmale tragen die Kette?** 2.027 WLO-Fälle mit Sonnet-Etiketten, fünffach geprüft, ohne Testfälle; passende Kette mit allen neun 93,9 %.

| Merkmal weggelassen | Punkte | Merkmal zusätzlich | Punkte |
|---|---|---|---|
| Arbeitsgegenstand | −3,2 ± 0,9 | Bildungsstufe | +0,5 ± 0,6 |
| Hauptarbeitsform | −3,2 ± 0,9 | Planungsprofil | +0,5 ± 0,6 |
| Zielart | −2,6 ± 1,0 | Fachbereich | +0,3 ± 0,7 |
| Sozialform | −1,1 ± 0,8 | Weltbezug | +0,2 ± 0,5 |
| Ausgangspunkt | −0,8 ± 0,7 | Vorwissen | 0,0 ± 0,4 |
| Stundenfunktion | −0,6 ± 0,5 | Anleitungsgrad | −0,1 ± 0,4 |
| Lernhandlung | −0,6 ± 0,7 | Ansatz | −0,2 ± 0,7 |
| Stundenprodukt | −0,1 ± 0,5 | Lernzielniveau | −0,4 ± 0,5 |
| Vorlauf | 0,0 ± 0,3 | Repräsentation | −0,5 ± 0,6 |

Auf 3.000 synthetischen Abläufen zählen dieselben Merkmale am meisten (Zielart −3,7, Arbeitsgegenstand −1,6, Hauptarbeitsform −1,5); alle sechs
Zusatzmerkmale zusammen bringen +0,8 ± 0,9. Die 93,9 % sind zu günstig: Sonnet hat Merkmale und Kette dort im selben Aufruf vergeben.

## Gewichtstabelle mit annotierten Abläufen neu gelernt (26.12.2026)

**Anlass.** Die bisherige Tabelle stammt aus 1.192 blind beurteilten Gold-Fällen und kennt 33 der 38 Ketten. Anwendung/Sicherung/Transfer, Abgleich
und Einzelprüfung, Diagnose/Nachsteuerung, Sicherung vor Anwendung und das Angebot für Kinder unter drei konnte sie nie wählen. Genau dort lagen im
Nachbildungstest die meisten Verwechslungen.

**Daten.** 1.192 Gold-Fälle (Merkmale von Haiku), 2.027 WLO-Stunden und 27.872 synthetische Abläufe (beide von Sonnet 5.6), nur die neun Merkmale. Nicht
gelernt: 3.422 Abläufe zur Auswahl und die 3.395 Prüffälle des Nachbildungstests. Dateien ohne Texte, nicht im Repo: `ablaeufe-stellen.jsonl` (sha256
05c55ad9…), `wlo-stellen.jsonl` (ddd6d128…). Rechenweg: `scripts/kettenmodell/trainiere_werte.py --ablaeufe=<Ordner> --ohne-faelle=<Liste>`.

**Auswahl von Gewicht je Quelle und Regularisierung** (passende Kette in %, 20 Einstellungen, alle ohne Testsatz; hier die wichtigsten)

| Gewicht Gold / WLO / Ablauf, C | Abläufe, GeistBERT (3 Seeds) | 399 WLO-Fälle, GeistBERT | 488 Gold-Fälle, Haiku, fünffach geprüft | Mittel |
|---|---|---|---|---|
| nur Gold, 1 (bisher) | 72,2 | 73,4 | 88,5 | 78,0 |
| 20 / 3 / 1, C 1 | 90,4 | 86,7 | 83,2 | 86,8 |
| 20 / 10 / 1, C 1 | 90,3 | 87,5 | 83,6 | 87,1 |
| 20 / 3 / 0,3, C 0,1 | 89,4 | 86,2 | 86,1 | 87,2 |
| **50 / 10 / 0,3, C 0,1** | 88,6 | 88,0 | 87,1 | **87,9** |
| 200 / 10 / 1, C 0,1 | 88,5 | 87,0 | 83,8 | 86,4 |

„Nur Gold“ lernt hier ohne die Testfälle; die ausgelieferte alte Tabelle kannte sie und trifft auf den Abläufen 77,9 %.

**Testsatz im ganzen App-Weg** (704 Fälle, GeistBERT mit 20 Merkmalen, Tabellen ohne die geprüfte Gruppe gelernt, einmal gemessen)

| Seed | bisher (WLO / geschrieben / alle) | neu | Abstand alle |
|---|---|---|---|
| 42 (Einsatzmodell) | 79,1 / 65,8 / 74,7 | 79,6 / 73,5 / 77,6 | +2,8 (+0,7 bis +5,0) |
| 7 | 77,9 / 65,4 / 73,7 | 78,5 / 71,4 / 76,1 | +2,4 (+0,3 bis +4,5) |
| 13 | 78,3 / 67,9 / 74,9 | 77,4 / 71,4 / 75,4 | +0,6 (−1,6 bis +2,7) |
| Mittel | 78,4 / 66,4 / 74,4 | 78,5 / 72,1 / 76,4 | |

Bei zwei von drei Seeds ist der Vorsprung gesichert. Er kommt aus den geschriebenen Fällen mit seltenen Ketten; bei WLO bleibt es gleich. Mit
Merkmalen eines LLM (außerhalb der App): Haiku 78,3 → 78,4, zwei Sonnet-Lesungen 77,3 → 79,3 (−0,4 bis +4,3).

**Zurückgehaltene Abläufe je Bildungsstufe** (3.422, GeistBERT, 3 Seeds, ausgelieferte Tabellen, außerhalb der App; Elementarbereich und Hochschule waren
im Nachbildungstest die schwächsten Stufen)

| Teil | bisher | neu |
|---|---|---|
| B1 (Elementarbereich) | 82,9 | 90,0 |
| B2 | 83,3 | 90,7 |
| B3 | 78,4 | 87,7 |
| B4 | 77,7 | 83,9 |
| B5 | 80,9 | 90,9 |
| B6 | 84,7 | 90,0 |
| B7 (Hochschule) | 56,2 | 84,2 |
| alle | 77,9 | 88,3 |

Diese Werte sind zu günstig: Anfrage, Merkmale und Kette der Abläufe stammen aus demselben Aufruf, und die Auswahl der Einstellung nutzte sie mit.
Der Teil `test` bleibt für den Schlussvergleich.

**Kurze Zeit.** Unter 25 Minuten achtete die Methodenwahl nicht auf die Mindestdauer der späteren Schritte. Ein Plan für 20 Minuten wurde so 23 bis 25
Minuten lang und verworfen, die App schlug nur eine einzelne Phase vor. Ein zweiter Versuch hält diese Zeit jetzt frei. Für eine Kita-Anfrage ergeben
bei 15 Minuten 13 statt 6 der 38 Ketten einen ganzen Ablauf, bei 20 Minuten 24 statt 18; bei 10 Minuten weiter keine.

## Sieben Merkmalskandidaten: keiner hilft nachweisbar (26.12.2026)

**Frage.** Haiku findet direkt aus dem Text in 88,1 % der 470 WLO-Testfälle eine passende Kette, die Gewichtstabelle mit Haikus Merkmalen in rund 79 %.
Fehlt ein Merkmal? Geprüft wurden Reihenfolge (erklären, Aufgabe oder erkunden zuerst), Sicherung, Zusammenarbeit, Problemstruktur, Beurteilung,
Entscheidungsrecht und Anlass (`llm/merkmalskandidaten-AUFTRAG.md`).

**Daten.** Sonnet 5.6, Aufwand niedrig, eine Lesung je Fall, 2.028 WLO-Stunden und 490 Gold-Fälle, keine Testfälle. Dazu die Kette der WLO-Stunden in
einem eigenen Aufruf, weil Merkmale und Kette bisher aus derselben Antwort stammten. Dateien ohne Texte, nicht im Repo: `merkmalskandidaten.jsonl`
(sha256 b9b4ca1a…), `kette-getrennt.jsonl` (301a2432…). Rechenweg: `scripts/kettenfix/vergleich/merkmalskandidaten.py`.

**Getrennte Kettenlesung.** In 82,7 % dieselbe Kette (Kappa 0,81), in 94,3 % eine, die schon als passend galt. Eine neue Beschriftung aller Ketten ist damit
nicht nötig. Die Tabelle trifft an den getrennt gelesenen Ketten 90,6 % statt 93,9 %.

| Zusätzlich | WLO (2.027) | Gold ohne Test (488) | Weggelassen | WLO (2.027) |
|---|---|---|---|---|
| Reihenfolge | −0,1 (−0,6 bis +0,4) | +0,1 (−0,9 bis +1,2) | Arbeitsgegenstand | −2,5 (−3,3 bis −1,7) |
| Sicherung | +0,1 (−0,1 bis +0,4) | 0,0 (−0,4 bis +0,4) | Hauptarbeitsform | −2,3 (−3,1 bis −1,4) |
| Zusammenarbeit | +0,2 (−0,3 bis +0,6) | +0,7 (−0,1 bis +1,6) | Zielart | −1,1 (−1,9 bis −0,4) |
| Problemstruktur | +0,1 (−0,3 bis +0,6) | −0,4 (−1,6 bis +0,8) | Sozialform | −1,0 (−1,7 bis −0,3) |
| Beurteilung | +0,2 (0,0 bis +0,4) | 0,0 (−0,4 bis +0,4) | Lernhandlung | −0,3 (−0,9 bis +0,3) |
| Entscheidungsrecht | +0,2 (−0,2 bis +0,5) | −1,0 (−2,0 bis −0,1) | Ausgangspunkt | −0,1 (−0,7 bis +0,5) |
| Anlass | +0,2 (−0,2 bis +0,5) | −0,4 (−1,6 bis +0,8) | Vorlauf | +0,1 (−0,1 bis +0,3) |
| alle sieben | +0,6 (−0,1 bis +1,3) | −0,3 (−1,8 bis +1,2) | Stundenprodukt, Stundenfunktion | je +0,3 (−0,1 bis +0,8) |

**Folgerung.** Die Kette hängt vor allem an Arbeitsgegenstand, Hauptarbeitsform, Zielart und Sozialform; das bestätigt sich auch an getrennt gelesenen
Ketten. Keiner der sieben Kandidaten wird aufgenommen. Zusammenarbeit liegt in beiden Gruppen im Plus, aber nicht gesichert. Sicherung und Beurteilung
stehen selten im Text (bei WLO 82,5 und 94,8 % ohne Angabe). Mehr bringt vermutlich, die vier tragenden Merkmale besser zu lesen.

**Grenzen.** Merkmale und Ketten stammen vom selben Modell und demselben Text, das kann den Nutzen neuer Merkmale verdecken. Der Abstand zu Haikus direkter
Lesung im Testsatz ist damit nicht erklärt; er kann auch daran liegen, dass die Gold-Ketten von Claude-Modellen stammen. Die Gold-Werte kommen aus einer eigenen
Rechnung mit gleichem Verfahren und Haikus Merkmalen.

## Nachtraining auf echten Texten: heutiges Modell bleibt (26.12.2026)

Das veröffentlichte Modell wurde in zwei Fassungen auf WLO- und geschriebenen Fällen weitertrainiert, einmal ohne und einmal mit künstlichen Abläufen.
Alle Einzelheiten, Auswahlregeln und Zahlen je Merkmal: `ERGEBNISSE-ECHTE-TEXTE.md`. Ausgewählt wurde ohne Testsatz; der Testsatz wurde
für diesen Vergleich zweimal gelesen.

**Passende Kette im ganzen App-Weg** (704 Testfälle, drei Seeds, neue Gewichtstabelle ohne die geprüfte Gruppe, in %)

| Fassung | WLO | geschrieben | alle | Abstand alle |
|---|---|---|---|---|
| veröffentlicht (`final`) | 78,5 | 72,1 | 76,4 | |
| nur echte und geschriebene Fälle (`einsatz`) | 79,0 | 72,4 | 76,8 | +0,4 (−0,5 bis +1,4) |
| Mischung 1:3 mit künstlichen Abläufen (`einsatz3`) | 77,9 | 72,5 | 76,1 | −0,3 (−1,3 bis +0,8) |

Ein Vorversuch schien besser (76,1 → 77,5 %, +0,4 bis +2,4). Sein Vergleichsmodell kannte 400 WLO-Fälle weniger als das veröffentlichte. Gegen das
veröffentlichte Modell bleibt davon nichts Gesichertes.

**Folgerung.** Das veröffentlichte Modell bleibt im Einsatz. Das Nachtraining liest die Sozialform auf WLO-Fällen besser, wenn Haikus Etiketten
der Maßstab sind (+6,9 oder +4,0 Punkte). Gegen Sonnets Etiketten bleibt bei der Mischung davon nichts (+0,3; −1,5 bis +2,2). Der Kettenwahl hilft es
nicht nachweisbar. Auf WLO-Fällen liegt der App-Weg mit GeistBERT (78,5 %) auf der Höhe dessen, was die gelernte Tabelle außerhalb der App mit Haikus
(76,8 %) oder Sonnets Merkmalen (78,7 %) erreicht. Beide Zahlen sind wegen der verschiedenen Wege nur grob vergleichbar. Vermutlich bringt besseres
Lesen dort allein nicht mehr viel.

Die Vorhersagen für künstliche Abläufe (rund 8 MB je Lauf) liegen nur in den Tags `archiv/messung/gpu-training-final-2026-12-25` und
`archiv/messung/echte-texte-2026-12-25` (bis 29.12.2026 Branches gleichen Namens ohne `archiv/`).

## Knappe Entscheidungen: beide Abläufe anbieten (26.12.2026)

**Frage.** Wo geht zwischen Text und Kette Vorhersagekraft verloren? Gemessen an 399 WLO-Stunden, die weder im Testsatz noch im Training der
geprüften Fassung waren (`setfit`-Lauf `dev-basis`, Seed 42), mit einer Tabelle ohne diese Fälle. Rechenweg: `scripts/kettenfix/vergleich/verlust.py`.

| Weg | passende Kette in % |
|---|---|
| GeistBERT liest die Merkmale, die Tabelle wählt | 85,2 (81,7 bis 88,5) |
| Sonnet liest die Merkmale, die Tabelle wählt | 88,7 (85,7 bis 91,7) |
| Sonnet liest die Kette direkt | 94,0 (91,5 bis 96,2) |
| GeistBERT und Tabelle, erste oder zweite Kette | 92,0 (89,2 bis 94,5) |

Die Werte liegen höher als im Testsatz, weil Merkmale, Musterketten und direkte Lesung hier alle von Sonnet stammen.

**Der Vorsprung der ersten Kette sagt, wie sicher die Wahl ist.** Knapp heißt: Die Gewichtssumme der ersten Kette liegt weniger als 1 vor der zweiten.

| Fälle | Vorsprung | Anteil | erste passt | erste oder zweite passt |
|---|---|---|---|---|
| WLO, GeistBERTs Merkmale (399) | knapp | 24 % | 63 % | 82 % |
| | klar | 76 % | 92 % | 95 % |
| geschriebene Fälle ohne Test, Haikus Merkmale (488) | knapp | 26 % | 66 % | 92 % |
| | klar | 74 % | 90 % | 96 % |

Die Grenze 1 wurde an den WLO-Fällen gewählt und an den geschriebenen bestätigt, nicht am Testsatz.

**Folge für die App.** Bei knapper Wahl nennt der Baukasten den zweiten Ablauf mit seinen Gründen und schlägt ihn auf Klick vor. API und MCP
liefern `weitereKetten` jetzt zuerst mit den nächstbesten Ketten der Tabelle, dazu `kettenWahlKnapp`. Die erste Wahl ändert sich nicht, die
gemessene Trefferquote also auch nicht. Merkmale unter der Schwelle hießen im Bereich „Warum dieser Vorschlag?“ bisher „nicht verwendet“, obwohl
ihre Wahrscheinlichkeit mitzählt; das ist berichtigt.

## Woran die Fehler liegen: Blindurteile und getrennte Merkmalslesung (26.12.2026)

Alle Fälle liegen außerhalb des Testsatzes. Auftrag, Lesungen und Kennungen: `evaluation/kettenfix/fehleranalyse/`, Rechenweg:
`scripts/kettenfix/vergleich/fehleranalyse.py`. Die Lesungen sind Teilstände (160 und 130 von je 195 Urteilen, 280 von 400 Merkmalslesungen), weil auf dem
Rechner der Arbeitsspeicher fehlte. Die Reihenfolge war gemischt, die Lücken folgen keinem Inhalt.

**Blindurteil.** Opus 5.6 beurteilte je Fall zwei Ketten, ohne die Herkunft zu kennen. Gezählt ist, ob eine Kette in jeder Lesung mindestens vertretbar war.

| Gruppe | Fälle | direkt gelesene Kette vertretbar | Kette der Tabelle vertretbar |
|---|---|---|---|
| WLO, Tabelle galt als falsch | 48 | 48 | 40 |
| geschriebene Fälle, Tabelle galt als falsch | 40 | 39 | 31 |
| geschriebene Fälle, direkte Lesung galt als falsch | 13 | 13 | 13 |
| Kontrolle: zufällige Kette an Stelle der Tabelle | 27 | 27 | 4 |

In 71 von 88 Fehlerfällen ist die Kette der Tabelle also vertretbar, bei zufälligen Ketten nur in 4 von 27. Die direkt gelesene Kette gilt trotzdem meist als
besser (WLO: 69 von 77 Urteilen). Als Ausschlag nennt das Urteil dort am häufigsten ein ausdrücklich genanntes Verfahren (28 von 77), danach Ziel (11),
Produkt und Gegenstand (je 9). Von 108 doppelt beurteilten Fällen fiel die Wahl in 89 gleich aus.

**Getrennte Merkmalslesung.** Sonnets frühere Merkmale waren zusammen mit der Kette gelesen worden. Eine zweite Lesung nur der Merkmale zeigt, wie viel davon
an dieser Kopplung lag (279 Fälle, passende Kette in %):

| Weg | passende Kette |
|---|---|
| GeistBERTs Merkmale, Tabelle | 84,2 (79,9 bis 88,5) |
| Sonnets Merkmale, zusammen mit der Kette gelesen, Tabelle | 87,8 (83,9 bis 91,4) |
| Sonnets Merkmale, getrennt gelesen, Tabelle | 84,6 (79,9 bis 88,9) |
| Kette direkt gelesen | 93,9 (90,7 bis 96,4) |

Damit ist eine frühere Deutung überholt: Der Vorsprung von Sonnets Merkmalen im vorigen Abschnitt stammt nicht nachweisbar aus besserem Lesen. Mit
getrennt gelesenen Merkmalen ist Sonnet nicht nachweisbar besser als GeistBERT (+0,4 Punkte, −5,0 bis 5,7). Rund neun Punkte (4,7 bis 14,0) gehen
verloren, weil die neun Merkmale und die Tabelle nicht alles tragen, was im Text steht. Einschränkung: Musterketten und direkte Lesung stammen beide von Sonnet, das kann
diesen Abstand vergrößern.

**Genannt, erschlossen oder geraten.** Anteil der Fälle und Übereinstimmung von GeistBERT mit der getrennten Lesung, je in %:

| Merkmal | genannt | erschlossen | nicht genannt | gleich, wenn genannt | wenn erschlossen | wenn nicht genannt |
|---|---|---|---|---|---|---|
| Ausgangspunkt | 56 | 41 | 3 | 94 | 69 | 38 |
| Arbeitsgegenstand | 55 | 40 | 5 | 93 | 65 | 23 |
| Hauptarbeitsform | 49 | 47 | 4 | 92 | 69 | 27 |
| Produkt | 32 | 48 | 20 | 93 | 66 | 66 |
| Stundenfunktion | 35 | 53 | 11 | 88 | 85 | 88 |
| Sozialform | 53 | 27 | 19 | 95 | 76 | 41 |
| Vorlauf | 10 | 87 | 3 | 100 | 100 | 100 |
| Zielart | 43 | 52 | 5 | 95 | 70 | 27 |
| Lernhandlung | 41 | 52 | 7 | 79 | 59 | 25 |

**Nicht genannte Sozialform.** Lässt man sie weg, ändert sich die Kettenwahl nicht nachweisbar (+0,7 Punkte, 0,0 bis 1,8). Die einfache Wortsuche taugt nicht als Erkennung:
In 90 von 149 Fällen mit ausdrücklich genannter Sozialform findet sie nichts. Eine eigene Regel gibt es deshalb nicht; unsichere Werte zählen weiter
anteilig und stehen in der App als unsicher. Lässt man alle nicht genannten Merkmale weg, passt die Kette öfter (+2,9 Punkte, 0,7 bis 5,4). Das ist ein
Hinweis aus mehreren Vergleichen, kein gesicherter Befund, und GeistBERTs Wahrscheinlichkeit ersetzt die Angabe nicht: Merkmale unter einer
Schwelle von 0,4 bis 0,8 wegzulassen, brachte an 399 Fällen nichts oder schadete (−0,5 bis −4,8).

**Ein zehntes Merkmal „genanntes Verfahren“?** Naheliegend nach den Urteilen, aber nicht lohnend: In 15 Fällen, in denen die Tabelle mit GeistBERTs Merkmalen
falsch lag und ein Urteil das genannte Verfahren anführt, trifft sie mit Sonnets getrennt gelesenen neun Merkmalen 11-mal. Das Verfahren steht also meist
schon in Hauptarbeitsform und Arbeitsgegenstand, GeistBERT las es dort nur anders. Mehr als die übrigen 4 von 279 Fällen wäre kaum zu gewinnen, und Werte wie
„Experiment“ oder „Recherche“ würden vor allem die Kette umbenennen. Auch mehr Rechenaufwand in der Tabelle hilft nicht (2.027 WLO-Stunden, fünffach geprüft): alle
Merkmalspaare +0,1 (−0,5 bis 0,7), Entscheidungswald +0,5 (−0,3 bis 1,4).

## Zwei Leser zusammen: Sprachmodell und GeistBERT (26.12.2026)

**Anlass.** Beide Leser liegen einzeln gleichauf, aber bei verschiedenen Stunden falsch: Von 38 Fällen, in denen die Kette mit GeistBERTs Merkmalen falsch und direkt
gelesen richtig war, trifft Sonnets getrennte Lesung 25; umgekehrt trifft GeistBERT 23 von 36.

**Festlegung außerhalb des Testsatzes** (279 WLO-Stunden): Zählen beide je zur Hälfte, passt die Kette in 87,5 % statt 84,2 (GeistBERT) und 84,6 % (Sonnet). Die
Anteile 0,3 und 0,7 liegen gleichauf (88,2 und 87,1), übernommen wurde die Hälfte.

**Bestätigung am Testsatz**, einmal gerechnet mit diesem Verhältnis (704 Fälle, Tabellen ohne die geprüfte Gruppe, GeistBERT als Mittel aus drei Seeds, Rechenweg
`scripts/kettenfix/vergleich/zwei_leser.py`, außerhalb der App):

| Merkmale von | alle | WLO | gegen das Sprachmodell allein | gegen GeistBERT allein |
|---|---|---|---|---|
| GeistBERT | 77,3 (74,3 bis 80,0) | 79,4 | | |
| Haiku | 78,7 (75,6 bis 81,7) | 78,3 | | |
| Haiku und GeistBERT | 82,3 (79,5 bis 85,0) | 83,7 | +3,6 (1,2 bis 6,1) | +5,1 (2,9 bis 7,1) |
| Sonnet | 79,4 (76,3 bis 82,2) | 78,7 | | |
| Sonnet und GeistBERT | 81,6 (78,8 bis 84,3) | 82,7 | +2,2 (0,0 bis 4,4) | +4,4 (2,3 bis 6,5) |

Ohne Sprachmodell gibt es diesen Gewinn nicht: Drei Seeds von GeistBERT zusammen bringen +0,3 (−1,1 bis 1,7) an 399 Entwicklungsfällen, GeistBERT mit gbert-large +0,9
(−0,4 bis 2,1) am Testsatz (nur zur Erkundung).

**Folge für die App.** Nennt ein Sprachmodell Stundenmerkmale, Zielart oder Lernhandlung, zählten bisher nur dessen Werte. Jetzt zählen beide Lesungen je zur Hälfte,
über MCP (`plan_scenario`) voreingestellt, über REST mit `merkmaleAusText`, beim Übersetzen von Freitext für alles, was das Sprachmodell ergänzt hat. Was Nutzende selbst wählen, zählt
weiter allein. Die Wahl bleibt durch dieselben neun Merkmale begründet. Der Weg ohne Sprachmodell ändert sich nicht.

## Mehr oder weniger Phasen: kein nachweisbarer Einfluss auf die Kette (26.12.2026)

**Frage.** Die künstlichen Abläufe haben etwa doppelt so viele Phasen wie WLO-Stunden. Bekommen sie dadurch eine andere Kette? 108 Trainingsabläufe, je zweimal mit allen
Phasen (im Mittel 9,6) und zweimal zusammengefasst (4,2, Inhalt wörtlich gleich), Sonnet 5.6 (`fehleranalyse/phasen.jsonl`, `fehleranalyse.py phasen`).

| Verglichen | gleiche Kette in % |
|---|---|
| zweimal alle Phasen | 83,3 (75,9 bis 89,8) |
| zweimal zusammengefasst | 76,9 (68,5 bis 84,3) |
| alle Phasen gegen zusammengefasst | 78,7 (72,7 bis 84,5) |

Die Zusammenfassung ändert die Kette nicht nachweisbar öfter als eine zweite Lesung. Von 72 Abläufen, die in beiden Fassungen stabil gelesen wurden, wechseln 3 die Kette. Eine
neue Beschriftung der künstlichen Abläufe wegen der Phasenzahl ist nicht nötig. Einschränkungen: 108 Fälle, kleine Unterschiede bis etwa zehn Punkte sind nicht
ausgeschlossen; gelesen wurde die ausgewertete Fassung der Phasen, die auch deren Zweck nennt.

## Weitere Merkmale für die Kette: bei bekannten Werten ja, am Testsatz nicht gesichert (26.12.2026)

**Frage.** Tragen Merkmale außerhalb der neun zur Kettenwahl bei? Anlass waren zwei Listen mit je 50 Parametern (`evaluation/kettenfix/parameterlisten/`, Plan und
Regeln vorab in `docs/superpowers/plans/2026-12-26-parameterlisten.md`).

**Bei bekannten Werten** (2.518 Fälle, Merkmale von Sonnet, Kette getrennt von Opus 5.6 gelesen): Neun von 64 Kandidaten sind bestätigt, nämlich Ansatz, Lernprozess, Wissensart,
Kompetenzbereich, Facharbeitsweise, Strittigkeit, Diskurs, Praxisnähe und genanntes Verfahren. Zusammen 91,1 statt 87,2 % (+3,9, 2,2 bis 5,6). Keine der zehn Wechselwirkungen trägt
mehr als ihre Teile.

**Am Testsatz** (704 Fälle, zwei vorher festgelegte Fassungen, je einmal gemessen, Unterschied zur ausgelieferten Tabelle):

| Fassung | GeistBERT | Haiku und GeistBERT | Sonnet und GeistBERT |
|---|---|---|---|
| 1: Tabelle neu mit Opus' Ketten, dazu Ansatz | −1,5 (−3,0 bis 0,0) | −1,3 (−3,2 bis 0,7) | |
| 2: Tabelle wie bisher, dazu Ansatz und acht Merkmale | 0,0 (−0,8 bis 0,9) | −2,6 (−4,8 bis −0,4) | +1,0 (−0,9 bis 3,0) |

Beide Fassungen sind verworfen, die ausgelieferte Tabelle bleibt.

**Grenze des Maßstabs.** Gegen Opus' getrennte Kettenlesung derselben Testfälle bringt Fassung 2 mit Sonnet und GeistBERT +4,3 (2,3 bis 6,2). Opus' eigene erste Wahl, direkt aus dem
Text, passt nur in 83,1 % (80,1 bis 85,8) zum Gold-Etikett. Die App erreicht mit Sprachmodell und GeistBERT rund 82 %. Weitere Verbesserungen lassen sich an diesem Etikett kaum noch
zeigen; dafür braucht es Urteile von Menschen oder mehrere unabhängige Etiketten.

**Wer liest was?** Je Merkmal ist Sonnet näher an Opus als GeistBERT und Haiku. An der Kette bleibt die Mischung je zur Hälfte mindestens so gut wie eigene Gewichte je Merkmal
(`parameterlisten/VORHERSAGEKRAFT.md`).
