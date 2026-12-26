import importlib.util
import unittest

import mehrere_leser as M


class Lesungen(unittest.TestCase):
    def test_lesen_beide_zaehlt_jeder_zur_haelfte_sonst_einer_ganz(self):
        gb = {'zielart': {'top3': [['konzepte', 0.6], ['urteilen', 0.2]]}, 'ansatz': {'top3': [['offen', 0.4]]}}
        llm = {'zielart': [['konzepte']], 'verfahren': [['keines']], 'praxis': [['echt']]}
        z = M.gemeinsam(M.aus_geistbert(gb, ['zielart', 'ansatz', 'praxis']), M.aus_llm(llm, ['zielart', 'praxis']))
        self.assertEqual({k: round(v, 3) for k, v in z.items()}, {'zielart=konzepte': 0.8, 'zielart=urteilen': 0.1, 'ansatz=offen': 0.4, 'praxis=echt': 1.0})

    def test_fehlende_und_leere_merkmale_stehen_nicht_in_der_zeile(self):
        self.assertEqual(M.aus_llm({'a': [[]], 'b': None, 'c': [['keine-angabe']], 'd': ['x', 2], 'e': [['x', 'y'], 1]}, 'abcde'), {'d=x': 1.0, 'e=x': 1.0, 'e=y': 1.0})

    def test_nennung_teilt_sich_die_haelfte(self):
        self.assertEqual(M.mit_nennung({'a': 0.6, 'b': 0.4}, ['b', 'c']), {'a': 0.3, 'b': 0.45, 'c': 0.25})
        self.assertEqual(M.mit_nennung({'a': 1.0}, []), {'a': 1.0})

    @unittest.skipUnless(importlib.util.find_spec('sklearn'), 'braucht scikit-learn')
    def test_lueckenfest_gelernt_verkraftet_ein_fehlendes_merkmal(self):
        # b verrät die Kette immer, a in vier von fünf Fällen. Fehlt b, soll a entscheiden.
        lern = [({f'a={(i if i % 5 else i + 1) % 3}': 1.0, f'b={i % 3}': 1.0}, f'k{i % 3}') for i in range(300)]
        p = M.lerne(lern, 1.0, lesbar=['a'])([{'a=1': 1.0}, {'a=0': 1.0, 'b=2': 1.0}])
        ohne = M.lerne(lern, 1.0)([{'a=1': 1.0}])[0]
        self.assertEqual([max(x, key=x.get) for x in p], ['k1', 'k2'])
        self.assertGreater(p[0]['k1'], ohne['k1'])


if __name__ == '__main__':
    unittest.main()
