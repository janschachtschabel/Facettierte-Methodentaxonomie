import importlib.util
import unittest

from einzelbeitrag import beitrag, grundlage


class Grundlage(unittest.TestCase):
    def test_wert_genannt_erschlossen_ohne(self):
        self.assertEqual(grundlage([['forschend'], 2]), 'genannt')
        self.assertEqual(grundlage(['geleitet', 1]), 'erschlossen')
        self.assertEqual(grundlage(['geleitet', 0]), 'erschlossen')
        self.assertEqual(grundlage(None), 'ohne Angabe')
        self.assertEqual(grundlage(['keine-angabe', 2]), 'ohne Angabe')


@unittest.skipUnless(importlib.util.find_spec('sklearn'), 'scikit-learn fehlt')
class Beitrag(unittest.TestCase):
    def test_getrennt_nach_grundlage(self):
        # Der Ansatz bestimmt die Kette, das eine übrige Merkmal (zielart) sagt nichts. Jeder zweite Ansatz ist genannt.
        faelle = [{'fall': f'x-{i}', 'kette': 'ab'[i % 2], 'ok': {'ab'[i % 2]}, 'm': {'zielart': ['k'], 'ansatz': ['uv'[i % 2]]},
                   'grundlage': 'genannt' if i % 4 < 2 else 'erschlossen'} for i in range(80)]
        r = beitrag(faelle, 'ansatz', ['zielart'])
        self.assertEqual(r['alle']['faelle'], 80)
        self.assertEqual(r['genannt']['faelle'], 40)
        self.assertEqual(r['alle']['allein']['passend'], 100)
        self.assertEqual(r['alle']['mit']['passend'], 100)
        self.assertGreater(r['genannt']['zusatz']['log2'][1], 0.3)
        self.assertGreater(r['erschlossen']['zusatz']['log2'][1], 0.3)
        self.assertNotIn('ohne Angabe', r)


if __name__ == '__main__':
    unittest.main()
