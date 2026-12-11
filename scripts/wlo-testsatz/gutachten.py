#!/usr/bin/env python3
"""Blindes LLM-Gutachten Lehrkraftplan gegen App-Plan: Pakete schreiben und Ergebnisse auswerten.

  python3 -I scripts/wlo-testsatz/gutachten.py pakete  <paare.jsonl> <ordner>   # Runde 1 (ganzer Ablauf) und Runde 2 (Gerüst)
  python3 -I scripts/wlo-testsatz/gutachten.py auswerten <ordner> <ausgabe.json>

paare.jsonl kommt aus `npx tsx scripts/wlo-testsatz/messung.mts <label> <paare.jsonl>`.
Die Gutachter (je Paket ein Modelllauf) folgen AUFTRAG-GUTACHTEN.md bzw. AUFTRAG-GERUEST.md und schreiben
ergebnis-<n>.jsonl bzw. geruest-ergebnis-<n>.jsonl in denselben Ordner.
"""
import collections
import json
import os
import random
import re
import statistics
import sys


def pakete(paare, ordner, n1=8, n2=6):
    P = [json.loads(z) for z in open(paare, encoding="utf-8")]
    os.makedirs(ordner, exist_ok=True)
    s1 = {p["wlo_id"][:8]: p["a_ist"] for p in P}
    blind = [{"fall": p["wlo_id"][:8], "eingabe": p["eingabe"], "A": p["A"], "B": p["B"]} for p in P]
    for i in range(n1):
        with open(os.path.join(ordner, f"paket-{i+1}.jsonl"), "w", encoding="utf-8") as fh:
            fh.writelines(json.dumps(b, ensure_ascii=False) + "\n" for b in blind[i::n1])
    lk = lambda p: p["A"] if p["a_ist"] == "lehrkraft" else p["B"]
    ap = lambda p: p["B"] if p["a_ist"] == "lehrkraft" else p["A"]

    def ger(ph, mitzeit, app=False):
        out = []
        for i, x in enumerate(ph):
            m = x["methode"] or "(nicht benannt)"
            if app:
                m = re.sub(r"\s*\([^)]*\)\s*$", "", m)
            d = {"nr": i + 1, "sozialform": x["sozialform"].split("/")[0] if x["sozialform"] else None, "methode": m}
            if mitzeit:
                d["minuten"] = x["minuten"]
            out.append(d)
        return out

    rnd = random.Random(7)
    s2, g = {}, []
    for p in P:
        if sum(1 for x in lk(p) if x["methode"]) * 2 < len(lk(p)):
            continue
        mz = all(x["minuten"] for x in lk(p))
        a, l = ger(ap(p), mz, True), ger(lk(p), mz)
        app_a = rnd.random() < 0.5
        g.append({"fall": p["wlo_id"][:8], "eingabe": p["eingabe"], "A": a if app_a else l, "B": l if app_a else a})
        s2[p["wlo_id"][:8]] = "app" if app_a else "lehrkraft"
    for i in range(n2):
        with open(os.path.join(ordner, f"geruest-paket-{i+1}.jsonl"), "w", encoding="utf-8") as fh:
            fh.writelines(json.dumps(b, ensure_ascii=False) + "\n" for b in g[i::n2])
    json.dump({"ablauf": s1, "geruest": s2}, open(os.path.join(ordner, "schluessel.json"), "w"), indent=0)
    print(len(P), "Paare,", len(g), "Gerüste")


def lese(ordner, praefix):
    R = []
    i = 1
    while os.path.exists(os.path.join(ordner, f"{praefix}{i}.jsonl")):
        R += [json.loads(z) for z in open(os.path.join(ordner, f"{praefix}{i}.jsonl"), encoding="utf-8")]
        i += 1
    return R


def werte(R, schluessel, kriterien):
    def seite(e, wer):
        return e["A"] if (schluessel[e["fall"]] == "app") == (wer == "app") else e["B"]

    def sieger(e):
        if e["besser"] == "gleich":
            return "gleich"
        a = schluessel[e["fall"]]
        return a if e["besser"] == "A" else ("app" if a == "lehrkraft" else "lehrkraft")

    def erkannt(e):
        h = e.get("herkunft_vermutung")
        return "unklar" if h == "unklar" else ("richtig" if (h == "A") == (schluessel[e["fall"]] == "app") else "falsch")

    mittel = {}
    for k in kriterien:
        for wer in ("app", "lehrkraft"):
            v = [seite(e, wer)[k] for e in R if isinstance(seite(e, wer).get(k), (int, float))]
            mittel.setdefault(k, {})[wer] = round(statistics.mean(v), 2) if v else None
    return {
        "faelle": len(R),
        "sieger": dict(collections.Counter(sieger(e) for e in R)),
        "herkunft_erkannt": dict(collections.Counter(erkannt(e) for e in R)),
        "mittel": mittel,
        "maengel_app": dict(collections.Counter(m for e in R for m in seite(e, "app").get("maengel", [])).most_common()),
        "maengel_lehrkraft": dict(collections.Counter(m for e in R for m in seite(e, "lehrkraft").get("maengel", [])).most_common()),
        "unpassend_app": dict(collections.Counter(m for e in R for m in seite(e, "app").get("unpassende_methoden", [])).most_common(30)),
        "je_fall": {e["fall"]: {"sieger": sieger(e), "app_gesamt": seite(e, "app")["gesamt"],
                                "lehrkraft_gesamt": seite(e, "lehrkraft")["gesamt"], "begruendung": e["begruendung"]} for e in R},
    }


def auswerten(ordner, ziel):
    s = json.load(open(os.path.join(ordner, "schluessel.json")))
    out = {
        "ablauf": werte(lese(ordner, "ergebnis-"), s["ablauf"], ["ziel", "stufe", "logik", "zeit", "aktivierung", "umsetzbar", "gesamt"]),
        "geruest": werte(lese(ordner, "geruest-ergebnis-"), s["geruest"], ["passung", "stufe", "logik", "aktivierung", "zeit", "gesamt"]),
    }
    json.dump(out, open(ziel, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for k in ("ablauf", "geruest"):
        print(k, out[k]["faelle"], out[k]["sieger"], out[k]["herkunft_erkannt"])


if __name__ == "__main__":
    {"pakete": lambda: pakete(sys.argv[2], sys.argv[3]), "auswerten": lambda: auswerten(sys.argv[2], sys.argv[3])}[sys.argv[1]]()
