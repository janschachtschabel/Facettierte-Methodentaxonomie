"""Exportiert ein mit mehrkopf_lauf.py --speichern abgelegtes Mehrkopf-Modell nach ONNX (fp32, fp16 und int8).

  python scripts/kettenfix/onnx_export.py <modellordner> <zielordner> <texte.jsonl>

Eingänge `input_ids`, `attention_mask` (int64, [Batch, Länge]); je Ziel ein Ausgang mit dem Namen des Ziels:
Wahrscheinlichkeiten (Softmax, bei Köpfen mit mehreren Werten Sigmoid) in der Klassenreihenfolge aus koepfe.json. Mean-Pooling ist im Graphen.
Legt model.onnx, model.fp16.onnx (halbe Größe, Ein- und Ausgaben bleiben fp32), model.int8.onnx, tokenizer.json, koepfe.json und export.json (Parität gegen PyTorch, Inferenzzeit mit
onnxruntime bei 1 und 4 Threads, Größen, SHA-256) im Zielordner ab. Gewichte nie committen.
"""
import hashlib
import json
import os
import shutil
import statistics
import sys
import time

import numpy as np
import onnx
import onnxruntime as ort
import torch
from onnxconverter_common import float16
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import AutoModel, AutoTokenizer, BertModel, BertTokenizerFast

quelle, ziel, texte_datei = sys.argv[1:4]
os.makedirs(ziel, exist_ok=True)
meta = json.load(open(os.path.join(quelle, "koepfe.json"), encoding="utf8"))
ZIELE, klassen, mehrfach = meta["ziele"], meta["klassen"], meta.get("mehrfach", [])
bert = meta.get("tokenizer") == "bert"
tok = BertTokenizerFast.from_pretrained(quelle, do_lower_case=False) if bert else AutoTokenizer.from_pretrained(quelle)
enc = (BertModel if bert else AutoModel).from_pretrained(quelle, attn_implementation="eager")
h = enc.config.hidden_size
koepfe = torch.nn.ModuleList([torch.nn.Linear(h, len(klassen[z])) for z in ZIELE])
koepfe.load_state_dict(torch.load(os.path.join(quelle, "koepfe.pt"), map_location="cpu"))


class Export(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.enc, self.koepfe = enc, koepfe

    def forward(self, input_ids, attention_mask):
        o = self.enc(input_ids=input_ids, attention_mask=attention_mask).last_hidden_state
        m = attention_mask.unsqueeze(-1).to(o.dtype)
        v = (o * m).sum(1) / m.sum(1).clamp(min=1e-9)
        return tuple(torch.sigmoid(k(v)) if z in mehrfach else torch.softmax(k(v), -1) for z, k in zip(ZIELE, self.koepfe))


modell = Export().eval()
texte = [meta.get("praefix", "") + json.loads(z)["text"] for z in open(texte_datei, encoding="utf8")][:100]


def kodieren(ts):
    x = tok(ts, padding=True, truncation=True, max_length=meta["max_len"], return_tensors="pt")
    return x["input_ids"].to(torch.int64), x["attention_mask"].to(torch.int64)


ids, maske = kodieren(texte[:2])
fp32 = os.path.join(ziel, "model.onnx")
t0 = time.time()
torch.onnx.export(modell, (ids, maske), fp32, input_names=["input_ids", "attention_mask"], output_names=ZIELE,
                  dynamic_axes={"input_ids": {0: "batch", 1: "laenge"}, "attention_mask": {0: "batch", 1: "laenge"},
                                **{z: {0: "batch"} for z in ZIELE}},
                  opset_version=18, dynamo=False)
print("exportiert", round(time.time() - t0, 1), "s", flush=True)
int8 = os.path.join(ziel, "model.int8.onnx")
quantize_dynamic(fp32, int8, weight_type=QuantType.QInt8)
fp16 = os.path.join(ziel, "model.fp16.onnx")
# Umwandlungen nach fp32 im Graphen bleiben, sonst passt ihr Ausgabetyp nicht mehr.
onnx.save(float16.convert_float_to_float16(onnx.load(fp32), keep_io_types=True,
                                           op_block_list=[*float16.DEFAULT_OP_BLOCK_LIST, "Cast"]), fp16)
tok.backend_tokenizer.save(os.path.join(ziel, "tokenizer.json"))
shutil.copy(os.path.join(quelle, "koepfe.json"), os.path.join(ziel, "koepfe.json"))

# Parität: PyTorch gegen ONNX auf 100 Texten, einzeln (Batch 1) und als Stapel mit Padding (Batch 8)
with torch.no_grad():
    ref = {z: [] for z in ZIELE}
    for i in range(0, len(texte), 8):
        a, b = kodieren(texte[i:i + 8])
        for z, p in zip(ZIELE, modell(a, b)):
            ref[z].append(p.numpy())
    ref = {z: np.concatenate(v) for z, v in ref.items()}

bericht = {"quelle": quelle, "basismodell": meta["basismodell"], "ziele": ZIELE, "dateien": {}, "paritaet": {},
           "inferenz_ms_median_batch1": {}}
for name, pfad in [("fp32", fp32), ("fp16", fp16), ("int8", int8)]:
    s = ort.InferenceSession(pfad, providers=["CPUExecutionProvider"])
    aus = {z: [] for z in ZIELE}
    for i in range(0, len(texte), 8):
        a, b = kodieren(texte[i:i + 8])
        for z, p in zip(ZIELE, s.run(ZIELE, {"input_ids": a.numpy(), "attention_mask": b.numpy()})):
            aus[z].append(p)
    aus = {z: np.concatenate(v) for z, v in aus.items()}
    bericht["paritaet"][name] = {z: {"max_abw": round(float(np.abs(aus[z] - ref[z]).max()), 5),
                                     "gleiche_top1": round(float((aus[z].argmax(1) == ref[z].argmax(1)).mean()), 4)}
                                 for z in ZIELE}
    for threads in (1, 4):
        so = ort.SessionOptions()
        so.intra_op_num_threads, so.inter_op_num_threads = threads, 1
        s = ort.InferenceSession(pfad, so, providers=["CPUExecutionProvider"])
        ms = []
        for t in texte:
            a, b = kodieren([t])
            t1 = time.perf_counter()
            s.run(ZIELE, {"input_ids": a.numpy(), "attention_mask": b.numpy()})
            ms.append((time.perf_counter() - t1) * 1000)
        bericht["inferenz_ms_median_batch1"][f"{name}_{threads}thread"] = round(statistics.median(ms), 1)
    print(name, bericht["paritaet"][name]["kette"], bericht["inferenz_ms_median_batch1"], flush=True)

for f in sorted(os.listdir(ziel)):
    if f == "export.json":
        continue
    d = open(os.path.join(ziel, f), "rb").read()
    bericht["dateien"][f] = {"bytes": len(d), "sha256": hashlib.sha256(d).hexdigest()}
json.dump(bericht, open(os.path.join(ziel, "export.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(json.dumps(bericht["dateien"], indent=1), flush=True)
