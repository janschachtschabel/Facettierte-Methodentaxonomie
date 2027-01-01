"""Vokabulare für Ansätze, Hilfen und Teilgruppen (die Katalogelemente, für die die App keine SKOS-Datei ausgibt).

- `ansaetze/ansaetze.ttl`: alle didaktischen Ansätze aus `data/fmt4/ansatzregister.json`, nach Art gegliedert, mit
  Verweisen auf passende Methoden, auf die Ablaufkette und auf den gleichen Wert des Stundenmerkmals Ansatzfamilie.
- `teilgruppen/teilgruppen.ttl` und `hilfen/hilfen.ttl`: Binnendifferenzierung aus
  `packages/fmt-core/src/differentiationMatrixData.ts`, gegliedert in Bereich → Kategorie → Ausprägung.
"""
import json
import pathlib
import re

import vokabulare as v

ARTEN = [("approach_family", "ansatzfamilien", "Ansatzfamilien", "Bestimmen oder verändern den Ablauf einer Stunde."),
         ("principle", "querschnittsprinzipien", "Querschnittsprinzipien", "Regeln, die in jedem Ablauf gelten können."),
         ("education_task", "bildungsaufgaben", "Bildungsaufgaben", "Übergreifende Bildungsziele, die eine Stunde prägen."),
         ("frame", "rahmenformen", "Rahmenformen", "Umschließen einen Ablauf, etwa durch Lernort, Medium oder Schulkonzept.")]

# Lerntypen und Lernstile sperrt die App als Grundlage der Methodenwahl (data/teilgruppen.json, gesperrtText).
NAMEN = {"lernpraeferenzen": "Lernpräferenzen"}

# Elementart in data/elementmerkmale.json → Adresse des Vokabulars, in dem ihre Elemente stehen
ELEMENT_VOKABULAR = {"methode": "methode", "kette": "ablaufmuster", "ansatz": "didaktischer-ansatz",
                     "hilfe": "hilfe", "teilgruppe": "teilgruppe"}


def matrix_lesen(pfad: pathlib.Path) -> dict:
    text = pfad.read_text(encoding="utf-8")
    anfang = text.index("DIFF_MATRIX_DATA = ") + len("DIFF_MATRIX_DATA = ")
    return json.JSONDecoder().raw_decode(text[anfang:])[0]


BEISPIEL_DE = re.compile(r"^(.+) \(z\. ?B\. ([^()]+)\)$")
BEISPIEL_EN = re.compile(r"^(.+) \(e\.g\.,? ([^()]+)\)$")


def name_und_beispiel(name: str, ue, ort: str, gross: bool) -> dict:
    """„Individuelles Arbeitstempo (z. B. Wochenplan)“ → kurze Bezeichnung und Erklärung „Zum Beispiel Wochenplan.“"""
    en = ue.en(name, ort)
    d, e = BEISPIEL_DE.match(name), BEISPIEL_EN.match(en or "")
    aus = {"name": name, "name_en": en}
    if d and e:
        aus = {"name": d[1], "name_en": e[1], "definition": f"Zum Beispiel {d[2]}.", "definition_en": f"For example {e[2]}."}
    if gross:
        aus["name"] = aus["name"][0].upper() + aus["name"][1:]
        aus["name_en"] = aus["name_en"] and v.anfang_wie(aus["name"], aus["name_en"])
    return aus


def _begriff(iri: str, schema: str, name: str, ue, ort: str, *, notation: str | None = None, definition: str | None = None,
             hinweis: str | None = None, oben: str | None = None, unten: list[str] = (), verweise: list[str] = (),
             name_en: str | None = None, definition_en: str | None = None) -> list[str]:
    z = ["", f"<{iri}> a skos:Concept ;"] + v.beschriftung("skos:prefLabel", name, ue, ort, en=name_en)
    if notation:
        z.append(f"  skos:notation {v.ttl_text(notation)} ;")
    if definition:
        z += v.beschriftung("skos:definition", definition, ue, ort, en=definition_en)
    if hinweis:
        z += v.beschriftung("skos:scopeNote", hinweis, ue, ort)
    z += [f"  {zeile} ;" for zeile in verweise]
    if unten:
        z.append("  skos:narrower " + ", ".join(f"<{u}>" for u in unten) + " ;")
    z.append(f"  skos:broader <{oben}> ;" if oben else f"  skos:topConceptOf <{schema}> ;")
    z.append(f"  skos:inScheme <{schema}> ;")
    return v.abschliessen(z)


def differenzierung_schema(bereiche: list[dict], iri: str, titel: str, beschreibung: str, ue, version: str, *,
                           mit_kategorie: bool, neutral: set[str] = frozenset(), gesperrt: set[str] = frozenset()) -> str:
    """mit_kategorie: „Vorwissen: gering“ statt „gering“, weil der Name der Ausprägung allein nichts sagt."""
    z = [v.PRAEFIXE]
    z += v.schema_kopf(iri, titel, beschreibung, ue, version, [f"{iri}bereich-{b['id']}" for b in bereiche])
    for b in bereiche:
        kategorien = [k for k in b["kategorien"] if k["id"] not in gesperrt]
        b_iri = f"{iri}bereich-{b['id']}"
        # Eine Kategorie, die wie ihr Bereich heißt („Lernumgebung“), stünde doppelt im Baum: ihre Werte hängen direkt am Bereich.
        gleich = {k["id"] for k in kategorien if k["name"] == b["name"]}
        z += _begriff(b_iri, iri, NAMEN.get(b["id"], b["name"]), ue, b_iri, unten=[
            u for k in kategorien
            for u in ([f"{iri}{a['id']}" for a in k["auspraegungen"]] if k["id"] in gleich else [f"{iri}kategorie-{k['id']}"])])
        for k in kategorien:
            k_iri = b_iri if k["id"] in gleich else f"{iri}kategorie-{k['id']}"
            if k["id"] not in gleich:
                z += _begriff(k_iri, iri, k["name"], ue, k_iri, oben=b_iri, unten=[f"{iri}{a['id']}" for a in k["auspraegungen"]])
            for a in k["auspraegungen"]:
                name = f"{k['name']}: {a['name']}" if mit_kategorie else a["name"]
                texte = name_und_beispiel(name, ue, a["id"], gross=not mit_kategorie)
                z += _begriff(f"{iri}{a['id']}", iri, ue=ue, ort=a["id"], notation=a["id"], oben=k_iri, **texte,
                              hinweis="Regelfall, für den die App keine Anpassung vorschlägt." if a["id"] in neutral else None)
    return "\n".join(z) + "\n"


def ansaetze_schema(register: dict, muster: dict, methoden: set[str], ns: str, ue, version: str) -> str:
    iri = f"{ns}vocab/didaktischer-ansatz/"
    ketten = {m["id"]: m.get("kette_2_1") for m in muster.get("muster", [])}
    z = [v.PRAEFIXE]
    z += v.schema_kopf(iri, "Didaktische Ansätze des Szenariobaukastens",
                       "Alle didaktischen Ansätze des Katalogs mit Beschreibung und Kennzeichen, gegliedert nach ihrer Rolle "
                       "für den Ablauf einer Stunde.", ue, version, [f"{iri}art-{a[1]}" for a in ARTEN])
    for art, kennung, name, text in ARTEN:
        a_iri = f"{iri}art-{kennung}"
        teil = [x for x in register["ansaetze"] if x["art"] == art]
        z += _begriff(a_iri, iri, name, ue, a_iri, definition=text, unten=[f"{iri}{_kurz(x)}" for x in teil])
        for x in teil:
            verweise = [f"skos:relatedMatch <{ns}vocab/methode/{m}>" for m in x.get("methoden", []) if m in methoden]
            verweise += [f"skos:relatedMatch <{ns}vocab/ablaufmuster/{ketten[m]}>" for m in x.get("muster", []) if ketten.get(m)]
            if art == "approach_family":
                verweise.append(f"skos:exactMatch <{ns}vocab/ansatzfamilie/{x['id']}>")
            definition = f"{x['beschreibung'].strip()} Kennzeichen: {'; '.join(x['kennzeichen'])}."
            z += _begriff(f"{iri}{_kurz(x)}", iri, x["name"], ue, x["id"], notation=_kurz(x), definition=definition,
                          oben=a_iri, verweise=verweise)
    return "\n".join(z) + "\n"


def _kurz(ansatz: dict) -> str:
    return ansatz["id"].removeprefix("approach.")


def schreiben(repo: pathlib.Path, ziel: pathlib.Path, katalog: dict, ue) -> None:
    def lade(pfad: str) -> dict:
        return json.loads((repo / pfad).read_text(encoding="utf-8"))

    ns, version = katalog["NS"], katalog["version"]
    matrix = matrix_lesen(repo / "packages" / "fmt-core" / "src" / "differentiationMatrixData.ts")
    regeln = lade("data/teilgruppen.json")
    texte = {
        "ansaetze": ansaetze_schema(lade("data/fmt4/ansatzregister.json"), lade("data/fmt4/ablaufmuster.json"),
                                    {b["kennung"] for b in katalog["bausteine"]}, ns, ue, version),
        "teilgruppen": differenzierung_schema(
            matrix["anpassungsvariablen"], f"{ns}vocab/teilgruppe/", "Teilgruppen (Binnendifferenzierung)",
            "Merkmale, nach denen der Szenariobaukasten Teilgruppen einer Lerngruppe beschreibt und Hilfen vorschlägt. "
            "Lerntypen und Lernstile sind nicht enthalten, weil sie als Grundlage der Methodenwahl nicht belegt sind.",
            ue, version, mit_kategorie=True, neutral=set(regeln["neutral"]), gesperrt=set(regeln["gesperrt"])),
        "hilfen": differenzierung_schema(
            matrix["massnahmen"], f"{ns}vocab/hilfe/", "Hilfen und Anpassungen (Binnendifferenzierung)",
            "Maßnahmen, mit denen der Szenariobaukasten eine Stunde an Teilgruppen anpasst.",
            ue, version, mit_kategorie=False),
    }
    for name, text in texte.items():
        (ziel / name).mkdir()
        (ziel / name / f"{name}.ttl").write_text(text, encoding="utf-8")


def nicht_enthalten(em: dict, ziel: pathlib.Path, ns: str) -> list[str]:
    """Katalogelemente aus data/elementmerkmale.json, für die es im Vokabular-Repo keinen Begriff gibt."""
    begriffe = set()
    for datei in ziel.rglob("*.ttl"):
        begriffe |= set(re.findall(r"^<([^>]+)> a skos:Concept\b(?!Scheme)", datei.read_text(encoding="utf-8"), re.M))
    fehlend = []
    for element in em.get("elemente", {}):
        art, kennung = element.split(":", 1)
        if f"{ns}vocab/{ELEMENT_VOKABULAR.get(art, art)}/{kennung}" not in begriffe:
            fehlend.append(element)
    return fehlend
