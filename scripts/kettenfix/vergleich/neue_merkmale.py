"""Trägt die 59 neuen Textmerkmale (evaluation/merkmale-texte, G1 bis G3) in ein Trainingspaket ein.

  python scripts/kettenfix/vergleich/neue_merkmale.py <paket> <neuer ordner> <G1-erlaubt.json>=<lesung.jsonl>[,<lesung.jsonl>] [<G2-erlaubt.json>=…]
      [--maske] [--weitere=<fall und text.jsonl> --texte=<texte.jsonl des Pakets>]

Lesungen je Zeile: {"fall", "m": {Merkmal: [Wert oder Liste, Grundlage]}}. Was die Lesung weglässt, steht nicht im Text und wird zum Wert „keine-angabe“: Das Modell
soll auch lernen, wann eine Anfrage nichts dazu sagt. Mit --maske bleibt es stattdessen ohne Etikett (Vergleichslauf). Fälle ohne Lesung behalten ihre Etiketten.
--weitere nimmt Fälle auf, die nicht im Paket stehen: split=train, nur mit den neuen Merkmalen, Feld satz wie angegeben oder „wlo-weitere“. texte.jsonl enthält dann ihre Texte mit.
"""
import collections
import json
import os
import sys

from merkmale_ergaenzen import DATEIEN, lies

OHNE = 'keine-angabe'


def etiketten(m, block, maske=False):
    if fremd := set(m) - {b['id'] for b in block}:
        raise ValueError(f'unbekannte Merkmale: {sorted(fremd)}')
    e = {}
    for b in block:
        k, mehrere = b['id'], b['werteJeText'] == 'n'
        if k in m:
            w = m[k][0]
            if isinstance(w, list) != mehrere or not set(w if mehrere else [w]) <= set(b['werte']):
                raise ValueError(f'{k}: {w}')
            e[k] = sorted(w) if mehrere else w
        elif not maske:
            e[k] = [OHNE] if mehrere else OHNE
    return e


def lade(bloecke, maske):
    neu = collections.defaultdict(dict)
    for erlaubt, dateien in bloecke.items():
        with open(erlaubt, encoding='utf8') as f:
            block = json.load(f)
        gesehen = set()
        for z in (z for d in dateien for z in lies(d)):
            if z['fall'] in gesehen:
                raise ValueError(f'doppelt gelesen: {z["fall"]}')
            gesehen.add(z['fall'])
            try:
                neu[z['fall']].update(etiketten(z['m'], block, maske))
            except ValueError as f:
                raise ValueError(f'{z["fall"]}: {f}') from None
    return neu


def schreibe(ordner, name, zeilen):
    with open(os.path.join(ordner, name), 'w', encoding='utf8', newline='\n') as f:
        f.writelines(json.dumps(z, ensure_ascii=False) + '\n' for z in zeilen)


def baue(paket, ziel, bloecke, maske=False, weitere=None, texte=None):
    faelle = {n: lies(os.path.join(paket, n)) for n in DATEIEN}
    neu = lade(bloecke, maske)
    bekannt = {d['fall'] for ds in faelle.values() for d in ds}
    dazu = [z for z in (lies(weitere) if weitere else []) if z['fall'] in neu and z['fall'] not in bekannt]
    faelle[DATEIEN[0]] += [{'fall': z['fall'], 'split': 'train', 'satz': z.get('satz', 'wlo-weitere'), 'labels': {}} for z in dazu]
    if fremd := neu.keys() - bekannt - {z['fall'] for z in dazu}:
        raise ValueError(f'Kennung nicht im Paket: {sorted(fremd)[:5]}')
    os.makedirs(ziel, exist_ok=True)
    ohne, werte = dict.fromkeys(('train', 'test', 'zurueckgehalten'), 0), collections.defaultdict(collections.Counter)
    for name, ds in faelle.items():
        for d in ds:
            teil = d['split'] if name == DATEIEN[0] else 'zurueckgehalten'
            ohne[teil] += d['fall'] not in neu
            plus = neu.get(d['fall'], {})
            d['labels'] = {**d['labels'], **plus}
            if teil == 'train':
                for k, w in plus.items():
                    werte[k].update(w if isinstance(w, list) else [w])
        schreibe(ziel, name, ds)
    if texte:
        schreibe(ziel, 'texte.jsonl', lies(texte) + [{'fall': z['fall'], 'text': z['text']} for z in dazu])
    bericht = {'ohne_lesung': ohne, 'weitere': len(dazu), 'werte': {k: dict(c.most_common()) for k, c in werte.items()}}
    with open(os.path.join(ziel, 'bericht-neue-merkmale.json'), 'w', encoding='utf8') as f:
        json.dump(bericht, f, ensure_ascii=False, indent=1)
    return bericht


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    schalter = dict((a[2:] + '=').split('=')[:2] for a in sys.argv[1:] if a.startswith('--'))
    alt, neuer, *paare = [a for a in sys.argv[1:] if not a.startswith('--')]
    if set(schalter) - {'maske', 'weitere', 'texte'} or bool(schalter.get('weitere')) != bool(schalter.get('texte')):
        sys.exit(__doc__)
    b = baue(alt, neuer, {p.split('=', 1)[0]: p.split('=', 1)[1].split(',') for p in paare}, 'maske' in schalter, schalter.get('weitere'), schalter.get('texte'))
    print(json.dumps(b, ensure_ascii=False, indent=1))
