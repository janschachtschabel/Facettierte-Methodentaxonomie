#!/usr/bin/env python3
"""Originale in Text wandeln (konvertiere.py) und daten/korpus.csv schreiben.

Aufruf: python -I scripts/wlo-praxis/texte.py <arbeitsordner> <alte texte.jsonl> [...]
Schreibt <arbeitsordner>/texte.jsonl (neue Einträge, Volltext, nur lokal), texte-alt.jsonl (Auszug der alten Korpora) und
daten/korpus.csv (nur Metadaten und Zählwerte). 3 Prozesse, niedrige Priorität.
"""
import json
import os
import re
import sys
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemeinsam as g  # noqa: E402

k = g.konvertiere


class _Weit(k._Html):
    """Ersatz für Seiten, deren Inhalt ganz in <form>/<header> steckt."""
    SKIP = {"script", "style", "noscript", "nav", "footer", "svg"}


def wiki_text(t):
    t = re.sub(r"<!--.*?-->|<ref[^>/]*>.*?</ref>|<ref[^>]*/>", "", t, flags=re.S)
    t = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", t)
    t = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", t)
    t = re.sub(r"</?[a-zA-Z][^>]*>|'{2,}|\{\{|\}\}", " ", t)
    return re.sub(r"[ \t]+", " ", t).strip()


def datei(pfad):
    if pfad.endswith((".wiki", ".txt")):
        with open(pfad, encoding="utf-8", errors="replace") as fh:
            return wiki_text(fh.read()) if pfad.endswith(".wiki") else fh.read().strip()
    t = k.datei_text(pfad).strip()
    if pfad.endswith(".html") and len(t) < 600:
        p = _Weit()
        with open(pfad, "rb") as fh:
            p.feed(k.dekodiere(fh.read()))
        t2 = re.sub(r"\n\s*\n+", "\n\n", re.sub(r"[ \t\xa0]+", " ", "".join(p.out))).strip()
        t = t2 if len(t2) > len(t) else t
    return t


def eintrag(arg):
    """Text aus den Originalen; vorangestellt die Beschreibung aus den WLO-Metadaten (oft die einzige Quelle)."""
    nid, namen, ordner, beschreibung = arg
    teile = [f"=== WLO-Beschreibung ===\n{beschreibung}"] if beschreibung else []
    for n in namen:
        try:
            t = datei(os.path.join(ordner, n))
        except Exception:  # noqa: BLE001
            t = ""
        if t:
            teile.append(f"=== {n} ===\n{t}")
    text = "\n\n".join(teile)
    return {"id": nid, "quellen": namen, "zeichen": len(text), "signale": k.signale(text), "text": text,
            "textquelle": quelle(namen, len(teile) - bool(beschreibung))}


def quelle(namen, gelesen):
    if not gelesen:
        return "beschreibung"
    if any("-link" in n or ("-repo" in n or "-www" in n) and not n.endswith((".html", ".wiki", ".txt")) for n in namen):
        return "dokument"
    return "seite" if any("-www" in n or "-tief" in n for n in namen) else "wlo-datei"


def niedrig():
    if os.name == "nt":
        import ctypes
        ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
    else:
        os.nice(10)


def zeile(m, typ, korpus, t):
    p, s = m["p"], (t or {}).get("signale") or {}
    fb = FB
    bereiche = sorted({fb.get(u) for u in p.get("ccm:taxonid", []) if fb.get(u)})
    return {"wlo_id": m["id"], "typ": typ, "quelle_korpus": korpus, "titel": (g.eins(p, "cclom:title") or m.get("name") or "")[:160],
            "anbieter": "; ".join(p.get("ccm:oeh_publisher_combined", []))[:80], "fach": "; ".join(p.get("ccm:taxonid_DISPLAYNAME", []))[:80],
            "fachbereich": bereiche[0] if len(bereiche) == 1 else ("mehrere" if bereiche else "unbekannt"), "stufe": g.ue.stufe_von(m),
            "lizenz": g.eins(p, "ccm:commonlicense_key"), "sprache": g.sprache(t["text"]) if t else "", "textquelle": (t or {}).get("textquelle", ""),
            "ki_vorbehalt": int(VORBEHALT.get(g.host(g.ursprung(m) or g.eins(p, "ccm:wwwurl")), False)), "zeichen": t["zeichen"] if t else 0,
            "dokument": int(bool(t) and any(not q.endswith((".html", ".wiki", ".txt")) for q in t["quellen"])), "phasen": s.get("phasen", 0),
            "sozial": s.get("sozial", 0), "zeiten": s.get("zeiten", 0), "verlauf": int(bool(s.get("verlauf"))),
            "kandidat": int(bool(s) and g.ue.ist_kandidat(s)), "url": g.eins(p, "ccm:wwwurl"), "url_ursprung": g.ursprung(m) or ""}


def main():
    global FB, VORBEHALT
    ordner, alte = sys.argv[1], sys.argv[2:]
    FB = g.ue.fachbereiche()
    meta = {m["id"]: m for m in g.jsonl(os.path.join(ordner, "meta.jsonl"))}
    with open(os.path.join(ordner, "hosts.json"), encoding="utf-8") as fh:
        VORBEHALT = {h.removeprefix("www."): "ai-train=no" in v["signal"] for h, v in json.load(fh).items()}
    dz = os.path.join(ordner, "dateien")
    auftraege = [(r["id"], r["dateien"], dz, g.eins(meta[r["id"]]["p"], "cclom:general_description").strip()) for r in {r["id"]: r for r in g.jsonl(os.path.join(ordner, "holen.jsonl"))}.values()]
    texte = {}
    with ProcessPoolExecutor(3, initializer=niedrig) as ex, open(os.path.join(ordner, "texte.jsonl"), "w", encoding="utf-8") as fh:
        for i, r in enumerate(ex.map(eintrag, auftraege, chunksize=8), 1):
            texte[r["id"]] = r
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
            if i % 1000 == 0:
                print("Texte", i, "/", len(auftraege), flush=True)
    alt = g.alte_korpora()
    alt_t = {}
    for p in alte:
        for r in g.jsonl(p):
            if r["id"] in alt and r["zeichen"] >= alt_t.get(r["id"], {}).get("zeichen", -1):
                alt_t[r["id"]] = {**r, "textquelle": quelle(r["quellen"], 1)}
    for nid in alt:  # alte Einträge ohne brauchbaren Text: wenigstens die Beschreibung
        b = g.eins(meta[nid]["p"], "cclom:general_description").strip() if nid in meta else ""
        if alt_t.get(nid, {}).get("zeichen", 0) < 600 <= len(b):
            alt_t[nid] = eintrag((nid, [], dz, b))
    with open(os.path.join(ordner, "texte-alt.jsonl"), "w", encoding="utf-8") as fh:
        for r in alt_t.values():
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    zeilen = [zeile(meta[i], "; ".join(meta[i]["typen"]), "neu", t) for i, t in texte.items()]
    for nid, (korpus, z) in alt.items():
        typ = "; ".join(meta[nid]["typen"]) if nid in meta else z["abruftyp"]
        t = alt_t.get(nid)
        zeilen.append({**z, **({"zeichen": t["zeichen"], **{s: int(v) for s, v in t["signale"].items()}} if t else {}),
                       "textquelle": (t or {}).get("textquelle", ""), "ki_vorbehalt": int(VORBEHALT.get(g.host(z["url"]), False)),
                       "url_ursprung": "", "typ": typ, "quelle_korpus": korpus, "sprache": g.sprache(t["text"]) if t else ""})
    zeilen = [{f: z[f] for f in zeilen[0]} for z in zeilen]
    zeilen.sort(key=lambda z: (z["quelle_korpus"], z["wlo_id"]))
    g.schreib_csv(os.path.join(g.DATEN, "korpus.csv"), zeilen)
    print("neu", len(texte), "ab 600 Zeichen", sum(t["zeichen"] >= 600 for t in texte.values()), "alt mit Text", len(alt_t))


if __name__ == "__main__":
    main()
