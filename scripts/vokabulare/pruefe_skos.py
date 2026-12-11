"""Prüft alle Turtle-Dateien unter einem Ordner gegen die SKOHub-SHACL-Regeln.

Aufruf: python3 -I scripts/vokabulare/pruefe_skos.py dist-data/vocabs
Endet mit Code 1 bei Verstößen (sh:Violation) oder Warnungen (sh:Warning).
"""
import pathlib
import sys

import rdflib
from pyshacl import validate

SH = rdflib.Namespace("http://www.w3.org/ns/shacl#")


def main() -> int:
    if len(sys.argv) != 2:
        print("Aufruf: pruefe_skos.py <ordner>")
        return 2
    regeln = rdflib.Graph().parse(pathlib.Path(__file__).with_name("skohub.shacl.ttl"), format="turtle")
    dateien = sorted(pathlib.Path(sys.argv[1]).rglob("*.ttl"))
    if not dateien:
        print("Keine Turtle-Dateien gefunden.")
        return 1
    befunde = 0
    for datei in dateien:
        g = rdflib.Graph().parse(datei, format="turtle")
        _, bericht, _ = validate(g, shacl_graph=regeln, inference="none")
        for ergebnis in bericht.subjects(rdflib.RDF.type, SH.ValidationResult):
            stufe = str(bericht.value(ergebnis, SH.resultSeverity)).rsplit("#", 1)[-1]
            if stufe == "Info":
                continue
            befunde += 1
            print(f"{datei}: {stufe}: {bericht.value(ergebnis, SH.resultMessage)} ({bericht.value(ergebnis, SH.focusNode)})")
    print(f"{len(dateien)} Dateien geprüft, {befunde} Befunde.")
    return 1 if befunde else 0


if __name__ == "__main__":
    sys.exit(main())
