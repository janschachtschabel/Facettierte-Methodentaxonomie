#!/usr/bin/env python3
"""Literatursuche über offene Kataloge: OpenAlex, Crossref, DNB (SRU), ERIC, Semantic Scholar, arXiv, DOAJ, CORE.

Nur Python-Standardbibliothek. Liest nur Metadaten, lädt keine Volltexte (dafür volltext.py, nur legale OA-Quellen).
Aufruf:
  python suche.py "Suchbegriffe" [-q openalex,crossref,dnb] [-n 10] [--ab 2010] [--json] [--protokoll datei.md]
Ausgabe: Markdown-Liste (oder JSON) mit Identifier (DOI, ISBN, URN, ERIC-Nummer, arXiv-ID).
Schlüssel (optional, höhere Grenzen): SEMANTIC_SCHOLAR_API_KEY, CORE_API_KEY (ohne ihn sperrt CORE nach wenigen Anfragen).
"""
from __future__ import annotations

import argparse
import datetime as _dt
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

UA = "fmt-literatur-suche/1.0 (+https://github.com/janschachtschabel/Facettierte-Methodentaxonomie)"
TIMEOUT = 25


class Uebersprungen(Exception):
    """Quelle bewusst nicht abgefragt (z. B. fehlender Schlüssel). Kein Netzfehler, kein Ergebnis."""


WIEDERHOLEN = (429, 500, 502, 503, 504)


def _warte(e: urllib.error.HTTPError, versuch: int) -> float:
    try:
        return min(float(e.headers.get("Retry-After", "")), 20.0)
    except (TypeError, ValueError):
        return 3.0 * (versuch + 1)


def _get(url: str, headers: dict | None = None, versuche: int = 3) -> str:
    """GET mit bis zu zwei Wiederholungen bei 429/5xx (Wartezeit aus Retry-After, sonst 3 s, 6 s)."""
    req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    for v in range(versuche):
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code not in WIEDERHOLEN or v == versuche - 1:
                raise
            time.sleep(_warte(e, v))
    raise RuntimeError("unerreichbar")


def _mailto() -> dict:
    m = os.environ.get("LITERATUR_MAILTO", "").strip()
    return {"mailto": m} if m else {}


# ---------- OpenAlex ----------
def openalex_url(q: str, n: int, ab: int | None) -> str:
    p = {"search": q, "per-page": str(n),
         "select": "id,doi,title,publication_year,authorships,primary_location,type,cited_by_count,abstract_inverted_index,open_access"}
    if ab:
        p["filter"] = f"from_publication_date:{ab}-01-01"
    p.update(_mailto())
    k = os.environ.get("OPENALEX_API_KEY", "").strip()
    if k:  # ohne Schlüssel drosselt OpenAlex stärker (HTTP 429)
        p["api_key"] = k
    return "https://api.openalex.org/works?" + urllib.parse.urlencode(p)


def _abstract(inv: dict | None) -> str:
    if not inv:
        return ""
    pos = sorted((i, w) for w, idx in inv.items() for i in idx)
    return " ".join(w for _, w in pos)


def parse_openalex(text: str) -> list[dict]:
    out = []
    for w in json.loads(text).get("results", []):
        loc = (w.get("primary_location") or {}).get("source") or {}
        doi = (w.get("doi") or "").replace("https://doi.org/", "")
        out.append({
            "quelle": "openalex",
            "titel": html.unescape(w.get("title") or ""),
            "autoren": [a.get("author", {}).get("display_name", "") for a in w.get("authorships", [])],
            "jahr": w.get("publication_year"),
            "ort": loc.get("display_name") or "",
            "typ": w.get("type") or "",
            "doi": doi,
            "isbn": "",
            "urn": "",
            "zitiert": w.get("cited_by_count"),
            "abstract": _abstract(w.get("abstract_inverted_index"))[:600],
            "id": w.get("id") or "",
            "eric": "", "arxiv": "",
            "oa_pdf": (w.get("open_access") or {}).get("oa_url") or "",
        })
    return out


# ---------- Crossref ----------
def crossref_url(q: str, n: int, ab: int | None) -> str:
    p = {"query.bibliographic": q, "rows": str(n),
         "select": "DOI,title,author,issued,container-title,type,ISBN,is-referenced-by-count"}
    if ab:
        p["filter"] = f"from-pub-date:{ab}"
    p.update(_mailto())
    return "https://api.crossref.org/works?" + urllib.parse.urlencode(p)


def parse_crossref(text: str) -> list[dict]:
    out = []
    for it in json.loads(text).get("message", {}).get("items", []):
        parts = ((it.get("issued") or {}).get("date-parts") or [[None]])[0]
        out.append({
            "quelle": "crossref",
            "titel": html.unescape(" ".join(it.get("title") or [])),
            "autoren": [" ".join(x for x in (a.get("given"), a.get("family")) if x) or a.get("name", "")
                        for a in it.get("author", [])],
            "jahr": parts[0] if parts else None,
            "ort": html.unescape(" ".join(it.get("container-title") or [])),
            "typ": it.get("type") or "",
            "doi": it.get("DOI") or "",
            "isbn": ", ".join(it.get("ISBN") or []),
            "urn": "",
            "zitiert": it.get("is-referenced-by-count"),
            "abstract": "",
            "id": "",
            "eric": "", "arxiv": "", "oa_pdf": "",
        })
    return out


# ---------- DNB (SRU, Dublin Core) ----------
DC = "{http://purl.org/dc/elements/1.1/}"


def dnb_url(q: str, n: int, ab: int | None) -> str:
    woerter = [w for w in q.split() if w]
    cql = " and ".join(f'woe="{w}"' for w in woerter)
    if ab:
        cql += f" and jhr>={ab}"
    p = {"version": "1.1", "operation": "searchRetrieve", "query": cql,
         "recordSchema": "oai_dc", "maximumRecords": str(n)}
    return "https://services.dnb.de/sru/dnb?" + urllib.parse.urlencode(p)


def parse_dnb(text: str) -> list[dict]:
    root = ET.fromstring(text)
    out = []
    for rec in root.iter():
        if not rec.tag.endswith("}dc"):
            continue
        def alle(tag):
            return [e.text.strip() for e in rec.findall(DC + tag) if e.text and e.text.strip()]
        isbn, urn = [], []
        for e in rec.findall(DC + "identifier"):
            wert = (e.text or "").strip()
            art = " ".join(e.attrib.values()).upper()
            if not wert:
                continue
            if "URN" in art or wert.lower().startswith("urn:"):
                urn.append(wert)
            elif "ISBN" in art or "ISBN" in wert or wert.replace("-", "").rstrip("Xx").isdigit():
                isbn.append(wert.replace("(ISBN)", "").strip())
        datum = alle("date")
        out.append({
            "quelle": "dnb",
            "titel": " ".join(alle("title")),
            "autoren": alle("creator") + [c for c in alle("contributor")],
            "jahr": datum[0][:4] if datum else None,
            "ort": "; ".join(alle("publisher")),
            "typ": "; ".join(alle("type")),
            "doi": "",
            "isbn": ", ".join(isbn),
            "urn": ", ".join(urn),
            "zitiert": None,
            "abstract": "",
            "id": "",
            "eric": "", "arxiv": "", "oa_pdf": "",
        })
    return out


def _satz(**k) -> dict:
    """Einheitlicher Treffer; fehlende Felder leer."""
    t = {"quelle": "", "titel": "", "autoren": [], "jahr": None, "ort": "", "typ": "", "doi": "", "isbn": "",
         "urn": "", "eric": "", "arxiv": "", "zitiert": None, "abstract": "", "id": "", "oa_pdf": ""}
    t.update(k)
    t["titel"] = " ".join(html.unescape(t["titel"] or "").split())
    t["abstract"] = " ".join((t["abstract"] or "").split())[:600]
    return t


def _doi(x: str | None) -> str:
    x = (x or "").strip()
    for pre in ("https://doi.org/", "http://doi.org/", "https://dx.doi.org/", "doi:"):
        if x.lower().startswith(pre):
            x = x[len(pre):]
    return x


# ---------- ERIC (Bildungsforschung, US-Institute of Education Sciences) ----------
def eric_url(q: str, n: int, ab: int | None) -> str:
    such = q if not ab else f"{q} publicationdateyear:[{ab} TO 2100]"
    p = {"search": such, "rows": str(n), "format": "json",
         "fields": "id,title,author,publicationdateyear,source,publicationtype,description,isbn,peerreviewed,"
                   "e_fulltextauth,url"}
    return "https://api.ies.ed.gov/eric/?" + urllib.parse.urlencode(p)


def parse_eric(text: str) -> list[dict]:
    out = []
    for d in json.loads(text).get("response", {}).get("docs", []):
        eid = d.get("id") or ""
        voll = str(d.get("e_fulltextauth", "")) in ("1", "True", "true") and eid.startswith("ED")
        out.append(_satz(
            quelle="eric", titel=d.get("title") or "", autoren=list(d.get("author") or []),
            jahr=d.get("publicationdateyear"), ort=d.get("source") or "",
            typ="; ".join(d.get("publicationtype") or []), isbn=", ".join(d.get("isbn") or []),
            eric=eid, abstract=d.get("description") or "",
            id=f"https://eric.ed.gov/?id={eid}" if eid else "",
            oa_pdf=f"https://files.eric.ed.gov/fulltext/{eid}.pdf" if voll else "",
            peer=d.get("peerreviewed") or ""))
    return out


# ---------- Semantic Scholar ----------
S2_FELDER = "title,abstract,year,authors,venue,externalIds,citationCount,openAccessPdf,publicationTypes"


def semanticscholar_url(q: str, n: int, ab: int | None) -> str:
    p = {"query": q, "limit": str(n), "fields": S2_FELDER}
    if ab:
        p["year"] = f"{ab}-"
    return "https://api.semanticscholar.org/graph/v1/paper/search?" + urllib.parse.urlencode(p)


def s2_header() -> dict:
    k = os.environ.get("SEMANTIC_SCHOLAR_API_KEY", "").strip()
    return {"x-api-key": k} if k else {}


def parse_semanticscholar(text: str) -> list[dict]:
    out = []
    for w in json.loads(text).get("data") or []:
        ext = w.get("externalIds") or {}
        out.append(_satz(
            quelle="semanticscholar", titel=w.get("title") or "",
            autoren=[a.get("name", "") for a in w.get("authors") or []], jahr=w.get("year"),
            ort=w.get("venue") or "", typ=", ".join(w.get("publicationTypes") or []),
            doi=_doi(ext.get("DOI")), arxiv=ext.get("ArXiv") or "", zitiert=w.get("citationCount"),
            abstract=w.get("abstract") or "", id=f"https://www.semanticscholar.org/paper/{w.get('paperId', '')}",
            oa_pdf=((w.get("openAccessPdf") or {}).get("url") or "")))
    return out


# ---------- arXiv (Atom) ----------
ATOM = "{http://www.w3.org/2005/Atom}"
ARXIV = "{http://arxiv.org/schemas/atom}"


def arxiv_url(q: str, n: int, ab: int | None) -> str:
    teile = [f"all:{w}" for w in q.split() if w]
    such = " AND ".join(teile)
    if ab:
        such = f"({such}) AND submittedDate:[{ab}01010000 TO 210012312359]"
    p = {"search_query": such, "max_results": str(n), "sortBy": "relevance"}
    return "https://export.arxiv.org/api/query?" + urllib.parse.urlencode(p)


def parse_arxiv(text: str) -> list[dict]:
    out = []
    for e in ET.fromstring(text).findall(ATOM + "entry"):
        aid = (e.findtext(ATOM + "id") or "").rsplit("/abs/", 1)[-1]
        pdf = next((l.get("href") for l in e.findall(ATOM + "link") if l.get("title") == "pdf"), "")
        out.append(_satz(
            quelle="arxiv", titel=e.findtext(ATOM + "title") or "",
            autoren=[a.findtext(ATOM + "name") or "" for a in e.findall(ATOM + "author")],
            jahr=(e.findtext(ATOM + "published") or "")[:4] or None, ort="arXiv",
            typ="preprint", doi=_doi(e.findtext(ARXIV + "doi")), arxiv=aid,
            abstract=e.findtext(ATOM + "summary") or "", id=f"https://arxiv.org/abs/{aid}", oa_pdf=pdf or ""))
    return out


# ---------- DOAJ (Open-Access-Zeitschriften) ----------
def _und(q: str) -> str:
    """Mehrere Wörter ohne eigene Operatoren mit AND verbinden (DOAJ verknüpft sonst mit OR)."""
    if re.search(r'\b(AND|OR|NOT)\b|["()]', q):
        return q
    return " AND ".join(q.split())


def doaj_url(q: str, n: int, ab: int | None) -> str:
    such = _und(q) if not ab else f"({_und(q)}) AND bibjson.year:[{ab} TO 2100]"
    return ("https://doaj.org/api/search/articles/" + urllib.parse.quote(such, safe="")
            + "?" + urllib.parse.urlencode({"pageSize": str(n)}))


def parse_doaj(text: str) -> list[dict]:
    out = []
    for r in json.loads(text).get("results") or []:
        b = r.get("bibjson") or {}
        doi = next((i.get("id") for i in b.get("identifier") or [] if (i.get("type") or "").lower() == "doi"), "")
        voll = next((l.get("url") for l in b.get("link") or [] if (l.get("type") or "") == "fulltext"), "")
        out.append(_satz(
            quelle="doaj", titel=b.get("title") or "", autoren=[a.get("name", "") for a in b.get("author") or []],
            jahr=b.get("year"), ort=(b.get("journal") or {}).get("title") or "", typ="article (OA)",
            doi=_doi(doi), abstract=b.get("abstract") or "", id=f"https://doaj.org/article/{r.get('id', '')}",
            oa_pdf=voll or ""))
    return out


# ---------- CORE (Repositorien, Volltexte; ohne Schlüssel nur wenige Anfragen, dann ~10 Minuten Sperre) ----------
def core_url(q: str, n: int, ab: int | None) -> str:
    # Jahresfilter in der CORE-Abfrage liefert 0 Treffer (Test 2026-12-11); deshalb nur nachträglich filtern.
    return "https://api.core.ac.uk/v3/search/works?" + urllib.parse.urlencode({"q": q, "limit": str(n)})


def core_header() -> dict:
    k = os.environ.get("CORE_API_KEY", "").strip()
    return {"Authorization": f"Bearer {k}"} if k else {}


def parse_core(text: str) -> list[dict]:
    out = []
    for w in json.loads(text).get("results") or []:
        out.append(_satz(
            quelle="core", titel=w.get("title") or "", autoren=[a.get("name", "") for a in w.get("authors") or []],
            jahr=w.get("yearPublished"), ort=w.get("publisher") or "", typ=w.get("documentType") or "",
            doi=_doi(w.get("doi")), abstract=w.get("abstract") or "", id=f"https://core.ac.uk/works/{w.get('id', '')}",
            oa_pdf=w.get("downloadUrl") or ""))
    return out


# Name: (URL-Bau, Parser, Zusatz-Header). Standard bleibt openalex,crossref,dnb.
QUELLEN = {
    "openalex": (openalex_url, parse_openalex, None),
    "crossref": (crossref_url, parse_crossref, None),
    "dnb": (dnb_url, parse_dnb, None),
    "eric": (eric_url, parse_eric, None),
    "semanticscholar": (semanticscholar_url, parse_semanticscholar, s2_header),
    "arxiv": (arxiv_url, parse_arxiv, None),
    "doaj": (doaj_url, parse_doaj, None),
    "core": (core_url, parse_core, core_header),
}
STANDARD = "openalex,crossref,dnb"


def suche(q: str, quellen: list[str], n: int, ab: int | None) -> tuple[list[dict], list[dict]]:
    treffer, protokoll = [], []
    for name in quellen:
        url_f, parse_f, head_f = QUELLEN[name]
        url = url_f(q, n, ab)
        eintrag = {"quelle": name, "url": url, "zeit": _dt.datetime.now().isoformat(timespec="seconds")}
        try:
            r = parse_f(_get(url, head_f() if head_f else None))
            if ab:  # Quellen ohne verlässlichen Jahresfilter nachfiltern
                r = [t for t in r if not str(t.get("jahr") or "").isdigit() or int(str(t["jahr"])) >= ab]
            eintrag["treffer"] = len(r)
            treffer += r
        except Uebersprungen as e:
            eintrag["uebersprungen"] = str(e)
        except Exception as e:  # Netz- oder Formatfehler sind kein Ergebnis
            eintrag["fehler"] = f"{type(e).__name__}: {e}"
        protokoll.append(eintrag)
    return dubletten_raus(treffer), protokoll


def dubletten_raus(treffer: list[dict]) -> list[dict]:
    gesehen, out = set(), []
    for t in treffer:
        key = (t["doi"] or "").lower() or (t["isbn"].split(",")[0].replace("-", "").strip() if t["isbn"] else "") \
              or (" ".join(t["titel"].lower().split())[:80], str(t["jahr"]))
        if key in gesehen:
            continue
        gesehen.add(key)
        out.append(t)
    return out


def markdown(q: str, treffer: list[dict], protokoll: list[dict]) -> str:
    z = [f"## Suche: {q}", ""]
    for p in protokoll:
        stand = f"{p['treffer']} Treffer" if "treffer" in p else \
            f"übersprungen: {p['uebersprungen']}" if "uebersprungen" in p else f"FEHLER {p['fehler']}"
        z.append(f"- {p['zeit']} · {p['quelle']} · {stand}")
    z.append("")
    for i, t in enumerate(treffer, 1):
        aut = "; ".join(a for a in t["autoren"][:4] if a) + (" u. a." if len(t["autoren"]) > 4 else "")
        ident = " · ".join(x for x in (f"DOI {t['doi']}" if t["doi"] else "", f"ISBN {t['isbn']}" if t["isbn"] else "",
                                       f"URN {t['urn']}" if t["urn"] else "",
                                       f"ERIC {t['eric']}" if t.get("eric") else "",
                                       f"arXiv {t['arxiv']}" if t.get("arxiv") else "") if x) or "KEIN IDENTIFIER"
        z.append(f"{i}. {aut} ({t['jahr']}). {t['titel']}. {t['ort']}. [{t['typ']}] {ident} — via {t['quelle']}")
        if t.get("oa_pdf"):
            z.append(f"   OA-Volltext: {t['oa_pdf']}")
        if t["abstract"]:
            z.append(f"   > {t['abstract']}")
    return "\n".join(z) + "\n"


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("anfrage")
    ap.add_argument("-q", "--quellen", default=STANDARD, help="kommagetrennt aus: " + ",".join(QUELLEN) + " oder alle")
    ap.add_argument("-n", type=int, default=10)
    ap.add_argument("--ab", type=int, default=None, help="frühestes Erscheinungsjahr")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--protokoll", help="Markdown-Datei, an die Suche und Treffer angehängt werden")
    a = ap.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):  # Windows-Konsole (cp1252) bricht sonst bei Zeichen wie č ab
        sys.stdout.reconfigure(encoding="utf-8")
    quellen = list(QUELLEN) if a.quellen.strip() == "alle" else [s.strip() for s in a.quellen.split(",") if s.strip()]
    falsch = [s for s in quellen if s not in QUELLEN]
    if falsch:
        ap.error(f"unbekannte Quelle(n): {', '.join(falsch)}; erlaubt: {', '.join(QUELLEN)}")
    treffer, prot = suche(a.anfrage, quellen, a.n, a.ab)
    text = json.dumps({"anfrage": a.anfrage, "protokoll": prot, "treffer": treffer}, ensure_ascii=False, indent=2) \
        if a.json else markdown(a.anfrage, treffer, prot)
    sys.stdout.write(text)
    if a.protokoll:
        with open(a.protokoll, "a", encoding="utf-8") as f:
            f.write(markdown(a.anfrage, treffer, prot) + "\n")
    return 0 if any("treffer" in p for p in prot) else 1


if __name__ == "__main__":
    sys.exit(main())
