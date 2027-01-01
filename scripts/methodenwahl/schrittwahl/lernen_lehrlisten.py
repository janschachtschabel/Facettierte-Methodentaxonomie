"""Schrittwerte aus Lehrlisten lernen (evaluation/methodenwahl/schrittwahl/lehrdaten/PLAN.md).

  python lernen_lehrlisten.py <lehrdaten.jsonl[,…]> <lehrlisten.jsonl> <methodenmerkmale.json> <aus.json> \
      [--varianten=T0,H,T1,T2] [--gitter=1e-5,1e-4,1e-3,1e-2,1e-1] [--kurve=500,1000,2000,3000] [--tabelle=<tabelle.json>] \
      [--pruefe-t0=50]

Daten: je Schritt des App-Plans (lehrdaten/l7_lehrdaten.mts) die wählbaren Methoden (ohne Großformen, Stufe und Rahmen
erlaubt) mit Stundenwert (Methodenwert + Elementteil der heutigen Tabelle), Phasenwert und Wert am Schritt, die freien
Kandidaten nach allen Sperren vor und nach der Wertordnung; dazu die Lehrliste (bis zu fünf Methoden, beste zuerst).

Modell: Wert(m, s) = β·Stundenwert + γ·Phasenwert + Σ_x Σ_f G[x, f] + b[m]
  x: T1 Schrittmerkmale (Lernfunktion, Ziel, Rolle, Aufgabentyp, Wissensart, Stelle, Dauerband, Kette);
     T2 dazu die Stundenmerkmale (alle Köpfe mit ihrem Gewicht) und die Elementangaben der Stunde
  f: Merkmale der Methode (methodenmerkmaleFuerWerte) und ihr Elementprofil
  Lernen: Softmax über die wählbaren Methoden, Ziel 1/Platz je Schritt auf 1 normiert, L2 auf G und b.
T0: heutiger Wert am Schritt. H: Häufigkeit der Methoden in den Lehrlisten je Lernfunktion des Schritts (Lernfalten).
Kennzahlen je Schritt: erster freier Kandidat der App (nach dem Modell geordnet) in der Lehrliste (treffer1), einer der ersten
vier darin (treffer4), Anteil der ersten vier darin (anteil4); dasselbe über alle wählbaren Methoden (ohne Sperren).
Fünf Falten über die Abläufe (Seed 42); L2 je Variante nach dem Mittel von treffer1 über die Falten.
"""
import collections
import hashlib
import json
import sys
import time

import numpy as np
from scipy import sparse
from scipy.optimize import minimize

arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
daten_p, listen_p, merk_p, aus_p = arg[:4]
VARIANTEN = opt.get('varianten', 'T0,H,T1,T2').split(',')
GITTER = [float(x) for x in opt.get('gitter', '1e-5,1e-4,1e-3,1e-2,1e-1').split(',')]
KURVE = [int(x) for x in opt.get('kurve', '').split(',') if x]
t0_uhr = time.time()

# ---------------------------------------------------------------- Daten
listen = {}
for z in open(listen_p, encoding='utf8'):
    d = json.loads(z)
    listen[d['fall']] = {x['nr']: x['k'] for x in d['schritte']}
MM = json.load(open(merk_p, encoding='utf8'))
METH = sorted(MM)
MI = {k: i for i, k in enumerate(METH)}
FEAT = sorted({f for k in METH for f in MM[k]['m'] + MM[k]['el']})
FI = {f: i for i, f in enumerate(FEAT)}
Mrows, Mcols = [], []
for k in METH:
    for f in set(MM[k]['m'] + MM[k]['el']):
        Mrows.append(MI[k])
        Mcols.append(FI[f])
M = sparse.csr_matrix((np.ones(len(Mrows)), (Mrows, Mcols)), shape=(len(METH), len(FEAT)))

DAUERBAND = lambda z: 'unbekannt' if z is None else next((f'bis{g}' for g in (5, 10, 20, 45) if z <= g), 'lang')


def stelle(i, n):
    return 'erste' if i == 0 else 'letzte' if i == n - 1 else 'mitte'


schritte = []  # je Schritt: fall, x_schritt, x_stunde, waehlbar, stw, pw, wert, frei_vor, frei_nach, ziel
zaehl = collections.Counter()
for p in daten_p.split(','):
    for z in open(p, encoding='utf8'):
        d = json.loads(z)
        L = listen.get(d['fall'])
        if L is None:
            zaehl['fall_ohne_liste'] += 1
            continue
        stunde_fall = next((s['lehr']['stunde'] for s in d['schritte'] if s['lehr'] and s['lehr']['stunde']), None)
        elem_fall = next((s['lehr']['elemente'] for s in d['schritte'] if s['lehr'] and s['lehr']['elemente']), {})
        for s in d['schritte']:
            le = s['lehr']
            zaehl['schritte'] += 1
            if not le:
                zaehl['ohne_lehrdaten'] += 1
                continue
            ziel = [k for k in L.get(s['nr'], []) if k in le['w']]
            zaehl['listenplaetze'] += len(L.get(s['nr'], []))
            zaehl['listenplaetze_nicht_waehlbar'] += len(L.get(s['nr'], [])) - len(ziel)
            if not ziel:
                zaehl['ohne_ziel'] += 1
                continue
            xs = [f'funktion={f}' for f in le['funktion']] + [f'{k}={le[k]}' for k in ('ziel', 'rolle', 'kette') if le[k] is not None] + \
                 [f'stelle={stelle(*le["stelle"])}', f'dauer={DAUERBAND(le["zeitSchritt"])}'] + \
                 [f'aufgabentyp={x}' for x in le['aufgabentyp']] + [f'wissensart={x}' for x in le['wissensart']]
            st = le['stunde'] or stunde_fall or []
            xh = [(x, 1.0) if isinstance(x, str) else (x[0], float(x[1])) for x in st]
            xh += [(f'E:{feld}={w}', float(g)) for feld, ws in (le['elemente'] or elem_fall).items() for w, g in ws.items()]
            schritte.append({'fall': d['fall'], 'stufe': d['fall'].split('-')[1], 'xs': xs, 'xh': xh, 'w': le['w'],
                             'frei_vor': [k for k in le['frei_vor'] if k in le['w']], 'frei_nach': [k for k in le['frei_nach'] if k in le['w']],
                             'frei_alle': le['frei_vor'], 'ziel': ziel, 'funktion': le['funktion'][0] if le['funktion'] else '-'})
zaehl['schritte_gelernt'] = len(schritte)
faelle = sorted({s['fall'] for s in schritte})
zaehl['faelle'] = len(faelle)
print(dict(zaehl), f'{time.time() - t0_uhr:.0f}s', flush=True)

# ---------------------------------------------------------------- Prüfung T0: Ordnung der freien Kandidaten wie die App
pruef = {}
if 'pruefe-t0' in opt:
    n = int(opt['pruefe-t0'])
    rng = np.random.default_rng(42)
    wahl = [schritte[i] for i in rng.choice(len(schritte), min(n, len(schritte)), replace=False)]
    gleich = 0
    abw = []
    for s in wahl:
        vor = [k for k in s['frei_vor']]
        nach = sorted(vor, key=lambda k: -(s['w'][k][2] if s['w'][k][2] is not None else -1e9))  # stabil: Regelrang bei Gleichstand
        ok = nach == s['frei_nach']
        gleich += ok
        if not ok:
            abw.append(next(i for i, (a, b) in enumerate(zip(nach, s['frei_nach'])) if a != b) if len(nach) == len(s['frei_nach']) else -1)
    pruef = {'schritte': len(wahl), 'gleiche_reihenfolge': gleich, 'erste_abweichung_an': abw[:20],
             'freie_nicht_waehlbar': sum(len(s['frei_alle']) - len(s['frei_vor']) for s in wahl)}
    print('Prüfung T0', pruef, flush=True)

# ---------------------------------------------------------------- Matrizen
XS = sorted({x for s in schritte for x in s['xs']})
XH = sorted({x for s in schritte for x, _ in s['xh']})
N, K = len(schritte), len(METH)
MASK = np.zeros((N, K), bool)
FREI = np.full((N, K), np.inf)  # Regelrang unter den freien (für den Gleichstand), inf = nicht frei
STW = np.zeros((N, K))
PW = np.zeros((N, K))
T0W = np.full((N, K), -np.inf)
Q = np.zeros((N, K))
for i, s in enumerate(schritte):
    for k, (a, b, c) in s['w'].items():
        j = MI.get(k)
        if j is None:
            continue
        MASK[i, j] = True
        STW[i, j] = a if a is not None else 0.0
        PW[i, j] = b
        T0W[i, j] = c if c is not None else (a or 0) + b
    for r, k in enumerate(s['frei_vor']):
        FREI[i, MI[k]] = r
    z = np.array([1 / (r + 1) for r in range(len(s['ziel']))])
    for k, g in zip(s['ziel'], z / z.sum()):
        Q[i, MI[k]] = g
ZIEL = Q > 0


def xmatrix(namen, idx, gew):
    rows, cols, vals = [], [], []
    for i, s in enumerate(schritte):
        for x, g in gew(s):
            if x in idx:
                rows.append(i)
                cols.append(idx[x])
                vals.append(g)
    return sparse.csr_matrix((vals, (rows, cols)), shape=(N, len(namen)))


XSI = {x: i for i, x in enumerate(XS)}
XHI = {x: i for i, x in enumerate(XH)}
X1 = xmatrix(XS, XSI, lambda s: [(x, 1.0) for x in s['xs']])
X2 = sparse.hstack([X1, xmatrix(XH, XHI, lambda s: s['xh'])]).tocsr()
fa_index = {f: i for i, f in enumerate(faelle)}
FALL = np.array([fa_index[s['fall']] for s in schritte])
perm = np.random.default_rng(42).permutation(len(faelle))
FALTE = np.empty(len(faelle), int)
FALTE[perm] = np.arange(len(faelle)) % 5
S_FALTE = FALTE[FALL]


# ---------------------------------------------------------------- Kennzahlen
def kennzahlen(score, idx):
    """Über die Schritte idx: mit den freien Kandidaten der App und über alle wählbaren."""
    out = {}
    for name, erlaubt in (('frei', np.isfinite(FREI[idx])), ('waehlbar', MASK[idx])):
        sc = np.where(erlaubt, score[idx], -np.inf)
        # Gleichstand: Regelrang (frei) bzw. Reihenfolge im Katalog
        tie = np.where(np.isfinite(FREI[idx]), FREI[idx], 1e6)
        ordnung = np.lexsort((tie, -sc), axis=1)[:, :4]
        gueltig = np.take_along_axis(erlaubt, ordnung, 1)
        treffer = np.take_along_axis(ZIEL[idx], ordnung, 1) & gueltig
        hat = erlaubt.any(1)
        out[name] = {'schritte': int(hat.sum()),
                     'treffer1': round(100 * float(treffer[hat, 0].mean()), 2),
                     'treffer4': round(100 * float(treffer[hat].any(1).mean()), 2),
                     'anteil4': round(100 * float(treffer[hat].sum() / max(gueltig[hat].sum(), 1)), 2),
                     'ziel_erreichbar': round(100 * float((ZIEL[idx] & erlaubt).any(1)[hat].mean()), 2)}
    return out


# ---------------------------------------------------------------- Lernen
def lerne(X, idx, lam):
    """β, γ, b (K), G (Dx × Df) an den Schritten idx; gibt eine Wertfunktion für alle Schritte zurück."""
    Xi, Mk, Qi, Mi = X[idx], M, Q[idx], MASK[idx]
    S0, P0 = STW[idx], PW[idx]
    dx, df = X.shape[1], M.shape[1]
    n = len(idx)
    MT = Mk.T.tocsc()

    def zerlege(th):
        return th[0], th[1], th[2:2 + K], th[2 + K:].reshape(dx, df)

    def f(th):
        be, ga, b, G = zerlege(th)
        U = Xi @ G  # n × df
        S = be * S0 + ga * P0 + b[None, :] + np.asarray(U @ MT)  # MT: M transponiert (df × K)
        S = np.where(Mi, S, -np.inf)
        mx = S.max(1, keepdims=True)
        E = np.exp(S - mx)
        Z = E.sum(1, keepdims=True)
        P = E / Z
        logp = S - mx - np.log(Z)
        loss = -float(np.sum(np.where(Qi > 0, Qi * logp, 0))) / n + lam * (float((G * G).sum()) + float((b * b).sum()))
        R = (P - Qi) / n
        R[~Mi] = 0
        gU = np.asarray(R @ Mk)  # n × df   (R: n × K, M: K × df)
        gG = np.asarray(Xi.T @ gU) + 2 * lam * G
        gb = R.sum(0) + 2 * lam * b
        gbe = float((R * S0).sum())
        gga = float((R * P0).sum())
        return loss, np.concatenate([[gbe, gga], gb, gG.ravel()])

    th0 = np.zeros(2 + K + dx * df)
    th0[0], th0[1] = 1.0, 1.0
    r = minimize(f, th0, jac=True, method='L-BFGS-B', options={'maxiter': 300})
    be, ga, b, G = zerlege(r.x)
    return {'beta': be, 'gamma': ga, 'b': b, 'G': G, 'iter': r.nit, 'loss': float(r.fun)}


def werte(modell, X):
    return modell['beta'] * STW + modell['gamma'] * PW + modell['b'][None, :] + np.asarray((X @ modell['G']) @ M.T)


def haeufigkeit(idx_lern):
    c = collections.defaultdict(collections.Counter)
    for i in idx_lern:
        s = schritte[i]
        for r, k in enumerate(s['ziel']):
            c[s['funktion']][k] += 1 / (r + 1)
    W = np.zeros((N, K))
    for i, s in enumerate(schritte):
        for k, g in c[s['funktion']].items():
            W[i, MI[k]] = g
    return W


def falten_lauf(variante, lam=None, faelle_max=None):
    """Kennzahlen gemittelt über fünf Falten (Lernen an vier, Messen an der fünften)."""
    erg = []
    for fo in range(5):
        lern = np.where(S_FALTE != fo)[0]
        test = np.where(S_FALTE == fo)[0]
        if faelle_max:
            erlaubt_faelle = set(perm[:faelle_max].tolist())
            lern = np.array([i for i in lern if FALL[i] in erlaubt_faelle])
        if variante == 'T0':
            sc = T0W
        elif variante == 'H':
            sc = haeufigkeit(lern)
        else:
            X = X1 if variante == 'T1' else X2
            sc = werte(lerne(X, lern, lam), X)
        erg.append(kennzahlen(sc, test))
    mittel = {}
    for name in erg[0]:
        mittel[name] = {k: round(float(np.mean([e[name][k] for e in erg])), 2) for k in erg[0][name]}
        mittel[name]['treffer1_falten'] = [e[name]['treffer1'] for e in erg]
    return mittel


ergebnis = {'zaehlung': dict(zaehl), 'pruefung_t0': pruef, 'merkmale': {'schritt': len(XS), 'stunde': len(XH), 'methode': len(FEAT), 'methoden': K},
            'varianten': {}}
for v in VARIANTEN:
    if v in ('T0', 'H'):
        ergebnis['varianten'][v] = {'kennzahlen': falten_lauf(v)}
    else:
        gitter = list(GITTER)
        je = {}
        while True:
            for lam in gitter:
                if lam not in je:
                    je[lam] = falten_lauf(v, lam)
                    print(v, lam, je[lam]['frei']['treffer1'], je[lam]['waehlbar']['treffer1'], f'{time.time() - t0_uhr:.0f}s', flush=True)
            best = max(je, key=lambda l: je[l]['frei']['treffer1'])
            if best == min(je) and best / 10 >= 1e-8:
                gitter = [best / 10]
            elif best == max(je) and best * 10 <= 10:
                gitter = [best * 10]
            else:
                break
        ergebnis['varianten'][v] = {'lambda': best, 'kennzahlen': je[best], 'gitter': {str(l): je[l]['frei']['treffer1'] for l in sorted(je)}}
    print(v, json.dumps(ergebnis['varianten'][v]['kennzahlen'], ensure_ascii=False), flush=True)

if KURVE:
    ergebnis['lernkurve'] = {}
    for v in VARIANTEN:
        if v == 'T0':
            continue
        lam = ergebnis['varianten'][v].get('lambda')
        ergebnis['lernkurve'][v] = {str(n): falten_lauf(v, lam, n)['frei']['treffer1'] for n in KURVE if n <= len(faelle)}

if 'tabelle' in opt:
    # Tabelle der besten gelernten Variante (nach treffer1 frei) an allen Fällen
    v = max((x for x in VARIANTEN if x.startswith('T') and x != 'T0'), key=lambda x: ergebnis['varianten'][x]['kennzahlen']['frei']['treffer1'])
    X = X1 if v == 'T1' else X2
    m = lerne(X, np.arange(N), ergebnis['varianten'][v]['lambda'])
    namen = XS if v == 'T1' else XS + XH
    G = m['G']
    gew = {}
    for i, x in enumerate(namen):
        zeile = {FEAT[j]: round(float(G[i, j]), 3) for j in np.nonzero(np.abs(G[i]) >= 0.0005)[0]}
        if zeile:
            gew[x] = dict(sorted(zeile.items(), key=lambda z: -abs(z[1])))
    tab = {'version': 1, 'variante': v, 'lambda': ergebnis['varianten'][v]['lambda'], 'faelle': len(faelle), 'schritte': N,
           'beta': round(m['beta'], 4), 'gamma': round(m['gamma'], 4),
           'hinweis': 'Wert(m, s) = beta·Stundenwert + gamma·Phasenwert + Σ gewichte[x][f] + grund[m]; x: Merkmal des Schritts '
                      '(funktion=, ziel=, rolle=, kette=, stelle=, dauer=, aufgabentyp=, wissensart=) oder der Stunde (Tabelle, E: Elementangabe); '
                      'f: methodenmerkmaleFuerWerte oder Elementprofil (el:, el+:, el-:).',
           'grund': {METH[j]: round(float(m['b'][j]), 3) for j in range(K)}, 'gewichte': gew}
    json.dump(tab, open(opt['tabelle'], 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    ergebnis['tabelle'] = {'variante': v, 'zeilen': len(gew), 'gewichte': sum(len(z) for z in gew.values())}

ergebnis['sekunden'] = round(time.time() - t0_uhr)
json.dump(ergebnis, open(aus_p, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in ergebnis.items() if k != 'varianten'}, ensure_ascii=False))
