import unittest

try:
    import numpy as np
    import sklearn  # noqa: F401
except ImportError as fehler:
    raise unittest.SkipTest('scikit-learn fehlt') from fehler

import guenstig_lauf as g

TEXTE = {f'q-{i}': ('Die Klasse führt einen Versuch durch, Nummer ' if i % 2 else 'Wir lesen ein Gedicht, Nummer ') + str(i) for i in range(24)}
DATEN = [{'fall': f, 'split': 'train' if i < 20 else 'test',
          'labels': {'arbeitsgegenstand': 'versuch' if i % 2 else 'text', 'vorlauf': None}} for i, f in enumerate(TEXTE)]
VEKTOREN = {f: np.array([1.0, 0.1 * i]) / np.hypot(1, 0.1 * i) if i % 2 else np.array([-1.0, 0.1 * i]) / np.hypot(1, 0.1 * i)
            for i, f in enumerate(TEXTE)}


class Lesen(unittest.TestCase):
    def test_jedes_verfahren_liest_trennbare_werte_und_nennt_die_sicherheit(self):
        for verfahren in ('ngramm', 'logreg', 'knn'):
            with self.subTest(verfahren):
                z = g.lies(verfahren, DATEN, TEXTE, VEKTOREN)
                self.assertEqual(sorted(z), ['q-20', 'q-21', 'q-22', 'q-23'])
                for f, zeile in z.items():
                    self.assertEqual(zeile['arbeitsgegenstand']['wert'], 'versuch' if int(f[2:]) % 2 else 'text')
                    self.assertTrue(0.5 < zeile['arbeitsgegenstand']['p'] <= 1)

    def test_merkmal_ohne_trainingswert_fehlt(self):
        self.assertNotIn('vorlauf', g.lies('ngramm', DATEN, TEXTE, VEKTOREN)['q-20'])

    def test_merkmal_mit_nur_einem_wert_bleibt_lesbar(self):
        daten = [{**d, 'labels': {'vorlauf': 'keiner'}} for d in DATEN]
        for verfahren in ('ngramm', 'knn'):
            self.assertEqual(g.lies(verfahren, daten, TEXTE, VEKTOREN)['q-20']['vorlauf']['wert'], 'keiner')

    def test_auch_testfaelle_ohne_sollwert_werden_gelesen(self):
        daten = [d if d['split'] == 'train' else {**d, 'labels': {}} for d in DATEN]
        self.assertEqual(len(g.lies('knn', daten, TEXTE, VEKTOREN)), 4)


class Trennung(unittest.TestCase):
    def test_gleiche_herkunft_in_training_und_test_wird_abgelehnt(self):
        daten = [{**d, 'herkunft': 'vorlage-1'} for d in DATEN]
        with self.assertRaisesRegex(ValueError, 'vorlage-1'):
            g.lies('knn', daten, TEXTE, VEKTOREN)

    def test_kreuzvalidierung_mit_mehreren_faellen_je_vorlage(self):
        daten = [{**d, 'herkunft': f'v-{i // 4}'} for i, d in enumerate(DATEN)]
        self.assertEqual(g.lies('knn', daten, TEXTE, VEKTOREN)['q-21']['arbeitsgegenstand']['wert'], 'versuch')


if __name__ == '__main__':
    unittest.main()
