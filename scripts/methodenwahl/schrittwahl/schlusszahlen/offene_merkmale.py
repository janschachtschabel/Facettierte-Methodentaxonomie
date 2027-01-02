"""Offene Merkmale für „Anderer Vorschlag“: je Kopf des Lesers (außer kette, bildungsstufe, fachbereich) die Häufigkeit des Werts in der
großzügigen Lesung (Gg, erster Wert ohne keine-angabe, wie die Grundrate in annahmen.py) unter den WLO-Trainingsbeiträgen, in denen der Kopf in
der strengen Lesung (Gs) fehlt; über alle fünf Falten zusammen. „fehlt“ = auch in Gg ohne Wert, getrennt ausgewiesen. Werte unter 5 Fällen weggelassen.
  python offene_merkmale.py <falten-a2> <gs.json> <koepfe.json> <aus.json>"""
import collections, json, sys
FO, GS, KO, AUS = sys.argv[1:]
KA = 'keine-angabe'; RAHMEN = {'kette', 'bildungsstufe', 'fachbereich'}
gs = json.load(open(GS)); koepfe = [k for k in json.load(open(KO, encoding='utf8'))['ziele'] if k not in RAHMEN]
W = {}
for f in range(5):
    for l in open(f'{FO}/faelle-{f}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in gs: W[c['fall']] = {**(c.get('merkmale') or {}), **c['m']}
wert = lambda m, k: next((x for x in (m.get(k) or []) if x and x != KA), None)
out = {'zweck': ' '.join(__doc__.split('\n')[:3]), 'beitraege': len(W), 'merkmale': {}}
for k in koepfe:
    lu = [f for f in W if not wert(gs[f], k)]
    c = collections.Counter(wert(W[f], k) or 'fehlt' for f in lu)
    out['merkmale'][k] = {'luecken': len(lu), 'fehlt': c.pop('fehlt', 0), 'werte': {w: n for w, n in c.most_common() if n >= 5}}
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(out['beitraege'], len(out['merkmale']), json.dumps(dict(list(out['merkmale'].items())[:3]), ensure_ascii=False)[:600])
