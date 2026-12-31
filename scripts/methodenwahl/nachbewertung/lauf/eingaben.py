"""Reihenfolge und Eingaben für urteile.py.

  python eingaben.py reihenfolge            -> ../reihenfolge.txt (Portion<Tab>Fall), ../reihenfolge-wlo.txt
  python eingaben.py teil <n> <aus.jsonl>   -> faelle der ersten n Abläufe in Reihenfolge (für kandidaten.mts)
  python eingaben.py bauen <texte> <kandidaten> <reihenfolge> <aus>   -> eingaben in Reihenfolge, nur Fälle mit Kandidaten
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orte  # noqa: E402
D = orte.daten()
sys.path.insert(0, orte.WURZEL + 'evaluation/merkmale-texte')
import portionen as P  # noqa: E402


def zeilen(p):
    with open(p, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def reihenfolge():
    fs = zeilen(os.path.join(D, 'faelle.jsonl'))
    ps = P.je_stufe([(f['fall'], f'{f["fall"][2:4]} {(f["m"].get("kette") or ["keine"])[0]}') for f in fs])
    with open(os.path.join(D, 'reihenfolge.txt'), 'w', encoding='utf8') as o:
        for i, p in enumerate(ps, 1):
            p = list(p)
            random.Random(42 + i).shuffle(p)  # Stufen gemischt, damit auch ein Halt mitten in der Portion ausgewogen bleibt
            for x in p:
                o.write(f'{i}\t{x}\n')
    print('Portionen', [len(p) for p in ps])
    w = sorted(f['fall'] for f in zeilen(os.path.join(D, 'faelle-wlo.jsonl')))
    random.Random(42).shuffle(w)
    with open(os.path.join(D, 'reihenfolge-wlo.txt'), 'w', encoding='utf8') as o:
        for x in w:
            o.write(f'1\t{x}\n')


def ordnung(p):
    with open(p, encoding='utf8') as f:
        return [z.split('\t')[1].strip() for z in f if z.strip()]


def teil(n, aus, quelle='faelle.jsonl', rf='reihenfolge.txt'):
    erste = ordnung(os.path.join(D, rf))[:n]
    fs = {f['fall']: f for f in zeilen(os.path.join(D, quelle))}
    with open(aus, 'w', encoding='utf8') as o:
        for x in erste:
            o.write(json.dumps(fs[x], ensure_ascii=False) + '\n')


def bauen(texte, kand, rf, aus):
    t = {d['fall']: d for d in zeilen(texte)}
    k = {d['fall']: d for d in zeilen(kand)}
    n = 0
    with open(aus, 'w', encoding='utf8') as o:
        for x in ordnung(rf):
            if x not in k:
                continue
            tx = {p['nr']: p['text'] for p in t[x]['phasen']}
            o.write(json.dumps({'fall': x, 'kopf': t[x]['kopf'], 'kandidaten': k[x]['kandidaten'],
                                'phasen': [{'nr': p['nr'], 'text': tx[p['nr']], 'k': p['k']} for p in k[x]['phasen']]}, ensure_ascii=False) + '\n')
            n += 1
    print(aus, n)


if __name__ == '__main__':
    b = sys.argv[1]
    if b == 'reihenfolge':
        reihenfolge()
    elif b == 'teil':
        teil(int(sys.argv[2]), sys.argv[3], *sys.argv[4:])
    else:
        bauen(*sys.argv[2:6])
