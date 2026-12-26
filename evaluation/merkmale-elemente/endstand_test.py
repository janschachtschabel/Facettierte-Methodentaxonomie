import unittest
from endstand import abweichungen, luecken, mit_urteil, streitfall, vereine


class Vereine(unittest.TestCase):
    def pruefe(self, a, b, kern, moeglich=(), unpassend=(), strittig=False):
        e = vereine(a, b)
        self.assertEqual((e['kern'], e['moeglich'], e['unpassend'], e['strittig']), (list(kern), list(moeglich), list(unpassend), strittig))

    def test_gleicher_kern_gilt(self):
        self.pruefe(['a', '+b'], ['a', '+c'], ['a'], ['b', 'c'])

    def test_was_nur_eine_lesung_als_kern_sieht_ist_moeglich(self):
        self.pruefe(['a', 'b'], ['a'], ['a'], ['b'])
        self.pruefe(['a'], [], [], ['a'])
        self.pruefe(['a'], ['+a', '+b'], [], ['a', 'b'])

    def test_unpassend_nur_wenn_beide_es_sagen(self):
        self.pruefe(['a', '-b'], ['a', '-b', '-c'], ['a'], [], ['b'])

    def test_verschiedene_kerne_sind_strittig(self):
        self.pruefe(['a'], ['b'], [], ['a', 'b'], strittig=True)

    def test_kern_gegen_unpassend_ist_strittig(self):
        self.pruefe(['a', 'b'], ['a', '-b'], ['a'], ['b'], strittig=True)

    def test_moeglich_gegen_unpassend_bleibt_ohne_festlegung(self):
        self.pruefe(['a', '+b'], ['a', '-b'], ['a'])

    def test_zwei_leere_lesungen(self):
        self.pruefe([], [], [])

    def test_urteil_ersetzt_den_strittigen_stand(self):
        self.assertEqual(mit_urteil(['b', '+c', '-d']), {'kern': ['b'], 'moeglich': ['c'], 'unpassend': ['d'], 'strittig': False})

    def test_streitfall_nennt_nicht_wer_was_gelesen_hat(self):
        merkmal = {'id': 'm', 'frage': 'Frage?', 'frageElement': 'Welches?', 'werteJeText': '1', 'werte': {'a': 'A', 'b': 'B', 'c': 'C'}}
        f = streitfall(merkmal, {'grund': 'Lesungen', 'lesung1': ['b', '+c'], 'lesung2': ['a']})
        self.assertEqual(f, {'frage': 'Welches?', 'werte': {'a': 'A', 'b': 'B', 'c': 'C'}, 'vorschlaege': [['a'], ['b', '+c']]})
        # Der Widerspruch zum Katalog ist nur zu entscheiden, wenn auch dessen Angabe dasteht.
        self.assertEqual(streitfall(merkmal, {'lesung1': ['b'], 'lesung2': ['b'], 'katalog': ['a']})['vorschlaege'], [['a'], ['b']])

    def test_antwort_muss_genau_die_strittigen_merkmale_mit_erlaubten_werten_nennen(self):
        eingang = [{'fall': 'x', 'm': {'m': {'werte': {'a': 'A'}}, 'n': {'werte': {'b': 'B'}}}}, {'fall': 'y', 'm': {'m': {'werte': {'a': 'A'}}}}]
        self.assertEqual(luecken(eingang, [{'fall': 'x', 'm': {'m': ['a'], 'n': ['-b']}}, {'fall': 'y', 'm': {'m': []}}]), {})
        self.assertEqual(luecken(eingang, [{'fall': 'x', 'm': {'m': ['b']}}]), {'x': ['fehlt: n', 'm: unbekannter Wert b'], 'y': ['fehlt ganz']})

    def test_abweichung_vom_katalog_nur_wenn_das_urteil_ihm_keinen_kern_laesst(self):
        grund = {('x', 'm'): {'katalog': ['a']}, ('y', 'm'): {'katalog': ['a']}, ('z', 'm'): {}}
        urteile = {'x': {'m': ['b', '+a']}, 'y': {'m': ['a', 'b']}, 'z': {'m': ['b']}}
        self.assertEqual(abweichungen(grund, urteile), [('x', 'm', ['a'], ['b', '+a'])])


if __name__ == '__main__':
    unittest.main()
