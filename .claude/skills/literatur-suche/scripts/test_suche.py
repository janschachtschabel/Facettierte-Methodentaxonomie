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


ERIC = json.dumps({"response": {"numFound": 1, "docs": [{
    "id": "ED123456", "title": "Teaching  Methods\nTaxonomy", "author": ["Doe, Jane"], "publicationdateyear": 2015,
    "source": "ERIC Report", "publicationtype": ["Reports - Research"], "description": "An abstract.",
    "isbn": ["978-1-23"], "peerreviewed": "T", "e_fulltextauth": 1}]}})

S2 = json.dumps({"data": [{"paperId": "abc", "title": "Pedagogical patterns", "year": 2012, "venue": "EuroPLoP",
    "authors": [{"name": "A B"}], "externalIds": {"DOI": "10.1/x", "ArXiv": "1201.0001"}, "citationCount": 3,
    "openAccessPdf": {"url": "https://example.org/p.pdf"}, "publicationTypes": ["Conference"]}]})

ARXIV = """<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
<entry><id>http://arxiv.org/abs/2101.00001v2</id><published>2021-01-01T00:00:00Z</published>
<title>A taxonomy
 of learning designs</title><summary>Sum.</summary><author><name>C D</name></author>
<arxiv:doi>10.48550/arXiv.2101.00001</arxiv:doi><link title="pdf" href="https://arxiv.org/pdf/2101.00001v2"/></entry></feed>"""

DOAJ = json.dumps({"results": [{"id": "d1", "bibjson": {"title": "Open methods", "year": "2019",
    "author": [{"name": "E F"}], "journal": {"title": "J OA"}, "identifier": [{"type": "doi", "id": "10.2/y"}],
    "link": [{"type": "fulltext", "url": "https://j.org/a"}], "abstract": "Abs"}}]})

CORE = json.dumps({"results": [{"id": 7, "title": "Repo paper", "authors": [{"name": "G H"}], "yearPublished": 2020,
    "doi": "10.3/z", "downloadUrl": "https://core.ac.uk/download/7.pdf", "abstract": "A"}]})


class NeueQuellen(unittest.TestCase):
    def test_eric(self):
        t = suche.parse_eric(ERIC)[0]
        self.assertEqual((t["eric"], t["titel"], t["jahr"]), ("ED123456", "Teaching Methods Taxonomy", 2015))
        self.assertEqual(t["oa_pdf"], "https://files.eric.ed.gov/fulltext/ED123456.pdf")
        self.assertIn("ERIC ED123456", suche.markdown("x", [t], []))

    def test_eric_jahresfilter_in_anfrage(self):
        self.assertIn("publicationdateyear%3A%5B2010+TO+2100%5D", suche.eric_url("taxonomy", 5, 2010))

    def test_semanticscholar(self):
        t = suche.parse_semanticscholar(S2)[0]
        self.assertEqual((t["doi"], t["arxiv"], t["oa_pdf"]), ("10.1/x", "1201.0001", "https://example.org/p.pdf"))

    def test_arxiv(self):
        t = suche.parse_arxiv(ARXIV)[0]
        self.assertEqual((t["arxiv"], t["jahr"], t["titel"]), ("2101.00001v2", "2021", "A taxonomy of learning designs"))
        self.assertEqual(t["doi"], "10.48550/arXiv.2101.00001")

    def test_doaj(self):
        t = suche.parse_doaj(DOAJ)[0]
        self.assertEqual((t["doi"], t["ort"], t["oa_pdf"]), ("10.2/y", "J OA", "https://j.org/a"))

    def test_core(self):
        self.assertEqual(suche.parse_core(CORE)[0]["oa_pdf"], "https://core.ac.uk/download/7.pdf")

    def test_core_schluessel_optional(self):
        import os
        alt = os.environ.pop("CORE_API_KEY", None)
        try:
            self.assertEqual(suche.core_header(), {})
            os.environ["CORE_API_KEY"] = "k"
            self.assertEqual(suche.core_header(), {"Authorization": "Bearer k"})
        finally:
            os.environ.pop("CORE_API_KEY", None)
            if alt is not None:
                os.environ["CORE_API_KEY"] = alt

    def test_uebersprungen_im_protokoll(self):
        self.assertIn("übersprungen: grund", suche.markdown("x", [], [{"quelle": "q", "zeit": "t", "uebersprungen": "grund"}]))

    def test_jahresfilter_nachgezogen(self):
        orig = suche._get
        suche._get = lambda url, headers=None: ARXIV
        try:
            treffer, _ = suche.suche("x", ["arxiv"], 5, 2022)
            self.assertEqual(treffer, [])
        finally:
            suche._get = orig

    def test_doaj_woerter_mit_und(self):
        self.assertIn("taxonomy%20AND%20teaching", suche.doaj_url("taxonomy teaching", 3, None))
        self.assertIn("a%20OR%20b", suche.doaj_url("a OR b", 3, None))

    def test_core_ohne_jahr_in_anfrage(self):
        self.assertNotIn("yearPublished", suche.core_url("x", 3, 2010))

    def test_wiederholung_bei_429(self):
        import io
        import urllib.error
        aufrufe = []

        class Ok:
            def read(self): return b"ok"
            def __enter__(self): return self
            def __exit__(self, *a): return False

        def urlopen(req, timeout=0):
            aufrufe.append(1)
            if len(aufrufe) == 1:
                raise urllib.error.HTTPError("u", 429, "x", {"Retry-After": "0"}, io.BytesIO())
            return Ok()
        orig = suche.urllib.request.urlopen
        suche.urllib.request.urlopen = urlopen
        try:
            self.assertEqual(suche._get("https://example.org"), "ok")
            self.assertEqual(len(aufrufe), 2)
        finally:
            suche.urllib.request.urlopen = orig

    def test_standard_unveraendert(self):
        self.assertEqual(suche.STANDARD, "openalex,crossref,dnb")


if __name__ == "__main__":
    unittest.main()
