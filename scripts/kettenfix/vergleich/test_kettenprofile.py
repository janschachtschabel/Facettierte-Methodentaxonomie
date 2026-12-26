import unittest

import kettenprofile as K

PROFILE = {'experiment': {'hauptarbeitsform': [['experimentieren'], ['trainieren'], 3]}, 'prozedur': {'hauptarbeitsform': [['ueben-anwenden'], [], 1]}}


class Profile(unittest.TestCase):
    def test_typisch_dafuer_unpassend_dagegen(self):
        self.assertEqual(K.punkte(PROFILE, {'m': {'hauptarbeitsform': ['experimentieren']}}, ['hauptarbeitsform']), {'experiment': 3.0, 'prozedur': 0.0})
        self.assertEqual(K.punkte(PROFILE, {'m': {'hauptarbeitsform': ['trainieren']}}, ['hauptarbeitsform'])['experiment'], -3.0)

    def test_nur_gewaehlte_felder(self):
        self.assertEqual(set(K.punkte(PROFILE, {'m': {'hauptarbeitsform': ['experimentieren']}}, ['zielart']).values()), {0.0})

    def test_mischen_verschiebt_zur_profilkette(self):
        p = K.mische({'experiment': 0.4, 'prozedur': 0.6}, {'experiment': 3.0, 'prozedur': 0.0}, 0.5)
        self.assertGreater(p['experiment'], p['prozedur'])
        self.assertAlmostEqual(sum(p.values()), 1)
        self.assertEqual(K.mische({'a': 0.4, 'b': 0.6}, {'a': 3.0, 'b': 0.0}, 0), {'a': 0.4, 'b': 0.6})

    def test_zwei_durchgaenge_gemittelt(self):
        self.assertEqual(K.vereint([{'a': {'x': [['u'], [], 2]}}, {'a': {'x': [['u', 'v'], [], 2]}}], {'m': {'x': ['v']}}, ['x']), {'a': 1.0})


if __name__ == '__main__':
    unittest.main()
