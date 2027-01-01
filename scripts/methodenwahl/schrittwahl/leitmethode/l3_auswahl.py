"""L3 (leitmethode/PLAN.md, Passung zur Anfrage): Auswahl der Fälle, 150 WLO und 150 zurückgehaltene Abläufe mit bekannter
Dauer, zufällig mit Seed 42. Ausgeschlossen: Fälle, deren Anfrage eine verwendete Methode nennt (Name, Alternativname oder
Kennung im Text), damit Planer und Urteil keinen Hinweis aus dem Beitrag bekommen.

  python l3_auswahl.py <falten-a2> <daten> <dauer2.json> <aus-auswahl.json> <aus-zaehlung.json> [--ohne-plan=<plaene.jsonl>,…]
--ohne-plan: Fälle, für die die App keinen Schrittplan bildet (Vorschläge für eine Phase, Dauer unter etwa 25 min), werden durch
weitere Fälle ersetzt (Seed 43 auf die übrigen, in der Reihenfolge der Ziehung); die Zählung nennt sie.
Ausgabe (privat): {wlo: [Kennungen], zurueck: [Kennungen]}; Zählung (ohne Texte) für das Repo.
"""
import csv, glob, json, os, random, re, sys, unicodedata
arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
ordner, daten, dauer_p, aus, aus_zahl = arg[:5]
gemessen = [d for q in opt.get('ohne-plan', '').split(',') if q for d in map(json.loads, open(q, encoding='utf8'))]
ohne_plan = {d['fall'] for d in gemessen if not d.get('schrittliste')}
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')) + '/'
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]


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


def anfrage(kopf):
    i = kopf.find('Ziel (Anfrage):')
    return kopf[i + len('Ziel (Anfrage):'):] if i >= 0 else ''


def nennt(text, methoden):
    t = ' ' + falte(text) + ' '
    return any(' ' + n + ' ' in t for k in methoden for n in namen.get(k, ()))


dauer = json.load(open(dauer_p))
offen = {z['fall'] for z in csv.DictReader(open(REPO + 'scripts/wlo-praxis/daten/auswertung-auswahl.csv', encoding='utf8')) if z['teil'] == 'offen'}
gross = set()
for p in glob.glob(REPO + 'data/bausteine/*.json'):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and b.get('reichweite') in ('r3', 'r4') and b.get('eintragsart') != 'hilfe':
        gross.add(b['kennung'])
wlo = {c['fall']: [k for k in c['methoden'] if k not in gross] for f in range(5) for c in zeilen(f'{ordner}/faelle-{f}.jsonl')}
zur = {d['fall']: d.get('verwendet') or [] for d in zeilen(daten + '/faelle-zurueck.jsonl')}
zahl, wahl = {}, {}
for satz, faelle, texte in (('wlo', wlo, daten + '/texte-wlo.jsonl'), ('zurueck', zur, daten + '/texte-zurueck.jsonl')):
    kand, c = [], {'faelle': len(faelle), 'mit_dauer': 0, 'ohne_einzelmethode': 0, 'nennt_methode': 0, 'ohne_anfrage': 0}
    for z in open(texte, encoding='utf8'):
        fall = re.search(r'"fall":\s*"([^"]+)"', z).group(1)
        if fall not in faelle or (satz == 'wlo' and fall not in offen) or fall not in dauer:
            continue
        c['mit_dauer'] += 1
        if not faelle[fall]:
            c['ohne_einzelmethode'] += 1
            continue
        a = anfrage(json.loads(z)['kopf'])
        if not a.strip():
            c['ohne_anfrage'] += 1
            continue
        if nennt(a, faelle[fall]):
            c['nennt_methode'] += 1
            continue
        kand.append(fall)
    kand.sort()
    erst = random.Random(42).sample(kand, 150)
    rest = random.Random(43).sample(sorted(set(kand) - set(erst)), 300)
    weg = [f for f in erst if f in ohne_plan]
    ersatz = [f for f in rest if f not in ohne_plan][:len(weg)]  # ein Ersatz ohne Plan wird selbst ersetzt (mehrere Läufe)
    wahl[satz] = [f for f in erst if f not in ohne_plan] + ersatz
    wahl['ersatz_' + satz] = ersatz
    c['ersatz_ohne_schrittplan'] = sum(f in ohne_plan for f in rest[:rest.index(ersatz[-1]) + 1]) if ersatz else 0
    c['ohne_schrittplan_ersetzt'] = len(weg)
    c['auswahlbar'] = len(kand)
    c['gewaehlt'] = 150
    zahl[satz] = c
json.dump(wahl, open(aus, 'w', encoding='utf8'))
json.dump(zahl, open(aus_zahl, 'w', encoding='utf8'), indent=1)
print(json.dumps(zahl, indent=1))
