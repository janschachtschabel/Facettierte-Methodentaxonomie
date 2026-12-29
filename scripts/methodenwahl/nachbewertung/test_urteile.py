"""Tests für urteile.py: Eingabetext und Prüfung der Antworten."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import urteile as U  # noqa: E402

FALL = {'fall': 'u-B2-00001', 'kopf': 'Bildungsstufe sek1, Fach Biologie, 45 min',
        'kandidaten': {'lueckentext': 'Lückentext bearbeiten – Lernende ergänzen fehlende Wörter.',
                       'tps': 'Think-Pair-Share – erst allein, dann zu zweit, dann im Plenum.'},
        'phasen': [{'nr': 1, 'text': 'Einstieg mit Bild', 'k': ['tps']},
                   {'nr': 2, 'text': 'Sicherung | im Heft', 'k': ['lueckentext', 'tps']}]}


def antwort(**anders):
    a = {'fall': 'u-B2-00001', 'phasen': [
        {'nr': 1, 'lf': 'orientierung', 'sf': 'plenum', 'af': 'zuhoeren-erarbeiten', 'ma': ['bild'], 'u': {'tps': 2}},
        {'nr': 2, 'lf': 'konsolidierung', 'sf': 'einzeln', 'af': 'ueben-anwenden', 'ma': ['keins'], 'u': {'lueckentext': 2, 'tps': 0}}]}
    a.update(anders)
    return a


class Eingabetext(unittest.TestCase):
    def test_jede_beschreibung_einmal_und_kennungen_je_phase(self):
        t = U.eingabetext([FALL, {**FALL, 'fall': 'u-B2-00002'}])
        self.assertEqual(t.count('lueckentext: Lückentext bearbeiten'), 1)
        self.assertIn('=== ABLAUF u-B2-00002 ===', t)
        self.assertIn('2 | Sicherung / im Heft | lueckentext, tps', t)
        self.assertIn('Bildungsstufe sek1', t)


class Pruefe(unittest.TestCase):
    def test_gueltige_antwort(self):
        self.assertIsNone(U.pruefe(antwort(), FALL, None))

    def test_fehlender_kandidat(self):
        a = antwort()
        del a['phasen'][1]['u']['tps']
        self.assertIn('Kandidaten', U.pruefe(a, FALL, None))

    def test_fremder_kandidat(self):
        a = antwort()
        a['phasen'][0]['u']['lueckentext'] = 1
        self.assertIn('Kandidaten', U.pruefe(a, FALL, None))

    def test_urteil_ausserhalb_der_skala(self):
        a = antwort()
        a['phasen'][0]['u']['tps'] = 3
        self.assertIn('Urteil', U.pruefe(a, FALL, None))

    def test_falsche_phasen(self):
        a = antwort()
        a['phasen'].pop()
        self.assertIn('Phasen', U.pruefe(a, FALL, None))

    def test_vokabular(self):
        for feld, wert in (('lf', 'einstieg'), ('sf', 'gruppe'), ('af', 'basteln')):
            a = antwort()
            a['phasen'][0][feld] = wert
            self.assertIn(feld, U.pruefe(a, FALL, None))

    def test_materialart(self):
        for ma in ([], ['bild', 'video', 'audio'], ['keins', 'bild'], ['fernseher']):
            a = antwort()
            a['phasen'][0]['ma'] = ma
            self.assertIn('ma', U.pruefe(a, FALL, None), ma)

    def test_keine_antwort(self):
        self.assertIsNotNone(U.pruefe(None, FALL, None))


if __name__ == '__main__':
    unittest.main()
