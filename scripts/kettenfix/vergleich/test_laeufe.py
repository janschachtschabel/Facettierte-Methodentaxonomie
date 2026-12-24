import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from laeufe import KANDIDATEN, befehl, offen, variante  # noqa: E402


class Laeufe(unittest.TestCase):
    def test_befehl_deutscher_bert(self):
        b = befehl('gbert-large', 7, 'd.jsonl', 't.jsonl')
        self.assertEqual(b[2:6], ['v5-gbert-large-s7', 'deepset/gbert-large', '', 't.jsonl'])
        self.assertIn('--tokenizer=bert', b)
        self.assertIn('--seed=7', b)
        self.assertIn('--daten=d.jsonl', b)
        self.assertTrue(any(a.startswith('--zwischenstand=') for a in b))

    def test_zeitprobe_ohne_zwischenstand(self):
        b = befehl('gelectra-large', 42, 'd', 't', probe=5)
        self.assertIn('--schritte=5', b)
        self.assertIn('--architektur=electra', b)
        self.assertFalse(any(a.startswith('--zwischenstand=') for a in b))

    def test_moz_bekommt_sein_praefix(self):
        self.assertEqual(befehl('moz-de-en', 42, 'd', 't')[4], 'query: ')

    def test_fertige_laeufe_werden_uebersprungen(self):
        with tempfile.TemporaryDirectory() as o:
            with open(os.path.join(o, f'metriken-{variante("gbert-base", 42)}.json'), 'w'):
                pass
            self.assertEqual(offen(['gbert-base', 'gbert-large'], [42, 7], o),
                             [('gbert-large', 42), ('gbert-base', 7), ('gbert-large', 7)])

    def test_zusatz_trennt_datensaetze(self):
        self.assertEqual(befehl('gbert-base', 42, 'd', 't', zusatz='alt')[2], 'v5-gbert-base-alt-s42')

    def test_unbekannter_kandidat(self):
        with self.assertRaisesRegex(ValueError, 'bert-xxl'):
            offen(['bert-xxl'], [42], '.')

    def test_alle_kandidaten_haben_eine_offene_lizenz(self):
        self.assertEqual({k['lizenz'] for k in KANDIDATEN.values()}, {'MIT'})


if __name__ == '__main__':
    unittest.main()
