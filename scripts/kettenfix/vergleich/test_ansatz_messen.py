import json
import os
import tempfile
import unittest

from ansatz_messen import ansatzfaelle, kettenfaelle, stimmt, treffer_unter, uebereinstimmung

KETTENFALL = {'fall': 'x-1', 'm': {'zielart': ['konzepte'], 'ansatz': ['forschend']}, 'kette': 'experiment', 'ok': {'experiment', 'fuenf-e'}}


class AnsatzMessen(unittest.TestCase):
    def lesung(self):
        return {'x-1': {'fall': 'x-1', 'm': {'erster': ['forschend', 2], 'zweiter': ['entdeckend', 1]}}}

    def test_der_ansatz_wird_ziel_und_die_kette_ein_merkmal(self):
        d, = ansatzfaelle([KETTENFALL, {**KETTENFALL, 'fall': 'x-2'}], self.lesung())
        self.assertEqual((d['fall'], d['kette'], d['ok']), ('x-1', 'forschend', {'forschend', 'entdeckend'}))
        self.assertEqual(d['m'], {'zielart': ['konzepte'], 'ansatz': ['forschend'], 'ablaufkette': ['experiment']})
        self.assertNotIn('ablaufkette', KETTENFALL['m'])

    def test_fuer_die_kette_wird_die_familie_ein_merkmal_keiner_zaehlt_nicht(self):
        d, = kettenfaelle([KETTENFALL], self.lesung())
        self.assertEqual((d['kette'], d['m']['familie']), ('experiment', ['forschend', 'entdeckend']))
        d, = kettenfaelle([KETTENFALL], {'x-1': {'m': {'erster': ['keiner', 1]}}})
        self.assertNotIn('familie', d['m'])

    def test_treffer_unter_den_ersten(self):
        p = {'a': .5, 'b': .3, 'c': .2}
        self.assertEqual([treffer_unter(p, {'c'}, k) for k in (1, 2, 3)], [0.0, 0.0, 1.0])

    def test_uebereinstimmung_zweier_lesungen(self):
        a = {'1': {'m': {'erster': ['x', 1], 'zweiter': ['y', 1]}}, '2': {'m': {'erster': ['x', 1]}}}
        b = {'1': {'m': {'erster': ['y', 1]}}, '2': {'m': {'erster': ['x', 2]}}, '3': {'m': {'erster': ['z', 1]}}}
        self.assertEqual(uebereinstimmung(a, b), {'faelle': 2, 'gleich': 50.0, 'passend': 100.0})

    def test_ansatzfeld_stimmt_ueber_listen(self):
        self.assertEqual(stimmt([], []), (1.0, 1.0))
        self.assertEqual(stimmt(['a', 'b'], ['b']), (0.0, 1.0))
        self.assertEqual(stimmt(['a'], []), (0.0, 0.0))


if __name__ == '__main__':
    unittest.main()
