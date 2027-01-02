"""R1: Gewichte je Rolle. Bedingtes Logit je Schritt über die freien Kandidaten mit vier Summanden (S = Stundenwert samt Elementteil,
P = Phasenwert, Z = Schrittwert samt Grundgewicht der Tabelle, G = Grund) je Rolle (rand, haupt, sicherung). Nur Trainingsdaten.

  python r1_rollengewichte.py U <kand.jsonl> <paare.jsonl> <urteile,…> <falten> <aus.json>
  python r1_rollengewichte.py V <kand.jsonl> <faelle-train.jsonl|falten> <gruppen: wlo|train> <aus.json>
U: „passt gut“ an den gezielten Urteilen; Wahlmenge = beurteilte freie Kandidaten des Schritts, jeder mit Gewicht 1 bzw. 1/p (zufällig
gezogen) im Nenner (Korrektur der Stichprobe). V: verwendete Methode (WLO) bzw. Methode im Ablauf (Trainingsabläufe); Wahlmenge = alle
freien Kandidaten. Bereiche: 200 Ziehungen nach Anbieter (Seed 42). Gemeldet: Gewichte und Verhältnisse Z/S, P/S je Rolle.
"""
import collections, glob, json, random, sys
import numpy as np
from scipy.optimize import minimize
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
ROLLEN = ['rand', 'haupt', 'sicherung']
NAMEN = ['S', 'P', 'Z', 'G']


def summanden(a):
    return [(a[1] or 0) + (a[2] or 0), a[3] or 0, (a[4] or 0) + (a[5] or 0), a[0] or 0]


def passe(schritte, idx=None):
    idx = range(len(schritte)) if idx is None else idx
    Xs, ys, ws, rs, seg = [], [], [], [], []
    for j in idx:
        X, y, w, r = schritte[j][1:]
        Xs.append(X); ys.append(y); ws.append(w); seg.append(len(y)); rs.append(r)
    X = np.concatenate(Xs); y = np.concatenate(ys); lw = np.log(np.concatenate(ws))
    starts = np.cumsum([0] + seg[:-1])
    rolle = np.repeat(np.array(rs), seg)
    M = np.zeros((len(X), 12))
    for k, ro in enumerate(ROLLEN):
        M[rolle == ro, 4 * k:4 * k + 4] = X[rolle == ro]

    def f(b):
        s = M @ b + lw
        mx = np.maximum.reduceat(s, starts)
        e = np.exp(s - np.repeat(mx, seg))
        z = np.add.reduceat(e, starts)
        p = e / np.repeat(z, seg)
        ysum = np.add.reduceat(y, starts)
        ll = (y * s).sum() - (ysum * (np.log(z) + mx)).sum()
        g = M.T @ (y - p * np.repeat(ysum, seg))
        return -ll + 0.5 * 0.01 * b @ b, -g + 0.01 * b
    return minimize(f, np.full(12, 0.5), jac=True, method='L-BFGS-B').x


def main():
    art = sys.argv[1]
    schritte = []
    if art == 'U':
        kand, paare, urteile, falten, aus = sys.argv[2:7]
        U = collections.defaultdict(dict)
        for p in urteile.split(','):
            for d in zeilen(p):
                U[d['fall']].update({k: int(v) for k, v in d['phasen'][0]['u'].items()})
        P = zeilen(paare)
        gew = {(x['fall'], x['i'], x['methode']): (1.0 / x['p'] if x['herkunft'] == 'zufaellig' else 1.0) for x in P}
        gruppe = {x['fall']: x['gruppe'] for x in P}
        S, W = {}, {}
        for s in zeilen(kand):
            if s['fall'] in gruppe:
                S[(s['fall'], s['i'])] = s
        for d in zeilen(kand + '.wahl'):
            W[(d['fall'], d['i'])] = d['w']
        for (f, i) in sorted({(x['fall'], x['i']) for x in P}):
            s = S.get((f, i))
            if not s or s['r'] not in ROLLEN:
                continue
            fest = {a for a, _ in s['fest']}
            ks = [k for k in s['k'] if k not in fest and k in U[f] and ((f, i, k) in gew or k == W.get((f, i)))]
            y = np.array([1.0 if U[f][k] == 2 else 0.0 for k in ks])
            if len(ks) < 2 or y.sum() == 0 or y.sum() == len(ks):
                continue
            schritte.append((gruppe[f], np.array([summanden(s['k'][k]) for k in ks]), y / y.sum(), np.array([gew.get((f, i, k), 1.0) for k in ks]), s['r']))
    else:
        kand, quelle, satz, aus = sys.argv[2:6]
        if satz == 'wlo':
            ver, gruppe = {}, {}
            for p in glob.glob(quelle + '/faelle-*.jsonl'):
                for d in zeilen(p):
                    ver[d['fall']], gruppe[d['fall']] = set(d['methoden']), d['gruppe']
        else:
            T = zeilen(quelle)
            ver = {d['fall']: set(d.get('verwendet') or []) for d in T}
            gruppe = {d['fall']: d['fall'] for d in T}  # künstliche Abläufe: Ziehen nach Fall
        S = {}
        for s in zeilen(kand):
            S[(s['fall'], s['i'])] = s
        for (f, i), s in sorted(S.items()):
            if f not in ver or s['r'] not in ROLLEN:
                continue
            fest = {a for a, _ in s['fest']}
            ks = [k for k in s['k'] if k not in fest]
            y = np.array([1.0 if k in ver[f] else 0.0 for k in ks])
            if len(ks) < 2 or y.sum() == 0:
                continue
            schritte.append((gruppe[f], np.array([summanden(s['k'][k]) for k in ks]), y / y.sum(), np.ones(len(ks)), s['r']))
    b = passe(schritte)
    gr = sorted({s[0] for s in schritte})
    je = collections.defaultdict(list)
    for j, s in enumerate(schritte):
        je[s[0]].append(j)
    r = random.Random(42)
    B = []
    for _ in range(200):
        idx = [j for g in (r.choice(gr) for _ in gr) for j in je[g]]
        B.append(passe(schritte, idx))
    B = np.array(B)
    bereich = lambda v: [round(float(np.percentile(v, 2.5)), 3), round(float(np.percentile(v, 97.5)), 3)]
    out = {'ziel': art, 'schritte': len(schritte), 'anbieter_oder_gruppen': len(gr), 'je_rolle': {}}
    for k, ro in enumerate(ROLLEN):
        e = {'schritte': sum(s[4] == ro for s in schritte)}
        for n, nm in enumerate(NAMEN):
            e[nm] = [round(float(b[4 * k + n]), 3)] + bereich(B[:, 4 * k + n])
        for nm, n in (('Z/S', 2), ('P/S', 1), ('G/S', 3)):
            e[nm] = [round(float(b[4 * k + n] / b[4 * k]), 3)] + bereich(B[:, 4 * k + n] / B[:, 4 * k])
        out['je_rolle'][ro] = e
    json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    main()
