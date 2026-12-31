"""Eingänge für die offenen WLO-Beiträge ohne sicher zugeordnete Methode (PLAN.md, WLO je Phase, Ergänzung 11:20).

  python wlo_ohne.py   -> $FMT_NB_DATEN/faelle-wlo-ohne.jsonl, texte-wlo-ohne.jsonl
Gleiche Köpfe und Merkmale wie bau.py (WLO-Teil); nur Teil offen, nie test/luecke; verwendete Methoden leer.
"""
import collections, csv, glob, json, os, sys
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, '..', 'nachbewertung', 'lauf'))
import orte  # noqa: E402
AUS, REPO, WP = orte.daten() + '/', orte.WURZEL, orte.ort('FMT_NB_WLO_PRAXIS')
PAKET = orte.ort('FMT_NB_PAKET') + 'daten.jsonl'
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
listen = lambda labels: {k: (v if isinstance(v, list) else [v]) for k, v in labels.items() if v not in (None, [], '')}
glatt = lambda t: ' '.join(str(t or '').split())

paket = {d['fall']: d for d in zeilen(PAKET) if d['split'] == 'train' and d['fall'].startswith('x-')}
d2 = {d['fall'] for d in zeilen(REPO + 'evaluation/kettenfix/parameterlisten/lesungen/D2.jsonl')}
lesung = collections.defaultdict(dict)
for p in sorted(glob.glob(REPO + 'evaluation/merkmale-texte/lesungen/GE-G?.jsonl')):
    for d in zeilen(p):
        if d['fall'].startswith('x-'):
            lesung[d['fall']].update({k: w for k, (w, _g) in d['m'].items()})
auswahl = {z['fall']: z for z in csv.DictReader(open(REPO + 'scripts/wlo-praxis/daten/auswertung-auswahl.csv', encoding='utf8'))}
korpus = {z['wlo_id']: z for z in csv.DictReader(open(REPO + 'scripts/wlo-praxis/daten/korpus.csv', encoding='utf8'))}
dauer = {}
for p in sorted(glob.glob(REPO + 'scripts/wlo-praxis/daten/bewertung/b*.jsonl')):
    for d in zeilen(p):
        if (d.get('eingabe') or {}).get('dauer_min'):
            dauer[d['wlo_id']] = d['eingabe']['dauer_min']
schon = {d['fall'] for d in zeilen(AUS + 'faelle-wlo.jsonl')}
wf, wt = [], []
for d in zeilen(WP + 'auswertung/ergebnis.jsonl'):
    fall = d['fall']
    if auswahl.get(fall, {}).get('teil') != 'offen' or fall in schon:
        continue
    if fall in paket:
        m, q = listen(paket[fall]['labels']), 'paket'
    else:
        basis = {**(d.get('merkmale') or {}), **(d.get('weitere') or {})}
        basis.update(lesung.get(fall, {}))
        m, q = listen(basis), 'lesung' if fall in lesung else 'ergebnis'
    wid = auswahl[fall]['wlo_id']
    k = korpus.get(wid, {})
    wf.append({'fall': fall, 'm': m, 'd2': fall in d2, 'quelle_koepfe': q, 'art': d.get('art'), 'ohne_methode': True,
               'phasen': [{'nr': 0, 'funktion': None, 'verwendet': []}], 'verwendet': []})
    wt.append({'fall': fall, 'kopf': (f'Bildungsstufe: {(d.get("weitere") or {}).get("bildungsstufe") or k.get("stufe") or "keine Angabe"}; Fach: {k.get("fach") or "keine Angabe"}; '
                                      f'Dauer: {str(dauer[wid]) + " min" if wid in dauer else "keine Angabe"}; Kette: {(m.get("kette") or ["keine"])[0]}; '
                                      f'Art: {d.get("art")}; Titel: {glatt(k.get("titel"))}; Ziel (Anfrage): {glatt(d.get("anfrage"))}'),
               'phasen': [{'nr': 0, 'text': None}]})
for name, xs in (('faelle-wlo-ohne.jsonl', wf), ('texte-wlo-ohne.jsonl', wt)):
    with open(AUS + name, 'w', encoding='utf8', newline='\n') as f:
        for x in xs:
            f.write(json.dumps(x, ensure_ascii=False) + '\n')
print(len(wf), 'Beiträge', collections.Counter(x['quelle_koepfe'] for x in wf), collections.Counter(x['art'] for x in wf).most_common(),
      'leere Merkmale', sum(not x['m'] for x in wf))
