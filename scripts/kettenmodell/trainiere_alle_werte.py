"""Tabelle der wertebasierten Kettenwahl mit allen Merkmalen des Stundenlesers (Format data/kettenwerte.json).

  python scripts/kettenmodell/trainiere_alle_werte.py <paket mit daten.jsonl> <tabelle.json> [--ohne-faelle=<jsonl>[,…]]
      [--auswahl=<auswahl.json>] [--kerne=4] [--C=0.03,0.1,0.3,1] [--ablauf=0.3,1]

Lernfälle: alle Fälle von daten.jsonl mit split=train und Kette (Trainingsabläufe, WLO-Stunden, Gold- und geschriebene Fälle), nie split=test;
die zurückgehaltenen Abläufe stehen nicht in daten.jsonl. --ohne-faelle nimmt weitere Fälle heraus (etwa die 400 Prüffälle D2).
Merkmale: alle Etiketten außer der Kette, je Wert eine Spalte „kopf=wert“ (Mehrfachwerte je Wert 1, keine-angabe zählt nicht).
Lückenfest: Jeder Lernfall steht ein zweites Mal nur mit den neun Kernmerkmalen da, mit gleichem Gewicht.
Gewicht je Herkunft wie trainiere_werte.py (gold 50, wlo 10, ablauf 0,3); C und das Ablaufgewicht wählt eine fünffache Kreuzprüfung an den
Lernfällen (Falten je Fall, beide Fassungen eines Falls in derselben Falte; Maß: Anteil passender Ketten (kette_ok), gewichtet wie im Lernen).
Multinomiale logistische Regression wie trainiere_werte.py. Geschrieben werden nur Zahlen.
"""
import json
import os
import sys

import numpy as np

KERN = ('ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart',
        'handlung')
OHNE = (None, '', 'keine-angabe')
GOLD, WLO = 50.0, 10.0
SEED = 20261229


def zeilen(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def herkunft(d):
    s = d.get('satz') or ''
    if s == 'u' or d['fall'].startswith('u-'):
        return 'ablauf'
    return 'wlo' if s.startswith('wlo') else 'gold'


def spalten(labels, nur=None):
    o = {}
    for k, v in labels.items():
        if k == 'kette' or (nur is not None and k not in nur):
            continue
        for w in (v if isinstance(v, list) else [v]):
            if w not in OHNE:
                o[f'{k}={w}'] = 1.0
    return o


def lernfaelle(paket, ohne=frozenset()):
    """[{fall, herkunft, x (alle), x9 (Kern), kette, ok}] der Lernfälle."""
    aus = []
    for d in zeilen(os.path.join(paket, 'daten.jsonl')):
        e = d.get('labels') or {}
        if d.get('split') != 'train' or not e.get('kette') or d['fall'] in ohne:
            continue
        aus.append({'fall': d['fall'], 'herkunft': herkunft(d), 'x': spalten(e), 'x9': spalten(e, KERN), 'kette': e['kette'],
                    'ok': set(d.get('kette_ok') or []) | {e['kette']}})
    return aus


def gewicht(f, ablauf):
    return {'gold': GOLD, 'wlo': WLO, 'ablauf': ablauf}[f['herkunft']]


def lerne(faelle, C, ablauf):
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    X = [f['x'] for f in faelle] + [f['x9'] for f in faelle]
    y = [f['kette'] for f in faelle] * 2
    w = [gewicht(f, ablauf) for f in faelle] * 2
    dv = DictVectorizer()
    m = LogisticRegression(C=C, max_iter=5000).fit(dv.fit_transform(X), y, sample_weight=w)
    return dv, m


def tabelle(dv, m, faelle, hinweis):
    ketten, namen = list(m.classes_), dv.get_feature_names_out()
    coef, achse = m.coef_, m.intercept_
    if len(ketten) == 2:  # zwei Klassen: sklearn gibt eine Zeile aus; als Werte je Kette gleichwertig ±1/2
        coef, achse = np.vstack([-coef[0] / 2, coef[0] / 2]), np.array([-achse[0] / 2, achse[0] / 2])
    zahl = {}
    for f in faelle:
        zahl[f['herkunft']] = zahl.get(f['herkunft'], 0) + 1
    return {'version': 1, 'hinweis': hinweis, 'faelle': len(faelle), 'herkunft': zahl, 'ketten': ketten,
            'achsen': [round(float(x), 3) for x in achse],
            'gewichte': {n: [round(float(coef[k][i]), 3) for k in range(len(ketten))] for i, n in enumerate(namen)}}


def falten(faelle, k=5):
    r = np.random.default_rng(SEED).permutation(len(faelle))
    f = np.empty(len(faelle), int)
    f[r] = np.arange(len(faelle)) % k
    return f


def pruefe(faelle, falte, i, C, ablauf):
    lern = [f for f, j in zip(faelle, falte) if j != i]
    test = [f for f, j in zip(faelle, falte) if j == i]
    dv, m = lerne(lern, C, ablauf)
    erg = []
    for teil in ('x', 'x9'):
        p = m.predict(dv.transform([f[teil] for f in test]))
        erg += [(gewicht(f, 0.3), float(k in f['ok']), f['herkunft']) for f, k in zip(test, p)]
    return erg


def auswahl(faelle, Cs, ablaeufe, kerne):
    """Kreuzprüfung: je Einstellung das gewichtete Mittel passender Ketten und der Anteil je Herkunft (immer mit Ablaufgewicht 0,3 gemessen)."""
    from joblib import Parallel, delayed
    falte = falten(faelle)
    jobs = [(C, a, i) for C in Cs for a in ablaeufe for i in range(5)]
    roh = Parallel(n_jobs=kerne)(delayed(pruefe)(faelle, falte, i, C, a) for C, a, i in jobs)
    aus = []
    for C in Cs:
        for a in ablaeufe:
            e = [t for (c2, a2, _), r in zip(jobs, roh) if (c2, a2) == (C, a) for t in r]
            je = {h: round(100 * float(np.mean([t[1] for t in e if t[2] == h])), 2) for h in ('gold', 'wlo', 'ablauf')}
            aus.append({'C': C, 'ablauf': a, 'mass': round(100 * sum(g * t for g, t, _ in e) / sum(g for g, _, _ in e), 2), 'je_herkunft': je})
    return aus


def main(argv):
    opt = dict(a[2:].split('=', 1) for a in argv if a.startswith('--'))
    paket, ziel = [a for a in argv if not a.startswith('--')]
    ohne = {f for p in opt.get('ohne-faelle', '').split(',') if p for f in (d['fall'] for d in zeilen(p))}
    faelle = lernfaelle(paket, ohne)
    print(len(faelle), 'Lernfälle', flush=True)
    Cs = [float(x) for x in opt.get('C', '0.03,0.1,0.3,1').split(',')]
    ablaeufe = [float(x) for x in opt.get('ablauf', '0.3,1').split(',')]
    wahl = auswahl(faelle, Cs, ablaeufe, int(opt.get('kerne', 4)))
    beste = max(wahl, key=lambda r: r['mass'])
    print('Kreuzprüfung', json.dumps(wahl, ensure_ascii=False), '\nbeste', beste, flush=True)
    dv, m = lerne(faelle, beste['C'], beste['ablauf'])
    tab = tabelle(dv, m, faelle, 'Erzeugt von scripts/kettenmodell/trainiere_alle_werte.py; nicht von Hand ändern.')
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(tab, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    if opt.get('auswahl'):
        with open(opt['auswahl'], 'w', encoding='utf8', newline='\n') as f:
            json.dump({'lernfaelle': len(faelle), 'herausgenommen': len(ohne), 'gewichte': {'gold': GOLD, 'wlo': WLO}, 'kreuzpruefung': wahl,
                       'gewaehlt': {'C': beste['C'], 'ablauf': beste['ablauf']}, 'spalten': len(tab['gewichte']), 'ketten': len(tab['ketten'])},
                      f, ensure_ascii=False, indent=1)
            f.write('\n')
    print('geschrieben', ziel, len(tab['gewichte']), 'Spalten', flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
