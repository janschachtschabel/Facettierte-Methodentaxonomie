#!/usr/bin/env python3
"""Lesepakete für die Vorprüfung bauen und die Antworten prüfen und zusammenführen.

  python -I scripts/wlo-praxis/pakete.py bauen   <arbeitsordner> <stapel> <texte.jsonl>   (Stapel: alt | neu)
  python -I scripts/wlo-praxis/pakete.py pruefen <arbeitsordner>

bauen: alle Einträge mit mindestens 600 Zeichen, ohne die schon als Testfälle verwendeten IDs; textgleiche Einträge nur einmal
(gleiche.json). Je Paket bis 20 Einträge und 60.000 Zeichen nach <arbeitsordner>/pakete/<stapel>-NNN.md, Reihenfolge gemischt
(Startwert 20261219), damit auch ein Teil der Pakete eine Zufallsauswahl ist. Text je Eintrag höchstens 8.000 Zeichen:
Anfang plus der Abschnitt mit den meisten Ablauf-Signalen.
pruefen: liest <arbeitsordner>/antworten/*.jsonl, prüft Werte und Vollständigkeit, schreibt daten/vorpruefung-haiku.jsonl und
nennt Pakete, die neu gelesen werden müssen.
"""
import glob
import hashlib
import json
import os
import random
import re
import sys
import textwrap

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemeinsam as g  # noqa: E402

MAX, BUDGET, JE = 8000, 60000, 20
FOLGE = re.compile(r"\b(zunächst|zuerst|anschließend|danach|dann|abschließend|zum Schluss|im Anschluss|Schritt \d|Aufgabe \d|M ?\d{1,2}|"
                   r"\d\. (?:Stunde|Phase|Schritt)|Arbeitsauftrag)\b", re.I)
KLASSEN = ("stunde", "reihe", "methode", "aktivitaet", "kein")
FORMEN = ("tabelle", "phasenliste", "fliesstext", "aufgabenfolge", "materialfolge", "keine")
STUFEN = ("primar", "sek1", "sek2", "berufsbildung", "hochschule", "erwachsenenbildung", "foerder", None)


def glatt(t):
    t = re.sub(r"=== (?!WLO)[^=\n]*===\n?", "", t)
    t = re.sub(r"[ \t\xa0]{2,}", "  ", t)
    t = re.sub(r"([.…_\-–|·])\1{4,}", r"\1\1\1", t)
    return re.sub(r"\n\s*\n+", "\n", t).strip()


def auszug(t):
    if len(t) <= MAX:
        return t
    kopf, fenster = 3600, MAX - 3600
    best, wert = kopf, -1
    for s in range(kopf, max(kopf + 1, len(t) - fenster + 1), 1000):
        a = t[s:s + fenster]
        sig = g.konvertiere.signale(a)
        w = 3 * sig["phasen"] + 2 * sig["sozial"] + min(sig["zeiten"], 10) + 3 * sig["verlauf"] + min(len(FOLGE.findall(a)), 12)
        if w > wert:
            best, wert = s, w
    return t[:kopf] + "\n[…]\n" + t[best:best + fenster]


def bauen(ordner, stapel, texte):
    belegt = g.verwendete_ids()
    zeilen = {z["wlo_id"]: z for z in g.lies_csv(os.path.join(g.DATEN, "korpus.csv"))} if stapel == "neu" else {}
    meta = {m["id"]: m for m in g.jsonl(os.path.join(ordner, "meta.jsonl"))}
    alt = g.alte_korpora()
    pz, gz = os.path.join(ordner, "pakete"), os.path.join(ordner, "gleiche.json")
    os.makedirs(pz, exist_ok=True)
    os.makedirs(os.path.join(ordner, "antworten"), exist_ok=True)
    gleiche = json.load(open(gz, encoding="utf-8")) if os.path.exists(gz) else {"hash": {}, "von": {}}
    reihen, schon = [], set(gleiche["von"]) | set(gleiche["hash"].values())
    for r in sorted(g.jsonl(texte), key=lambda r: r["id"]):
        nid = r["id"]
        t = glatt(r["text"])
        if nid in belegt or nid in schon or len(t) < 600:
            continue
        h = hashlib.md5(re.sub(r"\W+", "", t).encode()).hexdigest()
        if h in gleiche["hash"]:
            gleiche["von"][nid] = gleiche["hash"][h]
            continue
        gleiche["hash"][h] = nid
        z = zeilen.get(nid) or alt[nid][1]
        typ = "; ".join(meta[nid]["typen"]) if nid in meta else z.get("typ") or z["abruftyp"]
        reihen.append((nid, f"Titel: {z['titel']}\nTyp: {typ} | Fach: {z['fach'] or '?'} | Stufe: {z['stufe']}", auszug(t)))
    random.Random(20261219).shuffle(reihen)
    pakete, akt, n = [], [], 0
    for r in reihen:
        if akt and (len(akt) >= JE or n + len(r[2]) > BUDGET):
            pakete.append(akt)
            akt, n = [], 0
        akt.append(r)
        n += len(r[2])
    if akt:
        pakete.append(akt)
    for i, p in enumerate(pakete, 1):
        name = f"{stapel}-{i:03d}"
        teile = []
        for j, (_, kopf, t) in enumerate(p, 1):
            t = "\n".join(w for zl in t.splitlines() for w in (textwrap.wrap(zl, 900, break_long_words=True) or [""]))
            teile.append(f"##### EINTRAG {j} #####\n{kopf}\nText:\n{t}\n##### ENDE {j} #####")
        with open(os.path.join(pz, name + ".md"), "w", encoding="utf-8", newline="\n") as fh:
            fh.write("\n\n".join(teile) + "\n")
        json.dump([r[0] for r in p], open(os.path.join(pz, name + ".ids.json"), "w"))
    json.dump(gleiche, open(gz, "w", encoding="utf-8"))
    print("Einträge", len(reihen), "textgleich", len(gleiche["von"]), "Pakete", len(pakete), "Mio. Zeichen", sum(len(r[2]) for r in reihen) / 1e6)


def normiere(a, ketten):
    """Antwort auf die festen Werte bringen; None, wenn die Klasse fehlt."""
    def leer(x):
        return None if x in ("", "null", "None", "keine", "unbekannt") else x
    k = str(a.get("klasse") or "").lower().replace("aktivität", "aktivitaet")
    if k not in KLASSEN:
        return None
    form = a.get("ablauf_form") or "keine"
    ms = a.get("methoden_genannt")
    d = a.get("dauer_min")
    st = leer(a.get("stufe"))
    ke = leer(a.get("kette_hinweis"))
    ab = a.get("reihe_stunde_abgrenzbar")
    return {"klasse": k, "reihe_stunde_abgrenzbar": ab if k == "reihe" and isinstance(ab, bool) else None,
            "ablauf_form": form if form in FORMEN else "keine",
            "methoden_genannt": [str(x)[:60] for x in ms if x][:12] if isinstance(ms, list) else [],
            "sicher": a.get("sicher") if a.get("sicher") in ("hoch", "mittel", "niedrig") else "niedrig",
            "dauer_min": int(d) if isinstance(d, (int, float)) and d > 0 else None,
            "stufe": st if st in STUFEN else None, "kette_hinweis": ke if ke in ketten else None,
            "grossform": str(leer(a.get("grossform")))[:60] if leer(a.get("grossform")) else None, "grund": str(a.get("grund") or "")[:300]}


def antworten(pfad):
    out = {}
    with open(pfad, encoding="utf-8", errors="replace") as fh:
        for z in fh:
            z = z.strip().rstrip(",")
            if z.startswith("{"):
                try:
                    a = json.loads(z)
                    out[int(a["nr"])] = a
                except (ValueError, KeyError, TypeError):
                    pass
    return out


def pruefen(ordner):
    with open(os.path.join(g.ROOT, "data", "ketten.json"), encoding="utf-8") as fh:
        ketten = {k["id"] for k in json.load(fh)}
    gleiche = json.load(open(os.path.join(ordner, "gleiche.json"), encoding="utf-8"))
    urteil, offen, unvollst = {}, [], []
    for p in sorted(glob.glob(os.path.join(ordner, "pakete", "*.ids.json"))):
        name, ids = os.path.basename(p)[:-9], json.load(open(p))
        ap = os.path.join(ordner, "antworten", name + ".jsonl")
        if not os.path.exists(ap):
            offen.append(name)
            continue
        a = {n: normiere(x, ketten) for n, x in antworten(ap).items()}
        if set(a) != set(range(1, len(ids) + 1)) or None in a.values():
            unvollst.append(name)
            continue
        urteil.update({i: a[n] for n, i in enumerate(ids, 1)})
    for nid, quelle in gleiche["von"].items():
        if quelle in urteil:
            urteil[nid] = {**urteil[quelle], "textgleich_mit": quelle}
    with open(os.path.join(g.DATEN, "vorpruefung-haiku.jsonl"), "w", encoding="utf-8", newline="\n") as fh:
        for nid in sorted(urteil):
            fh.write(json.dumps({"wlo_id": nid, **urteil[nid]}, ensure_ascii=False) + "\n")
    print("Urteile", len(urteil), "offene Pakete", len(offen), "unvollständig", unvollst)


if __name__ == "__main__":
    bauen(*sys.argv[2:5]) if sys.argv[1] == "bauen" else pruefen(sys.argv[2])
