"""7.5: Mindestdauern je Stufe aus den beobachteten Phasenminuten (verwendet und „passt gut“, allein in der Phase), 25-Prozent-Punkt ab 30 Fällen,
aus den Trainingsabläufen ohne die 3.000 Messabläufe. D-K: nur Elementar, min(Katalog, P25); übrige Methoden Katalog × Median(P25/Katalog).
D-A: alle Stufen, nur r1 und r2, ebenso, aber nie unter die Hälfte des Katalogwerts; r3/r4 unverändert.
  python tafel.py <daten> <phasen-train.parquet> <bausteine-ordner> <ordner>"""
import collections, glob, json, math, statistics as st, sys
import pyarrow.parquet as pq
D, PQ, BS, O = sys.argv[1:]
STUFE = {'B1': 'elementar', 'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
KB = {b['kennung']: b for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(BS + '/*.json'))}
MESS = set(json.load(open(D + '/schrittwahl/form/train-3000.json', encoding='utf8')))
t = pq.read_table(PQ, columns=['plan', 'nr', 'minuten']).to_pydict()
MI = {('u-' + p, int(n)): (None if m is None or m != m else float(m)) for p, n, m in zip(t['plan'], t['nr'], t['minuten'])}; del t
U = {}
for l in open(D + '/urteile.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] not in MESS: U[d['fall']] = {p['nr']: {k: int(v) for k, v in (p.get('u') or {}).items()} for p in d['phasen']}
M = collections.defaultdict(list); nabl = 0
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in MESS: continue
    nabl += 1; s = STUFE[d['fall'].split('-')[1]]
    for p in d['phasen']:
        v = p['verwendet'] or []; m = MI.get((d['fall'], p['nr']))
        if len(v) == 1 and m is not None and U.get(d['fall'], {}).get(p['nr'], {}).get(v[0]) == 2: M[(s, v[0])].append(m)
def p25(xs): xs = sorted(xs); return xs[min(len(xs) - 1, int(.25 * len(xs)))]
def fassung(stufen, nur_r12, boden):
    tafel = {}; zeilen = []
    for s in stufen:
        gem = {k: (p25(xs), len(xs)) for (ss, k), xs in M.items() if ss == s and len(xs) >= 30 and k in KB and KB[k].get('dauerMin')}
        gem = {k: v for k, v in gem.items() if not nur_r12 or KB[k].get('reichweite') in ('r1', 'r2')}
        r = st.median([min(1.0, v[0] / KB[k]['dauerMin']) for k, v in gem.items()]) if gem else 1.0
        tafel[s] = {}
        for k, b in KB.items():
            dm = b.get('dauerMin')
            if not dm or b.get('eintragsart') == 'hilfe' or (nur_r12 and b.get('reichweite') not in ('r1', 'r2')): continue
            if k in gem: neu, n, art = min(dm, gem[k][0]), gem[k][1], 'gemessen'
            else: neu, n, art = dm * r, 0, 'verhaeltnis'
            if boden: neu = max(neu, dm / 2)
            neu = max(1, int(math.ceil(neu - 1e-9)))
            if neu < dm:
                tafel[s][k] = neu; zeilen.append({'methode': k, 'stufe': s, 'minuten': neu, 'fallzahl': n, 'katalogwert': dm, 'art': art})
        zeilen.append({'stufe': s, 'verhaeltnis_median': round(r, 3), 'gemessene_methoden': len(gem)})
    return tafel, zeilen
for name, stufen, r12, boden in (('D-K', ['elementar'], False, False), ('D-A', list(STUFE.values()), True, True)):
    tafel, zeilen = fassung(stufen, r12, boden)
    json.dump(tafel, open(f'{O}/{name}.json', 'w', encoding='utf8'), ensure_ascii=False)
    json.dump({'zweck': __doc__.split('\n')[0], 'regel': __doc__.split('\n')[1:3], 'lernablaeufe': nabl, 'zeilen': zeilen}, open(f'{O}/{name}-info.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(name, {s: len(v) for s, v in tafel.items()}, [z for z in zeilen if 'verhaeltnis_median' in z])
