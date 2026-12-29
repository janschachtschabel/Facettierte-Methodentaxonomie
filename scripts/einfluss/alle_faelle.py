"""Baut die Fälle für alle_merkmale.py und alle_merkmale_app.mts (Ausgabe nicht ins Repo: enthält Etiketten je Fall).

  python scripts/einfluss/alle_faelle.py wlo <ausgabe-ordner> <eingang mit wlo-stellen.jsonl> <ordner der Lesungen> <grossformen.json> <fach.jsonl>
  python scripts/einfluss/alle_faelle.py paket <paket mit daten.jsonl> <ausgabe.jsonl>

wlo: Stunden mit Sonnet-Lesung wie in PR 175 (Kette und Ansatz: Prüffälle der Parameterlisten mit allen gelesenen Merkmalen; Methoden: WLO-Beiträge
mit Lesung, Gruppe = Anbieter). Schreibt kette.jsonl, ansatz.jsonl, einzel.jsonl, gross.jsonl und app.jsonl. paket: künstliche Abläufe mit allen
Etiketten des Trainingspakets (Lern- und zurückgehaltene Fälle, ohne Kita wie daten.py), Ziel die Kette. Nur Standardbibliothek für paket.
"""
import json
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, '..', '..'))
KITA = 'u-B1-'
NICHT_MERKMAL = {'kette'}


def zeilen(pfad):
    with open(pfad, encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def schreibe(pfad, faelle):
    with open(pfad, 'w', encoding='utf8', newline='\n') as f:
        f.writelines(json.dumps(d, ensure_ascii=False, sort_keys=True) + '\n' for d in faelle)


def liste(v):
    return [w for w in (v if isinstance(v, list) else [v]) if w not in (None, '', 'keine-angabe')]


def paketfaelle(paket):
    aus = []
    for name in ('daten.jsonl', 'daten-zurueckgehalten.jsonl'):
        for d in zeilen(os.path.join(paket, name)):
            f, e = d['fall'], d.get('labels') or {}
            if f[0] != 'u' or f.startswith(KITA) or not e.get('kette'):
                continue
            aus.append({'fall': f, 'm': {k: liste(v) for k, v in e.items() if k not in NICHT_MERKMAL and liste(v)}, 'ziel': [e['kette']]})
    return aus


def wlo(ausgabe, eingang, ordner, grossformen, fachdatei):
    sys.path[:0] = [os.path.join(WURZEL, 'scripts', 'kettenfix', 'vergleich'), os.path.join(WURZEL, 'scripts', 'methodenwahl')]
    from ansatz_messen import ansatzfaelle
    from elementwahl_methoden import faelle_laden
    from merkmale_messen import lies
    from neue_merkmale_kette import ergaenze, zusammen
    from parameter_messen import lade
    R = os.path.join(WURZEL, 'evaluation', 'merkmale-texte')
    sonnet = ','.join(os.path.join(R, 'lesungen', f'GE-{g}.jsonl') for g in ('G1', 'G2', 'G3'))
    neu = [m['id'] for g in ('G1', 'G2', 'G3') for m in json.load(open(os.path.join(R, f'{g}-erlaubt.json'), encoding='utf8'))]
    alt = lade(os.path.join(WURZEL, 'evaluation', 'kettenfix', 'parameterlisten', 'lesungen'),
               os.path.join(ordner, 'merkmale-uebrige.jsonl'), os.path.join(ordner, 'merkmalskandidaten.jsonl'))
    k = ergaenze(alt, zusammen(sonnet), neu)
    a = ansatzfaelle(k, lies(os.path.join(WURZEL, 'evaluation', 'ansaetze', 'lesungen'), 'A.jsonl'))
    gross = set(json.load(open(grossformen, encoding='utf8')))
    # Methoden wie die ausgelieferte Tabelle (scripts/methodenwahl/alle_koepfe.py): dieselben Fälle, dazu die Lesung der Binnendifferenzierung
    # (GD-E) und das Fach aus den WLO-Metadaten.
    from alle_koepfe import fach_je_fall
    faelle = {f['fall'] for f in faelle_laden(eingang, ordner, sonnet)}
    fach = fach_je_fall(fachdatei)
    M = [f for f in faelle_laden(eingang, ordner, sonnet + ',' + os.path.join(R, 'lesungen', 'GD-E.jsonl')) if f['fall'] in faelle]
    for f in M:
        if f['fall'] in fach:
            f['m2']['fach'] = fach[f['fall']]
    os.makedirs(ausgabe, exist_ok=True)
    schreibe(os.path.join(ausgabe, 'kette.jsonl'), [{'fall': d['fall'], 'm': d['m'], 'ziel': [d['kette']]} for d in k])
    schreibe(os.path.join(ausgabe, 'ansatz.jsonl'), [{'fall': d['fall'], 'm': d['m'], 'ziel': [d['kette']]} for d in a])
    for name, nur in (('einzel', lambda x: x not in gross), ('gross', lambda x: x in gross)):
        schreibe(os.path.join(ausgabe, f'{name}.jsonl'),
                 [{'fall': f['fall'], 'gruppe': f['gruppe'], 'm': {x: liste(v) for x, v in f['m2'].items() if liste(v)},
                   'ziel': sorted(x for x in f['methoden'] if nur(x))} for f in M if any(nur(x) for x in f['methoden'])])
    app = [{'fall': d['fall'], 'art': 'kette', 'm': d['m'], 'ok': sorted(d['ok'])} for d in k]
    app += [{'fall': d['fall'], 'art': 'ansatz', 'm': {x: v for x, v in d['m'].items() if x != 'ablaufkette'}, 'ok': sorted(d['ok'])} for d in a]
    app += [{'fall': f['fall'], 'gruppe': f['gruppe'], 'art': 'methoden', 'm': {x: liste(v) for x, v in f['m2'].items() if liste(v)},
             'ok': sorted(f['methoden'])} for f in M]
    schreibe(os.path.join(ausgabe, 'app.jsonl'), app)
    print(f'kette {len(k)}, ansatz {len(a)}, methoden {len(M)}')


if __name__ == '__main__':
    befehl, *rest = sys.argv[1:]
    if befehl == 'paket':
        schreibe(rest[1], f := paketfaelle(rest[0]))
        print(f'{len(f)} Abläufe')
    else:
        wlo(*rest)
