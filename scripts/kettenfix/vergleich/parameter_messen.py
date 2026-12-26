"""Welche weiteren Merkmale verbessern die Kettenwahl? Auswahl und Bestätigung nach docs/superpowers/plans/2026-12-26-parameterlisten.md.

  python scripts/kettenfix/vergleich/parameter_messen.py <Ordner der Lesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <ergebnis.json>

Ordner der Lesungen: K.jsonl (Kette, eigener Aufruf), N.jsonl (die neun Merkmale) und P1 bis P3.jsonl (neue Merkmale), je Zeile fall und m.
Die beiden weiteren Dateien enthalten die sechs und die sieben früher gelesenen Merkmale. Alles ohne Texte. Braucht scikit-learn und numpy.

Je Fall zählt der Logarithmus (Basis 2) der Wahrscheinlichkeit, die das Modell der gelesenen Kette gibt, und ob die erste Wahl passt.
"""
import json
import math
import os
import random
import statistics
import sys

from merkmale_messen import FELDER, lies
from parameterlisten import bestaetigung, bh, katalog

SECHS = ['lernzielniveau', 'weltbezug', 'repraesentation', 'vorwissen', 'ansatz', 'anleitung']
SIEBEN = ['reihenfolge', 'sicherung', 'zusammenarbeit', 'problemstruktur', 'beurteilung', 'entscheidungsrecht', 'anlass']
KETTEN = 38
BODEN = 0.02  # gleichmäßig verteilter Anteil, damit eine nie gelernte Kette nicht unendlich viel kostet


def name(x):
    return x if isinstance(x, str) else '×'.join(x)


def zeile(fall, felder):
    """Tabellenmerkmale eines Falls. Ein Paar bringt beide Teile und ihre Kombination mit; fehlende Angaben zählen nicht."""
    o = {}
    for x in felder:
        teile = [x] if isinstance(x, str) else list(x)
        for t in teile:
            o.update({f'{t}={w}': 1.0 for w in fall['m'].get(t, [])})
        if len(teile) == 2:
            o.update({f'{name(x)}={a}|{b}': 1.0 for a in fall['m'].get(teile[0], []) for b in fall['m'].get(teile[1], [])})
    return o


def verteilung(lern, pruef, felder):
    """Je Prüffall {Kette: Wahrscheinlichkeit} aus einer logistischen Regression (C = 1); ohne jede Angabe die Häufigkeiten."""
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    zeilen, ketten = [zeile(d, felder) for d in lern], [d['kette'] for d in lern]
    if not any(zeilen):
        return [{k: ketten.count(k) / len(ketten) for k in set(ketten)}] * len(pruef)
    dv = DictVectorizer()
    m = LogisticRegression(max_iter=400, tol=1e-3).fit(dv.fit_transform(zeilen), ketten)
    return [dict(zip(m.classes_, p)) for p in m.predict_proba(dv.transform([zeile(d, felder) for d in pruef]))]


def werte(fall, p):
    """(log2 der Wahrscheinlichkeit der gelesenen Kette, 1.0 wenn die erste Wahl passt)."""
    return math.log2((1 - BODEN) * p.get(fall['kette'], 0.0) + BODEN / KETTEN), float(max(p, key=p.get) in fall['ok'])


def pruefe(lern, pruef, felder):
    return [werte(d, p) for d, p in zip(pruef, verteilung(lern, pruef, felder))]


def kreuz(faelle, felder, mischungen=3):
    """Fünffach geprüft, gemittelt über mehrere Mischungen."""
    summe = [[0.0, 0.0] for _ in faelle]
    for seed in range(mischungen):
        ix = list(range(len(faelle)))
        random.Random(seed).shuffle(ix)
        for i in range(5):
            halt = ix[i::5]
            weg = set(halt)
            for j, r in zip(halt, pruefe([faelle[j] for j in ix if j not in weg], [faelle[j] for j in halt], felder)):
                summe[j][0] += r[0] / mischungen
                summe[j][1] += r[1] / mischungen
    return [tuple(s) for s in summe]


def bereich(d):
    """Mittel und 95-%-Bereich (Normalnäherung, je Fall gepaart)."""
    m = statistics.fmean(d)
    s = statistics.stdev(d) / math.sqrt(len(d))
    return m, m - 1.96 * s, m + 1.96 * s


def p_einseitig(d):
    s = statistics.stdev(d) / math.sqrt(len(d))
    return 1.0 if s == 0 else 1 - statistics.NormalDist().cdf(statistics.fmean(d) / s)


def gewinn(mit, ohne):
    return {'log2': bereich([a[0] - b[0] for a, b in zip(mit, ohne)]), 'passend': [100 * x for x in bereich([a[1] - b[1] for a, b in zip(mit, ohne)])]}


def lade(ordner, sechs, sieben):
    kette, neun = lies(ordner, 'K.jsonl'), lies(ordner, 'N.jsonl')
    bloecke = [lies(ordner, f'{b}.jsonl') for b in ('P1', 'P2', 'P3')]
    sechs, sieben = lies(sechs), lies(sieben)
    faelle = []
    for f in sorted(set(kette) & set(neun) & set(sieben) & set(sechs)):
        if any(f not in b for b in bloecke):
            continue
        if sechs[f].get('split') == 'test':
            raise SystemExit(f'Testfall {f} in den Lesungen')
        m = {}
        for lesung in (neun, sechs, sieben, *bloecke):
            for k, v in lesung[f]['m'].items():
                if v and v[0] != 'keine-angabe':
                    m[k] = v[0] if isinstance(v[0], list) else [v[0]]
        faelle.append({'fall': f, 'm': m, 'kette': kette[f]['kette'], 'ok': {kette[f]['kette'], kette[f].get('zweite')} - {'', None}})
    return faelle


def main(ordner, sechs, sieben, ziel):
    from concurrent.futures import ProcessPoolExecutor
    faelle = lade(ordner, sechs, sieben)
    wahl, rest = [d for d in faelle if not bestaetigung(d['fall'])], [d for d in faelle if bestaetigung(d['fall'])]
    k = katalog()
    einzeln = SECHS + SIEBEN + [x['id'] for x in k['kandidaten']]
    paare = [tuple(x) for x in k['wechselwirkungen']]
    print(len(faelle), 'Fälle,', len(wahl), 'Auswahl,', len(rest), 'Bestätigung')
    with ProcessPoolExecutor() as pool:
        # Ein Paar wird gegen seine beiden Teile geprüft, sonst zählte der Beitrag der Teile mit.
        basis = {x: FELDER if isinstance(x, str) else [*FELDER, *(t for t in x if t not in FELDER)] for x in einzeln + paare}
        saetze = {tuple(map(name, s)): s for x in basis for s in (basis[x], [*basis[x], x], *([[x]] if isinstance(x, str) else []))}
        saetze[('alle',)] = FELDER + einzeln
        r = dict(zip(saetze, pool.map(kreuz, [wahl] * len(saetze), saetze.values())))
        s = lambda felder: r[tuple(map(name, felder))]
        nur_neun = s(FELDER)
        erg = {'faelle': [len(wahl), len(rest)], 'neun': {'log2': bereich([x[0] for x in nur_neun]), 'passend': [100 * y for y in bereich([x[1] for x in nur_neun])]},
               'alle': gewinn(r[('alle',)], nur_neun), 'kandidaten': {}}
        p = {}
        for x, b in basis.items():
            mit, ohne = s([*b, x]), s(b)
            p[name(x)] = p_einseitig([a[0] - c[0] for a, c in zip(mit, ohne)])
            erg['kandidaten'][name(x)] = {**gewinn(mit, ohne), 'p': p[name(x)], 'mit_angabe': sum(all(t in d['m'] for t in ([x] if isinstance(x, str) else x)) for d in wahl) / len(wahl),
                                          **({'allein_passend': 100 * statistics.fmean(y[1] for y in s([x]))} if isinstance(x, str) else {})}
        gewaehlt = [x for x in basis if name(x) in bh(p, 0.1)]
        fest = pruefe(wahl, rest, FELDER)
        for x in gewaehlt:
            erg['kandidaten'][name(x)]['bestaetigung'] = gewinn(pruefe(wahl, rest, [*basis[x], x]), pruefe(wahl, rest, basis[x]))
        sicher = [x for x in gewaehlt if erg['kandidaten'][name(x)]['bestaetigung']['log2'][1] > 0]
        erg.update(gewaehlt=[name(x) for x in gewaehlt], bestaetigt=[name(x) for x in sicher], bestaetigung_neun=100 * statistics.fmean(x[1] for x in fest),
                   bestaetigung_zusammen=gewinn(pruefe(wahl, rest, [*FELDER, *sicher]), fest) if sicher else None,
                   bestaetigung_alle=gewinn(pruefe(wahl, rest, FELDER + einzeln), fest))
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for n, x in sorted(erg['kandidaten'].items(), key=lambda y: -y[1]['log2'][0]):
        print(f"{n:32} log2 {x['log2'][0]:+.3f} ({x['log2'][1]:+.3f} bis {x['log2'][2]:+.3f}); passend {x['passend'][0]:+.1f}; allein {x.get('allein_passend', 0):.1f}; Angabe {x['mit_angabe']:.0%}",
              '' if 'bestaetigung' not in x else '| Bestätigung log2 %+.3f (%+.3f bis %+.3f), passend %+.1f' % (*x['bestaetigung']['log2'], x['bestaetigung']['passend'][0]))
    print({k: erg[k] for k in ('neun', 'alle', 'gewaehlt', 'bestaetigt', 'bestaetigung_neun', 'bestaetigung_zusammen', 'bestaetigung_alle')})


if __name__ == '__main__':
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
