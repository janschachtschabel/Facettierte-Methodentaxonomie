"""Gemeinsame Nachbeurteilung für die Standardzeit-Kontrolle (Auftrag 2): je zurückgehaltenem Ablauf der Teilmenge alle Methoden
der Pläne beider Läufe (45 und 90 Minuten) in einem Aufruf, gemischt (Seed 42). Der Ablauf geht als eine Phase (nr 0) mit allen
Phasentexten, so dass jede Methode einmal für den ganzen Ablauf beurteilt wird.
  python gem_zurueck.py <eingaben-zurueck.jsonl> <lauf.jsonl> <teil.json> <aus-eingaben.jsonl> <daten-ordner>"""
import glob, json, os, random, sys
EIN, LAUF, TEIL, AUS, DATEN = sys.argv[1:]
zeile = {}
for p in glob.glob(os.path.join(DATEN, '*eingaben*.jsonl')):
    for z in open(p, encoding='utf8'):
        d = json.loads(z)
        if isinstance(d.get('kandidaten'), dict): zeile.update(d['kandidaten'])
teil = set(json.load(open(TEIL)))
P = {}
for z in open(LAUF, encoding='utf8'):
    d = json.loads(z)
    if d['fall'] in teil: P.setdefault(d['fall'], set()).update(d['plan'])
E = {}
for z in open(EIN, encoding='utf8'):
    d = json.loads(z)
    if d['fall'] in teil: E[d['fall']] = d
r = random.Random(42); out = []; fehl = set()
for f in sorted(P):
    ks = sorted(P[f]); fehl |= {k for k in ks if k not in zeile}; ks = [k for k in ks if k in zeile]; r.shuffle(ks)
    e = E[f]; text = ' / '.join(f"{p['nr']}: {p['text']}" for p in e['phasen'])
    out.append({'fall': f, 'kopf': e['kopf'], 'kandidaten': {k: zeile[k] for k in ks}, 'phasen': [{'nr': 0, 'text': text, 'k': ks}]})
open(AUS, 'w', encoding='utf8').writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in out)
print(json.dumps({'ablaeufe': len(out), 'paare': sum(len(x['phasen'][0]['k']) for x in out), 'ohne_zeile': sorted(fehl), 'ohne_eingabe': len(set(P) - set(E))}))
