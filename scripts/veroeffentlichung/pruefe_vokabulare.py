"""Prüft das erzeugte Vokabular-Repo über die SkoHub-SHACL-Regeln hinaus (rdflib nötig).

Aufruf: python3 -I scripts/veroeffentlichung/pruefe_vokabulare.py <ordner>

- Titel, Beschreibung, Bezeichnung und Definition höchstens einmal je Sprache (sonst bricht SkoHub beim Bauen ab).
- Jeder Begriff und jedes Vokabular hat eine deutsche und eine englische Bezeichnung bzw. einen Titel.
- Kein „FMT“ und keine „Methodentaxonomie“ in Turtle, README und übrigen Textdateien.
- Jeder Verweis auf einen eigenen Begriff führt zu einem Begriff, den es hier gibt.
- Keine Adresse wird in zwei Dateien als Begriff oder Vokabular beschrieben.
Endet mit Code 1 bei Befunden.
"""
import collections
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
EINMAL = [SKOS.prefLabel, SKOS.definition, DCT.title, DCT.description]


def pruefen(ordner: pathlib.Path) -> list[str]:
    befunde, herkunft = [], collections.defaultdict(list)
    verweise = {}
    for datei in sorted(ordner.rglob("*.ttl")):
        g = rdflib.Graph().parse(datei, format="turtle")
        name = datei.relative_to(ordner)
        for typ, pflicht in ((SKOS.ConceptScheme, DCT.title), (SKOS.Concept, SKOS.prefLabel)):
            for s in g.subjects(RDF.type, typ):
                herkunft[s].append(str(name))
                sprachen = {o.language for o in g.objects(s, pflicht) if isinstance(o, Literal)}
                for fehlt in {"de", "en"} - sprachen:
                    befunde.append(f"{name}: {s} ohne {pflicht.split('/')[-1].split('#')[-1]}@{fehlt}")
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
    for s, dateien in herkunft.items():
        if len(set(dateien)) > 1:
            befunde.append(f"{s} steht in mehreren Dateien: {sorted(set(dateien))}")
    return befunde


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    befunde = pruefen(pathlib.Path(sys.argv[1]))
    for b in befunde[:200]:
        print(b)
    print(f"{len(befunde)} Befunde.")
    return 1 if befunde else 0


if __name__ == "__main__":
    sys.exit(main())
