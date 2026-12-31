"""Eingänge für die 6.863 zurückgehaltenen Abläufe (Teile validation und test des Datensatzes v2.0).

Freigabe Jan 29.12.2026 22:38 („dann brauchen wir es“). Nur zum Messen und als Prüfsatz, nie zum Lernen.
Gleicher Aufbau wie bau.py; Köpfe aus daten-zurueckgehalten.jsonl des Pakets.

  python bau_zurueck.py   -> ../faelle-zurueck.jsonl, ../texte-zurueck.jsonl, ../quellen-zurueck.json
"""
import collections
import hashlib
import json
import os
import re

import pyarrow.parquet as pq

import orte  # noqa: E402
AUS = orte.daten()
HF = orte.ort('FMT_NB_HF_ABLAEUFE') + 'repo/data/'
PAKET = orte.ort('FMT_NB_PAKET') + 'daten-zurueckgehalten.jsonl'
LF = {'orientierung', 'erwerb', 'verstehen', 'anwendung', 'problemloesen', 'konsolidierung', 'metakognition', 'diagnose', 'organisation'}
PASSUNG, TEILE = 6, ('validation', 'test')
quellen = {}


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    quellen[p] = h.hexdigest()


def tabelle(name, spalten):
    aus = []
    for t in TEILE:
        p = HF + f'{name}/{t}.parquet'
        sha(p)
        aus += [{**r, '_teil': t} for r in pq.read_table(p, columns=spalten).to_pylist()]
    return aus


glatt = lambda t: ' '.join(str(t or '').split())  # noqa: E731
listen = lambda l: {k: (v if isinstance(v, list) else [v]) for k, v in l.items() if v not in (None, [], '')}  # noqa: E731

sha(PAKET)
with open(PAKET, encoding='utf8') as f:
    paket = {d['fall']: d for d in map(json.loads, f) if d['fall'].startswith('u-')}
struktur = {r['id']: r for r in tabelle('struktur', ['id', 'bildungsstufe'])}
merk = {r['id']: r for r in tabelle('merkmale', ['id', 'niveau', 'fach', 'kurzanfrage', 'kette'])}
phasen = collections.defaultdict(list)
for r in tabelle('phasen', ['plan', 'nr', 'label', 'aktivitaet', 'beleg', 'minuten', 'fmt_element']):
    phasen[r['plan']].append(r)
verw = collections.defaultdict(lambda: collections.defaultdict(set))
for r in tabelle('elemente', ['plan', 'art', 'phasen', 'fmt_element', 'fmt_passung', 'fmt_quelle', 'fmt_status']):
    if r['art'] == 'methode' and r['fmt_status'] == 'zugeordnet' and r['fmt_element'] and \
            (r['fmt_quelle'] == 'sonnet' and (r['fmt_passung'] or 0) >= PASSUNG or r['fmt_quelle'] == 'klassifikator'):
        for nr in (r['phasen'] or [None]):
            verw[r['plan']][nr].add(r['fmt_element'])

hinweis = collections.Counter()
faelle, texte = [], []
for plan in sorted(struktur):
    fall = 'u-' + plan
    if fall not in paket:
        hinweis['nicht im Paket'] += 1
        continue
    ps = sorted(phasen[plan], key=lambda p: p['nr'])
    nrs = {p['nr'] for p in ps}
    v = verw.get(plan, {})
    ohne = v.get(None, set()) | {k for nr, ks in v.items() if nr is not None and nr not in nrs for k in ks}
    m, s, mk = listen(paket[fall]['labels']), struktur[plan], merk[plan]
    dauer = re.search(r'(\d+)\s*Minuten', mk['kurzanfrage'] or '')
    dauer = dauer[1] if dauer else (str(round(sum(p['minuten'] or 0 for p in ps))) if any(p['minuten'] for p in ps) else 'keine Angabe')
    faelle.append({'fall': fall, 'teil': s['_teil'], 'zurueckgehalten': True, 'm': m, 'd2': False, 'quelle_koepfe': 'paket',
                   'phasen': [{'nr': p['nr'], 'funktion': p['fmt_element'] if p['fmt_element'] in LF else None,
                               'verwendet': sorted(v.get(p['nr'], set()) | ohne)} for p in ps],
                   'verwendet': sorted({k for ks in v.values() for k in ks})})
    texte.append({'fall': fall, 'kopf': (f'Bildungsstufe: {s["bildungsstufe"]} ({mk["niveau"]}); Fach: {mk["fach"]}; Dauer: {dauer} min; '
                                         f'Kette: {(m.get("kette") or ["keine"])[0]}; Ziel (Anfrage): {glatt(mk["kurzanfrage"])}'),
                  'phasen': [{'nr': p['nr'], 'text': f'{glatt(p["label"])}: {glatt(p["aktivitaet"])}' + (f' (Beleg: {glatt(p["beleg"])})' if p['beleg'] else '')} for p in ps]})
for name, xs in (('faelle-zurueck.jsonl', faelle), ('texte-zurueck.jsonl', texte)):
    with open(os.path.join(AUS, name), 'w', encoding='utf8') as f:
        f.writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in xs)
info = {'quellen': quellen, 'hinweise': hinweis, 'faelle': len(faelle), 'teile': collections.Counter(x['teil'] for x in faelle),
        'mit_methode': sum(bool(x['verwendet']) for x in faelle), 'paket_zurueck': len(paket)}
json.dump(info, open(os.path.join(AUS, 'quellen-zurueck.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in info.items() if k != 'quellen'}, ensure_ascii=False))
