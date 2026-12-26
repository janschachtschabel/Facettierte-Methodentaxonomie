import importlib.util
import math
import random
import unittest

import parameter_messen as M

SKLEARN = importlib.util.find_spec('sklearn') is not None


def fall(i, a, b, kette, zweite=''):
    return {'fall': f'x-{i}', 'm': {'zielart': [a], 'neu': [b] if b else []}, 'kette': kette, 'ok': {kette, zweite} - {''}}


class Merkmale(unittest.TestCase):
    def test_nur_gewaehlte_merkmale_und_listen(self):
        d = {'m': {'zielart': ['fakten'], 'ansatz': ['offen', 'kreativ'], 'input': ['kurz']}}
        self.assertEqual(set(M.zeile(d, ['zielart', 'ansatz'])), {'zielart=fakten', 'ansatz=offen', 'ansatz=kreativ'})

    def test_paar_nur_wenn_beide_genannt(self):
        d = {'m': {'zielart': ['fakten'], 'input': ['kurz']}}
        self.assertIn('zielart×input=fakten|kurz', M.zeile(d, [('zielart', 'input')]))
        self.assertEqual(M.zeile(d, [('zielart', 'transfer')]), {'zielart=fakten': 1.0})

    def test_bereich_schliesst_mittel_ein(self):
        m, u, o = M.bereich([0.0, 1.0] * 200)
        self.assertTrue(u < m < o and abs(m - 0.5) < 1e-9)

    def test_p_einseitig(self):
        self.assertLess(M.p_einseitig([1.0, 0.9, 1.1] * 30), 0.001)
        self.assertGreater(M.p_einseitig([-1.0, -0.9, -1.1] * 30), 0.999)
        self.assertEqual(M.p_einseitig([0.0] * 10), 1.0)


@unittest.skipUnless(SKLEARN, 'braucht scikit-learn')
class Modell(unittest.TestCase):
    def setUp(self):
        z = random.Random(1)
        self.faelle = []
        for i in range(300):
            b = z.choice('uv')
            self.faelle.append(fall(i, z.choice('pq'), b, 'k1' if b == 'u' else 'k2'))

    def test_nuetzliches_merkmal_senkt_den_verlust(self):
        ohne, mit = M.kreuz(self.faelle, ['zielart'], 1), M.kreuz(self.faelle, ['zielart', 'neu'], 1)
        self.assertGreater(sum(m[0] - o[0] for m, o in zip(mit, ohne)) / 300, 0.4)
        self.assertGreater(sum(m[1] for m in mit) / 300, 0.95)

    def test_merkmal_ohne_jede_angabe_ergibt_haeufigkeiten(self):
        p = M.verteilung(self.faelle, self.faelle[:1], ['nie-gelesen'])[0]
        self.assertAlmostEqual(sum(p.values()), 1)

    def test_unbekannte_kette_bleibt_endlich(self):
        r = M.pruefe(self.faelle, [fall(999, 'p', 'u', 'nie-gesehen')], ['zielart'])
        self.assertTrue(math.isfinite(r[0][0]))
        self.assertEqual(r[0][1], 0.0)


if __name__ == '__main__':
    unittest.main()
