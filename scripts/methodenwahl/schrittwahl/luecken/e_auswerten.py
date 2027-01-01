"""E neu, Lückenanalyse: Auswertung (luecken/PLAN.md). Nur Zählungen, Gruppennamen und Zahlen; keine Anfragen, keine Zuordnung je Fall.

  python e_auswerten.py <lauf-ordner> <quellen.jsonl> <spur.jsonl> <aus.json> [--doppelt=<urteile2.jsonl>] [--gruppen=<gruppen.json>]

lauf-ordner: eingaben.jsonl, auto.jsonl (Ursache 2 aus der Spur), urteile.jsonl (Opus je Beitrag).
gruppen.json: {"<Nennung>": "<Gruppe>"} für die Nennungen bei Ursache 3 und 4 (e_gruppen.py).
Obergrenze: Maß 1 an der Stichprobe (verwendete Einzelmethoden im Plan / alle verwendeten Einzelmethoden, gepoolt) und um wie
viele Punkte es höchstens stiege, wenn jede fehlende sichere Methode mit dieser Ursache im Plan stünde (ohne Rücksicht auf die
Zahl der Schritte; darum höchstens).
"""
import collections
import json
import os
import sys

arg = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
lauf, qp, sp, aus = arg[:4]
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
E = {d['fall']: d for d in zeilen(os.path.join(lauf, 'eingaben.jsonl'))}
A = zeilen(os.path.join(lauf, 'auto.jsonl'))
U = {d['fall']: d for d in zeilen(os.path.join(lauf, 'urteile.jsonl'))}
Q = {d['fall']: d for d in zeilen(qp)}
P = {d['fall']: d['plan'] for d in zeilen(sp) if d['v'] == 'aus'}
GR = json.load(open(opt['gruppen'], encoding='utf8')) if 'gruppen' in opt else {}

rows = []  # je fehlende sichere Methode: fall, gruppe, k, ursache, stand, spur-regel/teil, opus-Felder
for a in A:
    rows.append({'fall': a['fall'], 'anbieter': a['gruppe'], 'k': a['k'], 'ursache': 2, 'stand': a['stand'], 'quelle': 'spur',
                 'regel_spur': a.get('regel'), 'teil_spur': a.get('teil')})
ohne = 0
for f, e in E.items():
    u = {x['k']: x for x in U.get(f, {}).get('methoden', [])}
    for m in e['methoden']:
        x = u.get(m['k'])
        if not x:
            ohne += 1
            continue
        rows.append({'fall': f, 'anbieter': e['gruppe'], 'k': m['k'], 'ursache': x['ursache'], 'stand': m['stand'], 'quelle': 'opus',
                     'regel_spur': m.get('regel'), 'teil_spur': m.get('teil'), 'merkmal': x.get('merkmal') or '',
                     'unterscheidung': x.get('unterscheidung') or '', 'am_schritt': x.get('am_schritt') or '', 'teil': x.get('teil') or '',
                     'regel': x.get('regel') or ''})
n = len(rows)
pz = lambda c, m=None: {str(k): [v, round(100 * v / max(m or n, 1), 1)] for k, v in sorted(c.items(), key=lambda z: (-z[1], str(z[0])))}
ur = collections.Counter(r['ursache'] for r in rows)
erg = {'hinweis': 'E neu: 300 offene WLO-Trainingsbeiträge (139 Anbieter), App heute mit Schrittwerten M1; je sichere verwendete '
                  'Einzelmethode, die nicht im Plan steht, eine Hauptursache (2 wörtlich aus der Spur, sonst Opus mit Anfrage, gelesenen '
                  'Merkmalen, Merkmalsliste und Spur). Nur Zählungen. Rechnung: scripts/methodenwahl/schrittwahl/luecken/',
       'fehlende_methoden': n, 'ohne_urteil': ohne, 'ursache': pz(ur),
       'ursache_nach_stand': {s: dict(collections.Counter(r['ursache'] for r in rows if r['stand'] == s)) for s in sorted({r['stand'] for r in rows})}}
s67 = [r for r in rows if r['ursache'] in (6, 7)]
erg['ursache_6_7'] = {str(u): {'am_schritt': dict(collections.Counter(r['am_schritt'] for r in s67 if r['ursache'] == u)),
                               'teil': dict(collections.Counter(r['teil'] for r in s67 if r['ursache'] == u)),
                               'regel_opus': dict(collections.Counter(r['regel'] for r in s67 if r['ursache'] == u and r['teil'] == 'regel').most_common()),
                               'stand_spur': dict(collections.Counter(r['stand'] for r in s67 if r['ursache'] == u)),
                               'regel_spur': dict(collections.Counter(r['regel_spur'] or r['teil_spur'] for r in s67 if r['ursache'] == u).most_common(15)),
                               'teil_spur_ueberstimmt': dict(collections.Counter(r['teil_spur'] for r in s67 if r['ursache'] == u and r['stand'] == 'frei_ueberstimmt'))}
                     for u in (6, 7)}
# Sperren aus der Spur über alle fehlenden Methoden (einzeln gezählt)
sp_einzeln = collections.Counter(g for r in rows if r['stand'] == 'gesperrt' for g in (r['regel_spur'] or '').split('+') if g)
erg['sperren_spur_einzeln'] = dict(sp_einzeln.most_common())
# Nennungen bei 3, 4 (und 5: welches Merkmal falsch/nicht gelesen)
def gruppen(u, schluessel):
    je = collections.defaultdict(lambda: {'nennungen': 0, 'methoden': set(), 'anbieter': set()})
    for r in rows:
        if r['ursache'] not in u:
            continue
        g = schluessel(r)
        je[g]['nennungen'] += 1
        je[g]['methoden'].add(r['k'])
        je[g]['anbieter'].add(r['anbieter'])
    out = [{'gruppe': g, 'nennungen': v['nennungen'], 'methoden': len(v['methoden']), 'anbieter': len(v['anbieter']),
            'zaehlt': v['nennungen'] >= 5 and len(v['anbieter']) >= 3, 'methoden_beispiele': sorted(v['methoden'])[:6]}
           for g, v in je.items()]
    return sorted(out, key=lambda x: (-x['nennungen'], x['gruppe']))
nenn = lambda r: (r['merkmal'] + (' | ' + r['unterscheidung'] if r['unterscheidung'] else '')).strip()
erg['luecken_3'] = gruppen({3}, lambda r: GR.get(nenn(r), 'ohne Gruppe' if GR else nenn(r)))
erg['zu_grob_4'] = gruppen({4}, lambda r: GR.get(nenn(r), 'ohne Gruppe' if GR else nenn(r)))
erg['luecken_3_und_4'] = gruppen({3, 4}, lambda r: GR.get(nenn(r), 'ohne Gruppe' if GR else nenn(r)))
erg['nicht_gelesen_5_feld'] = gruppen({5}, lambda r: r['merkmal'].split('=')[0].strip())
erg['methoden_je_ursache'] = {str(u): dict(collections.Counter(r['k'] for r in rows if r['ursache'] == u).most_common(10)) for u in sorted(ur)}
# Obergrenze Maß 1
einzel = sum(len(Q[f]['verwendet']) for f in Q)
im_plan = sum(sum(1 for k in Q[f]['verwendet'] if k in P.get(f, [])) for f in Q)
m1 = 100 * im_plan / einzel
ob = {}
for name, us in (('3+4', {3, 4}), ('5', {5}), ('6', {6}), ('7', {7}), ('2', {2})):
    dazu = sum(1 for r in rows if r['ursache'] in us)
    ob[name] = {'methoden': dazu, 'mass1_hoechstens': round(100 * (im_plan + dazu) / einzel, 1), 'punkte_hoechstens': round(100 * dazu / einzel, 1)}
erg['mass1_stichprobe'] = {'verwendete_einzelmethoden': einzel, 'im_plan': im_plan, 'mass1': round(m1, 1),
                           'hinweis': 'alle verwendeten Einzelmethoden der 300 Beiträge; gezählt werden nur die sicheren'}
erg['obergrenze'] = ob
if 'doppelt' in opt:
    D2 = {d['fall']: {x['k']: x['ursache'] for x in d['methoden']} for d in zeilen(opt['doppelt'])}
    paare = [(U[f]['methoden'], D2[f]) for f in D2 if f in U]
    a, b = [], []
    for m1l, m2 in paare:
        for x in m1l:
            if x['k'] in m2:
                a.append(x['ursache'])
                b.append(m2[x['k']])
    kat = sorted(set(a) | set(b))
    po = sum(x == y for x, y in zip(a, b)) / len(a)
    pe = sum((a.count(k) / len(a)) * (b.count(k) / len(b)) for k in kat)
    erg['doppelt'] = {'beitraege': len(paare), 'methoden': len(a), 'uebereinstimmung': round(100 * po, 1), 'kappa': round((po - pe) / (1 - pe), 3),
                      'kreuz': {f'{x}-{y}': c for (x, y), c in sorted(collections.Counter(zip(a, b)).items())}}
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps({k: erg[k] for k in ('fehlende_methoden', 'ohne_urteil', 'ursache', 'mass1_stichprobe', 'obergrenze')}, ensure_ascii=False))
