"""Auftrag 7: beobachtete Phasenminuten je Katalogmethode an den 27.826 Trainingsabläufen. Nur Phasen, in denen die alte Zuordnung die Methode
nennt UND die Nachbewertung (29./30.12.) sie mit „passt gut“ urteilt. Getrennt: allein in der Phase / mit anderen verwendeten Methoden;
dazu die Summe aller solchen Phasen je Ablauf. Mindestdauer des Katalogs daneben, Anteil der Phasen darunter. Nur ab 30 Fällen.
  python minuten_methode.py <daten> <phasen-train.parquet> <bausteine-ordner> <aus.json>"""
import collections, glob, json, sys
import pyarrow.parquet as pq
D, PQ, BS, OUT = sys.argv[1:]
STUFE = {'B1': 'elementar', 'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
KB = {b['kennung']: b for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(BS + '/*.json'))}
t = pq.read_table(PQ, columns=['plan', 'nr', 'minuten']).to_pydict()
MI = {('u-' + p, int(n)): (None if m is None or m != m else float(m)) for p, n, m in zip(t['plan'], t['nr'], t['minuten'])}; del t
U = {}
for l in open(D + '/urteile.jsonl', encoding='utf8'):
    d = json.loads(l); U[d['fall']] = {p['nr']: {k: int(v) for k, v in (p.get('u') or {}).items()} for p in d['phasen']}
M = collections.defaultdict(lambda: collections.defaultdict(list))
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l); s = STUFE[d['fall'].split('-')[1]]; summe = collections.defaultdict(float)
    for p in d['phasen']:
        v = p['verwendet'] or []; u = U.get(d['fall'], {}).get(p['nr'], {}); m = MI.get((d['fall'], p['nr']))
        if m is None: continue
        for x in v:
            if u.get(x) != 2: continue
            art = 'allein' if len(v) == 1 else 'mit_anderen'
            for k in ('alle', art, 'alle|' + s, art + '|' + s): M[x][k].append(m)
            summe[x] += m
    for x, m in summe.items(): M[x]['summe_ablauf'].append(m); M[x]['summe_ablauf|' + s].append(m)
def q(xs, p): xs = sorted(xs); return xs[min(len(xs) - 1, int(p * len(xs)))]
def e(xs, dm):
    if len(xs) < 30: return None
    o = {'anzahl': len(xs), 'median': q(xs, .5), 'p10': q(xs, .1), 'p25': q(xs, .25)}
    if dm: o['unter_mindestdauer_prozent'] = round(100 * sum(m < dm for m in xs) / len(xs), 1)
    return o
out = {}
for x, g in sorted(M.items()):
    dm = KB.get(x, {}).get('dauerMin')
    if len(g['alle']) < 30: continue
    o = {'mindestdauer_katalog': dm, 'reichweite': KB.get(x, {}).get('reichweite')}
    for k in ('alle', 'allein', 'mit_anderen', 'summe_ablauf'): o[k] = e(g[k], dm)
    o['je_stufe'] = {s: {k: e(g[k + '|' + s], dm) for k in ('alle', 'allein', 'mit_anderen', 'summe_ablauf') if len(g[k + '|' + s]) >= 30} for s in STUFE.values() if len(g['alle|' + s]) >= 30}
    out[x] = o
json.dump({'zweck': __doc__.split('\n')[0], 'erklaerung': __doc__.split('\n')[1:4], 'methoden': out}, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
n = len(out); hi = [(x, o['mindestdauer_katalog'], o['allein']['median'] if o['allein'] else None, o['alle']['unter_mindestdauer_prozent'] if o['alle'] and 'unter_mindestdauer_prozent' in o['alle'] else None, o['alle']['anzahl']) for x, o in out.items()]
print(n, 'Methoden ab 30 Phasen;', sum(1 for h in hi if h[3] is not None and h[3] >= 50), 'mit mindestens der Hälfte der Phasen unter der Mindestdauer')
for h in sorted(hi, key=lambda h: -h[4])[:40]: print(h)
