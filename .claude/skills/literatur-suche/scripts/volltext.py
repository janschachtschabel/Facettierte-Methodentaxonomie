#!/usr/bin/env python3
"""Legale Open-Access-Volltexte zu einer DOI finden und auf Wunsch laden.

Fragt nur Dienste, die rechtmäßig frei zugängliche Fassungen nachweisen: Unpaywall, OpenAlex, Semantic Scholar,
CORE (mit Schlüssel) und arXiv. Schattenbibliotheken (Sci-Hub, LibGen, Anna's Archive, Z-Library u. a.) werden
nie angefragt; Adressen dorthin werden verworfen, auch nach einer Weiterleitung.

Aufruf:
  python volltext.py 10.1080/02671522.2019.1601756                 # Fundorte anzeigen
  python volltext.py 10.1080/02671522.2019.1601756 --laden paper/volltexte
  python volltext.py --datei dois.txt --laden paper/volltexte --json
Umgebung: LITERATUR_MAILTO (für Unpaywall nötig, nur eine von Jan freigegebene Adresse), CORE_API_KEY und
SEMANTIC_SCHOLAR_API_KEY (optional).
Nur Python-Standardbibliothek. Beim Laden entsteht neben jeder PDF eine .json mit Herkunft und Lizenz.
"""
from __future__ import annotations

import argparse
import datetime as _dt
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = "fmt-literatur-suche/1.1 (+https://github.com/janschachtschabel/Facettierte-Methodentaxonomie)"
TIMEOUT = 30
MAX_BYTES = 50 * 1024 * 1024

# Schattenbibliotheken und ihre Spiegel. Gleiche Liste steht als Deny-Regel in .claude/settings.json.
GESPERRT = ("sci-hub", "scihub", "sci-net", "libgen", "library.lol", "annas-archive", "annas-blog", "z-lib",
            "z-library", "zlibrary", "1lib", "singlelogin", "booksc", "b-ok", "libstc", "standard-template-construct",
            "nexus-stc", "wellesu")


def gesperrt(url: str) -> bool:
    host = (urllib.parse.urlsplit(url).hostname or "").lower()
    if not host:
        return True
    return any(g in host for g in GESPERRT)


def doi_normal(x: str) -> str:
    x = x.strip()
    x = re.sub(r"^(https?://(dx\.)?doi\.org/|doi:\s*)", "", x, flags=re.I)
    return x


# Bekannte, verlässliche Orte für freie Fassungen; sie werden vor unbekannten Hosts versucht.
VERTRAUT = ("arxiv.org", "ncbi.nlm.nih.gov", "europepmc.org", "core.ac.uk", "files.eric.ed.gov", "zenodo.org",
            "hal.science", "archives-ouvertes.fr", "pedocs.de", "ssoar.info", "econstor.eu", "osf.io", "doaj.org",
            "figshare.com", "biorxiv.org", "psyarxiv.com", "edarxiv.org", "plos.org", "frontiersin.org",
            "springeropen.com", "mdpi.com", "uni-", "tu-", ".edu", ".ac.uk", ".ac.at")


def vertraut(url: str) -> bool:
    host = (urllib.parse.urlsplit(url).hostname or "").lower()
    return any(t in host for t in VERTRAUT)


def _get_json(url: str, headers: dict | None = None, versuche: int = 3) -> dict:
    """JSON holen, bei 429/5xx bis zu zweimal wiederholen (Retry-After, sonst 3 s, 6 s)."""
    if gesperrt(url):
        raise PermissionError(f"gesperrte Adresse: {url}")
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json", **(headers or {})})
    for v in range(versuche):
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or v == versuche - 1:
                raise
            try:
                pause = min(float(e.headers.get("Retry-After", "")), 20.0)
            except (TypeError, ValueError):
                pause = 3.0 * (v + 1)
            time.sleep(pause)
    raise RuntimeError("unerreichbar")


def _ort(quelle, url, art, lizenz="", version="", wirt="") -> dict:
    return {"quelle": quelle, "url": url, "art": art, "lizenz": lizenz or "", "version": version or "",
            "wirt": wirt or ""}


# ---------- Abfragen (URL-Bau und Auswertung getrennt, damit offline testbar) ----------
def unpaywall_url(doi: str, mail: str) -> str:
    return f"https://api.unpaywall.org/v2/{urllib.parse.quote(doi)}?" + urllib.parse.urlencode({"email": mail})


def parse_unpaywall(d: dict) -> tuple[dict, list[dict]]:
    info = {"titel": d.get("title") or "", "oa_status": d.get("oa_status") or "", "ist_oa": bool(d.get("is_oa"))}
    orte = []
    for loc in d.get("oa_locations") or []:
        for feld, art in (("url_for_pdf", "pdf"), ("url_for_landing_page", "seite")):
            if loc.get(feld):
                orte.append(_ort("unpaywall", loc[feld], art, loc.get("license"), loc.get("version"),
                                 loc.get("host_type")))
    return info, orte


def openalex_url(doi: str, mail: str) -> str:
    p = {"select": "title,open_access,best_oa_location,locations"}
    if mail:
        p["mailto"] = mail
    k = os.environ.get("OPENALEX_API_KEY", "").strip()
    if k:
        p["api_key"] = k
    return f"https://api.openalex.org/works/doi:{urllib.parse.quote(doi)}?" + urllib.parse.urlencode(p)


def parse_openalex(d: dict) -> tuple[dict, list[dict]]:
    oa = d.get("open_access") or {}
    info = {"titel": d.get("title") or "", "oa_status": oa.get("oa_status") or "", "ist_oa": bool(oa.get("is_oa"))}
    orte = []
    for loc in d.get("locations") or []:
        if not loc.get("is_oa"):
            continue
        wirt = ((loc.get("source") or {}).get("type")) or ""
        if loc.get("pdf_url"):
            orte.append(_ort("openalex", loc["pdf_url"], "pdf", loc.get("license"), loc.get("version"), wirt))
        if loc.get("landing_page_url"):
            orte.append(_ort("openalex", loc["landing_page_url"], "seite", loc.get("license"), loc.get("version"), wirt))
    return info, orte


def s2_url(doi: str) -> str:
    return (f"https://api.semanticscholar.org/graph/v1/paper/DOI:{urllib.parse.quote(doi)}?"
            + urllib.parse.urlencode({"fields": "title,openAccessPdf,externalIds"}))


def parse_s2(d: dict) -> tuple[dict, list[dict]]:
    info = {"titel": d.get("title") or ""}
    orte = []
    oa = d.get("openAccessPdf") or {}
    if oa.get("url"):
        orte.append(_ort("semanticscholar", oa["url"], "pdf", oa.get("license"), oa.get("status")))
    ax = (d.get("externalIds") or {}).get("ArXiv")
    if ax:
        orte.append(_ort("arxiv", f"https://arxiv.org/pdf/{ax}", "pdf", "", "preprint", "repository"))
    return info, orte


def core_url(doi: str) -> str:
    return "https://api.core.ac.uk/v3/search/works?" + urllib.parse.urlencode({"q": f'doi:"{doi}"', "limit": "3"})


def parse_core(d: dict) -> tuple[dict, list[dict]]:
    orte = []
    for w in d.get("results") or []:
        if w.get("downloadUrl"):
            orte.append(_ort("core", w["downloadUrl"], "pdf", "", "", "repository"))
    return {}, orte


def arxiv_aus_doi(doi: str) -> list[dict]:
    m = re.match(r"10\.48550/arxiv\.(.+)$", doi, flags=re.I)
    return [_ort("arxiv", f"https://arxiv.org/pdf/{m.group(1)}", "pdf", "", "preprint", "repository")] if m else []


# ---------- Ablauf ----------
def fundorte(doi: str) -> dict:
    doi = doi_normal(doi)
    mail = os.environ.get("LITERATUR_MAILTO", "").strip()
    s2k = os.environ.get("SEMANTIC_SCHOLAR_API_KEY", "").strip()
    corek = os.environ.get("CORE_API_KEY", "").strip()
    abfragen = [
        ("unpaywall", (lambda: unpaywall_url(doi, mail)) if mail else None, parse_unpaywall, None,
         "kein LITERATUR_MAILTO gesetzt"),
        ("openalex", lambda: openalex_url(doi, mail), parse_openalex, None, ""),
        ("semanticscholar", lambda: s2_url(doi), parse_s2, {"x-api-key": s2k} if s2k else None, ""),
        ("core", (lambda: core_url(doi)) if corek else None, parse_core, {"Authorization": f"Bearer {corek}"},
         "kein CORE_API_KEY gesetzt"),
    ]
    info, orte, prot = {"doi": doi}, arxiv_aus_doi(doi), []
    for name, url_f, parse_f, head, grund in abfragen:
        if url_f is None:
            prot.append({"quelle": name, "uebersprungen": grund})
            continue
        url = url_f()
        try:
            i, o = parse_f(_get_json(url, head))
            for k, v in i.items():
                info.setdefault(k, v) if v not in ("", None) else None
            orte += o
            prot.append({"quelle": name, "orte": len(o)})
        except Exception as e:  # 404 heißt bei diesen Diensten meist: DOI dort unbekannt
            prot.append({"quelle": name, "fehler": f"{type(e).__name__}: {e}"})
    sauber, gesehen = [], set()
    for o in orte:
        if gesperrt(o["url"]) or o["url"] in gesehen:
            continue
        gesehen.add(o["url"])
        sauber.append(o)
    # PDFs zuerst; dann bekannte Repositorien und Verlage vor unbekannten Hosts; dann veröffentlichte Fassung
    # vor akzeptierter vor Preprint
    rang = {"publishedVersion": 0, "acceptedVersion": 1, "submittedVersion": 2}

    def ort_rang(o):
        if vertraut(o["url"]):
            return 0
        return 1 if o["wirt"] in ("publisher", "journal") else 2
    sauber.sort(key=lambda o: (o["art"] != "pdf", ort_rang(o), rang.get(o["version"], 3)))
    return {"info": info, "orte": sauber, "protokoll": prot}


def dateiname(doi: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", doi).strip("_")[:120] + ".pdf"


def ist_pdf(daten: bytes) -> bool:
    return daten.startswith(b"%PDF-") and b"%%EOF" in daten[-4096:]


def laden(ergebnis: dict, ordner: str) -> dict:
    doi = ergebnis["info"]["doi"]
    os.makedirs(ordner, exist_ok=True)
    ziel = os.path.join(ordner, dateiname(doi))
    versuche = []
    for o in [o for o in ergebnis["orte"] if o["art"] == "pdf"]:
        try:
            req = urllib.request.Request(o["url"], headers={"User-Agent": UA, "Accept": "application/pdf"})
            with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                endadresse = r.geturl()
                if gesperrt(endadresse):
                    raise PermissionError(f"Weiterleitung auf gesperrte Adresse: {endadresse}")
                daten = r.read(MAX_BYTES + 1)
            if len(daten) > MAX_BYTES:
                raise ValueError("größer als 50 MB")
            if not ist_pdf(daten):
                raise ValueError("Antwort ist keine vollständige PDF (oft Anmeldeseite oder Cookie-Sperre)")
            with open(ziel + ".part", "wb") as f:
                f.write(daten)
            os.replace(ziel + ".part", ziel)
            herkunft = {"doi": doi, "titel": ergebnis["info"].get("titel", ""), "datei": os.path.basename(ziel),
                        "url": o["url"], "endadresse": endadresse, "quelle": o["quelle"], "lizenz": o["lizenz"],
                        "version": o["version"], "wirt": o["wirt"], "oa_status": ergebnis["info"].get("oa_status", ""),
                        "bytes": len(daten), "geladen": _dt.datetime.now().isoformat(timespec="seconds"),
                        "hinweis": "Titel in der PDF von Hand prüfen, bevor Aussagen daraus zitiert werden."}
            with open(ziel[:-4] + ".json", "w", encoding="utf-8") as f:
                json.dump(herkunft, f, ensure_ascii=False, indent=2)
            return {"geladen": ziel, "herkunft": herkunft, "versuche": versuche}
        except Exception as e:
            versuche.append({"url": o["url"], "fehler": f"{type(e).__name__}: {e}"})
    return {"geladen": None, "versuche": versuche}


def markdown(e: dict, lad: dict | None) -> str:
    i = e["info"]
    z = [f"## {i['doi']} — {i.get('titel', '')}", f"OA-Status: {i.get('oa_status') or 'unbekannt'}", ""]
    for p in e["protokoll"]:
        z.append(f"- {p['quelle']}: " + (f"{p['orte']} Fundorte" if "orte" in p else
                                         f"übersprungen ({p['uebersprungen']})" if "uebersprungen" in p else
                                         f"FEHLER {p['fehler']}"))
    z.append("")
    if not e["orte"]:
        z.append("Keine legale freie Fassung gefunden. Über Bibliothek/Fernleihe oder Autorenanfrage besorgen.")
    for n, o in enumerate(e["orte"], 1):
        z.append(f"{n}. [{o['art']}] {o['url']} · {o['quelle']} · Lizenz {o['lizenz'] or '?'} · "
                 f"{o['version'] or '?'} · {o['wirt'] or '?'}")
    if lad is not None:
        z.append("")
        z.append(f"Geladen: {lad['geladen']}" if lad["geladen"] else "Nicht geladen (keine PDF-Adresse lieferte eine PDF).")
        for v in lad["versuche"]:
            z.append(f"- verworfen: {v['url']} ({v['fehler']})")
    return "\n".join(z) + "\n"


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("doi", nargs="*")
    ap.add_argument("--datei", help="Textdatei mit einer DOI je Zeile")
    ap.add_argument("--laden", metavar="ORDNER", help="beste legale PDF in diesen Ordner laden")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    dois = list(a.doi)
    if a.datei:
        with open(a.datei, encoding="utf-8") as f:
            dois += [z.strip() for z in f if z.strip() and not z.startswith("#")]
    if not dois:
        ap.error("mindestens eine DOI angeben")
    alle, gefunden = [], 0
    for d in dois:
        e = fundorte(d)
        lad = laden(e, a.laden) if a.laden else None
        gefunden += bool(e["orte"])
        alle.append({**e, "laden": lad})
        if not a.json:
            sys.stdout.write(markdown(e, lad) + "\n")
    if a.json:
        sys.stdout.write(json.dumps(alle, ensure_ascii=False, indent=2))
    antwortete = any("orte" in p for e in alle for p in e["protokoll"])
    return 0 if antwortete else 1


if __name__ == "__main__":
    sys.exit(main())
