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
