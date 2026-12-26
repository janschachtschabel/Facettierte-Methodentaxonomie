import unittest
from abgleich import ABBILDUNG, vergleiche


class Abgleich(unittest.TestCase):
    def test_vergleiche(self):
        werte = {'massiert': 'am-stueck', 'verteilt': 'verteilt'}
        katalog = {'a': {'massiert'}, 'b': {'massiert'}, 'c': {'verteilt'}, 'd': {'massiert'}}
        lesung = {'a': ['am-stueck'], 'b': ['+am-stueck', '+verteilt'], 'c': ['am-stueck'], 'd': []}
        self.assertEqual(vergleiche(katalog, lesung, werte), {'kern': 1, 'moeglich': 1, 'widerspruch': ['c'], 'leer': 1})

    def test_abbildung_nennt_nur_bekannte_werte(self):
        import json
        from auswerten import HIER
        m = {x['id']: x for x in json.loads((HIER / 'katalog.json').read_text())['merkmale']}
        for k, (_, werte) in ABBILDUNG.items():
            for ziel in (werte or {}).values():
                for z in ziel.split():
                    self.assertIn(z, m[k]['werte'], k)


if __name__ == '__main__':
    unittest.main()
