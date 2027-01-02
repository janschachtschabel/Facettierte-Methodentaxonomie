"""Auftrag 4b: Zeitanteile je Kette und Schritt aus den Phasenminuten (ohne die Messabläufe). Nur Anteile, keine Texte.
  python anteile_4b.py <phasen-train.parquet> <faelle.jsonl> <texte.jsonl> <ketten.json> <ohne.json> <aus-präfix>
Abläufe mit 30 bis 120 Minuten Dauer, jede Phase mit Minuten; Zuordnung Phase → Schritt wie zeitanteile.py. Anteil eines Schritts
= Minuten des Schritts / zugeordnete Minuten, nur über Abläufe, in denen der Schritt vorkommt (Minuten > 0), Median ab 30 solchen
Abläufen, sonst heutiger Wert (heute je Kette auf 100 normiert). Fassung i: diese Werte; ii: Mittel aus heute und i; beide je
Kette auf 100 normiert. Schreibt <präfix>-i.json, <präfix>-ii.json ({kette: {schritt: anteil}}) und <präfix>-info.json."""
import collections, json, re, sys
import numpy as np, pyarrow.parquet as pq
PQ, FA, TX, KE, OHNE, AUS = sys.argv[1:]
FS = {'orientierung': 12, 'erwerb': 30, 'verstehen': 30, 'problemloesen': 30, 'anwendung': 25, 'konsolidierung': 18, 'metakognition': 8, 'diagnose': 8}
ket = json.load(open(KE, encoding='utf8')); ket = ket['ketten'] if isinstance(ket, dict) else ket
K = {k['id']: k['schritte'] for k in ket}
def heute(kid):
    w = [s.get('zeitanteil') or FS.get(s['funktion'][0], 15) for s in K[kid]]; t = sum(w); return [100 * x / t for x in w]
ohne = set(json.load(open(OHNE)))
t = pq.read_table(PQ, columns=['plan', 'nr', 'minuten']).to_pandas()
MIN = collections.defaultdict(dict)
for p, n, m in zip(t['plan'], t['nr'], t['minuten']): MIN['u-' + p][int(n)] = None if m != m else float(m)
dauer = {}
for z in open(TX, encoding='utf8'):
    d = json.loads(z); x = re.search(r'Dauer: (\d+) min', d['kopf']); dauer[d['fall']] = int(x.group(1)) if x else None
A = collections.defaultdict(list); Z = collections.Counter()
for z in open(FA, encoding='utf8'):
    d = json.loads(z); f = d['fall']
    if f in ohne: Z['ohne_messablaeufe'] += 1; continue
    du = dauer.get(f)
    if du is None or not 30 <= du <= 120: Z['dauer_ausserhalb'] += 1; continue
    kid = (d['m'].get('kette') or [None])[0]; ph = d['phasen']; mi = MIN.get(f, {})
    if kid not in K or not ph or any(mi.get(p['nr']) is None for p in ph): Z['phasen_ohne_minuten'] += 1; continue
    st = K[kid]; n = len(st); proS = [0.0] * n
    for i, p in enumerate(ph):
        kand = [j for j, s in enumerate(st) if p.get('funktion') in s['funktion']]
        if not kand: continue
        if len(kand) > 1: lage = (i + 0.5) / len(ph); kand = [min(kand, key=lambda j: abs((j + 0.5) / n - lage))]
        proS[kand[0]] += mi[p['nr']]
    s = sum(proS)
    if s <= 0: continue
    Z['gezaehlt'] += 1
    for j in range(n):
        if proS[j] > 0: A[(kid, j)].append(100 * proS[j] / s)
fi, fii, info = {}, {}, {}
for kid, st in K.items():
    h = heute(kid); med = []; quelle = []
    for j in range(len(st)):
        x = A.get((kid, j), [])
        if len(x) >= 30: med.append(float(np.median(x))); quelle.append(len(x))
        else: med.append(h[j]); quelle.append(-len(x))
    norm = lambda v: [100 * a / sum(v) for a in v]
    i_ = norm(med); ii = norm([(a + b) / 2 for a, b in zip(h, i_)])
    fi[kid] = {s['id']: round(a, 2) for s, a in zip(st, i_)}; fii[kid] = {s['id']: round(a, 2) for s, a in zip(st, ii)}
    info[kid] = [{'schritt': s['id'], 'heute': round(h[j], 1), 'i': round(i_[j], 1), 'ii': round(ii[j], 1), 'faelle_mit_schritt': abs(quelle[j]), 'aus_praxis': quelle[j] >= 30} for j, s in enumerate(st)]
json.dump(fi, open(AUS + '-i.json', 'w')); json.dump(fii, open(AUS + '-ii.json', 'w'))
json.dump({'zaehlung': dict(Z), 'ketten': info}, open(AUS + '-info.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(dict(Z)), sum(1 for v in info.values() for s in v if s['aus_praxis']), 'von', sum(len(v) for v in info.values()), 'Schritten aus der Praxis')
