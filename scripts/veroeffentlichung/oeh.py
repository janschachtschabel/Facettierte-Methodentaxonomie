"""Übernimmt die OpenEduHub-Vokabulare, die der Szenariobaukasten nutzt, in das Vokabular-Repo und verknüpft sie.

Jeder übernommene Begriff bekommt eine eigene Adresse unter `https://w3id.org/szenariobaukasten/vocab/oeh/<vokabular>/<kennung>`,
behält Bezeichnungen, Definitionen und Hierarchie des Originals und verweist mit `skos:exactMatch` auf den
OpenEduHub-Begriff. So sieht man auf jeder Seite, woher der Begriff kommt. Wo FMT-Vokabulare auf OpenEduHub abbilden
(z. B. Fachbereich → Schulfach, Bildungsstufe → educationalContext), steht die Gegenrichtung am übernommenen Begriff.

OpenEduHub stellt die Vokabulare unter CC0 1.0 bereit (https://github.com/openeduhub/oeh-metadata-vocabs). Die
übernommenen Vokabulare bleiben CC0; Herkunft und Urheber stehen in `dct:source` und `dct:creator`.
"""
from __future__ import annotations

import datetime
import hashlib
import json
import pathlib
import urllib.request

import rdflib
from rdflib import RDF, Literal, Namespace, URIRef

SKOS = Namespace("http://www.w3.org/2004/02/skos/core#")
DCT = Namespace("http://purl.org/dc/terms/")
VANN = Namespace("http://purl.org/vocab/vann/")
OWL = Namespace("http://www.w3.org/2002/07/owl#")

QUELLE = "https://raw.githubusercontent.com/openeduhub/oeh-metadata-vocabs/master/{name}.ttl"
OEH_NS = "http://w3id.org/openeduhub/vocabs/"
PLATZHALTER = ("http://example-perma-id/", "https://example-perma-id/")
CC0 = URIRef("http://creativecommons.org/publicdomain/zero/1.0/")

# Die Vokabulare, die App, Daten oder Abbildungen nutzen (Stand 01.01.2027), mit deutschem und englischem Titel.
VOKABULARE = {
    "discipline": ("Schulfächer (OpenEduHub)", "School subjects (OpenEduHub)"),
    "hochschulfaechersystematik": ("Hochschulfächer (Destatis, über OpenEduHub)", "Higher education subjects (Destatis, via OpenEduHub)"),
    "educationalContext": ("Bildungsstufe (OpenEduHub)", "Educational context (OpenEduHub)"),
    "new_lrt": ("Materialtyp (OpenEduHub)", "Resource type (OpenEduHub)"),
    "new_lrt_aggregated": ("Materialtyp, zusammengefasst (OpenEduHub)", "Resource type, aggregated (OpenEduHub)"),
    "didacticPlanningTools": ("Didaktische Planungsinstrumente (OpenEduHub)", "Didactic planning tools (OpenEduHub)"),
}

UEBERNEHMEN = [SKOS.prefLabel, SKOS.altLabel, SKOS.hiddenLabel, SKOS.definition, SKOS.scopeNote, SKOS.note,
               SKOS.example, SKOS.notation]
ABBILDUNGEN = [SKOS.exactMatch, SKOS.closeMatch, SKOS.relatedMatch, SKOS.broadMatch, SKOS.narrowMatch]
GEGENRICHTUNG = {SKOS.exactMatch: SKOS.exactMatch, SKOS.closeMatch: SKOS.closeMatch, SKOS.relatedMatch: SKOS.relatedMatch,
                 SKOS.broadMatch: SKOS.narrowMatch, SKOS.narrowMatch: SKOS.broadMatch}
TEXTE = [SKOS.prefLabel, SKOS.altLabel, SKOS.definition, SKOS.scopeNote, SKOS.note, SKOS.example]


def laden(ordner: pathlib.Path) -> dict:
    """Lädt die OpenEduHub-Dateien nach `ordner` und schreibt `herkunft.json` (Datum, Adresse, SHA-256)."""
    ordner.mkdir(parents=True, exist_ok=True)
    herkunft = {"abgerufen": datetime.date.today().isoformat(), "lizenz": "CC0 1.0", "dateien": {}}
    for name in VOKABULARE:
        url = QUELLE.format(name=name)
        with urllib.request.urlopen(url, timeout=60) as antwort:  # noqa: S310 (feste https-Adresse)
            inhalt = antwort.read()
        (ordner / f"{name}.ttl").write_bytes(inhalt)
        herkunft["dateien"][name] = {"url": url, "sha256": hashlib.sha256(inhalt).hexdigest()}
    (ordner / "herkunft.json").write_text(json.dumps(herkunft, indent=1), encoding="utf-8")
    return herkunft


def fmt_abbildungen(turtle_dateien: list[pathlib.Path]) -> list[tuple[URIRef, URIRef, URIRef]]:
    """(FMT-Begriff, Abbildung, OEH-Begriff) aus den FMT-Vokabularen."""
    g = rdflib.Graph()
    for d in turtle_dateien:
        g.parse(d, format="turtle")
    return [(s, p, o) for p in ABBILDUNGEN for s, o in g.subject_objects(p)
            if isinstance(o, URIRef) and str(o).startswith(OEH_NS) and not str(s).startswith(OEH_NS)]


def uebernehmen(name: str, quelle: pathlib.Path, ns: str, ue, abbildungen, version: str) -> rdflib.Graph:
    """Graph des übernommenen Vokabulars `name`."""
    original = rdflib.Graph().parse(quelle, format="turtle")
    oeh_schema = URIRef(f"{OEH_NS}{name}/")
    neu_basis = f"{ns}vocab/oeh/{name}/"
    neu_schema = URIRef(neu_basis)

    def neu(u: URIRef) -> URIRef | None:
        s = str(u)
        if s.startswith(str(oeh_schema)) and s != str(oeh_schema):
            return URIRef(neu_basis + s[len(str(oeh_schema)):])
        return None

    g = rdflib.Graph()
    for k, v in {"skos": SKOS, "dct": DCT, "vann": VANN, "owl": OWL}.items():
        g.bind(k, v)
    titel_de, titel_en = VOKABULARE[name]
    g.add((neu_schema, RDF.type, SKOS.ConceptScheme))
    g.add((neu_schema, DCT.title, Literal(titel_de, lang="de")))
    g.add((neu_schema, DCT.title, Literal(titel_en, lang="en")))
    # SkoHub erwartet höchstens eine Beschreibung je Sprache: Original und Herkunftshinweis in einem Text.
    herkunft = {
        "de": f"Übernommen aus dem OpenEduHub-Vokabular {oeh_schema} (CC0 1.0). Jeder Begriff verweist mit "
              "skos:exactMatch auf das Original; Verweise auf Vokabulare des Szenariobaukastens zeigen, was ihm dort "
              "entspricht.",
        "en": f"Taken over from the OpenEduHub vocabulary {oeh_schema} (CC0 1.0). Every concept points to the original "
              "with skos:exactMatch; links to Szenariobaukasten vocabularies show what corresponds to it there.",
    }
    original_beschreibung = {o.language or "de": str(o) for o in original.objects(oeh_schema, DCT.description)}
    if "de" in original_beschreibung and "en" not in original_beschreibung:
        en = ue.en(original_beschreibung["de"], f"oeh/{name}: description")
        if en:
            original_beschreibung["en"] = en
    for sprache in sorted(set(original_beschreibung) | set(herkunft)):
        teile = [original_beschreibung.get(sprache), herkunft.get(sprache)]
        g.add((neu_schema, DCT.description, Literal("\n\n".join(x for x in teile if x), lang=sprache)))
    g.add((neu_schema, DCT.source, oeh_schema))
    g.add((neu_schema, DCT.creator, Literal("OpenEduHub / WirLernenOnline")))
    g.add((neu_schema, DCT.license, CC0))
    g.add((neu_schema, OWL.versionInfo, Literal(version)))
    g.add((neu_schema, VANN.preferredNamespaceUri, Literal(neu_basis)))
    g.add((neu_schema, SKOS.exactMatch, oeh_schema))

    begriffe = set(original.subjects(RDF.type, SKOS.Concept))
    for alt in begriffe:
        b = neu(alt)
        if b is None:
            continue
        g.add((b, RDF.type, SKOS.Concept))
        g.add((b, SKOS.inScheme, neu_schema))
        g.add((b, SKOS.exactMatch, alt))
        for p in UEBERNEHMEN:
            for o in original.objects(alt, p):
                if isinstance(o, Literal) and p != SKOS.notation and not o.language:
                    o = Literal(str(o), lang="de")
                if isinstance(o, Literal) and o.language not in (None, "de", "en"):
                    continue  # einzelne ukrainische Bezeichnungen: die Seiten böten sonst eine fast leere dritte Sprache an
                g.add((b, p, o))
        for p, p_aussen in ((SKOS.broader, SKOS.broadMatch), (SKOS.narrower, SKOS.narrowMatch), (SKOS.related, SKOS.relatedMatch)):
            for o in original.objects(alt, p):
                if str(o).startswith(PLATZHALTER):
                    continue
                g.add((b, p, neu(o)) if neu(o) is not None and o in begriffe else (b, p_aussen, o))
        for p in ABBILDUNGEN:
            for o in original.objects(alt, p):
                if str(o).startswith(PLATZHALTER):  # Platzhalter-Adressen im Original, die nirgends hinführen
                    continue
                g.add((b, p, neu(o) or o))
        if (alt, SKOS.topConceptOf, oeh_schema) in original or (oeh_schema, SKOS.hasTopConcept, alt) in original:
            g.add((b, SKOS.topConceptOf, neu_schema))
            g.add((neu_schema, SKOS.hasTopConcept, b))

    # Begriffe ohne übergeordneten Begriff im Vokabular werden Spitzenbegriffe (SkoHub zeigt sonst nur einen Teil).
    for b in list(g.subjects(RDF.type, SKOS.Concept)):
        if not any(True for _ in g.objects(b, SKOS.broader)) and (neu_schema, SKOS.hasTopConcept, b) not in g:
            g.add((b, SKOS.topConceptOf, neu_schema))
            g.add((neu_schema, SKOS.hasTopConcept, b))

    # Gegenrichtung der FMT-Abbildungen
    for fmt_begriff, p, oeh_begriff in abbildungen:
        b = neu(oeh_begriff)
        if b is not None and (b, RDF.type, SKOS.Concept) in g:
            g.add((b, GEGENRICHTUNG[p], fmt_begriff))

    # Englisch ergänzen, wo es fehlt
    for s, p, o in sorted(g):
        if p not in TEXTE or not isinstance(o, Literal) or o.language != "de":
            continue
        vorhanden = [x for x in g.objects(s, p) if isinstance(x, Literal) and x.language == "en"]
        if vorhanden and p != SKOS.altLabel:  # Bezeichnung und Definition höchstens einmal je Sprache
            continue
        en = ue.en(str(o), f"oeh/{name}: {str(p).rsplit('#', 1)[-1].rsplit('/', 1)[-1]}")
        if en and Literal(en, lang="en") not in vorhanden:
            g.add((s, p, Literal(en, lang="en")))
    return g
