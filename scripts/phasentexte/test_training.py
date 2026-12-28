import json
import os
import tempfile
import unittest

import training as t

try:
    import torch
    from transformers import MT5Config, MT5ForConditionalGeneration
except ImportError:
    torch = None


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


class Kuerzen(unittest.TestCase):
    def test_waehlt_besondere_einzelzeichen_und_haeufige_in_alter_reihenfolge(self):
        haeufig = {5: 10, 7: 3, 9: 8, 11: 1}
        self.assertEqual(t.waehle_ids(haeufig, besondere={0, 1, 2}, einzelzeichen={11, 12}, groesse=2), [0, 1, 2, 5, 9, 11, 12])

    def test_einzelzeichen_nur_aus_lateinischer_schrift_und_sonderzeichen(self):
        self.assertEqual([t.lateinisches_zeichen(z) for z in ('\u2581ä', 'ß', '–', '\u2581', '中', 'ab')], [True, True, True, True, False, False])

    def test_ohne_groesse_bleibt_alles_gesehene(self):
        self.assertEqual(t.waehle_ids({5: 1, 3: 2}, besondere={0}, einzelzeichen=set(), groesse=0), [0, 3, 5])

    def test_tokenizer_json_wird_umnummeriert(self):
        daten = {'model': {'type': 'Unigram', 'unk_id': 2, 'vocab': [['<pad>', 0], ['</s>', 0], ['<unk>', 0], ['▁a', -1], ['b', -2], ['▁c', -3]]},
                 'added_tokens': [{'id': 0, 'content': '<pad>'}, {'id': 1, 'content': '</s>'}, {'id': 2, 'content': '<unk>'}, {'id': 4, 'content': 'b'}],
                 'post_processor': {'type': 'TemplateProcessing', 'special_tokens': {'</s>': {'id': '</s>', 'ids': [1], 'tokens': ['</s>']}}}}
        neu = t.kuerze_tokenizer_json(daten, [0, 1, 2, 5])
        self.assertEqual(neu['model']['vocab'], [['<pad>', 0], ['</s>', 0], ['<unk>', 0], ['▁c', -3]])
        self.assertEqual(neu['model']['unk_id'], 2)
        self.assertEqual([a['id'] for a in neu['added_tokens']], [0, 1, 2])
        self.assertEqual(neu['post_processor']['special_tokens']['</s>']['ids'], [1])
        self.assertEqual(len(daten['model']['vocab']), 6)


class Pruefung(unittest.TestCase):
    def test_auswahl_mit_mindestzahl_an_material(self):
        zeilen = [zeile(i, material=i < 30) for i in range(200)]
        aus = t.pruefauswahl(zeilen, n=20, n_material=25, seed=1)
        self.assertGreaterEqual(sum(t.mit_material(z) for z in aus), 25)
        self.assertEqual(len({z['id'] for z in aus}), len(aus))
        self.assertEqual(aus, t.pruefauswahl(zeilen, n=20, n_material=25, seed=1))

    def test_pruefzeile_nimmt_titel_nur_wenn_die_eingabe_material_nennt(self):
        z = dict(zeile(1, material=True), bereich='Sek I', material=[{'titel': 'Das Klima', 'beschreibung': 'x'}])
        self.assertEqual(t.pruefzeile(z), {'id': 'u-1-1', 'bereich': 'Sek I', 'eingabe': z['eingabe'], 'material': ['Das Klima']})
        ohne = dict(zeile(2), bereich='Sek I', material=[{'titel': 'Das Klima', 'beschreibung': 'x'}])
        self.assertEqual(t.pruefzeile(ohne)['material'], [])

    def test_fremde_wortfolgen_aus_materialbeschreibungen(self):
        bekannt = t.ngramme('eins zwei drei vier fünf sechs sieben acht neun', 8)
        self.assertEqual(t.fremde_ngramme('Am Ende eins zwei drei vier fünf sechs sieben acht.', 'Thema: x', bekannt), 1)
        self.assertEqual(t.fremde_ngramme('eins zwei drei vier fünf sechs sieben acht', 'eins zwei drei vier fünf sechs sieben acht', bekannt), 0)

    def test_zusammenfassung(self):
        funde = [[], ['laenge 30', 'zahl 5'], ['material fehlt'], []]
        z = t.zusammenfassung(funde, [False, False, True, True], ['a b', 'c', 'd e f', 'g'], [0, 0, 1, 0])
        self.assertEqual(z['ohneMangel'], 0.5)
        self.assertEqual(z['mangel'], {'laenge': 1, 'zahl': 1, 'material': 1})
        self.assertEqual(z['materialGenannt'], 0.5)
        self.assertEqual(z['woerterMedian'], 1.5)
        self.assertEqual(z['mitFremdenWortfolgen'], 1)


@unittest.skipUnless(torch, 'torch und transformers fehlen')
class KuerzeModell(unittest.TestCase):
    def modell(self, getrennt):
        torch.manual_seed(0)
        m = MT5ForConditionalGeneration(MT5Config(vocab_size=12, d_model=16, d_kv=4, d_ff=32, num_layers=1, num_decoder_layers=1,
                                                  num_heads=2, decoder_start_token_id=0)).eval()
        if getrennt:
            m.lm_head = torch.nn.Linear(16, 12, bias=False)
        return m

    def pruefe(self, getrennt):
        m = self.modell(getrennt)
        ids = [0, 1, 2, 4, 7, 9]
        ein = torch.tensor([[4, 7, 9, 1]])
        with torch.no_grad():
            alt = m(input_ids=ein, decoder_input_ids=torch.tensor([[0, 7]])).logits[..., ids]
            t.kuerze_modell(m, ids)
            neu = m(input_ids=torch.tensor([[3, 4, 5, 1]]), decoder_input_ids=torch.tensor([[0, 4]])).logits
        self.assertEqual(m.config.vocab_size, 6)
        self.assertTrue(torch.allclose(alt, neu, atol=1e-5))

    def test_getrennter_kopf_wie_beim_mt5(self):
        self.pruefe(getrennt=True)

    def test_geteilter_kopf(self):
        self.pruefe(getrennt=False)


@unittest.skipUnless(torch, 'torch und transformers fehlen')
class Trainieren(unittest.TestCase):
    def test_argumente_passen_zur_installierten_fassung(self):
        from transformers import Seq2SeqTrainingArguments
        with tempfile.TemporaryDirectory() as o:
            a = Seq2SeqTrainingArguments(**t.trainingsargumente(o, epochen=1, lr=5e-4, batch=2, akku=1, bf16=False))
            self.assertEqual(a.warmup_steps, 0.05)

    def test_zwei_schritte_mit_kleinem_modell(self):
        import sentencepiece as spm
        from transformers import AutoTokenizer
        with tempfile.TemporaryDirectory() as o:
            korpus = os.path.join(o, 'k.txt')
            with open(korpus, 'w', encoding='utf8') as f:
                f.write('\n'.join(t.quelle(z['eingabe']) + ' ' + z['zieltext'] for z in (zeile(i, i % 2 == 0) for i in range(50))))
            spm.SentencePieceTrainer.train(input=korpus, model_prefix=os.path.join(o, 'spiece'), vocab_size=60, pad_id=0, eos_id=1,
                                           unk_id=2, bos_id=-1, minloglevel=2)
            with open(os.path.join(o, 'tokenizer_config.json'), 'w') as f:
                json.dump({'tokenizer_class': 'T5Tokenizer', 'eos_token': '</s>', 'unk_token': '<unk>', 'pad_token': '<pad>', 'extra_ids': 0}, f)
            tok = AutoTokenizer.from_pretrained(o)
            m = MT5ForConditionalGeneration(MT5Config(vocab_size=len(tok), d_model=16, d_kv=4, d_ff=32, num_layers=1,
                                                      num_decoder_layers=1, num_heads=2, decoder_start_token_id=0))
            zeilen = [zeile(i, i % 2 == 0) for i in range(8)]
            argumente = t.trainingsargumente(os.path.join(o, 'lauf'), epochen=1, lr=1e-3, batch=4, akku=1, bf16=False)
            argumente.update(dataloader_num_workers=0, use_cpu=True)
            trainer = t.baue_trainer(m, tok, zeilen, zeilen[:4], argumente)
            ergebnis = trainer.train()
            self.assertEqual(ergebnis.global_step, 2)


class Erzeugung(unittest.TestCase):
    def test_standard_ist_gierig_mit_sperre_4(self):
        self.assertEqual(t.erzeugungsoptionen([]), {'strahlen': 1, 'sperre': 4, 'wiederholung': 1.0})

    def test_optionen_aus_der_befehlszeile(self):
        o = t.erzeugungsoptionen(['--strahlen', '4', '--sperre', '0', '--wiederholung', '1.2'])
        self.assertEqual(o, {'strahlen': 4, 'sperre': 0, 'wiederholung': 1.2})


class Texte(unittest.TestCase):
    def test_schreibt_texte_fuer_die_pruefung(self):
        with tempfile.TemporaryDirectory() as o:
            pfad = os.path.join(o, 'texte.jsonl')
            t.schreibe_texte(pfad, ['a', 'b'], [' Erster Text. ', 'Zweiter'])
            with open(pfad, encoding='utf8') as f:
                self.assertEqual([json.loads(z) for z in f], [{'id': 'a', 'text': 'Erster Text.'}, {'id': 'b', 'text': 'Zweiter'}])


if __name__ == '__main__':
    unittest.main()
