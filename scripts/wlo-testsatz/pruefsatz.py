#!/usr/bin/env python3
"""Zurückgehaltener Prüfsatz: Reihenfolge ziehen und Fälle zusammenführen.

Aufruf (aus dem Repo-Wurzelordner):
  python -I scripts/wlo-testsatz/pruefsatz.py ziehen <datenordner>
  python -I scripts/wlo-testsatz/pruefsatz.py zusammen

ziehen: alle Kandidaten aus korpus-uebersicht.csv (kandidat=1), die weder in daten/faelle/
noch in daten/verworfen.csv vorkommen, geschichtet nach Fachbereich × Stufe in eine Lesereihenfolge
bringen (Startwert 20261213). Jede Zelle wird gemischt; ihre Einträge werden gleichmäßig über die
Reihenfolge verteilt (Rang (i+0,5)/Zellgröße), so dass jedes Anfangsstück die Zellanteile ungefähr hält.
Schreibt <datenordner>/pruefsatz-reihenfolge.txt.

zusammen: daten/pruefsatz/*.json mit verlaufsplan=true nach apps/server/test/wlo-real/pruefsatz.json
(Liste, sortiert nach wlo_id) und die übrigen nach daten/pruefsatz-verworfen.csv.
"""
import csv
import glob
import json
import os
import random
import sys
from collections import Counter, defaultdict

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HIER))
DATEN = os.path.join(HIER, "daten")
SEED = 20261213


def uebersicht():
    with open(os.path.join(DATEN, "korpus-uebersicht.csv"), encoding="utf-8") as fh:
        return {z["wlo_id"]: z for z in csv.DictReader(fh)}


def ziehen(ordner):
    ue = uebersicht()
    belegt = {os.path.basename(p)[:-5] for p in glob.glob(os.path.join(DATEN, "faelle", "*.json"))}
    with open(os.path.join(DATEN, "verworfen.csv"), encoding="utf-8") as fh:
        belegt |= {z["wlo_id"] for z in csv.DictReader(fh)}
    k = [z for z in ue.values() if z["kandidat"] == "1" and z["wlo_id"] not in belegt]
    zellen = defaultdict(list)
    for z in k:
        zellen[(z["fachbereich"], z["stufe"])].append(z["wlo_id"])
    rnd = random.Random(SEED)
    rang = []
    for c in sorted(zellen):
        v = sorted(zellen[c])
        rnd.shuffle(v)
        rang += [((i + 0.5) / len(v), rnd.random(), nid) for i, nid in enumerate(v)]
    rang.sort()
    with open(os.path.join(ordner, "pruefsatz-reihenfolge.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(r[2] for r in rang) + "\n")
    print("übrige Kandidaten", len(k))
    print("Zellen", sorted(((c, len(v)) for c, v in zellen.items()), key=lambda x: -x[1]))


def zusammen():
    ue = uebersicht()
    plaene, verworfen = [], []
    for p in sorted(glob.glob(os.path.join(DATEN, "pruefsatz", "*.json"))):
        f = json.load(open(p, encoding="utf-8"))
        if f.get("verlaufsplan"):
            plaene.append(f)
        else:
            z = ue.get(f["wlo_id"], {})
            grund = f.get("grund_kein_plan") or ""
            verworfen.append({"wlo_id": f["wlo_id"], "titel": f.get("titel") or z.get("titel", ""),
                              "fachbereich": z.get("fachbereich", ""), "stufe": z.get("stufe", ""),
                              "kategorie": grund.split(":", 1)[0].strip(), "grund": grund})
    plaene.sort(key=lambda f: f["wlo_id"])
    ziel = os.path.join(ROOT, "apps", "server", "test", "wlo-real", "pruefsatz.json")
    with open(ziel, "w", encoding="utf-8") as fh:
        json.dump(plaene, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    with open(os.path.join(DATEN, "pruefsatz-verworfen.csv"), "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["wlo_id", "titel", "fachbereich", "stufe", "kategorie", "grund"])
        w.writeheader()
        w.writerows(sorted(verworfen, key=lambda z: z["wlo_id"]))
    print("Verlaufspläne", len(plaene), "verworfen", len(verworfen))
    print("Gründe", Counter(z["kategorie"] for z in verworfen).most_common())
    print("Stufe", Counter(f["eingabe"]["stufe"] for f in plaene).most_common())
    print("Fachbereich", Counter(ue.get(f["wlo_id"], {}).get("fachbereich") for f in plaene).most_common())


if __name__ == "__main__":
    if sys.argv[1] == "ziehen":
        ziehen(sys.argv[2])
    else:
        zusammen()
