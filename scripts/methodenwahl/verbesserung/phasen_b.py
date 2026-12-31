"""B und C des Messplans evaluation/methodenwahl/verbesserung/PLAN.md: Phasenteil (Phasenangabe × Methodenmerkmal) über dem Stundenwert.

  python phasen_b.py eingaben <ordner>          -> <ordner>/stunden-*.jsonl {fall, m, kand} für werte_je_fall.mts
  python phasen_b.py rechnen <ordner> <aus.json> [--wlo=<praefix der WLO-Phasen>]

Erwartet in <ordner>: werte-train-wlo.jsonl, werte-zurueck-wlo.jsonl, werte-zurueck-data.jsonl (werte_je_fall.mts; Tafel wlo-passt bzw. data),
bei --wlo zusätzlich werte-wlophasen-wlo.jsonl und werte-wlophasen-data.jsonl.
"""
import collections
import json
import os
import random
import sys

import numpy as np
import scipy.sparse as sp
from scipy.optimize import minimize

D = os.environ.get('FMT_NB_DATEN', 'C:/Users/jan/github/fmt-nachbewertung-daten') + '/'
W = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')) + '/'
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
KERN = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart', 'handlung']
ART_TEILE = {'hauptsatz (stunde, reihe-stunde)': {'stunde', 'reihe-stunde'}, 'reihe': {'reihe'}, 'aktivitaet': {'aktivitaet'}, 'methode': {'methode'}}
SAETZE = {'train': ('faelle.jsonl', 'urteile.jsonl', 'kandidaten.jsonl'), 'zurueck': ('faelle-zurueck.jsonl', 'urteile-zurueck.jsonl', 'kandidaten-zurueck.jsonl')}
TEXTE = {'faelle.jsonl': 'texte.jsonl', 'faelle-zurueck.jsonl': 'texte-zurueck.jsonl'}
from sozialform import sozialform  # noqa: E402


VARIANTEN = next((x[12:].split(',') for x in sys.argv if x.startswith('--varianten=')), ['b0', 'b-ohne', 'b1', 'b2', 'c1'])
OHNE_VERWENDET = '--ohne-verwendet' in sys.argv
MIT_KONTROLLE = '--mit-kontrolle' in sys.argv
ZIEL_VERWENDET = '--ziel=verwendet' in sys.argv  # Ziel: in der Phase verwendet (statt Urteil „passt“); verwendete Methoden bleiben dann unter den Kandidaten  # die zufällige Kontrollmethode je Phase mitlernen (breiterer Bereich des Stundenwerts)
NUR_SAETZE = next((x[7:].split(',') for x in sys.argv if x.startswith('--saetze=')), None)  # nur die Kandidaten der App (ohne die im Ablauf verwendeten Methoden, die kandidaten.mts dazunimmt)


def phasen(faelle, urteile, kand, gruppe=None):
    """Je Phase: fall, gruppe, m, funktion, stelle, lf/sf/af, Sozialform nach Regeln auf den Phasentext, Kandidaten ohne Kontrolle mit Urteil."""
    U = {d['fall']: d for d in zeilen(urteile)}
    tdatei = TEXTE.get(os.path.basename(faelle), faelle.replace('-faelle.jsonl', '-texte.jsonl'))
    tdatei = tdatei if os.path.isabs(tdatei) else D + tdatei
    TX = {d['fall']: {p['nr']: p.get('text') for p in d['phasen']} for d in zeilen(tdatei)} if os.path.exists(tdatei) else {}
    K = {d['fall']: d.get('kontrolle', {}) for d in zeilen(kand)}
    aus = []
    for f in zeilen(faelle):
        if f['fall'] not in U:
            continue
        nrs = [p['nr'] for p in f['phasen']]
        fx = {p['nr']: p.get('funktion') for p in f['phasen']}
        ve = {p['nr']: set(p.get('verwendet') or f.get('verwendet') or []) for p in f['phasen']}
        for p in U[f['fall']]['phasen']:
            if p['nr'] not in fx:
                continue
            i = nrs.index(p['nr'])
            kontrolle = K.get(f['fall'], {}).get(str(p['nr']))
            u = {k: int(v) for k, v in p['u'].items() if (MIT_KONTROLLE or k != kontrolle) and not (OHNE_VERWENDET and k in ve[p['nr']])}
            aus.append({'fall': f['fall'], 'gruppe': (gruppe or {}).get(f['fall'], f['fall']), 'm': f['m'], 'funktion': fx[p['nr']],
                        'stelle': 'erste' if i == 0 else 'letzte' if i == len(nrs) - 1 else 'mitte', 'lf': p.get('lf'), 'sf': p.get('sf'),
                        'af': p.get('af'), 'u': u, 've': sorted(ve[p['nr']]), 'art': f.get('art'), 'sf_regel': sozialform(TX.get(f['fall'], {}).get(p['nr']))})
    return aus


def eingaben(ordner, wlo=None):
    os.makedirs(ordner, exist_ok=True)
    saetze = dict(SAETZE)
    if wlo:
        saetze['wlophasen'] = (wlo + '-faelle.jsonl', wlo + '-urteile.jsonl', wlo + '-kandidaten.jsonl')
    for s, (fa, ur, ka) in saetze.items():
        P = phasen(*(x if os.path.isabs(x) else D + x for x in (fa, ur, ka)))
        je = collections.defaultdict(set)
        m = {}
        for p in P:
            je[p['fall']] |= set(p['u'])
            m[p['fall']] = p['m']
        with open(os.path.join(ordner, f'stunden-{s}.jsonl'), 'w', encoding='utf8', newline='\n') as f:
            for k in sorted(je):
                f.write(json.dumps({'fall': k, 'm': m[k], 'kand': sorted(je[k])}, ensure_ascii=False) + '\n')
        print(s, len(P), 'Phasen', len(je), 'Fälle')


def stundenwerte(p):
    return {d['fall']: d['w'] for d in zeilen(p)}


def phasenwert_tab():
    t = json.load(open(W + 'data/methodenwerte.json', encoding='utf8'))['phasen']
    return lambda k, f: float(np.log(max(t['methoden'].get(k, {}).get(f, 0.0), 0.01) / t['basis'][f])) if f in t['basis'] and k in t['methoden'] else 0.0


def merkmale_methoden():
    kat = json.load(open(D + 'eingang/katalog.json', encoding='utf8'))
    n = collections.Counter(x for v in kat.values() for x in v['merkmale'])
    mm = sorted(x for x, c in n.items() if c >= 5)
    return kat, mm


class Vorhersage:
    """P(sf | Funktion, Stelle, Stunde) und P(af | …), multinomiales Logit, lückenfest (jede zweite Lernzeile nur mit Kern)."""

    def __init__(self, P, seed=42):
        from sklearn.linear_model import LogisticRegression
        r = random.Random(seed)
        lern = r.sample(P, min(80000, len(P)))
        zeilen_ = [self.zeile(p, voll=(i % 2 == 0)) for i, p in enumerate(lern)]
        self.vok = {x: j for j, x in enumerate(sorted({x for z in zeilen_ for x in z}))}
        X = self.matrix(zeilen_)
        self.mod = {}
        for feld in ('sf', 'af'):
            y = np.array([p[feld] or 'keine-angabe' for p in lern])
            self.mod[feld] = LogisticRegression(C=1.0, max_iter=300).fit(X, y)

    @staticmethod
    def zeile(p, voll=True):
        out = [f'funktion={p["funktion"]}', f'stelle={p["stelle"]}']
        for k, ws in p['m'].items():
            if voll or k in KERN:
                out += [f'{k}={w}' for w in ws if w != 'keine-angabe']
        return out

    def matrix(self, zs):
        r, c = [], []
        for i, z in enumerate(zs):
            for x in z:
                if x in getattr(self, 'vok', {}):
                    r.append(i)
                    c.append(self.vok[x])
        return sp.csr_matrix((np.ones(len(r), np.float32), (r, c)), shape=(len(zs), len(self.vok)))

    def verteilung(self, P):
        X = self.matrix([self.zeile(p) for p in P])
        return {feld: (m.classes_, m.predict_proba(X)) for feld, m in self.mod.items()}


def angaben(P, art, vorh=None):
    """Phasenangaben je Phase als {angabe: gewicht}."""
    V = vorh.verteilung(P) if vorh and art in ('b2', 'c1') else None
    aus = []
    for i, p in enumerate(P):
        a = {f'funktion={p["funktion"]}': 1.0, f'stelle={p["stelle"]}': 1.0}
        if art == 'b-sf-regel' and p.get('sf_regel'):
            a[f'sf={p["sf_regel"]}'] = 1.0
        if art in ('b1', 'b-sf', 'b-sfaf'):
            for feld in {'b1': ('lf', 'sf', 'af'), 'b-sf': ('sf',), 'b-sfaf': ('sf', 'af')}[art]:
                if p.get(feld):
                    a[f'{feld}={p[feld]}'] = 1.0
        if V:
            for feld, (kl, pr) in V.items():
                for k, w in zip(kl, pr[i]):
                    if w >= 0.05:
                        a[f'{feld}~{k}'] = float(w)
        if art == 'c1':
            for k in KERN:
                for w in p['m'].get(k, []):
                    if w != 'keine-angabe':
                        a[f'{p["funktion"]}×{k}={w}'] = 1.0
        aus.append(a)
    return aus


class Phasenteil:
    def __init__(self, methoden, mm, kat):
        self.ix = {k: j for j, k in enumerate(methoden)}
        mix = {x: j for j, x in enumerate(mm)}
        r, c = [], []
        for k, j in self.ix.items():
            for x in kat.get(k, {'merkmale': ()})['merkmale']:
                if x in mix:
                    r.append(j)
                    c.append(mix[x])
        self.V = sp.csr_matrix((np.ones(len(r)), (r, c)), shape=(len(methoden), len(mm)))

    def bau(self, P, A, L, PW, vok=None, min_n=20):
        if vok is None:
            n = collections.Counter(x for a in A for x in a)
            vok = {x: j for j, x in enumerate(sorted(x for x, c in n.items() if c >= min_n))}
        r, c, v = [], [], []
        for i, a in enumerate(A):
            for x, g in a.items():
                if x in vok:
                    r.append(i)
                    c.append(vok[x])
                    v.append(g)
        Um = sp.csr_matrix((v, (r, c)), shape=(len(A), len(vok)))
        pi, ci, y, l, pw = [], [], [], [], []
        for i, p in enumerate(P):
            ks = [k for k in p['u'] if k in self.ix]
            ziel = (lambda k: 1.0 if k in p.get('ve', ()) else 0.0) if ZIEL_VERWENDET else (lambda k: {2: 1.0, 1: 0.5}.get(p['u'][k], 0.0))
            s = sum(ziel(k) for k in ks)
            for k in ks:
                pi.append(i)
                ci.append(self.ix[k])
                y.append(ziel(k) / s if s else 0.0)
                l.append(L[i].get(k, 0.0))
                pw.append(PW[i][k])
        return vok, {'U': Um, 'pi': np.array(pi), 'ci': np.array(ci), 'y': np.array(y), 'L': np.array(l), 'PW': np.array(pw), 'n': len(P)}

    def werte(self, th, X, mit_w=True):
        nU, nV = X['U'].shape[1], self.V.shape[1]
        b, g = th[0], th[1]
        s = b * X['L'] + g * X['PW']
        if mit_w and nU:
            Wm = th[2:].reshape(nU, nV)
            B = (X['U'] @ Wm) @ self.V.T.toarray() if False else X['U'] @ (Wm @ self.V.T.toarray())
            s = s + np.asarray(B)[X['pi'], X['ci']]
        return s

    def fit(self, X, lam, mit_w=True):
        nU, nV = X['U'].shape[1], self.V.shape[1]
        VT = self.V.T.toarray()
        n = X['n']
        gruppen = X['pi']

        def f(th):
            b, g = th[0], th[1]
            s = b * X['L'] + g * X['PW']
            if mit_w:
                Wm = th[2:].reshape(nU, nV)
                B = X['U'] @ (Wm @ VT)
                s = s + np.asarray(B)[X['pi'], X['ci']]
            mx = np.full(n, -np.inf)
            np.maximum.at(mx, gruppen, s)
            e = np.exp(s - mx[gruppen])
            z = np.bincount(gruppen, e, n)
            ysum = np.bincount(gruppen, X['y'], n)
            loss = -(X['y'] * (s - mx[gruppen] - np.log(z[gruppen]))).sum() / n
            gs = (e / z[gruppen] * ysum[gruppen] - X['y']) / n
            grad = [gs @ X['L'], gs @ X['PW']]
            if mit_w:
                G = sp.csr_matrix((gs, (X['pi'], X['ci'])), shape=(n, VT.shape[1]))
                dW = np.asarray((X['U'].T @ G) @ VT.T) if False else np.asarray((X['U'].T @ G).toarray() @ self.V.toarray())
                loss += lam * (th[2:] ** 2).sum()
                return loss, np.concatenate([grad, (dW + 2 * lam * Wm).ravel()])
            return loss, np.array(grad)
        th0 = np.zeros(2 + (nU * nV if mit_w else 0))
        th0[0] = 1.0
        r = minimize(f, th0, jac=True, method='L-BFGS-B', options={'maxiter': 300})
        return r.x


def mass(P, s, X):
    """Je Phase mit Urteil 2 und mehr als drei Kandidaten: Anteil der 2 unter den ersten drei, erster ist 2."""
    je = collections.defaultdict(list)
    for j, i in enumerate(X['pi']):
        je[i].append(j)
    aus = {}
    inv = {v: k for k, v in X['ix'].items()}
    for i, js in je.items():
        ks = [inv[X['ci'][j]] for j in js]
        gut = {k for k in ks if P[i]['u'][k] == 2}
        if not gut or len(ks) <= 3:
            continue
        o = [ks[j] for j in sorted(range(len(js)), key=lambda q: (-s[js[q]], ks[q]))]
        aus[i] = (len(gut & set(o[:3])) / min(3, len(gut)), float(o[0] in gut))
    return aus


def bereich(werte, gruppen, n=2000, seed=42):
    g = sorted(set(gruppen.values()))
    gi = {x: j for j, x in enumerate(g)}
    S, N = np.zeros(len(g)), np.zeros(len(g))
    for k, v in werte.items():
        S[gi[gruppen[k]]] += v
        N[gi[gruppen[k]]] += 1
    r = np.random.default_rng(seed)
    z = []
    for _ in range(n):
        j = r.integers(0, len(g), len(g))
        z.append(S[j].sum() / N[j].sum())
    return [float(round(100 * S.sum() / N.sum(), 1)), float(round(100 * np.percentile(z, 2.5), 1)), float(round(100 * np.percentile(z, 97.5), 1))]


def rechnen(ordner, aus, wlo=None):
    kat, mm = merkmale_methoden()
    pw = phasenwert_tab()
    T = phasen(*(D + x for x in SAETZE['train']))
    Z = phasen(*(D + x for x in SAETZE['zurueck']))
    saetze = {'zurueck': (Z, {'wlo': 'werte-zurueck-wlo.jsonl', 'data': 'werte-zurueck-data.jsonl'})}
    if wlo:
        gr = {d['fall']: d.get('gruppe', d['fall']) for d in zeilen(D + 'einfluss/app/app-verwendet.jsonl')}
        d2 = {d['fall'] for d in zeilen(D + 'faelle-wlo.jsonl') if d.get('d2')}
        WP = phasen(wlo + '-faelle.jsonl', wlo + '-urteile.jsonl', wlo + '-kandidaten.jsonl', gr)
        saetze['wlo-phasen'] = (WP, {'wlo': 'werte-wlophasen-wlo.jsonl', 'data': 'werte-wlophasen-data.jsonl', 'falten': 'werte-wlophasen-falten.jsonl'})
    methoden = sorted({k for P in [T] + [s[0] for s in saetze.values()] for p in P for k in p['u']})
    pt = Phasenteil(methoden, mm, kat)
    LT = stundenwerte(os.path.join(ordner, 'werte-train-wlo.jsonl'))
    r = random.Random(42)
    T = [p for p in T if LT.get(p['fall'])]
    faelle = sorted({p['fall'] for p in T})
    r.shuffle(faelle)
    wahl = set(faelle[:len(faelle) // 5])
    vorh = Vorhersage(T)
    VZ = vorh.verteilung(Z)
    erg_vorh = {}
    for feld, (kl, pr) in VZ.items():
        wahr = [p[feld] or 'keine-angabe' for p in Z]
        oben = kl[pr.argmax(1)]
        mehr = collections.Counter(p[feld] or 'keine-angabe' for p in T).most_common(1)[0][0]
        erg_vorh[feld] = {'treffer': round(100 * float(np.mean([a == b for a, b in zip(oben, wahr)])), 1),
                          'haeufigster_wert': mehr, 'treffer_haeufigster': round(100 * float(np.mean([w == mehr for w in wahr])), 1)}
    print('Vorhersage an den zurückgehaltenen Phasen', erg_vorh, flush=True)
    T_lern = r.sample(T, min(80000, len(T)))
    erg = {'stand': '2026-12-31', 'messplan': 'evaluation/methodenwahl/verbesserung/PLAN.md (B, C)', 'lern_phasen': len(T_lern), 'varianten': {}}
    PWf = lambda P: [{k: pw(k, p['funktion']) for k in p['u']} for p in P]
    modelle = {}
    for art in VARIANTEN:
        A = angaben(T_lern, art, vorh)
        L = [LT[p['fall']] for p in T_lern]
        vok, X = pt.bau(T_lern, A, L, PWf(T_lern))
        if art == 'b0':
            th, lam = pt.fit(X, 0, mit_w=False), None
        else:
            innen = [i for i, p in enumerate(T_lern) if p['fall'] not in wahl]
            best = None
            for lam in (1e-4, 1e-3, 1e-2):
                Pi = [T_lern[i] for i in innen]
                _, Xi = pt.bau(Pi, [A[i] for i in innen], [L[i] for i in innen], PWf(Pi), vok)
                thi = pt.fit(Xi, lam)
                Pv = [p for p in T_lern if p['fall'] in wahl]
                _, Xv = pt.bau(Pv, angaben(Pv, art, vorh), [LT[p['fall']] for p in Pv], PWf(Pv), vok)
                Xv['ix'] = pt.ix
                mv = mass(Pv, pt.werte(thi, Xv), Xv)
                q = np.mean([a for a, _ in mv.values()])
                if best is None or q > best[0]:
                    best = (q, lam)
            lam = best[1]
            th = pt.fit(X, lam)
        modelle[art] = (vok, th, lam)
        print(art, 'gelernt, lam', lam, len(vok), 'Angaben', flush=True)
    for satz, (P, werte) in saetze.items():
        for stunde, datei in werte.items():
            if not os.path.exists(os.path.join(ordner, datei)) or (NUR_SAETZE and satz not in NUR_SAETZE):
                continue
            L0 = stundenwerte(os.path.join(ordner, datei))
            Pm = [p for p in P if L0.get(p['fall'])]
            gruppen = {}
            je = {}
            for art, (vok, th, lam) in modelle.items():
                _, X = pt.bau(Pm, angaben(Pm, art, vorh), [L0[p['fall']] for p in Pm], PWf(Pm), vok)
                X['ix'] = pt.ix
                m = mass(Pm, pt.werte(th, X, mit_w=art != 'b0'), X)
                je[art] = m
                gruppen = {i: Pm[i]['gruppe'] for i in m}
            for art, m in je.items():
                schluessel = f'{satz} | Stundenwert {stunde} | {art}'
                x = {'phasen': len(m), 'unter_3': bereich({i: a for i, (a, _) in m.items()}, gruppen),
                     'erste': bereich({i: b for i, (_, b) in m.items()}, gruppen)}
                if art != 'b0':
                    b = je['b0']
                    x['gegen_b0_unter_3'] = bereich({i: m[i][0] - b[i][0] for i in m if i in b}, gruppen)
                    x['gegen_b0_erste'] = bereich({i: m[i][1] - b[i][1] for i in m if i in b}, gruppen)
                if satz == 'wlo-phasen':
                    dd = {i: m[i][0] for i in m if Pm[i]['fall'] in d2}
                    if dd:
                        x['d2_unter_3'] = bereich(dd, gruppen)
                    for teil, arten in ART_TEILE.items():
                        ii = [i for i in m if Pm[i]['art'] in arten]
                        if not ii:
                            continue
                        y = {'phasen': len(ii), 'beitraege': len({Pm[i]['fall'] for i in ii}),
                             'unter_3': bereich({i: m[i][0] for i in ii}, gruppen), 'erste': bereich({i: m[i][1] for i in ii}, gruppen)}
                        if art != 'b0':
                            y['gegen_b0_unter_3'] = bereich({i: m[i][0] - je['b0'][i][0] for i in ii if i in je['b0']}, gruppen)
                            y['gegen_b0_erste'] = bereich({i: m[i][1] - je['b0'][i][1] for i in ii if i in je['b0']}, gruppen)
                        x[teil] = y
                mit = [i for i in m if Pm[i].get('sf_regel')]
                if mit:
                    x['phasen_mit_regel_angabe'] = {'phasen': len(mit), 'unter_3': bereich({i: m[i][0] for i in mit}, gruppen)}
                    if art != 'b0':
                        x['phasen_mit_regel_angabe']['gegen_b0_unter_3'] = bereich({i: m[i][0] - je['b0'][i][0] for i in mit if i in je['b0']}, gruppen)
                        if 'b-ohne' in je and art != 'b-ohne':
                            x['phasen_mit_regel_angabe']['gegen_b_ohne_unter_3'] = bereich({i: m[i][0] - je['b-ohne'][i][0] for i in mit if i in je['b-ohne']}, gruppen)
                    if 'b-ohne' in je and art not in ('b0', 'b-ohne'):
                        x['gegen_b_ohne_unter_3'] = bereich({i: m[i][0] - je['b-ohne'][i][0] for i in m if i in je['b-ohne']}, gruppen)
                erg['varianten'][schluessel] = x
                print(schluessel, x, flush=True)
    erg['lambda'] = {a: v[2] for a, v in modelle.items()}
    erg['vorhersage_sf_af'] = erg_vorh
    with open(aus, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')



def exportieren(ordner, aus, art='b-ohne', lam=1e-4):
    """Lernt eine Variante an den Trainingsphasen und schreibt den Phasenteil als Tabelle (Angabe × Methodenmerkmal) für die App-Messung."""
    kat, mm = merkmale_methoden()
    pw = phasenwert_tab()
    T = phasen(*(D + x for x in SAETZE['train']))
    LT = stundenwerte(os.path.join(ordner, 'werte-train-wlo.jsonl'))
    T = [p for p in T if LT.get(p['fall'])]
    methoden = sorted({k for p in T for k in p['u']})
    pt = Phasenteil(methoden, mm, kat)
    r = random.Random(42)
    vorh = Vorhersage(T) if art in ('b2', 'c1') else None
    T_lern = r.sample(T, min(80000, len(T)))
    vok, X = pt.bau(T_lern, angaben(T_lern, art, vorh), [LT[p['fall']] for p in T_lern], [{k: pw(k, p['funktion']) for k in p['u']} for p in T_lern])
    th = pt.fit(X, lam)
    Wm = th[2:].reshape(len(vok), len(mm))
    inv = {j: x for x, j in vok.items()}
    out = {'stand': '2026-12-31', 'variante': art, 'lambda': lam, 'ohne_verwendet': OHNE_VERWENDET, 'mit_kontrolle': MIT_KONTROLLE, 'ziel': 'verwendet' if ZIEL_VERWENDET else 'passt', 'beta_stundenwert': float(th[0]),
           'gamma_phasenwert': float(th[1]),
           'angaben': {inv[i]: {mm[j]: round(float(Wm[i, j]), 5) for j in range(len(mm)) if abs(Wm[i, j]) >= 1e-4} for i in range(len(vok))},
           'methodenmerkmale': {k: [x for x in kat[k]['merkmale'] if x in set(mm)] for k in kat}}
    with open(aus, 'w', encoding='utf8', newline='\n') as f:
        json.dump(out, f, ensure_ascii=False)
    print('geschrieben', aus, len(vok), 'Angaben', 'beta', th[0], 'gamma', th[1])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    o = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--') and '=' in x)
    if a[0] == 'eingaben':
        eingaben(a[1], o.get('wlo'))
    elif a[0] == 'exportieren':
        exportieren(a[1], a[2], o.get('art', 'b-ohne'), float(o.get('lam', 1e-4)))
    else:
        rechnen(a[1], a[2], o.get('wlo'))
