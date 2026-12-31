"""Fehlersuche am Phasenteil, Variante D (PLAN.md): Phasenteil neu lernen an den Kandidaten des Schritts, wie die App sie
ordnet (spur_d.mts), mit dem Ziel „im Ablauf verwendet“ statt dem Urteil „passt“.

  python lernen_d.py <spur.jsonl> <phasenteil.json> <ordner> [--c=0.0001,0.001,0.01,0.1]

Bedingtes Logit je Schritt über seine ersten k Kandidaten. Der Wert der App (Stundenwert + Phasenwert, β = γ = 1) ist fester
Versatz; gelernt werden nur die Angaben „funktion=…“ (je 1/n) und „stelle=…“ × Merkmal der Methode, wie phasenteil.ts rechnet.
Ziel je Schritt: gleich verteilt auf die Kandidaten, die im Ablauf verwendet sind; Schritte ohne solche zählen nicht.
Je c (L2-Gewicht) eine Tabelle D-<c>.json im Format von data/phasenteil.json.
"""
import json
import os
import sys

import numpy as np
from scipy import sparse
from scipy.optimize import minimize


def main(spur, ein, ordner, cs):
    pt = json.load(open(ein, encoding='utf8'))
    MM = pt['methodenmerkmale']
    merk = sorted({m for v in MM.values() for m in v})
    mi = {m: i for i, m in enumerate(merk)}
    zeilen, rows, cols, vals, off, y, start = [], [], [], [], [], [], []
    zi = {}
    n_schritte = n_ohne = 0
    for z in open(spur, encoding='utf8'):
        d = json.loads(z)
        ve = set(d['verwendet'])
        for s in d['schritte']:
            ks = [k for k, _ in s['k'] if k in MM]
            pos = [k for k in ks if k in ve]
            n_schritte += 1
            if not pos or len(ks) < 2:
                n_ohne += 1
                continue
            angaben = [(f'funktion={f}', 1 / len(s['f'])) for f in s['f']] + ([(f"stelle={s['s']}", 1.0)] if s['s'] else [])
            start.append(len(off))
            w = dict(s['k'])
            for k in ks:
                r = len(off)
                for a, g in angaben:
                    if a not in zi:
                        zi[a] = len(zeilen)
                        zeilen.append(a)
                    for m in MM[k]:
                        rows.append(r)
                        cols.append(zi[a] * len(merk) + mi[m])
                        vals.append(g)
                off.append(w[k])
                y.append(1 / len(pos) if k in ve else 0.0)
    P = len(zeilen) * len(merk)
    X = sparse.csr_matrix((vals, (rows, cols)), shape=(len(off), P))
    off, y, start = np.array(off), np.array(y), np.array(start)
    S = len(start)
    grp = np.repeat(np.arange(S), np.diff(np.append(start, len(off))))
    print('Schritte', n_schritte, 'ohne verwendeten Kandidaten', n_ohne, 'gelernt an', S, 'Zeilen', len(zeilen), 'Merkmale', len(merk))

    def verlust(th, c):
        u = off + X @ th
        mx = np.maximum.reduceat(u, start)
        e = np.exp(u - mx[grp])
        z = np.add.reduceat(e, start)
        p = e / z[grp]
        ll = (y * (u - mx[grp] - np.log(z[grp]))).sum()
        g = X.T @ (p - y)
        return -ll / S + c * th @ th / 2, g / S + c * th

    os.makedirs(ordner, exist_ok=True)
    th = np.zeros(P)
    # Ausgangslage: Anteil der Schritte, deren erster Kandidat (Wert der App) verwendet ist
    erster = np.array([y[a] > 0 for a in start])
    print('erster Kandidat verwendet', round(float(erster.mean()), 4))
    out = {}
    for c in cs:
        r = minimize(verlust, th, args=(c,), jac=True, method='L-BFGS-B', options={'maxiter': 500})
        th = r.x
        u = off + X @ th
        top = np.array([u[a:b].argmax() == 0 for a, b in zip(start, np.append(start[1:], len(off)))])
        hit = np.array([y[a + int(u[a:b].argmax())] > 0 for a, b in zip(start, np.append(start[1:], len(off)))])
        W = th.reshape(len(zeilen), len(merk))
        ang = {a: {m: round(float(W[i, j]), 6) for j, m in enumerate(merk) if abs(W[i, j]) > 1e-6} for i, a in enumerate(zeilen)}
        tab = {'stand': '2026-12-31', 'variante': 'D', 'ziel': 'verwendet', 'c': c, 'beta_stundenwert': 1.0, 'gamma_phasenwert': 1.0,
               'angaben': ang, 'methodenmerkmale': MM}
        json.dump(tab, open(os.path.join(ordner, f'D-{c:g}.json'), 'w', encoding='utf8'), ensure_ascii=False)
        out[f'{c:g}'] = {'verlust': round(float(r.fun), 5), 'erster_bleibt': round(float(top.mean()), 4), 'gewaehlter_verwendet': round(float(hit.mean()), 4),
                         'norm': round(float(np.linalg.norm(th)), 3), 'iterationen': int(r.nit)}
        print(c, out[f'{c:g}'])
    json.dump({'schritte': n_schritte, 'gelernt_an': S, 'erster_verwendet': round(float(erster.mean()), 4), 'je_c': out},
              open(os.path.join(ordner, 'D-lernen.json'), 'w', encoding='utf8'), indent=1)


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    o = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--') and '=' in x)
    cs = [float(x) for x in o.get('c', '0.1,0.01,0.001,0.0001').split(',')]
    main(a[0], a[1], a[2], cs)
