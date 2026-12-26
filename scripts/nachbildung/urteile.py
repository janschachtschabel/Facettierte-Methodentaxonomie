"""Urteile „grob derselbe Unterricht?“ zusammenzählen: python scripts/nachbildung/urteile.py <schluessel.json> <ziel.json> <urteil-*.jsonl …>"""
import json
import sys
from collections import Counter

from auswerten import bereich

schluessel = json.load(open(sys.argv[1], encoding='utf8'))
urteile = {}
for pfad in sys.argv[3:]:
    with open(pfad, encoding='utf8') as f:
        urteile.update({d['fall']: d for d in map(json.loads, f)})
fehlt = set(schluessel) - set(urteile)
if fehlt:
    raise SystemExit(f'ohne Urteil: {sorted(fehlt)}')
aus = {'faelle': len(schluessel)}
for art in [a for a in ('app', 'app_alt', 'kette', 'fremd') if a in next(iter(schluessel.values())).values()]:
    u = [urteile[f][b] for f, s in schluessel.items() for b, a in s.items() if a == art]
    aus[art] = {'ablauf_grob': bereich([float(x['ablauf'] >= 2) for x in u]), 'taetigkeit_verwandt': bereich([float(x['taetigkeit'] >= 2) for x in u]),
                'beides': bereich([float(x['ablauf'] >= 2 and x['taetigkeit'] >= 2) for x in u]), 'ablauf': dict(sorted(Counter(x['ablauf'] for x in u).items())),
                'taetigkeit': dict(sorted(Counter(x['taetigkeit'] for x in u).items())), 'grund': dict(Counter(x['grund'] for x in u).most_common())}
with open(sys.argv[2], 'w', encoding='utf8') as f:
    json.dump(aus, f, ensure_ascii=False, indent=1)
    f.write('\n')
print(json.dumps(aus, ensure_ascii=False, indent=1))
