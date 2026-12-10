#!/usr/bin/env python3
"""Literatursuche über offene, schlüsselfreie Kataloge: OpenAlex, Crossref, DNB (SRU).

Nur Python-Standardbibliothek. Liest nur Metadaten, lädt keine Volltexte.
Aufruf:
  python suche.py "Suchbegriffe" [-q openalex,crossref,dnb] [-n 10] [--ab 2010] [--json] [--protokoll datei.md]
Ausgabe: Markdown-Liste (oder JSON) mit Identifier (DOI, ISBN, URN).
"""
from __future__ import annotations

import argparse
import datetime as _dt
import html
import json
import os
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

UA = "fmt-literatur-suche/1.0 (+https://github.com/janschachtschabel/Facettierte-Methodentaxonomie)"
TIMEOUT = 25


def _get(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        return r.read().decode("utf-8")


def _mailto() -> dict:
    m = os.environ.get("LITERATUR_MAILTO", "").strip()
    return {"mailto": m} if m else {}


# ---------- OpenAlex ----------
def openalex_url(q: str, n: int, ab: int | None) -> str:
    p = {"search": q, "per-page": str(n),
         "select": "id,doi,title,publication_year,authorships,primary_location,type,cited_by_count,abstract_inverted_index"}
    if ab:
        p["filter"] = f"from_publication_date:{ab}-01-01"
    p.update(_mailto())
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
        })
    return out


QUELLEN = {
    "openalex": (openalex_url, parse_openalex),
    "crossref": (crossref_url, parse_crossref),
    "dnb": (dnb_url, parse_dnb),
}


def suche(q: str, quellen: list[str], n: int, ab: int | None) -> tuple[list[dict], list[dict]]:
    treffer, protokoll = [], []
    for name in quellen:
        url_f, parse_f = QUELLEN[name]
        url = url_f(q, n, ab)
        eintrag = {"quelle": name, "url": url, "zeit": _dt.datetime.now().isoformat(timespec="seconds")}
        try:
            r = parse_f(_get(url))
            eintrag["treffer"] = len(r)
            treffer += r
        except Exception as e:  # Netz- oder Formatfehler sind kein Ergebnis
            eintrag["fehler"] = f"{type(e).__name__}: {e}"
        protokoll.append(eintrag)
    return dubletten_raus(treffer), protokoll


def dubletten_raus(treffer: list[dict]) -> list[dict]:
    gesehen, out = set(), []
    for t in treffer:
        key = (t["doi"] or "").lower() or (t["isbn"].split(",")[0].replace("-", "").strip() if t["isbn"] else "") \
              or (t["titel"].lower()[:80], str(t["jahr"]))
        if key in gesehen:
            continue
        gesehen.add(key)
        out.append(t)
    return out


def markdown(q: str, treffer: list[dict], protokoll: list[dict]) -> str:
    z = [f"## Suche: {q}", ""]
    for p in protokoll:
        stand = f"{p['treffer']} Treffer" if "treffer" in p else f"FEHLER {p['fehler']}"
        z.append(f"- {p['zeit']} · {p['quelle']} · {stand}")
    z.append("")
    for i, t in enumerate(treffer, 1):
        aut = "; ".join(a for a in t["autoren"][:4] if a) + (" u. a." if len(t["autoren"]) > 4 else "")
        ident = " · ".join(x for x in (f"DOI {t['doi']}" if t["doi"] else "", f"ISBN {t['isbn']}" if t["isbn"] else "",
                                       f"URN {t['urn']}" if t["urn"] else "") if x) or "KEIN IDENTIFIER"
        z.append(f"{i}. {aut} ({t['jahr']}). {t['titel']}. {t['ort']}. [{t['typ']}] {ident} — via {t['quelle']}")
        if t["abstract"]:
            z.append(f"   > {t['abstract']}")
    return "\n".join(z) + "\n"


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("anfrage")
    ap.add_argument("-q", "--quellen", default="openalex,crossref,dnb")
    ap.add_argument("-n", type=int, default=10)
    ap.add_argument("--ab", type=int, default=None, help="frühestes Erscheinungsjahr")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--protokoll", help="Markdown-Datei, an die Suche und Treffer angehängt werden")
    a = ap.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):  # Windows-Konsole (cp1252) bricht sonst bei Zeichen wie č ab
        sys.stdout.reconfigure(encoding="utf-8")
    quellen = [s.strip() for s in a.quellen.split(",") if s.strip()]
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
