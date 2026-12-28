"""Training und Messung des kleinen Phasentext-Modells (T5-Familie).

Befehle (Einzelheiten in TRAINING.md):
  laengen    <modell> [teil]                 Tokenlängen von Eingabe und Ziel
  kuerzen    <modell> <ziel> [groesse]       Vokabular eines mT5 auf die Tokens der Daten kürzen
  trainieren <modell> <ziel> [vergleich|voll] [--epochen N] [--lr X] [--batch N] [--akku N] [--faktor 5]
  erzeugen   <modell> <phasen.jsonl> <texte.jsonl> [--strahlen N] [--sperre N, 0 = aus] [--wiederholung X]
  pruefen    <modell> <ordner> [validation|test] [--anzahl 300] [--material 100] [--strahlen N] [--sperre N, 0 = aus] [--wiederholung X]
  tempo      <modell> [--kerne 4] [--anzahl 5] [--fest TOKENS] [--strahlen N] [--sperre N, 0 = aus] [--wiederholung X]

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


def lateinisches_zeichen(stueck):
    """Einzelnes Zeichen aus lateinischer Schrift, Satz- oder Sonderzeichen (bleibt beim Kürzen immer)."""
    z = stueck.lstrip('\u2581')
    return len(z) <= 1 and (not z or ord(z) < 0x0250 or 0x2000 <= ord(z) < 0x2C00)


def waehle_ids(haeufigkeit, besondere, einzelzeichen, groesse):
    """Zu behaltende Token-Nummern in alter Reihenfolge: besondere, alle Einzelzeichen
    und die groesse häufigsten gesehenen (0 = alle gesehenen)."""
    gesehen = sorted(haeufigkeit, key=lambda i: (-haeufigkeit[i], i))
    if groesse:
        gesehen = gesehen[:groesse]
    return sorted(set(besondere) | set(einzelzeichen) | set(gesehen))


def kuerze_tokenizer_json(daten, ids):
    """tokenizer.json eines Unigram-Tokenizers (T5/mT5) auf ids beschränken und umnummerieren."""
    neu_nr = {alt: neu for neu, alt in enumerate(ids)}
    neu = json.loads(json.dumps(daten))
    neu['model']['vocab'] = [daten['model']['vocab'][i] for i in ids]
    neu['model']['unk_id'] = neu_nr[daten['model']['unk_id']]
    neu['added_tokens'] = [dict(a, id=neu_nr[a['id']]) for a in daten.get('added_tokens', []) if a['id'] in neu_nr]
    for eintrag in (neu.get('post_processor') or {}).get('special_tokens', {}).values():
        eintrag['ids'] = [neu_nr[i] for i in eintrag['ids']]
    return neu


def pruefauswahl(zeilen, n, n_material, seed=SEED):
    """n zufällige Zeilen, dazu so viele mit Material, dass es mindestens n_material sind."""
    rnd = random.Random(seed)
    zeilen = list(zeilen)
    rnd.shuffle(zeilen)
    aus = zeilen[:n]
    fehlen = n_material - sum(map(mit_material, aus))
    if fehlen > 0:
        aus += [z for z in zeilen[n:] if mit_material(z)][:fehlen]
    return aus


def pruefzeile(z):
    """Form, die zieltexte.maengel erwartet; Materialtitel nur, wenn die Eingabe das Material nennt."""
    titel = [m['titel'] for m in z.get('material') or []] if mit_material(z) else []
    return {'id': z['id'], 'bereich': z.get('bereich'), 'eingabe': z['eingabe'], 'material': titel}


def woerter_von(text):
    import re
    return re.findall(r'\w+', text.lower())


def ngramme(text, n=8):
    w = woerter_von(text)
    return {tuple(w[i:i + n]) for i in range(len(w) - n + 1)}


def fremde_ngramme(text, eingabe, bekannt, n=8):
    """Wortfolgen aus Materialbeschreibungen des Trainings, die nicht in der Eingabe stehen."""
    return len((ngramme(text, n) & bekannt) - ngramme(eingabe, n))


def zusammenfassung(funde, mit_mat, texte, fremd):
    import collections
    arten = collections.Counter(f.split(' ')[0] for fs in funde for f in fs)
    mat = [('material fehlt' not in fs) for fs, m in zip(funde, mit_mat) if m]
    return {'n': len(funde), 'ohneMangel': sum(not fs for fs in funde) / len(funde), 'mangel': dict(arten),
            'materialGenannt': sum(mat) / len(mat) if mat else None, 'mitMaterial': len(mat),
            'woerterMedian': statistics.median(len(x.split()) for x in texte), 'mitFremdenWortfolgen': sum(f > 0 for f in fremd)}


def schreibe_texte(pfad, ids, texte):
    with open(pfad, 'w', encoding='utf8') as f:
        for i, text in zip(ids, texte):
            f.write(json.dumps({'id': i, 'text': text.strip()}, ensure_ascii=False) + '\n')


def kuerze_modell(m, ids):
    """Eingabe-Embeddings und Ausgabekopf auf ids beschränken. Ob der Kopf geteilt ist, steht nicht
    verlässlich in der Konfiguration (transformers 5 setzt beim mT5 immer tie_word_embeddings=True,
    lädt einen getrennten Kopf aber getrennt), deshalb wird am Speicher geprüft."""
    import torch
    auswahl = torch.tensor(ids)
    alt = m.get_input_embeddings().weight
    kopf = m.get_output_embeddings()
    geteilt = kopf.weight.data_ptr() == alt.data_ptr()
    neu = torch.nn.Embedding.from_pretrained(alt.data[auswahl].clone(), freeze=False)
    if geteilt:
        m.set_input_embeddings(neu)
        neuer_kopf = torch.nn.Linear(alt.shape[1], len(ids), bias=False)
        neuer_kopf.weight = neu.weight
    else:
        neuer_kopf = torch.nn.Linear(alt.shape[1], len(ids), bias=False)
        neuer_kopf.weight.data = kopf.weight.data[auswahl].clone()
        m.set_input_embeddings(neu)
    m.set_output_embeddings(neuer_kopf)
    m.config.vocab_size = len(ids)
    return m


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


def befehl_kuerzen(modell, ziel, groesse='0'):
    """Behält die Tokens, die in Eingaben und Zieltexten aller Teile vorkommen, dazu alle Einzelzeichen.
    Prüft danach, dass Tokenisierung und Ausgabe des Modells gleich bleiben."""
    import collections
    import tempfile
    import torch
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer, T5TokenizerFast
    tok = AutoTokenizer.from_pretrained(modell)
    m = AutoModelForSeq2SeqLM.from_pretrained(modell).eval()
    zeilen = [z for teil in ('train', 'validation', 'test') for z in lade_teil(teil)]
    texte = [quelle(z['eingabe']) for z in zeilen] + [z['zieltext'] for z in zeilen if z.get('zieltext')]
    haeufig = collections.Counter()
    for i in range(0, len(texte), 1000):
        for ids in tok(texte[i:i + 1000], add_special_tokens=False)['input_ids']:
            haeufig.update(ids)
    with tempfile.TemporaryDirectory() as o:
        tok.save_pretrained(o)
        with open(os.path.join(o, 'tokenizer.json'), encoding='utf8') as f:
            daten = json.load(f)
    vocab = daten['model']['vocab']
    einzel = {i for i, (stueck, _) in enumerate(vocab) if lateinisches_zeichen(stueck)}
    besondere = {tok.pad_token_id, tok.eos_token_id, tok.unk_token_id}
    ids = waehle_ids(haeufig, besondere, einzel, int(groesse))
    os.makedirs(ziel, exist_ok=True)
    pfad = os.path.join(ziel, 'tokenizer.json')
    with open(pfad, 'w', encoding='utf8') as f:
        json.dump(kuerze_tokenizer_json(daten, ids), f, ensure_ascii=False)
    neu_tok = T5TokenizerFast(tokenizer_file=pfad, eos_token='</s>', unk_token='<unk>', pad_token='<pad>', extra_ids=0)
    kuerze_modell(m, ids)
    m.save_pretrained(ziel)
    neu_tok.save_pretrained(ziel)
    # Probe: gleiche Stücke, gleiche Ausgabe
    neu_nr = {alt: neu for neu, alt in enumerate(ids)}
    probe = random.Random(SEED).sample(texte, 200)
    gleich = sum([neu_nr.get(i, -1) for i in tok(p)['input_ids']] == neu_tok(p)['input_ids'] for p in probe)
    alt = AutoModelForSeq2SeqLM.from_pretrained(modell).eval()
    neu = AutoModelForSeq2SeqLM.from_pretrained(ziel).eval()
    with torch.no_grad():
        a = alt.generate(**tok(probe[:3], return_tensors='pt', padding=True), max_new_tokens=20)
        b = neu.generate(**neu_tok(probe[:3], return_tensors='pt', padding=True), max_new_tokens=20)
    ausgabe_gleich = tok.batch_decode(a, skip_special_tokens=True) == neu_tok.batch_decode(b, skip_special_tokens=True)
    print(json.dumps({'alt': len(vocab), 'neu': len(ids), 'gesehen': len(haeufig), 'tokenisierungGleich': f'{gleich}/200',
                      'ausgabeGleich': ausgabe_gleich, 'parameter': sum(p.numel() for p in neu.parameters())}))


def trainingsargumente(ziel, epochen, lr, batch, akku, bf16):
    """Argumente für Seq2SeqTrainingArguments (transformers 5: warmup_steps < 1 ist ein Anteil,
    train_sampling_strategy ersetzt group_by_length)."""
    return dict(
        output_dir=ziel, num_train_epochs=epochen, learning_rate=lr, lr_scheduler_type='linear', warmup_steps=0.05,
        per_device_train_batch_size=batch, gradient_accumulation_steps=akku, per_device_eval_batch_size=batch * 2,
        weight_decay=0.01, bf16=bf16, fp16=False, eval_strategy='epoch', save_strategy='epoch', save_total_limit=2,
        load_best_model_at_end=True, metric_for_best_model='loss', logging_steps=100, report_to=[],
        train_sampling_strategy='group_by_length', dataloader_num_workers=2, seed=SEED)


def baue_trainer(m, tok, train, val, argumente):
    from transformers import DataCollatorForSeq2Seq, Seq2SeqTrainer, Seq2SeqTrainingArguments
    return Seq2SeqTrainer(model=m, args=Seq2SeqTrainingArguments(**argumente), train_dataset=tokenisiere(tok, train),
                          eval_dataset=tokenisiere(tok, val), processing_class=tok,
                          data_collator=DataCollatorForSeq2Seq(tok, model=m))


def befehl_trainieren(modell, ziel, art='vergleich', *args):
    import torch
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
    epochen = option(args, '--epochen', 3 if art == 'vergleich' else 4, float)
    lr = option(args, '--lr', 5e-4, float)
    batch = option(args, '--batch', 16, int)
    akku = option(args, '--akku', 1, int)
    faktor = option(args, '--faktor', FAKTOR_MATERIAL, int)
    tok = AutoTokenizer.from_pretrained(modell)
    m = AutoModelForSeq2SeqLM.from_pretrained(modell)
    train = fuers_training(lade_teil('train'))
    if art == 'vergleich':
        train = vergleichsauswahl(train)
    print(f'{len(train)} Phasen, davon {sum(map(mit_material, train))} mit Material', flush=True)
    train = gewichte(train, faktor)
    val = fuers_training(lade_teil('validation'))
    random.Random(SEED).shuffle(val)
    val = val[:1000]
    print(f'Training {len(train)} Zeilen nach Gewichtung ({sum(map(mit_material, train))} mit Material), Auswahl {len(val)}', flush=True)
    bf16 = torch.cuda.is_available() and torch.cuda.is_bf16_supported()
    trainer = baue_trainer(m, tok, train, val, trainingsargumente(ziel, epochen, lr, batch, akku, bf16))
    trainer.train()
    trainer.save_model(os.path.join(ziel, 'bestes'))
    tok.save_pretrained(os.path.join(ziel, 'bestes'))
    with open(os.path.join(ziel, 'verlauf.json'), 'w', encoding='utf8') as f:
        json.dump(trainer.state.log_history, f, indent=1)


def erzeugungsoptionen(args):
    """Suchbreite, Sperre für wiederholte Wortfolgen (Tokens, 0 = aus) und Wiederholungsstrafe."""
    return {'strahlen': option(args, '--strahlen', 1, int), 'sperre': option(args, '--sperre', 4, int),
            'wiederholung': option(args, '--wiederholung', 1.0, float)}


def erzeuge(m, tok, eingaben, strahlen=1, batch=16, fest=0, sperre=4, wiederholung=1.0):
    """fest > 0 erzwingt genau so viele Ausgabetokens (Tempo ungeübter Modelle)."""
    import torch
    laenge = {'max_new_tokens': fest, 'min_new_tokens': fest} if fest else {'max_new_tokens': MAX_AUS}
    aus = []
    for i in range(0, len(eingaben), batch):
        enc = tok([quelle(e) for e in eingaben[i:i + batch]], return_tensors='pt', padding=True,
                  truncation=True, max_length=MAX_EIN).to(m.device)
        with torch.no_grad():
            ids = m.generate(**enc, num_beams=strahlen, no_repeat_ngram_size=sperre,
                             repetition_penalty=wiederholung, **laenge)
        aus.extend(tok.batch_decode(ids, skip_special_tokens=True))
    return aus


def befehl_erzeugen(modell, phasen, texte, *args):
    import torch
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
    tok = AutoTokenizer.from_pretrained(modell)
    m = AutoModelForSeq2SeqLM.from_pretrained(modell).to('cuda' if torch.cuda.is_available() else 'cpu').eval()
    with open(phasen, encoding='utf8') as f:
        zeilen = [json.loads(z) for z in f]
    schreibe_texte(texte, [z['id'] for z in zeilen], erzeuge(m, tok, [z['eingabe'] for z in zeilen], **erzeugungsoptionen(args)))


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
    o, fest = erzeugungsoptionen(args), option(args, '--fest', 0, int)
    erzeuge(m, tok, eingaben[:1], batch=1, fest=fest, **o)
    start = time.perf_counter()
    texte = [erzeuge(m, tok, [e], batch=1, fest=fest, **o)[0] for e in eingaben]
    dauer = time.perf_counter() - start
    woerter = [len(t.split()) for t in texte]
    eintoks = statistics.median(len(tok(quelle(e))['input_ids']) for e in eingaben)
    print(json.dumps({'modell': modell, 'kerne': torch.get_num_threads(), **o, 'eingabeTokens': eintoks, 'phasen': anzahl, 'sekunden': round(dauer, 2), 'jePhase': round(dauer / anzahl, 2),
                      'woerterMedian': statistics.median(woerter)}, ensure_ascii=False))


def befehl_pruefen(modell, ziel, teil='validation', *args):
    """Texte für eine feste Auswahl erzeugen und ohne Sprachmodell prüfen. Wählen nur an validation,
    test erst für das fertige Modell."""
    import torch
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
    from zieltexte import maengel
    n, n_mat = option(args, '--anzahl', 300, int), option(args, '--material', 100, int)
    tok = AutoTokenizer.from_pretrained(modell)
    m = AutoModelForSeq2SeqLM.from_pretrained(modell).to('cuda' if torch.cuda.is_available() else 'cpu').eval()
    zeilen = pruefauswahl(fuers_training(lade_teil(teil)), n, n_mat)
    bekannt = set()
    for z in lade_teil('train'):
        for mat in z.get('material') or []:
            bekannt |= ngramme(mat.get('beschreibung') or '')
    texte = erzeuge(m, tok, [z['eingabe'] for z in zeilen], **erzeugungsoptionen(args))
    phasen = [pruefzeile(z) for z in zeilen]
    funde = [maengel(x, p) for x, p in zip(texte, phasen)]
    fremd = [fremde_ngramme(x, z['eingabe'], bekannt) for x, z in zip(texte, zeilen)]
    os.makedirs(ziel, exist_ok=True)
    schreibe_texte(os.path.join(ziel, 'texte.jsonl'), [z['id'] for z in zeilen], texte)
    with open(os.path.join(ziel, 'phasen.jsonl'), 'w', encoding='utf8') as f:
        for p, z in zip(phasen, zeilen):
            f.write(json.dumps(dict(p, zieltext=z['zieltext']), ensure_ascii=False) + '\n')
    with open(os.path.join(ziel, 'funde.jsonl'), 'w', encoding='utf8') as f:
        for z, fs, fr in zip(zeilen, funde, fremd):
            f.write(json.dumps({'id': z['id'], 'funde': fs, 'fremd': fr}, ensure_ascii=False) + '\n')
    ergebnis = dict(zusammenfassung(funde, [bool(p['material']) for p in phasen], texte, fremd), modell=modell, teil=teil, erzeugung=erzeugungsoptionen(args))
    with open(os.path.join(ziel, 'ergebnis.json'), 'w', encoding='utf8') as f:
        json.dump(ergebnis, f, ensure_ascii=False, indent=1)
    print(json.dumps(ergebnis, ensure_ascii=False))


BEFEHLE = {'pruefen': befehl_pruefen, 'laengen': befehl_laengen, 'kuerzen': befehl_kuerzen, 'trainieren': befehl_trainieren,
           'erzeugen': befehl_erzeugen, 'tempo': befehl_tempo}

if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in BEFEHLE:
        sys.exit(__doc__)
    BEFEHLE[sys.argv[1]](*sys.argv[2:])
