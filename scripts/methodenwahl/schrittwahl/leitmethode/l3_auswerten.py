"""L3, Auswertung der vollen Beurteilung (leitmethode/PLAN.md, Passung zur Anfrage).

  python l3_auswerten.py <quellen.jsonl> <urteile.jsonl> <gruppen.json> <aus.json>
gruppen.json: {fall: Gruppe} (WLO: Anbieter, Abläufe: der Fall selbst). Je Satz und Quelle (aus, var, opus, zufall) Anteil
„passt gut“ und „passt gut oder mit Anpassung“ über die Schritte, gesamt und nur Hauptschritte; gepaarte Unterschiede gegen
„aus“ (2.000 Ziehungen über Gruppen, Seed 42); Übereinstimmung der Wiederholung (Fälle mit „#w“); häufigste Gründe für
„passt nicht“ je Quelle als gezählte Wörter (keine Texte je Fall).
"""
import collections, json, re, sys
import numpy as np
qd, ud, gd, aus = [a for a in sys.argv[1:] if not a.startswith('--')][:4]
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
Q = {d['fall']: d for d in zeilen(qd)}
U = {d['fall']: {x['nr']: x['u'] for x in d['schritte']} for d in zeilen(ud)}
G = json.load(open(gd, encoding='utf8'))
QUELLEN = ['aus', 'var', 'opus', 'zufall'] + [x for x in next((a[10:] for a in sys.argv if a.startswith('--quellen=')), '').split(',') if x]
STOPP = set('der die das und oder zu zum zur für im in ist nicht kein keine eine ein einen mit von auf bei als nur sehr zu hier passt schritt methode'.split())


def boot(werte, gr, n=2000, seed=42):
    """Mittel je Schritt über Gruppen gezogen: werte = Liste (Gruppe, Zähler, Nenner)."""
    g = sorted({x[0] for x in werte})
    ix = {k: i for i, k in enumerate(g)}
    S, N = np.zeros(len(g)), np.zeros(len(g))
    for k, z, m in werte:
        S[ix[k]] += z; N[ix[k]] += m
    if N.sum() == 0:
        return None
    r = np.random.default_rng(seed)
    b = [S[j].sum() / max(N[j].sum(), 1e-9) for j in (r.integers(0, len(g), len(g)) for _ in range(n))]
    return [round(100 * S.sum() / N.sum(), 1), round(100 * float(np.percentile(b, 2.5)), 1), round(100 * float(np.percentile(b, 97.5)), 1)]


def diff(paare, n=2000, seed=42):
    """paare: Liste (Gruppe, a, b) je Schritt mit beiden Urteilen; Mittel von a − b, gezogen über Gruppen."""
    g = sorted({x[0] for x in paare})
    if not g:
        return None
    ix = {k: i for i, k in enumerate(g)}
    S, N = np.zeros(len(g)), np.zeros(len(g))
    for k, a, b in paare:
        S[ix[k]] += a - b; N[ix[k]] += 1
    r = np.random.default_rng(seed)
    z = [S[j].sum() / N[j].sum() for j in (r.integers(0, len(g), len(g)) for _ in range(n))]
    return [round(100 * S.sum() / N.sum(), 1), round(100 * float(np.percentile(z, 2.5)), 1), round(100 * float(np.percentile(z, 97.5)), 1)]


erg = {'bereich': '[Wert, 2,5 %, 97,5 %] in Prozent bzw. Prozentpunkten, 2.000 Ziehungen über Anbieter (WLO) bzw. Abläufe, Seed 42', 'saetze': {}}
for satz in sorted({q['satz'] for q in Q.values()}) + ['alle']:
    F = [f for f, q in Q.items() if f in U and (satz == 'alle' or q['satz'] == satz)]
    x = {'faelle': len(F)}
    for teil, nur_haupt in (('alle_schritte', False), ('hauptschritte', True)):
        y = {}
        urt = collections.defaultdict(dict)  # (fall, nr) -> quelle -> urteil
        for f in F:
            for s in Q[f]['schritte']:
                if nur_haupt and s['rolle'] != 'haupt':
                    continue
                u = U[f].get(s['nr'], {})
                for q in QUELLEN:
                    if s.get(q) and s[q] in u:
                        urt[(f, s['nr'])][q] = u[s[q]][0]
        for q in QUELLEN:
            w = [(G.get(f, f), v[q] == 2, 1) for (f, _), v in urt.items() if q in v]
            w1 = [(G.get(f, f), v[q] >= 1, 1) for (f, _), v in urt.items() if q in v]
            y[q] = {'schritte': len(w), 'passt_gut': boot(w, None), 'gut_oder_anpassung': boot(w1, None)}
            if q != 'aus':
                p = [(G.get(f, f), v[q] == 2, v['aus'] == 2) for (f, _), v in urt.items() if q in v and 'aus' in v]
                p1 = [(G.get(f, f), v[q] >= 1, v['aus'] >= 1) for (f, _), v in urt.items() if q in v and 'aus' in v]
                y[q]['gegen_aus_passt_gut'] = diff(p)
                y[q]['gegen_aus_gut_oder_anpassung'] = diff(p1)
                y[q]['gleich_wie_aus'] = round(100 * float(np.mean([Q[f]['schritte'][nr - 1].get(q) == Q[f]['schritte'][nr - 1]['aus']
                                                                    for (f, nr) in urt if q in urt[(f, nr)]])), 1) if urt else None
        x[teil] = y
    # Gründe für „passt nicht“ je Quelle (gezählte Wörter)
    gruende = {}
    for q in QUELLEN:
        c = collections.Counter()
        for f in F:
            for s in Q[f]['schritte']:
                k = s.get(q)
                u = U[f].get(s['nr'], {})
                if k and k in u and u[k][0] == 0:
                    c.update(w for w in re.findall(r'[a-zäöüß]{4,}', u[k][1].lower()) if w not in STOPP)
        gruende[q] = c.most_common(12)
    x['gruende_passt_nicht_woerter'] = gruende
    erg['saetze'][satz] = x
# Wiederholung
paar = []
for f, u in U.items():
    if not f.endswith('#w') or f[:-2] not in U:
        continue
    for nr, uu in u.items():
        for k, w in uu.items():
            a = U[f[:-2]].get(nr, {}).get(k)
            if a:
                paar.append((a[0], w[0]))
if paar:
    a, b = np.array(paar).T
    po = float(np.mean(a == b))
    pe = sum(float(np.mean(a == k)) * float(np.mean(b == k)) for k in (0, 1, 2))
    erg['wiederholung'] = {'urteile': len(paar), 'gleich': round(100 * po, 1), 'kappa': round((po - pe) / (1 - pe), 3) if pe < 1 else None,
                           'gut_gleich': round(100 * float(np.mean((a == 2) == (b == 2))), 1)}
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in erg.items() if k != 'saetze'}, ensure_ascii=False))
