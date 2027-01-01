"""E neu, Lückenanalyse (luecken/PLAN.md): 300 offene WLO-Trainingsbeiträge, nach Anbieter gestreut, mit sicher zugeordneter
verwendeter Einzelmethode.

  python e_auswahl.py <falten-a2> <daten> <l3-auswahl.json> <ergebnis.jsonl> <ordner-aus> [--n=300]

Teil „offen“ (auswertung-auswahl.csv) vor dem Einlesen, ohne D2, ohne die WLO-Fälle aus L3. Sicher: Einzelmethode (ohne r3/r4)
mit Passung ab 8 in der Auswertung vom 25.12. und in der Nachbewertung je Phase an mindestens einer Phase mit 2 („passt“).
Streuung: Deckel je Anbieter so gewählt, dass die Summe der gedeckelten Anbieter n ergibt (Wasserstand), dann je Anbieter
zufällig (Seed 42). Dauer: bekannt oder keine (die App plant dann mit 45 Minuten).
Schreibt auswahl.json, quellen.jsonl (je Fall die sicheren Methoden, Form wie L5b für l4_verbleib.mts) und zaehlung.json.
"""
import collections, csv, glob, json, os, random, sys
arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
ordner, daten, l3p, ergp, aus = arg[:5]
N = int(opt.get('n', 300))
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')) + '/'
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
offen = {z['fall'] for z in csv.DictReader(open(REPO + 'scripts/wlo-praxis/daten/auswertung-auswahl.csv', encoding='utf8')) if z['teil'] == 'offen'}
gross = set()
for p in glob.glob(REPO + 'data/bausteine/*.json'):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and b.get('reichweite') in ('r3', 'r4') and b.get('eintragsart') != 'hilfe':
        gross.add(b['kennung'])
fa = {}
for f in range(5):
    for c in zeilen(f'{ordner}/faelle-{f}.jsonl'):
        if c['fall'] in offen:  # Sperrliste vor dem Weiterlesen
            fa[c['fall']] = (c['gruppe'], [k for k in c['methoden'] if k not in gross])
d2 = {d['fall'] for d in zeilen(os.path.join(daten, 'faelle-wlo.jsonl')) if d.get('d2')}
l3 = set(json.load(open(l3p))['wlo'])
passung = {}
for z in open(ergp, encoding='utf8'):
    d = json.loads(z)
    if d['fall'] in fa:
        passung[d['fall']] = {e[2]: e[3] for e in d['elemente'] if e[0] == 'methode'}
bestaetigt = collections.defaultdict(set)
for d in zeilen(os.path.join(daten, 'urteile-wlo.jsonl')):
    if d['fall'] in fa:
        for p in d['phasen']:
            bestaetigt[d['fall']] |= {k for k, w in p['u'].items() if w == 2}
c = collections.Counter(offen_in_falten=len(fa))
je = collections.defaultdict(list)
sicher = {}
for f, (g, ms) in sorted(fa.items()):
    if f in d2:
        c['d2'] += 1
        continue
    if f in l3:
        c['l3'] += 1
        continue
    s = [k for k in ms if passung.get(f, {}).get(k, 0) >= 8 and k in bestaetigt[f]]
    if not s:
        c['ohne_sichere_methode'] += 1
        continue
    sicher[f] = s
    je[g].append(f)
c['geeignet'], c['anbieter_geeignet'] = len(sicher), len(je)
deckel = next(d for d in range(1, N + 1) if sum(min(len(v), d) for v in je.values()) >= N)
rng = random.Random(42)
wahl = []
for g in sorted(je):
    v = sorted(je[g])
    rng.shuffle(v)
    wahl += v[:deckel]
# Überhang beim letzten Deckel: zufällig aus den Anbietern, die den Deckel erreichen, je einen wegnehmen
ueber = len(wahl) - N
voll = [g for g in sorted(je) if len(je[g]) >= deckel]
for g in rng.sample(voll, ueber):
    wahl.remove(next(f for f in reversed(wahl) if fa[f][0] == g))
wahl.sort()
c.update(gewaehlt=len(wahl), deckel_je_anbieter=deckel, anbieter=len({fa[f][0] for f in wahl}),
         sichere_methoden=sum(len(sicher[f]) for f in wahl), verwendete_einzelmethoden=sum(len(fa[f][1]) for f in wahl))
os.makedirs(aus, exist_ok=True)
json.dump(wahl, open(os.path.join(aus, 'auswahl.json'), 'w'))
with open(os.path.join(aus, 'quellen.jsonl'), 'w', encoding='utf8', newline='\n') as f:
    for x in wahl:
        f.write(json.dumps({'fall': x, 'gruppe': fa[x][0], 'verwendet': fa[x][1], 'schritte': [{'opus': k} for k in sicher[x]]}) + '\n')
json.dump(dict(c), open(os.path.join(aus, 'zaehlung.json'), 'w', encoding='utf8'), indent=1)
print(dict(c))
