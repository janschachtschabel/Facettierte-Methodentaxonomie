#!/usr/bin/env python3
"""Korpusübersicht und geschichtete Stichprobe für den WLO-Testsatz.

Aufruf (aus dem Repo-Wurzelordner):
  python -I scripts/wlo-testsatz/uebersicht.py <datenordner> [--stichprobe N]

Liest <datenordner>/meta.jsonl und <datenordner>/texte.jsonl (von konvertiere.py).
Schreibt scripts/wlo-testsatz/daten/korpus-uebersicht.csv (nur Metadaten und Zählwerte)
und mit --stichprobe <datenordner>/stichprobe.txt sowie <datenordner>/ersatz.txt.
"""
import csv
import json
import os
import random
import sys
from collections import Counter, defaultdict

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HIER))
SEED = 20261211

STUFE = {
    "grundschule": "primar", "sekundarstufe_1": "sek1", "sekundarstufe_2": "sek2",
    "berufliche_bildung": "berufsbildung", "hochschule": "hochschule", "fortbildung": "erwachsenenbildung",
    "erwachsenenbildung": "erwachsenenbildung", "foerderschule": "foerder", "elementarbereich": "sonst",
}


def fachbereiche():
    d = json.load(open(os.path.join(ROOT, "data", "crosswalk", "oeh-faecher.json"), encoding="utf-8"))
    return {e["uri"]: e.get("fachbereich") for e in d["schulfaecher"]}


def stufe_von(meta):
    werte = [w.rsplit("/", 1)[-1] for w in meta["p"].get("ccm:educationalcontext", [])]
    st = [STUFE.get(w, "sonst") for w in werte]
    for bevorzugt in ("sek1", "primar", "sek2", "berufsbildung", "hochschule", "erwachsenenbildung", "foerder"):
        if bevorzugt in st:
            return bevorzugt
    return "unbekannt"


def ist_kandidat(sig):
    return sig["phasen"] >= 2 and (sig["zeiten"] >= 2 or sig["verlauf"])


def main():
    ordner = sys.argv[1]
    n = int(sys.argv[sys.argv.index("--stichprobe") + 1]) if "--stichprobe" in sys.argv else 0
    fb = fachbereiche()
    meta = {}
    for z in open(os.path.join(ordner, "meta.jsonl"), encoding="utf-8"):
        r = json.loads(z)
        meta[r["id"]] = r
    texte = {}
    for z in open(os.path.join(ordner, "texte.jsonl"), encoding="utf-8"):
        r = json.loads(z)
        texte[r["id"]] = {"zeichen": r["zeichen"], "signale": r["signale"],
                          "dokument": any(not q.endswith(".html") for q in r["quellen"])}
    os.makedirs(os.path.join(HIER, "daten"), exist_ok=True)
    zeilen = []
    for nid, m in meta.items():
        t = texte.get(nid, {"zeichen": 0, "signale": {"phasen": 0, "sozial": 0, "zeiten": 0, "verlauf": False}, "dokument": False})
        bereiche = sorted({fb.get(u) for u in m["p"].get("ccm:taxonid", []) if fb.get(u)})
        zeilen.append({
            "wlo_id": nid, "abruftyp": m["abruftyp"],
            "titel": ((m["p"].get("cclom:title") or [m.get("name") or ""])[0])[:160],
            "anbieter": "; ".join(m["p"].get("ccm:oeh_publisher_combined", []))[:80],
            "fach": "; ".join(m["p"].get("ccm:taxonid_DISPLAYNAME", []))[:80],
            "fachbereich": bereiche[0] if len(bereiche) == 1 else ("mehrere" if bereiche else "unbekannt"),
            "stufe": stufe_von(m),
            "lizenz": (m["p"].get("ccm:commonlicense_key") or [""])[0],
            "zeichen": t["zeichen"], "dokument": int(t["dokument"]),
            "phasen": t["signale"]["phasen"], "sozial": t["signale"]["sozial"],
            "zeiten": t["signale"]["zeiten"], "verlauf": int(bool(t["signale"]["verlauf"])),
            "kandidat": int(m["abruftyp"] == "unterrichtsplan" and ist_kandidat(t["signale"])),
            "url": (m["p"].get("ccm:wwwurl") or [""])[0],
        })
    zeilen.sort(key=lambda z: (z["abruftyp"], z["wlo_id"]))
    with open(os.path.join(HIER, "daten", "korpus-uebersicht.csv"), "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(zeilen[0]))
        w.writeheader()
        w.writerows(zeilen)
    k = [z for z in zeilen if z["kandidat"]]
    print("Einträge", Counter(z["abruftyp"] for z in zeilen))
    print("Kandidaten", len(k), "davon mit Dokument", sum(z["dokument"] for z in k))
    print("Fachbereich", Counter(z["fachbereich"] for z in k).most_common())
    print("Stufe", Counter(z["stufe"] for z in k).most_common())
    if not n:
        return
    zellen = defaultdict(list)
    for z in k:
        zellen[(z["fachbereich"], z["stufe"])].append(z["wlo_id"])
    rnd = random.Random(SEED)
    for v in zellen.values():
        v.sort()
        rnd.shuffle(v)
    quote = {c: max(2, round(n * len(v) / len(k))) if len(v) >= 2 else len(v) for c, v in zellen.items()}
    while sum(quote.values()) > n:  # größte Zelle kürzen, bis N erreicht
        c = max(quote, key=lambda c: quote[c])
        quote[c] -= 1
    wahl = [i for c, v in sorted(zellen.items()) for i in v[: quote[c]]]
    rest = [i for c, v in sorted(zellen.items()) for i in v[quote[c]:]]
    rnd.shuffle(rest)
    open(os.path.join(ordner, "stichprobe.txt"), "w").write("\n".join(sorted(wahl)) + "\n")
    open(os.path.join(ordner, "ersatz.txt"), "w").write("\n".join(rest[:40]) + "\n")
    print("Stichprobe", len(wahl), "Ersatz", min(40, len(rest)))


if __name__ == "__main__":
    main()
