"""Wie viel sagt jeder Parameter über Kette und Methoden aus? (Messplan docs/superpowers/plans/2026-12-25-einflussanalyse.md)

  python scripts/einfluss/zusammenhang.py <paket> <eingang> <ausgabe.json> [--ziehungen=200]

Je Satz (synth, wlo-praxis, wlo-gold) und Ziel (kette, methoden): Shapley, allein, zuletzt hinzu, je mit 95-%-Bereich.
Dazu Trefferquoten einer logistischen Regression, Gegenrechnungen (Ridge, mit Kita) und die Prüfung auf gemeinsamen
Blick. Nur Summenwerte in der Ausgabe. Braucht numpy und scikit-learn.
"""
import os

for v in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ.setdefault(v, '1')
import collections
import json
import platform
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import sklearn
from sklearn.linear_model import LogisticRegression

import daten
import shapley as sh

FALTEN, SEED = 5, 20261225
P = daten.PARAMETER


def matrizen(faelle, ziel):
    teile, gruppen, n = [], [], 0
    for p in P:
        m, namen = sh.einheitsspalten([f['m'][p] for f in faelle])
        teile.append(m)
        gruppen.append(range(n, n + len(namen)))
        n += len(namen)
    if ziel == 'kette':
        Y, _ = sh.einheitsspalten([f['kette'] for f in faelle])
    else:
        namen = sorted({x for f in faelle for x in f['methoden']})
        ort = {x: i for i, x in enumerate(namen)}
        Y = np.zeros((len(faelle), len(namen)), dtype=np.float32)
        for i, f in enumerate(faelle):
            Y[i, [ort[x] for x in f['methoden']]] = 1
    return np.hstack(teile), Y, gruppen


def aufteilung(faelle):
    """Fallnummern je (Lernen, Messen): synth nach Trainingspaket, sonst fünf Falten."""
    n = np.arange(len(faelle))
    lern = np.array([f['lernfall'] for f in faelle])
    if not lern.all():
        return [(n[lern], n[~lern])]
    falte = np.random.default_rng(SEED).permutation(len(faelle)) % FALTEN
    return [(n[falte != k], n[falte == k]) for k in range(FALTEN)]


def anteile(X, Y, gruppen, teile, ridge=5.0, ziehung=None):
    """Mit ziehung: Bootstrap über Fälle; Kopien eines Falls bleiben in derselben Falte."""
    g = np.ones(len(X), np.float32)
    if ziehung is not None:
        z = np.random.default_rng([SEED, ziehung])
        g = np.bincount(z.integers(0, len(X), len(X)), minlength=len(X)).astype(np.float32)
    return sh.alle_anteile([(sh.produkte(X[a], Y[a], g[a]), sh.produkte(X[b], Y[b], g[b])) for a, b in teile], gruppen, ridge)


def kurz(v):
    k = sh.kennzahlen(v)
    maske = {g: sum(1 << P.index(p) for p in ps) for g, ps in daten.GRUPPEN.items()}
    voll = len(v) - 1
    k['gruppe_allein'] = np.array([v[m] for m in maske.values()])
    k['gruppe_zuletzt'] = np.array([v[voll] - v[voll ^ m] for m in maske.values()])
    k['gruppe_shapley'] = np.array([sum(k['shapley'][P.index(p)] for p in ps) for ps in daten.GRUPPEN.values()])
    return k


ARBEIT, KETTEN = {}, {}


def eine(auftrag):
    name, ridge, ziehung = auftrag
    return kurz(anteile(*ARBEIT[name], ridge=ridge, ziehung=ziehung))


def ueber_kette(auftrag):
    """Methoden: erklärt durch Kette, Parameter, beide; dazu je Parameter der Zusatz, wenn die Kette schon bekannt ist."""
    name, ziehung = auftrag
    X, Y, gruppen, teile = ARBEIT[name]
    K = KETTEN[name]
    k, mit = X.shape[1], np.hstack([X, K])
    kette = list(range(k, k + K.shape[1]))
    wahlen = [[], kette, list(range(k)), [*range(k), *kette], *[[*g, *kette] for g in gruppen]]
    z = None if ziehung is None else np.random.default_rng([SEED, ziehung]).integers(0, len(X), len(X))
    g = np.ones(len(X), np.float32) if z is None else np.bincount(z, minlength=len(X)).astype(np.float32)
    summe = np.zeros(len(wahlen))
    for a, b in teile:
        vor = sh.vorbereitet(sh.produkte(mit[a], Y[a], g[a]), sh.produkte(mit[b], Y[b], g[b]))
        summe += [sh.fehler(vor, w, 5.0) for w in wahlen]
    v = 1 - summe / summe[0]
    return {'kette': v[1], 'parameter': v[2], 'beide': v[3], 'zusatz_je_parameter': v[4:] - v[1]}


def bereich(punkt, zuege):
    """95-%-Bereich aus der Streuung der Ziehungen um ihren Mittelwert, angelegt am Punktwert.

    Eine Ziehung enthält nur rund 63 % verschiedene Fälle, das Modell lernt also aus weniger und erklärt im Mittel weniger. Die
    unverschobenen Quantile lägen deshalb zu tief und schlössen den Punktwert teils aus.
    """
    z = np.array(zuege)
    tief, hoch = np.quantile(z, [0.025, 0.975], axis=0) - z.mean(0) + punkt
    return {'wert': np.round(punkt, 5).tolist(), 'tief': np.round(tief, 5).tolist(), 'hoch': np.round(hoch, 5).tolist()}


def treffer(auftrag):
    """Anteil passender Ketten einer logistischen Regression mit den Spalten einer Merkmalsauswahl."""
    name, wahl, ok, ketten = auftrag
    X, _, gruppen, teile = ARBEIT[name]
    if not wahl:
        return float(np.mean([collections.Counter(ketten[i] for i in a).most_common(1)[0][0] in ok[j] for a, b in teile for j in b]))
    s = [c for p in wahl for c in gruppen[P.index(p)]]
    y, gut, n = np.array(ketten), 0, 0
    for a, b in teile:
        m = LogisticRegression(C=1, max_iter=300, tol=1e-3).fit(X[np.ix_(a, s)], y[a])
        gut += sum(k in ok[j] for j, k in zip(b, m.predict(X[np.ix_(b, s)])))
        n += len(b)
    return gut / n


def gemeinsamer_blick(paket):
    """768 Gold-Fälle, Merkmale von Haiku (Rahmen: Fable), Kette einmal von Haiku und einmal von Fable."""
    ev = os.path.join(daten.WURZEL, 'evaluation', 'kettenfix')
    nach = lambda *p: {d['fall']: d for d in daten.zeilen(ev, *p)}
    haiku, gold = nach('llm', 'kette-haiku.jsonl'), nach('ketten-gold.jsonl')
    merk = {d['fall']: d for d in daten.zeilen(paket, 'daten.jsonl')}
    aus = {'haiku': [], 'fable': []}
    for f in sorted(gold):
        if gold[f]['passt_keine'] or f not in haiku or f not in merk:
            continue
        m = {p: merk[f]['labels'].get(p) for p in P}
        for wer, kette in (('haiku', haiku[f]['kette']), ('fable', gold[f]['beste'])):
            aus[wer].append({'fall': f, 'm': m, 'kette': kette, 'lernfall': True})
    return aus


def kreuztabelle(pfad, saetze):
    """Häufigkeiten Parameterwert × Kette und × Methode zum Nachnutzen; Zellen unter 5 Fällen fehlen."""
    with open(pfad, 'w', encoding='utf8', newline='\n') as f:
        f.write('satz,parameter,wert,faelle_mit_wert,ziel,zielwert,faelle\n')
        for satz, faelle in saetze.items():
            for p in P:
                n, zelle = collections.Counter(), collections.Counter()
                for d in faelle:
                    if d['m'][p] is None:
                        continue
                    n[d['m'][p]] += 1
                    zelle.update([(d['m'][p], 'kette', d['kette']), *[(d['m'][p], 'methode', x) for x in d['methoden']]])
                for (w, ziel, x), h in sorted(zelle.items()):
                    if h >= 5:
                        f.write(f'{satz},{p},{w},{n[w]},{ziel},{x},{h}\n')


def main():
    opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    paket, eingang, ziel_datei = [a for a in sys.argv[1:] if not a.startswith('--')]
    ziehungen = int(opt.get('ziehungen', 200))
    saetze, mit_kita = daten.saetze(paket, eingang), daten.saetze(paket, eingang, kita=True)['synth']
    kreuztabelle(os.path.splitext(ziel_datei)[0] + '-kreuztabelle.csv', saetze)
    info, lr = {}, []

    def lade(name, faelle, ziel):
        X, Y, g = matrizen(faelle, ziel)
        ARBEIT[name] = (X, Y, g, aufteilung(faelle))
        info[name] = {'faelle': len(faelle), 'gemessen': sum(len(b) for _, b in ARBEIT[name][3]), 'zielwerte': Y.shape[1],
                      'belegt': {p: round(sum(f['m'][p] is not None for f in faelle) / len(faelle), 3) for p in P}}

    for satz, faelle in saetze.items():
        lade(f'{satz}|kette', faelle, 'kette')
        ok, ketten = [f['ok'] for f in faelle], [f['kette'] for f in faelle]
        for art, wahl in [('ohne alles', []), ('alle', P), *[('allein ' + p, [p]) for p in P], *[('ohne ' + p, [q for q in P if q != p]) for p in P],
                          *[('gruppe ' + g, ps) for g, ps in daten.GRUPPEN.items()]]:
            lr.append((art, (f'{satz}|kette', wahl, ok, ketten)))
        if mit := [f for f in faelle if f['methoden']]:
            lade(f'{satz}|methoden', mit, 'methoden')
            KETTEN[f'{satz}|methoden'] = sh.einheitsspalten([f['kette'] for f in mit])[0]
            info[f'{satz}|methoden']['methoden_je_fall'] = round(sum(len(f['methoden']) for f in mit) / len(mit), 2)
    lade('synth-mit-kita|kette', mit_kita, 'kette')
    for wer, faelle in gemeinsamer_blick(paket).items():
        lade(f'blick-{wer}|kette', faelle, 'kette')

    auftraege = []
    for name in ARBEIT:
        n = 0 if 'kita' in name else ziehungen // 2 if name.startswith('synth') else ziehungen
        auftraege += [(name, 5.0, z) for z in [None, *range(n)]]
        if name.split('|')[0] in saetze:
            auftraege += [(name, r, None) for r in (1.0, 20.0)]
    aus = {'stand': '2026-12-25', 'parameter': P, 'gruppen': daten.GRUPPEN, 'ziehungen': ziehungen, 'seed': SEED,
           'software': {'python': platform.python_version(), 'numpy': np.__version__, 'sklearn': sklearn.__version__},
           'pruefsummen': daten.pruefsummen(*[os.path.join(paket, d) for d in ('daten.jsonl', 'daten-zurueckgehalten.jsonl')],
                                            *[os.path.join(eingang, d) for d in ('ablaeufe-stellen.jsonl', 'sichere-zuordnungen.jsonl', 'wlo-stellen.jsonl')]),
           'saetze': info}
    with ProcessPoolExecutor(int(opt.get('kerne', os.cpu_count()))) as pool:
        quoten = pool.map(treffer, [a for _, a in lr])
        roh = list(pool.map(eine, auftraege, chunksize=2))
        for name in KETTEN:
            punkt, *zuege = pool.map(ueber_kette, [(name, z) for z in [None, *range(ziehungen // 2 if name.startswith('synth') else ziehungen)]])
            info[name]['ueber_kette'] = {m: bereich(punkt[m], [z[m] for z in zuege]) for m in punkt}
        for (art, a), q in zip(lr, quoten):
            info[a[0]].setdefault('trefferquote', {})[art] = round(q, 4)
    for name in ARBEIT:
        teil = {(r, z): k for (n, r, z), k in zip(auftraege, roh) if n == name}
        punkt, zuege = teil[5.0, None], [k for (r, z), k in teil.items() if z is not None]
        info[name]['anteil'] = {m: bereich(punkt[m], [z[m] for z in zuege]) if zuege else {'wert': np.round(punkt[m], 5).tolist()} for m in punkt}
        if (1.0, None) in teil:
            info[name]['shapley_ridge'] = {str(r): np.round(teil[r, None]['shapley'], 5).tolist() for r in (1.0, 20.0)}
    zuege = {w: [k for (n, r, z), k in zip(auftraege, roh) if n == f'blick-{w}|kette' and z is not None] for w in ('haiku', 'fable')}
    punkt = {w: next(k for (n, r, z), k in zip(auftraege, roh) if n == f'blick-{w}|kette' and z is None) for w in zuege}
    aus['gemeinsamer_blick'] = {m: bereich(punkt['haiku'][m] - punkt['fable'][m], [a[m] - b[m] for a, b in zip(zuege['haiku'], zuege['fable'])])
                                for m in ('gesamt', 'shapley')}
    with open(ziel_datei, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()
