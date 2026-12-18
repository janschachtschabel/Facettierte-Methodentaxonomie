"""Was kostet int8? Vergleicht fp32 und int8-Varianten auf der nicht gesehenen Falte eines mit --oof --speichern abgelegten
Modells, gegen die Werte aus daten.jsonl.

  python scripts/kettenfix/int8_pruefung.py <modellordner> <arbeitsordner> <texte.jsonl> <K> <I> <bericht.json>

Die Falte wird wie in mehrkopf_lauf.py gebildet (StratifiedKFold nach `kette`, Seed 42). Schreibt nur Zahlen in den Bericht;
die ONNX-Dateien bleiben im Arbeitsordner und werden nie committet.
"""
import json
import os
import subprocess
import sys

import numpy as np
import onnxruntime as ort
from onnxruntime.quantization import QuantType, quantize_dynamic
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedKFold
from tokenizers import Tokenizer

modell, arbeit, texte_datei, K, I, bericht = sys.argv[1:7]
HIER = os.path.dirname(os.path.abspath(__file__))
DATEN = os.path.join(HIER, "..", "..", "evaluation", "kettenfix", "setfit", "daten.jsonl")
subprocess.run([sys.executable, os.path.join(HIER, "onnx_export.py"), modell, arbeit, texte_datei], check=True)
meta = json.load(open(os.path.join(arbeit, "koepfe.json"), encoding="utf8"))
fp32 = os.path.join(arbeit, "model.onnx")
VARIANTEN = {"fp32": fp32, "int8": os.path.join(arbeit, "model.int8.onnx"), "int8_je_kanal": os.path.join(arbeit, "kanal.onnx")}
quantize_dynamic(fp32, VARIANTEN["int8_je_kanal"], weight_type=QuantType.QInt8, per_channel=True)

train = [d for d in map(json.loads, open(DATEN, encoding="utf8")) if d["split"] == "train"]
falten = StratifiedKFold(n_splits=int(K), shuffle=True, random_state=42).split(np.zeros(len(train)), [str(d["labels"].get("kette")) for d in train])
faelle = [train[i] for i in list(falten)[int(I)][1]]
texte = {d["fall"]: meta["praefix"] + d["text"] for d in map(json.loads, open(texte_datei, encoding="utf8"))}
tok = Tokenizer.from_file(os.path.join(arbeit, "tokenizer.json"))  # derselbe Weg wie in der App: nur tokenizer.json
tok.enable_truncation(meta["max_len"])
tok.no_padding()

erg = {"basismodell": meta["basismodell"], "faelle": len(faelle), "falte": f"{int(I) + 1}/{K}", "varianten": {}}
for name, pfad in VARIANTEN.items():
    s = ort.InferenceSession(pfad, providers=["CPUExecutionProvider"])
    wert = {z: [] for z in meta["ziele"]}
    for d in faelle:
        ids = np.array([tok.encode(texte[d["fall"]]).ids], dtype=np.int64)
        for z, p in zip(meta["ziele"], s.run(meta["ziele"], {"input_ids": ids, "attention_mask": np.ones_like(ids)})):
            wert[z].append(meta["klassen"][z][int(p[0].argmax())])
    if name == "fp32":
        ref = wert
    v = {}
    for z in meta["ziele"]:
        paare = [(d["labels"][z], w) for d, w in zip(faelle, wert[z]) if d["labels"].get(z) is not None]
        y, w = zip(*paare)
        v[z] = {"genauigkeit": round(accuracy_score(y, w), 4), "makro_f1": round(f1_score(y, w, average="macro", zero_division=0), 4),
                "wie_fp32": round(float(np.mean([a == b for a, b in zip(wert[z], ref[z])])), 4)}
    mittel = {m: round(float(np.mean([x[m] for x in v.values()])), 4) for m in ("genauigkeit", "makro_f1", "wie_fp32")}
    erg["varianten"][name] = {"mb": round(os.path.getsize(pfad) / 1e6, 1), "mittel": mittel, "ziele": v}
    print(name, mittel, "kette", v["kette"], "handlung", v["handlung"], flush=True)
json.dump(erg, open(bericht, "w", encoding="utf8"), ensure_ascii=False, indent=1)
