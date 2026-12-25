---
license: mit
language: de
base_model: GeistBERT/GeistBERT_base
pipeline_tag: text-classification
tags: [education, lesson-planning, multi-task, multi-label, onnx]
---

# FMT Lesson Reader (GeistBERT base)

This model reads a short German description of a lesson or learning activity and classifies **20 didactic features** in one pass: what the lesson starts from, what learners work on, how they work, which subject and level it belongs to, and which lesson sequence fits. It runs on a normal CPU and needs no large language model.

It is the local reader of the *Szenariobaukasten*, a planning tool built on the Facetted Taxonomy of Teaching Methods (*Facettierte Methodentaxonomie*, FMT). Code, training scripts, protocol and all test predictions are in the [project repository](https://github.com/janschachtschabel/Facettierte-Methodentaxonomie).

## What it classifies

Class names in the output are German. Heads marked *multiple* can return several classes, or none; all others return exactly one.

| Head | Question | Classes |
|---|---|---|
| `ausgangspunkt` | What does the lesson start from? | `erfahrung` experience, `koennen` existing skill, `lernstand` learning status, `problemfall` problem case, `sachfrage` factual question, `streitfrage` controversial question, `vorhaben` project, `werk` work (text, art, media) |
| `arbeitsgegenstand` | What do learners work on? | `aufgaben` exercises, `eigenes-erleben` own experience, `eigenes-lernen` own learning, `eigenes-produkt` own product, `fall-problem` case or problem, `koerper` body, `ort-umgebung` place or environment, `positionen` positions, `produkte-anderer` products of others, `quelle-daten` sources or data, `sachinformation` factual information, `sprache` language, `versuch` experiment, `werk-medium` work or medium |
| `hauptarbeitsform` | What is the main activity? | `austauschen-reflektieren` sharing and reflecting, `diskutieren-abwaegen` discussing, `erkunden` exploring, `experimentieren` experimenting, `gestalten-bauen` designing and building, `lesen-deuten` reading and interpreting, `recherchieren-praesentieren` researching and presenting, `rollenspiel-planspiel` role play or simulation, `spielen-regeln` playing by rules, `sprechen-ueben` speaking practice, `trainieren` physical training, `ueben-anwenden` practising and applying, `zuhoeren-erarbeiten` listening and working through content |
| `stundenprodukt` | What does the lesson produce? | `eigenes-werk` own work, `ergebnissicherung` recorded results, `gemeinsames-vorhaben` joint project, `loesung` solution, `urteil` judgement, `keines` nothing |
| `stundenfunktion` | Which role does the lesson have in the unit? | `diagnose` diagnosis, `einfuehrung` introduction, `erarbeitung` new content, `pruefungsvorbereitung` exam preparation, `transfer`, `ueben` practice, `vertiefung` deepening |
| `sozialform` | How are learners grouped? | `einzeln` individually, `partner` pairs, `gruppen-gleich` groups with the same task, `gruppen-arbeitsteilig` groups with different tasks, `plenum` whole class, `stationen` stations |
| `vorlauf` | Is there a self-study phase beforehand? | `keiner` no, `selbstlernphase` yes |
| `zielart` | What kind of learning goal is it? | `bewegung` movement, `erfahrung` experience, `fakten` facts, `gestalten` creating, `handlung` professional action, `kondition` fitness, `konzepte` concepts, `problemloesen` problem solving, `prozeduren` procedures, `rezeption` reception, `simulation`, `urteilen` judging |
| `handlung` | What is the main learning action? | 26 classes `act.*` with English names, such as `act.analyse`, `act.explain`, `act.predict` |
| `kette` | Which lesson sequence fits? | 38 FMT sequences, such as `konzeptaufbau` concept building, `experiment`, `urteilsbildung` forming a judgement, `direkte-instruktion` direct instruction |
| `bildungsstufe` | Which educational level? | `primar` primary, `sek1` lower secondary, `sek2` upper secondary, `berufsbildung` vocational, `hochschule` higher education, `erwachsenenbildung` adult education |
| `fachbereich` | Which subject area? | `aesthetik` arts, `beruf-praxis` vocational practice, `gesellschaft` society, `mathe-informatik` maths and computing, `nawi-technik` science and technology, `sport`, `sprachen` languages, `uebergreifend` cross-curricular |
| `planungsprofil` | Which planning context? | `schule` school, `berufsschule` vocational school, `betrieb` company, `hochschule` higher education, `erwachsenenbildung` adult education |
| `fach` *(multiple)* | Which subject? | 60 classes: 59 subjects with at least 30 training cases, named as in the OpenEduHub vocabularies, plus `anderes-fach` other subject |
| `lernzielniveau` | Which level of the learning goal (Bloom)? | `erinnern` remember, `verstehen` understand, `anwenden` apply, `analysieren` analyse, `bewerten` evaluate, `erschaffen` create |
| `weltbezug` *(multiple)* | What does the lesson relate to? | `gegenstand` subject matter, `gesellschaft` society, `selbst` self, `andere` others |
| `repraesentation` *(multiple)* | How is content represented? | `enaktiv` by acting, `ikonisch` by images, `symbolisch` by language and symbols |
| `vorwissen` | How much prior knowledge is assumed? | `gering` low, `mittel` medium, `hoch` high, `keine-angabe` not stated |
| `ansatz` *(multiple)* | Which teaching approach? | `diagnose-feedback` diagnosis and feedback, `digital-ki` digital and AI, `diskurs` discourse, `forschend` inquiry, `instruktion` instruction, `kooperativ` cooperative, `kreativ` creative, `offen` open, `reflexion` reflection, `spiel-simulation` play and simulation, `uebung` practice, `visualisierung` visualisation |
| `anleitung` | How much guidance do learners get? | `explizit` explicit, `geleitet` guided, `offen` open |

`koepfe.json` holds the full class list of every head in output order.

## Results

All numbers are percentages for the published weights (seed 42). None of these cases were used for training.

- **Real:** 470 lesson plans from WirLernenOnline, a German platform for open educational resources
- **Written:** 240 requests written to cover rare situations
- **Synthetic:** 6,863 held-out synthetic lesson plans; these mainly show how well the model imitates the labels it was trained on
- **Majority:** accuracy of always answering with the most frequent training label

| Head | Real: accuracy | F1 | Majority | Written: accuracy | F1 | Majority | Synthetic: accuracy |
|---|---|---|---|---|---|---|---|
| `ausgangspunkt` | 71.5 | 58.8 | 51.3 | 75.4 | 62.2 | 28.8 | 86.9 |
| `arbeitsgegenstand` | 72.8 | 58.8 | 4.3 | 76.2 | 70.1 | 10.4 | 87.5 |
| `hauptarbeitsform` | 58.1 | 58.5 | 7.9 | 72.9 | 57.5 | 12.5 | 84.0 |
| `stundenprodukt` | 58.3 | 47.9 | 5.1 | 48.8 | 48.5 | 3.3 | 84.2 |
| `stundenfunktion` | 84.5 | 45.6 | 87.7 | 77.9 | 51.9 | 66.7 | 97.5 |
| `sozialform` | 51.5 | 40.3 | 17.4 | 62.1 | 60.3 | 16.2 | 94.4 |
| `vorlauf` | 97.9 | 63.7 | 97.7 | 96.7 | 49.2 | 97.5 | 99.9 |
| `zielart` | 66.4 | 53.8 | 44.0 | 71.7 | 67.4 | 15.0 | 84.6 |
| `handlung` | 49.4 | 35.0 | 6.6 | 52.9 | 48.7 | 1.7 | 72.2 |
| `kette` | 51.3 | 34.0 | 32.8 | 60.3 | 46.3 | 1.3 | 71.0 |
| `bildungsstufe` | 85.8 | 83.2 | 54.8 | – | – | – | 99.8 |
| `fachbereich` | 91.9 | 92.2 | 37.6 | – | – | – | 97.0 |
| `planungsprofil` | 98.0 | 90.0 | 86.6 | – | – | – | 99.7 |
| `fach` * | 27.9 | 52.5 | 1.4 | – | – | – | 90.1 |
| `lernzielniveau` | 77.0 | 63.9 | 14.0 | 79.4 | 70.6 | 25.6 | 84.4 |
| `weltbezug` * | 77.6 | 91.7 | 42.4 | 73.8 | 88.2 | 47.5 | 81.4 |
| `repraesentation` * | 79.0 | 93.1 | 38.8 | 86.9 | 95.2 | 58.1 | 83.5 |
| `vorwissen` | 93.3 | 93.4 | 53.0 | 85.8 | 54.6 | 80.5 | 94.8 |
| `ansatz` * | 75.4 | 62.5 | 64.9 | 67.5 | 74.2 | 26.9 | 75.0 |
| `anleitung` | 96.2 | 46.0 | 96.9 | 93.5 | 58.5 | 85.1 | 92.1 |

Heads marked * can return several classes. For them, accuracy counts only an exactly matching selection and F1 is micro-averaged; for all others F1 is macro-averaged. A dash means there are no labels. For the six heads from `lernzielniveau` to `anleitung`, the real and written columns cover only cases on which two model readings agreed (380 to 447 real cases, 183 to 229 written cases). Harder cases are missing there, so these scores are probably too high.

**Choosing a lesson sequence in the app.** The app combines the features it reads and accepts any sequence that was judged suitable, so these numbers differ from the `kette` row.

| Reader | Real | All test cases |
|---|---|---|
| None | 66.6 | 55.5 |
| Previous model (gbert-large) | 72.6 | 68.2 |
| **This model** | **75.7** | **71.2** |
| Mean of three seeds | 75.0 | 71.2 |

The gain over the previous model is not statistically certain: +3.0 points on all test cases for the three-seed mean, 95% interval −0.2 to +6.3.

## Files and speed

| File | Size | CPU, 1 thread | CPU, 4 threads |
|---|---|---|---|
| `model.fp16.onnx` (recommended) | 251 MB | 218 ms | 75 ms |
| `model.onnx` (full precision) | 503 MB | 208 ms | 69 ms |

Times are per text. Both files gave the same class in all but 5 of 14,200 predictions.

- `pytorch/`: encoder and head weights for further training
- `export.json`, `SHA256SUMS`: export checks and checksums
- `tokenizer.json`, `koepfe.json`: tokenizer, heads, classes
- `LICENSE`: MIT license

There is no int8 version, because int8 lost about six percentage points in the sequence choice in our tests with an earlier 13-head version.

## How to use it

```python
import json, numpy as np, onnxruntime as ort
from huggingface_hub import snapshot_download
from tokenizers import Tokenizer

folder = snapshot_download("JanSchachtschabel/fmt-stundenleser-geistbert-base", ignore_patterns="pytorch/*")
heads = json.load(open(f"{folder}/koepfe.json", encoding="utf8"))
tok = Tokenizer.from_file(f"{folder}/tokenizer.json")
tok.enable_truncation(heads["max_len"])
model = ort.InferenceSession(f"{folder}/model.fp16.onnx")

enc = tok.encode(heads.get("praefix", "") + "Klasse 7, Biologie: Die Lernenden untersuchen in Gruppen, was Pflanzen zum Wachsen brauchen.")
out = model.run(heads["ziele"], {"input_ids": np.array([enc.ids], dtype=np.int64),
                                "attention_mask": np.array([enc.attention_mask], dtype=np.int64)})
for head, p in zip(heads["ziele"], out):
    classes = heads["klassen"][head]
    if head in heads.get("mehrfach", []):
        print(head, [c for c, v in zip(classes, p[0]) if v >= 0.5])
    else:
        print(head, classes[p[0].argmax()], round(float(p[0].max()), 2))
```

The outputs are probabilities, and mean pooling is part of the ONNX graph. With the PyTorch files, average the token vectors using the attention mask, apply the linear layers in `koepfe.pt` in the order of `ziele`, then use sigmoid for the heads in `mehrfach` and softmax for the others. They are not calibrated, so check a threshold on your own data before you rely on it.

## Training

- **Architecture:** GeistBERT base with mean pooling and one linear layer per head. Cross-entropy for single-choice heads, binary cross-entropy for multiple-choice heads.
- **Settings:** 3 epochs, learning rate 3e-5 (2e-3 for the heads), batch size 16, at most 384 tokens. The published weights are seed 42, a choice made before the test results were known.
- **Data:** 30,538 short German descriptions: 27,826 synthetic lesson plans, 2,028 real lesson plans from WirLernenOnline and 684 written requests. The training texts are not part of this repository.
- **Labels:** Most labels were assigned by a large language model (Claude Sonnet) following written instructions.

## Limitations

- **Labels are not human-checked.** Scores show agreement with mostly model-assigned labels, not with teachers. For the six heads from `lernzielniveau` to `anleitung`, two model readings of the 710 test cases agreed with a Cohen's kappa between 0.67 (`anleitung`) and 0.90 (`vorwissen`), comparing the full selection per head. That measures consistency, not correctness.
- **Mostly synthetic training data.** Real lesson descriptions can be worded differently. Rare classes have few examples and are less reliable.
- **Some heads add little.** On real plans, `stundenfunktion` and `anleitung` are no better than the majority class, and `vorlauf` is level with it.
- **`fach` is unreliable on real plans.** The full selection of subjects matches in 28% of cases. Use `fachbereich` if a broad subject area is enough.
- **Two heads got weaker.** Compared with a version that had 13 heads, `bildungsstufe` lost 7.9 points and `sozialform` 4.8 points on real plans (three-seed means).
- **German only.** Texts are cut after 384 tokens.
- **Base model data.** GeistBERT was trained on large German web corpora that were not manually filtered. It can carry biases from them.
- **Not for judging people.** The model describes lesson plans. Do not use it to assess teachers or learners.

## License and citation

The model is released under the MIT license. It is a fine-tuned version of [GeistBERT](https://huggingface.co/GeistBERT/GeistBERT_base), which is also MIT-licensed and builds on GottBERT (`TUM/GottBERT_filtered_base_best`, MIT). Please cite the base model:

```bibtex
@inproceedings{geistbert2025,
  title     = {GeistBERT: Breathing Life into German NLP},
  author    = {Scheible-Schmitt, Raphael and Frei, Johann},
  booktitle = {Proceedings of the Workshop on Beyond English: Natural Language Processing for all Languages in an Era of Large Language Models},
  pages     = {42--50},
  year      = {2025},
  doi       = {10.26615/978-954-452-105-9-006}
}
```
