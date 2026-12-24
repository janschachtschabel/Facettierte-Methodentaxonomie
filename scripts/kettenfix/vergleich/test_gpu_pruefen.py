import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gpu_pruefen import maengel, pruefe_daten  # noqa: E402

KARTE = {'name': 'RTX 5060 Ti', 'kennung': 'sm_120', 'frei_gb': 15.5}
GUT = {'python': (3, 12), 'fehlende_pakete': [], 'torch': '2.8.0+cu128', 'karten': [KARTE, KARTE], 'architekturen': ['sm_90', 'sm_120'],
       'bf16': True, 'platz_gb': 200, 'daten': []}


class Bereit(unittest.TestCase):
    def test_alles_da(self):
        self.assertEqual(maengel(GUT), [])

    def test_jeder_mangel_wird_genannt(self):
        faelle = {
            'Python 3.9': {'python': (3, 9)},
            'Paket sklearn': {'fehlende_pakete': ['sklearn']},
            'PyTorch fehlt': {'torch': None, 'karten': []},
            'sieht keine Grafikkarte': {'karten': []},
            'nur 1 von 2': {'karten': [KARTE]},
            'nicht unterstützt: Fassung ab CUDA 12.8': {'architekturen': ['sm_90']},
            'GB frei, gebraucht werden 14': {'karten': [KARTE, {**KARTE, 'frei_gb': 6}]},
            'Plattenplatz': {'platz_gb': 10},
            'ohne Text': {'daten': ['3 Fälle ohne Text']},
        }
        for text, anders in faelle.items():
            with self.subTest(text):
                m = maengel({**GUT, **anders})
                self.assertEqual(len(m), 1, m)
                self.assertIn(text, m[0])

    def test_daten(self):
        d = [{'fall': 'u-1', 'split': 'train'}, {'fall': 'w-1', 'split': 'test'}]
        self.assertEqual(pruefe_daten(d, [{'fall': 'u-1', 'text': 'a'}, {'fall': 'w-1', 'text': 'b'}]), [])
        m = pruefe_daten([d[0], d[0]], [{'fall': 'u-1', 'text': ' '}])
        self.assertEqual(len(m), 3, m)


if __name__ == '__main__':
    unittest.main()
