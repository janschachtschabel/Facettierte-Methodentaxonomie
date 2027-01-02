"""5-neu (d): lückenfeste Methodenwerte und Elementgewichte, fünf Falten wie einfluss_nb.py falten (gleiche Falten nach Anbieter).
Heute lernt jede Falte jeden Lernfall zweimal: vollständig und als Kopie nur mit den Kernfeldern (alle_koepfe.mit_kopie).
  F1: dazu je WLO-Lernfall der Trainingsbeiträge eine dritte Kopie mit den Lücken der strengen Lesung (Köpfe des Lesers, die Gg belegt, Gs nicht).
  F2: die Kern-Kopie wird durch eine Lückenkopie ersetzt: WLO mit den Lücken der strengen Lesung, Abläufe mit künstlichen Lücken
      (je Kopf mit der an WLO gemessenen Rate, Seed 42). Gleich viele Lernfälle wie heute.
Nur Trainingsbeiträge (gs-wlo.json) bekommen eine Lückenkopie; alle übrigen Fälle wie heute.
  python d_falten.py <F1|F2> <ausordner> <gs-wlo.json> <raten.json> <koepfe.json>
Braucht FMT_NB_DATEN, FMT_NB_PAKET und FMT_NB_LAUF (Ordner mit einfluss_nb.py und tabellen_nb.py)."""
import json, os, random, sys
NB = os.environ.get('FMT_NB_LAUF', os.path.join(os.path.dirname(__file__), '..', '..', 'nachbewertung', 'lauf'))
sys.path.insert(0, NB)
import einfluss_nb as EN  # noqa: E402
M, AK, EM, T, np = EN.M, EN.AK, EN.EM, EN.T, EN.np
import tabellen_nb as TB  # noqa: E402
FASS, ordner, GS, RA, KO = sys.argv[1:6]
KA = 'keine-angabe'; RAHMEN = {'kette', 'bildungsstufe', 'fachbereich'}
gs = json.load(open(GS)); rate = json.load(open(RA)); leser = [k for k in json.load(open(KO, encoding='utf8'))['ziele'] if k not in RAHMEN]
elname = {k: EM.NAME.get(k, k) for k in leser}
def luecken_wlo(f):
    g = gs[f['fall']]; weg = {elname[k] for k in leser if not any(x and x != KA for x in g.get(k, []))}
    return {**f, 'fall': f['fall'] + '#luecke', 'e': {k: v for k, v in f['e'].items() if k not in weg or k == 'fach'}}
R = random.Random(42)
def luecken_abl(f):
    weg = {elname[k] for k in leser if R.random() < rate.get(k, 0.0)}
    return {**f, 'fall': f['fall'] + '#luecke', 'e': {k: v for k, v in f['e'].items() if k not in weg or k == 'fach'}}
def kopie(faelle, wlo):
    faelle = list(faelle)
    if FASS == 'F1':
        return AK.mit_kopie(faelle) + ([luecken_wlo(f) for f in faelle if f['fall'] in gs] if wlo else [])
    if not wlo:
        return faelle + [luecken_abl(f) for f in faelle]
    kern = {f['fall']: k for f, k in zip(faelle, AK.nur_kern(faelle, T.FELDER))}
    return faelle + [luecken_wlo(f) if f['fall'] in gs else {**kern[f['fall']], 'fall': f['fall'] + '#kern'} for f in faelle]
os.makedirs(ordner, exist_ok=True)
katalog = json.load(open(os.path.join(M.E, 'katalog.json'), encoding='utf8'))
ed = json.load(open(os.path.join(M.W, 'data/elementmerkmale.json'), encoding='utf8'))
profile, el_merkmale = ed['elemente'], [m['id'] for m in ed['merkmale']]
phasen_teil = json.load(open(os.path.join(M.W, 'data/methodenwerte.json'), encoding='utf8'))['phasen']
A = EM.faelle_laden(M.E, M.ORDNER, M.HEUTE); fa = {f['fall'] for f in A}
B = AK.mit_fach([f for f in EM.faelle_laden(M.E, M.ORDNER, M.HEUTE + ',' + M.DAZU) if f['fall'] in fa], AK.fach_je_fall(os.path.join(M.E, 'fach.jsonl')))
ordnung = {f['fall']: i for i, f in enumerate(A)}; B.sort(key=lambda f: ordnung[f['fall']])
M.mit_paket(B)
uw = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in M.zeilen(os.path.join(M.D, 'urteile-wlo.jsonl'))}
for f in B: f['urteil'] = uw.get(f['fall'])
ort = T.falten(B)
AB = M.ablaeufe_laden(M.NM6 + 'daten.jsonl', 'faelle.jsonl', 'urteile.jsonl')
AB_ziel = kopie(M.ziel_setzen(AB, 'passt'), False)
neu = sorted(({k for f in B for k in f['e']} | {k for f in AB for k in f['e']}) - set(T.FELDER))
M.log(FASS, 'Abläufe', len(AB_ziel), 'WLO', len(B), 'davon mit Lesung streng', sum(f['fall'] in gs for f in B))
for i in range(5):
    lern, pruef = [f for f, o in zip(B, ort) if o != i], [f for f, o in zip(B, ort) if o == i]
    wl = kopie(M.ziel_setzen(lern, 'passt'), True)
    m = M.bau(AB_ziel + wl, katalog, neu)
    ortw = T.falten(wl, 3)
    grund = np.zeros((len(wl), len(m.methoden)), np.float32)
    for j in range(3):
        mj = M.bau(AB_ziel + [f for f, o in zip(wl, ortw) if o != j], katalog, neu)
        w = mj.werte(EM.mit_e([f for f, o in zip(wl, ortw) if o == j]))
        ixj = {k: c for c, k in enumerate(mj.methoden)}
        grund[ortw == j] = np.stack([w[:, ixj[k]] if k in ixj else w.min(1) for k in m.methoden], 1)
    u = M.elementteil(wl, wl, m.methoden, profile, el_merkmale, grund)
    t = m.tabelle(EM.mit_e(AB_ziel + wl), katalog, phasen_teil)
    json.dump(t, open(os.path.join(ordner, f'werte-{i}.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
    json.dump({'arten': {'methode': TB.gewichte(u, el_merkmale)}}, open(os.path.join(ordner, f'elementgewichte-{i}.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    json.dump(sorted(f['fall'] for f in pruef), open(os.path.join(ordner, f'pruef-{i}.json'), 'w'))
    M.log(FASS, 'Falte', i, len(t['gewichte']), 'Einträge', len(wl), 'WLO-Lernzeilen')
