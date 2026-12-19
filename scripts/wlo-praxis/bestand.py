#!/usr/bin/env python3
"""Bestand je Inhaltstyp nach daten/bestand.md. Aufruf: python -I scripts/wlo-praxis/bestand.py <arbeitsordner>"""
import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemeinsam as g  # noqa: E402
import meta as m_mod  # noqa: E402


def tab(titel, zaehler, n, gesamt):
    z = [f"| {titel} | Einträge | Anteil |", "|---|---:|---:|"]
    for k, v in zaehler.most_common(n):
        z.append(f"| {str(k).replace('|', '/')} | {v} | {100 * v / gesamt:.1f} % |")
    rest = len(zaehler) - n
    if rest > 0:
        z.append(f"| übrige ({rest}) | {sum(zaehler.values()) - sum(v for _, v in zaehler.most_common(n))} | |")
    return "\n".join(z)


def main():
    ordner = sys.argv[1]
    meta = g.jsonl(os.path.join(ordner, "meta.jsonl"))
    zahlen = json.load(open(os.path.join(ordner, "typen.json"), encoding="utf-8"))
    alt = g.alte_korpora()
    for m in meta:
        m["alt"], m["aus"] = m["id"] in alt, g.ausschluss(m)
    o = ["# Bestand je WLO-Inhaltstyp (Abruf 2026-12-19)", "",
         "Quelle: edu-sharing ngsearch der WLO-Redaktionsumgebung ohne Anmeldung, Feld `ccm:oeh_lrt` (Vokabular `new_lrt`), feste",
         "Sortierung. Alle 20 Kennungen aus dem Auftrag stehen mit der erwarteten Bezeichnung im Vokabular. Erzeugt von `../bestand.py`.", "",
         f"**{len(meta)} verschiedene Einträge**; ein Eintrag kann mehrere Typen tragen, deshalb ist die Summe der Zeilen größer.",
         "„bekannt“ = schon in `korpus-uebersicht.csv` oder `frischsatz-korpus.csv`; „ausgelassen“ = neu, aber nach den Regeln des",
         "Auftrags nicht abgerufen (Serlo, OER Commons, GeoGebra, Video/Bild/Audio) oder ohne Adresse.", "",
         "| Inhaltstyp | alle | bekannt | neu | davon ausgelassen | davon abzurufen |", "|---|---:|---:|---:|---:|---:|"]

    def zeile(name, r):
        neu = [m for m in r if not m["alt"]]
        aus = sum(bool(m["aus"]) for m in neu)
        o.append(f"| {name} | {len(r)} | {len(r) - len(neu)} | {len(neu)} | {aus} | {len(neu) - aus} |")
    for typ, _ in m_mod.TYPEN:
        zeile(typ, [m for m in meta if typ in m["typen"]])
    zeile("**verschieden**", meta)
    o += ["", "Ausgelassene neue Einträge nach Grund: " + ", ".join(
        f"{k} {v}" for k, v in Counter(m["aus"] for m in meta if m["aus"] and not m["alt"]).most_common()) + ".", "",
          "## Trefferzahl je Kennung", "", "| Typ | new_lrt | laut Suche | geholt |", "|---|---|---:|---:|"]
    for k, v in zahlen.items():
        o.append(f"| {v['typ']} | {k} | {v['total']} | {v['geholt']} |")

    def verteilung(r, n):
        ges = len(r)
        a, f, s, l = Counter(), Counter(), Counter(), Counter()
        for m in r:
            p = m["p"]
            a.update(set(p.get("ccm:oeh_publisher_combined") or ["ohne Angabe"]))
            f.update(set(p.get("ccm:taxonid_DISPLAYNAME") or ["ohne Angabe"]))
            s[g.ue.stufe_von(m)] += 1
            l[g.eins(p, "ccm:commonlicense_key") or "ohne Angabe"] += 1
        return [tab("Anbieter", a, 15, ges), "", tab("Fach", f, n, ges), "", tab("Stufe", s, 20, ges), "", tab("Lizenz", l, 20, ges), ""]
    o += ["", "## Verteilung der neuen, abzurufenden Einträge (alle Typen)", "",
          "Anbieter und Fach mehrfach zählbar; Stufe wie in `uebersicht.py` (eine je Eintrag).", ""]
    o += verteilung([m for m in meta if not m["alt"] and not m["aus"]], 25)
    o += ["## Verteilung je Inhaltstyp (alle Einträge)", ""]
    for typ, _ in m_mod.TYPEN:
        r = [m for m in meta if typ in m["typen"]]
        o += [f"### {typ} ({len(r)})", ""] + verteilung(r, 15)
    with open(os.path.join(g.DATEN, "bestand.md"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(o).rstrip() + "\n")


if __name__ == "__main__":
    main()
