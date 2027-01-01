"""E neu, Lückenanalyse (luecken/PLAN.md): Eingaben für das Urteil je Beitrag aus den Spuren der App.

  python e_eingaben.py <spur.jsonl> <quellen.jsonl> <falten-a2> <ergebnis.jsonl> <methodenmerkmale.json> <ordner-aus>

spur.jsonl: l4_verbleib.mts --satz=wlo --l5b=<quellen.jsonl> --ohnedauer (Variante „aus“ = App heute, mit Schrittwerten).
Je sicherer verwendeter Methode, die nicht im Plan steht, die Spur:
  wörtlich: Name, Alternativname oder Kennung steht in der Anfrage (Regel wie l3_auswahl.py) -> Ursache 2 ohne Urteil;
  Stand: kein Kandidat (Gründe je Schritt), gesperrt (Sperrgründe, Kontextregeln), vor der gewählten verworfen, frei und
  überstimmt (am Schritt mit dem kleinsten Rückstand: Wert, Stundenwert, Phasenwert, Rest = Zeilen der Schrittwerte und Phase);
  Hebel: Stundenmerkmale (feld=wert der Wertetabelle der Falte), unter denen die Methode zu den besten 3 % gehört; gelesen
  und nicht gelesen.
Schreibt eingaben.jsonl (für das Urteil), auto.jsonl (Ursache 2) und spur-zaehlung.json (nur Zählungen).
"""
import collections
import glob
import json
import os
import re
import sys
import unicodedata

spur_p, q_p, falten, erg_p, mm_p, aus = sys.argv[1:7]
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]


def falte(t):
    t = unicodedata.normalize('NFKD', str(t).lower().replace('ß', 'ss'))
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in t if not unicodedata.combining(c))).split())


B = {}
for p in glob.glob(os.path.join(REPO, 'data', 'bausteine', '*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        B[b['kennung']] = b
namen = {}
for k, b in B.items():
    alt = b.get('alternativname') or []
    alt = alt if isinstance(alt, list) else [alt]
    namen[k] = {falte(x) for x in [b['name'], k.replace('-', ' '), *alt] if len(falte(x)) >= 5} | ({falte(re.sub(r'\s*\(.*?\)', '', b['name']))} - {''})
nennt = lambda text, k: any(' ' + n + ' ' in ' ' + falte(text) + ' ' for n in namen.get(k, ()))

MM = json.load(open(mm_p, encoding='utf8'))
Q = {d['fall']: d for d in zeilen(q_p)}
C, FALTE = {}, {}
for f in range(5):
    for c in zeilen(os.path.join(falten, f'faelle-{f}.jsonl')):
        if c['fall'] in Q:
            C[c['fall']], FALTE[c['fall']] = c, f
ANF = {}
for z in open(erg_p, encoding='utf8'):
    d = json.loads(z)
    if d['fall'] in Q:
        ANF[d['fall']] = d['anfrage']

# Hebel: je Falte und Zeile feld=wert die besten 3 % der Methoden (Zeilengewicht über die Methodenmerkmale)
WT = {f: json.load(open(os.path.join(falten, f'werte-{f}.json'), encoding='utf8'))['gewichte'] for f in range(5)}
METH = [k for k in MM if B.get(k, {}).get('reichweite') not in ('r3', 'r4')]
HEBEL = {}
for f, G in WT.items():
    je = collections.defaultdict(list)
    for zeile, g in G.items():
        w = {m: sum(g.get(x, 0.0) for x in MM[m]['m']) for m in METH}
        s = sorted(METH, key=lambda m: -w[m])
        for r, m in enumerate(s[:max(1, len(s) * 3 // 100)]):
            je[m].append((r / len(s), zeile))
    HEBEL[f] = {m: [z for _, z in sorted(v)] for m, v in je.items()}


def gelesen(c):
    """Anfrage wie messen_teile.anfrage: Kopffelder (erster Wert), Stundenmerkmale aus merkmale, Elementmerkmale als Listen."""
    st = {k: v[0] for k, v in c['m'].items() if v}
    for k, v in (c.get('merkmale') or {}).items():
        if k not in st and v and k in {z.split('=')[0] for z in WT[0]}:
            st[k] = v[0]
    return st, {k: v for k, v in (c.get('merkmale') or {}).items() if v}


def endstand(d):
    plan = dict(map(tuple, d['schrittplan']))
    je = {}
    for x in d['schritte']:
        s = x.get('s')
        if s in plan and x['gewaehlt'] == plan[s]:
            je[s] = x
    return je


r2 = lambda x: None if x is None else round(x, 2)


def stand(k, d, je):
    """(Art, Text, Einzelheiten) für die nicht geplante Methode k."""
    st = [(s, x, x['top'][k]) for s, x in je.items() if k in (x.get('top') or {})]
    kand = [(s, x, t) for s, x, t in st if 'j' in t]
    wo = lambda s, x: f'{s} ({"/".join(x["f"])}, {x["r"]})'
    if kand:
        frei = [(s, x, t) for s, x, t in kand if not [g for g in t['g'] if g != 'schon_im_plan']]
        if frei:
            vor = [(s, x, t) for s, x, t in frei if t['j'] < x['platz']]
            if vor:
                s, x, t = vor[0]
                return 'verworfen', f'frei an {wo(s, x)}, vor der gewählten ({x["gewaehlt"]}) versucht und verworfen: {t["v"] or "ohne Grund"}', {'regel': 'verworfen:' + (t['v'] or 'ohne')}
            s, x, t = min(frei, key=lambda z: (z[2]['wertG'] or 0) - (z[2]['wert'] or 0))
            if t['wert'] is None or t['wertG'] is None:
                return 'frei_ohne_werte', f'frei an {wo(s, x)}, gewählt {x["gewaehlt"]} (ohne Werte, Regelrang)', {'regel': 'rang'}
            if t.get('festG'):
                return 'frei_feste_gewaehlt', f'frei an {wo(s, x)}, gewählt {x["gewaehlt"]}, eine feste Methode (Regel vor Wert)', {'regel': 'feste_methode'}
            ds, dp = (t['stw'] or 0) - (t['stwG'] or 0), (t.get('pw') or 0) - (t.get('pwG') or 0)
            dr = (t['wert'] - t['wertG']) - ds - dp
            teile = {'stundenwert': ds, 'phasenwert': dp, 'zeilen_rest': dr}
            haupt = min(teile, key=teile.get)
            txt = (f'frei an {wo(s, x)}, gewählt {x["gewaehlt"]}: Wert {r2(t["wert"])} gegen {r2(t["wertG"])}; Unterschied Stundenwert {r2(ds):+}, '
                   f'Phasenwert {r2(dp):+}, Zeilen und Rest {r2(dr):+}')
            if t['wert'] >= t['wertG']:
                return 'frei_rang', txt + ' (eigener Wert höher, Reihenfolge nach Regeln)', {'regel': 'rang'}
            return 'frei_ueberstimmt', txt, {'teil': haupt, 'teile': {a: r2(b) for a, b in teile.items()}}
        s, x, t = min(kand, key=lambda z: len(z[2]['g']))
        g = [g for g in t['g'] if g != 'schon_im_plan']
        m = t.get('malus') or {}
        regeln = sorted(set(m.get('regeln') or []))
        return 'gesperrt', f'Kandidat an {wo(s, x)}, gesperrt: {", ".join(g)}' + (f' (Kontextregeln: {", ".join(regeln)})' if regeln else ''), {'regel': '+'.join(g)}
    if not st:
        return 'ohne_spur', 'keine Spur', {}
    gr = []
    for s, x, t in st:
        n = t['nk']
        w = [a for a, b in (('Lernfunktion', not n['lf']), ('Ziel', not n['ziel']), ('Wissensart', not n['traegt']), ('Rahmen', n['rahmen']),
                            ('Stufe', n['stufe']), ('nur typische', n['nurTypisch'])) if b]
        gr.append(f'{s} ({"/".join(x["f"])}): {", ".join(w) or "nicht versucht"}')
    lf = B.get(k, {}).get('lernfunktion') or []
    return 'kein_kandidat', f'an keinem Schritt Kandidat (Methode: {", ".join(lf)}); ' + '; '.join(gr), {'regel': 'schrittpassung'}


os.makedirs(aus, exist_ok=True)
z = collections.Counter()
arten = collections.Counter()
ein, auto = [], []
for d in zeilen(spur_p):
    if d['v'] != 'aus':
        continue
    f = d['fall']
    q, c = Q[f], C[f]
    z['faelle'] += 1
    je = endstand(d)
    st, el = gelesen(c)
    gl = {f'{a}={b}' for a, b in st.items()}
    fehlt = []
    for k in [x['opus'] for x in q['schritte']]:
        z['sichere_methoden'] += 1
        if k in d['plan']:
            z['im_plan'] += 1
            continue
        art, text, ex = stand(k, d, je)
        arten[art] += 1
        heb = HEBEL[FALTE[f]].get(k, [])
        rec = {'k': k, 'stand': art, 'spur': text, **ex, 'hebel_gelesen': [h for h in heb if h in gl], 'hebel_sonst': [h for h in heb if h not in gl][:8]}
        if nennt(ANF.get(f, ''), k):
            z['woertlich'] += 1
            auto.append({'fall': f, 'gruppe': q['gruppe'], 'ursache': 2, **rec})
            continue
        fehlt.append(rec)
    if not fehlt:
        continue
    schritte = {x['s']: x for x in je.values()}
    plan = [f'{s} ({"/".join(schritte[s]["f"]) if s in schritte else "?"}, {schritte[s]["r"] if s in schritte else "?"}): {k}' for s, k in d['schrittplan']]
    b = lambda k: B.get(k, {})
    ein.append({'fall': f, 'gruppe': q['gruppe'], 'anfrage': ANF.get(f, ''), 'zeit': d.get('zeit'),
                'gelesen_stunde': st, 'gelesen_elemente': el, 'plan': plan,
                'methoden': [{**r, 'name': b(r['k']).get('name'), 'kurz': b(r['k']).get('kurzbeschreibung'),
                              'alternativ': b(r['k']).get('alternativname') or [], 'lernfunktion': b(r['k']).get('lernfunktion') or [],
                              'profil': [x[3:] for x in MM.get(r['k'], {}).get('el', []) if x.startswith('el:')]} for r in fehlt]})
    z['zu_urteilen'] += len(fehlt)
with open(os.path.join(aus, 'eingaben.jsonl'), 'w', encoding='utf8', newline='\n') as fo:
    for x in ein:
        fo.write(json.dumps(x, ensure_ascii=False) + '\n')
with open(os.path.join(aus, 'auto.jsonl'), 'w', encoding='utf8', newline='\n') as fo:
    for x in auto:
        fo.write(json.dumps(x, ensure_ascii=False) + '\n')
json.dump({'zaehlung': dict(z), 'stand': dict(arten), 'faelle_zu_urteilen': len(ein)}, open(os.path.join(aus, 'spur-zaehlung.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(dict(z), dict(arten), len(ein))
