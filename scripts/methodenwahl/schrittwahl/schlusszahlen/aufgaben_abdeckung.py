"""Auftrag 7.1 (ohne neue Urteile): Abdeckung je Phase an allen 27.826 Trainingsabläufen und den WLO-Trainingsbeiträgen mit Einteilung je Phase.
Vorhanden = alte Zuordnung (verwendet, Datensatz v2.0); passt gut = Nachbewertung 29./30.12. (Kandidaten aus dem vollen Katalog, Urteil 2).
Kategorien: vorhanden_passt_gut, vorhanden_anderer_passt_gut, vorhanden_ohne_passt_gut, leer_kandidat_passt_gut, leer_ohne_passt_gut;
dazu gut_aber_zu_kurz = jede Methode mit „passt gut“ hat eine Mindestdauer über der Phasenzeit. WLO: nur passt_gut / ohne_passt_gut.
  python zaehlen71.py <daten> <phasen-train.parquet> <bausteine-ordner> <aus.json>"""
import collections, glob, json, sys
import pyarrow.parquet as pq
D, PQ, BS, OUT = sys.argv[1:]
AUFGABE = {'orientierung': 'einstieg-orientierung', 'erwerb': 'erarbeitung', 'verstehen': 'erarbeitung', 'problemloesen': 'erarbeitung',
           'anwendung': 'anwenden-transfer', 'konsolidierung': 'ueben-sichern', 'metakognition': 'reflektieren', 'diagnose': 'diagnose', 'organisation': 'organisation'}
STUFE = {'B1': 'elementar', 'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
DM = {b['kennung']: b.get('dauerMin') for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(BS + '/*.json'))}
t = pq.read_table(PQ, columns=['plan', 'nr', 'minuten']).to_pydict()
MI = {('u-' + p, int(n)): (None if m is None or m != m else float(m)) for p, n, m in zip(t['plan'], t['nr'], t['minuten'])}; del t
U = {}
for l in open(D + '/urteile.jsonl', encoding='utf8'):
    d = json.loads(l); U[d['fall']] = {p['nr']: {k: int(v) for k, v in (p.get('u') or {}).items()} for p in d['phasen']}
Z = collections.defaultdict(collections.Counter)
def buche(q, s, f, a, kat, kurz):
    for k in [(q, 'stufe_aufgabe', s, '', a), (q, 'fach_aufgabe', '', f, a), (q, 'stufe_fach', s, f, ''), (q, 'stufe_fach_aufgabe', s, f, a), (q, 'gesamt', '', '', '')]:
        Z[k][kat] += 1; Z[k]['phasen'] += 1; Z[k]['gut_aber_zu_kurz'] += kurz
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l); s = STUFE[d['fall'].split('-')[1]]; f = (d['m'].get('fachbereich') or ['ohne-angabe'])[0]
    for p in d['phasen']:
        a = AUFGABE.get(p['funktion'], 'ohne-funktion'); u = U.get(d['fall'], {}).get(p['nr'])
        if u is None: buche('ablauf', s, f, a, 'ohne_nachbewertung', 0); continue
        v = p['verwendet'] or []; gut = [k for k, w in u.items() if w == 2]; m = MI.get((d['fall'], p['nr']))
        kat = ('vorhanden_passt_gut' if any(k in gut for k in v) else 'vorhanden_anderer_passt_gut' if gut else 'vorhanden_ohne_passt_gut') if v else ('leer_kandidat_passt_gut' if gut else 'leer_ohne_passt_gut')
        kurz = int(bool(gut) and m is not None and all(DM.get(k) and DM[k] > m for k in gut))
        buche('ablauf', s, f, a, kat, kurz)
W = set(json.load(open(D + '/schrittwahl/form/gs-wlo.json'))); WM = {}
for i in range(5):
    for l in open(f'{D}/einfluss/falten-a2/faelle-{i}.jsonl', encoding='utf8'):
        c = json.loads(l)
        if c['fall'] in W: WM[c['fall']] = ((c['m'].get('bildungsstufe') or ['ohne-angabe'])[0], (c['m'].get('fachbereich') or ['ohne-angabe'])[0])
nw = 0
for l in open(D + '/wlo-phasen/alle-urteile.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] not in W: continue
    nw += 1; s, f = WM.get(d['fall'], ('ohne-angabe', 'ohne-angabe'))
    for p in d['phasen']:
        buche('wlo', s, f, AUFGABE.get(p.get('lf'), 'ohne-funktion'), 'passt_gut' if any(v == 2 for v in (p.get('u') or {}).values()) else 'ohne_passt_gut', 0)
zellen = []
for (q, art, s, f, a), c in sorted(Z.items()):
    if art == 'stufe_fach_aufgabe' and c['phasen'] < 30: continue
    if q == 'wlo' and c['phasen'] < 30: continue
    zellen.append({'quelle': q, 'art': art, 'stufe': s, 'fachbereich': f, 'aufgabe': a, 'phasen': c['phasen'],
                   **{k: round(100 * v / c['phasen'], 1) for k, v in c.items() if k != 'phasen'}})
json.dump({'zweck': __doc__.split('\n')[0], 'erklaerung': __doc__.split('\n')[1:5], 'wlo_beitraege_mit_einteilung': nw, 'angaben': 'Prozent der Phasen je Zelle; Zellen Stufe×Fach×Aufgabe und WLO nur ab 30 Phasen',
           'zellen': zellen}, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for z in zellen:
    if z['art'] in ('gesamt', 'stufe_aufgabe') and (z['art'] == 'gesamt' or z['quelle'] == 'ablauf'): print(z)
