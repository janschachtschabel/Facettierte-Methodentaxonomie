"""G1 bis G3 (gewichte/PLAN.md): konditionales Logit über die freien Kandidaten je Schritt, nur WLO-Training.

  python g1_logit.py <kand.jsonl> <falten-Ordner> <urteile,…> <aus.json> [--ziehungen=200]

kand.jsonl: Messpunkt FMT_G1_DATEI (gewichte/h3/messpatch.patch-Art, lokal): je Schritt k = {Methode: [Grund MW, Stundenteil MW,
Elementteil, Phasenwert, Grund SW, Zeilen SW, Rest, Hinweis, Wert, {Stundenmerkmal: Beitrag}]}.
Zielgrößen: verwendet (Methode des Beitrags) und passt gut (Urteil 2 gegen 0/1). Je positivem Kandidaten eine Wahlmenge gegen
alle negativen. G1: acht Koeffizienten; G2: Wert + δ_j × Beitrag Stundenmerkmal j (L2, Stärke per Falten, Bootstrap, BH 5 %);
G3: δ je Merkmal und Rolle, Log-Likelihood nach Falten gegen G2. Bereiche über Anbieter, Seed 42.
"""
import collections
import glob
import json
import os
import sys

import numpy as np
from scipy.optimize import minimize

TEILE = ['grund_mw', 'stunde_mw', 'elementteil', 'phasenwert', 'grund_sw', 'zeilen_sw', 'rest', 'hinweis']


def rolle(s):
    if s['r'] == 'rand':
        return 'einstieg' if s['i'] == 0 else 'abschluss'
    return s['r'] or 'ohne'


def lade(kand, falten, quellen):
    M, G = {}, {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        for z in open(p, encoding='utf8'):
            d = json.loads(z)
            M[d['fall']] = set(d['methoden'])
            G[d['fall']] = d['gruppe']
    U = collections.defaultdict(dict)
    for p in quellen.split(','):
        for z in open(p, encoding='utf8'):
            if z.strip():
                d = json.loads(z)
                U[d['fall']].update({k: int(v) for k, v in d['phasen'][0]['u'].items()})
    S = [json.loads(z) for z in open(kand, encoding='utf8')]
    return S, M, G, U


def mengen(S, M, G, U, ziel):
    """Wahlmengen: (gruppe, rolle, X teile, v wert, F merkmale dict-liste, index positiv)."""
    out = []
    for s in S:
        k = {m: x for m, x in s['k'].items() if x[4] is not None}
        if len(k) < 2:
            continue
        if ziel == 'verwendet':
            pos = [m for m in k if m in M.get(s['fall'], ())]
            neg = [m for m in k if m not in M.get(s['fall'], ())]
        else:
            u = U.get(s['fall'], {})
            pos = [m for m in k if u.get(m) == 2]
            neg = [m for m in k if u.get(m) in (0, 1)]
        if not pos or not neg:
            continue
        for p in pos:
            ms = [p] + neg
            out.append((G[s['fall']], rolle(s), np.array([k[m][:8] for m in ms], float), np.array([k[m][8] for m in ms], float),
                        [k[m][9] for m in ms]))
    return out


def nll(beta, X, V, start, n, l2=0.0, l2ziel=None):
    """Negative Log-Likelihood, Position 0 jeder Menge ist positiv. X: gestapelt, start: Menge → erste Zeile."""
    s = V + X @ beta
    mx = np.maximum.reduceat(s, start)
    e = np.exp(s - np.repeat(mx, n))
    den = np.add.reduceat(e, start)
    ll = s[start] - mx - np.log(den)
    p = e / np.repeat(den, n)
    g = -(X[start].sum(0) - (p[:, None] * X).sum(0))
    f = -ll.sum()
    if l2:
        d = beta - (l2ziel if l2ziel is not None else 0)
        f += l2 * (d ** 2).sum()
        g += 2 * l2 * d
    return f, g


def stapel(ms, X_von):
    Xs = [X_von(m) for m in ms]
    n = np.array([len(x) for x in Xs])
    start = np.concatenate([[0], np.cumsum(n)[:-1]])
    return np.vstack(Xs), n, start


def fit(ms, X_von, V_von, l2=0.0, l2ziel=None, p=None):
    X, n, start = stapel(ms, X_von)
    V = np.concatenate([V_von(m) for m in ms])
    b0 = np.zeros(X.shape[1]) if l2ziel is None else np.array(l2ziel, float)
    r = minimize(nll, b0, args=(X, V, start, n, l2, l2ziel), jac=True, method='L-BFGS-B')
    return r.x, -nll(r.x, X, V, start, n)[0]


def loglik(beta, ms, X_von, V_von):
    X, n, start = stapel(ms, X_von)
    V = np.concatenate([V_von(m) for m in ms])
    return -nll(beta, X, V, start, n)[0]


def ziehen(ms, rng):
    gr = sorted({m[0] for m in ms})
    by = collections.defaultdict(list)
    for m in ms:
        by[m[0]].append(m)
    j = rng.integers(0, len(gr), len(gr))
    return [m for i in j for m in by[gr[i]]]


def falten(ms, k=5):
    gr = sorted({m[0] for m in ms})
    rng = np.random.default_rng(42)
    rng.shuffle(gr)
    f = {g: i % k for i, g in enumerate(gr)}
    return [([m for m in ms if f[m[0]] != i], [m for m in ms if f[m[0]] == i]) for i in range(k)]


def main(kand, faltenordner, quellen, aus, Z=200):
    S, M, G, U = lade(kand, faltenordner, quellen)
    felder = sorted({f for s in S for x in s['k'].values() for f in x[9]})
    rollen = ['einstieg', 'haupt', 'sicherung', 'abschluss']
    out = {'hinweis': __doc__.strip().splitlines()[0], 'teile': TEILE, 'ziehungen': Z}
    for ziel in ('verwendet', 'passt_gut'):
        ms = mengen(S, M, G, U, ziel)
        r = {'wahlmengen': len(ms), 'anbieter': len({m[0] for m in ms}), 'kandidaten_mittel': round(float(np.mean([len(m[3]) for m in ms])), 1)}
        # G1: Koeffizienten der Teile, ohne den heutigen Wert
        X1 = lambda m: m[2]
        V0 = lambda m: np.zeros(len(m[3]))
        b, ll1 = fit(ms, X1, V0)
        rng = np.random.default_rng(42)
        bs = np.array([fit(ziehen(ms, rng), X1, V0)[0] for _ in range(Z)])
        ll_heute = loglik(np.zeros(1), ms, lambda m: np.zeros((len(m[3]), 1)), lambda m: m[3])
        skal, _ = fit(ms, lambda m: m[3][:, None], V0)
        r['g1'] = {'koeffizienten': {t: [round(float(b[i]), 3), round(float(np.percentile(bs[:, i], 2.5)), 3), round(float(np.percentile(bs[:, i], 97.5)), 3)] for i, t in enumerate(TEILE)},
                   'verhaeltnis_zum_stundenteil': {t: [round(float(b[i] / b[1]), 2), round(float(np.percentile(bs[:, i] / bs[:, 1], 2.5)), 2), round(float(np.percentile(bs[:, i] / bs[:, 1], 97.5)), 2)] for i, t in enumerate(TEILE)},
                   'loglik_je_menge': {'heute': round(ll_heute / len(ms), 4), 'heute_skaliert': round(loglik(skal, ms, lambda m: m[3][:, None], V0) / len(ms), 4), 'g1': round(ll1 / len(ms), 4)},
                   'skala_heute': round(float(skal[0]), 3)}
        # G2: δ je Stundenmerkmal auf den heutigen Wert (skaliert), L2 per Falten
        sk = float(skal[0])
        Xf = lambda m: np.array([[x.get(f, 0.0) for f in felder] for x in m[4]], float)
        Vs = lambda m: sk * m[3]
        cv = {}
        for l2 in (1, 3, 10, 30, 100):
            cv[l2] = sum(loglik(fit(tr, Xf, Vs, l2=l2)[0], te, Xf, Vs) for tr, te in falten(ms)) / len(ms)
        cv0 = sum(loglik(np.zeros(len(felder)), te, Xf, Vs) for tr, te in falten(ms)) / len(ms)
        l2 = max(cv, key=cv.get)
        d, _ = fit(ms, Xf, Vs, l2=l2)
        rng = np.random.default_rng(42)
        ds = np.array([fit(ziehen(ms, rng), Xf, Vs, l2=l2)[0] for _ in range(Z)])
        pw = np.minimum(1, 2 * np.minimum((ds <= 0).mean(0), (ds >= 0).mean(0)) + 1 / Z)
        o = np.argsort(pw)
        bh = np.zeros(len(felder), bool)
        mq = len(felder)
        for rank, i in enumerate(o, 1):
            if pw[i] <= 0.05 * rank / mq:
                bh[o[:rank]] = True
        r['g2'] = {'l2': l2, 'cv_loglik_je_menge': {str(k): round(v, 4) for k, v in cv.items()}, 'cv_ohne_delta': round(cv0, 4),
                   'gesichert_bh5': {felder[i]: [round(1 + float(d[i]), 3), round(1 + float(np.percentile(ds[:, i], 2.5)), 3), round(1 + float(np.percentile(ds[:, i], 97.5)), 3)] for i in range(len(felder)) if bh[i]},
                   'lambda_alle': {felder[i]: round(1 + float(d[i]), 3) for i in range(len(felder))}}
        # G3: δ je Merkmal und Rolle, gleiche Stärke, gegen G2 nach Falten
        Xr = lambda m: np.array([[x.get(f, 0.0) if m[1] == ro else 0.0 for ro in rollen for f in felder] for x in m[4]], float)
        cv3 = sum(loglik(fit(tr, Xr, Vs, l2=l2)[0], te, Xr, Vs) for tr, te in falten(ms)) / len(ms)
        r['g3'] = {'cv_loglik_je_menge': round(cv3, 4), 'cv_g2': round(cv[l2], 4), 'rollen_mengen': dict(collections.Counter(m[1] for m in ms))}
        out[ziel] = r
        print(ziel, json.dumps({k: v for k, v in r.items() if k != 'g2'}, ensure_ascii=False)[:1500], flush=True)
    json.dump(out, open(aus, 'w', encoding='utf8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    opt = {a.split('=')[0][2:]: a.split('=', 1)[1] for a in sys.argv[5:] if a.startswith('--')}
    main(*sys.argv[1:5], Z=int(opt.get('ziehungen', 200)))
