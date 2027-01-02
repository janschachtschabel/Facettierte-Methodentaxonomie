"""Kontrolle 1 (K1c, 969 zurückgehaltene Elementar-Abläufe) mit der Auswertung von 7.6 (eval76.py); Läufe kontrolle-heute, kontrolle-K1c.
  python kontrolle_k1.py eingaben|werte <daten> <kita-ordner> [<aus.json>] --tag=k1 --laeufe=heute-a,K1c-a"""
"""7.6 Kita-Paket an den 418 Elementar-Messabläufen: heute / K1 / K2, je mit vorgegebener Kette (v) und Kette aus der App (a).
  python eval76.py eingaben <daten> <kita-ordner>  → gem-ein-76.jsonl (alle Methoden der sechs Pläne je Ablauf in einem Aufruf, gemischt, Seed 42)
  python eval76.py werte <daten> <kita-ordner> <aus.json>
Maße je Anfrage (Mittel über Anfragen): gefunden = Anteil der verwendeten Methoden des Ablaufs im Plan; gut je Plan = Methoden mit „passt gut“
(gemeinsames Urteil); nur einzelne Phase = planeAblauf im Modus phase. Dazu Anteil „passt gut“ (gut/beurteilt, gepoolt) und stummer Impuls
(Anteil der Pläne). Gepaart gegen heute mit gleicher Kettenart, Bereich über Abläufe, 2.000 Ziehungen, Seed 42.
Planidentität: alle-K2-v gegen die 3.000 von heute (4b, gleiche Einstellung) außerhalb Elementar."""
import glob, json, os, random, sys, numpy as np
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--')); arg = [x for x in sys.argv[1:] if not x.startswith('--')]
art, D, K = arg[:3]; PR = opt.get('praefix', ''); TAG = opt.get('tag', '76')
LAEUFE = [tuple(x.split('-')) for x in opt['laeufe'].split(',')] if 'laeufe' in opt else [(f, k) for f in ('heute', 'K1', 'K2') for k in ('v', 'a')]
R = {l: {d['fall']: d for d in zeilen(f'{K}/kontrolle-{l[0]}.jsonl')} for l in LAEUFE}
FS = sorted(set.intersection(*[set(x) for x in R.values()]))
if art == 'eingaben':
    Z = {}
    for p in glob.glob(os.path.join(D, '*eingaben*.jsonl')):
        for d in zeilen(p):
            if isinstance(d.get('kandidaten'), dict): Z.update(d['kandidaten'])
    E = {d['fall']: d for d in zeilen(D + '/eingaben-zurueck.jsonl') if d['fall'] in set(FS)}
    r = random.Random(42); out = []; fehl = set()
    for f in FS:
        ks = sorted({k for l in LAEUFE for k in R[l][f]['plan']}); fehl |= {k for k in ks if k not in Z}; ks = [k for k in ks if k in Z]; r.shuffle(ks)
        if not ks: continue
        e = E[f]; text = ' / '.join(f"{p['nr']}: {p['text']}" for p in e['phasen'])
        out.append({'fall': f, 'kopf': e['kopf'], 'kandidaten': {k: Z[k] for k in ks}, 'phasen': [{'nr': 0, 'text': text, 'k': ks}]})
    open(f'{K}/gem-ein-{TAG}.jsonl', 'w', encoding='utf8').writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in out)
    print(json.dumps({'ablaeufe': len(out), 'paare': sum(len(x['phasen'][0]['k']) for x in out), 'ohne_zeile': sorted(fehl), 'ohne_plan': len(FS) - len(out)})); sys.exit()
AUS = arg[3]
G = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in zeilen(f'{K}/gem-urteile-{TAG}.jsonl')} if os.path.exists(f'{K}/gem-urteile-{TAG}.jsonl') else {}
VER = {}
for l in open(D + '/faelle-zurueck.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in set(FS): VER[d['fall']] = {k for p in d['phasen'] for k in (p['verwendet'] or [])}
def werte(d):
    f = d['fall']; pl = d['plan']; u = G.get(f, {}); b = [k for k in pl if k in u]
    return {'gefunden': len(VER[f] & set(pl)) / len(VER[f]) if VER[f] else np.nan, 'gut_plan': sum(u[k] == 2 for k in b), 'phase': float((d.get('pa') or {}).get('modus') == 'phase'),
            'gut': sum(u[k] == 2 for k in b), 'beurteilt': len(b), 'si': float('stummer-impuls' in pl), 'methoden': len(pl)}
W = {l: {f: werte(R[l][f]) for f in FS} for l in LAEUFE}
rng = np.random.default_rng(42); ZI = [rng.integers(0, len(FS), len(FS)) for _ in range(2000)]
def mittel(l, m):
    x = np.array([W[l][f][m] for f in FS], float); return x
out = {'zweck': __doc__.split('\n')[0], 'ablaeufe': len(FS), 'abdeckung_gemeinsam': round(100 * np.mean([f in G for f in FS]), 1), 'stand': {}, 'gegen_heute': {}}
for l in LAEUFE:
    o = {m: round(float(np.nanmean(mittel(l, m))) * (100 if m in ('gefunden', 'phase', 'si') else 1), 3) for m in ('gefunden', 'gut_plan', 'phase', 'si', 'methoden')}
    o['passt_gut'] = round(100 * sum(W[l][f]['gut'] for f in FS) / max(1, sum(W[l][f]['beurteilt'] for f in FS)), 2)
    out['stand']['-'.join(l)] = o
for a in [l for l in LAEUFE if l[0] != 'heute']:
    if True:
        k = a[1]; b = ('heute', k); fa = a[0]
        o = {'plan_gleich': round(100 * np.mean([R[a][f]['plan'] == R[b][f]['plan'] for f in FS]), 1)}
        for m in ('gefunden', 'gut_plan', 'phase', 'si'):
            x = mittel(a, m) - mittel(b, m); s = 100 if m != 'gut_plan' else 1; ok = ~np.isnan(x)
            bs = [np.nanmean(x[i]) * s for i in ZI]
            o[m] = [round(float(np.nanmean(x)) * s, 2), round(float(np.percentile(bs, 2.5)), 2), round(float(np.percentile(bs, 97.5)), 2)]
        ga, na = np.array([W[a][f]['gut'] for f in FS], float), np.array([W[a][f]['beurteilt'] for f in FS], float)
        gb, nb = np.array([W[b][f]['gut'] for f in FS], float), np.array([W[b][f]['beurteilt'] for f in FS], float)
        bs = [100 * (ga[i].sum() / na[i].sum() - gb[i].sum() / nb[i].sum()) for i in ZI]
        o['passt_gut'] = [round(100 * (ga.sum() / na.sum() - gb.sum() / nb.sum()), 2), round(float(np.percentile(bs, 2.5)), 2), round(float(np.percentile(bs, 97.5)), 2)]
        out['gegen_heute'][f'{fa}-{k}'] = o
for l in LAEUFE:
    n = len(FS); si_u = si_r = 0; uk = {0: 0, 1: 0, 2: 0, None: 0}
    for f in FS:
        d = R[l][f]; sl = d.get('schrittliste') or []
        inu = any(x.get('schritt') == 'ukd2' and x.get('baustein') == 'stummer-impuls' for x in sl)
        rest = any(x.get('schritt') != 'ukd2' and x.get('baustein') == 'stummer-impuls' for x in sl)
        si_u += inu; si_r += rest
        if inu: uk[G.get(f, {}).get('stummer-impuls')] += 1
    out['stand']['-'.join(l)].update({'si_ukd2': round(100 * si_u / n, 2), 'si_uebrige': round(100 * si_r / n, 2), 'si_ukd2_urteil': {'passt_gut': uk[2], 'passt_teils': uk[1], 'passt_nicht': uk[0], 'ohne': uk[None]}})
for a in opt.get('alle', '').split(','):
    if not a: continue
    A = {d['fall']: d for d in zeilen(f'{K}/{PR}alle-{a}.jsonl')}; H = {d['fall']: d for d in zeilen(f'{K}/{PR}alle-heute-{a.split("-")[1]}.jsonl')}
    nb = [f for f in A if f in H and f.split('-')[1] != 'B1']
    out.setdefault('planidentitaet_ausserhalb_elementar', {})[a] = {'faelle': len(nb), 'gleich': sum(A[f]['plan'] == H[f]['plan'] for f in nb)}
if not PR and os.path.exists(f'{K}/alle-K2-v.jsonl'):
    A = {d['fall']: d for d in zeilen(f'{K}/alle-K2-v.jsonl')}; H = {d['fall']: d for d in zeilen(D + '/schrittwahl/za/train-heute.jsonl')}
    nb = [f for f in A if f in H and f.split('-')[1] != 'B1']
    out['planidentitaet_ausserhalb_elementar'] = {'faelle': len(nb), 'gleich': sum(A[f]['plan'] == H[f]['plan'] for f in nb)}
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
