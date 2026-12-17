"""Brauchen Methoden die Stundenmerkmale? Messung am Methoden-Gold (2026-12-17).

    python3 scripts/modell-messung/methoden_werte.py

Grundlage wie methoden_parameter.py (60 Szenarien, 259 Kettenschritte, Kandidatenpool je Schritt), dazu die
Stundenmerkmale je Szenario (evaluation/method-selection/gold/stundenmerkmale-haiku.jsonl, Haiku, Fassung 2).

Varianten des bedingten Logits je Schritt (5-fach-CV nach Szenario, gleiche Falten wie methoden_parameter.py):
  A  alle Methodenmerkmale (Stand des Berichts 4.2)
  B  A + Brücke über den SKOS-Bezug: trägt die Methode einen relatedMatch-Wert des Stundenmerkmals
     (hauptarbeitsform → Handlung, stundenfunktion → Lernfunktion, sozialform → Interaktion, vorlauf → Raum-Zeit),
     getrennt nach Hauptschritt und Randschritt
  C  A + gelernte Paare Stundenmerkmal-Wert × Methodenwert (Kategorie, erste Handlung, erste Interaktion, erste
     Lernfunktion): Obergrenze dafür, was eigene Werte an Methoden bringen könnten, ohne sie zu kuratieren
Dazu je Brücke die Akzeptanzquote mit und ohne Passung und McNemar B gegen A, C gegen A.
"""
import collections, json, os, random
import numpy as np
import scipy.stats as st
from scipy.optimize import minimize

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# Merkmale je Kandidat wie im Parameterbericht: der Kopf von methoden_parameter.py (Laden und merkmale()) wird übernommen.
_src = open(os.path.join(ROOT, 'scripts/modell-messung/methoden_parameter.py'), encoding='utf8').read()
exec(_src[:_src.index('\nzeilen = []')])  # noqa: S102 – eigenes Repo-Skript, nur Lade- und Merkmalsteil

SM = {json.loads(l)['scenarioId']: json.loads(l) for l in open(os.path.join(ROOT, 'evaluation/method-selection/gold/stundenmerkmale-haiku.jsonl'))}
vocab = {s['id']: s for s in json.load(open(os.path.join(ROOT, 'data/vocab.json')))['schemes']}
BRUECKE = {'actions': ('handlung', 'handlungNeben'), 'lernfunktion': ('lernfunktion',), 'interaktion': ('interaktion',), 'raumzeit': ('raumzeit',)}
STUNDE = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf']
ziele = {}  # (feld, wert) -> [(schema, code)]
for f in STUNDE:
    for w in vocab[f]['werte']:
        ziele[(f, w['id'])] = [tuple(r.split('/vocab/')[1].split('/', 1)) for r in w.get('relatedMatch') or []]


def bruecke(b, sm, rolle):
    out = []
    for f in STUNDE:
        z = [(s, c) for s, c in ziele.get((f, sm.get(f)), []) if s in BRUECKE]
        if not z:
            continue
        traegt = any(c in (b.get(feld) or []) for s, c in z for feld in BRUECKE[s])
        out.append(f'bruecke:{f}={"ja" if traegt else "nein"}|{"haupt" if rolle == "haupt" else "rand"}')
    return out


def paare_(b, sm):
    mw = [('kat', (b.get('kategorie') or ['∅'])[0].rsplit('/', 1)[-1]), ('h1', (b.get('handlung') or ['∅'])[0]),
          ('i1', (b.get('interaktion') or ['∅'])[0]), ('lf1', (b.get('lernfunktion') or ['∅'])[0])]
    return [f'paar:{f}={sm.get(f)}×{k}={v}' for f in STUNDE for k, v in mw]


zeilen = []
for i, s in enumerate(paare['schritte']):
    c, g = gs[(s['fall'], s['schritt'])]
    schritt = next(x for x in ketten[s['kette']]['schritte'] if x['id'] == s['schritt'])
    ok = set(g['gold_acceptable_methods']) | {g['gold_primary_method']}
    sm = SM[s['fall']]
    for k in s['pool']:
        if k in B:
            zeilen.append(dict(i=i, k=k, a=merkmale(B[k], schritt, s['rolle']), b=bruecke(B[k], sm, s['rolle']),
                               c=paare_(B[k], sm), y=k in ok, fall=s['fall']))
Y = np.array([z['y'] for z in zeilen], dtype=float)
schritt_von = np.array([z['i'] for z in zeilen])
faelle = sorted({z['fall'] for z in zeilen})
print(f'{len(zeilen)} Paare, {len(np.unique(schritt_von))} Schritte, {len(faelle)} Szenarien\n')

print('| Brücke | Rolle | akzeptabel, Methode trägt den Wert | ohne | n ja/nein |\n|---|---|---:|---:|---:|')
q = collections.defaultdict(lambda: [0, 0])
for z in zeilen:
    for m in z['b']:
        q[m][0] += 1
        q[m][1] += z['y']
for f in STUNDE:
    for r in ('haupt', 'rand'):
        ja, nein = q.get(f'bruecke:{f}=ja|{r}'), q.get(f'bruecke:{f}=nein|{r}')
        if ja and nein:
            print(f'| {f} | {r} | {ja[1] / ja[0]:.1%} | {nein[1] / nein[0]:.1%} | {ja[0]}/{nein[0]} |')


def matrix(teile):
    namen = sorted({m for z in zeilen for t in teile for m in z[t]})
    idx = {m: j for j, m in enumerate(namen)}
    X = np.zeros((len(zeilen), len(namen)))
    for r, z in enumerate(zeilen):
        for t in teile:
            for m in z[t]:
                X[r, idx[m]] = 1
    return X


def fit(X, rows, lam):
    Xr, yr, sr = X[rows], Y[rows], schritt_von[rows]
    gr = [np.where(sr == s)[0] for s in np.unique(sr)]

    def nll(w):
        z = Xr @ w
        loss, grad = lam * w @ w, 2 * lam * w
        for gi in gr:
            if yr[gi].sum() == 0:
                continue
            zi = z[gi] - z[gi].max()
            p = np.exp(zi) / np.exp(zi).sum()
            ziel = yr[gi] / yr[gi].sum()
            loss -= (ziel * np.log(p + 1e-12)).sum()
            grad -= Xr[gi].T @ (ziel - p)
        return loss, grad

    return minimize(nll, np.zeros(X.shape[1]), jac=True, method='L-BFGS-B').x


def treffer(X, lam=1.0):
    """Je Schritt 1, wenn die erste Wahl außerhalb der Trainingsfalte akzeptabel ist."""
    out = {}
    fs = faelle[:]
    random.Random(7).shuffle(fs)
    for k in range(5):
        test = set(fs[k::5])
        tr = np.array([r for r, z in enumerate(zeilen) if z['fall'] not in test])
        te = np.array([r for r, z in enumerate(zeilen) if z['fall'] in test])
        sc = X[te] @ fit(X, tr, lam)
        for s in np.unique(schritt_von[te]):
            j = np.where(schritt_von[te] == s)[0]
            out[s] = Y[te[j[int(np.argmax(sc[j]))]]]
    return out


def mcnemar(a, b):
    nb = sum(1 for s in a if b[s] > a[s])
    na = sum(1 for s in a if a[s] > b[s])
    return nb, na, (st.binomtest(nb, nb + na).pvalue if nb + na else 1.0)


A = treffer(matrix(['a']))
print(f'\nA alle Methodenmerkmale: Acc-1 {np.mean(list(A.values())):.1%}')
import sys
VARIANTEN = [] if '--nur-zerlegung' in sys.argv else [('B + Brücke (SKOS-Bezug)', ['a', 'b'], 1.0), ('C + gelernte Paare', ['a', 'c'], 1.0),
                                                     ('C + gelernte Paare (stärker geglättet)', ['a', 'c'], 4.0), ('B+C', ['a', 'b', 'c'], 4.0)]
for name, teile, lam in VARIANTEN:
    V = treffer(matrix(teile), lam)
    nb, na, p = mcnemar(A, V)
    print(f'{name}: Acc-1 {np.mean(list(V.values())):.1%}  (gewinnt {nb}, verliert {na} Schritte gegen A, p = {p:.2f})')

# Welche Stundenmerkmale tragen die Paare? Je Merkmal nur seine Paare; Kontrolle: Stundenmerkmale zwischen den
# Szenarien vertauscht (gleiche Zahl an Paarmerkmalen, aber ohne Bezug zum Szenario).
print('\n| nur Paare von | Acc-1 | gewinnt/verliert gegen A | p |\n|---|---:|---:|---:|')
for f in STUNDE:
    for z in zeilen:
        z['cf'] = [m for m in z['c'] if m.startswith(f'paar:{f}=')]
    V = treffer(matrix(['a', 'cf']))
    nb, na, p = mcnemar(A, V)
    print(f'| {f} | {np.mean(list(V.values())):.1%} | {nb}/{na} | {p:.2f} |')
rnd = random.Random(3)
for lauf in range(3):
    perm = faelle[:]
    rnd.shuffle(perm)
    tausch = dict(zip(faelle, perm))
    for z in zeilen:
        z['cp'] = paare_(B[z['k']], SM[tausch[z['fall']]])
    V = treffer(matrix(['a', 'cp']))
    nb, na, p = mcnemar(A, V)
    print(f'Kontrolle vertauscht {lauf + 1}: Acc-1 {np.mean(list(V.values())):.1%} ({nb}/{na}, p = {p:.2f})')
