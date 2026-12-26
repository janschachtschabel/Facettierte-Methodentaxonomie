import unittest

from zwei_leser import halb, sonnet_ansatz, vorhersage


class Halb(unittest.TestCase):
    def test_beide_zaehlen_zur_haelfte(self):
        self.assertEqual(halb({'x': [('a', 1)]}, {'x': [('b', .8), ('a', .2)]}), {'x': [('a', .5), ('b', .4), ('a', .1)]})

    def test_fehlt_ein_merkmal_zaehlt_die_andere_lesung_ganz(self):
        self.assertEqual(halb({}, {'x': [('b', .8)]}), {'x': [('b', .8)]})


class Ansatz(unittest.TestCase):
    def test_vorhersage_nimmt_den_ansatz_mit_und_laesst_keine_angabe_weg(self):
        v = {k: {'top3': [['a', 1.0]]} for k in ('zielart', 'ansatz')}
        v['ansatz']['top3'] = [['forschend', .4], ['keine-angabe', .3]]
        self.assertEqual(vorhersage(v, ['zielart', 'ansatz']), {'zielart': [['a', 1.0]], 'ansatz': [['forschend', .4]]})

    def test_vorhersage_mit_allen_wahrscheinlichkeiten_ab_einem_prozent(self):
        self.assertEqual(vorhersage({'ansatz': {'werte': [], 'p': {'offen': .2, 'uebung': .004}}}, ['ansatz']), {'ansatz': [('offen', .2)]})

    def test_sonnet_ansatz(self):
        self.assertEqual(sonnet_ansatz({'m': {'ansatz': [['forschend', 'offen'], 2]}}), {'ansatz': [('forschend', 1), ('offen', 1)]})
        self.assertEqual(sonnet_ansatz({'m': {'ansatz': None}}), {'ansatz': []})


if __name__ == '__main__':
    unittest.main()
