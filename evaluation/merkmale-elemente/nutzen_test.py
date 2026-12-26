import unittest
import numpy as np
from nutzen import ohne, passung, lerne, rang_treffer


class Nutzen(unittest.TestCase):
    def test_passung(self):
        # (Übereinstimmung, Widerspruch)
        self.assertEqual(passung(['a'], ['a', '+b']), (1, 0))
        self.assertEqual(passung(['b'], ['a', '+b']), (.5, 0))
        self.assertEqual(passung(['c'], ['a', '+b']), (0, 1))
        self.assertEqual(passung(['c'], ['+a', '-c']), (0, 1))
        self.assertEqual(passung(['c'], ['+a']), (0, 0))
        self.assertEqual(passung(['a', 'c'], ['a']), (1, 0))
        self.assertEqual(passung([], ['a']), (0, 0))
        self.assertEqual(passung(['a'], []), (0, 0))

    def test_lerne_findet_das_hilfreiche_merkmal(self):
        r = np.random.default_rng(0)
        X = r.integers(0, 2, (300, 5, 2)).astype(float)      # Fall, Element, Merkmal
        Y = np.zeros((300, 5))
        Y[np.arange(300), (X[:, :, 0] * 9 + r.random((300, 5))).argmax(1)] = 1
        w = lerne(X, Y, np.zeros(5), 1.)
        self.assertGreater(w[0], 5 * abs(w[1]))

    def test_ohne_ist_nah_am_neu_gelernten(self):
        r = np.random.default_rng(1)
        X = r.integers(0, 2, (400, 6, 4)).astype(float)
        X[:, :, 1] = np.where(r.random((400, 6)) < .8, X[:, :, 0], X[:, :, 1])   # zwei verwandte Merkmale
        Y = np.zeros((400, 6))
        Y[np.arange(400), (X @ [1., 1., .5, 0] + r.gumbel(size=(400, 6))).argmax(1)] = 1
        w, H = lerne(X, Y, np.zeros(6), 1., mit_krumm=True)
        neu = lerne(X[:, :, 1:], Y, np.zeros(6), 1.)
        self.assertLess(abs(ohne(w, np.linalg.inv(H), [0])[1:] - neu).max(), .1)

    def test_gleichstand_zaehlt_gegen_den_vorschlag(self):
        self.assertEqual(rang_treffer(np.array([[1., 1., 0.]]), np.array([[1, 0, 0]]), 1).tolist(), [0])
        self.assertEqual(rang_treffer(np.array([[2., 1., 0.]]), np.array([[1, 0, 1]]), 1).tolist(), [.5])


if __name__ == '__main__':
    unittest.main()
