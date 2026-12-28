---
language:
- de
license: mit
library_name: transformers
pipeline_tag: text-generation
base_model: deutsche-telekom/mt5-small-sum-de-mit-v1
base_model_relation: finetune
tags:
- education
- lesson-planning
- german
- mt5
- seq2seq
- onnx
---

# fmt-phasentext-mt5-small-de

A small German sequence-to-sequence model that writes one short paragraph (50 to 90 words) for one phase of a lesson plan. It is part of the research app *Szenariobaukasten*, built on the Faceted Method Taxonomy (FMT, [github.com/janschachtschabel/Facettierte-Methodentaxonomie](https://github.com/janschachtschabel/Facettierte-Methodentaxonomie)). In the last step of the app, a lesson plan consists of phases, each with a teaching method, a topic, learning goals and, optionally, up to two learning materials. The app can phrase these phases with a large language model. This model is the LLM-free alternative: it runs on the CPU of a small server.

**Status: research prototype.** It is clearly weaker than the texts it was trained on (see *Evaluation*). Use its output as a draft that a teacher reads and corrects.

## What it does

The input lists everything the app knows about one phase: method and its steps, topic, learning goals, educational level, subject, duration, social form and material. The model rewrites this into a short, concrete paragraph that says what the teacher and the learners do. It is meant to *adapt* what is given, not to add subject knowledge.

## Usage

```python
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

repo = "JanSchachtschabel/fmt-phasentext-mt5-small-de"
tok = AutoTokenizer.from_pretrained(repo)
model = AutoModelForSeq2SeqLM.from_pretrained(repo).eval()

zeilen = [  # an invented example, one line per field, in this order
    "Thema: Brüche erweitern",
    "Fach: Mathematik",
    "Stufe: Klasse 5–6",
    "Ziele: Brüche als Anteile deuten; Zähler und Nenner am Rechteck erklären",
    "Phase 2 von 4: Erarbeiten, 15 Minuten, Partner",
    "Methode: Partnerarbeit. Zwei Lernende bearbeiten eine Aufgabe gemeinsam.",
    "Schritte: 1. Auftrag klären 2. Zu zweit bearbeiten 3. Lösungen vergleichen",
    "Lehrkraft: Gibt den Auftrag und beobachtet die Paare.",
    "Lernende: Bearbeiten die Aufgabe zu zweit und vergleichen ihre Lösungen.",
    "Material: Brüche am Rechteck (Arbeitsblatt): Aufgaben zum Einfärben von Anteilen.",
    "Davor: Einstieg mit Stummer Impuls.",
    "Danach: Üben mit Abrufquiz.",
]
quelle = "phasentext: " + " | ".join(zeilen)
enc = tok(quelle, return_tensors="pt", truncation=True, max_length=1024)
print(tok.decode(model.generate(**enc)[0], skip_special_tokens=True))
```

**Input format.** The prefix `phasentext: ` followed by the input lines joined with ` | ` (T5 tokenizers turn line breaks into spaces). `Ziele`, `Davor` and `Danach` may be missing; without material the line reads `Material: keines`. The app builds these lines in `scripts/phasentexte/bausteine.mts`. Inputs are at most 1,024 tokens, outputs at most 256.

**Decoding.** Use greedy decoding without `no_repeat_ngram_size` (the defaults in `generation_config.json`). A repeat block of 4 tokens forbids the second "Die Lernenden …" in a text and forces broken forms such as "Die Lernende"; switching it off cut words never seen in training from 26.7 to 9.8 per 100 texts, and in a blind side-by-side judgement of 60 validation phases German rose from 3.2 to 3.9 (better in 33, worse in 1, equal in 26). Beam search (4 beams) mentions the material slightly more often but weakens the topic and is about five times slower.

**ONNX (CPU).** The folder `onnx/` holds an fp32 export made with optimum (`encoder_model.onnx`, 148 MB, and `decoder_model_merged.onnx` with key-value cache, 246 MB). The app runs it with onnxruntime and its own greedy loop. In the first decoding step, `use_cache_branch` must be `false` with empty cache tensors of shape `[1, 6, 0, 64]`; in later steps the decoder cache comes from the step before and the encoder cache from the first step. With this loop all 386 validation texts were word for word the same as with PyTorch. On 4 threads of the server CPU below, one phase took 1.7 s in Python and 2.1 s in Node.js (the app's loop) instead of 4.7 s with PyTorch in the same run (5.5 s in the earlier measurement below), with about 0.5 to 0.65 GB of memory. An int8 version was about as fast (1.6 s) but wrote worse German (3.17 vs 3.47 in a blind judgement), so it is not published. The app's loop is `apps/server/src/embeddings/phasentextmodell.ts` in the repository.

## Training

- **Base model:** [deutsche-telekom/mt5-small-sum-de-mit-v1](https://huggingface.co/deutsche-telekom/mt5-small-sum-de-mit-v1) (MIT), a German mT5-small. Its vocabulary was trimmed from 250,112 to the 35,406 tokens seen in the data plus Latin-script single characters. This gives the same outputs and makes generation on the CPU about three times faster. 80.3 M parameters.
- **Why not GermanT5:** In a comparison on 10,000 phases, [GermanT5/t5-efficient-gc4-all-german-small-el32](https://huggingface.co/GermanT5/t5-efficient-gc4-all-german-small-el32) was worse (73 % vs 77 % of texts without automatic findings). Its tokenizer has no tokens for characters such as `=`, `→`, `°`, `×`, `{`, `}`, Greek letters and many accented letters; 13 % of the inputs contained such characters.
- **Data:** 80,597 phases for training, 4,536 for validation and 4,344 for testing, split by topic, so no main topic term is shared between the parts. About 5 % of the phases have material. Inputs have a median of 479 tokens (at most 857). The inputs were made by running synthetic German lesson plans through the app without a language model, so each phase carries the method, topic and goals the app would use. Material entries are open educational resources from WirLernenOnline (WLO), chosen by the same function the app uses (at most two per phase). The target texts were written by **Claude Haiku 5.5** (Anthropic) under fixed rules: use only what the input says, include topic, goals and the given material, 50 to 90 words. Only targets that passed automatic checks were kept. Phases with material (about 5 % of the data) were drawn eight times per epoch. The dataset itself is private.
- **Software:** torch 2.11, transformers 5.27.
- **Hyperparameters:** 3 epochs, learning rate 5e-4, linear schedule with 5 % warm-up, effective batch size 16 (8 × 2), weight decay 0.01, bf16, best checkpoint by validation loss (0.693 after epoch 3). One NVIDIA RTX 5060 Ti, about 4 hours.

## Evaluation

All numbers are on the held-out test phases, measured once after all choices were made on the validation phases.

**Automatic checks** (388 phases, of which 100 with material): 84.5 % of texts have no finding (length, numbers, quotes, links, material, topic words). The material title appears in 66 % of the phases with material. No text contains a sequence of 8 words from a WLO material description that is not in its own input, so the model does not reproduce material descriptions from the training data.

**Blind judgement** of 150 test phases (100 with material, 50 without). For each phase the judge saw the input and two texts in random order, the model's and the target text, without knowing which was which. The judge was Claude Opus 5.5, a language model, not a human. When the same judge rated the same target texts a second time, its scores moved by up to 0.26 points on topic fit and 8 points on method; for 42 model texts that were word for word the same in two rounds, topic fit moved by 0.43. Read small differences with care; the gap between model and target texts is far larger than that.

| Measure | Model | Target texts | Goal set before training |
|---|---|---|---|
| Topic fit, 1 to 5 | 4.04 | 4.91 | at least 2.02 (1 point above the app's text without a language model) |
| Texts with invented content | 9.3 % | 4.0 % | at most 5 % |
| Material used correctly (100 phases with material) | 47 % (33 missing, 20 wrong) | 95 % | at least 90 % |
| Method steps correct | 99.3 % | 99.3 % | at least 95 % |
| German, 1 to 5 | 3.53 | 4.91 | at least 4.5 |
| Model text judged better | 4 (12 ties) of 150 | | |

**Speed:** 5.5 s per phase on 4 cores of an Intel Xeon E5-2698B v3 at 2.0 GHz, a server CPU from 2014 (greedy, median 79 words), so five phases take about 27 s with PyTorch. With the ONNX export (see *Usage*) the same phase takes 1.7 to 2.1 s, so five phases take about 10 s. The goal was 10 s for five phases. Speed depends strongly on the CPU: on 4 cores of a current laptop, the same architecture needed 2.9 s per phase with PyTorch for 120 output tokens.

The model meets the goals for topic fit and method, and with ONNX about the goal for speed. It misses them for German, material and invented content.

## Limitations

- **German:** sentences are often clumsy; goal phrases are pressed into action sentences; words or phrases are repeated.
- **Material:** often left out, the title garbled, or its content described wrongly.
- **Invented content:** some texts add facts that are not in the input, sometimes wrong ones (for example a wrong grammar rule or wrong dates).
- **Scope:** trained only on phases that have learning goals, and only for this input format and German lesson phases. It is not a general text generator.
- **Judgement:** all quality judgements come from language models. A human check of at least 50 phases is still open.

## Intended use

Research on LLM-free lesson planning, and as a draft generator in the Szenariobaukasten when no language model may be used. Not for unsupervised use with learners.

## License and attribution

MIT, as the base model. The base model builds on Google's mT5. Target texts were generated with Claude Haiku 5.5 by Anthropic for this narrow research project.

## Citation

Schachtschabel, J. (2026). *fmt-phasentext-mt5-small-de: an LLM-free model for lesson phase texts in the Faceted Method Taxonomy.* Hugging Face.
