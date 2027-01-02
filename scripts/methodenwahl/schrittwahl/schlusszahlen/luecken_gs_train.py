"""Gegenprobe an den 3.000 Trainingsabläufen: Lücken künstlich wie an WLO. Je Kopf des Lesers die Rate, mit der ein in Gg belegter
Kopf in Gs fehlt (1.113 WLO-Trainingsbeiträge), und mit dieser Rate je Ablauf und Kopf den bekannten Wert entfernen (Seed 42).
  python gs_train.py <falten-a2> <gs-wlo.json> <koepfe.json> <faelle.jsonl> <train-3000.json> <aus.json> <aus-raten.json>"""
import json, sys, random
FO, GS, KO, FA, TR, AUS, RA = sys.argv[1:]
KA = 'keine-angabe'; RAHMEN = {'kette', 'bildungsstufe', 'fachbereich'}
gs = json.load(open(GS)); leser = [k for k in json.load(open(KO, encoding='utf8'))['ziele'] if k not in RAHMEN]
W = {}
for f in range(5):
    for l in open(f'{FO}/faelle-{f}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in gs: W[c['fall']] = {**(c.get('merkmale') or {}), **c['m']}
bel = lambda m, k: any(x and x != KA for x in (m.get(k) or []))
rate = {}
for k in leser:
    n = sum(bel(W[f], k) for f in W); rate[k] = round(sum(bel(W[f], k) and not bel(gs[f], k) for f in W) / n, 4) if n else 0.0
tr = set(json.load(open(TR))); r = random.Random(42); out = {}; weg = 0; da = 0
for l in open(FA, encoding='utf8'):
    d = json.loads(l)
    if d['fall'] not in tr: continue
    m = {}
    for k in leser:
        v = [x for x in (d['m'].get(k) or []) if x and x != KA]
        if not v: continue
        da += 1
        if r.random() < rate[k]: weg += 1; continue
        m[k] = v
    out[d['fall']] = m
json.dump(out, open(AUS, 'w', encoding='utf8')); json.dump(rate, open(RA, 'w', encoding='utf8'), indent=1)
print(len(out), 'Abläufe;', da, 'belegte Köpfe,', weg, 'entfernt', round(100 * weg / da, 1), '%')
