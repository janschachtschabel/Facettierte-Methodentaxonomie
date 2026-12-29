"""Einfluss aller Merkmale auf eine Wahl (Messplan docs/superpowers/plans/2026-12-29-einfluss-alle-merkmale.md).

  python scripts/einfluss/alle_merkmale.py <faelle.jsonl> <ausgabe.json> [--reihenfolgen=200] [--ziehungen=100] [--kerne=3] [--ohne=a,b]

faelle.jsonl je Zeile {fall, gruppe?, m: {Merkmal: [Werte]}, ziel: [Werte]} (alle_faelle.py baut sie; nicht im Repo). Gemessen wird wie am
25.12. (shapley.py): erklärter Anteil eines linearen Modells (Ridge, je Merkmalsmenge die beste von 5, 20 und 100; 0/1-Spalte je Wert) auf nicht gelernten Fällen, fünf Falten nach
Gruppe. Je Merkmal Shapley (gezogene Reihenfolgen, je mit Umkehrung), allein und zuletzt hinzu; Bereiche über gewichtete Ziehungen der Fälle.
Ausgabe nur Summenwerte in Prozentpunkten.
"""
import hashlib
import json
import os
import sys

os.environ.setdefault('OMP_NUM_THREADS', '1')
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
os.environ.setdefault('MKL_NUM_THREADS', '1')

import numpy as np  # noqa: E402

import shapley as sh  # noqa: E402

OHNE = 'keine-angabe'
RIDGES, SEED = (5.0, 20.0, 100.0), 20261229
KERN = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart', 'handlung']
RAHMEN = ['bildungsstufe', 'fach', 'fachbereich', 'planungsprofil']
MENGEN = {'Kern 9': KERN, 'Kern 9 und Ansatz': KERN + ['ansatz'], 'Kern 9, Ansatz und Rahmen': KERN + ['ansatz'] + RAHMEN,
          'Kern 9, Ansatz, Rahmen und Kette': KERN + ['ansatz'] + RAHMEN + ['kette', 'ablaufkette']}


def zeilen(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def werte(v):
    return [w for w in (v if isinstance(v, list) else [v]) if w not in (None, '', OHNE)]


def aufbau(faelle, ohne=()):
    """X (Fälle × Wertespalten), Y (Ziel 0/1), Spalten je Merkmal, Info (Merkmale, Anteil der Fälle mit Wert)."""
    merkmale = sorted({k for f in faelle for k, v in f['m'].items() if werte(v)} - set(ohne))
    teile, gruppen, n = [], [], 0
    for k in merkmale:
        m, _ = sh.einheitsspalten([werte(f['m'].get(k)) for f in faelle])
        teile.append(m)
        gruppen.append(range(n, n + m.shape[1]))
        n += m.shape[1]
    Y, _ = sh.einheitsspalten([werte(f['ziel']) for f in faelle])
    belegt = {k: round(sum(bool(werte(f['m'].get(k))) for f in faelle) / len(faelle), 3) for k in merkmale}
    return np.hstack(teile), Y, gruppen, {'merkmale': merkmale, 'belegt': belegt, 'faelle': len(faelle), 'zielwerte': Y.shape[1]}


def falten(faelle, k=5, seed=SEED):
    """k Paare (Lern-, Messfälle als Indizes); eine Gruppe (sonst der Fall) liegt ganz in einer Falte."""
    g = sorted({f.get('gruppe') or f['fall'] for f in faelle})
    ort = dict(zip(g, np.random.default_rng(seed).permutation(len(g)) % k))
    falte = np.array([ort[f.get('gruppe') or f['fall']] for f in faelle])
    return [(np.flatnonzero(falte != i), np.flatnonzero(falte == i)) for i in range(k)]


def mengen(merkmale, angaben=MENGEN):
    """Name → Nummern der vorhandenen Merkmale; leere Mengen und solche, die nichts zur vorigen hinzufügen, fallen weg."""
    aus, vorher = {}, None
    for name, ms in angaben.items():
        ix = [i for i, m in enumerate(merkmale) if m in ms]
        if ix and ix != vorher:
            aus[name] = vorher = ix
    return aus


def bewerte(X, Y, gruppen, teile, reihenfolgen=200, seed=SEED, ziehung=None, mengen=None, einzeln=True):
    """Kennzahlen als Anteile; ohne Reihenfolgen kein Shapley. ziehung: Fälle mit Zurücklegen gezogen (Gewichte).

    mengen: Name → Merkmalsnummern; gibt den Anteil der Menge allein und den Zusatz aller übrigen Merkmale dazu."""
    g = np.ones(len(X), np.float32)
    if ziehung is not None:
        g = np.bincount(np.random.default_rng([seed, ziehung]).integers(0, len(X), len(X)), minlength=len(X)).astype(np.float32)
    vor = [sh.vorbereitet(sh.produkte(X[a], Y[a], g[a]), sh.produkte(X[b], Y[b], g[b])) for a, b in teile]
    null = sum(sh.fehler(v, [], RIDGES[0]) for v in vor)
    k = len(gruppen)

    def v(wahl):
        """Bester Anteil über die Glättungsstärken: Mit vielen Spalten und wenigen Fällen braucht das Modell mehr Glättung als mit wenigen."""
        s = [c for i in sorted(wahl) for c in gruppen[i]]
        return max(1 - sum(sh.fehler(x, s, r) for x in vor) / null for r in RIDGES)

    voll = v(range(k))
    aus = {'gesamt': voll}
    if einzeln:
        aus |= {'allein': np.array([v([i]) for i in range(k)]), 'zuletzt': np.array([voll - v([j for j in range(k) if j != i]) for i in range(k)])}
    for name, ix in (mengen or {}).items():
        aus[f'menge|{name}'] = w = v(ix)
        aus[f'zusatz zu|{name}'] = voll - w
    rest = None
    if reihenfolgen:
        aus['shapley'], rest = sh.shapley_gezogen(v, k, reihenfolgen, seed)
    return aus, rest


def bereich(punkt, zuege):
    """95-%-Bereich aus der Streuung der Ziehungen um ihr Mittel, angelegt am Punktwert (wie zusammenhang.bereich): Eine Ziehung enthält nur
    rund 63 % verschiedene Fälle, ihr Modell erklärt deshalb im Mittel weniger."""
    if len(zuege) > 1:
        lo, hi = np.percentile(zuege, [2.5, 97.5]) - np.mean(zuege) + punkt
    else:
        lo = hi = np.nan
    return [round(100 * float(punkt), 2), round(100 * float(lo), 2), round(100 * float(hi), 2)]


def zusammenfassen(punkt, zuege, merkmale):
    """Prozentpunkte: Gesamtanteil und je Merkmal [Wert, 2,5 %, 97,5 %] über die Ziehungen."""
    aus = {}
    for name, x in punkt.items():
        if np.ndim(x) == 0:
            aus[name] = bereich(x, [z[name] for z in zuege if name in z])
        elif name == 'shapley':
            aus[name] = {m: round(100 * float(w), 3) for m, w in zip(merkmale, x)}
        else:
            aus[name] = {m: bereich(x[i], [z[name][i] for z in zuege if name in z]) for i, m in enumerate(merkmale)}
    return aus


ARBEIT = {}


def _bereit(daten):
    """Startet ein Arbeitsprozess neu (Windows: spawn), bekommt er die Daten hierüber."""
    ARBEIT['daten'] = daten


JE_TEIL = 20


def _eine(auftrag):
    ziehung, reihenfolgen, seed = auftrag
    X, Y, gruppen, teile, M, einzeln = ARBEIT['daten']
    return bewerte(X, Y, gruppen, teile, reihenfolgen, seed, ziehung, M, einzeln)


def teile_zusammen(teile):
    """Shapley aus gleich großen Teilen der Reihenfolgen (je eigener Seed): Mittel und Standardfehler des Mittels."""
    w = np.array([t[0]['shapley'] for t in teile])
    e = np.array([t[1] for t in teile])
    return w.mean(0), np.sqrt((e ** 2).sum(0)) / len(teile)


def main(argv):
    opt = dict((a[2:].split('=', 1) + [''])[:2] for a in argv if a.startswith('--'))
    eingang, ziel = [a for a in argv if not a.startswith('--')]
    f = zeilen(eingang)
    X, Y, gruppen, info = aufbau(f, {x for x in opt.get('ohne', '').split(',') if x})
    nur_mengen = 'nur-mengen' in opt
    M = mengen(info['merkmale'])
    ARBEIT['daten'] = (X, Y, gruppen, falten(f), M, not nur_mengen)
    reihen, n = 0 if nur_mengen else int(opt.get('reihenfolgen', 200)), int(opt.get('ziehungen', 100))
    stuecke = max(1, reihen // JE_TEIL) if reihen else 0
    from concurrent.futures import ProcessPoolExecutor
    auftraege = [(None, reihen // stuecke, SEED + c) for c in range(stuecke)] + [(z, 0, SEED) for z in range(n)]
    with ProcessPoolExecutor(int(opt.get('kerne', 3)), initializer=_bereit, initargs=(ARBEIT['daten'],)) as pool:
        roh = list(pool.map(_eine, auftraege))
    punkt, rest = (roh[0][0], None) if stuecke else _eine((None, 0, SEED))
    if stuecke:
        punkt['shapley'], rest = teile_zusammen(roh[:stuecke])
        reihen = stuecke * (reihen // stuecke)
    zuege = [z for z, _ in roh[stuecke:]]
    aus = {'stand': '2026-12-29', 'messplan': 'docs/superpowers/plans/2026-12-29-einfluss-alle-merkmale.md', **info,
           'gruppen': len({x.get('gruppe') or x['fall'] for x in f}), 'reihenfolgen': reihen, 'ziehungen': n, 'seed': SEED, 'ridge': list(RIDGES),
           'pruefsumme': hashlib.sha256(open(eingang, 'rb').read()).hexdigest(),
           'software': {'python': sys.version.split()[0], 'numpy': np.__version__},
           'anteil': zusammenfassen(punkt, zuege, info['merkmale']),
           'mengen': {name: [info['merkmale'][i] for i in ix] for name, ix in M.items()},
           'shapley_fehler': {m: round(100 * float(e), 3) for m, e in zip(info['merkmale'], rest)} if rest is not None else None}
    with open(ziel, 'w', encoding='utf8', newline='\n') as d:
        json.dump(aus, d, ensure_ascii=False, indent=1)
        d.write('\n')


if __name__ == '__main__':
    main(sys.argv[1:])
