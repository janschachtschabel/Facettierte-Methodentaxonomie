"""Tests für vokabulare.py (ohne Netz, ohne rdflib). Aufruf: python3 -m unittest discover -s scripts/veroeffentlichung"""
import importlib.util
import json
import pathlib
import re
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import vokabulare as v  # noqa: E402

NS = "https://w3id.org/szenariobaukasten/"

FACETTE = """@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
@prefix dct: <http://purl.org/dc/terms/> .

<https://w3id.org/szenariobaukasten/vocab/sozialform/> a skos:ConceptScheme ;
  dct:title "Sozialform"@de ;
  skos:hasTopConcept <https://w3id.org/szenariobaukasten/vocab/sozialform/ea> .

<https://w3id.org/szenariobaukasten/vocab/sozialform/ea> a skos:Concept ;
  skos:prefLabel "Einzelarbeit"@de ;
  skos:definition "Jede und jeder für sich, mit \\"Ruhe\\"."@de ;
  skos:notation "ea" ;
  skos:inScheme <https://w3id.org/szenariobaukasten/vocab/sozialform/> .
"""

EM = {
    "merkmale": [
        {"id": "sozialform", "name": "Sozialform", "frage": "Wer arbeitet mit wem?", "gruppe": "Zusammenarbeit",
         "facette": "x", "werte": {"ea": "Einzelarbeit", "plenum": "Plenum"}},
        {"id": "anlass", "name": "Anlass", "frage": "Was stößt an?", "gruppe": "Anstoß und Weg",
         "facette": "y", "werte": {"fachinhalt": "Fachinhalt"}},
    ]
}

KATALOG = {
    "NS": NS, "version": "4.1.0",
    "bausteine": [
        {"kennung": "abc-liste", "name": "ABC-Liste", "alternativname": ["Wissens-ABC"], "kurzbeschreibung": "Begriffe zu A bis Z."},
    ],
}

EN = {"Einzelarbeit": "Individual work", "Sozialform": "Grouping format", "Zusammenarbeit": "Collaboration",
      "Jede und jeder für sich, mit \"Ruhe\".": "Everyone on their own, \"quietly\"."}


class Elemente(unittest.TestCase):
    def test_differenzierung_in_drei_ebenen(self):
        import elemente
        bereiche = [{"id": "kognitive", "name": "Kognitiv", "kategorien": [
            {"id": "vorwissen", "name": "Vorwissen", "auspraegungen": [
                {"id": "vorwissen-gering", "name": "gering"}, {"id": "vorwissen-mittel", "name": "mittel"}]},
            {"id": "sensorische", "name": "Lerntyp", "auspraegungen": [{"id": "sensorische-visuell", "name": "visuell"}]}]}]
        ue = v.Uebersetzung({"Vorwissen: gering": "Prior knowledge: low"})
        t = elemente.differenzierung_schema(bereiche, f"{NS}vocab/teilgruppe/", "T", "B", ue, "1", mit_kategorie=True,
                                            neutral={"vorwissen-mittel"}, gesperrt={"sensorische"})
        self.assertIn('skos:prefLabel "Vorwissen: gering"@de ;\n  skos:prefLabel "Prior knowledge: low"@en ;', t)
        self.assertIn(f"skos:broader <{NS}vocab/teilgruppe/kategorie-vorwissen>", t)
        self.assertEqual(t.count("Regelfall"), 1)
        self.assertNotIn("sensorische", t)

    def test_kategorie_mit_dem_namen_ihres_bereichs_entfaellt(self):
        import elemente
        bereiche = [{"id": "b", "name": "Lernumgebung", "kategorien": [
            {"id": "k", "name": "Lernumgebung", "auspraegungen": [{"id": "orte", "name": "Lernorte"}]}]}]
        t = elemente.differenzierung_schema(bereiche, f"{NS}vocab/hilfe/", "T", "B", v.Uebersetzung({}), "1", mit_kategorie=False)
        self.assertNotIn("kategorie-k", t)
        self.assertIn(f"skos:broader <{NS}vocab/hilfe/bereich-b>", t)
        self.assertIn(f"skos:narrower <{NS}vocab/hilfe/orte>", t)

    def test_ansatz_mit_verweisen_nur_auf_vorhandenes(self):
        import elemente
        register = {"ansaetze": [{"id": "approach.spielbasiert", "name": "Spielbasiert", "art": "approach_family", "beschreibung": "Spiel.",
                                  "kennzeichen": ["frei"], "methoden": ["freispiel", "fehlt"], "muster": ["sequence.a", "sequence.b"]}]}
        muster = {"muster": [{"id": "sequence.a", "kette_2_1": "spiel"}, {"id": "sequence.b"}]}
        t = elemente.ansaetze_schema(register, muster, {"freispiel"}, NS, v.Uebersetzung({}), "1")
        self.assertEqual(t.count("skos:relatedMatch"), 2)
        self.assertIn(f"skos:exactMatch <{NS}vocab/ansatzfamilie/approach.spielbasiert>", t)
        self.assertIn('"Spiel. Kennzeichen: frei."@de', t)

    def test_fehlende_elemente_werden_gemeldet(self):
        import elemente
        with tempfile.TemporaryDirectory() as tmp:
            ziel = pathlib.Path(tmp)
            (ziel / "m.ttl").write_text(f"<{NS}vocab/methode/a> a skos:Concept ;\n", encoding="utf-8")
            em = {"elemente": {"methode:a": {}, "hilfe:b": {}}}
            self.assertEqual(elemente.nicht_enthalten(em, ziel, NS), ["hilfe:b"])


class Einzelteile(unittest.TestCase):
    @unittest.skipUnless(importlib.util.find_spec("rdflib"), "rdflib fehlt")
    def test_werteliste_ohne_vokabular_wird_gemeldet(self):
        import pruefe_vokabulare

        with tempfile.TemporaryDirectory() as t:
            app = pathlib.Path(t)
            (app / "a.schema.json").write_text(json.dumps({"x": {"enum": ["a", "b"]}, "y": {"enum": ["a", "c"]}}), encoding="utf-8")
            befunde = pruefe_vokabulare.listen_ohne_vokabular(app, {"ns/s/a", "ns/s/b", "ns/t/c"})
        self.assertEqual(len(befunde), 1)
        self.assertIn("/y", befunde[0])

    def test_kennung(self):
        self.assertEqual(v.kennung("Anstoß und Weg zum Wissen"), "anstoss-und-weg-zum-wissen")
        self.assertEqual(v.kennung("Ergebnis & Rückmeldung"), "ergebnis-rueckmeldung")

    def test_ttl_text_und_zurueck(self):
        s = 'Er sagt "ja"\\nein'
        self.assertEqual(v.ttl_entschluesseln(v.ttl_text(s)), s)

    def test_facetten_ergaenzen_fuegt_englisch_hinzu_und_behaelt_ende(self):
        ue = v.Uebersetzung(EN)
        aus = v.facetten_ergaenzen(FACETTE, ue, "sozialform.ttl")
        self.assertIn('  skos:prefLabel "Einzelarbeit"@de ;\n  skos:prefLabel "Individual work"@en ;', aus)
        self.assertIn('"Everyone on their own, \\"quietly\\"."@en ;', aus)
        self.assertIn('  dct:title "Sozialform"@de ;\n  dct:title "Grouping format"@en ;', aus)
        self.assertEqual(ue.fehlend, {})

    def test_eigene_texte_ersetzen_die_der_app(self):
        ohne_erklaerung = re.sub(r'  skos:definition .*\n', "", FACETTE)
        texte = {"schemata": {"sozialform": {"titel": {"de": "T", "en": "Te"}, "beschreibung": {"de": "B", "en": "Be"}}},
                 "begriffe": {"sozialform/ea": {"definition": {"de": "Allein.", "en": "Alone."}}}}
        for quelle in (FACETTE, ohne_erklaerung):
            aus = v.facetten_ergaenzen(quelle, v.Uebersetzung(EN), "sozialform.ttl", texte)
            self.assertIn('  dct:title "T"@de ;\n  dct:title "Te"@en ;\n  dct:description "B"@de ;\n  dct:description "Be"@en ;', aus)
            self.assertEqual(aus.count("skos:definition"), 2)
            self.assertIn('skos:definition "Alone."@en ;', aus)
            self.assertIn('skos:prefLabel "Individual work"@en', aus)

    def test_leerformel_entfaellt_auch_als_letzte_zeile(self):
        block = f'<{NS}vocab/z/a> a skos:Concept ;\n  skos:prefLabel "A"@de ;\n  skos:definition "Teilzweck von „X“: A."@de .'
        aus = v.facetten_ergaenzen(block, v.Uebersetzung({"A": "A"}), "z.ttl")
        self.assertTrue(aus.endswith('skos:prefLabel "A"@en .\n'))

    def test_englisch_beginnt_wie_deutsch(self):
        self.assertEqual(v.anfang_wie("Selbstregulation", "self-regulation"), "Self-regulation")
        self.assertEqual(v.anfang_wie("einheitlich", "Uniform"), "uniform")
        self.assertEqual(v.anfang_wie("kein Deutsch", "German not spoken"), "German not spoken")
        self.assertEqual(v.anfang_wie("keine KI", "AI-free"), "AI-free")

    def test_leitfrage_ohne_anweisung(self):
        self.assertEqual(v.nur_frage("Welche Stufe? Höchstens drei als Kern."), "Welche Stufe?")
        self.assertEqual(v.nur_frage("Ohne Frage."), "Ohne Frage.")

    def test_beispiele_einer_hilfe_wandern_in_die_erklaerung(self):
        import elemente
        ue = v.Uebersetzung({"mehr Zeit (z. B. Pausen)": "Extra time (e.g., breaks)"})
        self.assertEqual(elemente.name_und_beispiel("mehr Zeit (z. B. Pausen)", ue, "x", gross=True),
                         {"name": "Mehr Zeit", "name_en": "Extra time", "definition": "Zum Beispiel Pausen.",
                          "definition_en": "For example breaks."})

    def test_fehlende_uebersetzung_bleibt_deutsch_und_wird_gemerkt(self):
        ue = v.Uebersetzung({})
        aus = v.facetten_ergaenzen(FACETTE, ue, "sozialform.ttl")
        self.assertNotIn("@en", aus)
        self.assertIn("Einzelarbeit", ue.fehlend)

    def test_leerer_wert_heisst_bewusst_ohne_englisch(self):
        ue = v.Uebersetzung({"Wissens-ABC": ""})
        self.assertIsNone(ue.en("Wissens-ABC"))
        self.assertEqual(ue.fehlend, {})

    def test_beschreibung_ohne_entwicklungsnotizen(self):
        text = ('Worum geht es? Szenario-Merkmal der Stunde (Anfragefeld, Kettenfix 2026-12-17): beschreibt die Hauptarbeit '
                'der geplanten Stunde, nicht Methoden. Ab drei gesetzten Stundenmerkmalen wählen sie (data/kettenwerte.json). '
                'Verwandte Methodenmerkmale stehen als skos:relatedMatch an den Werten. Fassung 3 (2026-12-17): geprüft (evaluation/x).')
        self.assertEqual(v.beschreibung_saeubern(text),
                         'Worum geht es? Beschreibt die Hauptarbeit der geplanten Stunde, nicht einzelne Methoden. '
                         'Verwandte Methodenmerkmale stehen als skos:relatedMatch an den Werten.')
        self.assertEqual(v.beschreibung_saeubern("Bauweise (FMT 4.1, FMT 3.0 F11): Lernende legen offen."),
                         "Bauweise: Lernende legen offen.")
        self.assertEqual(v.beschreibung_saeubern("Wer mit wem (Facette C1)."), "Wer mit wem (Facette C1).")

    def test_beschreibung_wird_vor_dem_uebersetzen_gesaeubert(self):
        ue = v.Uebersetzung({"Bedarf: Geräte.": "Requirement: devices."})
        aus = v.facetten_ergaenzen('  dct:description "Bedarf (FMT 4.1): Geräte."@de ;\n', ue, "x.ttl")
        self.assertEqual(aus, '  dct:description "Bedarf: Geräte."@de ;\n  dct:description "Requirement: devices."@en ;\n')
        self.assertEqual(ue.fehlend, {})

    def test_kein_fmt_in_der_veroeffentlichung(self):
        ue = v.Uebersetzung({"Vokabular „X“ des Szenariobaukastens.": "Vocabulary “X” of the Szenariobaukasten."})
        aus = v.facetten_ergaenzen(
            '@prefix fmt: <https://w3id.org/szenariobaukasten/ns#> .\n'
            '  dct:description "Vokabular „X“ der Facettierten Methodentaxonomie."@de ;\n'
            '  fmt:rang 1 .\n', ue, "x.ttl")
        self.assertIn("@prefix sbk: <https://w3id.org/szenariobaukasten/ns#> .", aus)
        self.assertIn("  sbk:rang 1 .", aus)
        self.assertIn('"Vocabulary “X” of the Szenariobaukasten."@en', aus)
        self.assertNotRegex(aus, r"(?i)fmt|methodentaxonomie")
        self.assertEqual(v.beschreibung_saeubern("Beispiel der FMT-Gefahrenzone (offen)."), "Beispiel der Gefahrenzone (offen).")

    def test_notation_entfaellt(self):
        aus = v.ohne_notation(FACETTE + f'\n<{NS}x> a skos:Concept ;\n  skos:notation "x" .\n')
        self.assertNotIn("notation", aus)
        self.assertTrue(aus.endswith(f"<{NS}x> a skos:Concept .\n"))
        self.assertIn("  skos:inScheme", aus)

    def test_notationen(self):
        self.assertEqual(v.notationen(FACETTE), {"ea": "https://w3id.org/szenariobaukasten/vocab/sozialform/ea"})

    def test_bezeichnungen(self):
        self.assertEqual(v.bezeichnungen(FACETTE), {"ea": "Einzelarbeit"})

    def test_entwurfsvermerk_steht_nicht_in_der_bezeichnung(self):
        ue = v.Uebersetzung({"Werke erschließen": "Exploring works"})
        aus = v.facetten_ergaenzen('  skos:prefLabel "Werke erschließen (Entwurf)"@de ;\n', ue, "zielart.ttl")
        self.assertEqual(aus, '  skos:prefLabel "Werke erschließen"@de ;\n  skos:prefLabel "Exploring works"@en ;\n')


class Gesamtlauf(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = pathlib.Path(self.tmp.name)
        self.repo = root / "repo"
        (self.repo / "dist-data" / "vocabs" / "entwurf").mkdir(parents=True)
        (self.repo / "data" / "uebersetzung").mkdir(parents=True)
        (self.repo / "dist-data" / "vocabs" / "sozialform.ttl").write_text(FACETTE, encoding="utf-8")
        (self.repo / "dist-data" / "vocabs" / "entwurf" / "x.ttl").write_text("# Entwurf", encoding="utf-8")
        (self.repo / "dist-data" / "catalog.bundle.json").write_text(json.dumps(KATALOG), encoding="utf-8")
        (self.repo / "data" / "elementmerkmale.json").write_text(json.dumps(EM), encoding="utf-8")
        (self.repo / "data" / "uebersetzung" / "en.json").write_text(json.dumps(EN), encoding="utf-8")
        self.ziel = root / "ziel"

    def tearDown(self):
        self.tmp.cleanup()

    def test_erzeugt_alle_teile_ohne_entwurf(self):
        e = v.erzeugen(self.repo, self.ziel, self.repo / "data" / "uebersetzung" / "en.json")
        self.assertEqual((e["facetten"], e["merkmale"], e["methoden"]), (1, 2, 1))
        self.assertTrue((self.ziel / "facetten" / "sozialform.ttl").is_file())
        self.assertFalse((self.ziel / "facetten" / "entwurf").exists())
        liste = (self.ziel / "merkmale" / "merkmale.ttl").read_text(encoding="utf-8")
        self.assertIn("<https://w3id.org/szenariobaukasten/vocab/merkmale/gruppe-zusammenarbeit> a skos:Concept", liste)
        self.assertIn('"Collaboration"@en', liste)
        self.assertIn("rdfs:seeAlso <https://w3id.org/szenariobaukasten/vocab/merkmal/sozialform/>", liste)
        self.assertTrue(liste.rstrip().endswith("."))

    def merkmale_schreiben(self, *merkmale):
        em = {"merkmale": [{"gruppe": "G", "frage": "F?", "facette": "x", **m} for m in merkmale]}
        (self.repo / "data" / "elementmerkmale.json").write_text(json.dumps(em), encoding="utf-8")
        v.erzeugen(self.repo, self.ziel, self.repo / "data" / "uebersetzung" / "en.json")

    def test_teilvokabular_entfaellt_wenn_es_ganz_in_seiner_gruppe_steckt(self):
        ordner = self.repo / "dist-data" / "vocabs"
        (ordner / "sozialform__form.ttl").write_text(FACETTE.replace("vocab/sozialform/>", "vocab/sozialform__form/>"), encoding="utf-8")
        (ordner / "typ__a.ttl").write_text(FACETTE.replace("vocab/sozialform/", "vocab/typ__a/"), encoding="utf-8")
        v.erzeugen(self.repo, self.ziel, self.repo / "data" / "uebersetzung" / "en.json")
        self.assertEqual(sorted(p.name for p in (self.ziel / "facetten").glob("*.ttl")), ["sozialform.ttl", "typ__a.ttl"])
        self.assertNotIn("__form", (self.ziel / "facetten" / "sozialform.ttl").read_text(encoding="utf-8"))

    def test_gleiche_facette_wird_nicht_ein_zweites_mal_angelegt(self):
        self.merkmale_schreiben({"id": "sozialform", "name": "Sozialform", "werte": {"ea": "Einzelarbeit"}})
        self.assertFalse((self.ziel / "merkmale" / "sozialform.ttl").exists())
        liste = (self.ziel / "merkmale" / "merkmale.ttl").read_text(encoding="utf-8")
        self.assertIn(f"rdfs:seeAlso <{NS}vocab/sozialform/>", liste)

    def test_werte_verweisen_nur_auf_gleichnamige_facette_mit_gleicher_bezeichnung(self):
        self.merkmale_schreiben(
            {"id": "sozialform", "name": "Sozialform", "werte": {"ea": "Einzelarbeit", "plenum": "Plenum"}},
            {"id": "aufwand", "name": "Aufwand", "werte": {"ea": "wenig"}})
        sf = (self.ziel / "merkmale" / "sozialform.ttl").read_text(encoding="utf-8")
        self.assertEqual(sf.count("skos:exactMatch"), 1)
        self.assertIn(f"skos:exactMatch <{NS}vocab/sozialform/ea>", sf)
        # „ea“ heißt hier etwas anderes: gleiche Notation allein ist keine Entsprechung
        self.assertNotIn("skos:exactMatch", (self.ziel / "merkmale" / "aufwand.ttl").read_text(encoding="utf-8"))

    def test_methoden_mit_verweis_auf_baustein(self):
        v.erzeugen(self.repo, self.ziel, self.repo / "data" / "uebersetzung" / "en.json")
        m = (self.ziel / "methoden" / "methoden.ttl").read_text(encoding="utf-8")
        self.assertIn('skos:altLabel "Wissens-ABC"@de', m)
        self.assertIn("rdfs:seeAlso <https://w3id.org/szenariobaukasten/baustein/abc-liste>", m)

    def test_methoden_verweisen_auf_materialtypen(self):
        (self.repo / "data" / "crosswalk").mkdir()
        lrt = "http://w3id.org/openeduhub/vocabs/new_lrt_aggregated/"
        rollen = {"inhaltstypen": {"arbeitsblatt": {"uri": lrt + "c8e5", "label": "Arbeitsblatt"}},
                  "methoden": {"abc-liste": ["arbeitsblatt", "unbekannt"], "gibt-es-nicht": ["arbeitsblatt"]}}
        (self.repo / "data" / "crosswalk" / "wlo-materialrollen.json").write_text(json.dumps(rollen), encoding="utf-8")
        v.erzeugen(self.repo, self.ziel, self.repo / "data" / "uebersetzung" / "en.json")
        m = (self.ziel / "methoden" / "methoden.ttl").read_text(encoding="utf-8")
        self.assertEqual(m.count("skos:relatedMatch"), 1)
        self.assertIn(f"skos:relatedMatch <{lrt}c8e5>", m)

    def test_vorlagen_werden_mit_version_kopiert(self):
        v.erzeugen(self.repo, self.ziel, self.repo / "data" / "uebersetzung" / "en.json")
        readme = (self.ziel / "README.md").read_text(encoding="utf-8")
        self.assertNotIn("{{", readme)
        self.assertTrue((self.ziel / ".github" / "workflows" / "veroeffentlichen.yml").is_file())

    def test_zweiter_lauf_ersetzt_alte_dateien(self):
        v.erzeugen(self.repo, self.ziel, self.repo / "data" / "uebersetzung" / "en.json")
        (self.ziel / "merkmale" / "veraltet.ttl").write_text("alt", encoding="utf-8")
        v.erzeugen(self.repo, self.ziel, self.repo / "data" / "uebersetzung" / "en.json")
        self.assertFalse((self.ziel / "merkmale" / "veraltet.ttl").exists())


if __name__ == "__main__":
    unittest.main()
