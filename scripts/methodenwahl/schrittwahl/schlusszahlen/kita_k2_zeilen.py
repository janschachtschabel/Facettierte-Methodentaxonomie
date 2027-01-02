"""7.6 K2: gelernte Zeilen „bildungsstufe=elementar“ und „planungsprofil=kita“ für methodenwerte.json und kettenwerte.json.
Alle übrigen Gewichte fest (die ausgelieferten Tabellen). Lernfälle: Elementar-Trainingsabläufe (NM6 daten.jsonl, split train, nie test) ohne
die 418 Messabläufe. Beide Zeilen stehen in jedem Elementar-Fall; sie werden gemeinsam gelernt.
methodenwerte wie trainiere.Modell (tabellen_nb.py): Softmax über die Methoden, Ziel „passt“ (Urteil 2 voll, 1 halb; je Methode das beste
Urteil über die Phasen), L2 mit LAMBDA 40 je Zeile, lückenfest mit Kopie (Kernfelder), Schwelle 0,05; Methodenmerkmale mit Katalogdauer (K1);
Versatz = Grundwert + ausgelieferte Zeilen mal Merkmalfaktor, die neuen Zeilen ebenso mit ihrem Merkmalfaktor.
kettenwerte wie trainiere_alle_werte.py: multinomiale Regression, C = 0,01, Ablaufgewicht 1 (gewählt in kreuzpruefung.json); die Kernkopie
trägt keine Stufe und lernt die Zeilen nicht mit.
  python k2_zeilen.py <fmt-ordner> <nm6-ordner> <daten> <aus.json>"""
import glob, json, sys, numpy as np
from scipy.optimize import minimize
R, P, D, AUS = sys.argv[1:]
KB = {b['kennung']: b for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(R + '/data/bausteine/*.json'))}
MW = json.load(open(R + '/data/methodenwerte.json', encoding='utf8')); KW = json.load(open(R + '/data/kettenwerte.json', encoding='utf8'))
FK = json.load(open(R + '/data/merkmalfaktoren.json', encoding='utf8'))['faktoren']
MF = ['lernfunktion', 'interaktion', 'engagement', 'repraesentation', 'weltbezug', 'feedback', 'rolle', 'anleitung', 'aufgabe', 'fachbereich', 'ansatz', 'kategorie', 'lernzielniveau', 'handlung', 'handlungNeben', 'aufgabentyp']
FELDER = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart', 'handlung', 'bildungsstufe', 'fachbereich', 'planungsprofil', 'kette']
KERN = FELDER[:9]; OHNE = (None, '', 'keine-angabe'); NEU = ['bildungsstufe=elementar', 'planungsprofil=kita']
def mm(b):
    o = [f'{k}={v}' for k in MF for v in (b.get(k) or [])]
    o += [f"reichweite={b.get('reichweite')}", 'dauer=' + str(next((g for g in (5, 10, 20, 45) if (b.get('dauerMin') or 0) <= g), 'lang'))]
    if b.get('technik'): o.append(f"technik={b['technik']}")
    if b.get('spezialisiert'): o.append('spezialisiert=ja')
    return o
def spalten(lab, nur=None):
    return sorted({f'{k}={w}' for k, v in lab.items() if (nur is None or k in nur) for w in (v if isinstance(v, list) else [v]) if w not in OHNE})
mess = set(json.load(open(D + '/schrittwahl/form/train-3000.json', encoding='utf8')))
F = []
for l in open(P + '/daten.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d.get('split') != 'train' or not d['fall'].startswith('u-B1-') or d['fall'] in mess: continue
    lab = dict(d['labels']); lab['bildungsstufe'] = 'elementar'; lab['planungsprofil'] = 'kita'
    F.append({'fall': d['fall'], 'lab': lab})
U = {}
for l in open(D + '/urteile.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'].startswith('u-B1-'):
        u = {}
        for p in d['phasen']:
            for k, v in (p.get('u') or {}).items(): u[k] = max(u.get(k, 0), int(v))
        U[d['fall']] = u
out = {'zweck': __doc__.split('\n')[0], 'lernfaelle': len(F), 'methodenwerte': {}, 'kettenwerte': {}}
# methodenwerte
meth = sorted(MW['grund']); ix = {k: i for i, k in enumerate(meth)}
import collections
cnt = collections.Counter(c for k in meth for c in set(mm(KB[k])) if k in KB)
cols = sorted(c for c, n in cnt.items() if n >= 4); cix = {c: j for j, c in enumerate(cols)}
V = np.zeros((len(meth), len(cols)), np.float32)
for k in meth:
    if k in KB:
        for c in mm(KB[k]):
            if c in cix: V[ix[k], cix[c]] = 1
MMs = {k: set(mm(KB[k])) if k in KB else set() for k in meth}
rowv = {}
def rvec(x):
    if x not in rowv:
        g = MW['gewichte'].get(x); v = np.zeros(len(meth), np.float32)
        if g:
            for k in meth: v[ix[k]] = sum(w for c, w in g.items() if c in MMs[k])
        rowv[x] = v * FK.get(x.split('=')[0], 1)
    return rowv[x]
grund = np.array([MW['grund'][k] for k in meth], np.float32)
O, Y = [], []
for f in F:
    u = U.get(f['fall'])
    if not u: continue
    y = np.zeros(len(meth), np.float32)
    for k, v in u.items():
        if v >= 1 and k in ix: y[ix[k]] = 1.0 if v == 2 else 0.5
    if y.sum() == 0: continue
    for nur in (None, FELDER):
        O.append(grund + sum((rvec(x) for x in spalten(f['lab'], nur) if x not in NEU), np.zeros(len(meth), np.float32))); Y.append(y)
O, Y = np.array(O), np.array(Y); N = Y.sum(1, keepdims=True)
fb, fp = FK.get('bildungsstufe', 1), FK.get('planungsprofil', 1); LAM = 40.0
def lsm(s): m = s.max(1, keepdims=True); return s - m - np.log(np.exp(s - m).sum(1, keepdims=True))
def ziel(t):
    wb, wp = t[:len(cols)], t[len(cols):]
    z = O + (V @ (fb * wb + fp * wp))[None, :]
    p = lsm(z); G = np.exp(p) * N - Y; gv = G.sum(0) @ V
    return float(-(Y * p).sum() + LAM / 2 * (wb @ wb + wp @ wp)), np.concatenate([fb * gv + LAM * wb, fp * gv + LAM * wp])
def verlust(t): return ziel(t)[0] if t is not None else ziel(np.zeros(2 * len(cols)))[0]
t = minimize(ziel, np.zeros(2 * len(cols)), jac=True, method='L-BFGS-B', options={'maxiter': 400, 'maxcor': 8}).x
for name, w in zip(NEU, (t[:len(cols)], t[len(cols):])):
    z = {cols[j]: round(float(w[j]), 3) for j in np.flatnonzero(abs(w) >= 0.05)}
    if z: out['methodenwerte'][name] = z
out['methodenwerte_info'] = {'zeilen_faelle': len(O), 'spalten': len(cols), 'verlust_vorher': round(verlust(None), 1), 'verlust_nachher': round(verlust(t), 1),
                            'eintraege': {k: len(v) for k, v in out['methodenwerte'].items()}}
# kettenwerte
ketten = KW['ketten']; kx = {k: i for i, k in enumerate(ketten)}; ach = np.array(KW['achsen'], float)
Ok, yk = [], []
for f in F:
    k = f['lab'].get('kette')
    if k not in kx: continue
    z = ach.copy()
    for x in spalten({a: b for a, b in f['lab'].items() if a != 'kette'}):
        if x in NEU: continue
        g = KW['gewichte'].get(x)
        if g: z += np.array(g)
    Ok.append(z); yk.append(kx[k])
Ok = np.array(Ok); Yk = np.zeros_like(Ok); Yk[np.arange(len(yk)), yk] = 1; C = 0.01
def zk(t):
    wb, wp = t[:len(ketten)], t[len(ketten):]
    z = Ok + (wb + wp)[None, :]; p = lsm(z); G = C * (np.exp(p) - Yk).sum(0)
    return float(-C * (Yk * p).sum() + 0.5 * (wb @ wb + wp @ wp)), np.concatenate([G + wb, G + wp])
tk = minimize(zk, np.zeros(2 * len(ketten)), jac=True, method='L-BFGS-B', options={'maxiter': 5000}).x
for name, w in zip(NEU, (tk[:len(ketten)], tk[len(ketten):])): out['kettenwerte'][name] = [round(float(x), 3) for x in w]
treffer = lambda T: round(100 * float(np.mean(np.argmax(Ok + T[None, :], 1) == np.array(yk))), 1)
out['kettenwerte_info'] = {'faelle': len(Ok), 'treffer_in_stichprobe_vorher': treffer(np.zeros(len(ketten))), 'treffer_in_stichprobe_nachher': treffer(tk[:len(ketten)] + tk[len(ketten):]),
                          'staerkste': sorted(((ketten[i], round(float(tk[i] + tk[len(ketten) + i]), 2)) for i in range(len(ketten))), key=lambda x: -x[1])[:6]}
json.dump({'methodenwerte': out['methodenwerte'], 'kettenwerte': out['kettenwerte']}, open(AUS, 'w', encoding='utf8'), ensure_ascii=False)
json.dump(out, open(AUS.replace('.json', '-info.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in out.items() if k.endswith('info') or k == 'lernfaelle'}, ensure_ascii=False))
