import random
import unittest

from stoerung import stoere


def faelle(n):
    return [{'fall': str(i), 'm': {'a': [f'a{i}'], 'b': [f'b{i}'], 'c': [f'c{i}']}, 'kette': 'k', 'ok': {'k'}} for i in range(n)]


def anteil(neu, alt):
    return sum(x['m'][k] != y['m'][k] for x, y in zip(neu, alt) for k in 'abc') / (3 * len(alt))


class Stoerung(unittest.TestCase):
    def test_null_laesst_alles_und_das_original_bleibt_heil(self):
        d = faelle(50)
        self.assertEqual([x['m'] for x in stoere(d, ['a', 'b', 'c'], 0, 'einzeln', random.Random(1))], [x['m'] for x in d])
        stoere(d, ['a', 'b', 'c'], 1, 'einzeln', random.Random(1))
        self.assertEqual(d[3]['m']['a'], ['a3'])

    def test_beide_arten_treffen_im_mittel_denselben_anteil(self):
        d = faelle(3000)
        for art in ('einzeln', 'gemeinsam'):
            self.assertAlmostEqual(anteil(stoere(d, ['a', 'b', 'c'], 0.3, art, random.Random(2)), d), 0.3, delta=0.02)

    def test_gemeinsam_kommt_aus_derselben_fremden_stunde(self):
        d = faelle(300)
        for x, y in zip(stoere(d, ['a', 'b', 'c'], 0.5, 'gemeinsam', random.Random(3)), d):
            self.assertLessEqual(len({x['m'][k][0][1:] for k in 'abc' if x['m'][k] != y['m'][k]}), 1)

    def test_der_falsche_wert_ist_wirklich_anders_und_fehlendes_bleibt_fehlend(self):
        d = [{'fall': str(i), 'm': {'a': [str(i % 2)]}, 'kette': 'k', 'ok': {'k'}} for i in range(100)]
        neu = stoere(d, ['a', 'b'], 1, 'einzeln', random.Random(4))
        self.assertTrue(all(x['m']['a'] != y['m']['a'] and 'b' not in x['m'] for x, y in zip(neu, d)))


if __name__ == '__main__':
    unittest.main()
