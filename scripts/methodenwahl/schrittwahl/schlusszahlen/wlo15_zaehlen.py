"""WLO-Prüfung der 15 Methoden: Wird jede der 15 (neuen) Methoden in den 1.113 WLO-Trainingsbeiträgen tatsächlich verwendet
(claude-sonnet-5-5, Aufwand low, Stapel 5, alle 15 je Beitrag in einem Aufruf)? Je Methode: Beiträge mit Verwendung, davon mit Phase,
je Stufe; Abgleich mit der bisherigen Zuordnung der Beiträge (methoden in den Falten).
  python zaehlen15.py <daten> <aus.jsonl> <ein.jsonl> <aus.json>"""
import collections, json, re, sys
D, AUS, EIN, OUT = sys.argv[1:]
R = {d['fall']: d['methoden'] for d in map(json.loads, open(AUS, encoding='utf8'))}
ST = {}
for d in map(json.loads, open(EIN, encoding='utf8')):
    m = re.match(r'Bildungsstufe: ([^;]*)', d.get('kopf', '')); ST[d['fall']] = m.group(1).strip() if m else 'ohne'
GOLD = {}
for i in range(5):
    for l in open(f'{D}/einfluss/falten-a2/faelle-{i}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in R: GOLD[c['fall']] = set(c.get('methoden') or [])
ks = sorted({k for v in R.values() for k in v})
out = {'zweck': __doc__.split('\n')[0], 'beitraege': len(R), 'mit_bisheriger_zuordnung': len(GOLD), 'methoden': {}}
for k in ks:
    v = [f for f, m in R.items() if (m.get(k) or {}).get('verwendet')]
    g = [f for f in GOLD if k in GOLD[f]]
    out['methoden'][k] = {'verwendet': len(v), 'mit_phase': sum(1 for f in v if (R[f][k].get('phase') or 0) > 0),
                          'je_stufe': dict(collections.Counter(ST.get(f, 'ohne') for f in v).most_common()),
                          'bisher_zugeordnet': len(g), 'beide': len(set(v) & set(g))}
out['beitraege_mit_mindestens_einer'] = sum(1 for m in R.values() if any((x or {}).get('verwendet') for x in m.values()))
json.dump(out, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for k, x in sorted(out['methoden'].items(), key=lambda kv: -kv[1]['verwendet']): print(k, x['verwendet'], x['mit_phase'], x['bisher_zugeordnet'], x['beide'], list(x['je_stufe'].items())[:3])
print(out['beitraege_mit_mindestens_einer'])
