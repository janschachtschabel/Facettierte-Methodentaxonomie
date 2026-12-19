"""Gemeinsames für die WLO-Praxis-Skripte: Pfade, alte Korpora, Ausschlussregeln, Signale, Sprache."""
import csv
import glob
import json
import os
import re
import sys
import urllib.parse

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HIER))
DATEN = os.path.join(HIER, "daten")
TESTSATZ = os.path.join(os.path.dirname(HIER), "wlo-testsatz")
sys.path.insert(0, TESTSATZ)
import konvertiere  # noqa: E402,F401
import uebersicht as ue  # noqa: E402

MEDIEN_HOSTS = ("youtube.com", "youtu.be", "youtube-nocookie.com", "vimeo.com", "soundcloud.com", "podigee.io", "flickr.com",
                "pixabay.com", "commons.wikimedia.org", "ardmediathek.de", "zdf.de")


def jsonl(pfad):
    with open(pfad, encoding="utf-8") as fh:
        return [json.loads(z) for z in fh if z.strip()]


def lies_csv(pfad):
    with open(pfad, encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def schreib_csv(pfad, zeilen):
    with open(pfad, "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(zeilen[0]), lineterminator="\n")
        w.writeheader()
        w.writerows(zeilen)


def alte_korpora():
    """wlo_id -> (korpus, zeile); die jüngere Frischsatz-Zeile gewinnt."""
    out = {z["wlo_id"]: ("planungen", z) for z in lies_csv(os.path.join(TESTSATZ, "daten", "korpus-uebersicht.csv"))}
    for z in lies_csv(os.path.join(TESTSATZ, "daten", "frischsatz-korpus.csv")):
        out[z["wlo_id"]] = ("planungen" if z["wlo_id"] in out else "frischsatz", z)
    return out


def verwendete_ids():
    """Schon als Testfälle verwendete wlo_ids."""
    ids = set()
    for o in ("faelle", "pruefsatz", "frischsatz"):
        ids |= {os.path.basename(p)[:-5] for p in glob.glob(os.path.join(TESTSATZ, "daten", o, "*.json"))}

    def sammle(x):
        if isinstance(x, dict):
            if isinstance(x.get("wlo_id"), str):
                ids.add(x["wlo_id"])
            for v in x.values():
                sammle(v)
        elif isinstance(x, list):
            for v in x:
                sammle(v)
    for p in glob.glob(os.path.join(ROOT, "apps", "server", "test", "wlo-real", "*.json")):
        with open(p, encoding="utf-8") as fh:
            sammle(json.load(fh))
    return ids


def eins(p, feld):
    return (p.get(feld) or [""])[0] or ""


def host(url):
    return urllib.parse.urlsplit(url or "").netloc.lower().removeprefix("www.")


def ursprung(m):
    """Adresse des Ursprungsmaterials bei rpi-virtuell-Einträgen: WLO führt sie in der vCard des Anbieters; sonst None.

    rpi-virtuell selbst sperrt automatischen Abruf; die Fremdquelle wird nach ihrer eigenen robots.txt abgerufen."""
    if host(eins(m["p"], "ccm:wwwurl")) != "material.rpi-virtuell.de":
        return None
    for v in m["p"].get("ccm:metadatacontributer_provider", []):
        t = re.search(r"^URL[^:]*:(https?://\S+)", re.sub(r"\r?\n[ \t]", "", v), re.M)
        u = t[1].replace("\\,", ",").replace("\\;", ";") if t else ""
        teile = urllib.parse.urlsplit(u)
        if u and "rpi-virtuell" not in teile.netloc and (teile.path.strip("/") or teile.query):
            return u
    return None


def ausschluss(m):
    """Grund, warum ein Eintrag nicht abgerufen wird, oder None."""
    p = m["p"]
    url = ursprung(m) or eins(p, "ccm:wwwurl")
    h = host(url)
    anbieter = " ".join(p.get("ccm:oeh_publisher_combined", []) + p.get("ccm:replicationsource", [])).lower()
    mime = (m.get("mimetype") or "").lower()
    if h.endswith("oercommons.org") or "oer commons" in anbieter or "oercommons" in anbieter:
        return "OER Commons"
    if h.endswith("geogebra.org") or "geogebra" in anbieter:
        return "GeoGebra"
    if h.endswith("serlo.org") or "serlo" in anbieter:
        return "Serlo"
    if any(h == x or h.endswith("." + x) for x in MEDIEN_HOSTS) or mime.split("/")[0] in ("video", "image", "audio"):
        return "Video/Bild/Audio"
    if not url and not (m.get("downloadUrl") and str(m.get("size") or "0") != "0"):
        return "keine Adresse"
    return None


DE = set("und der die das ist nicht mit für eine einen werden auf im den zu sie wird von sich auch oder als".split())
EN = set("the and of to is in that for with are this you on students can be will as it by".split())
FR = set("le la les des et est une pour dans que qui vous sur avec pas du".split())
ES = set("el los las una para con que por del se es como más su al".split())


def sprache(t):
    w = re.findall(r"[a-zäöüßéèñ]+", t[:30000].lower())
    if len(w) < 30:
        return "unbekannt"
    n = {k: sum(x in s for x in w) / len(w) for k, s in (("de", DE), ("en", EN), ("fr", FR), ("es", ES))}
    best = max(n, key=n.get)
    return best if n[best] >= 0.06 else "unbekannt"
