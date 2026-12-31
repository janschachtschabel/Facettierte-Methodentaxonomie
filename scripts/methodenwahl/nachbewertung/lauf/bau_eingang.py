"""Nachbau der Eingänge für die Messung der Methodentabelle (die Originale liegen nicht auf dem Laptop; Koordinator 31.12.2026 5:10, Variante b).

  python bau_eingang.py     -> eingang/wlo-stellen.jsonl, eingang/fach.jsonl, eingang/quellen.json

wlo-stellen.jsonl wie zuvor: fall, art, text_passt, im_training, merkmale (zehn Stundenmerkmale der Erstlesung; im Training leer, wo die
Zweitlesung abwich, aus wlo-training.jsonl), kette_ok, weitere {bildungsstufe, fachbereich, planungsprofil}, stellen [[nr, art, kennung, passung]].
Quelle: $FMT_NB_WLO_PRAXIS/auswertung/ergebnis.jsonl (nur brauchbare Einträge).
fach.jsonl: {fall, oeh_label} bei genau einem Fach, sonst {fall, oeh_label: null, oeh_alle: [[null, Name, null], …]}. Fach aus dem Trainingspaket
NM6 (Kopf „fach“, ohne Modell aus den WLO-Metadaten), sonst aus korpus.csv (Spalte fach, durch Komma getrennt).
"""
import ast
import csv
import hashlib
import json
import os

import orte  # noqa: E402
D = orte.daten()
AUS = os.path.join(D, 'eingang')
WP = orte.ort('FMT_NB_WLO_PRAXIS') + 'auswertung/'
NM6 = orte.ort('FMT_NB_PAKET') + 'daten.jsonl'
WT = orte.WURZEL
WEITERE = ('bildungsstufe', 'fachbereich', 'planungsprofil')


def lies(p):
    with open(p, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def wert(x):
    return ast.literal_eval(x) if isinstance(x, str) and x[:1] in '[{(' else x


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def main():
    os.makedirs(AUS, exist_ok=True)
    training = {d['fall']: d for d in lies(WP + 'wlo-training.jsonl')}
    n = 0
    with open(os.path.join(AUS, 'wlo-stellen.jsonl'), 'w', encoding='utf8', newline='\n') as f:
        for a in lies(WP + 'ergebnis.jsonl'):
            if not a.get('brauchbar') in (True, 'True'):
                continue
            m = wert(a['merkmale'])
            weitere = wert(a.get('weitere')) or {}
            if a['fall'] in training:
                lab = wert(training[a['fall']]['labels'])
                m = {k: lab.get(k) for k in m}
            elemente = wert(a.get('elemente')) or []
            stellen = [[i, e[0], e[2], e[3] if len(e) > 3 else None] for i, e in enumerate(elemente)]
            f.write(json.dumps({'fall': a['fall'], 'art': a.get('art'), 'text_passt': a.get('text_passt') in (True, 'True'),
                                'im_training': a['fall'] in training, 'merkmale': m, 'kette_ok': wert(a.get('kette_ok')) or [],
                                'weitere': {k: weitere.get(k) for k in WEITERE}, 'stellen': stellen}, ensure_ascii=False) + '\n')
            n += 1
    fach = {}
    for d in lies(NM6):
        if d['fall'].startswith('x-') and d['labels'].get('fach'):
            fach[d['fall']] = list(d['labels']['fach'])
    with open(WT + 'scripts/wlo-praxis/daten/auswertung-auswahl.csv', encoding='utf8') as f:
        wid = {z['fall']: z['wlo_id'] for z in csv.DictReader(f)}
    with open(WT + 'scripts/wlo-praxis/daten/korpus.csv', encoding='utf8') as f:
        korpus = {z['wlo_id']: z for z in csv.DictReader(f)}
    quelle = {'paket': 0, 'korpus': 0}
    with open(os.path.join(AUS, 'fach.jsonl'), 'w', encoding='utf8', newline='\n') as f:
        for d in lies(os.path.join(AUS, 'wlo-stellen.jsonl')):
            namen = fach.get(d['fall'])
            if namen:
                quelle['paket'] += 1
            else:
                k = korpus.get(wid.get(d['fall'], ''), {})
                namen = [x.strip() for x in (k.get('fach') or '').split(',') if x.strip()]
                if not namen:
                    continue
                quelle['korpus'] += 1
            z = {'fall': d['fall'], 'oeh_label': namen[0]} if len(namen) == 1 else {'fall': d['fall'], 'oeh_label': None, 'oeh_alle': [[None, x, None] for x in namen]}
            f.write(json.dumps(z, ensure_ascii=False) + '\n')
    q = {'wlo_faelle': n, 'fach_quelle': quelle,
         'quellen': {p: sha(p) for p in (WP + 'ergebnis.jsonl', WP + 'wlo-training.jsonl', NM6)},
         'ausgaben': {x: sha(os.path.join(AUS, x)) for x in ('wlo-stellen.jsonl', 'fach.jsonl')}}
    json.dump(q, open(os.path.join(AUS, 'quellen.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(json.dumps(q, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
