"""Normalisierte Satzvektoren aller Fälle aus daten.jsonl (wie in kopf_lauf.py, max 384 Tokens).

  python scripts/kettenfix/vektoren.py <name> <basismodell> <praefix> <texte.jsonl>

Schreibt evaluation/kettenfix/setfit/vektoren-<name>.npz mit `faelle` (Fall-Kennungen, Reihenfolge wie daten.jsonl)
und `E` (float16-Matrix, Zeilen L2-normalisiert).
"""
import json
import os
import sys
import time

import numpy as np
import torch
from sentence_transformers import SentenceTransformer

name, basis, praefix, texte_datei = sys.argv[1:5]
HIER = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
AUS = os.path.join(HIER, "evaluation", "kettenfix", "setfit")
texte = {json.loads(z)["fall"]: praefix + json.loads(z)["text"] for z in open(texte_datei, encoding="utf8")}
faelle = [json.loads(z)["fall"] for z in open(os.path.join(AUS, "daten.jsonl"), encoding="utf8")]

torch.set_num_threads(os.cpu_count() // 2 or 1)
enc = SentenceTransformer(basis)
enc.max_seq_length = 384
t0 = time.time()
E = enc.encode([texte[f] for f in faelle], batch_size=32, normalize_embeddings=True)
np.savez_compressed(os.path.join(AUS, f"vektoren-{name}.npz"), faelle=np.array(faelle), E=E.astype(np.float16))
print("fertig", name, E.shape, round(time.time() - t0, 1), "s", flush=True)
