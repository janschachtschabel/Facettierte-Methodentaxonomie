"""Feinabgestimmter Sequenzklassifikator: ein gemeinsamer Encoder, je Ziel ein linearer Kopf (Mehraufgaben-Training).

  python scripts/kettenfix/mehrkopf_lauf.py <variante> <basismodell> <praefix> <texte.jsonl> [epochen] [lr] [lr_koepfe]
      [--oof=K --fold=I | --lesen=<texte2.jsonl>] [--tokenizer=bert] [--alle] [--speichern=<ordner>] [--daten=<datei>]
      [--zwischenstand=<datei.pt>] [--gewichte=satz:5,…] [--start=<ordner>]

Mean-Pooling, Summe der Kreuzentropien über die Ziele (fehlende Werte ausgelassen), AdamW, linearer Warmup 10 %,
Batch 16, max 384 Tokens, Seed 42 (anders mit --seed=N). Training nur auf split=train, Auswertung auf split=test.
Schreibt vorhersagen-<variante>.jsonl und metriken-<variante>.json nach evaluation/kettenfix/setfit/.

Mit --oof=K --fold=I (I = 0..K-1): K-fach-KV über split=train (StratifiedKFold nach `kette`, null als eigene Gruppe,
shuffle, Seed 42). Trainiert auf den übrigen Falten, sagt Falte I vorher und hängt deren Zeilen an
vorhersagen-<variante>.jsonl an (gleiches Format). Klassenlisten der Köpfe stammen aus dem ganzen train.
Keine Metrikdatei, keine Zeitmessung.

Mit --lesen=<texte2.jsonl> (`fall`, `text`): nach dem normalen Lauf (train → test, Metriken) zusätzlich die Fälle dieser
Datei lesen und als vorhersagen-<variante>-s2.jsonl (gleiches Format) schreiben.

Mit --tokenizer=bert: BertTokenizerFast aus vocab.txt mit do_lower_case=False statt AutoTokenizer und BertModel statt
AutoModel (für deepset/gbert-base: dessen AutoTokenizer bildet unter transformers 5 alle Wörter auf [UNK] ab, und die
config.json hat keinen model_type).

Mit --architektur=electra: ElectraModel statt AutoModel oder BertModel (für GELECTRA mit --tokenizer=bert).
Mit --schritte=N: Zeitprobe. Trainiert nur N Schritte, meldet Sekunden je Schritt und schreibt keine Ergebnisse.
Mit --geraet=cuda: auf der Grafikkarte trainieren und lesen, gerechnet in bfloat16 (Gewichte bleiben fp32). Standard: cpu.
Umgebungsvariable THREADS begrenzt die CPU-Threads (Standard: Hälfte der logischen Kerne).

Mit --ziele=a,b: zusätzliche Köpfe für diese Felder in labels (Fälle ohne Wert zählen dort nicht). Sind die Etiketten eines
Felds Listen, hat es mehrere Werte je Fall: binäre Kreuzentropie je Klasse (summiert) statt Softmax, vorhergesagt wird jede Klasse
ab p 0,5, die Vorhersage steht als {"werte": […], "p": {Klasse: p}}. Eine leere Liste heißt „keiner der Werte“.
Die Metrikdatei nennt unter „nachweis“ Prüfsummen der Daten, Softwarestand, Commit, Modellfassung und Aufruf.
Mit --daten=<datei.jsonl>: andere Falldatei im Format von daten.jsonl (Standard: daten.jsonl).
Mit --zwischenstand=<datei.pt>: nach jeder Epoche Modell, Optimierer und Zufallszustände ablegen; liegt die Datei beim
Start schon vor, dort weitermachen. Je Lauf eine eigene Datei; sie wird gelöscht, sobald die Ergebnisse geschrieben sind.
Mit --gewichte=satz:5,anderer:2: Fälle dieser Sätze (Feld `satz`) zählen im Verlust entsprechend stärker, Mittel aller Fälle 1.
Mit --start=<ordner>: mit einem per --speichern abgelegten Modell weitermachen (Encoder, Köpfe, Klassenlisten) statt vom
Basismodell. Mit 0 Epochen liest der Lauf damit nur split=test.
Mit --alle: Training auf allen Fällen mit Werten (train + test), danach keine Auswertung (für das Einsatzmodell).
Mit --speichern=<ordner>: nach dem Training Encoder, Tokenizer, Köpfe (koepfe.pt) und koepfe.json (Ziel → Klassen in
Ausgabereihenfolge, Pooling, max_len, Präfix) dort ablegen. Gewichte nie committen.
"""
import json
import os
import random
import statistics
import sys
import time

import numpy as np
import torch
from sklearn.metrics import accuracy_score, f1_score
from transformers import (AutoModel, AutoTokenizer, BertModel, BertTokenizerFast, ElectraModel,
                          get_linear_schedule_with_warmup)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "vergleich"))
from laufhilfen import fallgewichte, gewichte_lesen, klassen_je_ziel, laufangaben, mehrfach_vorhersage, mehrfach_werte, vektor  # noqa: E402

schalter = dict((a[2:] + "=").split("=")[:2] if "=" not in a else a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--"))
argv = [a for a in sys.argv if not a.startswith("--")]
variante, basis, praefix, texte_datei = argv[1:5]
EPOCHEN = int(argv[5]) if len(argv) > 5 else 4
LR = float(argv[6]) if len(argv) > 6 else 5e-5
LR_KOPF = float(argv[7]) if len(argv) > 7 else LR
OOF, FOLD = int(schalter.get("oof", 0)), int(schalter.get("fold", -1))
LESEN = schalter.get("lesen")
HIER = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
AUS = os.path.join(HIER, "evaluation", "kettenfix", "setfit")
ZIELE = ["ausgangspunkt", "arbeitsgegenstand", "hauptarbeitsform", "stundenprodukt", "stundenfunktion", "sozialform",
         "vorlauf", "zielart", "handlung", "kette"]
ZIELE += [z for z in schalter.get("ziele", "").split(",") if z]
SEED = int(schalter.get("seed", 42))
PROBE = int(schalter.get("schritte", 0))
THREADS = int(os.environ.get("THREADS", os.cpu_count() // 2 or 1))
GERAET = torch.device(schalter.get("geraet", "cpu"))
GPU = GERAET.type == "cuda"
random.seed(SEED), np.random.seed(SEED), torch.manual_seed(SEED)
torch.set_num_threads(THREADS)

texte = {json.loads(z)["fall"]: praefix + json.loads(z)["text"] for z in open(texte_datei, encoding="utf8")}
daten = [json.loads(z) for z in open(schalter.get("daten") or os.path.join(AUS, "daten.jsonl"), encoding="utf8")]
train = [d for d in daten if d["split"] == "train"]
test = [d for d in daten if d["split"] == "test"]
ALLE = "alle" in schalter
if ALLE:
    train = list(daten)
klassen, MEHRFACH = klassen_je_ziel(train, ZIELE)
START = schalter.get("start")
if START:
    with open(os.path.join(START, "koepfe.json"), encoding="utf8") as f:
        _start = json.load(f)
    if _start["ziele"] != ZIELE:
        sys.exit(f"--start: Das Modell hat andere Ziele: {_start['ziele']}")
    klassen, MEHRFACH = _start["klassen"], _start["mehrfach"]
GEWICHTE = gewichte_lesen(schalter.get("gewichte", ""))
gewicht = dict(zip((d["fall"] for d in train), fallgewichte(train, GEWICHTE))) if GEWICHTE else None
nachweis = laufangaben([schalter.get("daten") or os.path.join(AUS, "daten.jsonl"), texte_datei, *([LESEN] if LESEN else []),
                        *([os.path.join(START, n) for n in ("model.safetensors", "koepfe.pt")] if START else [])],
                       ["torch", "transformers", "tokenizers", "numpy", "scikit-learn"], sys.argv)
extra = []
if LESEN:
    extra = [{"fall": x["fall"], "labels": {}} for x in map(json.loads, open(LESEN, encoding="utf8"))]
    texte.update({x["fall"]: praefix + x["text"] for x in map(json.loads, open(LESEN, encoding="utf8"))})
if OOF:
    from sklearn.model_selection import StratifiedKFold
    gruppen = [str(d["labels"].get("kette")) for d in train]
    falten = list(StratifiedKFold(n_splits=OOF, shuffle=True, random_state=42).split(np.zeros(len(train)), gruppen))
    tr_idx, te_idx = falten[FOLD]
    train, test = [train[i] for i in tr_idx], [train[i] for i in te_idx]
    print(f"Falte {FOLD + 1}/{OOF}: train {len(train)}, vorhersagen {len(test)}", flush=True)


def ziel_ids(d):
    return [klassen[z].index(d["labels"][z]) if z not in MEHRFACH and d["labels"].get(z) in klassen[z] else -100 for z in ZIELE]


def mehrfach_verlust(ausgabe, ds, z):
    """Summe der binären Kreuzentropien über die Klassen, gemittelt über die Fälle mit bekanntem Etikett."""
    bekannt = [(j, v) for j, d in enumerate(ds) if (v := vektor(d["labels"].get(z), klassen[z])) is not None]
    if not bekannt:
        return 0
    j, y = zip(*bekannt)
    je_fall = torch.nn.functional.binary_cross_entropy_with_logits(ausgabe[list(j)], torch.tensor(y, device=ausgabe.device),
                                                                   reduction="none").sum(1)
    if gewicht:
        je_fall = je_fall * torch.tensor([gewicht[ds[i]["fall"]] for i in j], device=ausgabe.device)
    return je_fall.sum() / len(j)


def einfach_verlust(ausgabe, y, ds):
    """Kreuzentropie, gemittelt über die Fälle mit bekanntem Etikett; mit --gewichte zählt jeder Fall mit seinem Gewicht."""
    if not gewicht:
        return ce(ausgabe, y)
    w = torch.tensor([gewicht[d["fall"]] for d in ds], device=ausgabe.device)
    return (torch.nn.functional.cross_entropy(ausgabe, y, ignore_index=-100, reduction="none") * w).sum() / (y != -100).sum()


if schalter.get("tokenizer") == "bert":
    tok = BertTokenizerFast.from_pretrained(basis, do_lower_case=False)
else:
    tok = AutoTokenizer.from_pretrained(basis)
_probe = tok("Die Schülerinnen erarbeiten in Gruppenarbeit eine Präsentation.")["input_ids"]
print("Tokenizer", type(tok).__name__, "UNK im Probesatz:", sum(i == tok.unk_token_id for i in _probe), "von", len(_probe),
      flush=True)


ENCODER = (ElectraModel if schalter.get("architektur") == "electra"
           else BertModel if schalter.get("tokenizer") == "bert" else AutoModel)


class Modell(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.enc = ENCODER.from_pretrained(START or basis)
        h = self.enc.config.hidden_size
        self.drop = torch.nn.Dropout(0.1)
        self.koepfe = torch.nn.ModuleList([torch.nn.Linear(h, len(klassen[z])) for z in ZIELE])

    def forward(self, **x):
        o = self.enc(**x).last_hidden_state
        m = x["attention_mask"].unsqueeze(-1).float()
        v = self.drop((o * m).sum(1) / m.sum(1))
        return [k(v) for k in self.koepfe]


def batch(ds):
    x = tok([texte[d["fall"]] for d in ds], padding=True, truncation=True, max_length=384, return_tensors="pt")
    return {k: v.to(GERAET) for k, v in x.items() if k in ("input_ids", "attention_mask")}


def rechnen(ds):
    """Ausgaben der Köpfe für einen Stapel, auf der Grafikkarte in bfloat16."""
    with torch.autocast(GERAET.type, dtype=torch.bfloat16, enabled=GPU):
        out = model(**batch(ds))
    return [o.float() for o in out] if GPU else out


model = Modell().to(GERAET)
if START:
    model.koepfe.load_state_dict(torch.load(os.path.join(START, "koepfe.pt"), map_location=GERAET, weights_only=True))
opt = torch.optim.AdamW([{"params": model.enc.parameters(), "lr": LR}, {"params": model.koepfe.parameters(), "lr": LR_KOPF}],
                        weight_decay=0.01)
schritte = EPOCHEN * ((len(train) + 15) // 16)
sched = get_linear_schedule_with_warmup(opt, int(0.1 * schritte), schritte)
ce = torch.nn.CrossEntropyLoss(ignore_index=-100)
STAND = schalter.get("zwischenstand")
start_ep, vorher = 0, 0.0
if STAND and os.path.exists(STAND):
    st = torch.load(STAND, weights_only=False, map_location="cpu")
    model.load_state_dict(st["model"]), opt.load_state_dict(st["opt"]), sched.load_state_dict(st["sched"])
    random.setstate(st["random"]), torch.set_rng_state(st["torch"])
    if GPU:
        torch.cuda.set_rng_state(st["cuda"], GERAET)
    start_ep, vorher = st["epoche"], st["zeit"]
    del st
    print(f"weiter ab Epoche {start_ep + 1}", flush=True)
t0 = time.time() - vorher
for ep in range(start_ep, EPOCHEN):
    model.train()
    idx = list(range(len(train)))
    random.shuffle(idx)
    summe = 0.0
    for i in range(0, len(idx), 16):
        ds = [train[j] for j in idx[i:i + 16]]
        y = torch.tensor([ziel_ids(d) for d in ds]).to(GERAET)
        out = rechnen(ds)
        loss = sum(einfach_verlust(o, y[:, k], ds) for k, o in enumerate(out) if (y[:, k] != -100).any())
        loss = loss + sum(mehrfach_verlust(out[ZIELE.index(z)], ds, z) for z in MEHRFACH)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step(), sched.step(), opt.zero_grad()
        summe += float(loss.detach())
        if PROBE and i // 16 + 1 == PROBE:
            print(f"Zeitprobe {variante}: {(time.time() - t0) / PROBE:.2f} s je Schritt, Verlust {summe / PROBE:.3f}, "
                  f"ganzer Lauf etwa {schritte * (time.time() - t0) / PROBE / 3600:.1f} h", flush=True)
            sys.exit(0)
    print(f"Epoche {ep + 1}: Verlust {summe / ((len(idx) + 15) // 16):.3f}, {time.time() - t0:.0f} s", flush=True)
    if STAND and ep + 1 < EPOCHEN:
        torch.save({"model": model.state_dict(), "opt": opt.state_dict(), "sched": sched.state_dict(), "epoche": ep + 1,
                    "zeit": time.time() - t0, "random": random.getstate(), "torch": torch.get_rng_state(),
                    **({"cuda": torch.cuda.get_rng_state(GERAET)} if GPU else {})}, STAND + ".neu")
        os.replace(STAND + ".neu", STAND)
t_train = time.time() - t0

model.eval()
if schalter.get("speichern"):
    ziel_ordner = schalter["speichern"]
    os.makedirs(ziel_ordner, exist_ok=True)
    model.enc.save_pretrained(ziel_ordner)
    tok.save_pretrained(ziel_ordner)
    torch.save(model.koepfe.state_dict(), os.path.join(ziel_ordner, "koepfe.pt"))
    with open(os.path.join(ziel_ordner, "koepfe.json"), "w", encoding="utf8") as f:
        json.dump({"basismodell": basis, "variante": variante, "ziele": ZIELE, "klassen": klassen, "mehrfach": MEHRFACH, "pooling": "mean",
                   "max_len": 384, "praefix": praefix, "tokenizer": schalter.get("tokenizer", "auto"),
                   "seed": SEED, "trainingsfaelle": len(train), "epochen": EPOCHEN, "lr": LR, "lr_koepfe": LR_KOPF,
                   "gewichte": GEWICHTE, "start": _start["variante"] if START else None},
                  f, ensure_ascii=False, indent=1)
    print("gespeichert in", ziel_ordner, flush=True)
if ALLE:
    if STAND and os.path.exists(STAND):
        os.remove(STAND)
    print("fertig (alle)", variante, round(t_train), "s", flush=True)
    sys.exit(0)


def lesen(ds):
    pr = {z: [] for z in ZIELE}
    with torch.no_grad():
        for i in range(0, len(ds), 32):
            out = rechnen(ds[i:i + 32])
            for k, z in enumerate(ZIELE):
                pr[z].extend((torch.sigmoid(out[k]) if z in MEHRFACH else torch.softmax(out[k], -1)).cpu().numpy())
    return pr


def vorhersage(z, p):
    if z in MEHRFACH:
        return mehrfach_vorhersage(p, klassen[z])
    o = p.argsort()[::-1]
    return {"wert": klassen[z][o[0]], "p": round(float(p[o[0]]), 4), "top3": [[klassen[z][i], round(float(p[i]), 4)] for i in o[:3]]}


def schreiben(datei, ds, pr, modus="w"):
    with open(os.path.join(AUS, datei), modus, encoding="utf8") as f:
        for j, d in enumerate(ds):
            zeile = {"fall": d["fall"]}
            for z in ZIELE:
                zeile[z] = vorhersage(z, pr[z][j])
            f.write(json.dumps(zeile, ensure_ascii=False) + "\n")


probs = lesen(test)
if OOF:
    schreiben(f"vorhersagen-{variante}.jsonl", test, probs, "a")
    if STAND and os.path.exists(STAND):
        os.remove(STAND)
    print(f"fertig Falte {FOLD + 1}/{OOF}", variante, round(t_train), "s", flush=True)
    sys.exit(0)
with torch.no_grad():
    zeiten = {}
    for name, n in [("1thread", 1), ("alle", THREADS)]:
        torch.set_num_threads(n)
        ms = []
        for d in test[:100]:
            t = time.perf_counter()
            rechnen([d])
            if GPU:
                torch.cuda.synchronize(GERAET)
            ms.append((time.perf_counter() - t) * 1000)
        zeiten[name] = round(statistics.median(ms), 1)

zeilen = {d["fall"]: {"fall": d["fall"]} for d in test}
ergebnis = {}
for z in ZIELE:
    yt, yp = [], []
    for d, p in zip(test, probs[z]):
        v = zeilen[d["fall"]][z] = vorhersage(z, p)
        if d["labels"].get(z) is not None:
            yt.append(d["labels"][z])
            yp.append(v["werte" if z in MEHRFACH else "wert"])
    if not yt:  # Ziel ohne einen einzigen Testfall mit Wert
        continue
    if z in MEHRFACH:
        ergebnis[z] = {"klassen": len(klassen[z]), **mehrfach_werte(yt, yp)}
        print(z, ergebnis[z], flush=True)
        continue
    ergebnis[z] = {"n_test": len(yt), "klassen": len(klassen[z]), "genauigkeit": round(accuracy_score(yt, yp), 4),
                   "makro_f1": round(f1_score(yt, yp, average="macro", zero_division=0), 4),
                   "mehrheitsklasse_genauigkeit": round(max(yt.count(k) for k in set(yt)) / len(yt), 4)}
    print(z, ergebnis[z], flush=True)
with open(os.path.join(AUS, f"vorhersagen-{variante}.jsonl"), "w", encoding="utf8") as f:
    for d in test:
        f.write(json.dumps(zeilen[d["fall"]], ensure_ascii=False) + "\n")
groesse = sum(p.numel() * p.element_size() for p in model.parameters()) / 1e6
with open(os.path.join(AUS, f"metriken-{variante}.json"), "w", encoding="utf8") as f:
    json.dump({"variante": variante, "basismodell": basis, "praefix": praefix, "seed": SEED, "geraet": GERAET.type,
               "gewichte": GEWICHTE, "start": _start["variante"] if START else None,
               "verfahren": f"gemeinsamer Encoder + {len(ZIELE)} Köpfe, Mean-Pooling, {EPOCHEN} Epochen, lr {LR}, lr Köpfe {LR_KOPF}, Batch 16",
               "trainingszeit_s": round(t_train, 1), "inferenz_ms_median": zeiten, "groesse_mb": round(groesse, 1),
               "faelle": {"train": len(train), "test": len(test)},
               "nachweis": {**nachweis, "modellfassung": getattr(model.enc.config, "_commit_hash", None),
                            "grafikkarte": torch.cuda.get_device_name(GERAET) if GPU else None},
               "ziele": ergebnis}, f, ensure_ascii=False, indent=1)
if extra:
    torch.set_num_threads(THREADS)
    schreiben(f"vorhersagen-{variante}-s2.jsonl", extra, lesen(extra))
    print("gelesen:", len(extra), "Zusatzfälle", flush=True)
if STAND and os.path.exists(STAND):
    os.remove(STAND)
print("fertig", variante, round(t_train), "s", zeiten, flush=True)
