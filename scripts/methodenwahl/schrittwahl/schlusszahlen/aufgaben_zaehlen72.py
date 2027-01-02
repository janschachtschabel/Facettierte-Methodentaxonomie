"""Auftrag 7.2: Ursachen der nicht abgedeckten Phasen aus der Einordnung gegen den heutigen Katalog (einordnen72, claude-sonnet-5-5, Stapel 30).
Ursache je Phase, in dieser Reihenfolge: (iv) organisatorisch (Pause, Aufräumen, Gruppen bilden …); (v) keine Methode passt; (iii) passende
Methode da, aber ihre Mindestdauer liegt über der Phasenzeit; (ii) passende Methode ist eine der 29 neuen (seit 24.12.); (i) passende Methode
war schon im Katalog, nur nicht zugeordnet. Passung entspricht und ähnlich getrennt ausgewiesen. Abläufe: Stichprobe je Zelle Stufe × Fachbereich
× Aufgabe, hochgerechnet mit der Zahl der nicht abgedeckten Phasen der Zelle (Gewicht = Phasen der Zelle / eingeordnete Phasen der Zelle);
Gegenproben und WLO ungewichtet. Nur Trainingsdaten.
  python zaehlen72.py <daten> <ein72.jsonl> <aus72.jsonl> <bausteine-ordner> <neu29-liste.txt> <aus.json>"""
import collections, glob, json, sys
D, EIN, AUS72, BS, NEU, OUT = sys.argv[1:]
DM = {b['kennung']: b.get('dauerMin') for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(BS + '/*.json'))}
NEU29 = set(open(NEU, encoding='utf8').read().split())
E = {d['fall']: d for d in map(json.loads, open(EIN, encoding='utf8'))}
A = {d['fall']: d for d in map(json.loads, open(AUS72, encoding='utf8'))}
AUFGABE = {'orientierung': 'einstieg-orientierung', 'erwerb': 'erarbeitung', 'verstehen': 'erarbeitung', 'problemloesen': 'erarbeitung',
           'anwendung': 'anwenden-transfer', 'konsolidierung': 'ueben-sichern', 'metakognition': 'reflektieren', 'diagnose': 'diagnose', 'organisation': 'organisation'}
STUFE = {'B1': 'elementar', 'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
# Grundgesamtheit je Zelle wie auswahl72.py
U = {}
for l in open(D + '/urteile.jsonl', encoding='utf8'):
    d = json.loads(l); U[d['fall']] = {p['nr']: {k: int(v) for k, v in (p.get('u') or {}).items()} for p in d['phasen']}
ZN = collections.Counter()
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l); s = STUFE[d['fall'].split('-')[1]]; f = (d['m'].get('fachbereich') or ['ohne-angabe'])[0]
    for p in d['phasen']:
        u = U.get(d['fall'], {}).get(p['nr'])
        if u is None: continue
        gut = [k for k, w in u.items() if w == 2]
        if not gut: ZN[f"{s}|{f}|{AUFGABE.get(p['funktion'], 'ohne-funktion')}"] += 1
def ursache(e, a):
    if a.get('organisatorisch'): return 'iv_organisatorisch'
    m = a.get('methode')
    if a.get('passung') == 'keine' or not m or m not in DM: return 'v_wirkliche_luecke'
    mi = e.get('minuten') if e['quelle'] == 'ablauf' else a.get('minuten')
    if mi is not None and DM.get(m) and DM[m] > mi: return 'iii_zu_lang'
    return 'ii_neue_29' if m in NEU29 else 'i_nur_nicht_zugeordnet'
U5 = ['i_nur_nicht_zugeordnet', 'ii_neue_29', 'iii_zu_lang', 'iv_organisatorisch', 'v_wirkliche_luecke']
def tafel(rows, w=None):
    c = collections.Counter(); cp = collections.Counter(); n = 0.0
    for f in rows:
        g = w(f) if w else 1.0; u = ursache(E[f], A[f]); c[u] += g; n += g
        if u in ('i_nur_nicht_zugeordnet', 'ii_neue_29', 'iii_zu_lang'): cp[f"{u}|{A[f]['passung']}"] += g
    return {'phasen': len(rows), 'gewicht': round(n, 1), 'anteil': {k: round(100 * c[k] / n, 1) if n else None for k in U5},
            'davon_entspricht': {k: round(100 * cp[f'{k}|entspricht'] / n, 1) if n else None for k in U5[:3]}}
fs = [f for f in A if f in E]
ab = [f for f in fs if E[f]['quelle'] == 'ablauf' and E[f]['art'] == 'luecke']
NZ = collections.Counter(E[f]['zelle'] for f in ab)
gew = lambda f: ZN[E[f]['zelle']] / NZ[E[f]['zelle']]
out = {'zweck': __doc__.split('\n')[0], 'erklaerung': ' '.join(x.strip() for x in __doc__.split('\n')[1:6]), 'eingeordnet': len(fs), 'eingabe': len(E),
       'ablaeufe_luecken_hochgerechnet': tafel(ab, gew), 'ablaeufe_luecken_stichprobe': tafel(ab),
       'gegenproben': {k: tafel([f for f in fs if E[f]['art'] == 'gegenprobe' and E[f]['kategorie'] == k]) for k in ('leer_kandidat_passt_gut', 'vorhanden_passt_gut')},
       'wlo': tafel([f for f in fs if E[f]['quelle'] == 'wlo'])}
for i, name in ((0, 'je_stufe'), (1, 'je_fachbereich'), (2, 'je_aufgabe')):
    gr = collections.defaultdict(list)
    for f in ab: gr[E[f]['zelle'].split('|')[i]].append(f)
    out[name] = {k: tafel(v, gew) for k, v in sorted(gr.items())}
neu = collections.Counter(A[f]['methode'] for f in ab if ursache(E[f], A[f]) == 'ii_neue_29')
out['neue_29_haeufigste'] = dict(neu.most_common(15))
out['wirkliche_luecke_handlungen_haeufigste'] = dict(collections.Counter(' '.join(str(A[f].get('handlung') or '').lower().split()) for f in ab if ursache(E[f], A[f]) == 'v_wirkliche_luecke').most_common(40))
out['zu_lang_methoden_haeufigste'] = dict(collections.Counter(A[f]['methode'] for f in ab if ursache(E[f], A[f]) == 'iii_zu_lang').most_common(20))
json.dump(out, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps({k: out[k] for k in ('eingeordnet', 'ablaeufe_luecken_hochgerechnet', 'ablaeufe_luecken_stichprobe', 'wlo', 'gegenproben')}, ensure_ascii=False))
