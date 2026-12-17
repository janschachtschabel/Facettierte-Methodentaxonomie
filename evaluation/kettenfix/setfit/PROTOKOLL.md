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
