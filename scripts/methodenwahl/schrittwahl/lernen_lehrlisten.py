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

F, echte Stunden (lehrdaten/PLAN.md, Abschnitt F): --wlo-lernen=<lehrdaten-wlo.jsonl> --wlo-ziele=<wlo-ziele.jsonl>
--omega=1,3,10 [--mu=0.1,0.2,0.35,0.5] [--lambda=1e-3] [--wlo-tabellen=<präfix>] [--varianten=]
  WLO-Schritte lernen mit Gewicht ω neben den Lehrlisten (Ziel je Schritt gleich verteilt über die verwendeten Methoden).
  Falten: WLO nach der Falte des Falls (falten-a2, nach Anbieter), Lehrfälle wie oben; Falte f lernt an Lehrfällen und
  WLO-Fällen außerhalb von f und misst an beiden in f. Kennzahlen je ω (ω = 0: nur Lehrlisten): Treffer 1 an WLO und an den
  Lehrlisten, für das gelernte Modell und für die Mischung „heute + μ·c·Zeilen“ (c wie l7_mischung.py). Mit --wlo-tabellen
  je ω die Tabellen der fünf Falten (<präfix>-w<ω>-f<f>.json) und an allen Fällen (<präfix>-w<ω>-alle.json), Rechenweise T1.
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
VARIANTEN = [v for v in opt.get('varianten', 'T0,H,T1,T2').split(',') if v]
GITTER = [float(x) for x in opt.get('gitter', '1e-5,1e-4,1e-3,1e-2,1e-1').split(',')]
KURVE = [int(x) for x in opt.get('kurve', '').split(',') if x]
t0_uhr = time.time()

# ---------------------------------------------------------------- Daten
listen = {}
for lp in listen_p.split(','):
    for z in open(lp, encoding='utf8'):
        d = json.loads(z)
        listen[d['fall']] = {x['nr']: x['k'] for x in d['schritte']}
GLEICH = set()  # Fälle mit gleich verteiltem Ziel (WLO: verwendete Methoden ohne Rangfolge)
for lp in [x for x in opt.get('wlo-ziele', '').split(',') if x]:
    for z in open(lp, encoding='utf8'):
        d = json.loads(z)
        listen[d['fall']] = {x['nr']: x['k'] for x in d['schritte']}
        GLEICH.add(d['fall'])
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
QUELLEN = [(p, 'train') for p in daten_p.split(',')] + [(p, 'wlo') for p in opt.get('wlo', '').split(',') if p] + \
    [(p, 'mess') for p in opt.get('mess', '').split(',') if p] + [(p, 'wlol') for p in opt.get('wlo-lernen', '').split(',') if p]
for p, rolle in QUELLEN:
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
            schritte.append({'fall': d['fall'], 'rolle': rolle, 'wfalte': d.get('falte', -1) if d.get('satz') == 'wlo' else -1,
                             'satz': d.get('satz'), 'gruppe': d.get('gruppe'), 'xs': xs, 'xh': xh, 'w': le['w'],
                             'frei_vor': [k for k in le['frei_vor'] if k in le['w']], 'frei_nach': [k for k in le['frei_nach'] if k in le['w']],
                             'frei_alle': le['frei_vor'], 'ziel': ziel, 'funktion': le['funktion'][0] if le['funktion'] else '-'})
zaehl['schritte_gelernt'] = len(schritte)
faelle = sorted({s['fall'] for s in schritte if s['rolle'] == 'train'})
zaehl['faelle'] = len(faelle)
for r in ('wlo', 'mess', 'wlol'):
    zaehl[f'schritte_{r}'] = sum(s['rolle'] == r for s in schritte)
    zaehl[f'faelle_{r}'] = len({s['fall'] for s in schritte if s['rolle'] == r})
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
    z = np.ones(len(s['ziel'])) if s['fall'] in GLEICH else np.array([1 / (r + 1) for r in range(len(s['ziel']))])
    for k, g in zip(s['ziel'], z / z.sum()):
        Q[i, MI[k]] = g
ZIEL = Q > 0
for s in schritte:  # Speicher: die Werte stehen jetzt in den Matrizen
    s.pop('w', None)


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
FALL = np.array([fa_index.get(s['fall'], -1) for s in schritte])
perm = np.random.default_rng(42).permutation(len(faelle))
FALTE = np.empty(len(faelle), int)
FALTE[perm] = np.arange(len(faelle)) % 5
S_FALTE = np.where(FALL >= 0, FALTE[np.maximum(FALL, 0)], -1)  # -1: kein Trainingsablauf (WLO, nur Messung)
ROLLE = np.array([s['rolle'] for s in schritte])
WFALTE = np.array([s['wfalte'] for s in schritte])

# T3: Ähnlichkeit Anfrage–Methode (Textmodell der App, die 40 ähnlichsten mit Kosinus, sonst 0), Gewicht je Lernfunktion
LF = sorted({f for s in schritte for f in [x.split('=', 1)[1] for x in s['xs'] if x.startswith('funktion=')]})
LFM = sparse.csr_matrix(([1.0 for s in schritte for x in s['xs'] if x.startswith('funktion=')],
                         ([i for i, s in enumerate(schritte) for x in s['xs'] if x.startswith('funktion=')],
                          [LF.index(x.split('=', 1)[1]) for s in schritte for x in s['xs'] if x.startswith('funktion=')])), shape=(len(schritte), len(LF)))
C = np.zeros((len(schritte), len(METH)))
if 'aehnlich' in opt:
    AE = {}
    for z in open(opt['aehnlich'], encoding='utf8'):
        d = json.loads(z)
        AE[d['fall']] = d['m']
    ohne = 0
    for i, s in enumerate(schritte):
        a = AE.get(s['fall'])
        if a is None:
            ohne += 1
            continue
        for k, c in a.items():
            if k in MI:
                C[i, MI[k]] = c
    zaehl['schritte_ohne_aehnlichkeit'] = ohne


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
def lerne(X, idx, lam, gew=None):
    """β, γ, b (K), G (Dx × Df) an den Schritten idx (gew: Gewicht je Schritt, sonst 1); Wertfunktion für alle Schritte."""
    Xi, Mk, Qi, Mi = X[idx], M, Q[idx], MASK[idx]
    S0, P0 = STW[idx], PW[idx]
    dx, df = X.shape[1], M.shape[1]
    wi = np.ones(len(idx)) if gew is None else np.asarray(gew, float)
    Qi = Qi * wi[:, None]
    n = float(wi.sum())
    MTc = Mk.T.tocsr()  # df × K
    XiT = Xi.T.tocsr()

    def zerlege(th):
        return th[0], th[1], th[2:2 + K], th[2 + K:].reshape(dx, df)

    def f(th):
        be, ga, b, G = zerlege(th)
        W = np.asarray(Mk @ G.T).T  # dx × K: Wert jeder Zeile für jede Methode
        S = be * S0 + ga * P0 + b[None, :] + np.asarray(Xi @ W)
        S = np.where(Mi, S, -1e30)
        mx = S.max(1, keepdims=True)
        E = np.exp(S - mx)
        Z = E.sum(1, keepdims=True)
        P = E / Z
        logp = S - mx - np.log(Z)
        loss = -float(np.sum(np.where(Qi > 0, Qi * logp, 0))) / n + lam * (float((G * G).sum()) + float((b * b).sum()))
        R = (P * wi[:, None] - Qi) / n
        R[~Mi] = 0
        gW = np.asarray(XiT @ R)  # dx × K
        gG = np.asarray(MTc @ gW.T).T + 2 * lam * G  # dx × df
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
    return modell['beta'] * STW + modell['gamma'] * PW + modell['b'][None, :] + np.asarray(X @ np.asarray(M @ modell['G'].T).T)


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
        lern = np.where((S_FALTE != fo) & (S_FALTE >= 0))[0]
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
        gitter = [float(opt['lambda'])] if 'lambda' in opt else list(GITTER)
        je = {}
        while True:
            for lam in gitter:
                if lam not in je:
                    je[lam] = falten_lauf(v, lam)
                    print(v, lam, je[lam]['frei']['treffer1'], je[lam]['waehlbar']['treffer1'], f'{time.time() - t0_uhr:.0f}s', flush=True)
            best = max(je, key=lambda l: je[l]['frei']['treffer1'])
            if 'lambda' in opt:
                break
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
    # Tabelle jeder gelernten Variante an allen Fällen (<tabelle>-T1.json, …); die beste nach treffer1 (frei) auch unter <tabelle>
    gelernt = [x for x in VARIANTEN if x.startswith('T') and x != 'T0']
    bester = max(gelernt, key=lambda x: ergebnis['varianten'][x]['kennzahlen']['frei']['treffer1'])
    ergebnis['tabelle'] = {'beste': bester}
    for v in gelernt:
        X = X1 if v == 'T1' else X2
        m = lerne(X, np.arange(N), ergebnis['varianten'][v]['lambda'])
        # Stundenzeilen mit „S:“, damit sie nicht mit gleichnamigen Schrittzeilen zusammenfallen (kette=, wissensart=, rolle=)
        namen = XS if v == 'T1' else XS + [x if x.startswith('E:') else 'S:' + x for x in XH]
        G = m['G']
        gew = {}
        for i, x in enumerate(namen):
            zeile = {FEAT[j]: round(float(G[i, j]), 4) for j in np.nonzero(G[i])[0]}  # vier Stellen, ohne Schwelle (schrittwerte_bauen.mts)
            if zeile:
                gew[x] = dict(sorted(zeile.items(), key=lambda z: -abs(z[1])))
        tab = {'version': 1, 'variante': v, 'lambda': ergebnis['varianten'][v]['lambda'], 'faelle': len(faelle), 'schritte': N,
               'beta': round(float(m['beta']), 4), 'gamma': round(float(m['gamma']), 4),
               'hinweis': 'Wert(m, s) = beta·Stundenwert + gamma·Phasenwert + grund[m] + Σ gewichte[x][f]; Rechenweise: '
                          'evaluation/methodenwahl/schrittwahl/lehrdaten/RECHENWEISE.md',
               'grund': {METH[j]: round(float(m['b'][j]), 4) for j in range(K)}, 'gewichte': gew}
        # Abgleich: Wert aus der gerundeten Tabelle (Rechenweise des Kerns) gegen den Wert des Modells, an 200 Schritten
        W = werte(m, X)
        abw, gleich, zahl = 0.0, 0, 0
        for i in range(min(300, N)):
            zl = [(x, 1.0) for x in schritte[i]['xs']] + ([(x if x.startswith('E:') else 'S:' + x, g) for x, g in schritte[i]['xh']] if v != 'T1' else [])
            frei = np.nonzero(np.isfinite(FREI[i]))[0]
            if not len(frei):
                continue
            tw = {}
            for j in frei:
                f = set(MM[METH[j]]['m'] + MM[METH[j]]['el'])
                tw[j] = tab['beta'] * STW[i, j] + tab['gamma'] * PW[i, j] + tab['grund'].get(METH[j], 0.0) + \
                    sum(g * sum(w for ff, w in gew.get(x, {}).items() if ff in f) for x, g in zl)
                abw = max(abw, abs(tw[j] - W[i, j]))
            zahl += 1
            gleich += max(frei, key=lambda j: (tw[j], -FREI[i, j])) == max(frei, key=lambda j: (W[i, j], -FREI[i, j]))
        ergebnis.setdefault('abgleich_erster_gleich', {})[v] = [int(gleich), zahl]
        print('Erster freier Kandidat gleich', v, gleich, 'von', zahl, flush=True)
        ergebnis.setdefault('abgleich_tabelle_modell_max', {})[v] = round(abw, 4)
        print('Abgleich Tabelle gegen Modell', v, round(abw, 4), flush=True)
        for ziel in [opt['tabelle'].replace('.json', f'-{v}.json')] + ([opt['tabelle']] if v == bester else []):
            json.dump(tab, open(ziel, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
        ergebnis['tabelle'][v] = {'zeilen': len(gew), 'gewichte': sum(len(z) for z in gew.values()), 'iter': m['iter']}

if 'omega' in opt:
    # ------------------------------------------------------------ F: echte Stunden neben den Lehrlisten
    lam = float(opt.get('lambda', 1e-3))
    MU = [float(x) for x in opt.get('mu', '0.1,0.2,0.35,0.5').split(',')]
    OMEGA = [0.0] + [float(x) for x in opt['omega'].split(',')]
    IST_W = ROLLE == 'wlol'
    FREIM = np.isfinite(FREI)

    def faktor_c(R, idx):
        vh, vr = [], []
        for i in idx:
            j = FREIM[i]
            if j.sum() > 1:
                vh.append(T0W[i, j].var())
                vr.append(R[i, j].var())
        return float(np.sqrt(np.mean(vh)) / np.sqrt(max(np.mean(vr), 1e-12)))

    def tabelle_t1(m, omega, c):
        G = m['G']
        gew = {}
        for i, x in enumerate(XS):
            zeile = {FEAT[j]: round(float(G[i, j]), 4) for j in np.nonzero(G[i])[0]}
            if zeile:
                gew[x] = dict(sorted(zeile.items(), key=lambda z: -abs(z[1])))
        return {'version': 1, 'variante': 'T1', 'lambda': lam, 'omega': omega, 'c': round(c, 4), 'faelle': len(faelle), 'schritte': N,
                'beta': round(float(m['beta']), 4), 'gamma': round(float(m['gamma']), 4),
                'hinweis': 'T1 mit echten WLO-Stunden (Gewicht omega) neben den Lehrlisten; Rechenweise RECHENWEISE.md, Mischung l7_mischung.py',
                'grund': {METH[j]: round(float(m['b'][j]), 4) for j in range(K)}, 'gewichte': gew}

    fw = {}
    base_w = [kennzahlen(T0W, np.where(IST_W & (WFALTE == fo))[0])['frei']['treffer1'] for fo in range(5)]
    base_l = [kennzahlen(T0W, np.where(S_FALTE == fo)[0])['frei']['treffer1'] for fo in range(5)]
    fw['heute'] = {'wlo_treffer1': round(float(np.mean(base_w)), 2), 'lehr_treffer1': round(float(np.mean(base_l)), 2),
                   'wlo_falten': base_w}
    for om in OMEGA:
        e = {'rein': {'wlo': [], 'lehr': []}, **{f'mu{mu:g}': {'wlo': [], 'lehr': []} for mu in MU}, 'c': []}
        for fo in range(5):
            lern = np.where(((S_FALTE != fo) & (S_FALTE >= 0)) | (IST_W & (WFALTE != fo) & (WFALTE >= 0) & (om > 0)))[0]
            tw, tl = np.where(IST_W & (WFALTE == fo))[0], np.where(S_FALTE == fo)[0]
            m = lerne(X1, lern, lam, np.where(IST_W[lern], om, 1.0))
            R = np.asarray(X1 @ np.asarray(M @ m['G'].T).T)
            c = faktor_c(R, lern[~IST_W[lern]])
            e['c'].append(round(c, 4))
            sc = werte(m, X1)
            e['rein']['wlo'].append(kennzahlen(sc, tw)['frei']['treffer1'])
            e['rein']['lehr'].append(kennzahlen(sc, tl)['frei']['treffer1'])
            for mu in MU:
                sm = T0W + mu * c * R
                e[f'mu{mu:g}']['wlo'].append(kennzahlen(sm, tw)['frei']['treffer1'])
                e[f'mu{mu:g}']['lehr'].append(kennzahlen(sm, tl)['frei']['treffer1'])
            if 'wlo-tabellen' in opt and om > 0:
                json.dump(tabelle_t1(m, om, c), open(f"{opt['wlo-tabellen']}-w{om:g}-f{fo}.json", 'w', encoding='utf8', newline='\n'), ensure_ascii=False)
            print('F', om, fo, e['rein']['wlo'][-1], e['rein']['lehr'][-1], f'{time.time() - t0_uhr:.0f}s', flush=True)
        fw[f'omega{om:g}'] = {k: ({q: {'mittel': round(float(np.mean(v[q])), 2), 'falten': v[q]} for q in v} if k != 'c' else v) for k, v in e.items()}
        print('F', om, json.dumps({k: (v['wlo']['mittel'], v['lehr']['mittel']) for k, v in fw[f'omega{om:g}'].items() if k != 'c'}), flush=True)
        if 'wlo-tabellen' in opt and om > 0:
            alle = np.where((S_FALTE >= 0) | (IST_W & (WFALTE >= 0)))[0]
            m = lerne(X1, alle, lam, np.where(IST_W[alle], om, 1.0))
            R = np.asarray(X1 @ np.asarray(M @ m['G'].T).T)
            c = faktor_c(R, alle[~IST_W[alle]])
            json.dump(tabelle_t1(m, om, c), open(f"{opt['wlo-tabellen']}-w{om:g}-alle.json", 'w', encoding='utf8', newline='\n'), ensure_ascii=False)
    ergebnis['echte_stunden'] = {'lambda': lam, 'wlo_schritte': int(IST_W.sum()), 'wlo_faelle': len({s['fall'] for s in schritte if s['rolle'] == 'wlol'}),
                                 'hinweis': 'Treffer 1 (frei): erster freier Kandidat unter den Zielen; WLO: verwendete Methoden des Beitrags '
                                            'mit passender Lernfunktion; gemessen nur in der zurückgehaltenen Falte', **fw}

ergebnis['sekunden'] = round(time.time() - t0_uhr)
json.dump(ergebnis, open(aus_p, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in ergebnis.items() if k != 'varianten'}, ensure_ascii=False))
