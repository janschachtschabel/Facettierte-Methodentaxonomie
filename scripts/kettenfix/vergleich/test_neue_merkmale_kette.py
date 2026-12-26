import importlib.util
import unittest

import neue_merkmale_kette as N


class Zeilen(unittest.TestCase):
    def test_neue_angaben_kommen_zu_den_bekannten(self):
        faelle = [{'fall': 'a', 'm': {'zielart': ['konzepte']}, 'kette': 'x', 'ok': {'x'}}, {'fall': 'b', 'm': {}, 'kette': 'y', 'ok': {'y'}}]
        neu = {'a': {'material': [['text', 'bild'], 2], 'anlass': ['fachinhalt', 1]}}
        o = N.ergaenze(faelle, neu)
        self.assertEqual([d['fall'] for d in o], ['a'])
        self.assertEqual(o[0]['m'], {'zielart': ['konzepte'], 'material': ['text', 'bild'], 'anlass': ['fachinhalt']})
        self.assertEqual(faelle[0]['m'], {'zielart': ['konzepte']})

    def test_neue_ersetzen_gleichnamige_alte(self):
        o = N.ergaenze([{'fall': 'a', 'm': {'praxis': ['alt'], 'zielart': ['z']}, 'kette': 'x', 'ok': {'x'}}], {'a': {}}, ['praxis'])
        self.assertEqual(o[0]['m'], {'zielart': ['z']})

    @unittest.skipUnless(importlib.util.find_spec('sklearn'), 'braucht scikit-learn')
    def test_lernfaelle_beider_leser_zaehlen(self):
        zeilen = N.lernzeilen([({'n=1': 1.0}, 'x')], [({'n=2': 1.0}, 'y')])
        self.assertEqual(zeilen, [({'n=1': 1.0}, 'x'), ({'n=2': 1.0}, 'y')])


if __name__ == '__main__':
    unittest.main()
