"""Urteile aus mehreren Läufen je Fall und Schritt zusammenführen (vorhandene bleiben, neue kommen hinzu).

  python l7_urteile_mischen.py <aus.jsonl> <urteile.jsonl> [<urteile.jsonl> …]
"""
import json
import sys

aus, *ein = sys.argv[1:]
F = {}
for p in ein:
    for z in open(p, encoding='utf8'):
        if not z.strip():
            continue
        d = json.loads(z)
        s = F.setdefault(d['fall'], {})
        for x in d['schritte']:
            s.setdefault(x['nr'], {}).update({k: v for k, v in x['u'].items() if k not in s.get(x['nr'], {})})
with open(aus, 'w', encoding='utf8', newline='\n') as f:
    for fall, s in F.items():
        f.write(json.dumps({'fall': fall, 'schritte': [{'nr': n, 'u': s[n]} for n in sorted(s)]}, ensure_ascii=False) + '\n')
print('Fälle', len(F))
