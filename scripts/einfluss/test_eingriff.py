import unittest

import eingriff as e


class Eingriff(unittest.TestCase):
    def test_nur_schritte_des_ausgangsplans_zaehlen(self):
        self.assertEqual(e.geaendert({'k1': 'a', 'k2': 'b'}, {'k1': 'a', 'k3': 'c'}), 0.5)
        self.assertEqual(e.geaendert({}, {'k1': 'a'}), 0.0)

    def test_tausch_nimmt_nie_den_eigenen_wert(self):
        d = e.mit_tausch([{'felder': {'x': w}} for w in 'aabbc'] + [{'felder': {'y': 1}}])
        self.assertTrue(all(f['tausch']['x'] != f['felder']['x'] for f in d[:5]))
        self.assertEqual(d[5]['tausch'], {})

    def test_gelesene_merkmale_gehen_vor_parameter_gold(self):
        f = e.felder({'zielart': 'konzepte', 'vorlauf': None}, {'zielart': ['fakten', 'e'], 'zeitMin': [45, 't'], 'text': ['x', 't']})
        self.assertEqual(f, {'zielart': 'konzepte', 'zeitMin': 45})

    def test_andere_kette_zaehlt_als_ganz_anderer_plan(self):
        laeufe = []
        for i in range(20):
            laeufe += [{'fall': i, 'feld': None, 'art': 'start', 'kette': 'a', 'methoden': {'k1': 'm'}},
                       {'fall': i, 'feld': 'x', 'art': 'weg', 'kette': 'b' if i < 5 else 'a', 'methoden': {'k1': 'm'}, 'methodenFest': {'k1': 'm'}}]
        r = e.auswerten(laeufe, {i: {'a'} for i in range(20)})['x']['weg']
        self.assertEqual([r[k]['wert'] for k in ('andere_kette', 'andere_methoden', 'andere_methoden_feste_kette', 'passende_kette_differenz')],
                         [0.25, 0.25, 0.0, -0.25])


if __name__ == '__main__':
    unittest.main()
