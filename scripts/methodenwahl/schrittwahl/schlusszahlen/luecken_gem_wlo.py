"""Gemeinsame Nachbeurteilung an WLO-Beiträgen: je Beitrag der Stichprobe alle Methoden der Pläne aller genannten Läufe in einem
Aufruf (gemischt, Seed 42), auch wenn die Pläne gleich sind, damit die Abdeckung vollständig ist.
  python gem_wlo.py eingaben <eingaben-wlo.jsonl> <stichprobe.json> <lauf.jsonl,…> <aus-eingaben.jsonl>
  python gem_wlo.py werte <urteile.jsonl> <stichprobe.json> <basis.jsonl> <fassung.jsonl> [<aus.json>]
    Maß 1 und passt gut der Fassung gegen die Basis, gepaart, Bereich über Anbieter (2.000 Ziehungen, Seed 42), Abdeckung je Lauf."""
import glob, json, os, random, sys
import numpy as np
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
a = sys.argv[1:]
plaene = lambda p, S: {d['fall']: d for d in zeilen(p) if d['fall'] in S}
if a[0] == 'eingaben':
    ein, st, laeufe, aus = a[1:5]; S = set(json.load(open(st)))
    Ls = [plaene(p, S) for p in laeufe.split(',')]
    zeile = {}
    w = os.path.dirname(ein)
    for p in glob.glob(os.path.join(w, '*eingaben*.jsonl')) + glob.glob(os.path.join(w, 'schrittwahl', '**', '*eingaben*.jsonl'), recursive=True):
        if os.path.abspath(p) == os.path.abspath(aus): continue
        for d in zeilen(p):
            if isinstance(d.get('kandidaten'), dict): zeile.update(d['kandidaten'])
    E = {d['fall']: d for d in zeilen(ein)}
    r = random.Random(42); out = []; fehl = set()
    for f in sorted(S):
        ks = sorted(set().union(*[set(L[f]['plan']) for L in Ls if f in L]))
        fehl |= {k for k in ks if k not in zeile}; ks = [k for k in ks if k in zeile]; r.shuffle(ks)
        if not ks: continue
        e = dict(E[f]); e['kandidaten'] = {k: zeile[k] for k in ks}; e['phasen'] = [{'nr': 0, 'text': E[f]['phasen'][0]['text'], 'k': ks}]
        out.append(e)
    open(aus, 'w', encoding='utf8').writelines(json.dumps(e, ensure_ascii=False) + '\n' for e in out)
    print(json.dumps({'beitraege': len(out), 'paare': sum(len(e['phasen'][0]['k']) for e in out), 'ohne_zeile': sorted(fehl)}))
else:
    urt, st, basis, fass = a[1:5]; S = set(json.load(open(st)))
    U = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in zeilen(urt)}
    B = plaene(basis, S); V = plaene(fass, S); F = sorted(set(B) & set(V))
    g, gi = np.unique([B[f]['gruppe'] for f in F], return_inverse=True)
    rng = np.random.default_rng(42); Z = [np.bincount(rng.integers(0, len(g), len(g)), minlength=len(g)) for _ in range(2000)]
    sm = lambda x: np.bincount(gi, weights=np.asarray(x, float), minlength=len(g))
    def zn(R, art):
        if art == 'mass1': return [R[f]['im_plan'] for f in F], [R[f]['einzel'] for f in F]
        z, n = [], []
        for f in F:
            u = U.get(f, {}); p = [k for k in R[f]['plan'] if k in u]; z.append(sum(u[k] == 2 for k in p)); n.append(len(p))
        return z, n
    o = {'faelle': len(F), 'anbieter': len(g), 'plan_gleich': round(100 * np.mean([B[f]['plan'] == V[f]['plan'] for f in F]), 1)}
    for art in ('mass1', 'passt_gut'):
        (zv, nv), (zb, nb) = zn(V, art), zn(B, art); Zv, Nv, Zb, Nb = sm(zv), sm(nv), sm(zb), sm(nb)
        d = [100 * ((c @ Zv) / (c @ Nv) - (c @ Zb) / (c @ Nb)) for c in Z]
        o[art] = [round(100 * (Zv.sum() / Nv.sum() - Zb.sum() / Nb.sum()), 2), round(float(np.percentile(d, 2.5)), 2), round(float(np.percentile(d, 97.5)), 2)]
        o[art + '_basis'] = round(100 * Zb.sum() / Nb.sum(), 2); o[art + '_fassung'] = round(100 * Zv.sum() / Nv.sum(), 2)
    for nm, R in (('basis', B), ('fassung', V)):
        n = sum(len(R[f]['plan']) for f in F); b = sum(sum(k in U.get(f, {}) for k in R[f]['plan']) for f in F); o['abdeckung_' + nm] = round(100 * b / n, 1)
    print(json.dumps(o, ensure_ascii=False))
    if len(a) > 5: json.dump(o, open(a[5], 'w', encoding='utf8'), ensure_ascii=False, indent=1)
