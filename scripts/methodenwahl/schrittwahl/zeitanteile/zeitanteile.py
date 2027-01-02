"""Zeitanteile je Kette und Schritt aus den Phasenminuten der Trainingsabläufe (Auftrag 4a). Nur Zählungen.

  python zeitanteile.py <phasen-train.parquet> <faelle.jsonl> <texte.jsonl> <ketten.json> <aus.json> [--ohne=<liste.json>] [--falten=…]

Fälle: Trainingsabläufe (faelle.jsonl, ohne zurückgehaltene und Testfälle), bei denen jede Phase Minuten hat; --ohne lässt Fälle aus
(für 4b: die 3.000 Messabläufe). Kette = Kette des Ablaufs (m.kette). Phase → Schritt über die Lernfunktion der Phase wie beim
Lernen der Schrittwerte (Lernfunktion der Phase unter den Funktionen des Schritts). Passt sie zu genau einem Schritt: dieser; zu
mehreren: der, dessen Lage in der Kette der Lage der Phase im Ablauf am nächsten ist (gezählt als „mehrere“); zu keinem oder ohne
Lernfunktion: keinem (gezählt). Anteil je Schritt = Minuten der ihm zugeordneten Phasen / Minuten der Stunde (anteil_stunde) und
/ zugeordnete Minuten (anteil_zugeordnet, vergleichbar mit zeitanteil, der je Kette auf 100 normiert ist). Stundenlänge aus „Dauer“.
"""
import collections, json, re, sys
import numpy as np, pyarrow.parquet as pq
arg = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = dict((a[2:].split('=', 1) + [''])[:2] for a in sys.argv[1:] if a.startswith('--'))
PQ, FA, TX, KE, AUS = arg
FS = {'orientierung': 12, 'erwerb': 30, 'verstehen': 30, 'problemloesen': 30, 'anwendung': 25, 'konsolidierung': 18, 'metakognition': 8, 'diagnose': 8}
ket = json.load(open(KE, encoding='utf8')); ket = ket['ketten'] if isinstance(ket, dict) else ket
K = {k['id']: k['schritte'] for k in ket}
def heute(kid):
    w = [s.get('zeitanteil') or FS.get(s['funktion'][0], 15) for s in K[kid]]; t = sum(w)
    return [100 * x / t for x in w]
ohne = set(json.load(open(opt['ohne']))) if opt.get('ohne') else set()
t = pq.read_table(PQ, columns=['plan', 'nr', 'minuten']).to_pandas()
MIN = collections.defaultdict(dict)
for p, n, m in zip(t['plan'], t['nr'], t['minuten']): MIN['u-' + p][int(n)] = None if m != m else float(m)
dauer = {}
for z in open(TX, encoding='utf8'):
    d = json.loads(z); x = re.search(r'Dauer: (\d+) min', d['kopf']); dauer[d['fall']] = int(x.group(1)) if x else None
band = lambda m: None if m is None else ('bis 50' if m <= 50 else '51 bis 75' if m <= 75 else 'über 75')
Z = collections.Counter(); R = []  # je Fall: kette, band, dauer, minuten je Schritt, summe, zugeordnet
for z in open(FA, encoding='utf8'):
    d = json.loads(z); f = d['fall']
    if f in ohne: continue
    Z['faelle'] += 1
    kid = (d['m'].get('kette') or [None])[0]; ph = d['phasen']; mi = MIN.get(f, {})
    if kid not in K: Z['ohne_kette'] += 1; continue
    if not ph or any(mi.get(p['nr']) is None for p in ph): Z['phasen_ohne_minuten'] += 1; continue
    st = K[kid]; n = len(st); proS = [0.0] * n; summe = 0.0
    for i, p in enumerate(ph):
        m = mi[p['nr']]; summe += m; Z['phasen'] += 1; Z['phasenminuten'] += m
        kand = [j for j, s in enumerate(st) if p.get('funktion') in s['funktion']]
        if not kand: Z['phase_keinem_schritt'] += 1; Z['minuten_keinem_schritt'] += m; continue
        if len(kand) > 1:
            Z['phase_mehreren_schritten'] += 1; Z['minuten_mehreren_schritten'] += m
            lage = (i + 0.5) / len(ph); kand = [min(kand, key=lambda j: abs((j + 0.5) / n - lage))]
        else: Z['phase_einem_schritt'] += 1
        proS[kand[0]] += m
    if summe <= 0: Z['summe_null'] += 1; continue
    R.append((kid, band(dauer.get(f)), dauer.get(f), proS, summe, sum(proS))); Z['gezaehlt'] += 1
q = lambda x: {'median': round(float(np.median(x)), 1), 'p25': round(float(np.percentile(x, 25)), 1), 'p75': round(float(np.percentile(x, 75)), 1)} if len(x) else None
def tab(rows):
    out = {}
    for kid in K:
        rr = [r for r in rows if r[0] == kid]
        if not rr: continue
        h = heute(kid); sch = []
        for j, s in enumerate(K[kid]):
            a_st = [100 * r[3][j] / r[4] for r in rr]; a_zu = [100 * r[3][j] / r[5] for r in rr if r[5] > 0]; mi = [r[3][j] for r in rr]
            sch.append({'schritt': s['id'], 'funktion': s['funktion'], 'rolle': s.get('rolle'), 'zeitanteil_heute': s.get('zeitanteil'), 'heute_normiert': round(h[j], 1),
                        'anteil_stunde': q(a_st), 'anteil_zugeordnet': q(a_zu), 'minuten': q(mi), 'ohne_phase': sum(1 for x in mi if x == 0)})
        out[kid] = {'faelle': len(rr), 'nicht_zugeordnet_anteil_median': round(float(np.median([100 * (r[4] - r[5]) / r[4] for r in rr])), 1), 'schritte': sch}
    return out
def erster(rows):
    out = {}
    for kid in K:
        rr = [r for r in rows if r[0] == kid]
        if not rr: continue
        s = K[kid][0]
        out[kid] = {'faelle': len(rr), 'schritt': s['id'], 'heute_normiert': round(heute(kid)[0], 1), 'minuten_bei_45_heute_etwa': round(45 * heute(kid)[0] / 100, 1),
                    'anteil_stunde': q([100 * r[3][0] / r[4] for r in rr]), 'anteil_zugeordnet': q([100 * r[3][0] / r[5] for r in rr if r[5] > 0]), 'minuten': q([r[3][0] for r in rr]),
                    'dauer': q([r[2] for r in rr])}
    return out
r4050 = [r for r in R if r[2] is not None and 40 <= r[2] <= 50]
erg = {'zaehlung': dict(Z), 'alle': tab(R), 'nach_stundenlaenge': {b: tab([r for r in R if r[1] == b]) for b in ('bis 50', '51 bis 75', 'über 75')},
       'faelle_je_stundenlaenge': dict(collections.Counter(r[1] for r in R)),
       'erster_schritt_40_bis_50_minuten': {'faelle': len(r4050), 'dauer_verteilung': dict(sorted(collections.Counter(r[2] for r in r4050).items())), 'je_kette': erster(r4050)}}
# Anteile oder feste Minuten: je Kette und Schritt (ab 30 Fällen in jedem Band) Streuung der Mediane über die drei Bänder,
# relativ zum Mittel (max/min − 1), für Anteil und Minuten.
st_a, st_m = [], []
for kid in K:
    bb = [erg['nach_stundenlaenge'][b].get(kid) for b in ('bis 50', '51 bis 75', 'über 75')]
    if not all(bb) or min(x['faelle'] for x in bb) < 30: continue
    for j in range(len(K[kid])):
        a = [x['schritte'][j]['anteil_zugeordnet']['median'] for x in bb]; m = [x['schritte'][j]['minuten']['median'] for x in bb]
        if min(a) > 0 and min(m) > 0: st_a.append(max(a) / min(a) - 1); st_m.append(max(m) / min(m) - 1)
erg['anteile_oder_minuten'] = {'schritte': len(st_a), 'anteil_max_durch_min_minus_1_median': round(float(np.median(st_a)), 2) if st_a else None,
                               'minuten_max_durch_min_minus_1_median': round(float(np.median(st_m)), 2) if st_m else None,
                               'hinweis': 'kleiner = über die Stundenlängen stabiler; je Schritt Mediane der drei Bänder, nur Ketten mit mindestens 30 Fällen je Band und Schritten mit Median > 0 in allen Bändern'}
json.dump(erg, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps({'e4050': {k: (v['faelle'], v['anteil_stunde']['median'], v['minuten']) for k, v in erg['erster_schritt_40_bis_50_minuten']['je_kette'].items()}, 'zaehlung': erg['zaehlung'], 'baender': erg['faelle_je_stundenlaenge'], 'anteile_oder_minuten': erg['anteile_oder_minuten']}, ensure_ascii=False))
