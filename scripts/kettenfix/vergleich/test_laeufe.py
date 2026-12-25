import os
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from laeufe import KANDIDATEN, befehl, offen, variante, verteile  # noqa: E402


class Laeufe(unittest.TestCase):
    def test_befehl_deutscher_bert(self):
        b = befehl('gbert-large', 7, 'd.jsonl', 't.jsonl')
        self.assertEqual(b[2:6], ['v5-gbert-large-s7', 'deepset/gbert-large', '', 't.jsonl'])
        self.assertIn('--tokenizer=bert', b)
        self.assertIn('--seed=7', b)
        self.assertIn('--daten=d.jsonl', b)
        self.assertTrue(any(a.startswith('--zwischenstand=') for a in b))

    def test_zeitprobe_ohne_zwischenstand(self):
        b = befehl('gelectra-large', 42, 'd', 't', probe=5)
        self.assertIn('--schritte=5', b)
        self.assertIn('--architektur=electra', b)
        self.assertFalse(any(a.startswith('--zwischenstand=') for a in b))

    def test_moz_bekommt_sein_praefix(self):
        self.assertEqual(befehl('moz-de-en', 42, 'd', 't')[4], 'query: ')

    def test_fertige_laeufe_werden_uebersprungen(self):
        with tempfile.TemporaryDirectory() as o:
            with open(os.path.join(o, f'metriken-{variante("gbert-base", 42)}.json'), 'w'):
                pass
            self.assertEqual(offen(['gbert-base', 'gbert-large'], [42, 7], o),
                             [('gbert-large', 42), ('gbert-base', 7), ('gbert-large', 7)])

    def test_zusatz_trennt_datensaetze(self):
        self.assertEqual(befehl('gbert-base', 42, 'd', 't', zusatz='alt')[2], 'v5-gbert-base-alt-s42')

    def test_gpu_schalter(self):
        self.assertIn('--geraet=cuda', befehl('gbert-large', 42, 'd', 't', gpu=True))
        self.assertFalse(any('geraet' in a for a in befehl('gbert-large', 42, 'd', 't')))

    def test_epochen_ziele_und_speichern(self):
        b = befehl('gbert-base', 42, 'd', 't', epochen=3, ziele='bildungsstufe,fachbereich', speichern=True)
        self.assertEqual(b[6], '3')
        self.assertIn('--ziele=bildungsstufe,fachbereich', b)
        self.assertTrue(any(a.startswith('--speichern=') and a.endswith('v5-gbert-base-s42') for a in b))
        self.assertFalse(any('speichern' in a or 'ziele' in a for a in befehl('gbert-base', 42, 'd', 't')))
        self.assertFalse(any('speichern' in a for a in befehl('gbert-base', 42, 'd', 't', probe=5, speichern=True)))

    def test_zweite_messung_auf_zurueckgehaltenen_ablaeufen(self):
        self.assertIn('--lesen=ab.jsonl', befehl('gbert-base', 42, 'd', 't', lesen='ab.jsonl'))
        self.assertFalse(any('lesen' in a for a in befehl('gbert-base', 42, 'd', 't')))
        self.assertFalse(any('lesen' in a for a in befehl('gbert-base', 42, 'd', 't', probe=5, lesen='ab.jsonl')))

    def test_gewichte_werden_weitergereicht(self):
        self.assertIn('--gewichte=wlo:5', befehl('gbert-base', 42, 'd', 't', gewichte='wlo:5'))
        self.assertFalse(any('gewichte' in a for a in befehl('gbert-base', 42, 'd', 't')))

    def test_weitertrainieren_nimmt_das_modell_mit_gleichem_seed(self):
        b = befehl('geistbert-base', 7, 'd', 't', zusatz='neu', von='alt', lr_faktor=0.5)
        self.assertTrue(any(a.startswith('--start=') and a.endswith('v5-geistbert-base-alt-s7') for a in b))
        self.assertEqual([float(x) for x in b[7:9]], [1.5e-5, 1e-3])

    def test_verteile_nutzt_alle_karten_und_sammelt_fehler(self):
        barriere, gesehen = threading.Barrier(2, timeout=5), {}

        def starte(auftrag, karte):
            if auftrag < 2:
                barriere.wait()  # gelingt nur, wenn beide Karten zugleich arbeiten
            gesehen[auftrag] = karte
            return auftrag == 2

        self.assertEqual(verteile([0, 1, 2, 3], ['0', '1'], starte), [2])
        self.assertEqual(set(gesehen), {0, 1, 2, 3})
        self.assertEqual({gesehen[0], gesehen[1]}, {'0', '1'})

    def test_unbekannter_kandidat(self):
        with self.assertRaisesRegex(ValueError, 'bert-xxl'):
            offen(['bert-xxl'], [42], '.')

    def test_alle_kandidaten_haben_eine_offene_lizenz(self):
        self.assertEqual({k['lizenz'] for k in KANDIDATEN.values()}, {'MIT'})


if __name__ == '__main__':
    unittest.main()
