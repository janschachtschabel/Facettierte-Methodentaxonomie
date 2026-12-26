import json
import unittest

import parameterlisten as P


class Katalog(unittest.TestCase):
    def test_beide_listen_vollstaendig_abgeglichen(self):
        for liste in ('liste1', 'liste2'):
            self.assertEqual({r for x in P.katalog()['abgleich'] for r in x[liste]}, set(range(1, 51)))

    def test_jeder_kandidat_kommt_im_abgleich_vor(self):
        k = P.katalog()
        self.assertEqual({x['id'] for x in k['kandidaten']}, {x['kandidat'] for x in k['abgleich']} - {None})

    def test_anweisung_nennt_jeden_wert_und_ein_gueltiges_beispiel(self):
        text, erlaubt = P.anweisung('P1')
        for k, werte in erlaubt.items():
            self.assertIn(f'- `{k}`', text)
            for w in werte:
                self.assertIn(f'  - {w}: ', text)
        beispiel = json.loads(text.splitlines()[-1])[0]
        self.assertIsNone(P.pruefe(beispiel, erlaubt))

    def test_pruefe_weist_fremde_werte_ab_und_erlaubt_fehlende(self):
        erlaubt = {'input': ['keiner', 'kurz']}
        self.assertIsNone(P.pruefe({'fall': 'x', 'm': {}}, erlaubt))
        self.assertIsNone(P.pruefe({'fall': 'x', 'm': {'input': ['kurz', 2]}}, erlaubt))
        for m in ({'input': ['lang', 2]}, {'fremd': ['kurz', 2]}, {'input': ['kurz', 0]}, {'input': 'kurz'}):
            self.assertIsNotNone(P.pruefe({'fall': 'x', 'm': m}, erlaubt))

    def test_teilung_ist_fest_und_etwa_ein_drittel(self):
        f = [f'x-{i}' for i in range(3000)]
        n = sum(P.bestaetigung(x) for x in f)
        self.assertTrue(900 < n < 1100)
        self.assertEqual([P.bestaetigung(x) for x in f[:50]], [P.bestaetigung(x) for x in f[:50]])

    def test_benjamini_hochberg(self):
        self.assertEqual(P.bh({'a': 0.001, 'b': 0.04, 'c': 0.9}, 0.1), {'a', 'b'})
        self.assertEqual(P.bh({'a': 0.2, 'b': 0.5}, 0.1), set())

    def test_abgleich_als_tabelle(self):
        t = P.abgleich_tabelle()
        self.assertEqual(len(t.splitlines()), 2 + len(P.katalog()['abgleich']))


class Bestaetigt(unittest.TestCase):
    def test_block_z_fasst_die_acht_bestaetigten_zusammen(self):
        text, erlaubt = P.anweisung('Z')
        self.assertEqual(sorted(erlaubt), sorted(P.BESTAETIGT))
        self.assertIn('- `verfahren`', text)
        self.assertNotIn('anforderungsbereich', text)


if __name__ == '__main__':
    unittest.main()
