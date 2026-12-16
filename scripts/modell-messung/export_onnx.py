"""Cross-Encoder ohne ONNX-Datei nach ONNX (fp32) exportieren, wenn optimum fehlt.

  python -I scripts/modell-messung/export_onnx.py <modellOrdner>

Liest config.json + model.safetensors aus dem Ordner und schreibt <ordner>/onnx/model.onnx
(Eingänge input_ids, attention_mask; Ausgang logits). Prüft danach ONNX gegen PyTorch an zwei Paaren.
"""
import os
import sys

import numpy as np
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

d = sys.argv[1]
tok = AutoTokenizer.from_pretrained(d)
model = AutoModelForSequenceClassification.from_pretrained(d, attn_implementation="eager").eval()
paare = [("Methode zum Einstieg in ein Thema", "Brainstorming sammelt Ideen ohne Bewertung."),
         ("Gruppenarbeit mit Rollen", "Das Gruppenpuzzle verteilt Expertenrollen auf die Lernenden und führt sie wieder zusammen.")]
enc = tok([q for q, _ in paare], [p for _, p in paare], padding=True, return_tensors="pt")
os.makedirs(os.path.join(d, "onnx"), exist_ok=True)
ziel = os.path.join(d, "onnx", "model.onnx")
with torch.no_grad():
    ref = model(input_ids=enc["input_ids"], attention_mask=enc["attention_mask"]).logits.numpy()
    torch.onnx.export(
        model,
        (enc["input_ids"], enc["attention_mask"]),
        ziel,
        input_names=["input_ids", "attention_mask"],
        output_names=["logits"],
        dynamic_axes={"input_ids": {0: "b", 1: "s"}, "attention_mask": {0: "b", 1: "s"}, "logits": {0: "b"}},
        opset_version=17,
        dynamo=False,
    )
import onnxruntime as ort  # noqa: E402

s = ort.InferenceSession(ziel)
out = s.run(["logits"], {"input_ids": enc["input_ids"].numpy(), "attention_mask": enc["attention_mask"].numpy()})[0]
print("torch", ref.ravel(), "onnx", out.ravel(), "maxdiff", float(np.abs(ref - out).max()))
