"""Widerspruchsfälle zwischen Musterlösung (Gold) und Opus-Lesung der Kette: ziehen und blinde Urteile auswerten.

  python scripts/kettenfix/vergleich/widerspruch.py ziehen     # schreibt faelle.jsonl und ketten.json
  python scripts/kettenfix/vergleich/widerspruch.py auswerten <name> [<name> …]     # liest urteile/<name>.jsonl

Ordner: evaluation/kettenfix/widerspruch. Widerspruch heißt: Opus nennt eine Kette, die im Gold weder als beste noch als auch gut steht. faelle.jsonl nennt je
Fall die zwei Ketten als A und B ohne Herkunft, jede Herkunft steht gleich oft vorn. Texte liegen nicht im Repo.
"""
import json
import os
import random
import sys

from merkmale_messen import E, WURZEL, lies
from verlust import bereich

ORDNER = os.path.join(E, 'widerspruch')
ANZAHL, SEED = 40, 2612


def gold_alle():
    return {**lies(E, 'ketten-gold.jsonl'), **lies(E, 'synth', 'ketten-gold.jsonl')}


def widersprueche(gold, opus):
    return sorted(f for f, o in opus.items() if f in gold and not gold[f]['passt_keine'] and o['kette'] not in [gold[f]['beste'], *gold[f]['auch_gut']])


def ziehe(gold, opus, anzahl):
    r = random.Random(SEED)
    faelle = r.sample(widersprueche(gold, opus), anzahl)
    vorn = [i % 2 == 0 for i in range(anzahl)]
    r.shuffle(vorn)
    return [dict(zip(('fall', 'A', 'B'), (f, *((g, o) if v else (o, g))))) for f, v in zip(faelle, vorn) for g, o in [(gold[f]['beste'], opus[f]['kette'])]]


def auswerten(faelle, urteile, gold):
    out = {'gold': 0, 'opus': 0, 'gleich': 0, 'keine': 0, 'erste': 0, 'n': 0}
    for x in faelle:
        wahl = urteile[x['fall']]
        out['n'] += 1
        out['erste'] += wahl == 'A'
        out[wahl if wahl in ('gleich', 'keine') else 'gold' if x[wahl] == gold[x['fall']]['beste'] else 'opus'] += 1
    return out


def main(befehl, *namen):
    gold = gold_alle()
    if befehl == 'ziehen':
        opus = lies(E, 'parameterlisten', 'lesungen', 'TK.jsonl')
        faelle = ziehe(gold, opus, ANZAHL)
        with open(os.path.join(ORDNER, 'faelle.jsonl'), 'w', encoding='utf8', newline='\n') as f:
            f.writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in faelle)
        with open(os.path.join(WURZEL, 'data', 'ketten.json'), encoding='utf8') as f:
            daten = json.load(f)
        genannt = {x[s] for x in faelle for s in 'AB'}
        ketten = {k['id']: {'name': k['label'], 'schritte': [s['label'] for s in k['schritte']]} for k in (daten['ketten'] if isinstance(daten, dict) else daten) if k['id'] in genannt}
        assert set(ketten) == genannt, genannt - set(ketten)
        with open(os.path.join(ORDNER, 'ketten.json'), 'w', encoding='utf8', newline='\n') as f:
            json.dump(ketten, f, ensure_ascii=False, indent=1)
            f.write('\n')
        print(f'{len(widersprueche(gold, opus))} Widersprüche unter {len(opus)} Fällen, {len(faelle)} gezogen, {len(ketten)} Ketten')
        return
    faelle = list(lies(ORDNER, 'faelle.jsonl').values())
    alle = {n: {f: d['wahl'] for f, d in lies(ORDNER, 'urteile', f'{n}.jsonl').items()} for n in namen}
    ergebnis = {}
    for n, u in alle.items():
        r = auswerten(faelle, u, gold)
        entschieden = [x for x in faelle if u[x['fall']] in 'AB']
        fuer_opus = [int(x[u[x['fall']]] != gold[x['fall']]['beste']) for x in entschieden]
        # Prozent mit 95-%-Bereich
        r['anteil_opus_unter_entschiedenen'] = bereich(fuer_opus) if fuer_opus else None
        ergebnis[n] = r
    if len(alle) == 2:
        a, b = alle.values()
        ergebnis['gleiches_urteil'] = sum(a[x['fall']] == b[x['fall']] for x in faelle)
    print(json.dumps(ergebnis, ensure_ascii=False, indent=1))
    with open(os.path.join(ORDNER, 'ergebnis.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump(ergebnis, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in ('ziehen', 'auswerten'):
        sys.exit(__doc__)
    main(*sys.argv[1:])
