import unittest
from collections import Counter

from ansatz_knapp import gewicht_lernen, haelftig, naehe


class AnsatzKnapp(unittest.TestCase):
    def test_haeufiger_ansatz_liegt_naeher(self):
        z = {'a': Counter(forschend=9), 'b': Counter(uebend=9)}
        self.assertGreater(naehe(z, 'a', ['forschend']), naehe(z, 'b', ['forschend']))
        self.assertAlmostEqual(naehe(z, 'a', ['forschend', 'uebend']), (naehe(z, 'a', ['forschend']) + naehe(z, 'a', ['uebend'])) / 2)

    def test_gewicht_ist_null_wenn_der_ansatz_nichts_sagt_und_gross_wenn_er_entscheidet(self):
        self.assertEqual(gewicht_lernen([(.5, 1, True), (.5, 1, False), (.5, -1, True), (.5, -1, False)] * 5), 0)
        self.assertGreater(gewicht_lernen([(.5, 1, True), (.5, -1, False)] * 5), 2)

    def test_fehlt_ein_merkmal_in_einer_lesung_zaehlt_die_andere_ganz(self):
        self.assertEqual(haelftig({'x': [('p', 1)]}, {'x': [('q', .8)], 'y': [('r', .6)]}), {'x': [('p', .5), ('q', .4)], 'y': [('r', .6)]})


if __name__ == '__main__':
    unittest.main()
