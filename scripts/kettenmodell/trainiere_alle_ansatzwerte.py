"""Tabelle der wertebasierten Ansatzwahl mit allen Köpfen des Stundenlesers (Format data/ansatzwerte.json).

  python scripts/kettenmodell/trainiere_alle_ansatzwerte.py <paket mit daten.jsonl> <A.jsonl> <ansatzwerte.json> <tabelle.json>
      [--ohne-faelle=<jsonl>[,…]] [--auswahl=<auswahl.json>] [--kerne=4] [--C=0.01,0.03,0.1,0.3,1,3]

Ziel: die erste Wahl der Ansatzlesung (A.jsonl, {fall, m: {erster, zweiter}}). Ein solches Etikett tragen nur die WLO- und geschriebenen
Stunden; die Abläufe haben keins (ihr Kopf ansatz ist eine der zwölf Familien und bleibt Eingang). Lernfälle: Fälle von daten.jsonl mit
split=train und Ansatzlesung, nie split=test; --ohne-faelle nimmt weitere heraus (die 400 Prüffälle D2).
Merkmale: alle Etiketten des Pakets, auch ansatz (gelesene Familie) und kette, je Wert eine Spalte „kopf=wert“ (Mehrfachwerte je Wert 1,
keine-angabe zählt nicht). Lückenfest: Jeder Lernfall steht ein zweites Mal nur mit den neun Kernköpfen und ansatz da, gleich gewichtet.
Alle Lernfälle zählen gleich (das Ziel stammt überall aus derselben Lesung). C wählt eine fünffache Kreuzprüfung an den Lernfällen
(beide Fassungen eines Falls in derselben Falte; Maß: einer der zwei ersten Vorschläge ist erste oder zweite Wahl der Lesung).
Ansätze und Reihenfolge wie <ansatzwerte.json> (die ausgelieferte Tabelle); ein Ansatz ohne Lernfall bekommt Achse −10 und keine Gewichte.
Multinomiale logistische Regression wie trainiere_ansatzwerte.py. Geschrieben werden nur Zahlen.
"""
import json
import os
import sys

import numpy as np

KERN = ('ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart',
        'handlung')
LUECKE = (*KERN, 'ansatz')
OHNE = (None, '', 'keine-angabe')
SEED = 20261229


def zeilen(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def spalten(labels, nur=None):
    o = {}
    for k, v in labels.items():
        if nur is not None and k not in nur:
            continue
        for w in (v if isinstance(v, list) else [v]):
            if w not in OHNE:
                o[f'{k}={w}'] = 1.0
    return o


def wahlen(m):
    return [m[k][0] for k in ('erster', 'zweiter') if m.get(k) and m[k][0]]


def lernfaelle(paket, lesungen, ohne=frozenset()):
    """[{fall, x (alle Köpfe), x9 (Kern und ansatz), ziel, ok}] der Lernfälle."""
    A = {d['fall']: d['m'] for d in zeilen(lesungen)}
    aus = []
    for d in zeilen(os.path.join(paket, 'daten.jsonl')):
        if d.get('split') != 'train' or d['fall'] in ohne or d['fall'] not in A:
            continue
        w = wahlen(A[d['fall']])
        if not w:
            continue
        e = d.get('labels') or {}
        aus.append({'fall': d['fall'], 'x': spalten(e), 'x9': spalten(e, LUECKE), 'ziel': w[0], 'ok': set(w)})
    return aus


def lerne(faelle, C):
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    dv = DictVectorizer()
    X = dv.fit_transform([f['x'] for f in faelle] + [f['x9'] for f in faelle])
    m = LogisticRegression(C=C, max_iter=5000).fit(X, [f['ziel'] for f in faelle] * 2)
    return dv, m


def tabelle(dv, m, faelle, vorlage, hinweis):
    namen, klassen = dv.get_feature_names_out(), list(m.classes_)
    ids = [a['id'].removeprefix('approach.') for a in vorlage['ansaetze']]
    fremd = set(klassen) - set(ids)
    if fremd:
        raise SystemExit(f'Ziele außerhalb der Tabelle: {sorted(fremd)}')
    coef, achse = m.coef_, m.intercept_
    if len(klassen) == 2:
        coef, achse = np.vstack([-coef[0] / 2, coef[0] / 2]), np.array([-achse[0] / 2, achse[0] / 2])
    zeile = {k: i for i, k in enumerate(klassen)}
    achsen = [round(float(achse[zeile[a]]), 3) if a in zeile else -10.0 for a in ids]
    gewichte = {}
    for j, n in enumerate(namen):
        g = [round(float(coef[zeile[a]][j]), 3) if a in zeile else 0.0 for a in ids]
        if any(g):
            gewichte[n] = g
    return {'version': 1, 'hinweis': hinweis, 'faelle': len(faelle), 'ansaetze': vorlage['ansaetze'], 'achsen': achsen, 'gewichte': gewichte}


def falten(faelle, k=5):
    r = np.random.default_rng(SEED).permutation(len(faelle))
    f = np.empty(len(faelle), int)
    f[r] = np.arange(len(faelle)) % k
    return f


def unter_zwei(m, dv, zeilen_x):
    P = m.predict_proba(dv.transform(zeilen_x))
    oben = np.argsort(-P, 1)[:, :2]
    return [{m.classes_[i] for i in z} for z in oben]


def pruefe(faelle, falte, f, C):
    lern = [x for x, g in zip(faelle, falte) if g != f]
    test = [x for x, g in zip(faelle, falte) if g == f]
    dv, m = lerne(lern, C)
    t = 0
    for fass in ('x', 'x9'):
        t += sum(bool(v & x['ok']) for v, x in zip(unter_zwei(m, dv, [x[fass] for x in test]), test))
    return t, 2 * len(test)


def auswahl(faelle, Cs, kerne):
    from joblib import Parallel, delayed
    falte = falten(faelle)
    auf = [(C, f) for C in Cs for f in range(5)]
    r = Parallel(n_jobs=kerne)(delayed(pruefe)(faelle, falte, f, C) for C, f in auf)
    aus = []
    for C in Cs:
        t = sum(x[0] for (c, _), x in zip(auf, r) if c == C)
        n = sum(x[1] for (c, _), x in zip(auf, r) if c == C)
        aus.append({'C': C, 'unter_zwei': round(100 * t / n, 2)})
    return aus


def main(argv):
    schalter = {a[2:].split('=', 1)[0]: a.split('=', 1)[1] for a in argv if a.startswith('--')}
    pos = [a for a in argv if not a.startswith('--')]
    if len(pos) != 4 or not set(schalter) <= {'ohne-faelle', 'auswahl', 'kerne', 'C'}:
        sys.exit(__doc__)
    paket, lesungen, vorlage_pfad, ziel = pos
    ohne = set()
    for p in filter(None, schalter.get('ohne-faelle', '').split(',')):
        ohne |= {d['fall'] for d in zeilen(p)}
    faelle = lernfaelle(paket, lesungen, ohne)
    print(len(faelle), 'Lernfälle', flush=True)
    Cs = [float(x) for x in schalter.get('C', '0.01,0.03,0.1,0.3,1,3').split(',')]
    kreuz = auswahl(faelle, Cs, int(schalter.get('kerne', 4)))
    print('Kreuzprüfung', json.dumps(kreuz), flush=True)
    beste = max(kreuz, key=lambda x: x['unter_zwei'])
    with open(vorlage_pfad, encoding='utf8') as f:
        vorlage = json.load(f)
    dv, m = lerne(faelle, beste['C'])
    tab = tabelle(dv, m, faelle, vorlage, 'Erzeugt von scripts/kettenmodell/trainiere_alle_ansatzwerte.py; nicht von Hand ändern.')
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(tab, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('geschrieben', ziel, len(tab['gewichte']), 'Spalten', len({k.split('=')[0] for k in tab['gewichte']}), 'Köpfe', flush=True)
    if 'auswahl' in schalter:
        with open(schalter['auswahl'], 'w', encoding='utf8', newline='\n') as f:
            json.dump({'lernfaelle': len(faelle), 'herausgenommen': len(ohne), 'kreuzpruefung': kreuz, 'gewaehlt': {'C': beste['C']}}, f,
                      ensure_ascii=False, indent=1)
            f.write('\n')


if __name__ == '__main__':
    main(sys.argv[1:])
