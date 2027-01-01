"""M1b: echte Dauer je Messfall (Minuten) und Verteilung je Satz. Schreibt die Dauer je Fall in den privaten Datenordner.

  python dauer_faelle.py <falten-a2> <daten> <aus-dauer.json> <aus-zaehlung.json> [leser-wlo.jsonl]

WLO: eingabe.dauer_min der Bewertung (scripts/wlo-praxis/daten/bewertung/b*.jsonl) wie wlo_ohne.py, über fall -> wlo_id
(auswertung-auswahl.csv). Nur Zeilen der eigenen Messfälle werden gelesen (Vorfilter auf die Kennung). Reihen: korpus.csv typ.
Mit leser-wlo.jsonl (dauer_leser.mts): WLO-Fälle ohne eingabe.dauer_min bekommen die Dauer, die der Zeitleser der App aus
der Anfrage im Kopf liest (Satz wlo-leser; zusätzlich wlo-nur-leser und der Abgleich an den Fällen mit beiden).
Abläufe: Summe der Minuten der Phasen (HF-Datensatz, Tabelle phasen, Spalten plan und minuten).
"""
import collections, csv, glob, json, os, re, sys
import pyarrow.parquet as pq
ordner, daten, aus_dauer, aus_zahl = sys.argv[1:5]
LESER = {d['fall']: d['zeit'] for d in (json.loads(z) for z in open(sys.argv[5], encoding='utf8')) if d['zeit'] is not None} if len(sys.argv) > 5 else {}
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')) + '/'
HF = os.environ.get('FMT_HF_ANNOT', r'C:/Users/jan/staging/Windsurf/unterrichtsplanungen-generieren/auswertung/HF_Unterricht/repos/synthetic-german-lesson-plan-annotations/data/phasen/')
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]

wlo = [c for f in range(5) for c in zeilen(f'{ordner}/faelle-{f}.jsonl')]
d2 = {d['fall'] for d in zeilen(daten + '/faelle-wlo.jsonl') if d.get('d2')}
auswahl = {z['fall']: z for z in csv.DictReader(open(REPO + 'scripts/wlo-praxis/daten/auswertung-auswahl.csv', encoding='utf8'))}
wid = {c['fall']: auswahl[c['fall']]['wlo_id'] for c in wlo if c['fall'] in auswahl}
fehlt_auswahl = sum(c['fall'] not in auswahl for c in wlo)
ids = set(wid.values())
offen_ids = {z['wlo_id'] for z in auswahl.values() if z['teil'] == 'offen'}
typ = {z['wlo_id']: z['typ'] for z in csv.DictReader(open(REPO + 'scripts/wlo-praxis/daten/korpus.csv', encoding='utf8')) if z['wlo_id'] in ids}
dmin = {}
for p in sorted(glob.glob(REPO + 'scripts/wlo-praxis/daten/bewertung/b*.jsonl')):
    for z in open(p, encoding='utf8'):
        w = re.search(r'"wlo_id":\s*"([^"]+)"', z)
        if not w or w.group(1) not in ids or w.group(1) not in offen_ids:  # nur eigene, offene Fälle parsen
            continue
        d = json.loads(z)
        if d.get('wlo_id') in ids and (d.get('eingabe') or {}).get('dauer_min'):
            dmin[d['wlo_id']] = d['eingabe']['dauer_min']

plaene = {}
for s in ('train', 'validation', 'test'):
    t = pq.read_table(HF + f'{s}.parquet', columns=['plan', 'minuten'])
    for p, m in zip(t.column('plan').to_pylist(), t.column('minuten').to_pylist()):
        e = plaene.setdefault('u-' + p, [0, 0, s])
        if m is not None:
            e[0] += m
        else:
            e[1] += 1
zur = [d['fall'] for d in zeilen(daten + '/faelle-zurueck.jsonl')]
TR = zeilen(daten + '/faelle.jsonl')
train = [d['fall'] for d in TR]
stufe = {d['fall']: ((d['m'].get('bildungsstufe') or ['keine'])[0], d['fall'].split('-')[1]) for d in TR}
import random
stich = random.Random(42).sample(train, 2000)  # M2/M3: 2.000 zufällige Trainingsabläufe, Seed 42
json.dump(stich, open(os.path.join(os.path.dirname(aus_dauer), 'stichprobe-train-2000.json'), 'w', encoding='utf8'))

def band(m):
    return 'bis45' if m <= 45 else '46-90' if m <= 90 else '91-180' if m <= 180 else 'ueber180'

dauer, zahl = {}, {}
def zaehle(satz, falle, get):
    z = {'faelle': len(falle), 'bekannt': 0, 'baender': collections.Counter(), 'werte': []}
    for f in falle:
        m = get(f)
        if m:
            z['bekannt'] += 1; z['baender'][band(m)] += 1; z['werte'].append(m); dauer[f] = m
    w = sorted(z.pop('werte'))
    z['median'] = w[len(w) // 2] if w else None
    z['p10_p90'] = [w[len(w) // 10], w[9 * len(w) // 10]] if w else None
    z['genau_45'] = sum(x == 45 for x in w); z['genau_90'] = sum(x == 90 for x in w)
    z['baender'] = dict(z['baender']); zahl[satz] = z

def wlo_get(f):
    m = dmin.get(wid.get(f))
    try:
        return int(float(m)) if m else None
    except (TypeError, ValueError):
        return None
alle = [c['fall'] for c in wlo]
reihe = [f for f in alle if typ.get(wid.get(f), '').lower().startswith('reihe') or 'reihe' in typ.get(wid.get(f), '').lower()]
zaehle('wlo', alle, wlo_get)
zaehle('wlo-ohne-reihen', [f for f in alle if f not in set(reihe)], wlo_get)
zaehle('wlo-reihen', reihe, wlo_get)
zaehle('d2', [f for f in alle if f in d2], wlo_get)
if LESER:
    gemischt = lambda f, _w=wlo_get: _w(f) or LESER.get(f)
    zaehle('wlo-nur-leser', alle, lambda f: LESER.get(f))
    abgl = [(wlo_get(f), LESER.get(f)) for f in alle if wlo_get(f)]
    zahl['_abgleich_leser'] = {'mit_dauer_min': len(abgl), 'leser_findet': sum(b is not None for _, b in abgl),
                               'gleich': sum(a == b for a, b in abgl), 'verschieden': sum(b is not None and a != b for a, b in abgl),
                               'paare_verschieden': sorted([a, b] for a, b in abgl if b is not None and a != b)}
    zaehle('wlo-leser', alle, gemischt)
    zaehle('wlo-leser-ohne-reihen', [f for f in alle if f not in set(reihe)], gemischt)
    zaehle('wlo-leser-reihen', reihe, gemischt)
    zaehle('d2-leser', [f for f in alle if f in d2], gemischt)
pl = lambda f: plaene[f][0] if f in plaene and plaene[f][1] == 0 and plaene[f][0] > 0 else None
zaehle('zurueck', zur, pl)
zaehle('train-2000', train[:2000], pl)
zaehle('train', train, pl)
zaehle('train-stichprobe-2000', stich, pl)
zusammen = lambda fs: {'bildungsstufe': dict(collections.Counter(stufe[f][0] for f in fs)), 'kennung': dict(collections.Counter(stufe[f][1] for f in fs))}
zahl['_trainingsauswahl'] = {'erste_1000 (Wahl von λ A–C, c für D, λ der Abfolge)': zusammen(train[:1000]),
                             'erste_2000 (verlust.mts bisher)': zusammen(train[:2000]),
                             'stichprobe_2000_seed42': zusammen(stich), 'alle': zusammen(train)}
zahl['_pruefung'] = {'wlo_ohne_auswahl': fehlt_auswahl, 'wlo_typen': dict(collections.Counter(typ.get(wid.get(f), 'unbekannt') for f in alle)),
                     'zurueck_ohne_plan': sum(f not in plaene for f in zur), 'zurueck_phase_ohne_minuten': sum(1 for f in zur if f in plaene and plaene[f][1]),
                     'zurueck_splits': dict(collections.Counter(plaene[f][2] for f in zur if f in plaene)),
                     'train_splits': dict(collections.Counter(plaene[f][2] for f in train if f in plaene))}
json.dump(dauer, open(aus_dauer, 'w', encoding='utf8'))
json.dump(zahl, open(aus_zahl, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(json.dumps(zahl, indent=1, ensure_ascii=False))
