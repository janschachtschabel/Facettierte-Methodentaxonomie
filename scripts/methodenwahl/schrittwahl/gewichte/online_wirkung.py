"""ONLINE_TERMIN: Wirkung der Lesung „online nur als Termin“ auf die verwendeten Methoden, WLO-Trainingsbeiträge.

  python online_wirkung.py <aus.json> <vorher.jsonl> <nachher.jsonl> [--regel=kk:rahmen:nicht vorgesehen für: Distanz]

Eingaben: messen.mts --verbleib (M1 mit Text) mit dem lokalen Messpunkt, vorher (7bcbf3ea) und nachher (9b4e142f bzw. d5ec4e81),
gleiche Fälle. Einordnung wie h2_gruende.py. Gezählt: verwendete Einzelmethoden, die vorher an der Regel scheitern; wo sie nachher
stehen (im Plan, Kandidat gesperrt oder zurückgestellt, überstimmt, kein Kandidat mit anderem Grund); Fälle, in denen die Regel
vorher und nachher greift; Maß 1 gepaart (2.000 Ziehungen über Anbieter, Seed 42); Pläne gleich. Nur Zählungen und Kennungen.
"""
import collections
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dauer'))
from g0_verbleib import endstand  # noqa: E402
from h2_gruende import regeln_von  # noqa: E402
from auswerten_dauer import anteil, differenz  # noqa: E402

argv = sys.argv[1:]
opt = dict(a[2:].split('=', 1) for a in argv if a.startswith('--'))
aus, vor_p, nach_p = [a for a in argv if not a.startswith('--')]
REGEL = opt.get('regel', 'kk:rahmen:nicht vorgesehen für: Distanz')


def lies(p):
    out = {}
    for z in open(p, encoding='utf8'):
        if z.strip():
            d = json.loads(z)
            if d.get('verbleib'):
                out[d['fall']] = d
    return out


def stand(d):
    je = endstand(d['verbleib'])
    return {k: regeln_von(k, d['plan'], je) for k in d['verbleib']['ziele']}


V, N = lies(vor_p), lies(nach_p)
F = sorted(set(V) & set(N))
betroffen, faelle_v, faelle_n, wohin = [], set(), set(), collections.Counter()
methoden = collections.Counter()
for f in F:
    sv, sn = stand(V[f]), stand(N[f])
    if any(r == REGEL for _, rs in sv.values() for r, *_ in rs):
        faelle_v.add(f)
    if any(r == REGEL for _, rs in sn.values() for r, *_ in rs):
        faelle_n.add(f)
    for k, (st, rs) in sv.items():
        if not any(r == REGEL for r, *_ in rs):
            continue
        st2, rs2 = sn.get(k, ('fehlt', []))
        g2 = sorted({r for r, *_ in rs2})
        ziel = 'im_plan' if st2 == 'im_plan' else ('noch_' + REGEL.split(':')[0]) if REGEL in g2 else st2
        wohin[ziel] += 1
        methoden[k] += 1
        betroffen.append((f, k, ziel, g2))
gr = np.array([V[f].get('gruppe') or f for f in F])
tv = np.array([V[f]['im_plan'] for f in F], float)
tn = np.array([N[f]['im_plan'] for f in F], float)
n1 = np.array([V[f]['einzel'] for f in F], float)
andere = collections.Counter(r for *_, z, g2 in betroffen if z not in ('im_plan',) for r in g2)
erg = {'hinweis': 'ONLINE_TERMIN (raum digital, raumzeit distanz nur bei Online-/Fern-Termin) gegen die alte Lesung; WLO-Trainings'
                  'beiträge, M1 mit Text; Rechnung scripts/methodenwahl/schrittwahl/gewichte/online_wirkung.py.',
       'regel': REGEL, 'faelle': len(F), 'faelle_regel_vorher': len(faelle_v), 'faelle_regel_nachher': len(faelle_n),
       'methoden_vorher_an_regel': len(betroffen), 'nachher': dict(wohin.most_common()),
       'nachher_andere_gruende': dict(andere.most_common(15)), 'methoden': dict(methoden.most_common()),
       'mass1': {'vorher': anteil(tv, n1, gr), 'nachher': anteil(tn, n1, gr), 'differenz': differenz(tn, n1, tv, n1, gr)},
       'plan_gleich': round(100 * float(np.mean([V[f]['plan'] == N[f]['plan'] for f in F])), 1),
       'plan_gleich_in_faellen_der_regel': round(100 * float(np.mean([V[f]['plan'] == N[f]['plan'] for f in sorted(faelle_v)])), 1) if faelle_v else None}
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps(erg, ensure_ascii=False, indent=1)[:3000])
