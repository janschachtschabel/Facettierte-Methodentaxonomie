"""7.4: Was die App wegen der Dauer aussortiert. planeAblauf mit Schrittspur (A1 mit Profil aus Stufe; WLO mit Gs, Abläufe wie 4b heute).
Ziele je Fall: WLO die verwendeten Methoden (ohne Großformen), Abläufe die verwendeten Methoden mit „passt gut“. Je Ziel der beste Stand:
im Plan; nur wegen der Dauer zurückgestellt (Kandidat eines Schritts, dessen einzige Gründe Schrittzeit oder Gesamtzeit sind);
aus anderen Gründen zurückgestellt; Kandidat ohne Grund, aber nicht gewählt; kein Kandidat. Je Stufe und Rolle des Schritts.
nur_dauer_vor_gewaehlter: dabei mit höherem Wert als die gewählte Methode des Schritts. Vorbehalt: Die Dauer wirkt auch weich im Rang; das zählt hier nicht.
  python dauer74.py <daten> <luecken-ordner> <bausteine-ordner> <aus.json>"""
import collections, glob, json, sys
D, L, BS, AUS = sys.argv[1:]
KB = {b['kennung']: b for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(BS + '/*.json'))}
G = {k for k, b in KB.items() if b.get('reichweite') in ('r3', 'r4') and b.get('eintragsart') != 'hilfe'}
STUFE = {'B1': 'elementar', 'B2': 'primar', 'B3': 'erwachsenenbildung', 'B4': 'berufsbildung', 'B5': 'sek2', 'B6': 'sek1', 'B7': 'hochschule'}
ZIEL = {}; ST = {}
for i in range(5):
    for l in open(f'{D}/einfluss/falten-a2/faelle-{i}.jsonl', encoding='utf8'):
        c = json.loads(l); ZIEL[c['fall']] = [k for k in c['methoden'] if k not in G]; ST[c['fall']] = (c['m'].get('bildungsstufe') or ['ohne-angabe'])[0]
sp_train = {json.loads(l)['fall'] for l in open(L + '/spur-train.jsonl', encoding='utf8')}
U = {}
for l in open(D + '/urteile.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in sp_train: U[d['fall']] = {p['nr']: {k: int(v) for k, v in (p.get('u') or {}).items()} for p in d['phasen']}
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'] in sp_train:
        ZIEL[d['fall']] = sorted({k for p in d['phasen'] for k in (p['verwendet'] or []) if U.get(d['fall'], {}).get(p['nr'], {}).get(k) == 2})
        ST[d['fall']] = STUFE[d['fall'].split('-')[1]]
ORD = ['im_plan', 'nur_dauer_vor_gewaehlter', 'nur_dauer_zurueck', 'andere_gruende', 'kandidat_nicht_gewaehlt', 'kein_kandidat']
def auswerten(datei):
    Z = collections.defaultdict(collections.Counter); GR = collections.Counter()
    for l in open(datei, encoding='utf8'):
        d = json.loads(l); f = d['fall']; s = ST.get(f, 'ohne-angabe'); plan = set(d['plan'])
        rolle = {x['schritt']: (x.get('rolle') or 'ohne') for x in d.get('schrittliste') or []}
        for t in ZIEL.get(f, []):
            best = ('kein_kandidat', 'ohne')
            for x in d.get('sspur') or []:
                for k, gr, w, dm, verw in x['kand']:
                    if k != t: continue
                    ro = rolle.get(x['s'], 'ohne'); ro = 'einstieg' if ro == 'rand' and x['i'] == 0 else 'abschluss' if ro == 'rand' else ro
                    if t in plan: st_ = 'im_plan'
                    elif gr and set(gr) <= {'schrittzeit', 'zeit'}:
                        wg = next((c[2] for c in x['kand'] if c[0] == x['gewaehlt']), None)
                        st_ = 'nur_dauer_vor_gewaehlter' if w is not None and wg is not None and w > wg else 'nur_dauer_zurueck'; GR['+'.join(sorted(gr))] += 1
                    elif gr: st_ = 'andere_gruende'
                    else: st_ = 'kandidat_nicht_gewaehlt'
                    if ORD.index(st_) < ORD.index(best[0]): best = (st_, ro)
            if t in plan and best[0] != 'im_plan': best = ('im_plan', best[1])
            for k in (('alle', '', ''), ('stufe', s, ''), ('rolle', '', best[1]), ('stufe_rolle', s, best[1])): Z[k][best[0]] += 1
    out = []
    for (art, s, ro), c in sorted(Z.items()):
        n = sum(c.values())
        if art == 'stufe_rolle' and n < 30: continue
        out.append({'art': art, 'stufe': s, 'rolle': ro, 'ziele': n, **{k: round(100 * c[k] / n, 1) for k in ORD}})
    return {'zellen': out, 'dauergruende': dict(GR)}
res = {'zweck': __doc__.split('\n')[0], 'erklaerung': __doc__.split('\n')[1:5], 'wlo': auswerten(L + '/spur-wlo.jsonl'), 'ablaeufe': auswerten(L + '/spur-train.jsonl')}
json.dump(res, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for q in ('wlo', 'ablaeufe'):
    for z in res[q]['zellen']:
        if z['art'] in ('alle', 'stufe', 'rolle'): print(q, z)
    print(q, res[q]['dauergruende'])
