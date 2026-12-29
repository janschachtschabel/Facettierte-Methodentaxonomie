import unittest

from zurueckgehalten_kette import merkmale, wahl


class RechnetWieDieApp(unittest.TestCase):
    def test_wahl(self):
        tab = {'ketten': ['a', 'b'], 'achsen': [0.5, 0], 'gewichte': {'x=1': [0, 1], 'y=2': [0, 0.1]}}
        v = {'fall': 'f', 'x': {'wert': '1', 'p': 0.6, 'top3': [['1', 0.6], ['0', 0.4]]}, 'y': {'wert': '2', 'p': 1, 'top3': [['2', 1.0]]}}
        self.assertEqual(merkmale(v), {'x=1': 0.6, 'x=0': 0.4, 'y=2': 1.0})
        self.assertEqual(wahl(tab, merkmale(v)), 'b')
        self.assertEqual(wahl(tab, {'x=1': 0.3}), 'a')


class Elementteil(unittest.TestCase):
    """Wie elementteil in packages/fmt-core/src/elementgewichte.ts: Summe je Merkmal gp·Passung + gw·Widerspruch, zur Achsensumme addiert."""

    def test_passung(self):
        from zurueckgehalten_kette import passung
        self.assertEqual(passung({'a': 1.0}, ['a']), (1.0, 0.0))
        self.assertEqual(passung({'b': 1.0}, ['+b']), (0.5, 0.0))
        self.assertEqual(passung({'c': 1.0}, ['a']), (0.0, 1.0))  # Element legt sich fest, Wert passt nicht
        self.assertEqual(passung({'c': 1.0}, ['+b']), (0.0, 0.0))  # nur „möglich“, kein Widerspruch
        self.assertEqual(passung({'c': 1.0}, ['+b', '-c']), (0.0, 1.0))
        self.assertEqual(passung({'a': 0.5, 'c': 0.25}, ['a']), (0.5, 0.25))  # unter 1 zusammen: nicht hochgerechnet

    def test_stundenwerte_namen_und_werte_wie_die_app(self):
        from zurueckgehalten_kette import stundenwerte
        s = stundenwerte({'interaktion=x': 0.7, 'selbststaendigkeit=mittel': 0.4, 'selbststaendigkeit=hoch': 0.5, 'zielart=keine-angabe': 1.0})
        self.assertEqual(s, {'wer-mit-wem': {'x': 0.7}, 'selbststaendigkeit': {'geuebt': 0.9}})

    def test_wahl_mit_elementteil(self):
        from zurueckgehalten_kette import wahl
        tab = {'ketten': ['a', 'b'], 'achsen': [0.5, 0], 'gewichte': {'x=1': [0, 0.2]}}
        profile = {'a': {'zielart': ['konzepte']}, 'b': {'zielart': ['verfahren']}}
        m = {'x=1': 1.0, 'zielart=verfahren': 1.0}
        self.assertEqual(wahl(tab, m), 'a')
        self.assertEqual(wahl(tab, m, {'zielart': [0.5, -0.5]}, profile), 'b')  # b passt (+0,5), a widerspricht (−0,5)
        self.assertEqual(wahl(tab, m, {'zielart': [0.5, -0.5]}, {}), 'a')  # ohne Profil kein Beitrag

    def test_nur_kernkoepfe(self):
        from zurueckgehalten_kette import KERN, merkmale
        v = {'fall': 'f', 'zielart': {'wert': 'k', 'p': 1, 'top3': [['k', 1.0]]}, 'lernprozess': {'wert': 'e', 'p': 1, 'top3': [['e', 1.0]]}}
        self.assertEqual(merkmale(v, KERN), {'zielart=k': 1.0})
        self.assertEqual(len(KERN), 9)
