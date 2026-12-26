import importlib.util
import unittest

import voller_satz as V

FELDER = ['a', 'rauschen']


def faelle(n):
    """Die Kette folgt allein aus a; rauschen sagt nichts."""
    return [{'fall': f'f{i}', 'm': {'a': [str(i % 3)], 'rauschen': [str(i * 7 % 5)]}, 'kette': f'k{i % 3}', 'ok': {f'k{i % 3}'}} for i in range(n)]


@unittest.skipUnless(importlib.util.find_spec('sklearn'), 'braucht scikit-learn')
class VollerSatz(unittest.TestCase):
    def test_kreuz_ordnet_jede_vorhersage_ihrem_fall_zu(self):
        d = faelle(90)
        d[4]['ok'] = {'nie'}
        r = V.kreuz(d, FELDER, 1.0)
        self.assertEqual([i for i, x in enumerate(r) if x[1] < 1], [4])

    def test_lauf_waehlt_ohne_den_bestaetigungsteil(self):
        d = faelle(120)
        pruef = [x for x in d if V.bestaetigung(x['fall'])]
        c, b, k = V.lauf(d, FELDER)
        self.assertEqual((len(b), len(k)), (len(pruef), len(d)))
        # Andere Ketten im Bestätigungsteil ändern die Wahl der Schrumpfung nicht.
        for x in pruef:
            x['kette'], x['ok'] = 'k0', {'k0'}
        self.assertEqual(V.lauf(d, FELDER)[0], c)


if __name__ == '__main__':
    unittest.main()
