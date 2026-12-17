"""Eingefrorener Encoder + LogisticRegression je Ziel (SetFit ohne Kontrastschritt, num_iterations=0).

  python scripts/kettenfix/kopf_lauf.py <variante> <basismodell> <praefix> <texte.jsonl>

Kodiert alle Texte einmal (normalisiert, max 384 Tokens), trainiert je Ziel LogisticRegression auf split=train
(C per 5-fach-KV innerhalb train aus {0.5, 2, 8, 32}, Seed 42) und schreibt vorhersagen-<variante>.jsonl und
metriken-<variante>.json nach evaluation/kettenfix/setfit/.
"""
import json
import os
import statistics
import sys
import time

import numpy as np
import torch
from sentence_transformers import SentenceTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import GridSearchCV, StratifiedKFold

variante, basis, praefix, texte_datei = sys.argv[1:5]
HIER = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
AUS = os.path.join(HIER, "evaluation", "kettenfix", "setfit")
ZIELE = ["ausgangspunkt", "arbeitsgegenstand", "hauptarbeitsform", "stundenprodukt", "stundenfunktion", "sozialform",
         "vorlauf", "zielart", "handlung", "kette"]
texte = {json.loads(z)["fall"]: praefix + json.loads(z)["text"] for z in open(texte_datei, encoding="utf8")}
daten = [json.loads(z) for z in open(os.path.join(AUS, "daten.jsonl"), encoding="utf8")]
train = [d for d in daten if d["split"] == "train"]
test = [d for d in daten if d["split"] == "test"]

torch.set_num_threads(os.cpu_count() // 2 or 1)
enc = SentenceTransformer(basis)
enc.max_seq_length = 384
faelle = [d["fall"] for d in daten]
t0 = time.time()
E = enc.encode([texte[f] for f in faelle], batch_size=32, normalize_embeddings=True)
t_kod = time.time() - t0
vek = dict(zip(faelle, E))
groesse = sum(p.numel() * p.element_size() for p in enc.parameters()) / 1e6

zeiten = {}
for name, n in [("1thread", 1), ("alle", os.cpu_count() // 2 or 1)]:
    torch.set_num_threads(n)
    ms = []
    for d in test[:100]:
        t = time.perf_counter()
        enc.encode([texte[d["fall"]]], normalize_embeddings=True)
        ms.append((time.perf_counter() - t) * 1000)
    zeiten[name] = round(statistics.median(ms), 1)

ergebnis, zeilen = {}, {}
for ziel in ZIELE:
    tr = [d for d in train if d["labels"].get(ziel) is not None]
    te = [d for d in test if d["labels"].get(ziel) is not None]
    X = np.array([vek[d["fall"]] for d in tr])
    y = [d["labels"][ziel] for d in tr]
    # KV nur, wenn jede Klasse mindestens 5 Beispiele hat; sonst Klassen mit < 5 für die Faltung zusammenfassen geht nicht,
    # darum KV mit so vielen Falten, wie die kleinste Klasse erlaubt (mindestens 2), sonst festes C=8
    kleinste = min(y.count(k) for k in set(y))
    t0 = time.time()
    if kleinste >= 2:
        cv = StratifiedKFold(n_splits=min(5, kleinste), shuffle=True, random_state=42)
        gs = GridSearchCV(LogisticRegression(max_iter=3000), {"C": [0.5, 2, 8, 32]}, cv=cv, scoring="f1_macro")
        gs.fit(X, y)
        clf, C = gs.best_estimator_, gs.best_params_["C"]
    else:
        C = 8
        clf = LogisticRegression(max_iter=3000, C=C).fit(X, y)
    t_train = time.time() - t0
    klassen = list(clf.classes_)
    P = clf.predict_proba(np.array([vek[d["fall"]] for d in te]))
    yt = [d["labels"][ziel] for d in te]
    yp = []
    for d, p in zip(te, P):
        o = p.argsort()[::-1]
        yp.append(klassen[o[0]])
        zeilen.setdefault(d["fall"], {"fall": d["fall"]})[ziel] = {
            "wert": klassen[o[0]], "p": round(float(p[o[0]]), 4), "top3": [[klassen[i], round(float(p[i]), 4)] for i in o[:3]]}
    ergebnis[ziel] = {"n_train": len(tr), "n_test": len(te), "klassen": len(klassen), "C": C,
                      "unbekannt_im_test": sorted({v for v in yt if v not in klassen}),
                      "genauigkeit": round(accuracy_score(yt, yp), 4),
                      "makro_f1": round(f1_score(yt, yp, average="macro", zero_division=0), 4),
                      "mehrheitsklasse_genauigkeit": round(max(yt.count(k) for k in set(yt)) / len(yt), 4),
                      "trainingszeit_kopf_s": round(t_train, 1)}
    print(ziel, ergebnis[ziel], flush=True)

with open(os.path.join(AUS, f"vorhersagen-{variante}.jsonl"), "w", encoding="utf8") as f:
    for d in test:
        if d["fall"] in zeilen:
            f.write(json.dumps(zeilen[d["fall"]], ensure_ascii=False) + "\n")
with open(os.path.join(AUS, f"metriken-{variante}.json"), "w", encoding="utf8") as f:
    json.dump({"variante": variante, "basismodell": basis, "praefix": praefix, "verfahren": "eingefroren + LogisticRegression",
               "kodierzeit_960_texte_s": round(t_kod, 1), "inferenz_ms_median": zeiten, "groesse_mb": round(groesse, 1),
               "ziele": ergebnis}, f, ensure_ascii=False, indent=1)
print("fertig", variante, zeiten, flush=True)
