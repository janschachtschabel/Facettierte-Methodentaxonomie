"""Training und Messung des kleinen Phasentext-Modells (T5-Familie).

Befehle (Einzelheiten in TRAINING.md):
  laengen    <modell> [teil]                 Tokenlängen von Eingabe und Ziel
  kuerzen    <modell> <ziel> [groesse]       Vokabular eines mT5 auf Deutsch kürzen (vocabtrimmer)
  trainieren <modell> <ziel> [vergleich|voll] [--epochen N] [--lr X] [--batch N]
  erzeugen   <modell> <phasen.jsonl> <texte.jsonl> [--strahlen N]
  tempo      <modell> [--kerne 4] [--anzahl 5] [--strahlen N] [--fest TOKENS]

Daten: privater Datensatz JanSchachtschabel/phasentexte-eingaben (Konfiguration phasen)
oder mit DATEN=<ordner> lokale Parquet-Dateien train/validation/test.parquet.
GPU: nur Karte 0. Das Skript setzt CUDA_VISIBLE_DEVICES=0, wenn nichts gesetzt ist.
"""
import json
import os
import random
import statistics
import sys
import time

os.environ.setdefault('CUDA_DEVICE_ORDER', 'PCI_BUS_ID')
os.environ.setdefault('CUDA_VISIBLE_DEVICES', '0')

PRAEFIX = 'phasentext: '
TRENNER = ' | '
DATENSATZ = 'JanSchachtschabel/phasentexte-eingaben'
MAX_EIN = 1024
MAX_AUS = 256
FAKTOR_MATERIAL = 5
VERGLEICH_N = 10_000
SEED = 1


# --- reine Hilfen (getestet) ---

def quelle(eingabe):
    """Eingabe des Modells: festes Präfix, Zeilen durch ein sichtbares Zeichen getrennt.
    Die App muss genau diese Form erzeugen."""
    return PRAEFIX + TRENNER.join(eingabe.split('\n'))


def mit_material(z):
    return '\nMaterial: keines' not in z['eingabe']


def fuers_training(zeilen):
    return [z for z in zeilen if z.get('fuersTraining')]


def gewichte(zeilen, faktor=FAKTOR_MATERIAL, seed=SEED):
    """Zeilen mit Material faktor-mal, alles gemischt."""
    aus = []
    for z in zeilen:
        aus.extend([z] * (faktor if mit_material(z) else 1))
    random.Random(seed).shuffle(aus)
    return aus


def vergleichsauswahl(zeilen, n=VERGLEICH_N, seed=SEED):
    """Alle Zeilen mit Material (höchstens n), der Rest zufällig bis n."""
    rnd = random.Random(seed)
    mit = [z for z in zeilen if mit_material(z)]
    ohne = [z for z in zeilen if not mit_material(z)]
    rnd.shuffle(mit)
    rnd.shuffle(ohne)
    mit = mit[:n]
    return mit + ohne[:n - len(mit)]


def laengen(werte, grenze):
    s = sorted(werte)
    return {'n': len(s), 'median': float(statistics.median(s)), 'p99': s[min(len(s) - 1, int(len(s) * 0.99))],
            'max': s[-1], 'ueberGrenze': sum(w > grenze for w in s)}


def schreibe_texte(pfad, ids, texte):
    with open(pfad, 'w', encoding='utf8') as f:
        for i, text in zip(ids, texte):
            f.write(json.dumps({'id': i, 'text': text.strip()}, ensure_ascii=False) + '\n')


# --- Daten ---

def lade_teil(teil):
    ordner = os.environ.get('DATEN')
    if ordner:
        import pyarrow.parquet as pq
        return pq.read_table(os.path.join(ordner, f'{teil}.parquet')).to_pylist()
    from datasets import load_dataset
    return load_dataset(DATENSATZ, 'phasen', split=teil).to_list()


def option(args, name, standard, typ):
    if name in args:
        return typ(args[args.index(name) + 1])
    return standard


def tokenisiere(tok, zeilen):
    from datasets import Dataset
    ds = Dataset.from_list([{'quelle': quelle(z['eingabe']), 'ziel': z['zieltext']} for z in zeilen])
    return ds.map(lambda b: tok(b['quelle'], text_target=b['ziel'], max_length=MAX_EIN, truncation=True),
                  batched=True, remove_columns=['quelle', 'ziel'])


# --- Befehle ---

def befehl_laengen(modell, teil='validation'):
    from transformers import AutoTokenizer
    tok = AutoTokenizer.from_pretrained(modell)
    zeilen = fuers_training(lade_teil(teil))
    ein = [len(tok(quelle(z['eingabe']))['input_ids']) for z in zeilen]
    aus = [len(tok(text_target=z['zieltext'])['input_ids']) for z in zeilen]
    print(json.dumps({'eingabe': laengen(ein, MAX_EIN), 'ziel': laengen(aus, MAX_AUS)}, indent=1))


def befehl_kuerzen(modell, ziel, groesse='60000'):
    import vocabtrimmer
    vocabtrimmer.VocabTrimmer(modell).trim_vocab(path_to_save=ziel, language='de', target_vocab_size=int(groesse))


def befehl_trainieren(modell, ziel, art='vergleich', *args):
    import torch
    from transformers import (AutoModelForSeq2SeqLM, AutoTokenizer, DataCollatorForSeq2Seq,
                              Seq2SeqTrainer, Seq2SeqTrainingArguments)
    epochen = option(args, '--epochen', 3 if art == 'vergleich' else 4, float)
    lr = option(args, '--lr', 5e-4, float)
    batch = option(args, '--batch', 16, int)
    tok = AutoTokenizer.from_pretrained(modell)
    m = AutoModelForSeq2SeqLM.from_pretrained(modell)
    train = fuers_training(lade_teil('train'))
    if art == 'vergleich':
        train = vergleichsauswahl(train)
    train = gewichte(train)
    val = fuers_training(lade_teil('validation'))
    random.Random(SEED).shuffle(val)
    val = val[:1000]
    print(f'Training {len(train)} Zeilen ({sum(map(mit_material, train))} mit Material), Auswahl {len(val)}', flush=True)
    bf16 = torch.cuda.is_available() and torch.cuda.is_bf16_supported()
    argumente = Seq2SeqTrainingArguments(
        output_dir=ziel, num_train_epochs=epochen, learning_rate=lr, lr_scheduler_type='linear', warmup_ratio=0.05,
        per_device_train_batch_size=batch, per_device_eval_batch_size=batch * 2, weight_decay=0.01,
        bf16=bf16, fp16=False, eval_strategy='epoch', save_strategy='epoch', save_total_limit=2,
        load_best_model_at_end=True, metric_for_best_model='loss', logging_steps=100, report_to=[],
        group_by_length=True, dataloader_num_workers=2, seed=SEED)
    trainer = Seq2SeqTrainer(model=m, args=argumente, train_dataset=tokenisiere(tok, train),
                             eval_dataset=tokenisiere(tok, val), processing_class=tok,
                             data_collator=DataCollatorForSeq2Seq(tok, model=m))
    trainer.train()
    trainer.save_model(os.path.join(ziel, 'bestes'))
    tok.save_pretrained(os.path.join(ziel, 'bestes'))
    with open(os.path.join(ziel, 'verlauf.json'), 'w', encoding='utf8') as f:
        json.dump(trainer.state.log_history, f, indent=1)


def erzeuge(m, tok, eingaben, strahlen=1, batch=16, fest=0):
    """fest > 0 erzwingt genau so viele Ausgabetokens (Tempo ungeübter Modelle)."""
    import torch
    laenge = {'max_new_tokens': fest, 'min_new_tokens': fest} if fest else {'max_new_tokens': MAX_AUS}
    aus = []
    for i in range(0, len(eingaben), batch):
        enc = tok([quelle(e) for e in eingaben[i:i + batch]], return_tensors='pt', padding=True,
                  truncation=True, max_length=MAX_EIN).to(m.device)
        with torch.no_grad():
            ids = m.generate(**enc, num_beams=strahlen, no_repeat_ngram_size=4, **laenge)
        aus.extend(tok.batch_decode(ids, skip_special_tokens=True))
    return aus


def befehl_erzeugen(modell, phasen, texte, *args):
    import torch
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
    tok = AutoTokenizer.from_pretrained(modell)
    m = AutoModelForSeq2SeqLM.from_pretrained(modell).to('cuda' if torch.cuda.is_available() else 'cpu').eval()
    with open(phasen, encoding='utf8') as f:
        zeilen = [json.loads(z) for z in f]
    schreibe_texte(texte, [z['id'] for z in zeilen], erzeuge(m, tok, [z['eingabe'] for z in zeilen], option(args, '--strahlen', 1, int)))


def befehl_tempo(modell, *args):
    import torch
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
    torch.set_num_threads(option(args, '--kerne', 4, int))
    anzahl = option(args, '--anzahl', 5, int)
    tok = AutoTokenizer.from_pretrained(modell)
    m = AutoModelForSeq2SeqLM.from_pretrained(modell).eval()
    zeilen = fuers_training(lade_teil('test'))
    random.Random(SEED).shuffle(zeilen)
    eingaben = [z['eingabe'] for z in zeilen[:anzahl]]
    strahlen, fest = option(args, '--strahlen', 1, int), option(args, '--fest', 0, int)
    erzeuge(m, tok, eingaben[:1], 1, 1, fest)
    start = time.perf_counter()
    texte = [erzeuge(m, tok, [e], strahlen, 1, fest)[0] for e in eingaben]
    dauer = time.perf_counter() - start
    woerter = [len(t.split()) for t in texte]
    eintoks = statistics.median(len(tok(quelle(e))['input_ids']) for e in eingaben)
    print(json.dumps({'modell': modell, 'kerne': torch.get_num_threads(), 'eingabeTokens': eintoks, 'phasen': anzahl, 'sekunden': round(dauer, 2), 'jePhase': round(dauer / anzahl, 2),
                      'woerterMedian': statistics.median(woerter)}, ensure_ascii=False))


BEFEHLE = {'laengen': befehl_laengen, 'kuerzen': befehl_kuerzen, 'trainieren': befehl_trainieren,
           'erzeugen': befehl_erzeugen, 'tempo': befehl_tempo}

if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in BEFEHLE:
        sys.exit(__doc__)
    BEFEHLE[sys.argv[1]](*sys.argv[2:])
