import unittest

from widerspruch import auswerten, widersprueche, ziehe

GOLD = {'a': {'beste': 'x', 'auch_gut': ['y'], 'passt_keine': False}, 'b': {'beste': 'x', 'auch_gut': ['y'], 'passt_keine': False},
        'c': {'beste': '', 'auch_gut': [], 'passt_keine': True}, 'd': {'beste': 'z', 'auch_gut': [], 'passt_keine': False}}
OPUS = {'a': {'kette': 'y'}, 'b': {'kette': 'z'}, 'c': {'kette': 'x'}, 'd': {'kette': 'x'}}


class Widerspruch(unittest.TestCase):
    def test_nur_faelle_in_denen_opus_keine_vertretbare_kette_nennt(self):
        self.assertEqual(widersprueche(GOLD, OPUS), ['b', 'd'])

    def test_ziehung_ist_wiederholbar_und_jede_herkunft_steht_gleich_oft_vorn(self):
        gold = {str(i): {'beste': 'g', 'auch_gut': [], 'passt_keine': False} for i in range(30)}
        opus = {str(i): {'kette': 'o'} for i in range(30)}
        z = ziehe(gold, opus, 10)
        self.assertEqual(z, ziehe(gold, opus, 10))
        self.assertEqual(len({x['fall'] for x in z}), 10)
        self.assertEqual(sum(x['A'] == 'g' for x in z), 5)

    def test_auswertung_ordnet_die_wahl_der_herkunft_zu(self):
        faelle = [{'fall': 'b', 'A': 'z', 'B': 'x'}, {'fall': 'd', 'A': 'z', 'B': 'x'}]
        self.assertEqual(auswerten(faelle, {'b': 'A', 'd': 'gleich'}, GOLD), {'gold': 0, 'opus': 1, 'gleich': 1, 'keine': 0, 'erste': 1, 'n': 2})


if __name__ == '__main__':
    unittest.main()
