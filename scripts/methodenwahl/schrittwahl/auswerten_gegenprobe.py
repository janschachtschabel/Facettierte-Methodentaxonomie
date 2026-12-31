"""Gegenprobe zur Spezialregel: Anteil „passt gut“ der neu gewählten spezialisierten Methoden ohne Urteil gegen die übrigen
Methoden ohne Urteil derselben Pläne (Stufe ×1,5 + „spezialisiert“ aus), 2.000 Ziehungen nach Anbieter bzw. Fall.

  python auswerten_gegenprobe.py <rollen.json> <urteile.jsonl> <aus.json>
Nur Zahlen; Fehlgriffe als Kennung und Fach mit Anzahl.
"""
import collections, glob, json, os, sys
import numpy as np

rollen, ur, aus = sys.argv[1:]
R = json.load(open(rollen, encoding='utf8'))
U = {}
for z in open(ur, encoding='utf8'):
    d = json.loads(z); u = {}
    for p in d['phasen']:
        for k, x in p['u'].items(): u[k] = max(u.get(k, 0), int(x))
    U[d['fall']] = u
fach = {}
for f in glob.glob(os.path.join(os.path.dirname(rollen), '..', 'eingaben-*.jsonl')):
    for z in open(f, encoding='utf8'):
        d = json.loads(z)
        if d['fall'] in R:
            fach[d['fall']] = next((t.split(':', 1)[1].strip() for t in d['kopf'].split('; ') if t.startswith('Fach:')), '?')
out = {'faelle_beurteilt': len([f for f in R if f in U]), 'faelle': len(R)}
rng = np.random.default_rng(1)
for satz in ('wlo', 'zurueck', 'beide'):
    F = [f for f in R if f in U and (satz == 'beide' or R[f]['satz'] == satz)]
    gr = collections.defaultdict(list)
    for f in F: gr[R[f]['gruppe'] if R[f]['satz'] == 'wlo' else f].append(f)
    gl = list(gr.values())
    def anteil(fs, rolle, wert=2):
        z = n = 0
        for f in fs:
            for k, r in R[f]['r'].items():
                if r == rolle and k in U[f]: n += 1; z += U[f][k] == wert
        return z, n
    e = {}
    for rolle in ('spez_neu', 'spez_alt', 'rest', 'anker'):
        z, n = anteil(F, rolle); z0, _ = anteil(F, rolle, 0)
        e[rolle] = {'methoden': n, 'passt_gut': round(100 * z / n, 1) if n else None, 'passt_nicht': round(100 * z0 / n, 1) if n else None}
    bs = []
    for _ in range(2000):
        fs = [f for j in rng.integers(0, len(gl), len(gl)) for f in gl[j]]
        a, na = anteil(fs, 'spez_neu'); b, nb = anteil(fs, 'rest')
        if na and nb: bs.append(100 * (a / na - b / nb))
    e['spez_neu_minus_rest'] = [round(e['spez_neu']['passt_gut'] - e['rest']['passt_gut'], 1), round(float(np.percentile(bs, 2.5)), 1), round(float(np.percentile(bs, 97.5)), 1)]
    # Anker: gleiches Urteil wie im Hauptlauf
    g = t = 0
    for f in F:
        for k, alt in R[f]['alt'].items():
            if k in U[f]: t += 1; g += U[f][k] == alt
    e['anker_gleich'] = round(100 * g / t, 1) if t else None
    out[satz] = e
fg = collections.Counter(); fb = collections.Counter(); fs = collections.Counter()
for f in R:
    if f not in U: continue
    for k, r in R[f]['r'].items():
        if r == 'spez_neu' and k in U[f]:
            fs[k] += 1
            if U[f][k] == 0: fg[k] += 1; fb[(k, fach.get(f, '?'))] += 1
out['fehlgriffe_methode'] = [[k, n, fs[k]] for k, n in fg.most_common(15)]
out['fehlgriffe_methode_fach'] = [[k, fa, n] for (k, fa), n in fb.most_common(15)]
json.dump(out, open(aus, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
