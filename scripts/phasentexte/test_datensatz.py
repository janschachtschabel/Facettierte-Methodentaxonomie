import json
import os
import tempfile
import unittest

import pyarrow as pa
import pyarrow.parquet as pq

import datensatz as d

TEXT = 'Die Lernenden sehen „Das Klima“. ' + 'Sie lesen gemeinsam weiter. ' * 14


class Datensatz(unittest.TestCase):
    def ergaenze(self, texte):
        with tempfile.TemporaryDirectory() as o:
            pfad = lambda n: os.path.join(o, n)
            pq.write_table(pa.table({'id': ['u-1-1', 'u-1-2'], 'fall': ['u-1', 'u-1'], 'eingabe': ['alt', 'alt'], 'methode': ['m', 'n']}), pfad('ein.parquet'))
            for name, zeilen in (('phasen.jsonl', [{'id': f'u-1-{i}', 'eingabe': f'Material: Das Klima {i}', 'material': m, 'bereich': 'x'} for i, m in ((1, ['Das Klima']), (2, []))]), ('texte.jsonl', texte)):
                with open(pfad(name), 'w', encoding='utf8') as f:
                    f.writelines(json.dumps(z) + '\n' for z in zeilen)
            zahlen = d.ergaenze(pfad('ein.parquet'), pfad('aus.parquet'), *d.lade(pfad('phasen.jsonl'), pfad('texte.jsonl')))
            return zahlen, pq.read_table(pfad('aus.parquet')).to_pylist()

    def test_text_und_kennzeichen_je_phase(self):
        zahlen, (a, b) = self.ergaenze([{'id': 'u-1-1', 'text': TEXT}, {'id': 'u-1-2', 'text': 'Zu kurz.'}])
        self.assertEqual((a['phaseNr'], a['methode'], a['eingabe'], a['zieltext'], a['maengel'], a['materialGenutzt']), (1, 'm', 'Material: Das Klima 1', TEXT, [], True))
        self.assertEqual((b['phaseNr'], b['zieltext'], b['maengel'], b['materialGenutzt']), (2, 'Zu kurz.', ['laenge 2'], None))
        self.assertEqual(zahlen, {'phasen': 2, 'ohneText': 0, 'mitMaengeln': 1, 'mitMaterial': 1, 'materialGenutzt': 1, 'fuersTraining': 0})

    def test_nicht_genutztes_material_ist_kein_mangel_und_faellt_aus_der_eingabe(self):
        _, (a, _) = self.ergaenze([{'id': 'u-1-1', 'text': 'Sie lesen gemeinsam weiter. ' * 14}])
        self.assertEqual((a['maengel'], a['materialGenutzt'], a['eingabe']), ([], False, 'Material: keines'))

    def test_fuers_training_nur_einwandfreie_texte_zu_phasen_mit_zielen(self):
        phasen = {f'u-1-{i}': {'id': f'u-1-{i}', 'eingabe': e, 'material': [], 'bereich': 'x'} for i, e in enumerate(('Thema: Klima\nZiele: Treibhauseffekt und Kohlenstoff deuten\nMaterial: keines', 'Thema: Klima\nMaterial: keines', 'Thema: Klima\nZiele: Treibhauseffekt und Kohlenstoff deuten\nMaterial: keines', 'Ziele: x'))}
        gut = 'Sie deuten den Treibhauseffekt mit Kohlenstoff. ' * 9
        with tempfile.TemporaryDirectory() as o:
            ein, aus = os.path.join(o, 'ein.parquet'), os.path.join(o, 'aus.parquet')
            pq.write_table(pa.table({'id': list(phasen), 'eingabe': ['alt'] * 4}), ein)
            zahlen = d.ergaenze(ein, aus, phasen, {'u-1-0': gut, 'u-1-1': gut, 'u-1-2': 'Zu kurz.'})
            self.assertEqual(pq.read_table(aus)['fuersTraining'].to_pylist(), [True, False, False, False])
            self.assertEqual(zahlen['fuersTraining'], 1)

    def test_fehlender_text_bleibt_leer(self):
        zahlen, (a, b) = self.ergaenze([{'id': 'u-1-1', 'text': TEXT}, {'id': 'u-1-2', 'text': None}])
        self.assertEqual((b['zieltext'], b['maengel'], zahlen['ohneText']), (None, None, 1))


if __name__ == '__main__':
    unittest.main()
