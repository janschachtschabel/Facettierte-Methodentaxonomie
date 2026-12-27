import json
import os
import tempfile
import unittest

import training as t


def zeile(i, material=False, gut=True):
    eingabe = f'Thema: Klima {i}\nMaterial: ' + ('Das Klima (Text): Ein Text.' if material else 'keines')
    return {'id': f'u-{i}-1', 'eingabe': eingabe, 'zieltext': f'Text {i}', 'fuersTraining': gut}


class Quelle(unittest.TestCase):
    def test_praefix_und_zeilen_mit_trennzeichen(self):
        self.assertEqual(t.quelle('Thema: Klima\nFach: Erdkunde'), 'phasentext: Thema: Klima | Fach: Erdkunde')

    def test_mit_material(self):
        self.assertTrue(t.mit_material(zeile(1, material=True)))
        self.assertFalse(t.mit_material(zeile(1)))


class Auswahl(unittest.TestCase):
    def test_nur_zeilen_fuers_training(self):
        zeilen = [zeile(1), zeile(2, gut=False), zeile(3)]
        self.assertEqual([z['id'] for z in t.fuers_training(zeilen)], ['u-1-1', 'u-3-1'])

    def test_material_wird_mehrfach_gezogen_und_gemischt(self):
        zeilen = [zeile(i, material=i == 0) for i in range(10)]
        aus = t.gewichte(zeilen, faktor=5, seed=1)
        self.assertEqual(len(aus), 14)
        self.assertEqual(sum(z['id'] == 'u-0-1' for z in aus), 5)
        self.assertNotEqual([z['id'] for z in aus[:10]], [z['id'] for z in zeilen])
        self.assertEqual(aus, t.gewichte(zeilen, faktor=5, seed=1))

    def test_vergleich_nimmt_alle_mit_material_und_fuellt_auf(self):
        zeilen = [zeile(i, material=i < 3) for i in range(50)]
        aus = t.vergleichsauswahl(zeilen, 10, seed=1)
        self.assertEqual(len(aus), 10)
        self.assertEqual(sum(t.mit_material(z) for z in aus), 3)
        self.assertEqual(len({z['id'] for z in aus}), 10)

    def test_vergleich_mit_mehr_material_als_platz(self):
        zeilen = [zeile(i, material=True) for i in range(20)]
        self.assertEqual(len(t.vergleichsauswahl(zeilen, 10, seed=1)), 10)


class Laengen(unittest.TestCase):
    def test_anteil_ueber_der_grenze(self):
        zahlen = t.laengen([5, 10, 20, 40], grenze=16)
        self.assertEqual(zahlen, {'n': 4, 'median': 15.0, 'p99': 40, 'max': 40, 'ueberGrenze': 2})


class Texte(unittest.TestCase):
    def test_schreibt_texte_fuer_die_pruefung(self):
        with tempfile.TemporaryDirectory() as o:
            pfad = os.path.join(o, 'texte.jsonl')
            t.schreibe_texte(pfad, ['a', 'b'], [' Erster Text. ', 'Zweiter'])
            with open(pfad, encoding='utf8') as f:
                self.assertEqual([json.loads(z) for z in f], [{'id': 'a', 'text': 'Erster Text.'}, {'id': 'b', 'text': 'Zweiter'}])


if __name__ == '__main__':
    unittest.main()
