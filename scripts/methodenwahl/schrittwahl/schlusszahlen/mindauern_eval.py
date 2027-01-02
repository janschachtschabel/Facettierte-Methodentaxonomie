"""7.5: Mindestdauern je Stufe (D-K, D-A) gegen heute, gesamt und je Stufe. WLO-Training: Maß 1, passt gut (über Anbieter);
Trainingsabläufe bzw. zurückgehaltene Abläufe: Maß 4, 4s, passt gut (über Abläufe); dazu stummer Impuls und leere Schritte.
passt gut nur über vorhandene Urteile. Gepaart, 2.000 Ziehungen, Seed 42.
  python eval75.py <daten> <heute-wlo> <heute-abl> <ordner> <praefix-abl> <aus.json> fassung…"""
import collections, json, sys, numpy as np
D, HW, HA, O, PA, AUS, *FASS = sys.argv[1:]
exec(open(__file__.replace('eval75.py', '../za/eval4b.py'), encoding='utf8').read().split('def rollen')[0].split('D, Z, AUS = sys.argv[1:]')[1])
L = lambda p: {d['fall']: d for d in map(json.loads, open(p, encoding='utf8'))}
def vgl(V, B, arten, gruppe, fs):
    g, gi = np.unique([B[f]['gruppe'] if gruppe else f for f in fs], return_inverse=True)
    rng = np.random.default_rng(42); ZI = [np.bincount(rng.integers(0, len(g), len(g)), minlength=len(g)) for _ in range(2000)]
    o = {'faelle': len(fs), 'plan_gleich': round(100 * np.mean([V[f]['plan'] == B[f]['plan'] for f in fs]), 1)}
    for a in arten:
        S = lambda R, j: np.bincount(gi, weights=np.array([zaehl(R[f], f, a)[j] for f in fs], float), minlength=len(g))
        zv, nv, zb, nb = S(V, 0), S(V, 1), S(B, 0), S(B, 1)
        if nb.sum() == 0 or nv.sum() == 0: continue
        d = [100 * ((c @ zv) / (c @ nv) - (c @ zb) / (c @ nb)) for c in ZI if c @ nv > 0 and c @ nb > 0]
        o[a] = [round(100 * (zv.sum() / nv.sum() - zb.sum() / nb.sum()), 2), round(float(np.percentile(d, 2.5)), 2), round(float(np.percentile(d, 97.5)), 2)]
    return o
ST = {}
for i in range(5):
    for l in open(f'{D}/einfluss/falten-a2/faelle-{i}.jsonl', encoding='utf8'):
        c = json.loads(l); ST[c['fall']] = (c['m'].get('bildungsstufe') or ['ohne-angabe'])[0]
STUFE = {'B1': 'elementar', 'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
stufe = lambda f: STUFE.get(f.split('-')[1]) if f.startswith('u-') else ST.get(f, 'ohne-angabe')
out = {'zweck': __doc__.split('\n')[0]}
for fa in FASS:
    out[fa] = {}
    for satz, hp, vp, arten, gr in (('wlo', HW, f'{O}/wlo-{fa}.jsonl', ('mass1', 'passt_gut', 'stummer_impuls', 'leere_schritte'), True),
                                    ('ablaeufe', HA, f'{O}/{PA}-{fa}.jsonl', ('mass4', 'mass4s', 'passt_gut', 'stummer_impuls', 'leere_schritte'), False)):
        try: V = L(vp)
        except FileNotFoundError: continue
        H = L(hp); fs = sorted(set(V) & set(H)); o = {'gesamt': vgl(V, H, arten, gr, fs), 'je_stufe': {}}
        for s in sorted({stufe(f) for f in fs}):
            sub = [f for f in fs if stufe(f) == s]
            if len(sub) >= 30: o['je_stufe'][s] = vgl(V, H, arten, gr, sub)
        out[fa][satz] = o
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for fa in FASS:
    for satz, o in out[fa].items():
        print(fa, satz, 'gesamt', o['gesamt'])
        for s, x in o['je_stufe'].items(): print('   ', s, x)
