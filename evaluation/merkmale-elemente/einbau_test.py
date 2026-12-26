import unittest
from einbau import baue, bezeichnung

KATALOG = [{'id': 'm', 'name': 'M', 'frage': 'Frage?', 'frageElement': 'Welches?', 'gruppe': 'G', 'facette': 'method.x', 'werte': {'a': 'A', 'b': 'B', 'c': 'C'}},
           {'id': 'n', 'name': 'N', 'frage': 'Nur Text?', 'frageElement': '', 'gruppe': 'G', 'facette': 'neu', 'werte': {'a': 'A'}},
           {'id': 'nie', 'name': 'Nie', 'frage': 'Ohne Angaben?', 'frageElement': '', 'gruppe': 'G', 'facette': 'neu', 'werte': {'a': 'A'}}]


def z(kern=(), moeglich=(), unpassend=(), strittig=False):
    return {'kern': list(kern), 'moeglich': list(moeglich), 'unpassend': list(unpassend), 'strittig': strittig}


class Einbau(unittest.TestCase):
    def test_nur_entschiedene_angaben(self):
        aus = baue({'methode:x': {'m': z('a', 'b', 'c'), 'n': z('a', strittig=True)}, 'methode:y': {'m': z(), 'n': z('a')}, 'methode:leer': {'m': z()}}, KATALOG)
        self.assertEqual(aus['elemente'], {'methode:x': {'m': ['a', '+b', '-c']}, 'methode:y': {'n': ['a']}})
        self.assertEqual([m['id'] for m in aus['merkmale']], ['m', 'n'])
        self.assertEqual(aus['merkmale'][0], {'id': 'm', 'name': 'M', 'frage': 'Welches?', 'gruppe': 'G', 'facette': 'method.x', 'werte': {'a': 'A', 'b': 'B', 'c': 'C'}})
        self.assertNotIn('facette', aus['merkmale'][1])
        self.assertIn('Sprachmodell', aus['hinweis'])

    def test_bezeichnung_ohne_leseregeln(self):
        # Die Erklärungen sind für Sprachmodelle geschrieben. Auf der Seite steht die Bezeichnung aus dem Vokabular der App.
        self.assertEqual(bezeichnung('ein Text ist Gegenstand. Nicht, wenn er nur informiert (dann sachfrage).', 'Werk (Entwurf)'), 'Werk')
        self.assertEqual(bezeichnung('Vergleichen: Mindestens zwei Gegenstände gegenüberstellen.'), 'Vergleichen')
        self.assertEqual(bezeichnung('Positionen werden abgewogen. Nicht jedes Gespräch.'), 'Positionen werden abgewogen')
        self.assertEqual(bezeichnung('Gruppenpuzzle, Think-Pair-Share'), 'Gruppenpuzzle, Think-Pair-Share')

    def test_unbekannter_wert_bricht_ab(self):
        with self.assertRaises(ValueError):
            baue({'methode:x': {'m': z('q')}}, KATALOG)


if __name__ == '__main__':
    unittest.main()
