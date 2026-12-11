#!/usr/bin/env python3
"""Frischer WLO-Testsatz: Übersicht, Lesereihenfolge und Zusammenführung.

Aufruf (aus dem Repo-Wurzelordner):
  python -I scripts/wlo-testsatz/frischsatz.py uebersicht <meta.jsonl> <texte.jsonl> [<texte2.jsonl> ...]
  python -I scripts/wlo-testsatz/frischsatz.py ziehen <ausgabeordner> [runde]
  python -I scripts/wlo-testsatz/frischsatz.py vereinheitlichen [<ordner für überzählige Pläne>]
  python -I scripts/wlo-testsatz/frischsatz.py zusammen

uebersicht: Metadaten und Verlaufsplan-Signale der neu abgerufenen Einträge (Unterrichtsplan, Unterrichtsidee,
Unterrichtsbaustein/-reihe, Volltextsuche) und der tiefer abgerufenen Unterrichtspläne nach
daten/frischsatz-korpus.csv (gleiche Spalten wie korpus-uebersicht.csv). Kandidat = phasen >= 2 und
(zeiten >= 2 oder verlauf), hier für jeden Abruftyp.

ziehen: Pool = Kandidaten aus frischsatz-korpus.csv und die ungenutzten Kandidaten aus korpus-uebersicht.csv,
ohne belegte wlo_id (faelle/, pruefsatz/, verworfen.csv, pruefsatz-verworfen.csv,
frischsatz-ausschluss-zusatz.txt) und ohne Dubletten über URL
(ohne Query/Fragment) und normalisierten Titel. Rang: dünnes Fach und dünne Stufe (0), eines von beiden (1),
übrige (2), stark belegte Fächer (3). Innerhalb des Rangs Zellen Fach × Stufe gemischt (Startwert 20261214)
und gleichmäßig verteilt. Schreibt daten/frischsatz-reihenfolge.txt (nur IDs).
Runde 2 (Pool um Lehrer-Online und weitere Suchwörter erweitert, Startwert 20261215) und Runde 3 (zusätzlich
schwächere Signale, s. locker(), Startwert 20261216) hängen nur neue Pool-Einträge an die bestehende Reihenfolge an.

zusammen: daten/frischsatz/*.json mit verlaufsplan=true nach apps/server/test/wlo-real/frischsatz.json
(Liste, sortiert nach wlo_id), übrige nach daten/frischsatz-verworfen.csv.
"""
import csv
import glob
import json
import os
import random
import re
import sys
import urllib.parse
from collections import Counter, defaultdict

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HIER))
DATEN = os.path.join(HIER, "daten")
SEED = 20261214
sys.path.insert(0, HIER)
import uebersicht as ue_mod  # noqa: E402

DUENN_FACH = {
    "Mathematik", "Deutsch", "Deutsch als Zweitsprache", "Englisch", "Spanisch", "Französisch", "Latein",
    "Italienisch", "Russisch", "Türkisch", "Chinesisch", "Alt-Griechisch", "Niederdeutsch", "Sorbisch",
    "Kunst", "Musik", "Darstellendes Spiel", "Sport", "Religion", "Ethik", "Philosophie", "Chemie",
    "Berufliche Bildung", "Agrarwirtschaft", "Bautechnik", "Elektrotechnik", "Ernährung und Hauswirtschaft",
    "Farbtechnik und Raumgestaltung", "Holztechnik", "Körperpflege", "Metalltechnik", "Textiltechnik und Bekleidung",
    "Wirtschaft und Verwaltung", "Hauswirtschaft", "Mechatronik", "Arbeit, Ernährung, Soziales", "Gesundheit",
}
STARK_FACH = {"Informatik", "Biologie", "Physik", "Sachunterricht", "Wirtschaftskunde", "Medienbildung", "Mediendidaktik"}
DUENN_STUFE = {"sek2", "berufsbildung", "primar", "hochschule", "erwachsenenbildung", "foerder"}


def lies(pfad):
    with open(pfad, encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def faecher(zeile):
    return [f.strip() for f in zeile["fach"].split(";") if f.strip()]


def rang(zeile):
    f = faecher(zeile)
    df = any(x in DUENN_FACH for x in f)
    ds = zeile["stufe"] in DUENN_STUFE
    if df and ds:
        return 0
    if df or ds and not any(x in STARK_FACH for x in f):
        return 1
    if f and all(x in STARK_FACH for x in f):
        return 3
    return 2


def norm_url(u):
    p = urllib.parse.urlsplit((u or "").strip().lower())
    return p.netloc.removeprefix("www.") + p.path.rstrip("/") if u else ""


def norm_titel(t):
    return re.sub(r"[^a-z0-9äöüß]+", " ", (t or "").lower()).strip()


def belegt_ids():
    ids = {os.path.basename(p)[:-5] for p in glob.glob(os.path.join(DATEN, "faelle", "*.json"))}
    ids |= {os.path.basename(p)[:-5] for p in glob.glob(os.path.join(DATEN, "pruefsatz", "*.json"))}
    for name in ("verworfen.csv", "pruefsatz-verworfen.csv"):
        ids |= {z["wlo_id"] for z in lies(os.path.join(DATEN, name))}
    # beim Prüfsatz über die 100 hinaus bereits gelesene Fälle (nicht im Repo, nur die IDs)
    zusatz = os.path.join(DATEN, "frischsatz-ausschluss-zusatz.txt")
    if os.path.exists(zusatz):
        ids |= {z.strip() for z in open(zusatz, encoding="utf-8") if z.strip()}
    return ids


def uebersicht(meta_pfad, texte_pfade):
    alt = {z["wlo_id"] for z in lies(os.path.join(DATEN, "korpus-uebersicht.csv"))}
    fb = ue_mod.fachbereiche()
    texte = {}
    for tp in texte_pfade:
        for z in open(tp, encoding="utf-8"):
            r = json.loads(z)
            if r["zeichen"] >= texte.get(r["id"], {}).get("zeichen", -1):
                texte[r["id"]] = {"zeichen": r["zeichen"], "signale": r["signale"],
                                  "dokument": any(not q.endswith(".html") for q in r["quellen"])}
    zeilen = []
    for z in open(meta_pfad, encoding="utf-8"):
        m = json.loads(z)
        if m["id"] not in texte:
            continue
        if m["id"] in alt and m["abruftyp"] != "unterrichtsplan":
            continue
        t = texte[m["id"]]
        bereiche = sorted({fb.get(u) for u in m["p"].get("ccm:taxonid", []) if fb.get(u)})
        zeilen.append({
            "wlo_id": m["id"], "abruftyp": m["abruftyp"] if m["id"] not in alt else "unterrichtsplan-tief",
            "titel": ((m["p"].get("cclom:title") or [m.get("name") or ""])[0])[:160],
            "anbieter": "; ".join(m["p"].get("ccm:oeh_publisher_combined", []))[:80],
            "fach": "; ".join(m["p"].get("ccm:taxonid_DISPLAYNAME", []))[:80],
            "fachbereich": bereiche[0] if len(bereiche) == 1 else ("mehrere" if bereiche else "unbekannt"),
            "stufe": ue_mod.stufe_von(m),
            "lizenz": (m["p"].get("ccm:commonlicense_key") or [""])[0],
            "zeichen": t["zeichen"], "dokument": int(t["dokument"]),
            "phasen": t["signale"]["phasen"], "sozial": t["signale"]["sozial"],
            "zeiten": t["signale"]["zeiten"], "verlauf": int(bool(t["signale"]["verlauf"])),
            "kandidat": int(ue_mod.ist_kandidat(t["signale"])),
            "url": (m["p"].get("ccm:wwwurl") or [""])[0],
        })
    zeilen.sort(key=lambda z: (z["abruftyp"], z["wlo_id"]))
    with open(os.path.join(DATEN, "frischsatz-korpus.csv"), "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(zeilen[0]))
        w.writeheader()
        w.writerows(zeilen)
    k = [z for z in zeilen if z["kandidat"]]
    print("Einträge", Counter(z["abruftyp"] for z in zeilen))
    print("Kandidaten", Counter(z["abruftyp"] for z in k))


def locker(z):
    """Runde 3: schwächere Signale für Planungs-Inhaltstypen (keine Methoden, keine Lernobjekte)."""
    if z["abruftyp"] in ("methoden", "lernobjekt") or z["kandidat"] == "1":
        return False
    ph, so, ze = int(z["phasen"]), int(z["sozial"]), int(z["zeiten"])
    return (ph >= 2 and so >= 2) or (ph >= 1 and ze >= 2 and so >= 1)


def pool(mit_locker=False):
    alt = lies(os.path.join(DATEN, "korpus-uebersicht.csv"))
    neu = lies(os.path.join(DATEN, "frischsatz-korpus.csv"))
    belegt = belegt_ids()
    belegt_zeilen = [z for z in alt if z["wlo_id"] in belegt]
    urls = {norm_url(z["url"]) for z in belegt_zeilen} - {""}
    titel = {norm_titel(z["titel"]) for z in belegt_zeilen} - {""}
    ok = (lambda z: z["kandidat"] == "1" or locker(z)) if mit_locker else (lambda z: z["kandidat"] == "1")
    kand = [z for z in alt if ok(z)] + [z for z in neu if ok(z)]
    out, gesehen, dubletten = [], set(), 0
    for z in sorted(kand, key=lambda z: z["wlo_id"]):
        if z["wlo_id"] in belegt or z["wlo_id"] in gesehen:
            continue
        u, t = norm_url(z["url"]), norm_titel(z["titel"])
        if (u and u in urls) or (t and t in titel):
            dubletten += 1
            continue
        gesehen.add(z["wlo_id"])
        urls.add(u)
        titel.add(t)
        out.append(z)
    return out, dubletten


def ziehen(ordner, runde=1):
    k, dubletten = pool(mit_locker=runde >= 3)
    ziel = os.path.join(DATEN, "frischsatz-reihenfolge.txt")
    bisher = []
    if runde > 1:
        bisher = [z.strip() for z in open(ziel, encoding="utf-8") if z.strip()]
        k = [z for z in k if z["wlo_id"] not in set(bisher)]
    rnd = random.Random(SEED + runde - 1)
    reihen = list(bisher)
    for r in range(4):
        zellen = defaultdict(list)
        for z in k:
            if rang(z) == r:
                zellen[(faecher(z)[0] if faecher(z) else "", z["stufe"])].append(z["wlo_id"])
        stufe = []
        for c in sorted(zellen):
            v = sorted(zellen[c])
            rnd.shuffle(v)
            stufe += [((i + 0.5) / len(v), rnd.random(), nid) for i, nid in enumerate(v)]
        stufe.sort()
        reihen += [s[2] for s in stufe]
        print("Rang", r, len(stufe), "Zellen", len(zellen))
    with open(os.path.join(DATEN, "frischsatz-reihenfolge.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(reihen) + "\n")
    with open(os.path.join(ordner, "frischsatz-reihenfolge.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(reihen) + "\n")
    print("Runde", runde, "neu in der Reihenfolge", len(k), "gesamt", len(reihen), "Dubletten ausgeschlossen", dubletten)


def block_min(f):
    e, r = f.get("eingabe") or {}, f.get("referenz") or {}
    return max(e.get("dauer_min") or 0, r.get("summe_min") or 0)


def vereinheitlichen(ueberzaehlig=None):
    """Gleiche Regeln für alle Lesedurchgänge, in Lesereihenfolge:
    1. Blöcke über 180 Minuten (Fortbildungstage, Projekttage) verwerfen;
    2. inhaltsgleiche Pläne (gleiches Thema und gleiche Phasenfolge) nur einmal, der spätere wird „anderer Text“;
    3. stark belegte Fächer höchstens 15 Pläne; weitere Pläne verschieben nach <ueberzaehlig> (außerhalb des Repos)."""
    reihen = [z.strip() for z in open(os.path.join(DATEN, "frischsatz-reihenfolge.txt"), encoding="utf-8") if z.strip()]
    pfad = lambda nid: os.path.join(DATEN, "frischsatz", nid + ".json")

    def schreibe(nid, f):
        with open(pfad(nid), "w", encoding="utf-8") as fh:
            json.dump(f, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
    lang, doppelt, verschoben = 0, 0, 0
    gesehen, je_fach = {}, Counter()
    for nid in reihen:
        if not os.path.exists(pfad(nid)):
            continue
        f = json.load(open(pfad(nid), encoding="utf-8"))
        if not f.get("verlaufsplan"):
            continue
        if block_min(f) > 180:
            f["verlaufsplan"] = False
            f["grund_kein_plan"] = f"nur Reihenablauf: Block über 180 Min. ({block_min(f)} Min.) ohne Stundengrenze"
            schreibe(nid, f)
            lang += 1
            continue
        sig = (norm_titel(f["eingabe"].get("thema")),
               tuple((norm_titel(ph.get("name")), ph.get("minuten")) for ph in f["referenz"]["phasen"]))
        if sig in gesehen:
            f["verlaufsplan"] = False
            f["grund_kein_plan"] = f"anderer Text: inhaltsgleich mit {gesehen[sig]} (früher in der Lesereihenfolge)"
            schreibe(nid, f)
            doppelt += 1
            continue
        gesehen[sig] = nid
        fach = (f["eingabe"].get("fach") or "").split("/")[0].split("(")[0].strip()
        if fach in STARK_FACH | {"Wirtschaft"}:
            je_fach[fach] += 1
            if je_fach[fach] > 15 and ueberzaehlig:
                os.makedirs(ueberzaehlig, exist_ok=True)
                os.replace(pfad(nid), os.path.join(ueberzaehlig, nid + ".json"))
                verschoben += 1
    print("Block > 180 Min.", lang, "inhaltsgleich", doppelt, "über Fachgrenze verschoben", verschoben, dict(je_fach))


def zusammen():
    zeilen = {z["wlo_id"]: z for z in lies(os.path.join(DATEN, "korpus-uebersicht.csv"))}
    zeilen.update({z["wlo_id"]: z for z in lies(os.path.join(DATEN, "frischsatz-korpus.csv"))})
    plaene, verworfen = [], []
    for p in sorted(glob.glob(os.path.join(DATEN, "frischsatz", "*.json"))):
        f = json.load(open(p, encoding="utf-8"))
        if f.get("verlaufsplan"):
            plaene.append(f)
        else:
            z = zeilen.get(f["wlo_id"], {})
            grund = f.get("grund_kein_plan") or ""
            verworfen.append({"wlo_id": f["wlo_id"], "titel": f.get("titel") or z.get("titel", ""),
                              "fachbereich": z.get("fachbereich", ""), "stufe": z.get("stufe", ""),
                              "kategorie": grund.split(":", 1)[0].strip(), "grund": grund})
    plaene.sort(key=lambda f: f["wlo_id"])
    ziel = os.path.join(ROOT, "apps", "server", "test", "wlo-real", "frischsatz.json")
    with open(ziel, "w", encoding="utf-8") as fh:
        json.dump(plaene, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    with open(os.path.join(DATEN, "frischsatz-verworfen.csv"), "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["wlo_id", "titel", "fachbereich", "stufe", "kategorie", "grund"])
        w.writeheader()
        w.writerows(sorted(verworfen, key=lambda z: z["wlo_id"]))

    def dauer(f):
        d = f["eingabe"].get("dauer_min") or f["referenz"].get("summe_min")
        if not d:
            return "unbekannt"
        return "bis 30" if d <= 30 else "31-45" if d <= 45 else "46-60" if d <= 60 else "61-90" if d <= 90 else "über 90"
    print("Verlaufspläne", len(plaene), "verworfen", len(verworfen))
    print("Gründe", Counter(z["kategorie"] for z in verworfen).most_common())
    print("Stufe", Counter(f["eingabe"]["stufe"] for f in plaene).most_common())
    print("Fach", Counter(f["eingabe"]["fach"] for f in plaene).most_common())
    print("Dauer", Counter(dauer(f) for f in plaene).most_common())


if __name__ == "__main__":
    if sys.argv[1] == "uebersicht":
        uebersicht(sys.argv[2], sys.argv[3:])
    elif sys.argv[1] == "vereinheitlichen":
        vereinheitlichen(sys.argv[2] if len(sys.argv) > 2 else None)
    elif sys.argv[1] == "ziehen":
        ziehen(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1)
    else:
        zusammen()
