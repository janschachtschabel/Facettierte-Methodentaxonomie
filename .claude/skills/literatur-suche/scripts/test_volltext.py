"""Offline-Tests für volltext.py (ohne Netz): python -m unittest test_volltext.py"""
import json
import os
import pathlib
import tempfile
import unittest

import volltext as v

UNPAYWALL = {"title": "T", "is_oa": True, "oa_status": "green", "oa_locations": [
    {"url_for_pdf": "https://repo.example.edu/1.pdf", "url_for_landing_page": "https://repo.example.edu/1",
     "license": "cc-by", "version": "acceptedVersion", "host_type": "repository"},
    {"url_for_pdf": "https://sci-hub.se/10.1/x", "version": "publishedVersion", "host_type": "repository"},
    {"url_for_pdf": "https://pub.example.com/1.pdf", "license": "cc-by", "version": "publishedVersion",
     "host_type": "publisher"}]}

OPENALEX = {"title": "T", "open_access": {"is_oa": True, "oa_status": "green"}, "locations": [
    {"is_oa": False, "pdf_url": "https://closed.example.com/x.pdf"},
    {"is_oa": True, "pdf_url": "https://repo.example.edu/1.pdf", "license": "cc-by", "version": "acceptedVersion",
     "source": {"type": "repository"}}]}


class Sperre(unittest.TestCase):
    def test_schattenbibliotheken_gesperrt(self):
        for u in ("https://sci-hub.se/x", "http://www.sci-hub.ru/x", "https://libgen.rs/x", "https://library.lol/x",
                  "https://annas-archive.org/md5/x", "https://z-library.sk/", "https://sci-net.xyz/x",
                  "https://SCI-HUB.ST/x", "not a url"):
            self.assertTrue(v.gesperrt(u), u)

    def test_legale_dienste_frei(self):
        for u in ("https://api.unpaywall.org/v2/x", "https://arxiv.org/pdf/1", "https://core.ac.uk/download/1.pdf",
                  "https://files.eric.ed.gov/fulltext/ED1.pdf", "https://www.pedocs.de/volltexte/1.pdf"):
            self.assertFalse(v.gesperrt(u), u)

    def test_get_json_verweigert_gesperrte_adresse(self):
        with self.assertRaises(PermissionError):
            v._get_json("https://sci-hub.se/api")

    def test_deny_regeln_in_settings(self):
        wurzel = pathlib.Path(__file__).resolve().parents[4]
        regeln = json.loads((wurzel / ".claude" / "settings.json").read_text(encoding="utf-8"))["permissions"]["deny"]
        for g in ("sci-hub", "scihub", "sci-net", "libgen", "library.lol", "annas-archive", "z-lib", "z-library"):
            self.assertIn(f"Bash(*{g}*)", regeln)
        self.assertIn("WebFetch(domain:sci-hub.*)", regeln)
        self.assertIn("WebFetch(domain:*.sci-hub.*)", regeln)
        self.assertIn("Bash(*paper-search-mcp*)", regeln)


class Auswertung(unittest.TestCase):
    def test_unpaywall(self):
        info, orte = v.parse_unpaywall(UNPAYWALL)
        self.assertEqual(info["oa_status"], "green")
        self.assertEqual(sum(o["art"] == "pdf" for o in orte), 3)

    def test_openalex_nur_offene_orte(self):
        _, orte = v.parse_openalex(OPENALEX)
        self.assertEqual([o["url"] for o in orte], ["https://repo.example.edu/1.pdf"])

    def test_s2_mit_arxiv(self):
        _, orte = v.parse_s2({"openAccessPdf": {"url": "https://x.org/a.pdf", "status": "GREEN"},
                              "externalIds": {"ArXiv": "2101.1"}})
        self.assertEqual([o["quelle"] for o in orte], ["semanticscholar", "arxiv"])

    def test_doi_normal_und_arxiv(self):
        self.assertEqual(v.doi_normal("https://doi.org/10.48550/arXiv.2101.1"), "10.48550/arXiv.2101.1")
        self.assertEqual(v.arxiv_aus_doi("10.48550/arXiv.2101.1")[0]["url"], "https://arxiv.org/pdf/2101.1")

    def test_fundorte_filtert_sortiert_und_entdoppelt(self):
        antworten = {"api.unpaywall.org": UNPAYWALL, "api.openalex.org": OPENALEX,
                     "api.semanticscholar.org": {"title": "T"}}
        orig = v._get_json
        v._get_json = lambda url, headers=None: antworten[url.split("/")[2]]
        os.environ["LITERATUR_MAILTO"] = "test@example.org"
        try:
            e = v.fundorte("doi:10.1/x")
        finally:
            v._get_json = orig
            del os.environ["LITERATUR_MAILTO"]
        urls = [o["url"] for o in e["orte"]]
        self.assertNotIn("https://sci-hub.se/10.1/x", urls)
        # Hochschulrepositorium (.edu) gilt als bekannt und kommt vor dem Verlag, der Verlag vor Unbekanntem
        self.assertEqual(urls[:2], ["https://repo.example.edu/1.pdf", "https://pub.example.com/1.pdf"])
        self.assertEqual(urls.count("https://repo.example.edu/1.pdf"), 1)
        self.assertEqual(e["info"]["doi"], "10.1/x")

    def test_ohne_mail_unpaywall_uebersprungen(self):
        os.environ.pop("LITERATUR_MAILTO", None)
        orig = v._get_json
        v._get_json = lambda url, headers=None: {}
        try:
            e = v.fundorte("10.1/x")
        finally:
            v._get_json = orig
        self.assertIn("uebersprungen", e["protokoll"][0])
        self.assertIn("Keine legale freie Fassung", v.markdown(e, None))


class Reihenfolge(unittest.TestCase):
    def test_bekannte_hosts_vor_unbekannten(self):
        antworten = {"api.openalex.org": {"title": "T", "open_access": {"is_oa": True}, "locations": [
            {"is_oa": True, "pdf_url": "https://langtaosha.org.cn/x/download/10/108", "version": "publishedVersion",
             "source": {"type": "repository"}},
            {"is_oa": True, "pdf_url": "https://arxiv.org/pdf/1706.03762", "version": "submittedVersion",
             "source": {"type": "repository"}}]},
            "api.semanticscholar.org": {}}
        orig = v._get_json
        v._get_json = lambda url, headers=None: antworten[url.split("/")[2]]
        try:
            e = v.fundorte("10.1/y")
        finally:
            v._get_json = orig
        self.assertEqual(e["orte"][0]["url"], "https://arxiv.org/pdf/1706.03762")


class Laden(unittest.TestCase):
    def test_ist_pdf(self):
        self.assertTrue(v.ist_pdf(b"%PDF-1.7\n...\n%%EOF\n"))
        self.assertFalse(v.ist_pdf(b"<html>Login</html>"))

    def test_dateiname(self):
        self.assertEqual(v.dateiname("10.1080/02671522.2019.1601756"), "10.1080_02671522.2019.1601756.pdf")

    def test_laden_verwirft_html_und_schreibt_nichts(self):
        class Antwort:
            def __init__(self, url, daten): self.url, self.daten = url, daten
            def geturl(self): return self.url
            def read(self, n): return self.daten
            def __enter__(self): return self
            def __exit__(self, *a): return False
        orig = v.urllib.request.urlopen
        v.urllib.request.urlopen = lambda req, timeout=0: Antwort("https://sci-hub.se/umgeleitet", b"%PDF-1\n%%EOF")
        try:
            with tempfile.TemporaryDirectory() as d:
                e = {"info": {"doi": "10.1/x"}, "orte": [v._ort("unpaywall", "https://repo.example.edu/1.pdf", "pdf")]}
                r = v.laden(e, d)
                self.assertIsNone(r["geladen"])
                self.assertIn("gesperrte", r["versuche"][0]["fehler"])
                self.assertEqual(os.listdir(d), [])
        finally:
            v.urllib.request.urlopen = orig


if __name__ == "__main__":
    unittest.main()
