# Training des Phasentext-Modells

Das Modell bekommt die Angaben zu einer Unterrichtsphase und schreibt daraus einen Text von 50 bis 90 Wörtern. Es passt nur an, was in der Eingabe steht, und ergänzt kein Fachwissen. Es ist ein eigenes kleines Modell nur für diese Aufgabe (Entscheidung Jan, 27.12.2026), trainiert mit `training.py`.

## Grundmodell

- Haupt: [GermanT5/t5-efficient-gc4-all-german-small-el32](https://huggingface.co/GermanT5/t5-efficient-gc4-all-german-small-el32) (MIT). Nur Deutsch, 32.128 Wörter, 32 Encoder- und 6 Decoderschichten, 142 Mio. Parameter. Nur vortrainiert, kann also ohne Training nichts.
- Vergleich: [deutsche-telekom/mt5-small-sum-de-mit-v1](https://huggingface.co/deutsche-telekom/mt5-small-sum-de-mit-v1) (MIT) nach Kürzen des Vokabulars auf die Tokens, die in Eingaben und Zieltexten vorkommen, dazu alle lateinischen Einzelzeichen (`kuerzen`, nach dem Vorbild von [lm-vocab-trimmer](https://github.com/asahi417/lm-vocab-trimmer); dessen Paket von 2023 lädt mit heutigem `huggingface_hub` nicht mehr). Das Skript prüft danach, dass 200 Proben gleich tokenisiert werden und die Ausgabe gleich bleibt. 8 und 8 Schichten, 250.100 Wörter, ungekürzt 300 Mio. Parameter.
- Jans Messung auf der CPU (27.12.): GC4 braucht für dieselben deutschen Texte 235 statt 336 Tokens und für 64 Ausgabetokens 3,2 statt 6,6 s. Längere Eingaben kosten GC4 mehr (128 auf 512 Tokens: +129 % gegen +16 %).
- Beim mT5 small kostet die Ausgabeschicht mit 250.000 Wörtern je erzeugtem Token mehr als alle Decoderschichten zusammen. Gekürzt auf die Wörter unserer Daten kann er deutlich schneller werden. Deshalb beide nach dem Kürzen mit `tempo --fest 120` messen.

## Ablauf

```
python training.py kuerzen deutsche-telekom/mt5-small-sum-de-mit-v1 modelle/mt5-de
python training.py laengen <modell>                       # Eingaben müssen unter 1.024 Tokens bleiben
python training.py tempo <modell> --kerne 4 --fest 120    # CPU, ungeübt, feste Ausgabelänge
python training.py trainieren <modell> laeufe/<name> vergleich   # 10.000 Phasen, alle mit Material
python training.py trainieren <gewinner> laeufe/voll voll        # alle 80.597 Trainingsphasen
python training.py pruefen laeufe/<name>/bestes pruefung/<name>            # 300 Auswahlphasen, mind. 100 mit Material
python training.py pruefen laeufe/voll/bestes pruefung/test test          # erst für das fertige Modell
```

- Nur GPU 0 der Workstation. Das Skript setzt `CUDA_VISIBLE_DEVICES=0` und `CUDA_DEVICE_ORDER=PCI_BUS_ID`, wenn nichts gesetzt ist. GPU 1 nie.
- Eingabe ist `phasentext: ` und dann die Zeilen, getrennt durch ` | ` (`quelle()`). Die App muss genau das erzeugen.
- Material wird fünffach gezogen (`gewichte()`), Faktor nicht gemessen.
- Der Vergleich nimmt alle Phasen mit Material und füllt zufällig auf 10.000 auf. Gewählt wird an der Auswahl, nicht am Test.
- Standard: AdamW, Lernrate 5e-4, Batch 16, bf16 auf der GPU, drei Epochen im Vergleich, vier im Volllauf. Bestes Zwischenmodell nach Verlust auf 1.000 Auswahlphasen.
- Pakete: torch, transformers, datasets, sentencepiece und protobuf. Ohne protobuf lädt transformers 5 den Tokenizer des mT5 nicht (es versucht dann tiktoken).
- `pruefen` erzeugt Texte und prüft sie ohne Sprachmodell (`zieltexte.maengel`: Länge, Zahlen, Zitate, Links, Material, Themenbegriffe). Es zählt außerdem Texte mit Wortfolgen von acht Wörtern aus Materialbeschreibungen des Trainings, die nicht in der Eingabe stehen (auswendig Gelerntes). Ergebnis in `ergebnis.json`, Texte und Phasen für spätere Urteile daneben.
- `DATEN=<ordner>` liest `train/validation/test.parquet` statt des Datensatzes.

## Daten

Privater Hugging-Face-Datensatz `JanSchachtschabel/phasentexte-eingaben`, Konfiguration `phasen`. Er bleibt privat: Die Materialtitel und -beschreibungen stammen aus WirLernenOnline.

| Teil | alle | `fuersTraining` | davon mit Material |
|---|---|---|---|
| Training | 108.728 | 80.597 | 3.877 |
| Auswahl | 6.117 | 4.536 | 231 |
| Test | 5.895 | 4.344 | 197 |

- Eingabe ist `eingabe`, Ziel ist `zieltext`, Filter ist `fuersTraining`. Die Spalte ist nur wahr, wenn die Phase Lernziele hat, die automatische Prüfung nichts fand und der Text das Material nennt, das in der Eingabe steht.
- Die Teile haben keinen stärksten Themenbegriff gemeinsam. Bitte nicht neu mischen und auf dem Testteil nichts auswählen.
- Die Konfiguration `versuch` ist eine Teilmenge von `phasen` und kommt nicht dazu. Ihre Testzeilen mit `neueMethode` prüfen Methoden, die im Training des kleinen Versuchs fehlen, in `phasen` aber nicht unbedingt.
- Die 6.863 zurückgehaltenen Abläufe sind nicht enthalten und bleiben tabu.

## Eingabeformat

Eine Angabe je Zeile, in dieser Reihenfolge. `Ziele`, `Davor` und `Danach` können fehlen, `Material` steht immer da. Das Beispiel ist erfunden:

```
Thema: Brüche erweitern
Fach: Mathematik
Stufe: Klasse 5–6
Ziele: Brüche als Anteile deuten; Zähler und Nenner am Rechteck erklären
Phase 2 von 4: Erarbeiten, 15 Minuten, Partner
Methode: Partnerarbeit. Zwei Lernende bearbeiten eine Aufgabe gemeinsam.
Schritte: 1. Auftrag klären 2. Zu zweit bearbeiten 3. Lösungen vergleichen
Lehrkraft: Gibt den Auftrag und beobachtet die Paare.
Lernende: Bearbeiten die Aufgabe zu zweit und vergleichen ihre Lösungen.
Material: Brüche am Rechteck (Arbeitsblatt): Aufgaben zum Einfärben von Anteilen.
Davor: Einstieg mit Stummer Impuls. …
Danach: Üben mit Abrufquiz. …
```

- Ohne Material heißt die Zeile `Material: keines`. Bei zwei Materialien muss der Text nur eines nennen.
- Länge: im Median 1.747 Zeichen, 99 % unter 2.500, höchstens 3.307. Nicht hinten abschneiden, ohne die Länge mit dem Tokenizer des Modells zu prüfen, denn die Materialzeile steht weit hinten.
- Zeilenumbrüche würde der Tokenizer von T5 zu Leerzeichen machen. Deshalb ersetzt `quelle()` sie durch ` | `.
- Gebaut wird die Eingabe in `bausteine.mts`. Die App muss später genau dasselbe Format erzeugen.

## Material stärker gewichten

Nur knapp 5 % der Trainingszeilen haben Material. Fünffach gezogen sind es rund 20 %:

```python
from datasets import concatenate_datasets, load_dataset
train = load_dataset("JanSchachtschabel/phasentexte-eingaben", "phasen", split="train").filter(lambda z: z["fuersTraining"])
mit = train.filter(lambda z: "\nMaterial: keines" not in z["eingabe"])
train = concatenate_datasets([train] + [mit] * 4).shuffle(seed=1)
```

Der Faktor 5 ist ein Vorschlag, nicht gemessen. `training.py` macht das mit `gewichte()`.

## Prüfmaße

Gemessen an 300 Testphasen aus `fuersTraining`, dazu gesondert mindestens 100 mit Material. Die Schwellen standen vor dem Training fest.

| Maß | Erfolg, wenn | Zieltexte selbst (217 Phasen) |
|---|---|---|
| Themenbezug, 1 bis 5 | mindestens 1 Punkt über der Ausarbeitung ohne Sprachmodell (1,02) | 3,78 |
| Erfundenes | in höchstens 5 % der Texte | 5 % |
| Material, wo welches da ist | mindestens 90 % richtig, nie erfunden | 9 von 9, einmal erfunden |
| Methode stimmt | mindestens 95 % | 95 % |
| Deutsch, 1 bis 5 | im Mittel mindestens 4,5 | 4,92 |
| Rechenzeit auf 4 CPU-Kernen | fünf Phasen in höchstens 10 s | |

Die Zieltexte liegen beim Erfundenen und bei der Methode genau an der Schwelle. Das Modell wird sie dort vermutlich nicht übertreffen.

- `python zieltexte.py pruefen <phasen.jsonl> <texte.jsonl>` prüft ohne Modell: Länge, Zahlen, Zitate, Links, Material und Themenbegriffe.
- `python zieltexte.py pakete` und `auswerten` erzeugen und lesen blinde Urteile. Der Maßstab steht in `anweisungen/bewertung.md`.
- `phasen.jsonl` braucht `id`, `bereich`, `eingabe`, `material` (Titel) und für die Urteile `heute`. Die fertige Datei mit allen Phasen liegt auf Jans Laptop unter `fmt-phasentexte-daten\alle`, nicht im Datensatz.
- Alle Urteile stammen von einem Sprachmodell. Für das Paper sollten Menschen wenigstens 50 Phasen gegenlesen.

## Hinweise zum Training

- Mit den Phasentexten trainierte Gewichte können Materialbeschreibungen aus WirLernenOnline wiedergeben. Das vor einer Veröffentlichung prüfen.
- T5-Modelle mit bf16 oder fp32 trainieren, nicht mit fp16.

## Erzeugen

Gierig und ohne Sperre gegen Wiederholungen erzeugen (Voreinstellung). Gemessen am fertigen Modell an 386 Auswahlphasen (28.12.2026): Eine Sperre von 4 Tokens verbietet das zweite „Die Lernenden …“ eines Textes und erzwingt Formen wie „Die Lernende“ oder „Lernten“. Ohne Sperre fielen nie gesehene Wörter von 26,7 auf 9,8 je 100 Texte, Deutsch im blinden Urteil stieg von 3,2 auf 3,9. Vier Strahlen nennen das Material etwas öfter, schwächen aber den Themenbezug und sind fünfmal langsamer.
