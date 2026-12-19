#!/usr/bin/env python3
"""Originale holen: Seite (oder Repo-Datei) und bis zu 3 verlinkte Dokumente; nur Standardbibliothek, wiederaufnehmbar.

Aufruf: python -I scripts/wlo-praxis/holen.py <arbeitsordner> [arbeiter=3]
Liest meta.jsonl, schreibt dateien/<id>-{repo,www,link1..3}.<endung> und holen.jsonl (Protokoll mit Fehlern).

Regeln: je Host höchstens 2 Anfragen je Sekunde (Crawl-delay aus robots.txt geht vor), robots.txt wird beachtet, Fehler werden
protokolliert und nicht wiederholt; nach 3 Verbindungsfehlern gilt ein Host als nicht erreichbar. Inhaltssignale in der
robots.txt (Content-Signal ai-input=no oder use=reference) gelten als Sperre; ai-train=no wird in hosts.json vermerkt. Eine Ebene tiefer nur, wenn die Seite unter 2.000 Zeichen Text liefert.
Seiten anderer edu-sharing-Portale (components/render/<id>) zeigen Inhalte nur per Skript: dort der öffentliche Download.
ZUM-Unterrichten: Wikitext über ?action=raw, sonst die Seite. Lehrer-Online zuerst (Download-Links laufen nach rund 25 h ab).
Einträge aus den bisherigen Korpora und ausgeschlossene Anbieter (gemeinsam.ausschluss) werden übersprungen.
"""
import html.parser
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from collections import defaultdict, deque

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemeinsam as g  # noqa: E402

UA = "FMT-Testsatz/1.0 (Auswertung Unterrichtsplanungen)"
MAX = 25_000_000
OFFICE = "application/vnd.openxmlformats-officedocument."
TYP = {"application/pdf": "pdf", "text/html": "html", "application/xhtml+xml": "html", "application/msword": "doc",
       "application/vnd.oasis.opendocument.text": "odt", OFFICE + "wordprocessingml.document": "docx",
       OFFICE + "presentationml.presentation": "pptx"}
DOK = (".pdf", ".docx", ".odt", ".pptx", ".doc")
STICH = ("unterricht", "stunde", "verlauf", "planung", "entwurf", "ablauf", "material", "arbeitsblatt", "lesson")
TIEFER = ("verlauf", "stunde", "unterrichtsplan", "ablauf", "planung", "entwurf", "material", "download", "didakti")


class Gesperrt(Exception):
    pass


class Takt:
    """Je Host ein Zeitfenster und die robots.txt."""
    def __init__(self):
        self.lock = threading.Lock()
        self.naechste, self.robots, self.pause, self.signal = {}, {}, {}, {}
        self.tot = defaultdict(int)
        self.hlock = defaultdict(threading.Lock)

    def warte(self, h):
        with self.lock:
            jetzt = time.time()
            t = max(jetzt, self.naechste.get(h, 0))
            self.naechste[h] = t + self.pause.get(h, 0.5)
        time.sleep(max(0, t - jetzt))

    def erlaubt(self, url):
        u = urllib.parse.urlsplit(url)
        h = u.netloc.lower()
        with self.hlock[h]:
            if h not in self.robots:
                rp, sperre = urllib.robotparser.RobotFileParser(), False
                try:
                    self.warte(h)
                    req = urllib.request.Request(f"{u.scheme}://{u.netloc}/robots.txt", headers={"User-Agent": UA})
                    with urllib.request.urlopen(req, timeout=20) as r:
                        text = r.read(500_000).decode("utf-8", "replace")
                    rp.parse(text.splitlines())
                    sig = " ".join(re.findall(r"(?im)^\s*content-signal:(.*)$", text)).lower().replace(" ", "")
                    sperre = "ai-input=no" in sig or "use=reference" in sig
                    self.signal[h] = sig
                except urllib.error.HTTPError as e:
                    rp.parse(["User-agent: *", "Disallow: /"] if e.code in (401, 403) else [])
                except Exception:  # noqa: BLE001
                    rp.parse([])
                self.robots[h] = (rp, sperre)
                d = rp.crawl_delay(UA)
                self.pause[h] = min(max(0.5, float(d or 0)), 15)
        rp, sperre = self.robots[h]
        return not sperre and rp.can_fetch(UA, url) and rp.can_fetch("Claude-User", url)


takt = Takt()


class Umleitung(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith(("http://", "https://")) or not takt.erlaubt(newurl):
            raise Gesperrt("robots.txt (Umleitung)")
        takt.warte(urllib.parse.urlsplit(newurl).netloc.lower())
        return super().redirect_request(req, fp, code, msg, headers, newurl)


oeffner = urllib.request.build_opener(Umleitung)


def hole(url):
    """(body, endung, endadresse); genau ein Versuch."""
    url = urllib.parse.quote(url.strip().split("#")[0], safe=":/?&=%+@,;~!$'()*[]")
    if not url.startswith(("http://", "https://")):
        raise ValueError("keine Webadresse")
    h = urllib.parse.urlsplit(url).netloc.lower()
    if takt.tot[h] >= 3:
        raise ValueError("Host nicht erreichbar")
    if not takt.erlaubt(url):
        raise Gesperrt("robots.txt")
    takt.warte(h)
    try:
        with oeffner.open(urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"}), timeout=30) as r:
            body = r.read(MAX + 1)
            ct = (r.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            ende = r.geturl()
        takt.tot[h] = 0
    except urllib.error.HTTPError:
        raise
    except (urllib.error.URLError, TimeoutError, ConnectionError):
        takt.tot[h] += 1
        raise
    if len(body) > MAX:
        raise ValueError("zu gross")
    if not body:
        raise ValueError("leer")
    if body[:4] == b"%PDF":
        return body, "pdf", ende
    e = TYP.get(ct)
    if not e and ct in ("application/octet-stream", "binary/octet-stream", "application/force-download", "application/zip"):
        p = urllib.parse.urlsplit(ende).path.lower()
        e = next((x[1:] for x in DOK if p.endswith(x)), None)
    if not e and ct in ("text/x-wiki", "text/plain"):
        e = "wiki" if "action=raw" in ende else "txt"
    if not e:
        raise ValueError("Typ " + (ct or "unbekannt"))
    return body, e, ende


class _Links(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links, self.basis, self.offen = [], None, None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "base" and a.get("href"):
            self.basis = self.basis or a["href"]
        if tag == "a" and a.get("href"):
            self.offen = [a["href"], ""]
            self.links.append(self.offen)

    def handle_data(self, data):
        if self.offen is not None:
            self.offen[1] += data

    def handle_endtag(self, tag):
        if tag == "a":
            self.offen = None


def alle_links(body, seite):
    s = _Links()
    try:
        s.feed(g.konvertiere.dekodiere(body))
    except Exception:  # noqa: BLE001
        pass
    basis = urllib.parse.urljoin(seite, s.basis) if s.basis else seite
    for href, txt in s.links:
        try:
            u = urllib.parse.urljoin(basis, href.strip()).split("#")[0]
        except ValueError:
            continue
        if u.startswith(("http://", "https://")):
            yield u, txt.lower()


def dok_links(body, seite):
    punkte = {}
    for u, txt in alle_links(body, seite):
        pfad = urllib.parse.urlsplit(u).path.lower()
        if not (pfad.endswith(DOK) or "download" in pfad or "pluginfile" in pfad):
            continue
        t = txt + " " + urllib.parse.unquote(pfad.rsplit("/", 1)[-1])
        n = 10 * sum(w in t for w in STICH) + (5 if pfad.endswith(DOK) else 0)
        punkte[u] = max(n, punkte.get(u, -1))
    return [u for u, _ in sorted(punkte.items(), key=lambda kv: -kv[1])]


def tiefer(body, seite):
    h, out = urllib.parse.urlsplit(seite).netloc, []
    for u, txt in alle_links(body, seite):
        if urllib.parse.urlsplit(u).netloc == h and u != seite and u not in out and any(k in txt + " " + u.lower() for k in TIEFER):
            out.append(u)
    return out[:3]


def textlaenge(body):
    p = g.konvertiere._Html()
    try:
        p.feed(g.konvertiere.dekodiere(body))
    except Exception:  # noqa: BLE001
        return 0
    return len(re.sub(r"\s+", " ", "".join(p.out)).strip())


def fehlertext(ex):
    if isinstance(ex, urllib.error.HTTPError):
        return f"HTTP {ex.code}"
    return f"{type(ex).__name__}: {ex}"[:120]


def arbeite(m, ziel):
    nid, e = m["id"], {"id": m["id"], "dateien": [], "fehler": []}

    def ablegen(name, body):
        with open(os.path.join(ziel, name), "wb") as fh:
            fh.write(body)
        e["dateien"].append(name)

    fremd = g.ursprung(m)
    if fremd:
        e["ursprung"] = fremd
    seite = fremd or g.eins(m["p"], "ccm:wwwurl")
    html_seite = None
    render = re.match(r"(https?://[^/]+/edu-sharing)/components/render/([0-9a-f-]{36})", seite)
    if m.get("downloadUrl") and str(m.get("size") or "0") != "0":
        try:
            body, end, _ = hole(m["downloadUrl"])
            ablegen(f"{nid}-repo.{end}", body)
            if end not in ("html", "txt"):
                return e
        except Exception as ex:  # noqa: BLE001
            e["fehler"].append("repo " + fehlertext(ex))
    if not seite:
        return e
    if render:
        try:
            body, end, _ = hole(f"{render[1]}/eduservlet/download?nodeId={render[2]}")
            ablegen(f"{nid}-www.{end}", body)
        except Exception as ex:  # noqa: BLE001
            e["fehler"].append("www " + fehlertext(ex))
        return e
    if g.host(seite) == "unterrichten.zum.de" and "/wiki/" in seite:
        try:
            body, end, _ = hole(seite.split("#")[0].split("?")[0] + "?action=raw")
            if end == "wiki":
                ablegen(f"{nid}-www.wiki", body)
                return e
        except Exception as ex:  # noqa: BLE001
            e["fehler"].append("wikitext " + fehlertext(ex))
    try:
        body, end, ende = hole(seite)
        ablegen(f"{nid}-www.{end}", body)
        e["endadresse"] = ende if ende.rstrip("/") != seite.rstrip("/") else None
        if end == "html":
            html_seite = (body, ende)
    except Exception as ex:  # noqa: BLE001
        e["fehler"].append("www " + fehlertext(ex))
    if not html_seite:
        return e
    docs = dok_links(*html_seite)
    n = 0
    if textlaenge(html_seite[0]) < 2000 and not docs:
        for i, u in enumerate(tiefer(*html_seite), 1):
            try:
                body, end, ende = hole(u)
                if end == "html":
                    ablegen(f"{nid}-tief{i}.html", body)
                    docs += [d for d in dok_links(body, ende) if d not in docs]
                elif n < 3:
                    n += 1
                    ablegen(f"{nid}-link{n}.{end}", body)
            except Exception as ex:  # noqa: BLE001
                e["fehler"].append("tief " + fehlertext(ex))
    for u in docs[:6]:
        if n >= 3:
            break
        try:
            body, end, _ = hole(u)
            if end == "html":
                continue
            n += 1
            ablegen(f"{nid}-link{n}.{end}", body)
        except Exception as ex:  # noqa: BLE001
            e["fehler"].append("link " + fehlertext(ex))
    return e


def main():
    ordner, arbeiter = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 3
    ziel = os.path.join(ordner, "dateien")
    os.makedirs(ziel, exist_ok=True)
    proto = os.path.join(ordner, "holen.jsonl")
    fertig = {r["id"]: r for r in g.jsonl(proto)} if os.path.exists(proto) else {}
    alt = g.alte_korpora()
    queues = defaultdict(deque)
    for m in g.jsonl(os.path.join(ordner, "meta.jsonl")):
        erledigt = m["id"] in fertig and fertig[m["id"]].get("ursprung") == g.ursprung(m)
        if erledigt or m["id"] in alt or g.ausschluss(m):
            continue
        queues[g.host(g.ursprung(m) or g.eins(m["p"], "ccm:wwwurl"))].append(m)
    gesamt = sum(map(len, queues.values()))
    lock, aktiv, zaehler, t0 = threading.Lock(), set(), [0], time.time()
    print("abzurufen", gesamt, "Hosts", len(queues), flush=True)

    def naechster():
        """Ein Eintrag eines Hosts, an dem gerade niemand arbeitet: Lehrer-Online zuerst, dann die längste Schlange."""
        with lock:
            frei = [h for h in queues if queues[h] and h not in aktiv]
            if not frei:
                return (None, None) if not any(queues.values()) else ("warten", None)
            h = max(frei, key=lambda x: (x.endswith("lehrer-online.de"), len(queues[x])))
            aktiv.add(h)
            return h, queues[h].popleft()

    def lauf():
        while True:
            h, m = naechster()
            if h is None:
                return
            if h == "warten" and m is None:
                time.sleep(0.2)
                continue
            try:
                e = arbeite(m, ziel)
            except Exception as ex:  # noqa: BLE001
                e = {"id": m["id"], "dateien": [], "fehler": [fehlertext(ex)]}
            with lock:
                aktiv.discard(h)
                with open(proto, "a", encoding="utf-8") as fh:
                    fh.write(json.dumps(e, ensure_ascii=False) + "\n")
                zaehler[0] += 1
                if zaehler[0] % 100 == 0:
                    print(f"{zaehler[0]}/{gesamt} {time.time() - t0:.0f}s", flush=True)

    ts = [threading.Thread(target=lauf) for _ in range(arbeiter)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    hz = os.path.join(ordner, "hosts.json")
    hosts = json.load(open(hz, encoding="utf-8")) if os.path.exists(hz) else {}
    with open(hz, "w", encoding="utf-8") as fh:
        json.dump({**hosts, **{h: {"gesperrt": takt.robots[h][1] or not takt.robots[h][0].can_fetch(UA, f"https://{h}/"),
                       "signal": takt.signal.get(h, "")} for h in takt.robots}}, fh, ensure_ascii=False, indent=1)
    print(f"fertig {zaehler[0]} in {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
