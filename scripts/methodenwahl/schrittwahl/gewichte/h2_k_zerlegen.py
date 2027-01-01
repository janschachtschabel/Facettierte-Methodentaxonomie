"""H2: Beitrag jeder berichtigten Katalogangabe zu K (Maß 1, WLO-Training): K gegen K mit dieser einen Angabe zurückgenommen.

  python h2_k_zerlegen.py <K.jsonl> <heute.jsonl> <rueck-ordner> <aus.json>

rueck-ordner: je Angabe <nr>-<methode>-<feld>.jsonl (messen.mts, Kern dadd0f40 mit der Angabe aus 803d59e9). Beitrag = Maß 1 (K)
− Maß 1 (K ohne die Angabe), gepaart, 2.000 Ziehungen über Anbieter, Seed 42. Dazu je Anbieter: K gegen heute ohne diesen Anbieter.
"""
import glob
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'dauer'))
from auswerten_dauer import differenz  # noqa: E402

k_p, h_p, ordner, aus = sys.argv[1:5]
lies = lambda p: {d['fall']: d for d in (json.loads(z) for z in open(p, encoding='utf8') if z.strip())}
K, H = lies(k_p), lies(h_p)
F = sorted(K)
G = [K[f]['gruppe'] for f in F]
arr = lambda S, k, fs=F: np.array([S[f][k] for f in fs], float)
out = {'hinweis': __doc__.strip().split('\n')[0], 'faelle': len(F), 'K_gegen_heute': differenz(arr(K, 'im_plan'), arr(K, 'einzel'), arr(H, 'im_plan'), arr(H, 'einzel'), G),
       'je_angabe': {}, 'ohne_anbieter': {}}
for p in sorted(glob.glob(os.path.join(ordner, '*.jsonl'))):
    R = lies(p)
    if len(R) != len(K):
        continue
    name = os.path.basename(p)[3:-6]
    out['je_angabe'][name] = {'beitrag_mass1': differenz(arr(K, 'im_plan'), arr(K, 'einzel'), arr(R, 'im_plan'), arr(R, 'einzel'), G),
                              'plaene_anders': sum(K[f]['plan'] != R[f]['plan'] for f in F)}
groesse = {}
for g in G:
    groesse[g] = groesse.get(g, 0) + 1
for g in sorted(groesse, key=lambda x: -groesse[x])[:3]:
    fs = [f for f in F if K[f]['gruppe'] != g]
    gg = [K[f]['gruppe'] for f in fs]
    out['ohne_anbieter'][f'ohne {g} ({groesse[g]} Fälle)'] = differenz(arr(K, 'im_plan', fs), arr(K, 'einzel', fs), arr(H, 'im_plan', fs), arr(H, 'einzel', fs), gg)
json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
