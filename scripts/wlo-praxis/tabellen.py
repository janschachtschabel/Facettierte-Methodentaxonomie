#!/usr/bin/env python3
"""Alle Elemente der brauchbaren Einträge als Tabelle, ohne Quelltexte und Kurzanfragen.

  python -X utf8 scripts/wlo-praxis/tabellen.py <arbeitsordner>     daten/auswertung-elemente.csv; über 5 MB je Elementart eine Datei

Nennt Bestandteile, die lang sind, einen Teil des Quelltexts wörtlich übernehmen oder nach Personennamen aussehen, zum Nachlesen.
"""
import glob
import os
import re
import sys

import auswerten as A
import gemeinsam as g

GRENZE = 5_000_000
NAME = re.compile(r"\b(?:Herr|Frau|Schüler(?:in)?|Lehrer(?:in)?|Kind|Junge|Mädchen) [A-ZÄÖÜ][a-zäöüß]+\b|\b[A-ZÄÖÜ][a-zäöüß]+ [A-ZÄÖÜ]\.")


def main(ordner):
    o = os.path.join(ordner, "auswertung")
    auswahl = {z["fall"]: z for z in g.lies_csv(A.AUSWAHL)}
    texte = {d["fall"]: A.norm(d["text"]) for d in A.D.lies(os.path.join(o, "eingaben.jsonl"))}
    zeilen, lang, woertlich, namen = [], [], [], []
    for a in A.D.lies(os.path.join(o, "ergebnis.jsonl")):
        if not a["brauchbar"]:
            continue
        z = auswahl[a["fall"]]
        for nr, e in enumerate(a["elemente"], 1):
            b = " ".join(str(e[1]).split())
            zeilen.append({"fall": a["fall"], "gruppe": z["gruppe"], "teil": z["teil"], "art_eintrag": a["art"], "bildungsstufe": a["weitere"]["bildungsstufe"] or "",
                           "fachbereich": a["weitere"]["fachbereich"] or "", "kette": a["merkmale"]["kette"] or "", "nr": nr, "elementart": e[0], "bestandteil": b,
                           "kennung": e[2] or "", "passung": e[3], "luecke": e[4] if len(e) > 4 else "", "stichwort": (e[5] or "") if len(e) > 5 else ""})
            for text in (b, zeilen[-1]["stichwort"]):
                n = len(text.split())
                if n > 9:
                    lang.append((a["fall"], text))
                if n >= 6 and A.norm(text) in texte[a["fall"]]:
                    woertlich.append((a["fall"], text))
                if NAME.search(text):
                    namen.append((a["fall"], text))
    for f in glob.glob(os.path.join(g.DATEN, "auswertung-elemente*.csv")):
        os.remove(f)
    ziel = os.path.join(g.DATEN, "auswertung-elemente.csv")
    g.schreib_csv(ziel, zeilen)
    if (mb := os.path.getsize(ziel)) > GRENZE:
        os.remove(ziel)
        for art in dict.fromkeys(z["elementart"] for z in zeilen):
            g.schreib_csv(os.path.join(g.DATEN, f"auswertung-elemente-{art}.csv"), [z for z in zeilen if z["elementart"] == art])
    print(len(zeilen), "Elemente,", round(mb / 1e6, 1), "MB")
    for titel, liste in (("über neun Wörter", lang), ("wörtlich ab sechs Wörtern", woertlich), ("Namensverdacht", namen)):
        print(titel, len(liste), *liste[:40], sep="\n  ")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8")
    main(sys.argv[1])
