"""G6: Faktoren je Stundenmerkmal für den Methodenwert, geschachtelt nach den Anbieterfalten (falten-a2).

  python g6_faktoren.py <kand.jsonl> <falten-Ordner> <urteile,…> <g1.json> <aus.json> [--ziel=passt_gut|beide] [--schrumpf=0.5]

Je Falte i: G2-Fit (L2-Stärke wie in g1.json) nur an den Wahlmengen der Fälle außerhalb von Falte i; Ziel passt gut oder
beide Zielgrößen gemeinsam (gleiche δ, je Zielgröße eigene Skala des heutigen Werts). Roh-Faktor 1 + δ_j / Skala, dann zur 1
geschrumpft (1 + schrumpf · (roh − 1)) und auf 0,5 bis 2 begrenzt; alle Merkmale. Ausgabe: {falten: {i: {merkmal: λ}},
fall: {fall: i}} für FMT_MERKMAL_FAKTOREN; Falte „alle“ an allen Trainingsfällen (für Fälle außerhalb der Falten und die App).
"""
import glob
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import g1_logit as G  # noqa: E402


def main(kand, falten, quellen, g1, aus, ziel='passt_gut', schrumpf=0.5):
    S, M, Gr, U = G.lade(kand, falten, quellen)
    fold = {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        i = int(os.path.basename(p).split('-')[1].split('.')[0])
        for z in open(p, encoding='utf8'):
            fold[json.loads(z)['fall']] = i
    r = json.load(open(g1, encoding='utf8'))['passt_gut']
    l2 = r['g2']['l2']
    felder = sorted({f for s in S for x in s['k'].values() for f in x[9]})
    out = {'hinweis': __doc__.strip().splitlines()[0], 'ziel': ziel, 'schrumpf': schrumpf, 'grenzen': [0.5, 2], 'l2': l2, 'falten': {}, 'skala': {}, 'roh': {}}
    for i in sorted(set(fold.values())) + ['alle']:
        tr = [s for s in S if fold.get(s['fall']) != i]
        ms, sks = [], []
        for z in (['passt_gut'] if ziel == 'passt_gut' else ['passt_gut', 'verwendet']):
            mz = G.mengen(tr, M, Gr, U, z)
            sk = float(G.fit(mz, lambda m: m[3][:, None], lambda m: np.zeros(len(m[3])))[0][0])
            ms += [m + (sk,) for m in mz]
            sks.append(round(sk, 3))
        Xf = lambda m: np.array([[x.get(f, 0.0) for f in felder] for x in m[4]], float)
        d, _ = G.fit(ms, Xf, lambda m: m[5] * m[3], l2=l2)
        sk = sks[0]
        roh = {f: 1 + float(d[j]) / sk for j, f in enumerate(felder)}
        out['skala'][i] = sks
        out['roh'][i] = {f: round(v, 3) for f, v in roh.items()}
        out['falten'][i] = {f: round(min(2.0, max(0.5, 1 + schrumpf * (v - 1))), 3) for f, v in roh.items()}
        print(i, len(ms), out['skala'][i], out['falten'][i], flush=True)
    out['fall'] = fold
    json.dump(out, open(aus, 'w', encoding='utf8'), ensure_ascii=False)


if __name__ == '__main__':
    opt = {a.split('=')[0][2:]: a.split('=', 1)[1] for a in sys.argv[6:] if a.startswith('--')}
    main(*sys.argv[1:6], ziel=opt.get('ziel', 'passt_gut'), schrumpf=float(opt.get('schrumpf', 0.5)))
