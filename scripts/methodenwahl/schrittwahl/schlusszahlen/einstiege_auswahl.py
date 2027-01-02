"""Auftrag 6: erste Phasen für die offene Einordnung. Abläufe: 3.000 Trainingsabläufe (Seed 42), erste Phase nur mit höchstens 10 Minuten,
je Bildungsbereich 100 (Seed 42), dazu die erste Phase aller Abläufe, deren Plan (A1 mit Profil aus Stufe) den stummen Impuls hat (6c).
WLO: 200 der 1.113 Trainingsbeiträge (Seed 42), ganzer Beitrag, die erste Phase bestimmt das Modell.
  python ein.py <daten> <phasen-train.parquet> <plan-lauf.jsonl> <aus.jsonl>"""
import json, random, sys, collections
import pyarrow.parquet as pq
D, PQ, LAUF, AUS = sys.argv[1:]
BEREICH = {'B1': 'elementar', 'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
tr = sorted(json.load(open(D + '/schrittwahl/form/train-3000.json')))
t = pq.read_table(PQ, columns=['plan', 'nr', 'minuten']).to_pydict()
mi = {('u-' + p, int(n)): (None if m is None or m != m else float(m)) for p, n, m in zip(t['plan'], t['nr'], t['minuten'])}
E = {}
for l in open(D + '/eingaben.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in set(tr): E[d['fall']] = d
si = {d['fall'] for d in map(json.loads, open(LAUF, encoding='utf8')) if 'stummer-impuls' in d['plan']}
je = collections.defaultdict(list); erst = {}
for f in tr:
    if f not in E: continue
    p = min(E[f]['phasen'], key=lambda x: x['nr']); m = mi.get((f, p['nr']))
    erst[f] = (p, m)
    if m is not None and m <= 10: je[f.split('-')[1]].append(f)
r = random.Random(42); wahl = {}
for b in sorted(je):
    for f in r.sample(je[b], min(100, len(je[b]))): wahl[f] = 'stichprobe'
for f in sorted(si):
    if f in erst: wahl[f] = wahl.get(f, '') + '+stumm' if f in wahl else 'stumm'
out = []
for f in sorted(wahl):
    p, m = erst[f]
    out.append({'fall': f, 'quelle': 'ablauf', 'bereich': BEREICH[f.split('-')[1]], 'auswahl': wahl[f], 'minuten': m, 'kopf': E[f]['kopf'], 'text': p['text']})
W = sorted(json.load(open(D + '/schrittwahl/form/gs-wlo.json')))
EW = {d['fall']: d for d in map(json.loads, open(D + '/eingaben-wlo.jsonl', encoding='utf8'))}
ST = {}
for i in range(5):
    for l in open(f'{D}/einfluss/falten-a2/faelle-{i}.jsonl', encoding='utf8'):
        c = json.loads(l); ST[c['fall']] = (c['m'].get('bildungsstufe') or ['-'])[0]
for f in sorted(random.Random(42).sample(W, 200)):
    out.append({'fall': f, 'quelle': 'wlo', 'bereich': ST.get(f, '-'), 'auswahl': 'stichprobe', 'minuten': None, 'kopf': EW[f]['kopf'], 'text': EW[f]['phasen'][0]['text']})
open(AUS, 'w', encoding='utf8').writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in out)
print(len(out), collections.Counter((x['quelle'], x['bereich'], x['auswahl']) for x in out))
