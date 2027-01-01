"""WLO-Fälle für Lehrlisten (L7, Punkt 3a): offene Fälle (auswertung-auswahl.csv, teil=offen), ohne D2, ohne die WLO-Fälle aus
L3, mit mindestens einer Einzelmethode (ohne r3/r4) und einer Anfrage, die keine verwendete Methode nennt (Regel wie L3).
Dauer: bekannt oder keine (die App plant dann mit 45 Minuten).

  python l7_wlo_auswahl.py <falten-a2> <daten> <l3-auswahl.json> <aus-liste.json> <aus-zaehlung.json>
"""
import csv, json, os, sys
ordner, daten, l3p, aus, aus_zahl = sys.argv[1:6]
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')) + '/'
# Namen und Regel „nennt eine verwendete Methode“ wie l3_auswahl.py (dort ohne Einstieg als Modul, darum hier nachgebaut)
import glob, re, unicodedata


def falte(t):
    t = unicodedata.normalize('NFKD', str(t).lower().replace('ß', 'ss'))
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in t if not unicodedata.combining(c))).split())


namen, gross = {}, set()
for p in glob.glob(REPO + 'data/bausteine/*.json'):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        alt = b.get('alternativname') or []
        alt = alt if isinstance(alt, list) else [alt]
        namen[b['kennung']] = {falte(x) for x in [b['name'], b['kennung'].replace('-', ' '), *alt] if len(falte(x)) >= 5}
        namen[b['kennung']] |= {falte(re.sub(r'\s*\(.*?\)', '', b['name']))} - {''}
        if b.get('reichweite') in ('r3', 'r4') and b.get('eintragsart') != 'hilfe':
            gross.add(b['kennung'])
nennt = lambda text, ms: any(' ' + n + ' ' in ' ' + falte(text) + ' ' for k in ms for n in namen.get(k, ()))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
offen = {z['fall'] for z in csv.DictReader(open(REPO + 'scripts/wlo-praxis/daten/auswertung-auswahl.csv', encoding='utf8')) if z['teil'] == 'offen'}
d2 = {d['fall'] for d in zeilen(os.path.join(daten, 'faelle-wlo.jsonl')) if d.get('d2')}
l3 = set(json.load(open(l3p))['wlo'])
wlo = {c['fall']: [k for k in c['methoden'] if k not in gross] for f in range(5) for c in zeilen(f'{ordner}/faelle-{f}.jsonl')}
c = {'faelle_in_falten': len(wlo), 'offen': 0, 'd2': 0, 'l3': 0, 'ohne_einzelmethode': 0, 'ohne_anfrage': 0, 'nennt_methode': 0}
wahl = []
for z in open(os.path.join(daten, 'texte-wlo.jsonl'), encoding='utf8'):
    d = json.loads(z)
    f = d['fall']
    if f not in wlo:
        continue
    if f not in offen:
        continue
    c['offen'] += 1
    if f in d2:
        c['d2'] += 1
        continue
    if f in l3:
        c['l3'] += 1
        continue
    if not wlo[f]:
        c['ohne_einzelmethode'] += 1
        continue
    k = d['kopf']
    a = k[k.find('Ziel (Anfrage):') + len('Ziel (Anfrage):'):] if 'Ziel (Anfrage):' in k else ''
    if not a.strip():
        c['ohne_anfrage'] += 1
        continue
    if nennt(a, wlo[f]):
        c['nennt_methode'] += 1
        continue
    wahl.append(f)
c['gewaehlt'] = len(wahl)
json.dump(sorted(wahl), open(aus, 'w'))
json.dump(c, open(aus_zahl, 'w', encoding='utf8'), indent=1)
print(c)
