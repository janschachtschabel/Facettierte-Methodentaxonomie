"""Auftrag 6b/6c: Einstiege zusammenfassen und zählen. Nur Bezeichnungen und Zahlen.
  python einstiege_eval.py <ein.jsonl> <aus.jsonl> <zuordnung.json> <katalog.json> <aus.json>"""
import json, sys, collections, statistics as st
EI, AU, ZU, KA, OUT = sys.argv[1:]
E = {d['fall']: d for d in map(json.loads, open(EI, encoding='utf8'))}
A = {d['fall']: d for d in map(json.loads, open(AU, encoding='utf8'))}
Z = json.load(open(ZU, encoding='utf8')); K = json.load(open(KA, encoding='utf8'))
def art(e, a):
    m = e['minuten'] if e['quelle'] == 'ablauf' else a.get('minuten')
    if a['passung'] == 'keine': return 'keine', m
    dm = K.get(a['methode'], {}).get('dauerMin')
    if m is not None and dm is not None and dm > m: return 'nur_laenger', m
    return a['passung'], m
BER = ['elementar', 'primar', 'sek1', 'sek2', 'berufsbildung', 'hochschule', 'erwachsenenbildung']
def zaehle(sel):
    g = collections.defaultdict(lambda: {'n': 0, 'keine': 0, 'nur_laenger': 0, 'aehnlich': 0, 'entspricht': 0, 'minuten': [], 'je_bereich': collections.Counter(), 'methoden': collections.Counter()})
    tot = collections.Counter(); ges = collections.Counter()
    for f, e in E.items():
        if not sel(e) or f not in A: continue
        a = A[f]; grp = Z[a['handlung'].strip()]; x, m = art(e, a); r = g[grp]
        r['n'] += 1; r[x] += 1; r['je_bereich'][e['bereich']] += 1; tot[e['bereich']] += 1; ges[x] += 1
        if m is not None: r['minuten'].append(m)
        if a.get('methode'): r['methoden'][a['methode']] += 1
    o = {}
    for grp, r in sorted(g.items(), key=lambda kv: -kv[1]['n']):
        o[grp] = {'phasen': r['n'], 'ohne_passende_methode': r['keine'], 'nur_laengere_methode': r['nur_laenger'], 'nur_aehnlich': r['aehnlich'], 'entspricht': r['entspricht'],
                  'dauer_median_min': st.median(r['minuten']) if r['minuten'] else None, 'je_bereich': dict(r['je_bereich']),
                  'haeufigste_katalogmethoden': dict(r['methoden'].most_common(3))}
    return {'phasen': sum(tot.values()), 'je_bereich': dict(tot), 'passung': dict(ges), 'gruppen': o}
out = {'zweck': 'Auftrag 6: Was geschieht in der ersten Phase? Offen eingeordnet (claude-sonnet-5-5, Aufwand niedrig) mit Handlung, bester Katalogmethode (424 Methoden ohne Hilfen, mit Mindest- und Höchstdauer) und Passung; Bezeichnungen danach in 40 Gruppen zusammengefasst. Nur Trainingsdaten.',
       'auswahl': {'ablaeufe': '3.000 Trainingsabläufe (Seed 42), erste Phase mit höchstens 10 Minuten, je Bildungsbereich bis zu 100 (Seed 42)', 'wlo': '200 der 1.113 WLO-Trainingsbeiträge (Seed 42), erste Phase vom Modell bestimmt, Dauer nur wenn genannt', 'stumm': 'erste Phase aller 202 Trainingsabläufe, deren Plan (A1 mit Profil aus Stufe, 84d5cce5) den stummen Impuls hat'},
       'zaehlweise': {'ohne_passende_methode': 'Passung „keine“', 'nur_laengere_methode': 'Methode entspricht oder ist ähnlich, aber ihre Mindestdauer liegt über der Phasenzeit', 'nur_aehnlich': 'Methode nur ähnlich, Dauer passt oder unbekannt'},
       'ablaeufe': zaehle(lambda e: e['quelle'] == 'ablauf' and 'stichprobe' in e['auswahl']),
       'wlo': zaehle(lambda e: e['quelle'] == 'wlo'),
       'stummer_impuls_im_plan': zaehle(lambda e: 'stumm' in e['auswahl'])}
json.dump(out, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for k in ('ablaeufe', 'wlo', 'stummer_impuls_im_plan'):
    o = out[k]; print('==', k, o['phasen'], o['passung'])
    for g, r in list(o['gruppen'].items())[:14]: print(f"  {g}: {r['phasen']} keine {r['ohne_passende_methode']} länger {r['nur_laengere_methode']} ähnlich {r['nur_aehnlich']} Dauer {r['dauer_median_min']} {r['haeufigste_katalogmethoden']}")
