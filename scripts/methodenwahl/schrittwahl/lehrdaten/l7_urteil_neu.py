"""L7, Passung zur Anfrage an den 300 L3-Fällen für neue Varianten: nur neue Paare aus Fall, Schritt und Methode beurteilen,
vorhandene Urteile aus L3 wiederverwenden (gleiches Gerüst des App-Plans „aus“, gleiche Anweisung, blind, gemischt).

  python l7_urteil_neu.py <faelle.jsonl> <quellen.jsonl> <urteile.jsonl> <plaene.jsonl,…> <varianten> <ordner-aus>
plaene: messen.mts mit FMT_MESS_SCHRITTE=1 und --leit (Varianten etwa T1,T1+erste-10); varianten: durch Komma getrennt.
Eine Variante zählt am Schritt des Gerüsts mit derselben Kennung (wie „var“ in L3). Schreibt quellen-neu.jsonl (alte Quellen
und die neuen) und urteil-eingaben-neu.jsonl (je Schritt nur die noch nicht beurteilten Methoden), alles privat.
"""
import glob, hashlib, json, os, random, sys
ein, quellen_p, urteile_p, plaene, varianten, aus = sys.argv[1:7]
VAR = varianten.split(',')
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')) + '/'
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
alle = {}
for p in sorted(glob.glob(REPO + 'data/bausteine/*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        alle[b['kennung']] = b
plan = {}
for p in plaene.split(','):
    for d in zeilen(p):
        if d['v'] in VAR:
            plan[(d['fall'], d['v'])] = {s['schritt']: s['baustein'] for s in d.get('schrittliste') or []}
Q = {d['fall']: d for d in zeilen(quellen_p)}
U = {d['fall']: {x['nr']: set(x['u']) for x in d['schritte']} for d in zeilen(urteile_p)}
saat = lambda *x: int(hashlib.sha256('|'.join(map(str, x)).encode()).hexdigest()[:12], 16)
QN, EN = [], []
zahl = {'faelle': 0, 'schritte': 0, 'neue_urteile': 0, 'wiederverwendet': 0, 'ohne_plan': 0}
for d in zeilen(ein):
    f = d['fall']
    if f not in Q:
        continue
    zahl['faelle'] += 1
    qs = {s['nr']: dict(s) for s in Q[f]['schritte']}
    schritte = []
    for s in d['schritte']:
        q = qs[s['nr']]
        neu = set()
        for v in VAR:
            p = plan.get((f, v))
            if p is None:
                zahl['ohne_plan'] += 1
            k = (p or {}).get(s['schritt'])
            q[v] = k
            if k:
                if k in U.get(f, {}).get(s['nr'], set()):
                    zahl['wiederverwendet'] += 1
                else:
                    neu.add(k)
        zahl['schritte'] += 1
        if neu:
            opt_k = sorted(neu)
            random.Random(saat(7, f, s['nr'], 'neu')).shuffle(opt_k)
            schritte.append({'nr': s['nr'], 'label': s['label'], 'ziel': s['ziel'], 'minuten': s['minuten'],
                             'optionen': [[k, f'{alle[k]["name"]} – {alle[k].get("kurzbeschreibung") or ""}'] for k in opt_k]})
            zahl['neue_urteile'] += len(opt_k)
    QN.append({**Q[f], 'schritte': [qs[n] for n in sorted(qs)]})
    if schritte:
        EN.append({'fall': f, 'kopf': d['kopf'], 'schritte': schritte})
os.makedirs(aus, exist_ok=True)
for name, L in (('quellen-neu.jsonl', QN), ('urteil-eingaben-neu.jsonl', EN)):
    with open(os.path.join(aus, name), 'w', encoding='utf8', newline='\n') as fh:
        fh.writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in L)
print(json.dumps(zahl))
