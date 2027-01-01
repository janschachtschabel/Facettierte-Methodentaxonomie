"""G5-Zeit: Woran scheitern verwendete Methoden, die nicht im Plan stehen? Getrennt nach Schrittzeit (passtSchritt, Faktor
1,5), restlicher Stundenzeit (passtZeit, hardCap) und angenommener Dauer (ohne Zeitangabe rechnet die App mit 45 Minuten).
Nur Zählungen.

  python g5_zeit_zaehlung.py <lehr.jsonl> <falten-a2> <aus.json>

<lehr.jsonl> aus l7_lehrdaten.mts --satz=wlo --ohnedauer (mit lokalem Messpunkt „zeit“ je Kandidat). Je verwendete
Einzelmethode (ohne r3/r4) eines Beitrags, die nicht im Plan steht, über die Schritte, deren Lernfunktion zu ihr passt:
frei (frei, aber nicht gewählt) vor nur Schrittzeit (frei ohne die Schrittzeit) vor Stundenzeit (die restliche Stundenzeit
sperrt, die Schrittzeit auch oder nicht) vor andere Sperre (eine Regel außer der Zeit; dabei, ob auch die Zeit sperrt) vor
kein Kandidat (an keinem passenden Schritt unter den Kandidaten) vor kein passender Schritt.
"""
import collections
import glob
import json
import os
import sys

lp, ordner, aus = sys.argv[1:4]
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
LF, gross = {}, set()
for p in glob.glob(os.path.join(REPO, 'data', 'bausteine', '*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        LF[b['kennung']] = set(b.get('lernfunktion') or [])
        if b.get('reichweite') in ('r3', 'r4') or b.get('eintragsart') == 'hilfe':
            gross.add(b['kennung'])
METH = {c['fall']: c['methoden'] for f in range(5) for c in zeilen(os.path.join(ordner, f'faelle-{f}.jsonl'))}
ORDNUNG = ['im_plan', 'frei', 'nur_schrittzeit', 'stundenzeit', 'andere_sperre_mit_zeit', 'andere_sperre_ohne_zeit', 'kein_kandidat', 'kein_passender_schritt']
Z = {'bekannt': collections.Counter(), 'angenommen_45': collections.Counter()}
je_methode = collections.defaultdict(collections.Counter)
faelle = collections.Counter()
for x in (json.loads(z) for z in open(lp, encoding="utf8") if z.strip()):
    dauer = 'bekannt' if x.get('zeit') else 'angenommen_45'
    faelle[dauer] += 1
    plan = {k for _, k in x['schrittplan']}
    for k in set(METH.get(x['fall'], [])) - gross:
        if k not in LF:
            continue
        if k in plan:
            st = 'im_plan'
        else:
            arten = set()
            for s in x['schritte']:
                le = s.get('lehr')
                if not le:
                    continue
                fn = set(le['funktion'] if isinstance(le['funktion'], list) else [le['funktion']])
                if not fn & LF[k]:
                    continue
                z = le.get('zeit', {}).get(k)
                if z is None:
                    arten.add('kein_kandidat')
                    continue
                _, ps, pz, andere = z
                if andere:
                    arten.add('andere_sperre_mit_zeit' if not (ps and pz) else 'andere_sperre_ohne_zeit')
                elif k not in le['fest']:
                    arten.add('frei')
                elif not pz:
                    arten.add('stundenzeit')
                elif not ps:
                    arten.add('nur_schrittzeit')
            st = min(arten, key=ORDNUNG.index) if arten else 'kein_passender_schritt'
        Z[dauer][st] += 1
        if st in ('nur_schrittzeit', 'stundenzeit'):
            je_methode[k][st] += 1
gesamt = Z['bekannt'] + Z['angenommen_45']
erg = {'hinweis': 'G5-Zeit: verwendete Einzelmethoden der WLO-Trainingsbeiträge (offen, ohne D2 und L3), App mit M1 und Text; '
                  'Rechnung scripts/methodenwahl/schrittwahl/gewichte/g5_zeit_zaehlung.py', 'faelle': dict(faelle),
       'verwendete_methoden': {d: {k: Z[d][k] for k in ORDNUNG} for d in Z}, 'gesamt': {k: gesamt[k] for k in ORDNUNG},
       'zeit_haeufigste_methoden': {k: dict(v) for k, v in sorted(je_methode.items(), key=lambda z: -sum(z[1].values()))[:25]}}
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps({k: erg[k] for k in ('faelle', 'verwendete_methoden', 'gesamt')}, ensure_ascii=False, indent=1))
print(list(erg['zeit_haeufigste_methoden'].items())[:15])
