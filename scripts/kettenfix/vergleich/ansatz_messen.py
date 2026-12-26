"""Wie sicher folgt der didaktische Ansatz aus den Merkmalen, und hilft er der Kettenwahl? Messplan docs/superpowers/plans/2026-12-26-didaktische-ansaetze.md.

  python scripts/kettenfix/vergleich/ansatz_messen.py <Ordner der Kettenlesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <Ordner der Ansatzlesungen> <ergebnis.json>

Die ersten drei Angaben wie bei parameter_messen.py. Der letzte Ordner enthält A.jsonl (erster und zweiter Ansatz je Fall, Opus) und SA.jsonl (zweite
Lesung von 200 Fällen). Alles ohne Texte. Passend heißt: der gewählte Ansatz ist die erste oder zweite Wahl der Lesung.
"""
import json
import os
import statistics
import sys

from merkmale_messen import FELDER, lies
from parameter_messen import SECHS, SIEBEN, bereich, gewinn, kreuz, lade, name, p_einseitig, pruefe, verteilung, werte
from parameterlisten import bestaetigung, bh, katalog

ACHSEN = ['ausgangspunkt', 'entscheidungsrecht', 'problemstruktur']  # was am Anfang steht, wer steuert, wie offen das Ergebnis ist
PAARE = [('ausgangspunkt', 'entscheidungsrecht'), ('ausgangspunkt', 'problemstruktur'), ('ausgangspunkt', 'reihenfolge'), ('entscheidungsrecht', 'problemstruktur'),
         ('hauptarbeitsform', 'reihenfolge')]


def wahlen(lesung):
    """Erste und zweite Wahl einer Ansatzlesung, soweit genannt."""
    return [lesung['m'][k][0] for k in ('erster', 'zweiter') if lesung['m'].get(k)]


def ansatzfaelle(faelle, lesungen):
    """Der gelesene Ansatz ist das Ziel, die gelesene Kette ein Merkmal (ablaufkette)."""
    return [{'fall': d['fall'], 'm': {**d['m'], 'ablaufkette': [d['kette']]}, 'kette': wahlen(lesungen[d['fall']])[0], 'ok': set(wahlen(lesungen[d['fall']]))}
            for d in faelle if d['fall'] in lesungen]


def kettenfaelle(faelle, lesungen):
    """Die Kette ist das Ziel, der gelesene Ansatz ein Merkmal (familie)."""
    o = []
    for d in faelle:
        if d['fall'] in lesungen:
            familie = [x for x in wahlen(lesungen[d['fall']]) if x != 'keiner']
            o.append({**d, 'm': {**d['m'], **({'familie': familie} if familie else {})}})
    return o


def treffer_unter(p, ok, k):
    """1.0, wenn unter den k wahrscheinlichsten Werten ein passender ist."""
    return float(any(x in ok for x in sorted(p, key=p.get, reverse=True)[:k]))


def uebereinstimmung(a, b):
    gemeinsam = sorted(set(a) & set(b))
    paare = [(wahlen(a[f]), wahlen(b[f])) for f in gemeinsam]
    return {'faelle': len(paare), 'gleich': 100 * statistics.fmean(x[0] == y[0] for x, y in paare), 'passend': 100 * statistics.fmean(y[0] in x for x, y in paare)}


def stimmt(gelesen, soll):
    """Ansatzfeld mit mehreren Werten: (genau gleich, mindestens ein Wert gemeinsam); beide leer heißt gleich."""
    a, b = set(gelesen), set(soll)
    return float(a == b), float(a == b or bool(a & b))


def _bestaetige(a):
    wahl, rest, felder = a
    p = verteilung(wahl, rest, felder)
    return [werte(d, q) for d, q in zip(rest, p)], [100 * statistics.fmean(treffer_unter(q, d['ok'], k) for d, q in zip(rest, p)) for k in (1, 2, 3)]


def messe(pool, faelle, saetze, einzeln=(), paare=(), basis=FELDER):
    """Feste Merkmalssätze an beiden Teilen; Einzelmerkmale und Paare nur an der Auswahl gewählt und am Rest bestätigt."""
    wahl, rest = [d for d in faelle if not bestaetigung(d['fall'])], [d for d in faelle if bestaetigung(d['fall'])]
    ohne = {x: list(basis) if isinstance(x, str) else [*basis, *(t for t in x if t not in basis)] for x in [*einzeln, *paare]}
    alle = {tuple(map(name, s)): s for s in [*saetze.values(), list(basis), *ohne.values(), *([*b, x] for x, b in ohne.items()), *([x] for x in einzeln)]}
    r = dict(zip(alle, pool.map(kreuz, [wahl] * len(alle), alle.values())))
    s = lambda felder: r[tuple(map(name, felder))]
    schnitt = lambda x: 100 * statistics.fmean(y[1] for y in x)
    erg = {'faelle': [len(wahl), len(rest)], 'saetze': {}, 'kandidaten': {}}
    fest, _ = _bestaetige((wahl, rest, list(basis)))
    for (n, felder), (w, unter) in zip(saetze.items(), pool.map(_bestaetige, [(wahl, rest, f) for f in saetze.values()])):
        erg['saetze'][n] = {'merkmale': [name(x) for x in felder], 'auswahl_passend': schnitt(s(felder)), 'bestaetigung_passend_unter_1_2_3': unter, 'gegen_basis': gewinn(w, fest)}
    p = {}
    for x, b in ohne.items():
        mit, vorher = s([*b, x]), s(b)
        p[name(x)] = p_einseitig([a[0] - c[0] for a, c in zip(mit, vorher)])
        erg['kandidaten'][name(x)] = {**gewinn(mit, vorher), 'p': p[name(x)], **({'allein_passend': schnitt(s([x])), 'allein_log2': bereich([y[0] for y in s([x])])[0]} if isinstance(x, str) else {})}
    gewaehlt = [x for x in ohne if name(x) in bh(p, 0.1)]
    for x in gewaehlt:
        erg['kandidaten'][name(x)]['bestaetigung'] = gewinn(pruefe(wahl, rest, [*ohne[x], x]), pruefe(wahl, rest, ohne[x]))
    sicher = [x for x in gewaehlt if erg['kandidaten'][name(x)]['bestaetigung']['log2'][1] > 0]
    erg['bestaetigt'] = [name(x) for x in sicher]
    for n, felder in (('bestätigte zusammen', sicher), ('bestätigte ohne verfahren', [x for x in sicher if x != 'verfahren'])):
        if felder:
            w, unter = _bestaetige((wahl, rest, [*basis, *felder]))
            erg['saetze'][n] = {'merkmale': [*basis, *map(name, felder)], 'bestaetigung_passend_unter_1_2_3': unter, 'gegen_basis': gewinn(w, fest)}
    return erg


def main(ordner, sechs, sieben, ansatzordner, ziel):
    from concurrent.futures import ProcessPoolExecutor
    faelle, a = lade(ordner, sechs, sieben), lies(ansatzordner, 'A.jsonl')
    einzeln = SECHS + SIEBEN + [x['id'] for x in katalog()['kandidaten']]
    ohne_verfahren = [x for x in einzeln if x != 'verfahren']
    zum_ansatz = {'immer der häufigste': [], 'neun Merkmale': FELDER, 'Ansatzfeld': ['ansatz'], 'Kette': ['ablaufkette'], 'Sozialform': ['sozialform'], 'drei Achsen': ACHSEN,
                  'drei Achsen mit Paaren': [*ACHSEN, *(x for x in PAARE if set(x) <= set(ACHSEN))], 'neun und Ansatzfeld': [*FELDER, 'ansatz'], 'neun und Kette': [*FELDER, 'ablaufkette'],
                  'alle ohne verfahren': FELDER + ohne_verfahren, 'alle': FELDER + einzeln}
    zur_kette = {'neun Merkmale': FELDER, 'Familie': ['familie'], 'neun und Ansatzfeld': [*FELDER, 'ansatz'], 'neun und Familie': [*FELDER, 'familie'],
                 'neun, Ansatzfeld und Familie': [*FELDER, 'ansatz', 'familie']}
    with ProcessPoolExecutor() as pool:
        erg = {'ansatz': messe(pool, ansatzfaelle(faelle, a), zum_ansatz, einzeln, PAARE), 'kette': messe(pool, kettenfaelle(faelle, a), zur_kette)}
    zweit = os.path.join(ansatzordner, 'SA.jsonl')
    if os.path.exists(zweit):
        erg['zwei_lesungen'] = uebereinstimmung(a, lies(zweit))
    zahl = {}
    for d in a.values():
        zahl.setdefault(wahlen(d)[0], [0, 0])[0] += 1
        for x in wahlen(d)[1:]:
            zahl.setdefault(x, [0, 0])[1] += 1
    erg['haeufigkeit_erster_zweiter'] = dict(sorted(zahl.items(), key=lambda x: -x[1][0]))
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for teil in ('ansatz', 'kette'):
        print(f'== Ziel {teil}', erg[teil]['faelle'])
        for n, x in erg[teil]['saetze'].items():
            print(f'{n:30} unter 1/2/3: ' + ' / '.join(f'{y:.1f}' for y in x['bestaetigung_passend_unter_1_2_3']) + ' | gegen neun %+.1f (%+.1f bis %+.1f)' % tuple(x['gegen_basis']['passend']))
    for n, x in sorted(erg['ansatz']['kandidaten'].items(), key=lambda y: -y[1]['log2'][0]):
        b = x.get('bestaetigung')
        print(f"{n:34} log2 {x['log2'][0]:+.3f}, passend {x['passend'][0]:+.1f}, allein {x.get('allein_passend', 0):.1f}", '' if not b else '| bestätigt %+.3f (%+.3f bis %+.3f), passend %+.1f' % (*b['log2'], b['passend'][0]))
    print(erg.get('zwei_lesungen'), erg['haeufigkeit_erster_zweiter'])


if __name__ == '__main__':
    if len(sys.argv) != 6:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
