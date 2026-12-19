#!/usr/bin/env python3
"""Stichprobe zur Güte der Vorprüfung: ziehen und auswerten.

  python scripts/wlo-praxis/stichprobe.py ziehen    <arbeitsordner>
  python scripts/wlo-praxis/stichprobe.py auswerten <arbeitsordner>

ziehen: je Klasse 12 der bisher beurteilten Einträge (Startwert 20261219), gemischt in fünf Pakete <arbeitsordner>/stichprobe/st-N.md
ohne das erste Urteil. Das zweite Modell liest dieselben Auszüge mit derselben Anleitung.
auswerten: vergleicht <arbeitsordner>/stichprobe/antworten/st-N.jsonl mit der Vorprüfung, schreibt daten/vorpruefung-stichprobe.md.
"""
import collections
import glob
import json
import os
import random
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemeinsam as g  # noqa: E402
import pakete as p  # noqa: E402

JE = 12
ABLAUF = ("stunde", "reihe", "aktivitaet")


def ziehen(ordner):
    ziel = os.path.join(ordner, "stichprobe")
    if os.path.exists(os.path.join(ziel, "schluessel.json")):
        sys.exit("Stichprobe ist schon gezogen.")
    os.makedirs(os.path.join(ziel, "antworten"), exist_ok=True)
    je = collections.defaultdict(list)
    for pfad in sorted(glob.glob(os.path.join(ordner, "pakete", "*.ids.json"))):
        name, ids = os.path.basename(pfad)[:-9], json.load(open(pfad))
        ap = os.path.join(ordner, "antworten", name + ".jsonl")
        a = p.antworten(ap) if os.path.exists(ap) else {}
        if set(a) != set(range(1, len(ids) + 1)):
            continue
        for n, i in enumerate(ids, 1):
            k = p.normiere(a[n], set())
            if k:
                je[k["klasse"]].append((i, name, n))
    rnd = random.Random(20261219)
    wahl = [(i, n, nr, k) for k in p.KLASSEN for i, n, nr in rnd.sample(je[k], JE)]
    rnd.shuffle(wahl)
    schluessel = {"grundmenge": {k: len(je[k]) for k in p.KLASSEN}, "eintraege": []}
    for t in range(5):
        teile = []
        for j, (i, name, nr, k) in enumerate(wahl[t * JE:(t + 1) * JE], 1):
            md = open(os.path.join(ordner, "pakete", name + ".md"), encoding="utf-8").read()
            text = re.search(rf"##### EINTRAG {nr} #####\n(.*?)\n##### ENDE {nr} #####", md, re.S).group(1)
            teile.append(f"##### EINTRAG {j} #####\n{text}\n##### ENDE {j} #####")
            schluessel["eintraege"].append({"paket": f"st-{t + 1}", "nr": j, "wlo_id": i, "quelle": name, "quelle_nr": nr, "klasse": k})
        with open(os.path.join(ziel, f"st-{t + 1}.md"), "w", encoding="utf-8", newline="\n") as fh:
            fh.write("\n\n".join(teile) + "\n")
    json.dump(schluessel, open(os.path.join(ziel, "schluessel.json"), "w", encoding="utf-8"), indent=1)
    print(schluessel["grundmenge"])


def auswerten(ordner):
    ziel = os.path.join(ordner, "stichprobe")
    s = json.load(open(os.path.join(ziel, "schluessel.json"), encoding="utf-8"))
    ketten = {k["id"] for k in json.load(open(os.path.join(g.ROOT, "data", "ketten.json"), encoding="utf-8"))}
    zwei = {f"st-{t}": p.antworten(os.path.join(ziel, "antworten", f"st-{t}.jsonl")) for t in range(1, 6)}
    m, zeilen, sicher, kette = collections.Counter(), [], collections.defaultdict(list), []
    for e in s["eintraege"]:
        eins = p.normiere(p.antworten(os.path.join(ordner, "antworten", e["quelle"] + ".jsonl"))[e["quelle_nr"]], ketten)
        z = p.normiere(zwei[e["paket"]][e["nr"]], ketten)
        m[eins["klasse"], z["klasse"]] += 1
        sicher[eins["sicher"]].append(eins["klasse"] == z["klasse"])
        if eins["kette_hinweis"] and z["kette_hinweis"]:
            kette.append(eins["kette_hinweis"] == z["kette_hinweis"])
        if eins["klasse"] != z["klasse"]:
            zeilen.append(f"| {e['wlo_id']} | {eins['klasse']} ({eins['sicher']}) | {z['klasse']} ({z['sicher']}) | "
                          f"{eins['grund'].replace('|', '/')} | {z['grund'].replace('|', '/')} |")
    n = sum(m.values())
    gl = sum(m[k, k] for k in p.KLASSEN)
    gm = s["grundmenge"]
    ges = sum(gm.values())
    je = {k: sum(m[k, x] for x in p.KLASSEN) for k in p.KLASSEN}
    gew = sum(gm[k] / ges * m[k, k] / je[k] for k in p.KLASSEN)

    def ab(k):
        return k in ABLAUF
    ja = sum(v for (a, b), v in m.items() if ab(a) and ab(b))
    nein = sum(v for (a, b), v in m.items() if not ab(a) and not ab(b))
    # Hochrechnung auf die Grundmenge: Anteil der vom zweiten Modell als Ablauf gesehenen Einträge, die Haiku auch so einordnet
    tp = sum(gm[a] * v / je[a] for (a, b), v in m.items() if ab(a) and ab(b))
    fn = sum(gm[a] * v / je[a] for (a, b), v in m.items() if not ab(a) and ab(b))
    fp = sum(gm[a] * v / je[a] for (a, b), v in m.items() if ab(a) and not ab(b))
    out = ["# Stichprobe zur Vorprüfung", "",
           f"{n} Einträge, je Haiku-Klasse {JE}, Startwert 20261219, gezogen aus {ges} bis dahin beurteilten Einträgen. Fable hat "
           "dieselben Auszüge mit derselben Anleitung gelesen, ohne das Haiku-Urteil zu kennen. Fable ist die Vergleichsmeinung, keine "
           "geprüfte Wahrheit.", "", "## Konfusionsmatrix", "", "Zeilen: Haiku, Spalten: Fable.", "",
           "| Haiku \\ Fable | " + " | ".join(p.KLASSEN) + " | gleich |", "|---|" + "---:|" * (len(p.KLASSEN) + 1)]
    out += [f"| {a} | " + " | ".join(str(m[a, b]) for b in p.KLASSEN) + f" | {m[a, a]} von {je[a]} |" for a in p.KLASSEN]
    out += ["", "## Ergebnis", "", f"- Gleiche Klasse: {gl} von {n} ({100 * gl / n:.0f} %).",
            f"- Auf die Klassenverteilung der Grundmenge gewichtet: {100 * gew:.0f} %.",
            f"- Ablauf ja oder nein (`stunde`, `reihe`, `aktivitaet` gegen `methode`, `kein`): {ja + nein} von {n} gleich.",
            f"- Gewichtet: {100 * tp / (tp + fp):.0f} % der Haiku-Ablauftreffer bestätigt Fable; Haiku findet {100 * tp / (tp + fn):.0f} % der "
            "Einträge, die Fable als Ablauf einordnet.",
            f"- Grenze der Aussage: Von {je['kein']} `kein`-Einträgen sah Fable {sum(m['kein', k] for k in ABLAUF)} als Ablauf. Auch bei 0 von 12 "
            "könnten bis zu 22 % übersehen sein (einseitige 95-%-Grenze); für eine engere Aussage braucht es mehr `kein`-Einträge.",
            "- Nach Haikus eigener Sicherheit: " + ", ".join(f"{k} {sum(v)} von {len(v)}" for k, v in sorted(sicher.items())) + ".",
            f"- Kettenhinweis, wo beide einen nennen: {sum(kette)} von {len(kette)} gleich.",
            "", "## Abweichungen", "", "| wlo_id | Haiku | Fable | Begründung Haiku | Begründung Fable |", "|---|---|---|---|---|"] + zeilen
    with open(os.path.join(g.DATEN, "vorpruefung-stichprobe.md"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(out) + "\n")
    print("\n".join(out))


if __name__ == "__main__":
    {"ziehen": ziehen, "auswerten": auswerten}[sys.argv[1]](sys.argv[2])
