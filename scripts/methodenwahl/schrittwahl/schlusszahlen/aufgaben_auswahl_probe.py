"""Auftrag 7, Teil 2: Stichproben für die offene Benennung. Zellen: die 17 Zellen Aufgabe×Stufe und die 7 Zellen Aufgabe×Fachbereich mit dem
höchsten Anteil „ohne Methode“ + „nur längere Methode“ an den Abläufen (ohne Organisation und ohne Funktion), dazu Organisation über alle Stufen.
Je Zelle 40 auffällige Ablaufphasen (Seed 42) und bis zu 40 WLO-Phasen derselben Zelle ohne Kandidaten „passt gut“. Nur Trainingsdaten.
  python auswahl7.py <daten> <zaehlung7.json> <phasen-train.parquet> <aus.jsonl>"""
import collections, glob, json, random, sys
import pyarrow.parquet as pq
D, ZJ, PQ, AUS = sys.argv[1:]
exec(open(__file__.replace('auswahl7.py', 'zaehlen7.py'), encoding='utf8').read().split('DM = {}')[0].split('import pyarrow.parquet as pq')[1])  # AUFGABE, STUFE
D, ZJ, PQ, AUS = sys.argv[1:]
O = json.load(open(ZJ, encoding='utf8'))
sc = lambda z: z['ohne_methode_anteil'] + z['nur_laengere_anteil']
ab = [z for z in O['zellen'] if z['quelle'] == 'ablauf' and z['aufgabe'] not in ('organisation', 'ohne-funktion')]
zs = sorted([z for z in ab if z['art'] == 'aufgabe_stufe'], key=lambda z: -sc(z))[:17]
zf = sorted([z for z in ab if z['art'] == 'aufgabe_fach' and z['fachbereich'] != 'ohne-angabe'], key=lambda z: -sc(z))[:7]
ZEL = [('aufgabe_stufe', z['aufgabe'], z['stufe'], '') for z in zs] + [('aufgabe_fach', z['aufgabe'], '', z['fachbereich']) for z in zf] + [('aufgabe', 'organisation', '', '')]
DM = {}
for p in glob.glob(D.replace('fmt-nachbewertung-daten', 'fmt-wt-P') + '/data/bausteine/*.json'):
    b = json.load(open(p, encoding='utf8')); DM[b['kennung']] = b.get('dauerMin')
t = pq.read_table(PQ, columns=['plan', 'nr', 'minuten']).to_pydict()
MI = {('u-' + p, int(n)): (None if m is None or m != m else float(m)) for p, n, m in zip(t['plan'], t['nr'], t['minuten'])}; del t
def passt(zel, a, s, f):
    art, za, zs_, zf_ = zel
    return a == za and (art != 'aufgabe_stufe' or s == zs_) and (art != 'aufgabe_fach' or f == zf_)
kand = collections.defaultdict(list)
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l); s = STUFE[d['fall'].split('-')[1]]; f = (d['m'].get('fachbereich') or ['ohne-angabe'])[0]
    for p in d['phasen']:
        a = AUFGABE.get(p['funktion'], 'ohne-funktion'); m = MI.get((d['fall'], p['nr'])); v = p['verwendet'] or []
        art = 'ohne' if not v else 'nur_laenger' if m is not None and all(DM.get(x) is not None and DM[x] > m for x in v) else None
        if art:
            for i, z in enumerate(ZEL):
                if passt(z, a, s, f): kand[i].append((d['fall'], p['nr'], art, m, v))
W = set(json.load(open(D + '/schrittwahl/form/gs-wlo.json'))); WM = {}
for i in range(5):
    for l in open(f'{D}/einfluss/falten-a2/faelle-{i}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in W: WM[c['fall']] = ((c['m'].get('bildungsstufe') or ['ohne-angabe'])[0], (c['m'].get('fachbereich') or ['ohne-angabe'])[0])
wk = collections.defaultdict(list)
for l in open(D + '/wlo-phasen/alle-urteile.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] not in W: continue
    s, f = WM.get(d['fall'], ('ohne-angabe', 'ohne-angabe'))
    for p in d['phasen']:
        if any(v == 2 for v in (p.get('u') or {}).values()): continue
        a = AUFGABE.get(p.get('lf'), 'ohne-funktion')
        for i, z in enumerate(ZEL):
            if passt(z, a, s, f): wk[i].append((d['fall'], p['nr'], 'ohne', None, []))
r = random.Random(42); wahl = {}
for i, z in enumerate(ZEL):
    for q, k in (('ablauf', kand[i]), ('wlo', wk[i])):
        frei = [x for x in sorted(k) if (x[0], x[1]) not in wahl]
        for x in r.sample(frei, min(40, len(frei))): wahl[(x[0], x[1])] = (i, q, x)
need = collections.defaultdict(set)
for (f, n) in wahl: need[f].add(n)
TX = {}
for l in open(D + '/eingaben.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in need: TX[d['fall']] = (d['kopf'], {p['nr']: p['text'] for p in d['phasen']})
for l in open(D + '/wlo-phasen/gliederung.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in need and d['fall'] not in TX: TX[d['fall']] = (None, {p['nr']: p['text'] for p in d['phasen']})
for l in open(D + '/eingaben-wlo.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in need and TX.get(d['fall'], (1,))[0] is None: TX[d['fall']] = (d['kopf'], TX[d['fall']][1])
out = []; fehlt = 0
for (f, n), (i, q, x) in sorted(wahl.items()):
    if f not in TX or n not in TX[f][1] or TX[f][0] is None: fehlt += 1; continue
    z = ZEL[i]
    out.append({'fall': f'{f}#{n}', 'quelle': q, 'zelle': '|'.join(z), 'art': x[2], 'minuten': x[3], 'verwendet': x[4], 'kopf': TX[f][0], 'text': TX[f][1][n]})
open(AUS, 'w', encoding='utf8').writelines(json.dumps(o, ensure_ascii=False) + '\n' for o in out)
print(len(out), 'fehlt', fehlt, collections.Counter((o['quelle']) for o in out)); print([('|'.join(z), len(kand[i]), len(wk[i])) for i, z in enumerate(ZEL)])
