"""Blindurteile auszählen: python3 scripts/kettenfix/auswerten.py <ordner> — neu : alt : gleich, Vorzeichentest."""
import glob, json, os, sys
from scipy.stats import binomtest
o = sys.argv[1]
k = o.rstrip('/') + '-schluessel.json'
s = json.load(open(k if os.path.exists(k) else os.path.join(o, 'schluessel.json')))
neu = alt = gl = 0
for p in sorted(glob.glob(os.path.join(o, 'ergebnis-*.jsonl'))):
    for z in open(p):
        if not z.strip():
            continue
        d = json.loads(z)
        if d['fall'] not in s:
            continue
        if d['besser'] == 'gleich':
            gl += 1
        elif d['besser'] == s[d['fall']]:
            neu += 1
        else:
            alt += 1
p = binomtest(neu, neu + alt).pvalue if neu + alt else 1.0
print(f'neu {neu} : alt {alt} : gleich {gl}  (Urteile {neu + alt + gl} von {len(s)}, Vorzeichentest p = {p:.4f})')
