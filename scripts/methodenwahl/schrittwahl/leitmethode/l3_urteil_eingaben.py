"""L3, Eingänge des Urteils: je Schritt des App-Plans „aus“ die Methoden aus vier Quellen, gemischt und ohne Quelle.

  python l3_urteil_eingaben.py <faelle.jsonl> <plaene.jsonl> <planer.jsonl> <variante> <ordner-aus> [--wiederholung=40]
Quellen je Schritt: aus (App heute), var (App mit der gewählten Variante, am selben Schritt), opus (Vergleichsplan),
zufall (Katalogmethode mit passender Lernfunktion, nicht schon unter den anderen; Seed aus Fall und Schritt).
Gleiche Methoden aus mehreren Quellen werden einmal beurteilt. Schreibt urteil-eingaben.jsonl, quellen.jsonl (privat) und mit
--wiederholung die ersten n Fälle ein zweites Mal in anderer Mischung (urteil-eingaben-w.jsonl, Fälle mit Zusatz „#w“).
"""
import glob, hashlib, json, os, random, sys
ein, plaene, planer, variante, aus = [x for x in sys.argv[1:] if not x.startswith('--')]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')) + '/'
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
alle, kat = {}, {}  # alle: Namen für jede Methode im Plan (auch Großformen); kat: Vorrat für „zufall“
for p in sorted(glob.glob(REPO + 'data/bausteine/*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        alle[b['kennung']] = b
        if b.get('eintragsart') != 'hilfe' and b.get('reichweite') not in ('r3', 'r4'):
            kat[b['kennung']] = b
var = {d['fall']: {s['schritt']: s['baustein'] for s in d.get('schrittliste') or []} for d in zeilen(plaene) if d['v'] == variante}
opus = {d['fall']: {x['nr']: x['k'] for x in d['schritte']} for d in zeilen(planer)}
saat = lambda *x: int(hashlib.sha256('|'.join(map(str, x)).encode()).hexdigest()[:12], 16)
U, Q, W = [], [], []
nw = int(opt.get('wiederholung', 0))
for i, d in enumerate(zeilen(ein)):
    if d['fall'] not in opus:
        continue
    schritte, quellen = [], []
    for s in d['schritte']:
        q = {'aus': s['aus'], 'var': var.get(d['fall'], {}).get(s['schritt']), 'opus': opus[d['fall']].get(s['nr'])}
        schon = {k for k in q.values() if k}
        pool = sorted(k for k, b in kat.items() if set(b.get('lernfunktion') or []) & set(s['funktion']) and k not in schon)
        q['zufall'] = random.Random(saat(42, d['fall'], s['nr'])).choice(pool) if pool else None
        opt_k = sorted({k for k in q.values() if k})
        random.Random(saat(7, d['fall'], s['nr'])).shuffle(opt_k)
        schritte.append({'nr': s['nr'], 'label': s['label'], 'ziel': s['ziel'], 'minuten': s['minuten'],
                         'optionen': [[k, f'{alle[k]["name"]} – {alle[k].get("kurzbeschreibung") or ""}'] for k in opt_k]})
        quellen.append({'nr': s['nr'], 'rolle': s['rolle'], **q})
    U.append({'fall': d['fall'], 'kopf': d['kopf'], 'schritte': schritte})
    Q.append({'fall': d['fall'], 'satz': d['satz'], 'schritte': quellen})
    if len(W) < nw:
        w = json.loads(json.dumps(U[-1]))
        w['fall'] += '#w'
        for s in w['schritte']:
            random.Random(saat(99, d['fall'], s['nr'])).shuffle(s['optionen'])
        random.Random(saat(98, d['fall'])).shuffle(w['schritte'])
        W.append(w)
os.makedirs(aus, exist_ok=True)
for name, L in (('urteil-eingaben.jsonl', U), ('quellen.jsonl', Q), ('urteil-eingaben-w.jsonl', W)):
    with open(os.path.join(aus, name), 'w', encoding='utf8', newline='\n') as f:
        f.writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in L)
print('Fälle', len(U), 'Wiederholung', len(W), 'Schritte', sum(len(u['schritte']) for u in U), 'Urteile', sum(len(s['optionen']) for u in U for s in u['schritte']))
