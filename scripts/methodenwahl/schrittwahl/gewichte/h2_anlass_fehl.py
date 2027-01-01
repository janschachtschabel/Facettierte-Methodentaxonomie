"""H2: Welche Anlässe verursachen neue Fehlbesetzungen der allgemeinen anlass-Regel, und trennt ein allgemeines Merkmal gute von
schlechten? Vergleich zweier Läufe (messen.mts), Urteile blind (0/1/2 je Methode und Beitrag).

  python h2_anlass_fehl.py <katalog-wurzel> <falten-ordner> <alt.jsonl> <neu.jsonl> <urteile1,urteile2,...> <aus.json>

Neu im Plan = Methode im neuen Plan, nicht im alten. Je Anlass der Methode (data/bausteine/<id>.json, Feld anlass; ohne Anlass:
„(kein Anlass)“): Zahl, beurteilt, passt gut (2), passt nicht (0). Dazu für neue Methoden mit Anlass: passt gut je nachdem, ob
ein Kernwert der Methode (elementmerkmale, ohne Zeichen) in arbeitsgegenstand, darstellungsform, produktart, material mit dem
Merkmal der Anfrage übereinstimmt. Ausgabe nur Zählungen.
"""
import collections
import glob
import json
import os
import sys

wurzel, falten, alt_p, neu_p, urt, aus = sys.argv[1:7]
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
ANLASS = {}
for p in glob.glob(os.path.join(wurzel, 'data', 'bausteine', '*.json')):
    b = json.load(open(p, encoding='utf8'))
    ANLASS[b.get('kennung') or os.path.basename(p)[:-5]] = b.get('anlass') or []
EM = json.load(open(os.path.join(wurzel, 'data', 'elementmerkmale.json'), encoding='utf8'))['elemente']
ANF = {}
for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
    for d in zeilen(p):
        ANF[d['fall']] = {**(d.get('m') or {}), **(d.get('merkmale') or {})}
U = collections.defaultdict(dict)
for p in urt.split(','):
    for d in zeilen(p):
        U[d['fall']].update({k: int(v) for k, v in d['phasen'][0]['u'].items()})
A = {d['fall']: d for d in zeilen(alt_p)}
N = {d['fall']: d for d in zeilen(neu_p)}
je = collections.defaultdict(lambda: collections.Counter())
weg = collections.Counter()
FELDER = ('arbeitsgegenstand', 'darstellungsform', 'produktart', 'material')
trenn = {f: collections.defaultdict(collections.Counter) for f in FELDER}
for f, n in N.items():
    a = A.get(f)
    if not a:
        continue
    u = U.get(f, {})
    for k in set(n['plan']) - set(a['plan']):
        an = ANLASS.get(k) or ['(kein Anlass)']
        for s in an:
            z = je[s]
            z['neu'] += 1
            if k in u:
                z['beurteilt'] += 1
                z['passt_gut'] += u[k] == 2
                z['passt_nicht'] += u[k] == 0
        if ANLASS.get(k) and k in u:
            e = EM.get('methode:' + k) or {}
            for fe in FELDER:
                kern = {w for w in e.get(fe) or [] if not w.startswith(('+', '-'))}
                v = ANF.get(f, {}).get(fe) or []
                v = set(v if isinstance(v, list) else [v]) - {'keine-angabe'}
                key = 'ohne_angabe' if not v else ('passt' if kern & v else 'passt_nicht')
                trenn[fe][key]['n'] += 1
                trenn[fe][key]['gut'] += u[k] == 2
    for k in set(a['plan']) - set(n['plan']):
        if k in u:
            weg['beurteilt'] += 1
            weg['passt_gut'] += u[k] == 2
out = {'hinweis': 'H2: neue Methoden im Plan je Anlass (allgemeine Regel gegen ohne), Urteile blind, nur Zählungen. trennung: neue '
                  'Methoden mit Anlass, passt gut je nachdem, ob ein Kernwert der Methode zum Merkmal der Anfrage passt.',
       'je_anlass': dict(sorted(((k, dict(v)) for k, v in je.items()), key=lambda x: -x[1]['neu'])),
       'verdraengt': dict(weg),
       'trennung': {fe: {k: dict(v) for k, v in t.items()} for fe, t in trenn.items()}}
json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
for k, v in list(out['je_anlass'].items())[:20]:
    print(k, v)
print('verdraengt', dict(weg))
for fe, t in out['trennung'].items():
    print(fe, {k: (v['n'], round(100 * v['gut'] / v['n'], 1)) for k, v in t.items()})
