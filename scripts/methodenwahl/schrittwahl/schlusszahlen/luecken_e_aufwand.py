"""(e) Aufwand: Suche nach dem Merkmal mit der größten Planänderung. Voll: je offenes Merkmal zwei Planungsläufe (wahrscheinlichster und
zweitwahrscheinlichster Wert). Sparsam: die offenen Merkmale vorsortiert nach dem Unterschied ihrer zwei Werte in den Methodenwerten
(Tabelle methodenwerte.json mit Merkmalfaktoren, je Methode Summe der Gewichte über ihre Methodenmerkmale; Maß: mittlere Streuung dieses
Unterschieds unter den ersten 5 Kandidaten je Schritt des Grundplans, aus der Schrittspur), dann nur für die ersten 5 bzw. 10 die Läufe.
Treffer: dasselbe Merkmal wie die volle Suche, oder ein gleichwertiges (mindestens 2 geänderte Methoden, wenn die volle Suche ≥ 2 fand).
Zeiten aus dem Zeitlauf (e-zeit, Millisekunden je Planungslauf, bei belegtem Rechner).
  python e_aufwand.py <luecken-ordner> <fmt-ordner> <aus.json>"""
import glob, json, os, sys, numpy as np
L, R, AUS = sys.argv[1:]
KB = {b['kennung']: b for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(R + '/data/bausteine/*.json'))}
T = json.load(open(R + '/data/methodenwerte.json', encoding='utf8')); FK = json.load(open(R + '/data/merkmalfaktoren.json', encoding='utf8'))['faktoren']
MF = ['lernfunktion', 'interaktion', 'engagement', 'repraesentation', 'weltbezug', 'feedback', 'rolle', 'anleitung', 'aufgabe', 'fachbereich', 'ansatz', 'kategorie', 'lernzielniveau', 'handlung', 'handlungNeben', 'aufgabentyp']
def mm(b):
    o = [f'{k}={v}' for k in MF for v in (b.get(k) or [])]
    o += [f"reichweite={b.get('reichweite')}", 'dauer=' + str(next((g for g in (5, 10, 20, 45) if (b.get('dauerMin') or 0) <= g), 'lang'))]
    if b.get('technik'): o.append(f"technik={b['technik']}")
    if b.get('spezialisiert'): o.append('spezialisiert=ja')
    return o
MM = {k: mm(b) for k, b in KB.items()}
def wert(k, w, b): z = T['gewichte'].get(f'{k}={w}', {}); return FK.get(k, 1) * sum(z.get(m, 0) for m in MM.get(b, []))
Z = {d['fall']: d for d in map(json.loads, open(L + '/e-wlo.jsonl.zwei.jsonl', encoding='utf8'))}
ZW = json.load(open(L + '/zwei-wlo.json', encoding='utf8')); P = json.load(open(L + '/annahmen-wlo.json', encoding='utf8'))['annahmen']
SP = {d['fall']: d for d in map(json.loads, open(L + '/spur-wlo.jsonl', encoding='utf8'))}
B = {d['fall']: d for d in map(json.loads, open(L + '/b-wlo-basis.jsonl', encoding='utf8'))}
AB2 = set(json.load(open(L + '/ef-ab2.json')))
p2 = lambda f, k: P.get(f, {}).get(k, {}).get(ZW[f][k][1], 0.0)
aend = lambda f, k: len(set(Z[f]['zwei'][k][1]) - set(Z[f]['zwei'][k][0]))
def wahl(f, koepfe):
    return max(((aend(f, k), p2(f, k), k) for k in koepfe), default=None)
def rang(f):
    sc = {}
    for k, (w1, w2) in ZW[f].items():
        if k not in Z[f]['zwei']: continue
        st = [np.std([wert(k, w1, b[0]) - wert(k, w2, b[0]) for b in x['kand'][:5]]) for x in SP[f].get('sspur') or [] if len(x['kand']) > 1]
        sc[k] = float(np.mean(st)) if st else 0.0
    return sorted(sc, key=lambda k: -sc[k])
fs = sorted(f for f in Z if f in SP)
gleich_spur = np.mean([SP[f]['plan'] == B[f]['plan'] for f in fs if f in B])
ZT = {d['fall']: d for d in map(json.loads, open(L + '/e-zeit.jsonl.zwei.jsonl', encoding='utf8'))} if os.path.exists(L + '/e-zeit.jsonl.zwei.jsonl') else {}
out = {'zweck': __doc__.split('\n')[0], 'erklaerung': ' '.join(x.strip() for x in __doc__.split('\n')[1:6]), 'spur_plan_gleich_grundplan': round(100 * gleich_spur, 1)}
for name, menge in (('ab_2_geaendert', [f for f in fs if f in AB2]), ('alle', fs)):
    o = {'anfragen': len(menge)}
    nk = [len(Z[f]['zwei']) for f in menge]
    o['offene_merkmale'] = {'median': float(np.median(nk)), 'p90': float(np.percentile(nk, 90)), 'max': int(max(nk))}
    o['laeufe_voll'] = {'median': float(2 * np.median(nk)), 'p90': float(2 * np.percentile(nk, 90))}
    voll = {f: wahl(f, Z[f]['zwei']) for f in menge}
    o['voll_ab_2'] = round(100 * np.mean([voll[f][0] >= 2 for f in menge]), 1)
    for n in (5, 10):
        sp = {f: wahl(f, rang(f)[:n]) for f in menge}
        gl = [sp[f][2] == voll[f][2] for f in menge]; gw = [sp[f][2] == voll[f][2] or (voll[f][0] >= 2 and sp[f][0] >= 2) or (voll[f][0] < 2 and sp[f][0] == voll[f][0]) for f in menge]
        o[f'sparsam_{n}'] = {'laeufe_median': float(2 * np.median([min(n, x) for x in nk])), 'laeufe_p90': float(2 * np.percentile([min(n, x) for x in nk], 90)),
                            'dasselbe_merkmal': round(100 * np.mean(gl), 1), 'dasselbe_oder_gleichwertig': round(100 * np.mean(gw), 1), 'ab_2': round(100 * np.mean([sp[f][0] >= 2 for f in menge]), 1),
                            'geaenderte_methoden_mittel': round(float(np.mean([sp[f][0] for f in menge])), 2)}
    rng = np.random.default_rng(42)
    for n in (5, 10):
        gw = []
        for _ in range(20):
            sp = {f: wahl(f, list(rng.permutation(sorted(Z[f]['zwei'])))[:n]) for f in menge}
            gw.append(np.mean([sp[f][2] == voll[f][2] or (voll[f][0] >= 2 and sp[f][0] >= 2) or (voll[f][0] < 2 and sp[f][0] == voll[f][0]) for f in menge]))
        o[f'zufall_{n}_dasselbe_oder_gleichwertig'] = round(100 * float(np.mean(gw)), 1)
    o['geaenderte_methoden_mittel_voll'] = round(float(np.mean([voll[f][0] for f in menge])), 2)
    if ZT:
        ms = [np.array([x for v in ZT[f]['zms'].values() for x in v]) for f in menge if f in ZT]
        if ms:
            voll_ms = [m.sum() for m in ms]; je = np.concatenate(ms)
            o['zeit_ms'] = {'anfragen_gemessen': len(ms), 'je_lauf_median': float(np.median(je)), 'je_lauf_p90': float(np.percentile(je, 90)),
                            'voll_je_anfrage_median': float(np.median(voll_ms)), 'voll_je_anfrage_p90': float(np.percentile(voll_ms, 90))}
            for n in (5, 10):
                sm = [sum(sum(ZT[f]['zms'][k]) for k in rang(f)[:n] if k in ZT[f]['zms']) for f in menge if f in ZT]
                o['zeit_ms'][f'sparsam_{n}_je_anfrage_median'] = float(np.median(sm)); o['zeit_ms'][f'sparsam_{n}_je_anfrage_p90'] = float(np.percentile(sm, 90))
    out[name] = o
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
