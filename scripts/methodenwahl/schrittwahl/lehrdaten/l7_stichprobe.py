"""Stichprobe für die Wahl der Mischung: n zufällige Trainingsabläufe (Seed 42) mit bekannter Dauer, nicht unter den Lehrfällen.

  python l7_stichprobe.py <faelle.jsonl> <dauer.json> <lehrfaelle.json> <aus.json> [--n=2000] [--seed=42]
"""
import json
import random
import sys

arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
fp, dp, lp, aus = arg
dauer = json.load(open(dp, encoding='utf8'))
lehr = json.load(open(lp, encoding='utf8'))
lehr = set(lehr if isinstance(lehr, list) else [x for v in lehr.values() for x in v])
alle = sorted(json.loads(z)['fall'] for z in open(fp, encoding='utf8') if z.strip())
pool = [f for f in alle if f in dauer and f not in lehr]
random.Random(int(opt.get("seed", 42))).shuffle(pool)
wahl = pool[:int(opt.get('n', 2000))]
json.dump(wahl, open(aus, 'w', encoding='utf8'))
print('Trainingsfälle', len(alle), 'mit Dauer ohne Lehrfälle', len(pool), 'gezogen', len(wahl))
