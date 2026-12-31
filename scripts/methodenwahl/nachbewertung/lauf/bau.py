"""Nachbau der Eingänge für die Nachbewertung (Auftrag 29.12.2026, Variante B).

  python bau.py   -> schreibt ../faelle.jsonl, ../texte.jsonl, ../faelle-wlo.jsonl, ../texte-wlo.jsonl, ../quellen.json

Liest nie: Teile validation/test des Datensatzes, daten-zurueckgehalten.jsonl, split=test des Pakets, WLO-Teile test/luecke.
"""
import collections
import csv
import glob
import hashlib
import json
import os
import re

import pyarrow.parquet as pq

import orte  # noqa: E402
AUS = orte.daten()
HF = orte.ort('FMT_NB_HF_ABLAEUFE') + 'repo/data/'
PAKET = orte.ort('FMT_NB_PAKET') + 'daten.jsonl'
WP = orte.ort('FMT_NB_WLO_PRAXIS')
REPO = orte.WURZEL
LF = {'orientierung', 'erwerb', 'verstehen', 'anwendung', 'problemloesen', 'konsolidierung', 'metakognition', 'diagnose', 'organisation'}
PASSUNG = 6
quellen = {}


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    quellen[p] = h.hexdigest()


def zeilen(p):
    sha(p)
    with open(p, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def tabelle(name, spalten=None):
    p = HF + name + '/train.parquet'
    sha(p)
    return pq.read_table(p, columns=spalten).to_pylist()


def listen(labels):
    return {k: (v if isinstance(v, list) else [v]) for k, v in labels.items() if v not in (None, [], '')}


def glatt(t):
    return ' '.join(str(t or '').split())


def schreib(name, xs):
    with open(os.path.join(AUS, name), 'w', encoding='utf8') as f:
        for x in xs:
            f.write(json.dumps(x, ensure_ascii=False) + '\n')
    print(name, len(xs))


# ---- Paket: nur split=train
paket = {}
for d in zeilen(PAKET):
    if d['split'] == 'train':
        paket[d['fall']] = d
d2 = {d['fall'] for d in zeilen(REPO + 'evaluation/kettenfix/parameterlisten/lesungen/D2.jsonl')}

# ---- Abläufe: Datensatz v2.0, Teil train
struktur = {r['id']: r for r in tabelle('struktur', ['id', 'bildungsstufe'])}
merk = {r['id']: r for r in tabelle('merkmale', ['id', 'niveau', 'fach', 'kurzanfrage', 'kette'])}
phasen = collections.defaultdict(list)
for r in tabelle('phasen', ['plan', 'nr', 'label', 'aktivitaet', 'beleg', 'minuten', 'fmt_element']):
    phasen[r['plan']].append(r)
verw = collections.defaultdict(lambda: collections.defaultdict(set))  # plan -> nr -> Methoden
herkunft = collections.Counter()
for r in tabelle('elemente', ['plan', 'art', 'phasen', 'fmt_element', 'fmt_passung', 'fmt_quelle', 'fmt_status']):
    if r['art'] != 'methode' or r['fmt_status'] != 'zugeordnet' or not r['fmt_element']:
        continue
    if r['fmt_quelle'] == 'sonnet' and (r['fmt_passung'] or 0) >= PASSUNG or r['fmt_quelle'] == 'klassifikator':
        herkunft[r['fmt_quelle']] += 1
        for nr in (r['phasen'] or [None]):
            verw[r['plan']][nr].add(r['fmt_element'])

faelle, texte, fehlt = [], [], collections.Counter()
for fall, d in sorted(paket.items()):
    if not fall.startswith('u-'):
        continue
    plan = fall[2:]
    if plan not in struktur:
        fehlt['nicht im Datensatz train'] += 1
        continue
    ps = sorted(phasen[plan], key=lambda p: p['nr'])
    nrs = {p['nr'] for p in ps}
    v = verw.get(plan, {})
    ohne = v.get(None, set()) | {k for nr, ks in v.items() if nr is not None and nr not in nrs for k in ks}
    alle = sorted({k for ks in v.values() for k in ks})
    if ohne:
        fehlt['Methoden ohne passende Phasennummer (in alle Phasen)'] += 1
    m = listen(d['labels'])
    s, mk = struktur[plan], merk[plan]
    dauer = re.search(r'(\d+)\s*Minuten', mk['kurzanfrage'] or '')
    dauer = dauer[1] if dauer else (str(round(sum(p['minuten'] or 0 for p in ps))) if any(p['minuten'] for p in ps) else 'keine Angabe')
    faelle.append({'fall': fall, 'm': m, 'd2': fall in d2, 'quelle_koepfe': 'paket',
                   'phasen': [{'nr': p['nr'], 'funktion': p['fmt_element'] if p['fmt_element'] in LF else None,
                               'verwendet': sorted(v.get(p['nr'], set()) | ohne)} for p in ps],
                   'verwendet': alle})
    kopf = (f'Bildungsstufe: {s["bildungsstufe"]} ({mk["niveau"]}); Fach: {mk["fach"]}; Dauer: {dauer} min; '
            f'Kette: {(m.get("kette") or ["keine"])[0]}; Ziel (Anfrage): {glatt(mk["kurzanfrage"])}')
    texte.append({'fall': fall, 'kopf': kopf,
                  'phasen': [{'nr': p['nr'], 'text': f'{glatt(p["label"])}: {glatt(p["aktivitaet"])}' + (f' (Beleg: {glatt(p["beleg"])})' if p['beleg'] else '')} for p in ps]})
schreib('faelle.jsonl', faelle)
schreib('texte.jsonl', texte)

# ---- WLO: alle Fälle aus Teil offen mit Methode ab Passung 6
with open(REPO + 'scripts/wlo-praxis/daten/auswertung-auswahl.csv', encoding='utf8') as f:
    auswahl = {z['fall']: z for z in csv.DictReader(f)}
with open(REPO + 'scripts/wlo-praxis/daten/korpus.csv', encoding='utf8') as f:
    korpus = {z['wlo_id']: z for z in csv.DictReader(f)}
dauer = {}
for p in sorted(glob.glob(REPO + 'scripts/wlo-praxis/daten/bewertung/b*.jsonl')):
    for d in zeilen(p):
        if (d.get('eingabe') or {}).get('dauer_min'):
            dauer[d['wlo_id']] = d['eingabe']['dauer_min']
lesung = collections.defaultdict(dict)
for p in sorted(glob.glob(REPO + 'evaluation/merkmale-texte/lesungen/GE-G?.jsonl')):
    for d in zeilen(p):
        if d['fall'].startswith('x-'):
            lesung[d['fall']].update({k: w for k, (w, _g) in d['m'].items()})
erg = [d for d in zeilen(WP + 'auswertung/ergebnis.jsonl') if auswahl.get(d['fall'], {}).get('teil') == 'offen']
wf, wt, ids = [], [], {}
for d in erg:
    ms = sorted({x[2] for x in d.get('elemente', []) if x[0] == 'methode' and x[2] and x[2] != 'ungueltig' and len(x) > 3 and (x[3] or 0) >= PASSUNG})
    if not ms:
        continue
    fall = d['fall']
    if fall in paket:
        m, q = listen(paket[fall]['labels']), 'paket'
    else:
        basis = {**d['merkmale'], **d['weitere']}
        if fall in lesung:
            basis.update(lesung[fall])
        m, q = listen(basis), 'lesung' if fall in lesung else 'ergebnis'
    wid = auswahl[fall]['wlo_id']
    ids[wid] = fall
    k = korpus.get(wid, {})
    wf.append({'fall': fall, 'm': m, 'd2': fall in d2, 'quelle_koepfe': q, 'art': d.get('art'),
               'phasen': [{'nr': 0, 'funktion': None, 'verwendet': ms}], 'verwendet': ms})
    wt.append({'fall': fall, 'kopf': (f'Bildungsstufe: {d["weitere"].get("bildungsstufe") or k.get("stufe") or "keine Angabe"}; Fach: {k.get("fach") or "keine Angabe"}; '
                                      f'Dauer: {str(dauer[wid]) + " min" if wid in dauer else "keine Angabe"}; Kette: {(m.get("kette") or ["keine"])[0]}; '
                                      f'Art: {d.get("art")}; Titel: {glatt(k.get("titel"))}; Ziel (Anfrage): {glatt(d.get("anfrage"))}'),
               'phasen': [{'nr': 0, 'text': None}]})
# Text, den die Sonnet-Auswertung vom 25.12. gelesen hat (texte.jsonl deckt nur einen Teil der Fälle ab)
text = {d['fall']: d['text'] for d in zeilen(WP + 'auswertung/eingaben.jsonl')}
for t in wt:
    t['phasen'][0]['text'] = (text.get(t['fall']) or '')[:4000]
    if not text.get(t['fall']):
        fehlt['WLO ohne Text'] += 1
schreib('faelle-wlo.jsonl', wf)
schreib('texte-wlo.jsonl', wt)
info = {'quellen': quellen, 'methodenherkunft_ablaeufe': herkunft, 'hinweise': fehlt,
        'wlo_koepfe': collections.Counter(x['quelle_koepfe'] for x in wf), 'd2': {'ablaeufe': sum(x['d2'] for x in faelle), 'wlo': sum(x['d2'] for x in wf)},
        'ablaeufe_mit_methode': sum(bool(x['verwendet']) for x in faelle)}
json.dump(info, open(os.path.join(AUS, 'quellen.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in info.items() if k != 'quellen'}, ensure_ascii=False))
