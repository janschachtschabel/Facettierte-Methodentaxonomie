"""SetFit je Ziel (Auftrag evaluation/kettenfix/setfit/AUFTRAG-PC.md).

  python scripts/kettenfix/setfit_lauf.py <variante> <basismodell> <praefix> <texte.jsonl> <modellordner>

Trainiert je Ziel ein SetFit-Modell (Kopf LogisticRegression, num_iterations 20, 1 Epoche, Seed 42) auf split=train,
sagt split=test vorher und schreibt evaluation/kettenfix/setfit/vorhersagen-<variante>.jsonl sowie
evaluation/kettenfix/setfit/metriken-<variante>.json (Genauigkeit, Makro-F1, Zeiten, Größe).
Umgebung: SETFIT_MAX_STEPS deckelt die Kontrastschritte (CPU-Zeit), SETFIT_ZIELE wählt Ziele (Komma-Liste).
Ein Ziel, dessen Datei schon in <modellordner>/<variante>/<ziel>.json steht, wird übersprungen (Wiederaufnahme).
"""
import json
import os
import statistics
import sys
import time

import torch
from datasets import Dataset
from setfit import SetFitModel, Trainer, TrainingArguments
from sklearn.metrics import accuracy_score, f1_score

variante, basis, praefix, texte_datei, modellordner = sys.argv[1:6]
HIER = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
AUS = os.path.join(HIER, "evaluation", "kettenfix", "setfit")
ZIELE = ["ausgangspunkt", "arbeitsgegenstand", "hauptarbeitsform", "stundenprodukt", "stundenfunktion", "sozialform",
         "vorlauf", "zielart", "handlung", "kette"]
if os.environ.get("SETFIT_ZIELE"):
    ZIELE = os.environ["SETFIT_ZIELE"].split(",")
MAX_STEPS = int(os.environ.get("SETFIT_MAX_STEPS", "-1"))

texte = {}
with open(texte_datei, encoding="utf8") as f:
    for z in f:
        d = json.loads(z)
        texte[d["fall"]] = praefix + d["text"]
daten = [json.loads(z) for z in open(os.path.join(AUS, "daten.jsonl"), encoding="utf8")]
train = [d for d in daten if d["split"] == "train"]
test = [d for d in daten if d["split"] == "test"]
zwischen = os.path.join(modellordner, variante)
os.makedirs(zwischen, exist_ok=True)


def groesse_mb(m):
    return sum(p.numel() * p.element_size() for p in m.model_body.parameters()) / 1e6


for ziel in ZIELE:
    ziel_datei = os.path.join(zwischen, f"{ziel}.json")
    if os.path.exists(ziel_datei):
        print(ziel, "schon fertig", flush=True)
        continue
    tr = [d for d in train if d["labels"].get(ziel) is not None]
    te = [d for d in test if d["labels"].get(ziel) is not None]
    klassen = sorted({d["labels"][ziel] for d in tr})
    ds = Dataset.from_dict({"text": [texte[d["fall"]] for d in tr], "label": [d["labels"][ziel] for d in tr]})
    torch.set_num_threads(os.cpu_count() // 2 or 1)
    model = SetFitModel.from_pretrained(basis, labels=klassen)
    args = TrainingArguments(num_iterations=20, num_epochs=1, batch_size=16, seed=42, max_length=384, max_steps=MAX_STEPS)
    t0 = time.time()
    Trainer(model=model, args=args, train_dataset=ds).train()
    t_train = time.time() - t0
    proba = model.predict_proba([texte[d["fall"]] for d in te], as_numpy=True)
    vorh = []
    for d, p in zip(te, proba):
        order = p.argsort()[::-1]
        vorh.append({"fall": d["fall"], "wert": klassen[order[0]], "p": round(float(p[order[0]]), 4),
                     "top3": [[klassen[i], round(float(p[i]), 4)] for i in order[:3]]})
    y = [d["labels"][ziel] for d in te]
    yp = [v["wert"] for v in vorh]
    # Inferenzzeit je Text: Median über 100 Testtexte, einzeln, 1 Thread bzw. alle Threads
    zeiten = {}
    for name, n in [("1thread", 1), ("alle", os.cpu_count() // 2 or 1)]:
        torch.set_num_threads(n)
        ms = []
        for d in te[:100]:
            t = time.perf_counter()
            model.predict_proba([texte[d["fall"]]])
            ms.append((time.perf_counter() - t) * 1000)
        zeiten[name] = round(statistics.median(ms), 1)
    erg = {"ziel": ziel, "n_train": len(tr), "n_test": len(te), "klassen": len(klassen),
           "unbekannt_im_test": sorted({v for v in y if v not in klassen}),
           "max_steps": MAX_STEPS, "genauigkeit": round(accuracy_score(y, yp), 4), "makro_f1": round(f1_score(y, yp, average="macro", zero_division=0), 4),
           "trainingszeit_s": round(t_train, 1), "inferenz_ms_median": zeiten, "groesse_mb": round(groesse_mb(model), 1),
           "vorhersagen": vorh}
    with open(ziel_datei, "w", encoding="utf8") as f:
        json.dump(erg, f, ensure_ascii=False)
    print(ziel, "acc", erg["genauigkeit"], "f1", erg["makro_f1"], "train", erg["trainingszeit_s"], "s", zeiten, flush=True)

# zusammenführen
alle = {z: json.load(open(os.path.join(zwischen, f"{z}.json"), encoding="utf8")) for z in ZIELE}
zeilen = {}
for z, e in alle.items():
    for v in e["vorhersagen"]:
        zeilen.setdefault(v["fall"], {"fall": v["fall"]})[z] = {"wert": v["wert"], "p": v["p"], "top3": v["top3"]}
with open(os.path.join(AUS, f"vorhersagen-{variante}.jsonl"), "w", encoding="utf8") as f:
    for d in test:
        if d["fall"] in zeilen:
            f.write(json.dumps(zeilen[d["fall"]], ensure_ascii=False) + "\n")
metr = {"variante": variante, "basismodell": basis, "praefix": praefix,
        "ziele": {z: {k: v for k, v in e.items() if k != "vorhersagen"} for z, e in alle.items()}}
with open(os.path.join(AUS, f"metriken-{variante}.json"), "w", encoding="utf8") as f:
    json.dump(metr, f, ensure_ascii=False, indent=1)
print("fertig", variante, flush=True)
