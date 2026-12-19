#!/usr/bin/env python3
"""Zählwerte der Vorprüfung nach Typ, Fach, Stufe und Textquelle: schreibt daten/vorpruefung-uebersicht.md.

  python scripts/wlo-praxis/uebersicht.py <arbeitsordner>

Textgleiche Einträge zählen mit (je Eintrag, nicht je Text). Ein Eintrag mit mehreren Typen zählt bei jedem Typ.
"""
import collections
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemeinsam as g  # noqa: E402
import pakete as p  # noqa: E402

ABLAUF = ("stunde", "reihe", "aktivitaet")


def tabelle(kopf, zaehl, mindest=0):
    out = [f"| {kopf} | " + " | ".join(p.KLASSEN) + " | beurteilt | mit Ablauf |", "|---|" + "---:|" * (len(p.KLASSEN) + 2)]
    rest = collections.Counter()
    for k, c in sorted(zaehl.items(), key=lambda kv: -sum(kv[1].values())):
        n = sum(c.values())
        if n < mindest:
            rest.update(c)
            continue
        out.append(zeile(k, c))
    if rest:
        out.append(zeile(f"übrige (je unter {mindest})", rest))
    return out + [""]


def zeile(k, c):
    n = sum(c.values())
    return f"| {k} | " + " | ".join(str(c[x]) for x in p.KLASSEN) + f" | {n} | {100 * sum(c[x] for x in ABLAUF) / n:.0f} % |"


def main(ordner):
    korpus = {z["wlo_id"]: z for z in g.lies_csv(os.path.join(g.DATEN, "korpus.csv"))}
    meta = {m["id"]: m for m in g.jsonl(os.path.join(ordner, "meta.jsonl"))}
    urteile = list(g.jsonl(os.path.join(g.DATEN, "vorpruefung-haiku.jsonl")))
    nach = {k: collections.defaultdict(collections.Counter) for k in ("korpus", "typ", "fach", "stufe", "quelle")}
    form, kette, gross, meth, sicher, gleich, ohne = (collections.Counter() for _ in range(7))
    for u in urteile:
        z, k = korpus.get(u["wlo_id"]), u["klasse"]
        if not z:
            ohne[k] += 1
            continue
        typen = meta[u["wlo_id"]]["typen"] if u["wlo_id"] in meta else z["typ"].split("; ")
        typen = {t if t[:1].isupper() else "nur Suchtreffer früherer Korpora" for t in typen}
        nach["korpus"][z["quelle_korpus"]][k] += 1
        for t in typen:
            nach["typ"][t][k] += 1
        nach["fach"][z["fachbereich"] or "ohne Angabe"][k] += 1
        nach["stufe"][z["stufe"] or "ohne Angabe"][k] += 1
        nach["quelle"][z["textquelle"] or "ohne Angabe"][k] += 1
        gleich["textgleich_mit" in u] += 1
        sicher[k, u["sicher"]] += 1
        if k in ABLAUF:
            form[u["ablauf_form"]] += 1
            kette[u["kette_hinweis"] or "keine passende"] += 1
            if "textgleich_mit" not in u:
                gross[u["grossform"] or "–"] += 1
                meth.update({m.strip().lower() for m in u["methoden_genannt"]})
    ges = collections.Counter(u["klasse"] for u in urteile)
    out = ["# Übersicht der Vorprüfung", "", f"Erzeugt von `../uebersicht.py`. {len(urteile)} beurteilte Einträge, davon {gleich[True]} textgleich mit "
           f"einem anderen und mit dessen Urteil übernommen. „mit Ablauf“ = {', '.join(ABLAUF)}.", ""]
    if ohne:
        out += [f"{sum(ohne.values())} Urteile ohne Zeile in `korpus.csv` fehlen in den Tabellen nach Merkmal.", ""]
    out += tabelle("Gesamt", {"alle": ges})
    for titel, k, m in (("Korpus", "korpus", 0), ("WLO-Typ", "typ", 0), ("Fachbereich", "fach", 20), ("Stufe (Metadaten)", "stufe", 0),
                        ("Textquelle", "quelle", 0)):
        out += [f"## Nach {titel}", ""] + tabelle(titel, nach[k], m)
    out += ["## Sicherheit je Klasse", "", "| Klasse | hoch | mittel | niedrig |", "|---|---:|---:|---:|"]
    out += [f"| {k} | " + " | ".join(str(sicher[k, s]) for s in ("hoch", "mittel", "niedrig")) + " |" for k in p.KLASSEN]
    out += ["", "## Form des Ablaufs (nur mit Ablauf)", "", "| Form | Einträge |", "|---|---:|"] + [f"| {k} | {v} |" for k, v in form.most_common()]
    out += ["", "## Kettenhinweis (nur mit Ablauf)", "", "Nur ein Hinweis: In der Stichprobe waren sich beide Modelle hier oft uneinig.", "",
            "| Kette | Einträge |", "|---|---:|"] + [f"| {k} | {v} |" for k, v in kette.most_common()]
    out += ["", "## Häufigste Großformen und Methoden (nur mit Ablauf, je Text einmal, Schreibweisen nicht zusammengeführt)", "",
            "Großformen: " + ", ".join(f"{k} {v}" for k, v in gross.most_common(41) if k != "–") + ".", "",
            f"Methoden ({len(meth)} verschiedene Schreibweisen, {sum(v == 1 for v in meth.values())} nur einmal): "
            + ", ".join(f"{k} {v}" for k, v in meth.most_common(60)) + "."]
    with open(os.path.join(g.DATEN, "vorpruefung-uebersicht.md"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(out) + "\n")
    print("\n".join(out))


if __name__ == "__main__":
    main(sys.argv[1])
