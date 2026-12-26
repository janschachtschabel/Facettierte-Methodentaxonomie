import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from entwicklungssatz import abtrennen, verkleinern  # noqa: E402


def fall(name, satz, split='train', herkunft=None):
    return {'fall': name, 'satz': satz, 'split': split, 'herkunft': herkunft or name, 'labels': {}}


FAELLE = [*(fall(f'x{i}', 'wlo', herkunft=f'q{i // 2}') for i in range(20)), *(fall(f'u{i}', 'u') for i in range(30)),
          fall('t1', 'w', 'test'), fall('t2', 'wlo', 'test')]


class Entwicklungssatz(unittest.TestCase):
    def test_nur_faelle_des_satzes_werden_abgetrennt(self):
        neu = [d for d in abtrennen(FAELLE, 'wlo', 6, 42) if d['split'] == 'test']
        self.assertEqual(len(neu), 6)
        self.assertEqual({d['satz'] for d in neu}, {'wlo'})

    def test_der_bisherige_testsatz_ist_nicht_mehr_dabei(self):
        self.assertFalse({'t1', 't2'} & {d['fall'] for d in abtrennen(FAELLE, 'wlo', 6, 42)})

    def test_kein_trainingsfall_geht_verloren(self):
        self.assertEqual(sorted(d['fall'] for d in abtrennen(FAELLE, 'wlo', 6, 42)),
                         sorted(d['fall'] for d in FAELLE if d['split'] == 'train'))

    def test_gleiche_quelle_bleibt_zusammen(self):
        neu = abtrennen(FAELLE, 'wlo', 6, 42)
        quellen = lambda s: {d['herkunft'] for d in neu if d['split'] == s}  # noqa: E731
        self.assertFalse(quellen('train') & quellen('test'))

    def test_auswahl_haengt_am_seed_und_nicht_an_der_reihenfolge(self):
        wahl = lambda f, s: {d['fall'] for d in abtrennen(f, 'wlo', 6, s) if d['split'] == 'test'}  # noqa: E731
        self.assertEqual(wahl(FAELLE, 42), wahl(FAELLE[::-1], 42))
        self.assertNotEqual(wahl(FAELLE, 42), wahl(FAELLE, 1))

    def test_zu_wenige_faelle_sind_ein_fehler(self):
        with self.assertRaises(ValueError):
            abtrennen(FAELLE, 'wlo', 21, 42)

    def test_verkleinern_trifft_nur_den_genannten_satz(self):
        neu = verkleinern(FAELLE, 'u', 7, 42)
        self.assertEqual(sum(d['satz'] == 'u' for d in neu), 7)
        self.assertEqual([d for d in neu if d['satz'] != 'u'], [d for d in FAELLE if d['satz'] != 'u'])


if __name__ == '__main__':
    unittest.main()
