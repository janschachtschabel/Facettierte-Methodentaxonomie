"""G5-Zeit a) Mindestdauern im Katalog gegen die echte Dauer der Einsätze (gewichte/PLAN.md). Nur aggregierte Zahlen.

  python g5_zeit_a.py <daten> <phasen-train.parquet> <falten-a2> <l3-auswahl.json> <dauer.json> <aus.json>

Trainingsabläufe: je verwendete Einzelmethode die Summe der Minuten aller Phasen, in denen sie steht (Phasen ohne Minuten:
Einsatz fällt weg). Streng: alle diese Phasen enthalten nur diese eine Methode; sonst ist die Summe eine obere Schranke.
WLO (offen, ohne D2, ohne L3, Sperrliste vor dem Einlesen): Dauer der Stunde als obere Schranke je Einsatz.
Je Methode mit mindestens 10 strengen Einsätzen: Anteil unter dauerMin (mit Bereich, 2.000 Ziehungen über Abläufe, Seed 42),
10., 25. und 50. Perzentil; „zu hoch“, wenn der Anteil mindestens 25 % ist und die untere Grenze des Bereichs über 10 %.
"""
import collections
import csv
import glob
import json
import os
import sys

import numpy as np
import pyarrow.parquet as pq

daten, php, falten, l3p, dauerp, aus = sys.argv[1:7]
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
B = {}
for p in glob.glob(os.path.join(REPO, 'data', 'bausteine', '*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b and b.get('eintragsart') != 'hilfe':
        B[b['kennung']] = b
gross = {k for k, b in B.items() if b.get('reichweite') in ('r3', 'r4')}
t = pq.read_table(php, columns=['plan', 'nr', 'minuten']).to_pydict()
MIN = {('u-' + p, n): m for p, n, m in zip(t['plan'], t['nr'], t['minuten'])}

eins = collections.defaultdict(list)  # k -> [(fall, minuten, streng)]
for d in zeilen(os.path.join(daten, 'faelle.jsonl')):
    f = d['fall']
    je = collections.defaultdict(list)
    for p in d['phasen']:
        for k in p['verwendet']:
            je[k].append(p)
    for k, ps in je.items():
        if k in gross or k not in B:
            continue
        mins = [MIN.get((f, p['nr'])) for p in ps]
        if any(m is None for m in mins):
            continue
        streng = all(len([x for x in p['verwendet'] if x not in gross]) == 1 for p in ps)
        eins[k].append((f, float(sum(mins)), streng))

offen = {z['fall'] for z in csv.DictReader(open(os.path.join(REPO, 'scripts/wlo-praxis/daten/auswertung-auswahl.csv'), encoding='utf8')) if z['teil'] == 'offen'}
d2 = {d['fall'] for d in zeilen(os.path.join(daten, 'faelle-wlo.jsonl')) if d.get('d2')}
l3 = set(json.load(open(l3p))['wlo'])
dauer = json.load(open(dauerp))
wlo = collections.defaultdict(list)
for f in range(5):
    for c in zeilen(os.path.join(falten, f'faelle-{f}.jsonl')):
        if c['fall'] not in offen or c['fall'] in d2 or c['fall'] in l3:
            continue
        z = dauer.get(c['fall'])
        if z is None or not 1 <= z <= 20000:
            continue
        for k in c['methoden']:
            if k in B and k not in gross:
                wlo[k].append((c['fall'], float(z), c['gruppe']))

rng = np.random.default_rng(42)


def bereich(x, n=2000):
    x = np.asarray(x, float)
    b = [x[rng.integers(0, len(x), len(x))].mean() for _ in range(n)]
    return [round(100 * x.mean(), 1), round(100 * float(np.percentile(b, 2.5)), 1), round(100 * float(np.percentile(b, 97.5)), 1)]


erg = {'hinweis': 'G5-Zeit a): Minuten je Einsatz (Trainingsabläufe: Summe der Phasen mit der Methode; streng = Phasen nur mit dieser '
                  'Methode) gegen dauerMin des Katalogs; WLO: Dauer der Stunde als obere Schranke. Minuten der Trainingsabläufe sind '
                  'erzeugt. Rechnung: scripts/methodenwahl/schrittwahl/gewichte/g5_zeit_a.py',
       'methoden': {}, 'zu_hoch': []}
for k in sorted(B):
    s = [m for _, m, st in eins.get(k, []) if st]
    a = [m for _, m, _ in eins.get(k, [])]
    w = [m for _, m, _ in wlo.get(k, [])]
    if len(s) < 10 and len(w) < 10:
        continue
    dm = B[k].get('dauerMin')
    x = {'dauerMin': dm, 'dauerMax': B[k].get('dauerMax'), 'streng': len(s), 'alle': len(a), 'wlo': len(w)}
    if len(s) >= 10:
        x['unter_dauerMin_streng'] = bereich([m < dm for m in s])
        x['p10'], x['p25'], x['p50'] = (round(float(np.percentile(s, q)), 1) for q in (10, 25, 50))
    if len(a) >= 10:
        x['unter_dauerMin_alle_schranke'] = round(100 * float(np.mean([m < dm for m in a])), 1)
    if len(w) >= 10:
        x['wlo_stunde_unter_dauerMin'] = round(100 * float(np.mean([m < dm for m in w])), 1)
        x['wlo_stunde_p10'] = round(float(np.percentile(w, 10)), 1)
    erg['methoden'][k] = x
    if len(s) >= 10 and x['unter_dauerMin_streng'][0] >= 25 and x['unter_dauerMin_streng'][1] > 10:
        erg['zu_hoch'].append({'methode': k, 'dauerMin': dm, 'einsaetze': len(s), 'unter': x['unter_dauerMin_streng'], 'p10': x['p10'], 'p25': x['p25']})
erg['zu_hoch'].sort(key=lambda z: -z['unter'][0])
erg['zaehlung'] = {'methoden_mit_10_strengen': sum(1 for v in erg['methoden'].values() if v['streng'] >= 10), 'zu_hoch': len(erg['zu_hoch']),
                   'einsaetze_streng': sum(v['streng'] for v in erg['methoden'].values()), 'wlo_einsaetze': sum(len(v) for v in wlo.values())}
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(erg['zaehlung'])
for z in erg['zu_hoch'][:40]:
    print(z)
for k in ('experiment', 'lernspiel', 'messreihe-auswertung', 'gruppenpuzzle', 'schnitzeljagd', 'versuchsprotokoll', 'rollenspiel'):
    print(k, erg['methoden'].get(k))
