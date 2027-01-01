"""E: Was hat der Opus-Plan an WLO, das die App nicht hat? (300 L3-Fälle, WLO-Hälfte; nur Diagnose, nicht zum Lernen)

  python l7_opus_treffer.py <l3-faelle.jsonl> <quellen.jsonl> <planer.jsonl> <plaene.jsonl> <falten-a2> <methodenmerkmale.json> <aus.json>
plaene.jsonl: App-Pläne der L3-Fälle mit den Varianten „aus“ und „T2“ (messen.mts, FMT_MESS_SCHRITTE=1).
Maß 1 je Plan: Anteil der verwendeten Einzelmethoden des Beitrags, die im Plan stehen. Gezählt werden die Treffer, die Opus hat
und weder „aus“ noch T2: je Methode, je Rolle des Schritts, und ob die Anfrage den Hinweis enthält:
  wörtlich: Name, ein Alternativname oder die Kennung (mit Leerzeichen) steht in der Anfrage (ohne Groß-/Kleinschreibung);
  Stichwort: nur das erste Wort des Namens oder eines Alternativnamens (ab fünf Buchstaben) steht in der Anfrage;
  Merkmal: eines der übergebenen Stundenmerkmale material, sozialform, arbeitsgegenstand, darstellungsform setzt die Methode
  in data/methodenwerte.json unter die besten 10 % aller Methoden (Zeilengewicht über die Methodenmerkmale), die App wählt sie
  am Schritt aber nicht.
Schreibt nur Zählungen.
"""
import collections
import glob
import json
import os
import re
import sys

fp, qp, pp, plp, falten, mmp, aus = sys.argv[1:8]
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
B = {}
for p in glob.glob(os.path.join(REPO, 'data', 'bausteine', '*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        B[b['kennung']] = b
gross = {k for k, b in B.items() if b.get('reichweite') in ('r3', 'r4')}
MW = json.load(open(os.path.join(REPO, 'data', 'methodenwerte.json'), encoding='utf8'))['gewichte']
MM = json.load(open(mmp, encoding='utf8'))
FELDER = ('material', 'sozialform', 'arbeitsgegenstand', 'darstellungsform')

WLO = {}
for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
    for d in zeilen(p):
        WLO[d['fall']] = d
F = {d['fall']: d for d in zeilen(fp) if d['satz'] == 'wlo'}
Q = {d['fall']: {s['nr']: s['rolle'] for s in d['schritte']} for d in zeilen(qp)}
OP = {d['fall']: {x['nr']: x['k'] for x in d['schritte']} for d in zeilen(pp)}
APP = collections.defaultdict(dict)
for d in zeilen(plp):
    APP[d['fall']][d['v']] = d

klein = lambda t: re.sub(r'\s+', ' ', t.lower())


def anfrage(kopf):
    return klein(kopf.split('Anfrage:', 1)[1] if 'Anfrage:' in kopf else kopf)


def wort(t):
    w = re.findall(r'[a-zäöüß]{5,}', t.lower())
    return w[0] if w else None


rangcache = {}


def oben(zeile, k):
    """Liegt k unter den besten 10 % aller Methoden für diese Zeile von methodenwerte.json?"""
    if zeile not in MW:
        return False
    if zeile not in rangcache:
        g = MW[zeile]
        w = {m: sum(g.get(f, 0.0) for f in v['m']) for m, v in MM.items()}
        s = sorted(w, key=lambda m: -w[m])
        rangcache[zeile] = set(s[:max(1, len(s) // 10)])
    return k in rangcache[zeile]


z = collections.Counter()
nach_methode, nach_rolle, nach_art = collections.Counter(), collections.Counter(), collections.Counter()
merkmal_felder = collections.Counter()
m1 = {'opus': [], 'aus': [], 'T2': []}
basis = []
for f, d in F.items():
    w = WLO.get(f)
    if not w or f not in OP or 'aus' not in APP[f] or 'T2' not in APP[f]:
        z['ohne_daten'] += 1
        continue
    ms = [k for k in w['methoden'] if k not in gross]
    if not ms:
        continue
    plan_o = set(OP[f].values())
    plan_a, plan_t = set(APP[f]['aus']['plan']), set(APP[f]['T2']['plan'])
    for name, pl in (('opus', plan_o), ('aus', plan_a), ('T2', plan_t)):
        m1[name].append(sum(1 for k in ms if k in pl) / len(ms))
    text = anfrage(d['kopf'])
    mk = w.get('merkmale') or {}
    for k in ms:
        if k not in plan_o or k in plan_a or k in plan_t:
            continue
        z['nur_opus'] += 1
        nach_methode[k] += 1
        for nr, kk in OP[f].items():
            if kk == k:
                nach_rolle[Q.get(f, {}).get(nr, 'ohne')] += 1
        b = B.get(k, {})
        namen = [b.get('name', '')] + list(b.get('alternativname') or []) + [k.replace('-', ' ')]
        if any(n and klein(n) in text for n in namen):
            art = 'woertlich'
        elif any(wort(n) and wort(n) in text for n in namen):
            art = 'stichwort'
        else:
            art = 'kein_hinweis'
        treffer = [f'{x}={v}' for x in FELDER for v in (mk.get(x) or []) if oben(f'{x}={v}', k)]
        nach_art[art + ('+merkmal' if treffer else '')] += 1
        if treffer:
            z['merkmal_spricht_dafuer'] += 1
            merkmal_felder.update(t.split('=')[0] for t in treffer)
    # Vergleich: Anteil aller Katalogmethoden, für die dasselbe Merkmal spräche (Zufallsniveau des Kriteriums)
    basis.append(sum(1 for k in MM if any(oben(f'{x}={v}', k) for x in FELDER for v in (mk.get(x) or []))) / len(MM))
    z['faelle'] += 1
mittel = {k: round(100 * sum(v) / len(v), 1) for k, v in m1.items() if v}
json.dump({'hinweis': 'E: 300 L3-Fälle, WLO-Hälfte; Treffer (verwendete Einzelmethode im Plan), die der Opus-Plan hat und weder die App '
                      'heute noch T2. Nur Diagnose. Rechnung: l7_opus_treffer.py',
           'mass1_mittel': mittel, 'zaehlung': dict(z), 'hinweis_in_der_anfrage': dict(nach_art),
           'merkmal_zufallsniveau': round(100 * sum(basis) / len(basis), 1), 'merkmal_felder': dict(merkmal_felder), 'rolle': dict(nach_rolle), 'methoden': dict(nach_methode.most_common(25))},
          open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps({'mass1_mittel': mittel, **z, 'art': dict(nach_art)}, ensure_ascii=False))
