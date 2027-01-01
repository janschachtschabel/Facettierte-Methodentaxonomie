"""Leitmethode zuerst (evaluation/methodenwahl/schrittwahl/leitmethode/PLAN.md): Auswertung von messen.mts --leit.

  python auswerten_leit.py <aus.json> <plaene.jsonl> [<plaene.jsonl> …] [--waehlen]
  … [--nur=<faelle.json>] [--ohne=<faelle.json>]   nur diese Fälle bzw. ohne diese (Liste von Kennungen)
  … [--basis=<Variante>]   gepaart gegen diese Variante statt gegen die erste

Je Satz (wlo, d2, zurueck) und Variante die Maße wie dauer/auswerten_dauer.py, gepaart gegen die erste Variante („aus“),
dazu Meldungen und Befunde der Ablaufprüfung je Plan, offene Schritte, Minuten je Rolle des Schritts und Rechenzeit.
--waehlen: Wahl nach dem Plan (größtes Maß 4, „passt gut“ nicht gesichert unter „aus“; unter 0,3 Punkten Abstand das
höhere „passt gut“). Bereiche: 2.000 Ziehungen über Anbieter bzw. Abläufe, Seed 42.
"""
import collections
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'dauer'))
from auswerten_dauer import differenz, masse, mittel_diff  # noqa: E402

ROLLEN = ['einstieg', 'haupt', 'sicherung', 'abschluss', 'zusatz']


def zusatz(F, VAR):
    h = VAR[0]
    gr = [f[h]['gruppe'] for f in F]
    out = {}
    for v in VAR:
        y = {}
        for k in ('meldungen', 'befunde', 'offen'):
            x = np.array([f[v].get(k, 0) for f in F], float)
            y[k + '_je_plan'] = round(float(x.mean()), 3)
            if v != h:
                y[k + '_gegen_' + h] = [round(z, 3) for z in mittel_diff(x - np.array([f[h].get(k, 0) for f in F], float), gr)]
        y['gueltig_anteil'] = round(100 * float(np.mean([f[v].get('gueltig') is True for f in F])), 1)
        y['minuten_je_rolle'] = {r: round(float(np.mean([f[v].get('rollen', {}).get(r, 0) for f in F])), 2) for r in ROLLEN}
        ms = np.array([f[v].get('ms', 0) for f in F], float)
        y['rechenzeit_ms'] = {'mittel': round(float(ms.mean())), 'median': round(float(np.median(ms))), 'p95': round(float(np.percentile(ms, 95)))}
        y['ueber_dauer'] = int(sum(1 for f in F if f[v].get('zeit') and f[v]['minuten'] > f[v]['zeit']))
        out[v] = y
    return out


def waehlen(x, VAR):
    """Plan: größtes Maß 4, „passt gut“ nicht gesichert unter „aus“; bei < 0,3 Punkten Abstand das höhere „passt gut“."""
    vs = x['gesamt']['varianten']
    h = VAR[0]
    zul = []
    for v in VAR[1:]:
        d = vs[v].get('mass2_gegen_' + h + '_je_fall')
        if d and d[2] < 0:
            continue
        zul.append(v)
    if not zul:
        return {'gewaehlt': h, 'grund': 'keine Variante ohne gesichert schlechteres „passt gut“'}
    bester = max(zul, key=lambda v: vs[v]['mass4'][0])
    nah = [v for v in zul if vs[bester]['mass4'][0] - vs[v]['mass4'][0] < 0.3]
    g = max(nah, key=lambda v: vs[v]['mass2_passt_gut'][0])
    return {'gewaehlt': g, 'zulaessig': zul, 'nah_am_besten': nah,
            'mass4': {v: vs[v]['mass4'] for v in VAR}, 'mass4_gegen_aus': {v: vs[v].get('mass4_gegen_' + h) for v in VAR[1:]},
            'passt_gut': {v: vs[v]['mass2_passt_gut'] for v in VAR}, 'passt_gut_gegen_aus_je_fall': {v: vs[v].get('mass2_gegen_' + h + '_je_fall') for v in VAR[1:]}}


def main(aus, *ein, wahl=False, nur=None, ohne=None, basis=None):
    R = collections.defaultdict(dict)
    VAR = []
    for p in ein:
        for z in open(p, encoding='utf8'):
            d = json.loads(z)
            if (nur is not None and d['fall'] not in nur) or (ohne is not None and d['fall'] in ohne):
                continue
            R[(d['satz'], d['fall'])][d['v']] = d
            if d['v'] not in VAR:
                VAR.append(d['v'])
    if basis:
        VAR = [basis] + [v for v in VAR if v != basis]
    erg = {'quellen': [p.replace('\\', '/').split('/')[-1] for p in ein], 'varianten': VAR,
           'bereich': '[Wert, 2,5 %, 97,5 %], 2.000 Ziehungen über Anbieter (WLO) bzw. Abläufe, Seed 42', 'saetze': {}}
    for satz, quelle, teil in (('wlo', 'wlo', lambda d: True), ('d2', 'wlo', lambda d: d.get('d2')), ('zurueck', 'zurueck', lambda d: True)):
        F = [v for (s, _), v in R.items() if s == quelle and len(v) == len(VAR) and teil(v[VAR[0]])]
        if not F:
            continue
        x = {'gesamt': masse(F, VAR, quelle), 'pruefung_rollen_zeit': zusatz(F, VAR),
             'mit_dauer': masse([f for f in F if f[VAR[0]].get('zeit')], VAR, quelle) if any(f[VAR[0]].get('zeit') for f in F) else None}
        if wahl and quelle == 'zurueck':
            x['wahl'] = waehlen(x, VAR)
        erg['saetze'][satz] = x
    with open(aus, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    o = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--') and '=' in x)
    liste = lambda k: set(json.load(open(o[k], encoding='utf8'))) if k in o else None
    main(*a, wahl='--waehlen' in sys.argv, nur=liste('nur'), ohne=liste('ohne'), basis=o.get('basis'))
