"""Tabelle der Kettenwahl: Zusatzmerkmale (--zusatz) gehen je Wert als eigene Spalte ein, ohne die Option bleibt alles gleich."""
import importlib.util
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

REPO = pathlib.Path(__file__).resolve().parents[3]
WERTE = dict(ausgangspunkt='sachfrage', arbeitsgegenstand='versuch', hauptarbeitsform='experimentieren', zielart='konzepte')


@unittest.skipUnless(importlib.util.find_spec('sklearn'), 'scikit-learn fehlt')
class Zusatzmerkmale(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.tmp.cleanup)
        o = pathlib.Path(cls.tmp.name)

        def schreibe(name, zeilen):
            (o / name).write_text('\n'.join(map(json.dumps, zeilen)) + '\n', encoding='utf8')

        ketten = ['konzeptaufbau', 'uebungssequenz']
        schreibe('ablaeufe-stellen.jsonl', [{'fall': f'u-{i}', 'merkmale': {**WERTE, 'kette': ketten[i % 2]}} for i in range(40)])
        schreibe('wlo-stellen.jsonl', [{'fall': 'x-1', 'merkmale': {**WERTE, 'kette': ketten[0]}}])
        # Der Ansatz trennt die beiden Ketten, die übrigen Merkmale nicht. x-1 hat keine Lesung.
        schreibe('zusatz.jsonl', [{'fall': f'u-{i}', 'm': {'ansatz': [['uebung', 'digital-ki'] if i % 2 else ['forschend'], 1], 'vorwissen': None}} for i in range(40)])
        cls.ordner = o

    def lerne(self, *optionen):
        ziel = self.ordner / f'tabelle-{abs(hash(optionen))}.json'
        subprocess.run([sys.executable, 'scripts/kettenmodell/trainiere_werte.py', f'--ablaeufe={self.ordner}', f'--ziel={ziel}', *optionen],
                       cwd=REPO, check=True, capture_output=True)
        return json.loads(ziel.read_text(encoding='utf8'))

    def test_zusatz(self):
        ohne = self.lerne()
        self.assertFalse([n for n in ohne['gewichte'] if n.startswith('ansatz=')])
        mit = self.lerne('--zusatz=ansatz', f'--zusatzlesung={self.ordner / "zusatz.jsonl"}')
        self.assertEqual({n for n in mit['gewichte'] if n.startswith('ansatz=')}, {'ansatz=uebung', 'ansatz=digital-ki', 'ansatz=forschend'})
        k, u = (mit['ketten'].index(x) for x in ('konzeptaufbau', 'uebungssequenz'))
        self.assertGreater(mit['gewichte']['ansatz=uebung'][u], mit['gewichte']['ansatz=uebung'][k])
        self.assertEqual(ohne['faelle'], mit['faelle'])

    def test_aufsatz_lernt_an_den_getrennten_lesungen(self):
        """Mit umgedrehten Ketten der getrennten Lesung drehen sich die Gewichte des Aufsatzes, die Grundtabelle nicht."""
        kette = self.ordner / 'kette.jsonl'
        kette.write_text(''.join(json.dumps({'fall': f'u-{i}', 'kette': ['uebungssequenz', 'konzeptaufbau'][i % 2]}) + '\n' for i in range(40)), encoding='utf8')
        optionen = [f'--zusatzlesung={self.ordner / "zusatz.jsonl"}', '--gold=1', '--aufsatz=ansatz']
        a, b = self.lerne(*optionen), self.lerne(*optionen, f'--ketten={kette}')
        u = a['ketten'].index('uebungssequenz')
        self.assertGreater(a['gewichte']['ansatz=uebung'][u], 0)
        self.assertLess(b['gewichte']['ansatz=uebung'][u], 0)
        self.assertEqual(a['achsen'], b['achsen'])

    def test_aufsatz_laesst_die_grundtabelle_stehen(self):
        lesung = f'--zusatzlesung={self.ordner / "zusatz.jsonl"}'
        ohne = self.lerne(lesung, '--gold=1')
        mit = self.lerne(lesung, '--gold=1', '--aufsatz=ansatz', '--strafe=1')
        self.assertEqual(ohne['achsen'], mit['achsen'])
        self.assertEqual(ohne['gewichte'], {k: v for k, v in mit['gewichte'].items() if not k.startswith('ansatz=')})
        k, u = (mit['ketten'].index(x) for x in ('konzeptaufbau', 'uebungssequenz'))
        self.assertGreater(mit['gewichte']['ansatz=uebung'][u], 0.5)
        self.assertLess(mit['gewichte']['ansatz=uebung'][k], 0)
        self.assertEqual(mit['aufsatz'], {'merkmale': ['ansatz'], 'faelle': 40})

    def test_mehrere_lesungen_ergaenzen_sich(self):
        """Je Datei andere Merkmale: Keins geht verloren, und ein weggelassenes Merkmal heißt gelesen, aber ohne Angabe."""
        zweite = self.ordner / 'diskurs.jsonl'
        zweite.write_text(''.join(json.dumps({'fall': f'u-{i}', 'm': {'diskurs': ['austausch', 2]} if i % 4 == 1 else {}}) + '\n' for i in range(40)), encoding='utf8')
        t = self.lerne('--zusatz=ansatz', f'--zusatzlesung={self.ordner / "zusatz.jsonl"},{zweite}', '--gold=1', '--aufsatz=diskurs')
        self.assertIn('ansatz=uebung', t['gewichte'])
        self.assertIn('diskurs=austausch', t['gewichte'])
        self.assertEqual(t['aufsatz']['faelle'], 40)


if __name__ == '__main__':
    unittest.main()
