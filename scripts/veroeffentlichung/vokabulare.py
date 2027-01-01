"""Erzeugt den Inhalt des öffentlichen Vokabular-Repos (Szenariobaukasten-Vokabulare) aus dem Entwicklungsstand.

Aufruf (im Entwicklungs-Repo, nach `npm run build:data`):

    python3 -I scripts/veroeffentlichung/vokabulare.py --ziel ../Szenariobaukasten-Vokabulare

Was entsteht (alles SKOS/Turtle, je Datei ein ConceptScheme, Deutsch und Englisch):

- `facetten/<id>.ttl`: die Facetten-Vokabulare der App (`dist-data/vocabs/*.ttl`), um englische Bezeichnungen ergänzt.
  Titel und Beschreibungen kommen aus `texte.json`, weil die Texte der App für die Entwicklung geschrieben sind.
- `merkmale/merkmale.ttl`: die Merkmalsliste (Gruppen und Merkmale mit Leitfrage) aus `data/elementmerkmale.json`.
- `merkmale/<id>.ttl`: je Merkmal die Werte. Führt ein Facetten-Vokabular dieselben Werte, gibt es keine zweite Datei,
  die Merkmalsliste verweist dann auf die Facette.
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
import collections
import json
import pathlib
import re
import shutil
import sys
import unicodedata

HIER = pathlib.Path(__file__).resolve().parent
OEH_QUELLE = HIER / "oeh-quelle"
TEXTE = HIER / "texte.json"
FACETTE_ZU = {"handlung": "actions"}  # Merkmal → Facette, wenn sie verschieden heißen, aber dieselben Werte führen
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


def beschriftung(praed: str, de: str, ue: Uebersetzung, ort: str, einrueckung: str = "  ", en: str | None = None) -> list[str]:
    """Zeilen `praed "de"@de ; praed "en"@en ;` (Englisch nur, wenn übersetzt). en: feste Übersetzung statt des Speichers."""
    zeilen = [f"{einrueckung}{praed} {ttl_text(de)}@de ;"]
    en = en or ue.en(de, ort)
    if en:
        zeilen.append(f"{einrueckung}{praed} {ttl_text(en)}@en ;")
    return zeilen


def anfang_wie(de: str, en: str) -> str:
    """Englische Bezeichnung mit demselben Anfang (groß oder klein) wie die deutsche; Kürzel wie „AI“ bleiben."""
    if not de or not en or en[1:2].isupper():
        return en
    if de[0].isupper():
        return en[0].upper() + en[1:]
    return en[0].lower() + en[1:] if de[0].islower() and not en.startswith("German") else en


def nur_frage(text: str) -> str:
    """Leitfrage ohne die Anweisungen fürs Beschriften, die in den App-Daten dahinter stehen („Höchstens drei als Kern.“)."""
    return text.split("?", 1)[0] + "?" if "?" in text else text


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


def schema_kopf(iri: str, titel_de: str, beschreibung_de: str, ue: Uebersetzung, version: str, top: list[str],
                beschreibung_en: str | None = None) -> list[str]:
    z = [f"<{iri}> a skos:ConceptScheme ;"]
    z += beschriftung("dct:title", titel_de, ue, f"Titel {iri}")
    z += beschriftung("dct:description", beschreibung_de, ue, f"Beschreibung {iri}", en=beschreibung_en)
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


ENTWURF = " (Entwurf)"  # Bearbeitungsvermerk an drei Zielarten, gehört nicht in die Bezeichnung


LEERFORMEL = re.compile(r"^Teilzweck von „")  # sagt nur, was die Hierarchie schon zeigt
SUBJEKT = re.compile(r"^<[^>]*/vocab/([^/>]+)/([^/>]*)> a skos:(ConceptScheme|Concept)\b", re.M)


def _eigene_texte(block: str, texte: dict) -> tuple[dict, str, str]:
    """(Texte aus texte.json für diesen Block, Prädikat der Bezeichnung, Prädikat der Erklärung)."""
    m = SUBJEKT.search(block)
    if not m:
        return {}, "", ""
    schema, begriff, art = m.groups()
    if art == "ConceptScheme":
        e = texte.get("schemata", {}).get(schema, {})
        return {"dct:title": e.get("titel"), "dct:description": e.get("beschreibung")}, "dct:title", "dct:description"
    e = texte.get("begriffe", {}).get(f"{schema}/{begriff}", {})
    return {"skos:prefLabel": e.get("name"), "skos:definition": e.get("definition")}, "skos:prefLabel", "skos:definition"


def facetten_ergaenzen(text: str, ue: Uebersetzung, datei: str, texte: dict | None = None) -> str:
    """Ergänzt Englisch zu jeder Zeile `praed "…"@de ;|.` und setzt die Texte aus texte.json ein."""
    return "\n\n".join(_block_ergaenzen(b, ue, datei, texte or {}) for b in text.rstrip("\n").split("\n\n")) + "\n"


def _block_ergaenzen(block: str, ue: Uebersetzung, datei: str, texte: dict) -> str:
    eigene, name, erklaerung = _eigene_texte(block, texte)
    offen = bool(eigene.get(erklaerung)) and f'{erklaerung} "' not in block  # Erklärung fehlt in der App
    aus = []
    for zeile in block.splitlines():
        m = ZEILE_DE.match(zeile)
        if not m:
            aus.append(re.sub(r"^(@prefix |\s*)fmt:", r"\1sbk:", zeile))
            continue
        einr, praed, literal, ende = m.groups()
        de, en = ttl_entschluesseln(literal), None
        if eigene.get(praed):
            de, en = eigene[praed]["de"], eigene[praed]["en"]
        elif praed == "dct:description":
            de = beschreibung_saeubern(de)
        elif praed == "skos:prefLabel":
            de = de.removesuffix(ENTWURF)
        elif praed == "skos:definition" and LEERFORMEL.search(de):
            if ende == ".":  # letzte Zeile: der Punkt wandert an die vorige
                aus[-1] = aus[-1].removesuffix(";") + "."
            continue
        en = en or ue.en(de, f"{datei}: {praed}")
        if en and praed == "skos:prefLabel":
            en = anfang_wie(de, en)
        aus.append(f"{einr}{praed} {ttl_text(de)}@de {';' if en else ende}")
        if en:
            aus.append(f"{einr}{praed} {ttl_text(en)}@en {ende}")
        if offen and praed == name and ende == ";":
            aus += [f"{einr}{erklaerung} {ttl_text(eigene[erklaerung][sp])}@{sp} ;" for sp in ("de", "en")]
            offen = False
    return "\n".join(aus)


def ohne_notation(text: str) -> str:
    """Lässt die Kennung als skos:notation weg: Sie ist immer der letzte Teil der Adresse, und SkoHub zeigt sie sonst fett
    vor jeder Bezeichnung („placemat Placemat-Methode“)."""
    text = re.sub(r"\n[ \t]*skos:notation \"[^\"\n]*\" ;(?=\n)", "", text)
    return re.sub(r" ;\n[ \t]*skos:notation \"[^\"\n]*\" \.(?=\n|$)", " .", text)


def notationen(text: str) -> dict[str, str]:
    """Notation → Begriffs-IRI eines Facetten-Vokabulars."""
    ergebnis = {}
    for block in text.split("\n\n"):
        m_iri = re.match(r"<([^>]+)> a skos:Concept", block.strip())
        m_not = re.search(r'skos:notation "([^"]+)"', block)
        if m_iri and m_not:
            ergebnis[m_not.group(1)] = m_iri.group(1)
    return ergebnis


def bezeichnungen(text: str) -> dict[str, str]:
    """Notation → deutsche Bezeichnung eines Facetten-Vokabulars."""
    ergebnis = {}
    for block in text.split("\n\n"):
        m_name = re.search(r'skos:prefLabel ("(?:[^"\\]|\\.)*")@de', block)
        m_not = re.search(r'skos:notation "([^"]+)"', block)
        if " a skos:Concept ;" in block and m_name and m_not:
            ergebnis[m_not.group(1)] = ttl_entschluesseln(m_name.group(1)).removesuffix(ENTWURF)
    return ergebnis


# ---------------------------------------------------------------------------------------------------------------------
# 2. Merkmale aus data/elementmerkmale.json


def merkmale_schemata(em: dict, ns: str, version: str, ue: Uebersetzung, facetten: dict[str, dict[str, str]],
                      namen: dict[str, dict[str, str]], texte: dict | None = None) -> dict[str, str]:
    """Dateiname → Turtle für merkmale.ttl (Liste) und je Merkmal eine Datei mit den Werten.

    facetten: je Facetten-Vokabular Notation → IRI, namen: Notation → deutsche Bezeichnung.
    Hat die gleichnamige Facette genau dieselben Werte, entsteht kein zweites Vokabular.
    """
    gleich = {m["id"] for m in em["merkmale"] if m["werte"] and namen.get(m["id"]) == m["werte"]}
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
        frage_en = nur_frage(ue.en(m["frage"], f"Leitfrage {m['id']}") or "") or None
        z += beschriftung("skos:definition", nur_frage(m["frage"]), ue, f"Leitfrage {m['id']}", en=frage_en)
        z.append(f"  skos:notation {ttl_text(m['id'])} ;")
        z.append(f"  skos:broader <{gruppe_iri[m['gruppe']]}> ;")
        z.append(f"  rdfs:seeAlso <{ns}vocab/{'' if m['id'] in gleich else 'merkmal/'}{m['id']}/> ;")
        z.append(f"  skos:inScheme <{liste_iri}> .")
    dateien["merkmale.ttl"] = "\n".join(z) + "\n"

    for m in em["merkmale"]:
        if m["id"] in gleich:
            continue
        iri = f"{ns}vocab/merkmal/{m['id']}/"
        werte = list(m["werte"].items())
        # Gleiche Notation reicht nicht: „hoch“ beim Aufwand ist nicht „hoch“ bei der Komplexität.
        facette = FACETTE_ZU.get(m["id"], m["id"])
        passend = {k: facetten[facette][k] for k, label in werte if namen.get(facette, {}).get(k) == label}
        z = [PRAEFIXE]
        z += schema_kopf(iri, m["name"], nur_frage(m["frage"]), ue, version, [f"{iri}{kennung(k) or k}" for k, _ in werte],
                         beschreibung_en=nur_frage(ue.en(m["frage"], f"Leitfrage {m['id']}") or "") or None)
        # Viele Werte sind halbe Sätze in Kleinschreibung; Englisch richtet sich dann im ganzen Vokabular danach.
        klein = any(label[:1].islower() for _, label in werte)
        for k, label in werte:
            z.append("")
            z.append(f"<{iri}{kennung(k) or k}> a skos:Concept ;")
            eigen = (texte or {}).get("begriffe", {}).get(f"merkmal/{m['id']}/{k}", {}).get("name")
            en = eigen["en"] if eigen else ue.en(label, f"Wert {m['id']}/{k}")
            z += beschriftung("skos:prefLabel", eigen["de"] if eigen else label, ue, f"Wert {m['id']}/{k}",
                              en=en and anfang_wie("a" if klein else "A", en))
            z.append(f"  skos:notation {ttl_text(k)} ;")
            if k in passend:
                z.append(f"  skos:exactMatch <{passend[k]}> ;")
            z.append(f"  skos:inScheme <{iri}> ;")
            z.append(f"  skos:topConceptOf <{iri}> .")
        dateien[f"{m['id']}.ttl"] = "\n".join(z) + "\n"
    return dateien


# ---------------------------------------------------------------------------------------------------------------------
# 3. Methoden des Katalogs


def methoden_schema(katalog: dict, ns: str, version: str, ue: Uebersetzung, materialrollen: dict | None = None,
                    texte: dict | None = None) -> str:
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
        eigen = (texte or {}).get("begriffe", {}).get(f"methode/{b['kennung']}", {}).get("definition")
        if eigen:
            z += beschriftung("skos:definition", eigen["de"], ue, f"Kurzbeschreibung {b['kennung']}", en=eigen["en"])
        elif b.get("kurzbeschreibung"):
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


def _lesen(pfad: pathlib.Path) -> str:
    return pfad.read_text(encoding="utf-8") if pfad.is_file() else ""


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
    namen: dict[str, dict[str, str]] = {}
    texte = json.loads(TEXTE.read_text(encoding="utf-8"))
    (ziel / "facetten").mkdir()
    roh = {d.stem: d.read_text(encoding="utf-8") for d in sorted(vocabs.glob("*.ttl"))}
    for name, text in roh.items():
        facetten[name], namen[name] = notationen(text), bezeichnungen(text)
    for k, name in namen.get("ablaufmuster", {}).items():  # dieselbe Kette heißt in beiden Vokabularen gleich
        if k in namen.get("funktionskette", {}):
            texte["begriffe"][f"funktionskette/{k}"] = {"name": {"de": name, "en": ue.en(name, f"Kette {k}") or name}}
    for name, text in roh.items():
        # Teilvokabulare wie feedback__zeitpunkt wiederholen nur einen Zweig ihres Gruppenvokabulars (feedback).
        gruppe = facetten.get(name.split("__", 1)[0], {}) if "__" in name else {}
        if set(facetten[name].values()) <= set(gruppe.values()) or (oeh_quelle is not None and name in FACETTEN_ERSETZT):
            continue
        (ziel / "facetten" / f"{name}.ttl").write_text(facetten_ergaenzen(text, ue, f"{name}.ttl", texte), encoding="utf-8")

    (ziel / "merkmale").mkdir()
    merkmal_dateien = merkmale_schemata(em, ns, version, ue, facetten, namen, texte)
    for name, text in merkmal_dateien.items():
        (ziel / "merkmale" / name).write_text(text, encoding="utf-8")

    (ziel / "methoden").mkdir()
    rollen_datei = repo / "data" / "crosswalk" / "wlo-materialrollen.json"
    rollen = json.loads(rollen_datei.read_text(encoding="utf-8")) if rollen_datei.is_file() else None
    (ziel / "methoden" / "methoden.ttl").write_text(methoden_schema(katalog, ns, version, ue, rollen, texte), encoding="utf-8")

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

    art = collections.Counter(e.split(":", 1)[0] for e in em.get("elemente", {}))
    werte = {
        "VERSION": version,
        "MERKMALE": len(em["merkmale"]),
        "GETEILT": len(em["merkmale"]) - (len(merkmal_dateien) - 1),
        "FACETTEN": len(list((ziel / "facetten").glob("*.ttl"))),
        "METHODEN": len(katalog["bausteine"]),
        "KETTEN": art["kette"],
        "ANSAETZE": art["ansatz"],
        "TEILGRUPPEN": len(re.findall(r'skos:notation "', _lesen(ziel / "teilgruppen" / "teilgruppen.ttl"))),
        "HILFEN": art["hilfe"],
        "ELEMENTE": len(em.get("elemente", {})),
    }
    for teil in ("facetten", "merkmale", "methoden", "ansaetze", "teilgruppen", "hilfen"):
        for datei in (ziel / teil).glob("*.ttl"):
            datei.write_text(ohne_notation(datei.read_text(encoding="utf-8")), encoding="utf-8")
    vorlagen = HIER / "vorlagen" / "vokabulare"
    for quelle in sorted(p for p in vorlagen.rglob("*") if p.is_file()):
        ziel_datei = ziel / quelle.relative_to(vorlagen)
        ziel_datei.parent.mkdir(parents=True, exist_ok=True)
        text = quelle.read_text(encoding="utf-8")
        for platzhalter, wert in werte.items():
            text = text.replace("{{" + platzhalter + "}}", str(wert))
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
