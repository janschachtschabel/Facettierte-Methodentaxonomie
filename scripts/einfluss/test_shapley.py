import unittest

import numpy as np

import shapley as s


class Shapley(unittest.TestCase):
    def test_unabhaengige_beitraege_kommen_unveraendert_heraus(self):
        b = np.array([0.1, 0.3, 0.0])
        v = np.array([sum(b[i] for i in range(3) if m >> i & 1) for m in range(8)])
        np.testing.assert_allclose(s.shapley(v), b)

    def test_doppelte_merkmale_teilen_sich_den_beitrag(self):
        v = np.array([0, 0.4, 0.4, 0.4])
        np.testing.assert_allclose(s.shapley(v), [0.2, 0.2])
        np.testing.assert_allclose(s.kennzahlen(v)['zuletzt'], [0, 0])

    def test_summe_ist_der_gesamtanteil(self):
        v = np.concatenate([[0], np.random.default_rng(1).random(31)])
        self.assertAlmostEqual(s.shapley(v).sum(), v[-1])

    def test_gezogene_reihenfolgen_treffen_die_exakte_rechnung(self):
        v = np.concatenate([[0], np.sort(np.random.default_rng(1).random(31))])
        wert = lambda wahl: v[sum(1 << i for i in wahl)]
        gezogen, fehler = s.shapley_gezogen(wert, 5, 4000, 7)
        self.assertAlmostEqual(gezogen.sum(), v[-1])
        self.assertTrue((abs(gezogen - s.shapley(v)) < 4 * fehler + 1e-9).all())

    def test_umkehrung_gleicht_paarweise_ueberlappung_ganz_aus(self):
        wert = lambda wahl: 0.4 if wahl else 0.0
        np.testing.assert_allclose(s.shapley_gezogen(wert, 2, 2, 1)[0], [0.2, 0.2])


class Anteil(unittest.TestCase):
    def setUp(self):
        z = np.random.default_rng(3)
        self.a, self.b, self.r = z.integers(0, 3, 4000), z.integers(0, 2, 4000), z.integers(0, 4, 4000)
        y = np.where(z.random(4000) < 0.8, self.a, self.b)
        teile = [s.einheitsspalten([str(x) for x in w])[0] for w in (self.a, self.b, self.r)]
        self.X, self.Y = np.hstack(teile), s.einheitsspalten([str(x) for x in y])[0]
        self.gruppen = [range(0, 3), range(3, 5), range(5, 9)]

    def rechne(self):
        lern, mess = s.produkte(self.X[:2000], self.Y[:2000]), s.produkte(self.X[2000:], self.Y[2000:])
        return s.alle_anteile([(lern, mess)], self.gruppen)

    def test_gram_rechnung_gleicht_direkter_rechnung(self):
        X = np.hstack([self.X, np.ones((4000, 1))])
        A = X[:2000].T @ X[:2000] + np.diag([5.0] * 9 + [1e-9])
        rest = self.Y[2000:] - X[2000:] @ np.linalg.solve(A, X[:2000].T @ self.Y[:2000])
        null = self.Y[2000:] - self.Y[:2000].mean(0)
        self.assertAlmostEqual(self.rechne()[-1], 1 - (rest ** 2).sum() / (null ** 2).sum(), places=6)

    def test_starkes_schwaches_und_leeres_merkmal(self):
        a, b, r = s.shapley(self.rechne())
        self.assertGreater(a, 0.4)
        self.assertGreater(b, 0.005)
        self.assertLess(abs(r), 0.005)

    def test_gewichte_wirken_wie_mehrfache_faelle(self):
        g = np.random.default_rng(5).integers(0, 3, 50).astype(np.float32)
        voll = np.repeat(np.arange(50), g.astype(int))
        for x, y in zip(s.produkte(self.X[:50], self.Y[:50], g), s.produkte(self.X[voll], self.Y[voll])):
            np.testing.assert_allclose(x, y)

    def test_fehlender_wert_hat_keine_spalte(self):
        m, namen = s.einheitsspalten(['a', None, 'b'])
        self.assertEqual((namen, m.sum(1).tolist()), (['a', 'b'], [1, 0, 1]))

    def test_mehrere_werte_je_fall(self):
        m, namen = s.einheitsspalten([['a', 'b'], None, ['b']])
        self.assertEqual((namen, m.tolist()), (['a', 'b'], [[1, 1], [0, 0], [0, 1]]))


if __name__ == '__main__':
    unittest.main()
