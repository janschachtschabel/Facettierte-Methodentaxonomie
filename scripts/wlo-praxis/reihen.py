#!/usr/bin/env python3
"""Probe: Lassen sich die ganzen WLO-Unterrichtsreihen in einzelne Stunden zerlegen, und wie viele Trainingsfälle ergibt das?

  python -X utf8 scripts/wlo-praxis/reihen.py ziehen                                daten/reihen-probe.txt (50 zufällige Reihen)
  python -X utf8 scripts/wlo-praxis/reihen.py zerlegen    <arbeitsordner> --lauf=a --grenze=<Tokens> [--voll=0.96 --parallel=3]   zweimal: a und b
  python -X utf8 scripts/wlo-praxis/reihen.py stuecke     <arbeitsordner>           <arbeitsordner>/reihen/eingaben.jsonl
  python -X utf8 scripts/wlo-praxis/reihen.py auswerten   <arbeitsordner> --grenze=<Tokens> [--voll --stapel --parallel]
  python -X utf8 scripts/wlo-praxis/reihen.py zweitlesung <arbeitsordner> --grenze=<Tokens> [--voll --stapel --parallel]
  python -X utf8 scripts/wlo-praxis/reihen.py bericht     <arbeitsordner>           daten/reihen-probe.json (Zahlen ohne Texte)

Das Modell nennt nur Zeilennummern; der Text einer Stunde wird aus dem Original geschnitten, nie neu geschrieben. Danach durchläuft jede Stunde dieselbe
Auswertung und Zweitlesung wie die übrigen WLO-Einträge (auswerten.py). Texte und Antworten bleiben lokal. Plan und Ergebnis: daten/reihen-probe.md.
"""
import collections
import json
import os
import random
import re
import sys
import threading
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auswerten as A  # noqa: E402

g, P, B, S, D = A.g, A.P, A.B, A.S, A.D
PROBE = os.path.join(g.DATEN, "reihen-probe.txt")
BERICHT = os.path.join(g.DATEN, "reihen-probe.json")
VORGABE = os.path.join(g.HIER, "anweisung-zerlegen.md")
ANZAHL, START = 50, 20261227
HOECHSTENS = 60000  # Zeichen je Reihe
ZEILE = 500


def reihen():
    """fall-Kennungen aller brauchbaren Reihen, die nicht gesperrt sind (1.228)."""
    teil = {z["fall"]: z["teil"] for z in g.lies_csv(A.AUSWAHL)}
    art = {z["fall"]: z["art_eintrag"] for z in g.lies_csv(os.path.join(g.DATEN, "auswertung-elemente.csv"))}
    return sorted(f for f, a in art.items() if a == "reihe" and teil[f] == "offen")


def zeilen(text):
    """Text in Zeilen; überlange Absätze an Satzenden geteilt, damit auch dort geschnitten werden kann."""
    out = []
    for z in text.split("\n"):
        rest = z.strip()
        while len(rest) > ZEILE:
            enden = [m.end() for m in re.finditer(r"[.!?;:]\s", rest[:ZEILE])]
            n = enden[-1] if enden and enden[-1] > 80 else ZEILE
            out.append(rest[:n].strip())
            rest = rest[n:].strip()
        if rest:
            out.append(rest)
    return out


def pruefe(a, n):
    """Fehlertext oder None für eine Antwort zu einem Text mit n Zeilen."""
    if not isinstance(a, dict) or not isinstance(a.get("stunden"), list):
        return "Form"
    belegt = set()
    for s in a["stunden"]:
        if not isinstance(s, dict) or s.get("detail") not in (0, 1, 2, 3) or not isinstance(s.get("zeilen"), list) or not s["zeilen"]:
            return "Stunde unvollständig"
        for b in s["zeilen"]:
            if not (isinstance(b, list) and len(b) == 2 and all(type(x) is int for x in b) and 1 <= b[0] <= b[1] <= n):
                return "Zeilenbereich"
            neu = set(range(b[0], b[1] + 1))
            if belegt & neu:
                return "Zeile in zwei Stunden"
            belegt |= neu
    return None


def schnitt(zeilen_, stunde):
    return "\n".join("\n".join(zeilen_[a - 1:b]) for a, b in sorted(stunde["zeilen"]))


def deckung(a, b):
    """Anteil der Stunden aus a, zu denen b eine Stunde mit mindestens 70 % gemeinsamen Zeilen hat (Schnitt durch Vereinigung)."""
    m = [[{x for v, w in s["zeilen"] for x in range(v, w + 1)} for s in t] for t in (a, b)]
    return sum(any(len(x & y) / len(x | y) >= 0.7 for y in m[1]) for x in m[0])


def hochrechnung(je_reihe, gesamt, mal=10000):
    """(Schätzwert, untere, obere Grenze) für alle Reihen; 90-%-Bereich, gezogen werden ganze Reihen, weil deren Stunden zusammenhängen."""
    r, n = random.Random(START), len(je_reihe)
    w = sorted(sum(r.choices(je_reihe, k=n)) / n * gesamt for _ in range(mal))
    return round(sum(je_reihe) / n * gesamt), round(w[int(mal * .05)]), round(w[int(mal * .95)])


# --- Schritte

def ordner_(ordner):
    o = os.path.join(ordner, "reihen")
    os.makedirs(o, exist_ok=True)
    return o


def probe():
    with open(PROBE, encoding="utf-8") as fh:
        return fh.read().split()


def ziehen():
    alle = reihen()
    with open(PROBE, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(random.Random(START).sample(alle, ANZAHL)) + "\n")
    print(ANZAHL, "von", len(alle), "Reihen")


def volltexte(ordner, faelle):
    """{fall: (Kopfzeile, [Zeilen], gekürzt)} mit dem ganzen Text, nicht dem Auszug der Auswertung."""
    korpus, roh = B.korpus(), B.texte_sauber(ordner)
    ids = {z["fall"]: z["wlo_id"] for z in g.lies_csv(A.AUSWAHL)}
    out = {}
    for f in faelle:
        z, t = korpus[ids[f]], P.glatt(roh[ids[f]][0])
        kopf = f"Titel: {z['titel'].strip()}\nTyp: {z['typ']} | Fach: {z['fach'] or '?'} | Stufe: {z['stufe'] or '?'}"
        out[f] = (kopf, zeilen(t[:HOECHSTENS]), len(t) > HOECHSTENS)
    return out


def zerlegen(ordner, schalter):
    """Je Aufruf eine Reihe; hält an der Tokengrenze, am Kontingent oder bevor Aufrufe kostenpflichtig würden."""
    o, texte = ordner_(ordner), volltexte(ordner, probe())
    aus = os.path.join(o, f"zerlegung-{schalter['lauf']}.jsonl")
    fertig = {a["fall"] for a in D.lies(aus)} if os.path.exists(aus) else set()
    rufe = S.claude(os.path.abspath(VORGABE), "claude-sonnet-5-6", "low")
    schloss, tokens, halt = threading.Lock(), [0], []

    def eine(f):
        kopf, zz, _ = texte[f]
        eingabe = [{"fall": f, "stellen": [], "text": kopf + "\n" + "\n".join(f"{i}| {z}" for i, z in enumerate(zz, 1))}]
        for _ in range(2):
            with schloss:
                if halt or tokens[0] >= int(schalter["grenze"]):
                    return
            try:
                antworten, usage = rufe(eingabe)
            except S.Kontingentende:
                halt.append("Kontingent")
                return
            except Exception as e:  # ein gescheiterter Aufruf darf die übrigen nicht mitreißen
                print(f, str(e)[:200], flush=True)
                continue
            a = next((x for x in antworten if x.get("fall") == f), None)
            fehler = pruefe(a, len(zz))
            k = usage.get("kontingent")
            with schloss:
                tokens[0] += sum(usage.get(x) or 0 for x in S.ARTEN_VERBRAUCH)
                if k and (k["kostenpflichtig"] or any(w >= float(schalter.get("voll", .96)) for w, _ in k["fenster"].values())):
                    halt.append(f"Kontingent {k['fenster']}")
                if not fehler:
                    with open(aus, "a", encoding="utf-8", newline="\n") as fh:
                        fh.write(json.dumps(a, ensure_ascii=False) + "\n")
                    return
            print(f, fehler, flush=True)

    with ThreadPoolExecutor(int(schalter.get("parallel", 3))) as p:
        list(p.map(eine, [f for f in texte if f not in fertig]))
    stand = {"fertig": len(D.lies(aus)) if os.path.exists(aus) else 0, "tokens": tokens[0], "angehalten": halt[:1]}
    with open(os.path.join(o, "verbrauch.jsonl"), "a", encoding="utf-8", newline="\n") as fh:
        fh.write(json.dumps({"schritt": "zerlegen-" + schalter["lauf"], **stand}, ensure_ascii=False) + "\n")
    print(stand)


def stuecke(ordner):
    """Stunden mit Detail ab 1 und mindestens 300 Zeichen als Eingaben der gewohnten Auswertung."""
    o, texte = ordner_(ordner), volltexte(ordner, probe())
    P.MAX = A.ZEICHEN
    ein, meta = [], []
    for a in D.lies(os.path.join(o, "zerlegung-a.jsonl")):
        kopf, zz, _ = texte[a["fall"]]
        for n, s in enumerate(a["stunden"], 1):
            t, fall = schnitt(zz, s), f"{a['fall']}-{n:02d}"
            meta.append({"fall": fall, "reihe": a["fall"], "detail": s["detail"], "minuten": s.get("minuten"), "zeichen": len(t)})
            if s["detail"] and len(t) >= 300:
                ein.append({"fall": fall, "stellen": [], "text": f"{kopf}\nStunde aus dieser Reihe: {s.get('titel', '')}\n{P.auszug(t)}"})
    D.schreibe(os.path.join(o, "eingaben.jsonl"), ein)
    D.schreibe(os.path.join(o, "stuecke.jsonl"), meta)
    print(len(meta), "Stunden,", len(ein), "zur Auswertung")


def erlaubt_():
    return {z: w - {None} for z, w in D.vokabular(D.lies(os.path.join(D.SETFIT, "daten-final.jsonl"))).items()}


def lauf(ordner, schalter, schritt, ein, anweisung, huelle, stapel):
    o, erlaubt = ordner_(ordner), erlaubt_()
    rufe = huelle(S.claude(os.path.abspath(anweisung), "claude-sonnet-5-6", "low"), erlaubt)
    stand = S.arbeite(ein, os.path.join(o, schritt + ".jsonl"), rufe, erlaubt, int(schalter.get("stapel", stapel)), int(schalter.get("parallel", 3)),
                      int(schalter["grenze"]), voll=float(schalter.get("voll", .96)))
    with open(os.path.join(o, "verbrauch.jsonl"), "a", encoding="utf-8", newline="\n") as fh:
        fh.write(json.dumps({"schritt": schritt, "fertig": stand["fertig"], "tokens": sum(stand["verbrauch"].get(k, 0) for k in S.ARTEN_VERBRAUCH),
                             "angehalten": stand["angehalten"], "offen": len(stand["offen"])}, ensure_ascii=False) + "\n")
    print(json.dumps(stand, ensure_ascii=False, indent=1))


def auswerten(ordner, schalter):
    lauf(ordner, schalter, "ergebnis", D.lies(os.path.join(ordner_(ordner), "eingaben.jsonl")), os.path.join(ordner, "auswertung", "anweisung.md"),
         lambda rufe, erlaubt: A.huelle(rufe, A.katalog(), erlaubt), 8)


def einzelstunde(a):
    """Die Auswertung sieht unabhängig von der Zerlegung genau eine Stunde oder Aktivität mit passender Kette."""
    return bool(a.get("brauchbar") and a.get("art") in ("stunde", "aktivitaet") and a.get("text_passt", True) and a["merkmale"]["kette"])


def zweitlesung(ordner, schalter):
    pfad = os.path.join(ordner_(ordner), "anweisung-zweitlesung.md")
    with open(pfad, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(A.zweit_anweisung())

    def huelle(rufe, _):
        def f(faelle):
            antworten, verbrauch = rufe(faelle)
            return [{**a, "anfrage": "–", "stellen": []} for a in antworten if isinstance(a, dict)], verbrauch
        return f
    ein = [{"fall": a["fall"], "text": a["anfrage"], "stellen": []} for a in D.lies(os.path.join(ordner_(ordner), "ergebnis.jsonl")) if einzelstunde(a)]
    lauf(ordner, schalter, "zweitlesung", ein, pfad, huelle, 25)


def ueberschneidung(ordner, stuecke_):
    """({Stunden mit Text aus dem Training}, {Stunden mit Text aus dem Testsatz})"""
    roh = {i: P.glatt(t) for i, (t, _) in B.texte_sauber(ordner).items()}
    ids = {z["fall"]: z["wlo_id"] for z in g.lies_csv(A.AUSWAHL)}
    ergebnis = D.lies(os.path.join(ordner, "auswertung", "ergebnis.jsonl"))
    training = {ids[a["fall"]] for a in ergebnis if a.get("brauchbar") and a.get("art") in ("stunde", "reihe-stunde", "aktivitaet")}
    out = []
    for menge in (training, set(A.testfaelle())):
        fremd = {i: roh[i] for i in menge if i in roh}
        out.append(A.gleiche_herkunft({**fremd, **stuecke_}, set(fremd)) & stuecke_.keys())
    return out


def bericht(ordner):
    o = ordner_(ordner)
    lies = lambda n: D.lies(os.path.join(o, n))
    za, zb = ({a["fall"]: a["stunden"] for a in lies(f"zerlegung-{x}.jsonl")} for x in "ab")
    meta = {m["fall"]: m for m in lies("stuecke.jsonl")}
    erg, zwei = {a["fall"]: a for a in lies("ergebnis.jsonl")}, {a["fall"]: a for a in lies("zweitlesung.jsonl")}
    texte = volltexte(ordner, probe())
    voll = {f"{f}-{n:02d}": schnitt(texte[f][1], s) for f, st in za.items() for n, s in enumerate(st, 1)}
    im_training, im_test = ueberschneidung(ordner, voll)
    einig = {f for f, a in erg.items() if einzelstunde(a) and f in zwei and A.einig(a, zwei[f])["kette"]}
    gut = einig - im_training - im_test
    je = collections.Counter(meta[f]["reihe"] for f in gut)
    lang = {f for f, a in texte.items() if sum(map(len, a[1])) > A.ZEICHEN}
    beide = [f for f in za if f in zb]
    gesamt = len(reihen())
    verbrauch = collections.Counter()
    for v in lies("verbrauch.jsonl"):
        verbrauch[v["schritt"]] += v["tokens"]
    zahl = lambda f: dict(sorted(collections.Counter(map(f, meta.values())).items(), key=str))
    out = {
        "reihen": len(za), "reihen_gesamt": gesamt, "ohne_stunden": sum(not s for s in za.values()), "text_gekuerzt": sum(t[2] for t in texte.values()),
        "stunden_gefunden": len(meta), "detail": zahl(lambda m: m["detail"]), "unter_300_zeichen": sum(m["zeichen"] < 300 for m in meta.values()),
        "zwei_zerlegungen": {"verglichen": len(beide), "gleiche_zahl": sum(len(za[f]) == len(zb[f]) for f in beide),
                             "hoechstens_eine_daneben": sum(abs(len(za[f]) - len(zb[f])) <= 1 for f in beide),
                             "stunden_a": sum(len(za[f]) for f in beide), "davon_in_b": sum(deckung(za[f], zb[f]) for f in beide)},
        "ausgewertet": len(erg), "brauchbar": sum(bool(a["brauchbar"]) for a in erg.values()),
        "art": dict(collections.Counter(a.get("art") for a in erg.values() if a["brauchbar"])), "eine_stunde_mit_kette": sum(map(einzelstunde, erg.values())),
        "kette_bestaetigt": len(einig), "schon_im_training": len(einig & im_training), "aus_testsatz": len(einig & im_test), "trainingsfaelle": len(gut),
        "je_detail": {d: [sum(meta[f]["detail"] == d for f in gut), sum(meta[f]["detail"] == d for f in erg)] for d in (1, 2, 3)},
        "reihen_mit_trainingsfall": len(je), "groesster_anteil_einer_reihe": max(je.values(), default=0),
        "reihen_ueber_8000_zeichen": {"reihen": len(lang), "trainingsfaelle": sum(n for f, n in je.items() if f in lang)},
        "ketten": dict(collections.Counter(erg[f]["merkmale"]["kette"] for f in gut).most_common()),
        "hochrechnung_90": hochrechnung([je[f] for f in za], gesamt), "je_reihe": sorted((je[f] for f in za), reverse=True),
        "hoechstens_drei_je_reihe_90": hochrechnung([min(3, je[f]) for f in za], gesamt), "tokens": dict(verbrauch),
        "tokens_alle_reihen": round((sum(verbrauch.values()) - verbrauch["zerlegen-b"]) / max(len(za), 1) * gesamt),
    }
    with open(BERICHT, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    kontrolle = random.Random(START).sample(sorted(gut), min(30, len(gut)))
    D.schreibe(os.path.join(o, "kontrolle.jsonl"), [{"fall": f, "zeilen": za[meta[f]["reihe"]][int(f[-2:]) - 1]["zeilen"], "text": voll[f], "anfrage": erg[f]["anfrage"],
                                                     "merkmale": erg[f]["merkmale"]} for f in kontrolle])
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8")
    schalter = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--"))
    befehl, *ordner = [a for a in sys.argv[1:] if not a.startswith("--")]
    if befehl == "ziehen":
        ziehen()
    elif befehl in ("stuecke", "bericht"):
        {"stuecke": stuecke, "bericht": bericht}[befehl](ordner[0])
    else:
        {"zerlegen": zerlegen, "auswerten": auswerten, "zweitlesung": zweitlesung}[befehl](ordner[0], schalter)
