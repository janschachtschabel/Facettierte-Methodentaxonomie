import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import unittest

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))


@unittest.skipUnless(importlib.util.find_spec('sklearn'), 'scikit-learn fehlt')
class TrainiereAnsatzwerte(unittest.TestCase):
    def test_tabelle_mit_namen_aus_dem_register(self):
        with tempfile.TemporaryDirectory() as o:
            def schreibe(name, zeilen):
                with open(os.path.join(o, name), 'w', encoding='utf8') as f:
                    f.writelines(json.dumps(z) + '\n' for z in zeilen)
                return os.path.join(o, name)
            n = [{'fall': str(i), 'm': {'hauptarbeitsform': ['experimentieren' if i % 2 else 'ueben-anwenden', 2]}} for i in range(20)]
            f = [{'fall': str(i), 'm': {'ansatz': [['forschend', 'offen'], 1] if i % 2 else None}} for i in range(20)]
            a = [{'fall': str(i), 'm': {'erster': ['forschend' if i % 2 else 'keiner', 1]}} for i in range(20)]
            ziel = os.path.join(o, 'ziel.json')
            subprocess.run([sys.executable, os.path.join(WURZEL, 'scripts/kettenmodell/trainiere_ansatzwerte.py'), schreibe('a', a), schreibe('n', n), schreibe('f', f), ziel], check=True, capture_output=True)
            with open(ziel, encoding='utf8') as d:
                t = json.load(d)
        self.assertEqual(t['ansaetze'], [{'id': 'approach.forschend', 'label': 'Forschend'}, {'id': 'keiner', 'label': 'Kein Ansatz'}])
        self.assertEqual(set(t['gewichte']), {'hauptarbeitsform=experimentieren', 'hauptarbeitsform=ueben-anwenden', 'ansatz=forschend', 'ansatz=offen'})
        self.assertGreater(t['gewichte']['ansatz=forschend'][0], t['gewichte']['ansatz=forschend'][1])
        self.assertEqual(t['faelle'], 20)


if __name__ == '__main__':
    unittest.main()
