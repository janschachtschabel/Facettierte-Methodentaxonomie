import unittest

import block_m as B


class BlockM(unittest.TestCase):
    def test_nimmt_nur_faelle_mit_lesung_und_laesst_keine_angabe_weg(self):
        faelle = [{'fall': 'a', 'm': {'zielart': ['konzepte']}, 'kette': 'x', 'ok': {'x'}}, {'fall': 'b', 'm': {}, 'kette': 'x', 'ok': {'x'}}]
        neu = B.dazu(faelle, {'a': {'m': {'interaktion': ['allein', 2], 'regelung': ['keine-angabe', 0], 'ausdruck': None}}})
        self.assertEqual([d['m'] for d in neu], [{'zielart': ['konzepte'], 'interaktion': ['allein']}])
        self.assertEqual(faelle[0]['m'], {'zielart': ['konzepte']})  # Vorlage bleibt


if __name__ == '__main__':
    unittest.main()
