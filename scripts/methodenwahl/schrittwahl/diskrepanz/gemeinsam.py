"""Gemeinsames Urteil (K1): je WLO-Beitrag, dessen Plan sich zwischen Basis und Fassung ändert, alle Methoden beider Pläne in einem Aufruf.

  python gemeinsam.py eingaben <eingaben-wlo.jsonl> <basis.jsonl> <fassung.jsonl,…> <aus-eingaben.jsonl> [--d2] [--variante=C]
      Eingabe für urteile.py (Kandidaten gemischt, Seed 42; Zeilen aus allen vorhandenen Eingabedateien neben eingaben-wlo.jsonl).
  python gemeinsam.py werte <urteile-gemeinsam.jsonl> <urteile,…> <basis.jsonl> <fassung.jsonl> [--d2] [--variante=C]
      passt gut der Fassung gegen die Basis: bisheriges Verfahren (alle Urteile, je Methode das höchste) und gemeinsam (geänderte
      Beiträge nur aus dem gemeinsamen Urteil). Bereich: 2.000 Ziehungen über Anbieter, gepaart, Seed 42. Nur Maße.
"""
import collections, glob, json, os, random, sys
import numpy as np
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
arg = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = dict((a[2:].split('=', 1) + [''])[:2] for a in sys.argv[1:] if a.startswith('--'))


def plaene(p):
    v = opt.get('variante')
    return {d['fall']: d for d in zeilen(p) if (v is None or d.get('v') == v) and (('d2' not in opt) or d.get('d2'))}


def boot(gr, zv, nv, zb, nb):
    g, gi = np.unique(np.array(gr, dtype=object).astype(str), return_inverse=True)
    S = lambda a: np.bincount(gi, weights=np.asarray(a, float), minlength=len(g))
    Zv, Nv, Zb, Nb = S(zv), S(nv), S(zb), S(nb); r = np.random.default_rng(42); d = []
    for _ in range(2000):
        c = np.bincount(r.integers(0, len(g), len(g)), minlength=len(g)); d.append(100 * ((c @ Zv) / max(c @ Nv, 1e-9) - (c @ Zb) / max(c @ Nb, 1e-9)))
    lo, hi = np.percentile(d, [2.5, 97.5])
    return [round(float(100 * (Zv.sum() / Nv.sum() - Zb.sum() / Nb.sum())), 2), round(float(lo), 2), round(float(hi), 2)]


if arg[0] == 'eingaben':
    ein, basis, fass, aus = arg[1:5]
    B = plaene(basis); Vs = [plaene(p) for p in fass.split(',')]
    zeile = {}
    wurzel = os.path.dirname(ein)
    for p in glob.glob(os.path.join(wurzel, '*eingaben*.jsonl')) + glob.glob(os.path.join(wurzel, 'schrittwahl', '**', '*eingaben*.jsonl'), recursive=True):
        for d in zeilen(p):
            if isinstance(d.get('kandidaten'), dict):
                zeile.update(d['kandidaten'])
    E = {d['fall']: d for d in zeilen(ein)}
    r = random.Random(42); out = []; fehl = set()
    for f in sorted(B):
        if all(V.get(f, B[f])['plan'] == B[f]['plan'] for V in Vs):
            continue
        ks = sorted(set(B[f]['plan']).union(*[set(V[f]['plan']) for V in Vs if f in V]))
        fehl |= {k for k in ks if k not in zeile}; ks = [k for k in ks if k in zeile]; r.shuffle(ks)
        e = dict(E[f]); e['kandidaten'] = {k: zeile[k] for k in ks}; e['phasen'] = [{'nr': 0, 'text': E[f]['phasen'][0]['text'], 'k': ks}]
        out.append(e)
    open(aus, 'w', encoding='utf8').writelines(json.dumps(e, ensure_ascii=False) + '\n' for e in out)
    print(json.dumps({'beitraege': len(out), 'paare': sum(len(e['phasen'][0]['k']) for e in out), 'ohne_zeile': sorted(fehl)}))
else:
    gem, urt, basis, fass = arg[1:5]
    U = collections.defaultdict(dict)
    for p in urt.split(','):
        if os.path.exists(p):
            for d in zeilen(p):
                for k, v in d['phasen'][0]['u'].items():
                    U[d['fall']][k] = max(int(v), U[d['fall']].get(k, -1))
    G = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in zeilen(gem)}
    B = plaene(basis); V = plaene(fass); F = sorted(set(B) & set(V)); gr = [B[f]['gruppe'] for f in F]
    def pg(S, UU):
        z, n = [], []
        for f in F:
            u = UU(f); p = [k for k in S[f]['plan'] if k in u]; z.append(sum(u[k] == 2 for k in p)); n.append(len(p))
        return z, n
    geaendert = [f for f in F if B[f]['plan'] != V[f]['plan']]
    print(json.dumps({'faelle': len(F), 'geaendert': len(geaendert), 'davon_gemeinsam_beurteilt': sum(f in G for f in geaendert),
                      'passt_gut_bisher': boot(gr, *pg(V, lambda f: U[f]), *pg(B, lambda f: U[f])),
                      'passt_gut_gemeinsam': boot(gr, *pg(V, lambda f: G.get(f, U[f])), *pg(B, lambda f: G.get(f, U[f])))}))
