"""H1, einmalige Kontrolle der Standardzeit an zurückgehaltenen Abläufen (Auftrag 2): Berufliche Bildung, Hochschule, Erwachsenenbildung,
je 500 zufällige (Seed 42), 45 gegen 90 Minuten, sonst wie h1_berichtigt (planeAblauf, Zeit aus dem Text entfernt, keine Zeit
mitgegeben). Gezählt nur Abläufe, in denen die App in beiden Läufen eine Zeit angenommen hat. Maß 4, Maß 4s, stummer Impuls an allen;
passt gut an einer Teilmenge von 150 je Stufe (die ersten 150 der Ziehung), gemeinsam nachbeurteilt (beide Pläne im selben Aufruf),
dazu passt gut mit den bisherigen Urteilen. Gepaart 90 − 45, Bereich 95 %, 2.000 Ziehungen über Abläufe, Seed 42.
Entscheidungsregel (vorab festgelegt): Berufliche Bildung geht auf 45 zurück, wenn 90 dort weder bei Maß 4 noch bei passt gut
gesichert besser ist. Hochschule und Erwachsenenbildung bleiben bei 90, außer Maß 4 ist dort gesichert schlechter.
  python kontrolle.py <faelle-zurueck.jsonl> <urteile-zurueck.jsonl> <lauf.jsonl> <teil.json> <gem-urteile.jsonl> <aus.json>"""
import json, sys, collections, numpy as np
FA, UR, LA, TE, GU, AUS = sys.argv[1:]
POS, VW, ST = {}, {}, {}
for l in open(FA, encoding='utf8'):
    d = json.loads(l); ph = d['phasen']; n = len(ph); pos = collections.defaultdict(list)
    for i, p in enumerate(ph):
        for k in p.get('verwendet', []): pos[k].append(0.5 if n == 1 else i / (n - 1))
    POS[d['fall']] = pos; VW[d['fall']] = set(d.get('verwendet') or []); ST[d['fall']] = (d['m'].get('bildungsstufe') or ['ohne'])[0]
UA = {}
for l in open(UR, encoding='utf8'):
    d = json.loads(l); u = {}
    for p in d['phasen']:
        for k, x in p['u'].items(): u[k] = max(u.get(k, 0), int(x))
    UA[d['fall']] = u
UG = {}
for l in open(GU, encoding='utf8'):
    d = json.loads(l); UG[d['fall']] = {k: int(x) for k, x in d['phasen'][0]['u'].items()}
teil = set(json.load(open(TE)))
R = collections.defaultdict(dict)
for l in open(LA, encoding='utf8'):
    d = json.loads(l); f = d['fall']; pl = d['plan']; n = len(pl); pos = POS[f]
    hs = sum(1 for i, k in enumerate(pl) if k in pos and min(abs((0.5 if n == 1 else i / (n - 1)) - y) for y in pos[k]) <= 0.34)
    ua, ug = UA.get(f, {}), UG.get(f, {})
    R[d['v'].split('+')[-1]][f] = dict(m4=d['im_ablauf'], m4s=hs, n=n, si=int('stummer-impuls' in pl), eins=1, ann=d.get('zeitAnnahme') is not None,
        gut_alt=sum(ua.get(k) == 2 for k in pl), beu_alt=sum(k in ua for k in pl), gut=sum(ug.get(k) == 2 for k in pl), beu=sum(k in ug for k in pl), min=d.get('minuten', 0))
A, B = R['st90'], R['st45']
def boot(fs, z, n):
    rng = np.random.default_rng(42); IX = [rng.integers(0, len(fs), len(fs)) for _ in range(2000)]
    a = [np.array([S[f][k] for f in fs], float) for S in (A, B) for k in (z, n)]
    if a[1].sum() == 0 or a[3].sum() == 0: return None
    b = [a[0][i].sum() / a[1][i].sum() - a[2][i].sum() / a[3][i].sum() for i in IX]
    return [round(100 * (a[0].sum() / a[1].sum() - a[2].sum() / a[3].sum()), 2), round(100 * np.percentile(b, 2.5), 2), round(100 * np.percentile(b, 97.5), 2)]
wert = lambda S, fs, z, n: round(100 * sum(S[f][z] for f in fs) / max(1, sum(S[f][n] for f in fs)), 2)
out = {'stufen': {}}
for s in ('berufsbildung', 'hochschule', 'erwachsenenbildung'):
    alle = [f for f in A if f in B and ST[f] == s]; fs = [f for f in alle if A[f]['ann'] and B[f]['ann']]; ft = [f for f in fs if f in teil]
    o = {'ablaeufe': len(alle), 'mit_zeitannahme_in_beiden': len(fs), 'teilmenge_passt_gut': len(ft), 'teilmenge_gemeinsam_beurteilt': sum(f in UG for f in ft)}
    for v, S in (('45', B), ('90', A)):
        o[v] = {'mass4': wert(S, fs, 'm4', 'n'), 'mass4s': wert(S, fs, 'm4s', 'n'), 'stummer_impuls': wert(S, fs, 'si', 'eins'),
                'passt_gut_gemeinsam': wert(S, ft, 'gut', 'beu'), 'abdeckung_gemeinsam': wert(S, ft, 'beu', 'n'),
                'passt_gut_bisherige_urteile': wert(S, ft, 'gut_alt', 'beu_alt'), 'abdeckung_bisherige_urteile': wert(S, ft, 'beu_alt', 'n'),
                'planschritte_je_ablauf': round(np.mean([S[f]['n'] for f in fs]), 2), 'minuten_je_ablauf': round(np.mean([S[f]['min'] for f in fs]), 1)}
    o['90_gegen_45'] = {'mass4': boot(fs, 'm4', 'n'), 'mass4s': boot(fs, 'm4s', 'n'), 'stummer_impuls': boot(fs, 'si', 'eins'),
                        'passt_gut_gemeinsam': boot(ft, 'gut', 'beu'), 'passt_gut_bisherige_urteile': boot(ft, 'gut_alt', 'beu_alt')}
    g = o['90_gegen_45']; besser = lambda x: x is not None and x[1] > 0; schlechter = lambda x: x is not None and x[2] < 0
    if s == 'berufsbildung':
        zurueck = not besser(g['mass4']) and not besser(g['passt_gut_gemeinsam'])
        o['entscheidung'] = {'regel': 'zurück auf 45, wenn 90 weder bei Maß 4 noch bei passt gut (gemeinsam) gesichert besser ist', 'ergebnis': '45 Minuten' if zurueck else '90 Minuten bleiben'}
    else:
        o['entscheidung'] = {'regel': 'bleibt bei 90, außer Maß 4 ist gesichert schlechter', 'ergebnis': '45 Minuten' if schlechter(g['mass4']) else '90 Minuten bleiben'}
    out['stufen'][s] = o
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for s, o in out['stufen'].items(): print(s, o['mit_zeitannahme_in_beiden'], o['teilmenge_gemeinsam_beurteilt'], o['90_gegen_45'], o['entscheidung']['ergebnis'], o['45']['abdeckung_gemeinsam'], o['90']['abdeckung_gemeinsam'])
