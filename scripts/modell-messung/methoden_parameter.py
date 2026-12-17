"""Vermessung der Methodenmerkmale am Methoden-Gold (Kettenfix 2026-12-17).

    python3 scripts/modell-messung/methoden_parameter.py [--json=docs/qualitaet/kettenfix-methoden-parameter.json]

Grundlage: evaluation/method-selection/gold/method-gold-60-v1.0.json (60 Szenarien, 259 Kettenschritte, je Schritt
primäre, akzeptable und ungeeignete Methode, blind gelabelt) und evaluation/modell-messung/paare.json (je Schritt der
Kandidatenpool: alle Methoden mit passender Lernfunktion). Merkmale je Kandidat: alle Facetten der Methode
(data/bausteine) und die Passung zum Schritt (Handlung, Aufgabentyp, Rolle, Lernfunktion an erster Stelle).

Ausgabe:
1. Je Merkmal: Informationsanteil an „akzeptabel“ über alle Schritt-Kandidat-Paare (I(X;Y)/H(Y), permutationskorrigiert),
   Cramér's V und die Akzeptanzquote je Wert (häufigste Werte).
2. Bedingtes Logit je Schritt (Softmax über den Pool, 5-fach-Kreuzvalidierung nach Szenario): Acc-1 mit allen
   Merkmalen, und Verlust je Merkmalsgruppe beim Weglassen.
Braucht numpy, scipy.
"""
import collections, json, math, os, random, sys
import numpy as np
import scipy.stats as st
from scipy.optimize import minimize

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
gold = json.load(open(os.path.join(ROOT, 'evaluation/method-selection/gold/method-gold-60-v1.0.json')))['cases']
paare = json.load(open(os.path.join(ROOT, 'evaluation/modell-messung/paare.json')))
B = {}
for f in os.listdir(os.path.join(ROOT, 'data/bausteine')):
    if f.endswith('.json'):
        d = json.load(open(os.path.join(ROOT, 'data/bausteine', f)))
        B[d['kennung']] = d
# support.function liegt nur in den FMT-4.1-Quelldaten (data/fmt4/methoden), nicht in den projizierten Bausteinen.
SUPPORT = {}
for f in os.listdir(os.path.join(ROOT, 'data/fmt4/methoden')):
    if f.endswith('.json'):
        d = json.load(open(os.path.join(ROOT, 'data/fmt4/methoden', f)))
        werte = [a['wert'] for a in d.get('aussagen') or [] if isinstance(a, dict) and a.get('facette') == 'support.function']
        SUPPORT[d.get('kennung') or f[:-5]] = werte
kj = json.load(open(os.path.join(ROOT, 'data/ketten.json')))
ketten = {k['id']: k for k in (kj['ketten'] if isinstance(kj, dict) else kj)}
gs = {(c['scenarioId'], s['stepId']): (c, s) for c in gold for s in c['steps']}

LISTEN = ['lernfunktion', 'interaktion', 'engagement', 'repraesentation', 'weltbezug', 'feedback', 'sequenz', 'rolle',
          'anleitung', 'aufgabe', 'fachbereich', 'ansatz', 'kategorie', 'raumzeit', 'lernzielniveau', 'schrittklasse']
EINZEL = ['technik', 'status', 'reichweite']


def stufe(v, grenzen):
    for g in grenzen:
        if v <= g:
            return f'≤{g}'
    return f'>{grenzen[-1]}'


def merkmale(b, schritt, rolle):
    """Merkmal → Wert (für die Statistik) als Liste von 'merkmal=wert'."""
    f = []
    for k in LISTEN:
        for v in b.get(k) or []:
            f.append(f'{k}={v}')
    for k in EINZEL:
        if b.get(k):
            f.append(f'{k}={b[k]}')
    for v in SUPPORT.get(b['kennung']) or ['keine']:
        f.append(f'support.function={v}')
    for k, v in (b.get('steuerung') or {}).items():
        f.append(f'steuerung.{k}={v}')
    grade = [e.get('grad') for e in b.get('evidenz') or [] if isinstance(e, dict)]
    f.append('evidenz=' + (min(grade) if grade else 'keine'))
    f.append('dauerMin=' + stufe(b.get('dauerMin', 0), [5, 10, 20, 45]))
    f.append('vorbereitung=' + stufe(b.get('vorbereitungMin', 0), [0, 15, 45]))
    f.append('internet=' + str(bool(b.get('internet'))))
    f.append('spezialisiert=' + str(bool(b.get('spezialisiert'))))
    # Passung zum Kettenschritt
    sh, sa = set(schritt.get('handlung') or []), set(schritt.get('aufgabentyp') or [])
    h = b.get('handlung') or []
    f.append('passt:handlung=' + ('kern' if sh & set(h) else 'neben' if sh & set(b.get('handlungNeben') or []) else 'fremd' if sh and h else '?'))
    f.append('passt:aufgabentyp=' + ('ja' if sa & set(b.get('aufgabentyp') or []) else 'nein' if sa and b.get('aufgabentyp') else '?'))
    f.append('passt:funktion1=' + str((b.get('lernfunktion') or [''])[0] in (schritt.get('funktion') or [])))
    f.append('passt:rolle=' + rolle)
    return f


zeilen = []  # (schritt_idx, kandidat, merkmale, akzeptabel, ungeeignet, fall)
for i, s in enumerate(paare['schritte']):
    c, g = gs[(s['fall'], s['schritt'])]
    schritt = next(x for x in ketten[s['kette']]['schritte'] if x['id'] == s['schritt'])
    ok = set(g['gold_acceptable_methods']) | {g['gold_primary_method']}
    for k in s['pool']:
        if k in B:
            zeilen.append((i, k, merkmale(B[k], schritt, s['rolle']), k in ok, k in g['gold_unsuitable_methods'], s['fall']))
Y = [z[3] for z in zeilen]


def H(xs):
    c = collections.Counter(xs)
    n = len(xs)
    return -sum(v / n * math.log2(v / n) for v in c.values())


MI = lambda a, b: H(a) + H(b) - H(list(zip(a, b)))
Hy = H(Y)
gruppen = sorted({m.split('=')[0] for z in zeilen for m in z[2]})
out = {'paare': len(zeilen), 'schritte': len(paare['schritte']), 'quote_akzeptabel': float(np.mean(Y)), 'merkmale': []}
print(f'# Methodenmerkmale und Gold-Akzeptanz\n\n{len(zeilen)} Schritt-Kandidat-Paare aus {len(paare["schritte"])} Schritten, '
      f'akzeptabel {np.mean(Y):.1%}.\n')
print('| Merkmal | Info-Anteil | Cramér V | Akzeptanz je Wert (häufigste) |\n|---|---:|---:|---|')
rnd = random.Random(1)
stat = []
for g in gruppen:
    # bei Listen: erster Wert je Paar als Hauptwert, für die Quote alle Werte
    werte = []
    for z in zeilen:
        v = [m.split('=', 1)[1] for m in z[2] if m.split('=')[0] == g]
        werte.append(v[0] if v else '∅')
    basis = []
    for _ in range(10):
        p = werte[:]
        rnd.shuffle(p)
        basis.append(MI(p, Y))
    info = (MI(werte, Y) - np.mean(basis)) / Hy
    ka, kb = sorted(set(werte)), [False, True]
    t = np.zeros((len(ka), 2))
    for w, y in zip(werte, Y):
        t[ka.index(w), int(y)] += 1
    V = math.sqrt(st.chi2_contingency(t, correction=False)[0] / t.sum()) if len(ka) > 1 else 0.0
    quote = collections.defaultdict(lambda: [0, 0])
    for z in zeilen:
        for m in z[2]:
            if m.split('=')[0] == g:
                quote[m.split('=', 1)[1]][0] += 1
                quote[m.split('=', 1)[1]][1] += z[3]
    top = sorted(quote.items(), key=lambda x: -x[1][0])[:4]
    stat.append(dict(merkmal=g, info=info, V=V, quoten={k: v[1] / v[0] for k, v in quote.items() if v[0] >= 20}))
    print(f'| {g} | {info:.1%} | {V:.2f} | ' + ', '.join(f'{k} {v[1] / v[0]:.0%} (n={v[0]})' for k, v in top) + ' |')
out['merkmale'] = stat

# Bedingtes Logit je Schritt
namen = sorted({m for z in zeilen for m in z[2]})
idx = {m: j for j, m in enumerate(namen)}
X = np.zeros((len(zeilen), len(namen)))
for r, z in enumerate(zeilen):
    for m in z[2]:
        X[r, idx[m]] = 1
schritt_von = np.array([z[0] for z in zeilen])
faelle = sorted({z[5] for z in zeilen})


def fit(rows, maske, lam=1.0):
    Xr = X[rows][:, maske]
    yr = np.array([Y[r] for r in rows], dtype=float)
    sr = schritt_von[rows]
    gruppen_ = [np.where(sr == s)[0] for s in np.unique(sr)]

    def nll(w):
        z = Xr @ w
        loss, grad = lam * w @ w, 2 * lam * w
        for gi in gruppen_:
            zi = z[gi] - z[gi].max()
            p = np.exp(zi) / np.exp(zi).sum()
            ziel = yr[gi] / max(yr[gi].sum(), 1)
            if yr[gi].sum() == 0:
                continue
            loss -= (ziel * np.log(p + 1e-12)).sum()
            grad -= Xr[gi].T @ (ziel - p)
        return loss, grad

    return minimize(nll, np.zeros(maske.sum()), jac=True, method='L-BFGS-B').x


def acc1(maske):
    treffer = n = 0
    rnd2 = random.Random(7)
    fs = faelle[:]
    rnd2.shuffle(fs)
    for k in range(5):
        test = set(fs[k::5])
        tr = [r for r, z in enumerate(zeilen) if z[5] not in test]
        te = [r for r, z in enumerate(zeilen) if z[5] in test]
        w = fit(tr, maske)
        z = X[te][:, maske] @ w
        for s in np.unique(schritt_von[te]):
            gi = [te[j] for j in np.where(schritt_von[te] == s)[0]]
            best = gi[int(np.argmax(z[[te.index(r) for r in gi]]))]
            treffer += Y[best]
            n += 1
    return treffer / n


alle = np.ones(len(namen), dtype=bool)
ziel_modell = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--modell=')), None)
if ziel_modell:
    # Methodenmodell für die Engine: auf allen Schritten trainiert, ohne Merkmale ohne Signal (support.function, passt:rolle)
    maske = np.array([not (n_.startswith('support.function=') or n_.startswith('passt:rolle=')) for n_ in namen])
    # --falte=k/n: ohne die Szenarien der Falte k trainieren (Kreuzvalidierung des Einsatzwegs in der Engine)
    falte = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--falte=')), None)
    zeilen_tr = list(range(len(zeilen)))
    if falte:
        k_, n_f = map(int, falte.split('/'))
        fs = faelle[:]
        random.Random(7).shuffle(fs)
        test = set(fs[k_::n_f])
        zeilen_tr = [r for r, z in enumerate(zeilen) if z[5] not in test]
        print('Testszenarien: ' + ','.join(sorted(test)))
    w = fit(zeilen_tr, maske)
    gew = {n_: round(float(x), 4) for n_, x in zip([n_ for n_, m in zip(namen, maske) if m], w) if abs(x) >= 1e-4}
    with open(ziel_modell, 'w') as f:
        json.dump({'version': 1, 'quelle': 'evaluation/method-selection/gold/method-gold-60-v1.0.json',
                   'beschreibung': 'Bedingtes Logit je Kettenschritt über Methodenmerkmale und Passung Schritt-Methode (scripts/modell-messung/methoden_parameter.py)',
                   'gewichte': dict(sorted(gew.items()))}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'{len(gew)} Gewichte → {ziel_modell}')
    sys.exit(0)
ziel_scores = next((a.split('=', 1)[1] for a in sys.argv[1:] if a.startswith('--scores=')), None)
if ziel_scores:
    # Logit-Scores außerhalb der Trainingsfalte je Schritt und Poolplatz, im Format der Modellmessung (für methodengold.mts)
    oof = np.zeros(len(zeilen))
    fs = faelle[:]
    random.Random(7).shuffle(fs)
    for k in range(5):
        test = set(fs[k::5])
        tr = [r for r, z in enumerate(zeilen) if z[5] not in test]
        te = [r for r, z in enumerate(zeilen) if z[5] in test]
        oof[te] = X[te] @ fit(tr, alle)
    wert = {(z[0], z[1]): float(oof[r]) for r, z in enumerate(zeilen)}
    scores = [[wert.get((i, k), -99.0) for k in s['pool']] for i, s in enumerate(paare['schritte'])]
    import gzip
    with gzip.open(ziel_scores, 'wt') as f:
        json.dump({'modell': 'bedingtes-logit-cv', 'scores': scores}, f)
    print(f'Scores → {ziel_scores}')
    sys.exit(0)
basis = acc1(alle)
print(f'\n## Bedingtes Logit je Schritt (5-fach-CV nach Szenario)\n\nAcc-1 mit allen Merkmalen: {basis:.1%} '
      f'(zum Vergleich Engine 62,5 %, Zufall {np.mean([np.mean([Y[r] for r in np.where(schritt_von == s)[0]]) for s in np.unique(schritt_von)]):.1%}).\n')
print('| weggelassen | Acc-1 | Verlust (Punkte) |\n|---|---:|---:|')
abl = []
for g in gruppen:
    m = np.array([not n_.startswith(g + '=') for n_ in namen])
    a = acc1(m)
    abl.append((basis - a, g, a))
for d, g, a in sorted(abl, reverse=True):
    print(f'| {g} | {a:.1%} | {d * 100:+.1f} |')
out['logit'] = {'acc1': basis, 'weglassen': [dict(merkmal=g, acc1=a, verlust=d) for d, g, a in abl]}
for a in sys.argv[1:]:
    if a.startswith('--json='):
        json.dump(out, open(a.split('=', 1)[1], 'w'), ensure_ascii=False, indent=1)
