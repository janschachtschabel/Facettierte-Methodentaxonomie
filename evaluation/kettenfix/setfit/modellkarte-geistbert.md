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
| `kette` | Which lesson sequence fits? | 36 FMT sequences, such as `konzeptaufbau` concept building, `experiment`, `urteilsbildung` forming a judgement, `direkte-instruktion` direct instruction |
| `bildungsstufe` | Which educational level? | `primar` primary, `sek1` lower secondary, `sek2` upper secondary, `berufsbildung` vocational, `hochschule` higher education, `erwachsenenbildung` adult education |
| `fachbereich` | Which subject area? | `aesthetik` arts, `beruf-praxis` vocational practice, `gesellschaft` society, `mathe-informatik` maths and computing, `nawi-technik` science and technology, `sport`, `sprachen` languages, `uebergreifend` cross-curricular |
| `planungsprofil` | Which planning context? | `schule` school, `berufsschule` vocational school, `betrieb` company, `hochschule` higher education, `erwachsenenbildung` adult education |
| `fach` *(multiple)* | Which subject? | 62 classes: 61 subjects with at least 30 training cases, named as in the OpenEduHub vocabularies, plus `anderes-fach` other subject |
| `lernzielniveau` | Which level of the learning goal (Bloom)? | `erinnern` remember, `verstehen` understand, `anwenden` apply, `analysieren` analyse, `bewerten` evaluate, `erschaffen` create |
| `weltbezug` *(multiple)* | What does the lesson relate to? | `gegenstand` subject matter, `gesellschaft` society, `selbst` self, `andere` others |
| `repraesentation` *(multiple)* | How is content represented? | `enaktiv` by acting, `ikonisch` by images, `symbolisch` by language and symbols |
| `vorwissen` | How much prior knowledge is assumed? | `gering` low, `mittel` medium, `hoch` high, `keine-angabe` not stated |
| `ansatz` *(multiple)* | Which teaching approach? | `diagnose-feedback` diagnosis and feedback, `digital-ki` digital and AI, `diskurs` discourse, `forschend` inquiry, `instruktion` instruction, `kooperativ` cooperative, `kreativ` creative, `offen` open, `reflexion` reflection, `spiel-simulation` play and simulation, `uebung` practice, `visualisierung` visualisation |
| `anleitung` | How much guidance do learners get? | `explizit` explicit, `geleitet` guided, `offen` open |

`koepfe.json` holds the full class list of every head in output order.

## Results

<!-- ZAHLEN: Tabelle je Kopf (Treffer, Makro-F1 bzw. Mikro-F1, Mehrheitsklasse) für WLO, geschrieben, zurückgehalten; Seed 42 = veröffentlichtes Modell, daneben Mittel der drei Seeds -->
<!-- ZAHLEN: Kettenwahl der App ohne Leser, mit Leser -->

The test set has 710 cases that were never used for training: 470 real lesson plans from WirLernenOnline and 240 written requests that cover rare situations.

## Files and speed

<!-- ZAHLEN: Größe und CPU-Zeit fp32, fp16 -->

- `model.fp16.onnx`: half the size, recommended
- `model.onnx`: full precision
- `tokenizer.json`, `koepfe.json`: tokenizer, heads, classes
- `LICENSE`: MIT license

There is no int8 version, because it lost about six percentage points in our tests.

## How to use it

```python
import json, numpy as np, onnxruntime as ort
from huggingface_hub import snapshot_download
from tokenizers import Tokenizer

folder = snapshot_download("REPO_ID")
heads = json.load(open(f"{folder}/koepfe.json", encoding="utf8"))
tok = Tokenizer.from_file(f"{folder}/tokenizer.json")
tok.enable_truncation(heads["max_len"])
model = ort.InferenceSession(f"{folder}/model.fp16.onnx")

enc = tok.encode(heads.get("praefix", "") + "Klasse 7, Biologie: Die Lernenden untersuchen in Gruppen, was Pflanzen zum Wachsen brauchen.")
out = model.run(heads["ziele"], {"input_ids": np.array([enc.ids]), "attention_mask": np.array([enc.attention_mask])})
for head, p in zip(heads["ziele"], out):
    classes = heads["klassen"][head]
    if head in heads.get("mehrfach", []):
        print(head, [c for c, v in zip(classes, p[0]) if v >= 0.5])
    else:
        print(head, classes[p[0].argmax()], round(float(p[0].max()), 2))
```

The outputs are probabilities. They are not calibrated, so check a threshold on your own data before you rely on it.

## Training

- **Architecture:** GeistBERT base with mean pooling and one linear layer per head. Cross-entropy for single-choice heads, binary cross-entropy for multiple-choice heads.
- **Settings:** 3 epochs, learning rate 3e-5, batch size 16, at most 384 tokens. The published weights are seed 42, chosen before the test results were known.
- **Data:** <!-- ZAHLEN: Trainingsfälle --> short German descriptions. Most come from 34,689 synthetic lesson plans; the rest are written requests and real lesson plans from WirLernenOnline. The training texts are not part of this repository.
- **Labels:** Most labels were assigned by a large language model (Claude Sonnet) following written instructions.

## Limitations

- **Labels are not human-checked.** Scores show agreement with mostly model-assigned labels, not with teachers. For the seven heads added last, two model readings of the 710 test cases agreed with a Cohen's kappa between 0.58 and 0.93. That measures consistency, not correctness.
- **Mostly synthetic training data.** Real lesson descriptions can be worded differently. Rare classes have few examples and are less reliable.
- **Uneven classes.** Most real plans are labelled `geleitet`, so high accuracy for `anleitung` says little. Compare with the majority class in the results table.
- **German only.** Texts are cut after 384 tokens.
- **Base model data.** GeistBERT was trained on large German web corpora that were not manually filtered. It can carry biases from them.
- **Not for judging people.** The model describes lesson plans. Do not use it to assess teachers or learners.

## License and citation

The model is released under the MIT license. It is a fine-tuned version of [GeistBERT](https://huggingface.co/GeistBERT/GeistBERT_base), which is also MIT-licensed. Please cite the base model:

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
