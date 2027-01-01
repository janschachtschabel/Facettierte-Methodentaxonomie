"""Fälle, deren Anfrage eine verwendete Methode nennt (Regel wie l3_auswahl.py / l7_wlo_auswahl.py), für die Aufteilung der
Messung mit Text. Schreibt zwei Listen von Kennungen (WLO und zurückgehaltene zusammen); nur Kennungen, keine Texte.

  python l7_nennt.py <falten-a2> <daten> <aus-nennt.json> <aus-nennt-nicht.json>
"""
import glob, json, os, re, sys, unicodedata
ordner, daten, a1, a2 = sys.argv[1:5]
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')) + '/'


def falte(t):
    t = unicodedata.normalize('NFKD', str(t).lower().replace('ß', 'ss'))
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in t if not unicodedata.combining(c))).split())


namen = {}
for p in glob.glob(REPO + 'data/bausteine/*.json'):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        alt = b.get('alternativname') or []
        alt = alt if isinstance(alt, list) else [alt]
        namen[b['kennung']] = {falte(x) for x in [b['name'], b['kennung'].replace('-', ' '), *alt] if len(falte(x)) >= 5}
        namen[b['kennung']] |= {falte(re.sub(r'\s*\(.*?\)', '', b['name']))} - {''}
nennt = lambda text, ms: any(' ' + n + ' ' in ' ' + falte(text) + ' ' for k in ms for n in namen.get(k, ()))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]


def texte(p):
    out = {}
    for d in zeilen(p):
        k = d.get('kopf') or ''
        i = k.find('Ziel (Anfrage):')
        out[d['fall']] = k[i + 15:].strip() if i >= 0 else ''
    return out


ja, nein = [], []
tw = texte(os.path.join(daten, 'texte-wlo.jsonl'))
for f in range(5):
    for c in zeilen(os.path.join(ordner, f'faelle-{f}.jsonl')):
        (ja if nennt(tw.get(c['fall'], ''), c['methoden']) else nein).append(c['fall'])
tz = texte(os.path.join(daten, 'texte-zurueck.jsonl'))
for c in zeilen(os.path.join(daten, 'faelle-zurueck.jsonl')):
    (ja if nennt(tz.get(c['fall'], ''), c.get('verwendet') or []) else nein).append(c['fall'])
json.dump(ja, open(a1, 'w')); json.dump(nein, open(a2, 'w'))
print('nennt', len(ja), 'nennt nicht', len(nein))
