#!/usr/bin/env python3
"""Originale (PDF/HTML/DOCX/ODT) in Text wandeln und Verlaufspläne erkennen.

Aufruf: python3 -I konvertiere.py <datenordner> <ausgabe.jsonl>
datenordner enthält meta.jsonl, dateien.jsonl, links.jsonl (optional) und dateien/.
Je Inhalts-ID eine Zeile: id, quellen (Dateinamen), text (zusammengefügt), zeichen, signale.
"""
import html.parser
import json
import os
import re
import subprocess
import sys
import zipfile


class _Html(html.parser.HTMLParser):
    SKIP = {"script", "style", "noscript", "nav", "footer", "header", "svg", "form"}
    BLOCK = {"p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "section", "article", "table", "ul", "ol"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.skip = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.skip += 1
        elif tag in self.BLOCK:
            self.out.append("\n")
        elif tag in ("td", "th"):
            self.out.append(" | ")

    def handle_endtag(self, tag):
        if tag in self.SKIP and self.skip:
            self.skip -= 1
        elif tag in self.BLOCK:
            self.out.append("\n")

    def handle_data(self, data):
        if not self.skip:
            self.out.append(data)


def dekodiere(b):
    m = re.search(rb'charset=["\']?([A-Za-z0-9_-]+)', b[:3000])
    for enc in ([m.group(1).decode()] if m else []) + ["utf-8", "cp1252"]:
        try:
            return b.decode(enc)
        except Exception:  # noqa: BLE001
            pass
    return b.decode("utf-8", "replace")


def html_text(pfad):
    p = _Html()
    p.feed(dekodiere(open(pfad, "rb").read()))
    t = "".join(p.out)
    t = re.sub(r"[ \t\xa0]+", " ", t)
    return re.sub(r"\n\s*\n+", "\n\n", t).strip()


def pdf_text(pfad):
    try:
        r = subprocess.run(["pdftotext", "-layout", "-enc", "UTF-8", pfad, "-"], capture_output=True, timeout=120)
        return r.stdout.decode("utf-8", "replace")
    except Exception:  # noqa: BLE001
        return ""


def xml_zip_text(pfad, innen):
    try:
        with zipfile.ZipFile(pfad) as z:
            namen = [n for n in z.namelist() if re.fullmatch(innen, n)]
            teile = []
            for n in sorted(namen):
                x = z.read(n).decode("utf-8", "replace")
                x = re.sub(r"</(w:p|text:p|text:h|a:p)>", "\n", x)
                x = re.sub(r"<(w:tab|text:tab)[^>]*/>|</w:tc>|</table:table-cell>", " | ", x)
                teile.append(re.sub(r"<[^>]+>", "", x))
            return html.unescape("\n".join(teile)) if hasattr(html, "unescape") else "\n".join(teile)
    except Exception:  # noqa: BLE001
        return ""


def datei_text(pfad):
    e = pfad.rsplit(".", 1)[-1].lower()
    if e == "pdf":
        return pdf_text(pfad)
    if e == "html":
        return html_text(pfad)
    if e == "docx":
        return xml_zip_text(pfad, r"word/document\.xml")
    if e == "pptx":
        return xml_zip_text(pfad, r"ppt/slides/slide\d+\.xml")
    if e == "odt":
        return xml_zip_text(pfad, r"content\.xml")
    return ""


PHASEN = r"\b(Einstieg|Erarbeitung|Sicherung|Anwendung|Vertiefung|Übung|Reflexion|Hinführung|Problematisierung|Auswertung|Abschluss|Motivation|Präsentation|Transfer|Hausaufgabe)\b"
SOZIAL = r"\b(Einzelarbeit|Partnerarbeit|Gruppenarbeit|Plenum|Unterrichtsgespräch|Lehrervortrag|EA|PA|GA|UG|LV|L-S-Gespräch)\b"
ZEIT = r"\b\d{1,3}\s?(?:min|Min\.?|Minuten|')"


def signale(t):
    return {
        "phasen": len(set(m.lower() for m in re.findall(PHASEN, t))),
        "sozial": len(set(re.findall(SOZIAL, t))),
        "zeiten": len(re.findall(ZEIT, t)),
        "verlauf": bool(re.search(r"Verlaufsplan|Unterrichtsverlauf|Stundenverlauf|Ablauf(plan)?|Stundenablauf|Verlaufsskizze", t)),
    }


def main():
    ordner, ziel = sys.argv[1], sys.argv[2]
    proto = {}
    for name in ("dateien.jsonl", "links.jsonl"):
        p = os.path.join(ordner, name)
        if os.path.exists(p):
            for z in open(p, encoding="utf-8"):
                r = json.loads(z)
                for k, v in r.items():
                    if k in ("repo", "www", "datei") and v:
                        proto.setdefault(r["id"], []).append(v)
    # auch Dateien ohne Protokoll (Namensschema <id>-...)
    dpfad = os.path.join(ordner, "dateien")
    for n in os.listdir(dpfad):
        nid = n.split("-repo")[0].split("-www")[0].split("-link")[0]
        if n not in proto.get(nid, []):
            proto.setdefault(nid, []).append(n)
    with open(ziel, "w", encoding="utf-8") as fh:
        for nid, namen in proto.items():
            teile = []
            for n in namen:
                p = os.path.join(dpfad, n)
                if os.path.exists(p):
                    t = datei_text(p).strip()
                    if t:
                        teile.append(f"=== {n} ===\n{t}")
            text = "\n\n".join(teile)
            fh.write(json.dumps({"id": nid, "quellen": namen, "zeichen": len(text), "signale": signale(text), "text": text}, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
