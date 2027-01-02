"""Stufe 0 einer Fassung gegen die Basis an beiden Trainingsquellen, gepaart je Fall.

  python stufe0_eval.py <aus.json> --urteile=<a.jsonl,…> --faelle=<faelle.jsonl> --wlo=<basis.jsonl>,<var.jsonl>,… --train=<basis.jsonl>,<var.jsonl>,… [--nennt=<nennt.json>]
--nennt (nennt.py): Maß 1 (WLO) bzw. Maß 4 (Abläufe) getrennt nach Fällen, deren Anfragetext eine verwendete Methode nennt.

WLO (messen.mts --satz=wlo): Maß 1 = Σ im_plan / Σ einzel; passt gut = Planmethoden mit Urteil 2 / beurteilte Planmethoden
(Urteile zusammengeführt, je Methode das höchste, erste Phase); Abdeckung = beurteilte / Planmethoden.
Abläufe (--satz=zurueck): Maß 4 = Σ im_ablauf / Σ schritte; Maß 1 = verwendete Methoden im Plan / verwendete Methoden (faelle.jsonl);
passt gut = gut / beurteilt aus messen.mts (Urteile der Nachbewertung je Phase).
Beide: stummer Impuls = Anteil der Pläne mit „stummer-impuls“; Vielfalt = verschiedene Methoden in allen Plänen; geänderte Pläne.
Bereiche: 2.000 Ziehungen über Anbieter (WLO) bzw. Abläufe, gepaart, Seed 42. Nur Maße.
"""
import collections, json, os, sys
import numpy as np
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]


def boot(gr, zv, nv, zb, nb, n=2000):
    g, gi = np.unique(np.array(gr, dtype=object).astype(str), return_inverse=True)
    S = lambda a: np.bincount(gi, weights=np.asarray(a, float), minlength=len(g))
    Zv, Nv, Zb, Nb = S(zv), S(nv), S(zb), S(nb)
    r = np.random.default_rng(42); d = []
    for _ in range(n):
        c = np.bincount(r.integers(0, len(g), len(g)), minlength=len(g))
        d.append(100 * ((c @ Zv) / max(c @ Nv, 1e-9) - (c @ Zb) / max(c @ Nb, 1e-9)))
    est = 100 * (Zv.sum() / Nv.sum() - Zb.sum() / Nb.sum())
    lo, hi = np.percentile(d, [2.5, 97.5])
    return [round(float(est), 2), round(float(lo), 2), round(float(hi), 2), 'besser' if lo > 0 else 'schlechter' if hi < 0 else 'ns']


def main():
    opt = dict(a[2:].split('=', 1) for a in sys.argv[2:] if a.startswith('--'))
    aus = sys.argv[1]
    U = collections.defaultdict(dict)
    for p in opt.get('urteile', '').split(','):
        if p and os.path.exists(p):
            for d in zeilen(p):
                for k, v in d['phasen'][0]['u'].items():
                    U[d['fall']][k] = max(int(v), U[d['fall']].get(k, -1))
    ver = {}
    if 'faelle' in opt:
        for d in zeilen(opt['faelle']):
            ver[d['fall']] = {k for ph in d.get('phasen', []) for k in ph.get('verwendet', [])}
    out = {'hinweis': __doc__.split('\n')[0]}
    for satz in ('wlo', 'train'):
        if satz not in opt:
            continue
        ps = opt[satz].split(',')
        B = {d['fall']: d for d in zeilen(ps[0])}
        for pv in ps[1:]:
            V = {d['fall']: d for d in zeilen(pv)}
            F = sorted(set(B) & set(V)); gr = [B[f]['gruppe'] for f in F]
            e = {'faelle': len(F), 'geaenderte_plaene': sum(B[f]['plan'] != V[f]['plan'] for f in F)}
            def m(S, f):
                p = S[f]['plan']
                si = 1.0 if 'stummer-impuls' in p else 0.0
                if satz == 'wlo':
                    u = [U[f][k] for k in p if k in U[f]]
                    return dict(m1=(S[f]['im_plan'], S[f]['einzel']), pg=(sum(x == 2 for x in u), len(u)), abd=(len(u), len(p)), si=(si, 1))
                vv = ver.get(f, set())
                return dict(m4=(S[f]['im_ablauf'], S[f]['schritte']), m1=(len(vv & set(p)), len(vv)), pg=(S[f]['gut'], S[f]['beurteilt']), si=(si, 1))
            mb = [m(B, f) for f in F]; mv = [m(V, f) for f in F]
            for key in mb[0]:
                e[key] = {'basis': round(100 * sum(x[key][0] for x in mb) / max(1, sum(x[key][1] for x in mb)), 2),
                          'fassung': round(100 * sum(x[key][0] for x in mv) / max(1, sum(x[key][1] for x in mv)), 2),
                          'diff': boot(gr, [x[key][0] for x in mv], [x[key][1] for x in mv], [x[key][0] for x in mb], [x[key][1] for x in mb])}
            if 'nennt' in opt:
                NN = json.load(open(opt['nennt'], encoding='utf8'))
                for nm, bed in (('nennt_verwendete', True), ('nennt_keine_verwendete', False)):
                    idx = [j for j, f in enumerate(F) if bool(NN.get(f, [False])[0]) == bed]
                    if not idx:
                        continue
                    kk = 'm1' if satz == 'wlo' else 'm4'
                    e[kk + '_' + nm] = {'faelle': len(idx), 'diff': boot([gr[j] for j in idx], [mv[j][kk][0] for j in idx], [mv[j][kk][1] for j in idx],
                                                                       [mb[j][kk][0] for j in idx], [mb[j][kk][1] for j in idx])}
            e['vielfalt'] = [len({k for f in F for k in B[f]['plan']}), len({k for f in F for k in V[f]['plan']})]
            out[satz + ':' + os.path.basename(pv)] = e
    json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    for k, v in out.items():
        if k != 'hinweis':
            print(k, v['geaenderte_plaene'], {a: b['diff'] for a, b in v.items() if isinstance(b, dict) and 'diff' in b}, 'Vielfalt', v['vielfalt'],
                  'Abdeckung' if 'abd' in v else '', v.get('abd', {}).get('fassung', ''))


main()
