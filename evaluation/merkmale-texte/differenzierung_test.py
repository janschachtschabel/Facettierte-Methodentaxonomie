import collections
import json
import os
import unittest

from differenzierung import ARTEN, vorgaben

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'D1-erlaubt.json'), encoding='utf8') as f:
    BLOCK = json.load(f)
BASIS = [f'u-{i}' for i in range(1600)]


class Vorgaben(unittest.TestCase):
    def setUp(self):
        self.v = vorgaben(BLOCK, BASIS, 'BD')

    def test_je_basistext_eine_vorgabe_mit_eigener_kennung(self):
        self.assertEqual([v['basis'] for v in self.v], BASIS)
        self.assertEqual((self.v[0]['fall'], len({v['fall'] for v in self.v})), ('BD-0001', 1600))

    def test_wiederholbar(self):
        self.assertEqual(vorgaben(BLOCK, BASIS, 'BD'), self.v)

    def test_anteile_der_arten(self):
        z = collections.Counter(v['art'] for v in self.v)
        for art, anteil in ARTEN.items():
            self.assertAlmostEqual(z[art] / 1600, anteil, delta=.01)

    def test_jeder_wert_kommt_oft_genug_vor(self):
        z = collections.Counter((m, w) for v in self.v for m, ws in v['werte'].items() for w in ws)
        for m in BLOCK:
            for w in m['werte']:
                self.assertGreaterEqual(z[m['id'], w], 60, (m['id'], w))

    def test_nur_ein_wert_wo_nur_einer_erlaubt_ist(self):
        einer = {m['id'] for m in BLOCK if m['werteJeText'] != 'n'}
        self.assertTrue(all(len(ws) == 1 for v in self.v for m, ws in v['werte'].items() if m in einer))

    def test_kein_widerspruch(self):
        for v in self.v:
            w = v['werte']
            if v['art'] == 'einheitlich':
                self.assertNotIn('unterschied', w)
                self.assertLessEqual(set(w.get('differenzierungsart', ['nichts'])), {'nichts'})
            if v['art'] == 'genannt':
                self.assertFalse({'nichts', 'entfaellt', 'aehnlich'} & {x for ws in w.values() for x in ws})
                self.assertIn(len(w), (1, 2, 3))
            if v['art'] in ('nur-thema', 'ganze-klasse'):
                self.assertEqual(list(w), ['unterschied'])

    def test_die_haelfte_ist_kurz(self):
        z = collections.Counter(v['form'] for v in self.v)
        self.assertEqual(set(z), {'kurz', 'normal'})
        self.assertAlmostEqual(z['kurz'] / 1600, .5, delta=.05)

    def test_bedeutungen_stehen_dabei(self):
        v = next(v for v in self.v if v['art'] == 'genannt')
        m, (w, *_) = next(iter(v['werte'].items()))
        b = next(b for b in BLOCK if b['id'] == m)
        self.assertTrue(v['sagen'][0].startswith(f'{b["frage"]} {b["werte"][w]}'))


if __name__ == '__main__':
    unittest.main()
