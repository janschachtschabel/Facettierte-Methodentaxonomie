"""M1c: Pläne ohne und mit Zeitangabe (messen.mts --dauer oder --zeitfest), gepaart je Fall, gesamt und je Dauerband.

  python auswerten_dauer.py <plaene.jsonl> <aus.json>

Nur Fälle, die in allen Varianten vorliegen (bei --dauer: die Fälle mit bekannter Dauer). Sätze: wlo, d2 (Teil von wlo),
zurueck. Bereich: 2.000 Ziehungen über Anbieter (WLO) bzw. Abläufe, Seed 42; Differenz der Anteile gepaart (dieselbe
Ziehung für beide Varianten); gesichert, wenn der Bereich 0 nicht enthält.
"""
import collections
import json
import sys

import numpy as np

SEED, N = 42, 2000


def band(m):
    return 'bis45' if m <= 45 else '46-90' if m <= 90 else '91-180' if m <= 180 else 'ueber180'


def gruppen(gr):
    g, gi = np.unique(np.array(gr, dtype=object).astype(str), return_inverse=True)
    return len(g), gi


def anteil(z, n, gr):
    """[Wert, 2,5 %, 97,5 %] in Prozent für sum(z)/sum(n)."""
    k, gi = gruppen(gr)
    S, M = np.bincount(gi, z, k), np.bincount(gi, n, k)
    if M.sum() == 0:
        return None
    r = np.random.default_rng(SEED)
    b = [S[j].sum() / max(M[j].sum(), 1e-9) for j in (r.integers(0, k, k) for _ in range(N))]
    return [round(100 * S.sum() / M.sum(), 1), round(100 * float(np.percentile(b, 2.5)), 1), round(100 * float(np.percentile(b, 97.5)), 1)]


def differenz(z1, n1, z0, n0, gr):
    """Gepaarte Differenz der Anteile sum(z1)/sum(n1) − sum(z0)/sum(n0) in Prozentpunkten."""
    k, gi = gruppen(gr)
    A, B, C, D = (np.bincount(gi, x, k) for x in (z1, n1, z0, n0))
    if B.sum() == 0 or D.sum() == 0:
        return None
    r = np.random.default_rng(SEED)
    b = []
    for _ in range(N):
        j = r.integers(0, k, k)
        b.append(A[j].sum() / max(B[j].sum(), 1e-9) - C[j].sum() / max(D[j].sum(), 1e-9))
    return [round(100 * (A.sum() / B.sum() - C.sum() / D.sum()), 1), round(100 * float(np.percentile(b, 2.5)), 1), round(100 * float(np.percentile(b, 97.5)), 1)]


def mittel_diff(x, gr):
    k, gi = gruppen(gr)
    S, M = np.bincount(gi, x, k), np.bincount(gi, np.ones(len(x)), k)
    r = np.random.default_rng(SEED)
    b = [S[j].sum() / M[j].sum() for j in (r.integers(0, k, k) for _ in range(N))]
    return [float(np.mean(x)), float(np.percentile(b, 2.5)), float(np.percentile(b, 97.5))]


def masse(F, VAR, quelle):
    h = VAR[0]
    gr = [f[h]['gruppe'] for f in F]
    arr = lambda v, k: np.array([f[v][k] for f in F], float)
    out = {'faelle': len(F), 'gruppen': len(set(gr)), 'varianten': {}}
    for v in VAR:
        y = {}
        if quelle == 'wlo':
            y['mass1'] = anteil(arr(v, 'im_plan'), arr(v, 'einzel'), gr)
        else:
            y['mass4'] = anteil(arr(v, 'im_ablauf'), arr(v, 'schritte'), gr)
        p = np.array([len(f[v]['plan']) for f in F], float)
        y['mass2_passt_gut'] = anteil(arr(v, 'gut'), arr(v, 'beurteilt'), gr)
        y['mass2_deckung'] = round(100 * arr(v, 'beurteilt').sum() / max(p.sum(), 1), 1)
        zahl = collections.Counter(k for f in F for k in set(f[v]['plan']))
        y['stummer_impuls_anteil_plaene'] = round(100 * zahl['stummer-impuls'] / len(F), 1)
        y['verschiedene_methoden'] = len(zahl)
        y['schritte_je_plan'] = round(float(p.mean()), 2)
        y['leere_plaene'] = int((p == 0).sum())
        y['minuten_mittel'] = round(float(np.mean([f[v]['minuten'] for f in F])), 1)
        if v != h:
            if quelle == 'wlo':
                y['mass1_gegen_' + h] = differenz(arr(v, 'im_plan'), arr(v, 'einzel'), arr(h, 'im_plan'), arr(h, 'einzel'), gr)
            else:
                y['mass4_gegen_' + h] = differenz(arr(v, 'im_ablauf'), arr(v, 'schritte'), arr(h, 'im_ablauf'), arr(h, 'schritte'), gr)
            ii = [i for i, f in enumerate(F) if f[v]['beurteilt'] and f[h]['beurteilt']]
            if ii:
                y['mass2_gegen_' + h + '_je_fall'] = [round(100 * x, 1) for x in mittel_diff(
                    np.array([F[i][v]['gut'] / F[i][v]['beurteilt'] - F[i][h]['gut'] / F[i][h]['beurteilt'] for i in ii]), [gr[i] for i in ii])]
                y['mass2_faelle_gepaart'] = len(ii)
            y['stummer_impuls_gegen_' + h] = differenz(np.array([('stummer-impuls' in f[v]['plan']) for f in F], float), np.ones(len(F)),
                                                      np.array([('stummer-impuls' in f[h]['plan']) for f in F], float), np.ones(len(F)), gr)
            y['schritte_gegen_' + h] = [round(x, 2) for x in mittel_diff(p - np.array([len(f[h]['plan']) for f in F], float), gr)]
            y['plan_gleich'] = round(100 * float(np.mean([f[v]['plan'] == f[h]['plan'] for f in F])), 1)
        out['varianten'][v] = y
    return out


def main(ein, aus):
    R = collections.defaultdict(dict)
    VAR = []
    for z in open(ein, encoding='utf8'):
        d = json.loads(z)
        R[(d['satz'], d['fall'])][d['v']] = d
        if d['v'] not in VAR:
            VAR.append(d['v'])
    erg = {'quelle': ein.replace('\\', '/').split('/')[-1], 'bereich': '[Wert, 2,5 %, 97,5 %], 2.000 Ziehungen über Anbieter (WLO) bzw. Abläufe, Seed 42',
           'varianten': VAR, 'saetze': {}}
    for satz, quelle, teil in (('wlo', 'wlo', lambda d: True), ('d2', 'wlo', lambda d: d.get('d2')), ('zurueck', 'zurueck', lambda d: True)):
        F = [v for (s, _), v in R.items() if s == quelle and len(v) == len(VAR) and teil(v[VAR[0]])]
        if not F:
            continue
        x = {'gesamt': masse(F, VAR, quelle)}
        if 'zeit' in F[0][VAR[0]]:
            je = collections.defaultdict(list)
            for f in F:
                je[band(f[VAR[0]]['zeit'])].append(f)
            x['je_dauerband'] = {b: masse(je[b], VAR, quelle) for b in ('bis45', '46-90', '91-180', 'ueber180') if je[b]}
        erg['saetze'][satz] = x
    with open(aus, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main(*sys.argv[1:3])
