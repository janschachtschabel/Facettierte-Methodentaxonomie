"""Offline-Tests der Parser (ohne Netz): python -m unittest test_suche.py"""
import json
import unittest

import suche

OPENALEX = json.dumps({"results": [{
    "id": "https://openalex.org/W1", "doi": "https://doi.org/10.1080/1743727x.2018.1427057",
    "title": "Hard to teach: inclusive pedagogy in social science research methods education",
    "publication_year": 2018, "type": "article", "cited_by_count": 40,
    "authorships": [{"author": {"display_name": "Melanie Nind"}}, {"author": {"display_name": "Sarah Lewthwaite"}}],
    "primary_location": {"source": {"display_name": "International Journal of Inclusive Education"}},
    "abstract_inverted_index": {"This": [0], "paper": [1], "explores": [2]}}]})

CROSSREF = json.dumps({"message": {"items": [{
    "DOI": "10.1080/1743727X.2018.1427057", "title": ["A conceptual-empirical typology of social science research methods pedagogy"],
    "author": [{"given": "Melanie", "family": "Nind"}, {"given": "Sarah", "family": "Lewthwaite"}],
    "issued": {"date-parts": [[2019, 1]]}, "container-title": ["Research &amp; Papers in Education"], "type": "journal-article"}]}})

DNB = """<?xml version="1.0"?>
<searchRetrieveResponse xmlns="http://www.loc.gov/zing/srw/"><records><record><recordData>
<dc xmlns="http://www.openarchives.org/OAI/2.0/oai_dc/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:title>Taxonomie von Unterrichtsmethoden : ein Plädoyer für didaktische Vielfalt</dc:title>
<dc:creator>Baumgartner, Peter</dc:creator><dc:publisher>Münster : Waxmann</dc:publisher>
<dc:date>2011</dc:date><dc:identifier xsi:type="tel:ISBN" xmlns:xsi="x">978-3-8309-2546-5</dc:identifier>
<dc:identifier>urn:nbn:de:101:1-2011</dc:identifier><dc:identifier xsi:type="tel:ISBN" xmlns:xsi="x">3-8309-2546-X</dc:identifier><dc:type>Online-Ressource</dc:type>
</dc></recordData></record></records></searchRetrieveResponse>"""


class Parser(unittest.TestCase):
    def test_openalex(self):
        t = suche.parse_openalex(OPENALEX)[0]
        self.assertEqual(t["doi"], "10.1080/1743727x.2018.1427057")
        self.assertEqual(t["abstract"], "This paper explores")
        self.assertEqual(t["autoren"][1], "Sarah Lewthwaite")

    def test_crossref(self):
        t = suche.parse_crossref(CROSSREF)[0]
        self.assertEqual((t["jahr"], t["ort"]), (2019, "Research & Papers in Education"))
        self.assertEqual(t["autoren"][0], "Melanie Nind")

    def test_dnb(self):
        t = suche.parse_dnb(DNB)[0]
        self.assertEqual(t["isbn"], "978-3-8309-2546-5, 3-8309-2546-X")
        self.assertTrue(t["urn"].startswith("urn:nbn:de"))
        self.assertEqual(t["jahr"], "2011")

    def test_dubletten_ueber_doi(self):
        a = suche.parse_openalex(OPENALEX) + suche.parse_crossref(CROSSREF)
        self.assertEqual(len(suche.dubletten_raus(a)), 1)

    def test_dnb_cql(self):
        self.assertIn('woe%3D%22Taxonomie%22+and+woe%3D%22Unterrichtsmethoden%22', suche.dnb_url("Taxonomie Unterrichtsmethoden", 5, None))

    def test_markdown_ohne_identifier(self):
        t = suche.parse_crossref(CROSSREF)[0] | {"doi": ""}
        self.assertIn("KEIN IDENTIFIER", suche.markdown("x", [t], []))


if __name__ == "__main__":
    unittest.main()
