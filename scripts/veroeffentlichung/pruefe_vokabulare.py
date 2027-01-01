"""Prüft das erzeugte Vokabular-Repo über die SkoHub-SHACL-Regeln hinaus (rdflib nötig).

Aufruf: python3 -I scripts/veroeffentlichung/pruefe_vokabulare.py <ordner> [--app dist-data]

- Titel, Beschreibung, Bezeichnung und Definition höchstens einmal je Sprache (sonst bricht SkoHub beim Bauen ab).
- Jeder Begriff und jedes Vokabular hat eine deutsche und eine englische Bezeichnung bzw. einen Titel.
- Kein „FMT“ und keine „Methodentaxonomie“ in Turtle, README und übrigen Textdateien.
- Jeder Verweis auf einen eigenen Begriff führt zu einem Begriff, den es hier gibt.
- Kein Titel kommt zweimal vor, und unter demselben Oberbegriff heißen keine zwei Begriffe gleich (OpenEduHub-Kopien
  ausgenommen, dort bleibt das Original).
- Keine zwei Vokabulare führen dieselben Bezeichnungen (sonst stünde dasselbe Vokabular zweimal im Verzeichnis).
- Keine Leerbeschreibungen („Vokabular „X“ …“), keine internen Codes oder Anweisungen fürs Beschriften, keine rohen
  Schlüssel als Bezeichnung; jede Erklärung gibt es auf Deutsch und Englisch, jedes eigene Vokabular hat eine Beschreibung.
- Keine Adresse wird in zwei Dateien als Begriff oder Vokabular beschrieben.
- Mit --app: Jeder Begriff, den die App in Turtle oder JSON-LD nennt, und jede Werteliste ihrer Datenschemata ist hier veröffentlicht.
Endet mit Code 1 bei Befunden.
"""
import collections
import json
import pathlib
import re
import sys

import rdflib
from rdflib import RDF, Literal

SKOS = rdflib.Namespace("http://www.w3.org/2004/02/skos/core#")
DCT = rdflib.Namespace("http://purl.org/dc/terms/")
ALTER_NAME = re.compile(r"fmt|methodentaxonomie|method taxonomy", re.I)
EIGENE = "https://w3id.org/szenariobaukasten/vocab/"
VERWEISE = [SKOS.broader, SKOS.narrower, SKOS.related, SKOS.hasTopConcept, SKOS.exactMatch, SKOS.closeMatch,
            SKOS.relatedMatch, SKOS.broadMatch, SKOS.narrowMatch]
INTERN = re.compile(r"^Vokabular „|^Vocabulary “|\bFacett?e?t? [A-D]\d|\bR[1-5]\b|skos:|Handlungsvertrag|action contract|"
                    r"Signal an der Methode|Kompositbaustein|Kontrast-?[Bb]austein|[Cc]omposite building block|Entwurf\)|Teilzweck von|"
                    r"leere Liste|empty list|\bals Kern\b|Kern nur|Reihenfolge nennen|^(Eignung|Bedarf|Bauweise|Einordnung|Szenario): ")
SCHLUESSEL = re.compile(r"^[a-z]+(_[a-z]+)+$")
EINMAL = [SKOS.prefLabel, SKOS.definition, DCT.title, DCT.description]


def pruefen(ordner: pathlib.Path) -> list[str]:
    befunde, herkunft = [], collections.defaultdict(list)
    inhalt = {}
    verweise, titel = {}, collections.defaultdict(list)
    for datei in sorted(ordner.rglob("*.ttl")):
        g = rdflib.Graph().parse(datei, format="turtle")
        name = datei.relative_to(ordner)
        for typ, pflicht in ((SKOS.ConceptScheme, DCT.title), (SKOS.Concept, SKOS.prefLabel)):
            for s in g.subjects(RDF.type, typ):
                herkunft[s].append(str(name))
                sprachen = {o.language for o in g.objects(s, pflicht) if isinstance(o, Literal)}
                for fehlt in {"de", "en"} - sprachen:
                    befunde.append(f"{name}: {s} ohne {pflicht.split('/')[-1].split('#')[-1]}@{fehlt}")
        for s in g.subjects(RDF.type, SKOS.ConceptScheme):
            for o in g.objects(s, DCT.title):
                titel[(str(o), o.language)].append(str(name))
        if name.parts[0] != "oeh":
            for s in g.subjects(RDF.type, SKOS.ConceptScheme):
                if {o.language for o in g.objects(s, DCT.description)} != {"de", "en"}:
                    befunde.append(f"{name}: {s} ohne Beschreibung auf Deutsch und Englisch")
                namen = frozenset(str(o) for c in g.subjects(SKOS.inScheme, s) for o in g.objects(c, SKOS.prefLabel) if o.language == "de")
                if namen in inhalt and len(namen) > 3:  # kurze Skalen wie gering, mittel, hoch dürfen gleich sein
                    befunde.append(f"{name}: dieselben Bezeichnungen wie {inhalt[namen]}")
                inhalt[namen] = name
            for p in (SKOS.prefLabel, SKOS.definition, SKOS.scopeNote, DCT.title, DCT.description):
                sprachen = collections.defaultdict(set)
                for s, o in g.subject_objects(p):
                    sprachen[s].add(o.language)
                    if INTERN.search(o) or p == SKOS.prefLabel and SCHLUESSEL.match(o):
                        befunde.append(f"{name}: {s} interner Text: {str(o)[:120]}")
                befunde += [f"{name}: {s} {p.split('/')[-1].split('#')[-1]} nur auf {x}" for s, x in sprachen.items() if x != {"de", "en"}]
            befunde += [f"{name}: {s} wiederholt die Adresse als Notation" for s, o in g.subject_objects(SKOS.notation)
                        if str(s).rsplit("/", 1)[-1] == str(o)]
            sprachen = {o.language for o in g.objects() if getattr(o, "language", None)}
            if sprachen - {"de", "en"}:
                befunde.append(f"{name}: weitere Sprachen {sorted(sprachen - {'de', 'en'})}")
            geschwister = collections.defaultdict(set)
            for s, o in g.subject_objects(SKOS.prefLabel):
                oben = set(g.objects(s, SKOS.broader)) or set(g.objects(s, SKOS.inScheme))
                for ob in oben:
                    geschwister[(ob, str(o), o.language)].add(s)
                    if o in set(g.objects(ob, SKOS.prefLabel)):
                        befunde.append(f"{name}: {s} heißt wie sein Oberbegriff: {o}@{o.language}")
            befunde += [f"{name}: {len(x)}× „{o}“@{sp} unter {ob}" for (ob, o, sp), x in geschwister.items() if len(x) > 1]
        for p in VERWEISE:
            verweise.update({o: f"{name}: {s}" for s, o in g.subject_objects(p) if str(o).startswith(EIGENE)})
        for p in EINMAL:
            zaehler = collections.Counter((s, o.language) for s, o in g.subject_objects(p) if isinstance(o, Literal))
            for (s, sprache), n in zaehler.items():
                if n > 1:
                    befunde.append(f"{name}: {s} hat {n}× {p.split('/')[-1].split('#')[-1]}@{sprache}")
    for datei in sorted(ordner.rglob("*")):
        if datei.suffix in {".ttl", ".md", ".cff", ".yaml", ".yml", ".json"} and ".git" not in datei.relative_to(ordner).parts:
            for nr, zeile in enumerate(datei.read_text(encoding="utf-8").splitlines(), 1):
                if ALTER_NAME.search(zeile):
                    befunde.append(f"{datei.relative_to(ordner)}:{nr} nennt den alten Namen: {zeile.strip()[:120]}")
    befunde += [f"{quelle} verweist auf {o}, das es nicht gibt" for o, quelle in sorted(verweise.items()) if o not in herkunft]
    befunde += [f"Titel „{t}“@{sp} mehrfach: {d}" for (t, sp), d in titel.items() if len(d) > 1]
    for s, dateien in herkunft.items():
        if len(set(dateien)) > 1:
            befunde.append(f"{s} steht in mehreren Dateien: {sorted(set(dateien))}")
    return befunde


def app_pruefen(ordner: pathlib.Path, app: pathlib.Path) -> list[str]:
    """Jeder Begriff, den die App nennt (Turtle und Bausteine als JSON-LD), ist im Vokabular-Repo beschrieben."""
    def lesen(pfad, **format_):
        g = rdflib.Graph()
        return g.parse(pfad, **format_) if not isinstance(pfad, str) else g.parse(data=pfad, **format_)

    oeffentlich = {str(s) for f in ordner.rglob("*.ttl") for s in lesen(f).subjects()}
    genannt = {}
    for f in (app / "vocabs").glob("*.ttl"):
        if not f.stem.startswith("crosswalk__"):
            genannt |= {str(c): f.name for c in lesen(f).subjects(RDF.type, SKOS.Concept)}
    kontext = json.loads((app / "context.jsonld").read_text(encoding="utf-8"))["@context"]
    for f in [*(app / "bausteine").glob("*.jsonld"), *(app / "beispiele").glob("*.jsonld")]:
        d = {**json.loads(f.read_text(encoding="utf-8")), "@context": kontext}
        genannt |= {str(x): f.name for t in lesen(json.dumps(d), format="json-ld") for x in t
                    if isinstance(x, rdflib.URIRef) and str(x).startswith(EIGENE)}
    befunde = [f"App, {ort}: {x} ist nicht veröffentlicht" for x, ort in sorted(genannt.items()) if x not in oeffentlich]
    return befunde + listen_ohne_vokabular(app, oeffentlich)


# Werte der Datenschemata ohne eigenen Begriff: Bearbeitungsstand und frühere Namen von Zielarten, die die Anfrage noch annimmt.
OHNE_BEGRIFF = {"kuratiert", "entwurf", "metakognitiv", "einstellungen", "psychomotorik"}


def listen_ohne_vokabular(app: pathlib.Path, oeffentlich: set[str]) -> list[str]:
    """Jede geschlossene Werteliste der Datenschemata steht ganz in einem veröffentlichten Vokabular."""
    werte = collections.defaultdict(set)
    for x in oeffentlich:
        schema, _, code = x.rpartition("/")
        werte[schema].add(code)
    befunde = []

    def suche(knoten, pfad):
        if isinstance(knoten, dict):
            liste = {str(w).rsplit("/", 1)[-1] for w in knoten.get("enum", []) if w is not None} - OHNE_BEGRIFF
            if liste and not any(liste <= codes for codes in werte.values()):
                befunde.append(f"App, {pfad}: Werteliste ohne Vokabular: {sorted(liste)[:8]}")
            for name, kind in knoten.items():
                suche(kind, f"{pfad}/{name}")
        elif isinstance(knoten, list):
            for kind in knoten:
                suche(kind, pfad)

    for f in sorted(app.glob("*.schema.json")):
        suche(json.loads(f.read_text(encoding="utf-8")), f.name)
    return befunde


def main() -> int:
    argumente = sys.argv[1:]
    app = pathlib.Path(argumente.pop(2)) if len(argumente) == 3 and argumente[1] == "--app" else None
    if app:
        argumente.pop()
    if len(argumente) != 1:
        print(__doc__)
        return 2
    ordner = pathlib.Path(argumente[0])
    befunde = pruefen(ordner) + (app_pruefen(ordner, app) if app else [])
    for b in befunde[:200]:
        print(b)
    print(f"{len(befunde)} Befunde.")
    return 1 if befunde else 0


if __name__ == "__main__":
    sys.exit(main())
