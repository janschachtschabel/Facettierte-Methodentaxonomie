"""Auftrag 7, Teil 1 (ohne neue Urteile): Phasen je Aufgabe, Bildungsstufe und Fachbereich ohne Katalogmethode oder nur mit einer,
deren Mindestdauer über der Phasenzeit liegt; dazu je Katalogmethode die beobachteten Phasenminuten, je Phase und als Summe aller Phasen eines Ablaufs, die die Methode nennen. Nur Trainingsdaten.
Abläufe: 27.826 Trainingsabläufe (faelle.jsonl: Funktion und verwendete Methoden je Phase), Minuten aus dem Trainingsteil der Phasentabelle.
WLO: 1.113 Trainingsbeiträge (Nachbewertung je Phase: Lernfunktion und Urteile über die Kandidaten); „ohne Methode“ heißt dort: kein
Kandidat „passt gut“. Minuten fehlen an WLO fast immer, „nur längere Methode“ ist dort nicht bestimmbar.
  python zaehlen7.py <daten> <phasen-train.parquet> <bausteine-ordner> <aus.json>"""
import collections, glob, json, statistics as st, sys
import pyarrow.parquet as pq
D, PQ, BS, OUT = sys.argv[1:]
AUFGABE = {'orientierung': 'einstieg-orientierung', 'erwerb': 'erarbeitung', 'verstehen': 'erarbeitung', 'problemloesen': 'erarbeitung',
           'anwendung': 'anwenden-transfer', 'konsolidierung': 'ueben-sichern', 'metakognition': 'reflektieren', 'diagnose': 'diagnose',
           'organisation': 'organisation'}
STUFE = {'B1': 'elementar', 'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
DM = {}
for p in glob.glob(BS + '/*.json'):
    b = json.load(open(p, encoding='utf8')); DM[b['kennung']] = b.get('dauerMin')
t = pq.read_table(PQ, columns=['plan', 'nr', 'minuten']).to_pydict()
MI = {('u-' + p, int(n)): (None if m is None or m != m else float(m)) for p, n, m in zip(t['plan'], t['nr'], t['minuten'])}
del t
Z = collections.defaultdict(lambda: {'phasen': 0, 'ohne': 0, 'nur_laenger': 0, 'min': [], 'laenger_methoden': collections.Counter()})
MM = collections.defaultdict(lambda: collections.defaultdict(list))  # methode -> stufe/'alle'/'allein' -> minuten
def buche(keys, ohne, laenger, m, lm):
    for k in keys:
        z = Z[k]; z['phasen'] += 1; z['ohne'] += ohne; z['nur_laenger'] += laenger
        if m is not None: z['min'].append(m)
        for x in lm: z['laenger_methoden'][x] += 1
def schluessel(q, a, s, f):
    return [(q, 'aufgabe', a, '', ''), (q, 'aufgabe_stufe', a, s, ''), (q, 'aufgabe_fach', a, '', f), (q, 'aufgabe_stufe_fach', a, s, f)]
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l); s = STUFE[d['fall'].split('-')[1]]; f = (d['m'].get('fachbereich') or ['ohne-angabe'])[0]
    summe = collections.defaultdict(float); voll = collections.defaultdict(lambda: True)
    for p in d['phasen']:
        a = AUFGABE.get(p['funktion'], 'ohne-funktion'); m = MI.get((d['fall'], p['nr'])); v = p['verwendet'] or []
        for x in v:
            if m is None: voll[x] = False
            else: summe[x] += m
        ohne = not v
        laenger = bool(v) and m is not None and all(DM.get(x) is not None and DM[x] > m for x in v)
        buche(schluessel('ablauf', a, s, f), ohne, laenger, m, [(x, DM[x], m) for x in v] if laenger else [])
        if m is not None:
            for x in v:
                MM[x]['alle'].append(m); MM[x][s].append(m)
                if len(v) == 1: MM[x]['allein'].append(m)
    for x, m in summe.items():
        if voll[x]: MM[x]['ablauf_summe'].append(m); MM[x]['ablauf_summe_' + s].append(m)
W = set(json.load(open(D + '/schrittwahl/form/gs-wlo.json')))
WM = {}
for i in range(5):
    for l in open(f'{D}/einfluss/falten-a2/faelle-{i}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in W: WM[c['fall']] = ((c['m'].get('bildungsstufe') or ['ohne-angabe'])[0], (c['m'].get('fachbereich') or ['ohne-angabe'])[0])
nw = 0
for l in open(D + '/wlo-phasen/alle-urteile.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] not in W: continue
    nw += 1; s, f = WM.get(d['fall'], ('ohne-angabe', 'ohne-angabe'))
    for p in d['phasen']:
        a = AUFGABE.get(p.get('lf'), 'ohne-funktion'); ohne = not any(v == 2 for v in (p.get('u') or {}).values())
        buche(schluessel('wlo', a, s, f), ohne, False, None, [])
def q(xs, p): xs = sorted(xs); return xs[min(len(xs) - 1, int(p * len(xs)))]
zellen = []
for (qu, art, a, s, f), z in sorted(Z.items()):
    if art == 'aufgabe_stufe_fach' and z['phasen'] < 30: continue
    zellen.append({'quelle': qu, 'art': art, 'aufgabe': a, 'stufe': s, 'fachbereich': f, 'phasen': z['phasen'],
                   'ohne_methode_anteil': round(100 * z['ohne'] / z['phasen'], 1), 'nur_laengere_anteil': round(100 * z['nur_laenger'] / z['phasen'], 1) if qu == 'ablauf' else None,
                   'dauer_median_min': st.median(z['min']) if z['min'] else None,
                   'nur_laengere_haeufigste': [{'methode': k[0], 'mindestdauer': k[1], 'phasenzeit': k[2], 'anzahl': n} for k, n in z['laenger_methoden'].most_common(5)]})
methoden = {}
for x, g in sorted(MM.items()):
    if len(g['alle']) < 30: continue
    e = lambda xs: {'anzahl': len(xs), 'median': st.median(xs), 'p10': q(xs, .1), 'p25': q(xs, .25)} if len(xs) >= 30 else None
    methoden[x] = {'mindestdauer_katalog': DM.get(x), 'alle': e(g['alle']), 'allein_in_der_phase': e(g['allein']),
                   'unter_mindestdauer_anteil': round(100 * sum(m < DM[x] for m in g['alle']) / len(g['alle']), 1) if DM.get(x) else None,
                   'summe_im_ablauf': e(g['ablauf_summe']),
                   'summe_im_ablauf_unter_mindestdauer_anteil': round(100 * sum(m < DM[x] for m in g['ablauf_summe']) / len(g['ablauf_summe']), 1) if DM.get(x) and g['ablauf_summe'] else None,
                   'summe_im_ablauf_je_stufe': {s: e(g['ablauf_summe_' + s]) for s in STUFE.values() if len(g['ablauf_summe_' + s]) >= 30},
                   'je_stufe': {s: e(g[s]) for s in STUFE.values() if len(g[s]) >= 30}}
out = {'zweck': __doc__.split('\n')[0], 'quellen': {'ablaeufe': 27826, 'wlo': nw},
       'aufgaben': {'einstieg-orientierung': ['orientierung'], 'erarbeitung': ['erwerb', 'verstehen', 'problemloesen'], 'ueben-sichern': ['konsolidierung'],
                    'anwenden-transfer': ['anwendung'], 'reflektieren': ['metakognition'], 'diagnose': ['diagnose'], 'organisation': ['organisation'],
                    'hinweis': 'Die Lernfunktion trennt Üben und Sichern nicht (beides konsolidierung); ohne-funktion = Phase ohne Lernfunktion'},
       'vorbehalt': 'An den Abläufen ist eine leere Methodenliste nicht von „nicht erkannt“ zu trennen; die Anteile dienen nur zur Auswahl der Zellen.',
       'zellen': zellen, 'methoden_minuten': methoden}
json.dump(out, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(len(zellen), len(methoden), nw)
