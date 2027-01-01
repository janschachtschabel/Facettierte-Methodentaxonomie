"""F: Ziele aus echten Stunden. Je Schritt des App-Plans eines offenen WLO-Falls die tatsächlich verwendeten Einzelmethoden, die
am Schritt wählbar sind und deren Lernfunktion zur Funktion des Schritts passt (ohne Rangfolge, im Lernen gleich verteilt).

  python l7_wlo_ziele.py <lehrdaten-wlo.jsonl> <falten-a2> <methodenmerkmale.json> <aus.jsonl> <aus-zaehlung.json>
Nur für Trainingsfälle (l7_wlo_auswahl.py: offen, ohne D2, ohne die WLO-Fälle aus L3). Schreibt die Ziele privat, die
Zählung ohne Kennungen.
"""
import collections
import glob
import json
import os
import sys

lp, falten, mmp, aus, aus_z = sys.argv[1:6]
MM = json.load(open(mmp, encoding='utf8'))
ms = {}
for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
    for z in open(p, encoding='utf8'):
        d = json.loads(z)
        ms[d['fall']] = d['methoden']
z = collections.Counter()
with open(aus, 'w', encoding='utf8', newline='\n') as f:
    for zeile in open(lp, encoding='utf8'):
        d = json.loads(zeile)
        used = [k for k in ms.get(d['fall'], []) if k in MM and MM[k].get('reichweite') not in ('r3', 'r4')]
        z['faelle'] += 1
        sch, zugeordnet = [], set()
        for s in d['schritte']:
            le = s['lehr']
            z['schritte'] += 1
            if not le:
                continue
            k = [m for m in used if m in le['w'] and set(MM[m].get('lernfunktion') or []) & set(le['funktion'])]
            if k:
                sch.append({'nr': s['nr'], 'k': k})
                zugeordnet |= set(k)
                z['schritte_mit_ziel'] += 1
                z['zielplaetze'] += len(k)
        z['verwendet'] += len(used)
        z['verwendet_zugeordnet'] += len(zugeordnet)
        if sch:
            z['faelle_mit_ziel'] += 1
            f.write(json.dumps({'fall': d['fall'], 'schritte': sch}, ensure_ascii=False) + '\n')
json.dump(dict(z), open(aus_z, 'w', encoding='utf8'), indent=1)
print(dict(z))
