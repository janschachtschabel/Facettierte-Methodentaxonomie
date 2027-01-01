"""Erzeugt den Inhalt des öffentlichen Vokabular-Repos (Szenariobaukasten-Vokabulare) aus dem Entwicklungsstand.

Aufruf (im Entwicklungs-Repo, nach `npm run build:data`):

    python3 -I scripts/veroeffentlichung/vokabulare.py --ziel ../Szenariobaukasten-Vokabulare

Was entsteht (alles SKOS/Turtle, je Datei ein ConceptScheme, Deutsch und Englisch):

- `facetten/<id>.ttl`: die Facetten-Vokabulare der App (`dist-data/vocabs/*.ttl`), um englische Bezeichnungen ergänzt.
- `merkmale/merkmale.ttl`: die Merkmalsliste (Gruppen und Merkmale mit Leitfrage) aus `data/elementmerkmale.json`.
- `merkmale/<id>.ttl`: je Merkmal die Werte, mit `skos:exactMatch` auf gleichnamige Werte der Facetten-Vokabulare.
- `oeh/<name>.ttl`: die OpenEduHub-Vokabulare, die der Baukasten nutzt (Schul- und Hochschulfächer, Bildungsstufe,
  Materialtyp, Planungsinstrumente), übernommen mit Verweis auf das Original und auf die passenden FMT-Begriffe
  (siehe `oeh.py`). Sie ersetzen die beiden Abbildungsdateien `crosswalk__oeh-*` der App.
- `methoden/methoden.ttl`: die Methoden des Katalogs (Name, Alternativnamen, Kurzbeschreibung), mit `rdfs:seeAlso`
  auf die Baustein-Beschreibung der App, `skos:broadMatch` auf ihre Klasse in den OEH-Planungsinstrumenten und
  `skos:relatedMatch` auf die Materialtypen (OEH new_lrt_aggregated), die sie braucht.
- `ansaetze/`, `teilgruppen/`, `hilfen/`: didaktische Ansätze und Binnendifferenzierung (siehe `elemente.py`).
- README, Lizenz, Zitierangabe, SkoHub-Einstellungen und der Arbeitsablauf für GitHub Pages aus `vorlagen/vokabulare/`.

Englisch kommt aus dem Übersetzungsspeicher `data/uebersetzung/en.json` (deutscher Text → englischer Text). Fehlt eine
Übersetzung, bleibt nur das Deutsche stehen; der Bericht am Ende zählt, wie viel fehlt (`--fehlende` schreibt die Liste).
Das Skript ändert nichts im Entwicklungs-Repo und veröffentlicht nichts.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import shutil
import sys
import unicodedata

HIER = pathlib.Path(__file__).resolve().parent
OEH_QUELLE = HIER / "oeh-quelle"
# Abbildungsdateien der App, die im öffentlichen Repo durch die übernommenen OpenEduHub-Vokabulare (oeh/) ersetzt
# werden: Sie führen OEH-Begriffe flach und ohne Englisch unter FMT-Adressen mit FMT als Urheber.
FACETTEN_ERSETZT = {"crosswalk__oeh-faecher", "crosswalk__oeh-didacticPlanningTools"}
LIZENZ = "https://creativecommons.org/licenses/by/4.0/"
URHEBER = "Jan Schachtschabel"

ZEILE_DE = re.compile(r'^(\s+)([A-Za-z]+:[A-Za-z]+) ("(?:[^"\\]|\\.)*")@de ([;.])\s*$')


def ttl_text(s: str) -> str:
    """Turtle-Zeichenkette mit Anführungszeichen."""
    s = s.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n").replace("\r", "\\r").replace("\t", "\\t")
    return f'"{s}"'


def ttl_entschluesseln(literal: str) -> str:
    """Umkehrung von ttl_text für die Literale der App-Exporte."""
    inhalt = literal[1:-1]
    return re.sub(r"\\(.)", lambda m: {"n": "\n", "r": "\r", "t": "\t"}.get(m.group(1), m.group(1)), inhalt)


def kennung(s: str) -> str:
    """URI-taugliche Kennung aus einem deutschen Namen (ä → ae, Leerzeichen → -)."""
    s = s.lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


class Uebersetzung:
    """Übersetzungsspeicher deutscher Text → englischer Text; merkt sich, was fehlt."""

    def __init__(self, eintraege: dict[str, str]):
        self.eintraege = {k.strip(): v for k, v in eintraege.items() if v and v.strip()}
        # Leerer Wert = bewusst ohne englische Fassung (z. B. deutscher Alternativname ohne englische Entsprechung)
        self.bewusst_ohne = {k.strip() for k, v in eintraege.items() if not (v and v.strip())}
        self.fehlend: dict[str, str] = {}
        self.gefunden = 0

    def en(self, de: str, ort: str = "") -> str | None:
        wert = self.eintraege.get(de.strip())
        if wert is None and de.strip() not in self.bewusst_ohne:
            self.fehlend.setdefault(de.strip(), ort)
        else:
            self.gefunden += 1
        return wert


def beschriftung(praed: str, de: str, ue: Uebersetzung, ort: str, einrueckung: str = "  ") -> list[str]:
    """Zeilen `praed "de"@de ; praed "en"@en ;` (Englisch nur, wenn übersetzt)."""
    zeilen = [f"{einrueckung}{praed} {ttl_text(de)}@de ;"]
    en = ue.en(de, ort)
    if en:
        zeilen.append(f"{einrueckung}{praed} {ttl_text(en)}@en ;")
    return zeilen


def abschliessen(zeilen: list[str]) -> list[str]:
    """Letztes `;` eines Blocks durch `.` ersetzen."""
    zeilen[-1] = zeilen[-1][:-1] + "."
    return zeilen


PRAEFIXE = """@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
@prefix dct: <http://purl.org/dc/terms/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix vann: <http://purl.org/vocab/vann/> .
"""


def schema_kopf(iri: str, titel_de: str, beschreibung_de: str, ue: Uebersetzung, version: str, top: list[str]) -> list[str]:
    z = [f"<{iri}> a skos:ConceptScheme ;"]
    z += beschriftung("dct:title", titel_de, ue, f"Titel {iri}")
    z += beschriftung("dct:description", beschreibung_de, ue, f"Beschreibung {iri}")
    z += [
        f"  dct:creator {ttl_text(URHEBER)} ;",
        f"  dct:license <{LIZENZ}> ;",
        f"  owl:versionInfo {ttl_text(version)} ;",
        f"  vann:preferredNamespaceUri {ttl_text(iri)} ;",
        "  skos:hasTopConcept " + ", ".join(f"<{t}>" for t in top) + " ;",
    ]
    return abschliessen(z)


# ---------------------------------------------------------------------------------------------------------------------
# 1. Facetten-Vokabulare der App: Englisch ergänzen


NOTIZEN = [  # Entwicklungsnotizen in den Beschreibungen der App, die in der Veröffentlichung nichts erklären
    (re.compile(r"Szenario-Merkmal der Stunde \(Anfragefeld[^)]*\): beschreibt die Hauptarbeit der geplanten Stunde, "
                r"nicht Methoden\. .*?(?=Verwandte Methodenmerkmale|$)"),
     "Beschreibt die Hauptarbeit der geplanten Stunde, nicht einzelne Methoden. "),
    (re.compile(r" Fassung \d+ \(\d{4}-\d\d-\d\d\): .*$"), ""),
    (re.compile(r" \(FMT \d[^)]*\)"), ""),
    # Jan, 2027-01-01: Die Vokabulare heißen nach dem Szenariobaukasten, nicht nach der Taxonomie.
    (re.compile(r"der Facettierten Methodentaxonomie"), "des Szenariobaukastens"),
    (re.compile(r"\bFMT-"), ""),
    (re.compile(r", das der Kern aus Text und Feldern liest\. Muster gelten .*$"), ", das die App aus Text und Feldern liest."),
]


def beschreibung_saeubern(text: str) -> str:
    for muster, ersatz in NOTIZEN:
        text = muster.sub(ersatz, text)
    return text.strip()


def facetten_ergaenzen(text: str, ue: Uebersetzung, datei: str) -> str:
    """Fügt zu jeder Zeile `praed "…"@de ;|.` die englische Zeile hinzu, wenn es eine Übersetzung gibt."""
    aus = []
    for zeile in text.splitlines():
        m = ZEILE_DE.match(zeile)
        if not m:
            aus.append(re.sub(r"^(@prefix |\s*)fmt:", r"\1sbk:", zeile))
            continue
        einr, praed, literal, ende = m.groups()
        if praed == "dct:description":
            sauber = beschreibung_saeubern(ttl_entschluesseln(literal))
            if sauber != ttl_entschluesseln(literal):
                literal = ttl_text(sauber)
                zeile = f"{einr}{praed} {literal}@de {ende}"
        en = ue.en(ttl_entschluesseln(literal), f"{datei}: {praed}")
        if en is None:
            aus.append(zeile)
            continue
        aus.append(f"{einr}{praed} {literal}@de ;")
        aus.append(f"{einr}{praed} {ttl_text(en)}@en {ende}")
    return "\n".join(aus) + "\n"


def notationen(text: str) -> dict[str, str]:
    """Notation → Begriffs-IRI eines Facetten-Vokabulars."""
    ergebnis = {}
    for block in text.split("\n\n"):
        m_iri = re.match(r"<([^>]+)> a skos:Concept", block.strip())
        m_not = re.search(r'skos:notation "([^"]+)"', block)
        if m_iri and m_not:
            ergebnis[m_not.group(1)] = m_iri.group(1)
    return ergebnis


# ---------------------------------------------------------------------------------------------------------------------
# 2. Merkmale aus data/elementmerkmale.json


def merkmale_schemata(em: dict, ns: str, version: str, ue: Uebersetzung, facetten: dict[str, dict[str, str]]) -> dict[str, str]:
    """Dateiname → Turtle für merkmale.ttl (Liste) und je Merkmal eine Datei mit den Werten."""
    dateien: dict[str, str] = {}
    liste_iri = f"{ns}vocab/merkmale/"
    gruppen = list(dict.fromkeys(m["gruppe"] for m in em["merkmale"]))
    gruppe_iri = {g: f"{liste_iri}gruppe-{kennung(g)}" for g in gruppen}

    z = [PRAEFIXE]
    z += schema_kopf(
        liste_iri,
        "Merkmale des Szenariobaukastens",
        "Alle Merkmale, mit denen der Szenariobaukasten Unterrichtsstunden und Katalogelemente (Methoden, Großformen, "
        "Ansätze, Abläufe, Hilfen, Teilgruppen) beschreibt, in Gruppen. Jedes Merkmal hat ein eigenes Vokabular mit "
        "seinen Werten.",
        ue, version, [gruppe_iri[g] for g in gruppen],
    )
    for g in gruppen:
        z.append("")
        z.append(f"<{gruppe_iri[g]}> a skos:Concept ;")
        z += beschriftung("skos:prefLabel", g, ue, "Merkmalsgruppe")
        z.append(f"  skos:notation {ttl_text('gruppe-' + kennung(g))} ;")
        z.append("  skos:narrower " + ", ".join(f"<{liste_iri}{m['id']}>" for m in em["merkmale"] if m["gruppe"] == g) + " ;")
        z.append(f"  skos:inScheme <{liste_iri}> ;")
        z.append(f"  skos:topConceptOf <{liste_iri}> .")
    for m in em["merkmale"]:
        z.append("")
        z.append(f"<{liste_iri}{m['id']}> a skos:Concept ;")
        z += beschriftung("skos:prefLabel", m["name"], ue, f"Merkmal {m['id']}")
        z += beschriftung("skos:definition", m["frage"], ue, f"Leitfrage {m['id']}")
        z.append(f"  skos:notation {ttl_text(m['id'])} ;")
        z.append(f"  skos:broader <{gruppe_iri[m['gruppe']]}> ;")
        z.append(f"  rdfs:seeAlso <{ns}vocab/merkmal/{m['id']}/> ;")
        z.append(f"  skos:inScheme <{liste_iri}> .")
    dateien["merkmale.ttl"] = "\n".join(z) + "\n"

    for m in em["merkmale"]:
        iri = f"{ns}vocab/merkmal/{m['id']}/"
        werte = list(m["werte"].items())
        passend = bestes_facettenvokabular(set(m["werte"]), facetten)
        z = [PRAEFIXE]
        z += schema_kopf(iri, m["name"], m["frage"], ue, version, [f"{iri}{kennung(k) or k}" for k, _ in werte])
        for k, label in werte:
            z.append("")
            z.append(f"<{iri}{kennung(k) or k}> a skos:Concept ;")
            z += beschriftung("skos:prefLabel", label, ue, f"Wert {m['id']}/{k}")
            z.append(f"  skos:notation {ttl_text(k)} ;")
            if passend and k in passend:
                z.append(f"  skos:exactMatch <{passend[k]}> ;")
            z.append(f"  skos:inScheme <{iri}> ;")
            z.append(f"  skos:topConceptOf <{iri}> .")
        dateien[f"{m['id']}.ttl"] = "\n".join(z) + "\n"
    return dateien


def bestes_facettenvokabular(werte: set[str], facetten: dict[str, dict[str, str]]) -> dict[str, str] | None:
    """Das Facetten-Vokabular, das mindestens 80 % der Werte mit gleicher Notation führt, sonst None."""
    bestes, anteil = None, 0.0
    for notation_iri in facetten.values():
        a = len(werte & set(notation_iri)) / len(werte) if werte else 0
        if a > anteil:
            bestes, anteil = notation_iri, a
    return bestes if anteil >= 0.8 else None


# ---------------------------------------------------------------------------------------------------------------------
# 3. Methoden des Katalogs


def methoden_schema(katalog: dict, ns: str, version: str, ue: Uebersetzung, materialrollen: dict | None = None) -> str:
    """materialrollen: data/crosswalk/wlo-materialrollen.json (Materialtypen, die eine Methode braucht)."""
    rollen = materialrollen or {}
    typen = rollen.get("inhaltstypen", {})
    iri = f"{ns}vocab/methode/"
    bausteine = sorted(katalog["bausteine"], key=lambda b: b["kennung"])
    z = [PRAEFIXE]
    z += schema_kopf(
        iri,
        "Methoden des Szenariobaukastens",
        "Die Unterrichtsmethoden des Katalogs mit Namen, Alternativnamen und Kurzbeschreibung. Die vollständige "
        "Beschreibung mit allen Merkmalen steht unter der Baustein-Adresse (rdfs:seeAlso).",
        ue, version, [f"{iri}{b['kennung']}" for b in bausteine],
    )
    for b in bausteine:
        z.append("")
        z.append(f"<{iri}{b['kennung']}> a skos:Concept ;")
        z += beschriftung("skos:prefLabel", b["name"], ue, f"Methode {b['kennung']}")
        name_en = (ue.eintraege.get(b["name"].strip()) or "").casefold()
        gesehen = {name_en}
        for alt in b.get("alternativname") or []:
            zeilen = beschriftung("skos:altLabel", alt, ue, f"Alternativname {b['kennung']}")
            if len(zeilen) == 2:  # englische Fassung nur, wenn sie nicht den Namen oder eine andere wiederholt
                en = ue.eintraege[alt.strip()].casefold()
                if en in gesehen:
                    zeilen = zeilen[:1]
                gesehen.add(en)
            z += zeilen
        if b.get("kurzbeschreibung"):
            z += beschriftung("skos:definition", beschreibung_saeubern(b["kurzbeschreibung"]), ue, f"Kurzbeschreibung {b['kennung']}")
        z.append(f"  skos:notation {ttl_text(b['kennung'])} ;")
        for kategorie in b.get("kategorie") or []:  # Klasse in den OEH-Planungsinstrumenten
            z.append(f"  skos:broadMatch <{kategorie}> ;")
        for rolle in rollen.get("methoden", {}).get(b["kennung"], []):  # Materialtyp (OEH new_lrt_aggregated)
            if typen.get(rolle, {}).get("uri"):
                z.append(f"  skos:relatedMatch <{typen[rolle]['uri']}> ;")
        z.append(f"  rdfs:seeAlso <{ns}baustein/{b['kennung']}> ;")
        z.append(f"  skos:inScheme <{iri}> ;")
        z.append(f"  skos:topConceptOf <{iri}> .")
    return "\n".join(z) + "\n"


# ---------------------------------------------------------------------------------------------------------------------


def fach_abbildungen(crosswalk: dict, ns: str):
    """(FMT-Fachbereich, narrowMatch, OEH-Fach) aus data/crosswalk/oeh-faecher.json."""
    from rdflib import URIRef
    from oeh import SKOS
    paare = []
    for eintrag in crosswalk.get("schulfaecher", []) + crosswalk.get("hochschulfaecher", []):
        if eintrag.get("fachbereich") and eintrag.get("uri"):
            paare.append((URIRef(f"{ns}vocab/fachbereich/{eintrag['fachbereich']}"), SKOS.narrowMatch, URIRef(eintrag["uri"])))
    return paare


def erzeugen(repo: pathlib.Path, ziel: pathlib.Path, uebersetzung: pathlib.Path, oeh_quelle: pathlib.Path | None = None) -> dict:
    sys.path.insert(0, str(HIER))
    import elemente  # hier, weil elemente.py dieses Modul benutzt

    vocabs = repo / "dist-data" / "vocabs"
    katalog_pfad = repo / "dist-data" / "catalog.bundle.json"
    if not vocabs.is_dir() or not katalog_pfad.is_file():
        raise SystemExit("dist-data fehlt: erst `npm run build:data` im Entwicklungs-Repo ausführen.")
    katalog = json.loads(katalog_pfad.read_text(encoding="utf-8"))
    ns, version = katalog["NS"], katalog["version"]
    em = json.loads((repo / "data" / "elementmerkmale.json").read_text(encoding="utf-8"))
    ue = Uebersetzung(json.loads(uebersetzung.read_text(encoding="utf-8")) if uebersetzung.is_file() else {})

    if ziel.exists():
        for alt in ("facetten", "merkmale", "methoden", "ansaetze", "teilgruppen", "hilfen", "oeh"):
            shutil.rmtree(ziel / alt, ignore_errors=True)
    ziel.mkdir(parents=True, exist_ok=True)

    facetten: dict[str, dict[str, str]] = {}
    (ziel / "facetten").mkdir()
    for datei in sorted(vocabs.glob("*.ttl")):
        text = datei.read_text(encoding="utf-8")
        facetten[datei.stem] = notationen(text)
        if oeh_quelle is not None and datei.stem in FACETTEN_ERSETZT:
            continue
        (ziel / "facetten" / datei.name).write_text(facetten_ergaenzen(text, ue, datei.name), encoding="utf-8")

    # Teilvokabulare wie feedback__zeitpunkt führen dieselben Begriffs-Adressen wie ihr Gruppenvokabular (feedback).
    # SkoHub baut je Adresse eine Seite; stehen die Begriffe in zwei Dateien, gewinnt eine. Darum beide in eine Datei.
    for datei in sorted((ziel / "facetten").glob("*__*.ttl")):
        gruppe = ziel / "facetten" / (datei.stem.split("__", 1)[0] + ".ttl")
        if gruppe.is_file() and set(facetten[datei.stem].values()) & set(facetten[gruppe.stem].values()):
            with gruppe.open("a", encoding="utf-8") as f:
                f.write("\n# Teilvokabular " + datei.stem + "\n" + datei.read_text(encoding="utf-8"))
            datei.unlink()

    (ziel / "merkmale").mkdir()
    merkmal_dateien = merkmale_schemata(em, ns, version, ue, facetten)
    for name, text in merkmal_dateien.items():
        (ziel / "merkmale" / name).write_text(text, encoding="utf-8")

    (ziel / "methoden").mkdir()
    rollen_datei = repo / "data" / "crosswalk" / "wlo-materialrollen.json"
    rollen = json.loads(rollen_datei.read_text(encoding="utf-8")) if rollen_datei.is_file() else None
    (ziel / "methoden" / "methoden.ttl").write_text(methoden_schema(katalog, ns, version, ue, rollen), encoding="utf-8")

    if (repo / "data" / "teilgruppen.json").is_file():
        elemente.schreiben(repo, ziel, katalog, ue)
    nicht_enthalten = elemente.nicht_enthalten(em, ziel, ns)
    if nicht_enthalten:
        raise SystemExit(f"{len(nicht_enthalten)} Katalogelemente stehen in keinem Vokabular: {nicht_enthalten[:20]}")

    oeh_anzahl = 0
    if oeh_quelle is not None:
        sys.path.insert(0, str(HIER))
        import oeh  # rdflib nötig; nur für diesen Teil

        fehlt = [n for n in oeh.VOKABULARE if not (oeh_quelle / f"{n}.ttl").is_file()]
        if fehlt:
            raise SystemExit(f"OpenEduHub-Dateien fehlen in {oeh_quelle}: {fehlt}. Mit --oeh-laden holen.")
        eigene = [p for teil in ("facetten", "merkmale", "methoden") for p in sorted((ziel / teil).glob("*.ttl"))]
        abbildungen = oeh.fmt_abbildungen(eigene)
        crosswalk = repo / "data" / "crosswalk" / "oeh-faecher.json"
        if crosswalk.is_file():
            abbildungen += fach_abbildungen(json.loads(crosswalk.read_text(encoding="utf-8")), ns)
        (ziel / "oeh").mkdir()
        for name in oeh.VOKABULARE:
            g = oeh.uebernehmen(name, oeh_quelle / f"{name}.ttl", ns, ue, abbildungen, version)
            (ziel / "oeh" / f"{name}.ttl").write_text(g.serialize(format="turtle"), encoding="utf-8")
            oeh_anzahl += 1
        if (oeh_quelle / "herkunft.json").is_file():
            shutil.copy(oeh_quelle / "herkunft.json", ziel / "oeh" / "herkunft.json")

    vorlagen = HIER / "vorlagen" / "vokabulare"
    for quelle in sorted(p for p in vorlagen.rglob("*") if p.is_file()):
        ziel_datei = ziel / quelle.relative_to(vorlagen)
        ziel_datei.parent.mkdir(parents=True, exist_ok=True)
        text = quelle.read_text(encoding="utf-8").replace("{{VERSION}}", version)
        ziel_datei.write_text(text, encoding="utf-8")

    return {
        "version": version,
        "facetten": len(facetten),
        "merkmale": len(em["merkmale"]),
        "methoden": len(katalog["bausteine"]),
        "elemente": len(em.get("elemente", {})),
        "oeh": oeh_anzahl,
        "uebersetzt": ue.gefunden,
        "fehlend": ue.fehlend,
    }


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__.split("\n", 1)[0])
    p.add_argument("--repo", default=".", help="Wurzel des Entwicklungs-Repos (Standard: aktueller Ordner)")
    p.add_argument("--ziel", required=True, help="Ordner des Vokabular-Repos (wird angelegt oder aktualisiert)")
    p.add_argument("--uebersetzung", default="data/uebersetzung/en.json", help="Übersetzungsspeicher, relativ zu --repo")
    p.add_argument("--oeh", default=str(OEH_QUELLE), help="Ordner mit den OpenEduHub-Dateien; 'aus' lässt sie weg")
    p.add_argument("--oeh-laden", action="store_true", help="OpenEduHub-Dateien vorher neu herunterladen")
    p.add_argument("--fehlende", help="Datei für die Liste der noch nicht übersetzten Texte (JSON)")
    a = p.parse_args(argv)
    repo = pathlib.Path(a.repo).resolve()
    oeh_quelle = None if a.oeh == "aus" else pathlib.Path(a.oeh).resolve()
    if oeh_quelle is not None and a.oeh_laden:
        sys.path.insert(0, str(HIER))
        import oeh

        oeh.laden(oeh_quelle)
    ergebnis = erzeugen(repo, pathlib.Path(a.ziel).resolve(), repo / a.uebersetzung, oeh_quelle)
    fehlend = ergebnis.pop("fehlend")
    if a.fehlende:
        liste = [{"de": de, "ort": ort} for de, ort in fehlend.items()]
        pathlib.Path(a.fehlende).write_text(json.dumps(liste, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({**ergebnis, "fehlende_uebersetzungen": len(fehlend)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
