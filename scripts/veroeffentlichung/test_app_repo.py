"""Tests für app_repo.py. Aufruf: python3 -m unittest discover -s scripts/veroeffentlichung"""
import pathlib
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import app_repo as a  # noqa: E402


class Auswahl(unittest.TestCase):
    def test_praefix_und_weglassen(self):
        aus = {"aufnehmen": ["apps/", "LICENSE"], "weglassen": ["apps/geheim/"]}
        self.assertEqual(
            a.auswaehlen(["apps/x.ts", "apps/geheim/y.ts", "LICENSE", "LICENSE-CONTENT.md", "docs/z.md"], aus),
            ["apps/x.ts", "LICENSE"],
        )


class Pruefung(unittest.TestCase):
    def befunde(self, inhalt: str) -> list[str]:
        with tempfile.TemporaryDirectory() as d:
            (pathlib.Path(d) / "datei.md").write_text(inhalt, encoding="utf-8")
            return a.pruefen(pathlib.Path(d))

    def test_findet_schluessel_kontakt_pfad_lizenz(self):
        self.assertTrue(self.befunde("key = sk-ant-" + "a" * 30))
        self.assertTrue(self.befunde(a.KONTAKT[0] + "ße 1"))
        self.assertTrue(self.befunde("C:\\Users\\jan\\github"))
        self.assertTrue(self.befunde("Lizenz: CC BY-NC 4.0"))

    def test_sauberer_text_ohne_befund(self):
        self.assertEqual(self.befunde("Apache-2.0 und CC BY 4.0, https://szenariobaukasten.de/"), [])


class Gesamtlauf(unittest.TestCase):
    def test_nur_versionierte_dateien_und_adresse_ersetzt(self):
        with tempfile.TemporaryDirectory() as d:
            repo, ziel = pathlib.Path(d) / "repo", pathlib.Path(d) / "ziel"
            (repo / "apps").mkdir(parents=True)
            (repo / "apps" / "a.md").write_text("https://github.com/janschachtschabel/Facettierte-Methodentaxonomie", encoding="utf-8")
            (repo / "apps" / "lokal.env").write_text("nicht versioniert", encoding="utf-8")
            subprocess.run(["git", "init", "-q", str(repo)], check=True)
            subprocess.run(["git", "-C", str(repo), "add", "apps/a.md"], check=True)
            (ziel / ".git").mkdir(parents=True)
            (ziel / "alt.txt").write_text("weg", encoding="utf-8")
            aus = {"aufnehmen": ["apps/"], "ersetzen": [], "alte_adresse": "github.com/janschachtschabel/Facettierte-Methodentaxonomie",
                   "neue_adresse": "github.com/janschachtschabel/Szenariobaukasten"}
            e = a.erzeugen(repo, ziel, aus)
            self.assertEqual(e["dateien"], 1)
            self.assertEqual(e["adresse_ersetzt"], 1)
            self.assertIn("Szenariobaukasten", (ziel / "apps" / "a.md").read_text(encoding="utf-8"))
            self.assertFalse((ziel / "apps" / "lokal.env").exists())
            self.assertFalse((ziel / "alt.txt").exists())
            self.assertTrue((ziel / ".git").is_dir())


if __name__ == "__main__":
    unittest.main()
