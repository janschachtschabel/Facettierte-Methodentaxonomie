"""Lesereingänge D2: Plan-Maß (verwendete Einzelmethode im Plan) und „passt gut“, ohne gegen mit, gepaart, 2.000 Ziehungen nach Anbieter.

  python auswerten_leser.py <aus.json> <leser.jsonl> […]
"""
import collections
import json
import os
import sys

import numpy as np


def eins(p):
    R, G = collections.defaultdict(dict), {}
    for z in open(p, encoding='utf8'):
        d = json.loads(z)
        R[d['fall']][(d['art'], d['gelesen'])] = d
        G[d['fall']] = d['gruppe']
    out = {}
    for g in (False, True):
        rng = np.random.default_rng(1)
        F = [f for f in R if R[f][('ohne', g)]['einzel']]
        a = np.array([R[f][('ohne', g)]['im_plan'] / R[f][('ohne', g)]['einzel'] for f in F])
        b = np.array([R[f][('mit', g)]['im_plan'] / R[f][('mit', g)]['einzel'] for f in F])
        gr = collections.defaultdict(list)
        for i, f in enumerate(F):
            gr[G[f]].append(i)
        gl = list(gr.values())
        bs = [(b[ii] - a[ii]).mean() for ii in (np.concatenate([gl[j] for j in rng.integers(0, len(gl), len(gl))]) for _ in range(2000))]
        P = [f for f in R if R[f][('ohne', g)]['beurteilt'] and R[f][('mit', g)]['beurteilt']]
        pa = [R[f][('ohne', g)]['gut'] / R[f][('ohne', g)]['beurteilt'] for f in P]
        pb = [R[f][('mit', g)]['gut'] / R[f][('mit', g)]['beurteilt'] for f in P]
        out['gelesen_an' if g else 'gelesen_aus'] = {
            'faelle': len(F), 'ohne': round(100 * float(a.mean()), 2), 'mit': round(100 * float(b.mean()), 2),
            'gegen': [round(100 * float((b - a).mean()), 2), round(100 * float(np.percentile(bs, 2.5)), 2), round(100 * float(np.percentile(bs, 97.5)), 2)],
            'faelle_geaendert': int(((b - a) != 0).sum()),
            'passt_gut_gepaart': [len(P), round(100 * float(np.mean(pa)), 1) if P else None, round(100 * float(np.mean(pb)), 1) if P else None]}
    return out


erg = {os.path.basename(p).removesuffix('.jsonl'): eins(p) for p in sys.argv[2:]}
json.dump(erg, open(sys.argv[1], 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for k, v in erg.items():
    print(k, json.dumps(v, ensure_ascii=False))
