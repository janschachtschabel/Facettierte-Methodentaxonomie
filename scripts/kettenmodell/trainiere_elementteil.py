"""Elementteil der Ketten- oder Ansatzwahl an allen Lernfällen: je Merkmal zwei gemeinsame Gewichte (Passung, Widerspruch zum Element), auf einer
festen Tabelle als Ausgangswert, wie lerne_elemente in scripts/kettenfix/vergleich/elementwahl.py, aber mit Gewichten je Fall.

  python scripts/kettenmodell/trainiere_elementteil.py kette <paket> <kettenwerte.json> <ziel.json> --ohne-faelle=<jsonl> [--auswahl=<json>]
      [--C=0.01] [--ablauf=1] [--strafe=1,10,100,1000] [--kerne=5]
  python scripts/kettenmodell/trainiere_elementteil.py ansatz <paket> <ansatzwerte.json> <ziel.json> --lesungen=<A.jsonl> --ohne-faelle=<jsonl>
      [--auswahl=<json>] [--C=0.3] [--strafe=…] [--kerne=5]

Lernfälle wie trainiere_alle_werte.py (kette) bzw. trainiere_alle_ansatzwerte.py (ansatz), mit ihrer Kopie nur mit den Kernköpfen und ihren
Gewichten (je Fall auf Mittel 1 gebracht). Der Ausgangswert eines Falls ist die Summe der Tabelle, die ohne seine Falte gelernt ist (sonst lernt
der Elementteil gegen eine zu sichere Tabelle); fünf Falten wie dort, mit denselben C. Die Strafe wählt eine zurückgehaltene Falte (Falte 0).
Passung und Widerspruch wie elementteil in packages/fmt-core/src/elementgewichte.ts; Profile kette:/ansatz:<id> aus data/elementmerkmale.json.
Geschrieben werden {merkmal: [Passung, Widerspruch]} (nur Zahlen).
"""
import json
import os
import sys

import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, '..', '..'))
sys.path.insert(0, HIER)
sys.path.insert(0, os.path.join(WURZEL, 'scripts', 'kettenfix', 'vergleich'))
import trainiere_alle_ansatzwerte as TA  # noqa: E402
import trainiere_alle_werte as TK  # noqa: E402
from zurueckgehalten_kette import stundenwerte  # noqa: E402


def profile_laden(art, pfad=None):
    with open(pfad or os.path.join(WURZEL, 'data', 'elementmerkmale.json'), encoding='utf8') as f:
        d = json.load(f)
    v = f'{art}:'
    return {k[len(v):]: p for k, p in d['elemente'].items() if k.startswith(v)}, [m['id'] for m in d['merkmale']]


def tafel(zeilen, kandidaten, profile, merkmale):
    """X: Fall × Kandidat × (Passung, Widerspruch je Merkmal), float32, wie passung in elementgewichte.ts; vektorisiert je Merkmal."""
    sw = [stundenwerte(z) for z in zeilen]
    X = np.zeros((len(zeilen), len(kandidaten), 2 * len(merkmale)), np.float32)
    for j, m in enumerate(merkmale):
        werte = sorted({w for s in sw for w in s.get(m, {})})
        if not werte:
            continue
        ix = {w: i for i, w in enumerate(werte)}
        S = np.zeros((len(zeilen), len(werte)), np.float32)
        for i, s in enumerate(sw):
            for w, g in s.get(m, {}).items():
                S[i, ix[w]] += g
        teiler = np.maximum(1.0, S.sum(1, keepdims=True))
        P = np.zeros((len(kandidaten), len(werte)), np.float32)
        W = np.zeros_like(P)
        for e, k in enumerate(kandidaten):
            am = (profile.get(k) or {}).get(m) or []
            kern = {w for w in am if w[0] not in '+-'}
            moeglich = {w[1:] for w in am if w[0] == '+'}
            gegen = {w[1:] for w in am if w[0] == '-'}
            for w, i in ix.items():
                if w in kern:
                    P[e, i] = 1.0
                elif w in moeglich:
                    P[e, i] = 0.5
                elif kern or w in gegen:
                    W[e, i] = 1.0
        X[:, :, 2 * j] = (S @ P.T) / teiler
        X[:, :, 2 * j + 1] = (S @ W.T) / teiler
    return X


def lerne(X, Y, grund, gewicht, strafe, runden=25):
    """Bedingtes Logit mit gemeinsamen Gewichten je Spalte, festem Ausgangswert grund und Gewicht je Fall, Newton-Schritte."""
    w = np.zeros(X.shape[2])
    g = gewicht[:, None]
    ziel = np.einsum('fe,fem->m', Y * g, X)
    for _ in range(runden):
        s = X @ w + grund
        s = s - s.max(1, keepdims=True)
        q = np.exp(s)
        q /= q.sum(1, keepdims=True)
        mitte = np.einsum('fe,fem->fm', q, X)
        A = (X * np.sqrt(q * g)[:, :, None]).reshape(-1, X.shape[2])
        H = A.T @ A - (mitte * np.sqrt(gewicht)[:, None]).T @ (mitte * np.sqrt(gewicht)[:, None]) + strafe * np.eye(len(w))
        schritt = np.linalg.solve(H, ziel - (mitte * g).sum(0) - strafe * w)
        w = w + schritt
        if abs(schritt).max() < 1e-5:
            break
    return w


def treffer(X, w, grund, ok, kandidaten, k):
    s = grund + X @ w
    oben = np.argsort(-s, 1)[:, :k]
    return np.array([bool({kandidaten[i] for i in z} & o) for z, o in zip(oben, ok)], float)


def bereite(art, paket, tab_pfad, schalter):
    """Zeilen (alle Köpfe und Kopie mit Kernköpfen), Ziel, passende, Gewicht, Falte und Ausgangswert außerhalb der Falte."""
    ohne = set()
    for p in filter(None, schalter.get('ohne-faelle', '').split(',')):
        ohne |= {d['fall'] for d in TK.zeilen(p)}
    with open(tab_pfad, encoding='utf8') as f:
        tab = json.load(f)
    if art == 'kette':
        faelle = TK.lernfaelle(paket, ohne)
        kandidaten = list(tab['ketten'])
        C, ablauf = float(schalter.get('C', 0.01)), float(schalter.get('ablauf', 1))
        gew = np.array([TK.gewicht(f, ablauf) for f in faelle])
        ziel = [f['kette'] for f in faelle]
        falte = TK.falten(faelle) if hasattr(TK, 'falten') else TA.falten(faelle)

        def tabelle_ohne(lern):
            return TK.lerne(lern, C, ablauf)
    else:
        faelle = TA.lernfaelle(paket, schalter['lesungen'], ohne)
        kandidaten = [a['id'].removeprefix('approach.') for a in tab['ansaetze']]
        C = float(schalter.get('C', 0.3))
        gew = np.ones(len(faelle))
        ziel = [f['ziel'] for f in faelle]
        falte = TA.falten(faelle)

        def tabelle_ohne(lern):
            return TA.lerne(lern, C)
    from joblib import Parallel, delayed

    def summe_falte(f):
        dv, m = tabelle_ohne([x for x, g in zip(faelle, falte) if g != f])
        test = [x for x, g in zip(faelle, falte) if g == f]
        aus = []
        for fass in ('x', 'x9'):
            D = m.decision_function(dv.transform([x[fass] for x in test]))
            if D.ndim == 1:
                D = np.stack([-D / 2, D / 2], 1)
            spalte = {c: i for i, c in enumerate(m.classes_)}
            aus.append(np.stack([D[:, spalte[k]] if k in spalte else np.full(len(test), -10.0) for k in kandidaten], 1))
        return f, aus
    teile = Parallel(n_jobs=int(schalter.get('kerne', 5)))(delayed(summe_falte)(f) for f in range(5))
    n = len(faelle)
    grund = np.zeros((2 * n, len(kandidaten)))
    for f, (gx, g9) in teile:
        ix = np.where(falte == f)[0]
        grund[ix], grund[n + ix] = gx, g9
    zeilen = [x['x'] for x in faelle] + [x['x9'] for x in faelle]
    Y = np.array([[1.0 if k == z else 0.0 for k in kandidaten] for z in ziel] * 2)
    ok = [x['ok'] for x in faelle] * 2
    g = np.concatenate([gew, gew])
    return {'faelle': faelle, 'kandidaten': kandidaten, 'zeilen': zeilen, 'Y': Y, 'ok': ok, 'gewicht': g / g.mean(),
            'falte': np.concatenate([falte, falte]), 'grund': grund, 'k': 1 if art == 'kette' else 2}


def main(argv):
    schalter = {a[2:].split('=', 1)[0]: a.split('=', 1)[1] for a in argv if a.startswith('--')}
    pos = [a for a in argv if not a.startswith('--')]
    if len(pos) != 4 or pos[0] not in ('kette', 'ansatz'):
        sys.exit(__doc__)
    art, paket, tab_pfad, ziel = pos
    b = bereite(art, paket, tab_pfad, schalter)
    profile, alle = profile_laden(art)
    sw_feld = {m for z in b['zeilen'] for m in stundenwerte(z)}
    merkmale = [m for m in alle if m in sw_feld and any(m in (p or {}) for p in profile.values())]
    X = tafel(b['zeilen'], b['kandidaten'], profile, merkmale)
    print(len(b['faelle']), 'Lernfälle,', len(merkmale), 'Merkmale,', X.shape, flush=True)
    lern, test = b['falte'] != 0, b['falte'] == 0
    ohne_el = treffer(X[test], np.zeros(X.shape[2]), b['grund'][test], [o for o, t in zip(b['ok'], test) if t], b['kandidaten'], b['k'])
    gt = b['gewicht'][test]
    wahl = []
    for strafe in [float(x) for x in schalter.get('strafe', '1,10,100,1000').split(',')]:
        w = lerne(X[lern], b['Y'][lern], b['grund'][lern], b['gewicht'][lern], strafe)
        t = treffer(X[test], w, b['grund'][test], [o for o, x in zip(b['ok'], test) if x], b['kandidaten'], b['k'])
        wahl.append({'strafe': strafe, 'treffer': round(100 * float((t * gt).sum() / gt.sum()), 2)})
        print(wahl[-1], flush=True)
    beste = max(wahl, key=lambda x: x['treffer'])
    w = lerne(X, b['Y'], b['grund'], b['gewicht'], beste['strafe'])
    aus = {m: [round(float(w[2 * j]), 3), round(float(w[2 * j + 1]), 3)] for j, m in enumerate(merkmale)
           if abs(w[2 * j]) > 1e-3 or abs(w[2 * j + 1]) > 1e-3}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('geschrieben', ziel, len(aus), 'Merkmale', flush=True)
    if 'auswahl' in schalter:
        with open(schalter['auswahl'], 'w', encoding='utf8', newline='\n') as f:
            json.dump({'art': art, 'lernfaelle': len(b['faelle']), 'merkmale': len(merkmale), 'falte_0_ohne_elementteil':
                       round(100 * float((ohne_el * gt).sum() / gt.sum()), 2), 'strafe': wahl, 'gewaehlt': beste['strafe']}, f, ensure_ascii=False, indent=1)
            f.write('\n')


if __name__ == '__main__':
    main(sys.argv[1:])
