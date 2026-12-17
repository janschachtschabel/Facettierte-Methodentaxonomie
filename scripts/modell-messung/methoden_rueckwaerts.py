"""Rückwärtsanalyse der Methodenzuordnung (2026-12-17): wo wählt die Engine am Methoden-Gold daneben und warum?

    npx tsx scripts/modell-messung/methoden_rueckwaerts.mts /tmp/rueck.jsonl
    python3 scripts/modell-messung/methoden_rueckwaerts.py /tmp/rueck.jsonl

1. Fehlwahlen nach Rang der ersten akzeptablen Methode in der Kandidatenreihe der Engine (knapp daneben / weit / fehlt).
2. Knapp daneben (akzeptable Methode auf Rang 2–3): welche Merkmale hat die akzeptable Methode, die gewählte nicht, und
   umgekehrt (Vorzeichentest je Merkmal über die Fälle); Merkmale wie im Parameterbericht, dazu die Stundenmerkmale
   des Szenarios über die gelernten Paare (methoden_werte.py).
3. Akzeptable Methode nicht unter den ersten 15: warum (nicht im Katalog, Stufe, Dauer, Lernfunktion).
"""
import collections, json, os, sys
import scipy.stats as st

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
_src = open(os.path.join(ROOT, 'scripts/modell-messung/methoden_parameter.py'), encoding='utf8').read()
exec(_src[:_src.index('\nzeilen = []')])  # noqa: S102 – Lade- und Merkmalsteil des Parameterberichts
R = [json.loads(l) for l in open(sys.argv[1])]
SM = {json.loads(l)['scenarioId']: json.loads(l) for l in open(os.path.join(ROOT, 'evaluation/method-selection/gold/stundenmerkmale-haiku.jsonl'))}
rolle_von = {(s['fall'], s['schritt']): s['rolle'] for s in paare['schritte']}
fehl = [r for r in R if r['wahl'] and r['wahl'] not in r['akzeptabel']]
print(f'{len(R)} Schritte, akzeptabel gewählt {sum(r["wahl"] in r["akzeptabel"] for r in R)}, daneben {len(fehl)}\n')
klasse = collections.Counter('knapp (Rang 2–3)' if 1 <= r['rangAkzeptabel'] <= 2 else 'weit (Rang 4–15)' if r['rangAkzeptabel'] >= 3
                             else 'fehlt in den ersten 15' if r['rangAkzeptabel'] < 0 else 'Rang 1, später ersetzt' for r in fehl)
print('| Fehlwahl | Schritte |\n|---|---:|')
for k, v in klasse.most_common():
    print(f'| {k} | {v} |')

knapp = [r for r in fehl if 1 <= r['rangAkzeptabel'] <= 9]
plus, minus = collections.Counter(), collections.Counter()
for r in knapp:
    kette = ketten[r['kette']]
    schritt = next(x for x in kette['schritte'] if x['id'] == r['schritt'])
    rolle = rolle_von.get((r['fall'], r['schritt']), r['rolle'])
    alt = r['reihe'][r['rangAkzeptabel']]
    fa, fw = set(merkmale(B[alt], schritt, rolle)), set(merkmale(B[r['wahl']], schritt, rolle))
    sm = SM[r['fall']]
    for f in ('arbeitsgegenstand', 'hauptarbeitsform'):
        fa |= {f'{f}={sm[f]}×' + m for m in fa if m.split('=')[0] in ('kategorie', 'handlung')}
        fw |= {f'{f}={sm[f]}×' + m for m in fw if m.split('=')[0] in ('kategorie', 'handlung')}
    for m in fa - fw:
        plus[m] += 1
    for m in fw - fa:
        minus[m] += 1
print(f'\nKnapp und weit daneben ({len(knapp)} Schritte): Merkmal hat nur die akzeptable (+) bzw. nur die gewählte Methode (−).\n')
print('| Merkmal | + | − | p (Vorzeichentest) |\n|---|---:|---:|---:|')
zeilen_ = []
for m in set(plus) | set(minus):
    a, b = plus[m], minus[m]
    if a + b >= 8:
        zeilen_.append((st.binomtest(a, a + b).pvalue, m, a, b))
for p, m, a, b in sorted(zeilen_)[:30]:
    print(f'| {m} | {a} | {b} | {p:.3f} |')

print('\nAkzeptable Methode nicht unter den ersten 15:\n')
for r in fehl:
    if r['rangAkzeptabel'] >= 0:
        continue
    kette = ketten[r['kette']]
    schritt = next(x for x in kette['schritte'] if x['id'] == r['schritt'])
    pool = next((s['pool'] for s in paare['schritte'] if s['fall'] == r['fall'] and s['schritt'] == r['schritt']), [])
    gruende = []
    for k in r['akzeptabel']:
        if k not in B:
            gruende.append(f'{k}: nicht im Katalog')
        elif k not in pool:
            gruende.append(f'{k}: Lernfunktion {B[k].get("lernfunktion")} ≠ Schritt {schritt.get("funktion")}')
        else:
            gruende.append(f'{k}: im Pool, Dauer {B[k].get("dauerMin")}–{B[k].get("dauerMax")}, Stufe ab {B[k].get("mindestKlasse")}')
    print(f'- {r["fall"]} {r["kette"]}/{r["schritt"]} ({r["rolle"]}), gewählt {r["wahl"]}: ' + '; '.join(gruende[:4]))
