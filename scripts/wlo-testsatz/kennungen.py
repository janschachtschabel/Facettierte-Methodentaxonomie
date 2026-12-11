#!/usr/bin/env python3
"""Trägt den Methodenabgleich (daten/methoden-in-plaenen.csv) in apps/server/test/wlo-real/faelle.json ein:
referenz.phasen[].kennung bei Treffer, .aehnlich bei ähnlicher Methode. Aufruf: python3 -I scripts/wlo-testsatz/kennungen.py"""
import csv
import json
import os

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HIER))
ZIEL = os.path.join(ROOT, "apps", "server", "test", "wlo-real", "faelle.json")
abgleich = {}
with open(os.path.join(HIER, "daten", "methoden-in-plaenen.csv"), encoding="utf-8") as fh:
    for z in csv.DictReader(fh):
        abgleich[z["methode"].strip()] = (z["abgleich"], (z["kennung"] or "").split(";")[0].strip() or None)
faelle = json.load(open(ZIEL, encoding="utf-8"))
n = {"treffer": 0, "aehnlich": 0, "ohne": 0}
for f in faelle:
    for p in f["referenz"]["phasen"]:
        p.pop("kennung", None)
        p.pop("aehnlich", None)
        art, k = abgleich.get((p.get("methode") or "").strip(), (None, None))
        if art == "treffer" and k:
            p["kennung"] = k
            n["treffer"] += 1
        elif art == "aehnlich" and k:
            p["aehnlich"] = k
            n["aehnlich"] += 1
        elif p.get("methode"):
            n["ohne"] += 1
with open(ZIEL, "w", encoding="utf-8") as fh:
    json.dump(faelle, fh, ensure_ascii=False, indent=1)
    fh.write("\n")
print(n)
