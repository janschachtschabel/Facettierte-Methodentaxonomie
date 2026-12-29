"""Baut data/elementmerkmale.json aus dem Endstand der Lesungen. Aufruf: python3 einbau.py   (vorher endstand.py)"""
import json, re
from auswerten import HIER

HINWEIS = ('Merkmale der Methoden, Großmethoden, Ansätze, Abläufe, Hilfen und Teilgruppen. Zwei Lesungen durch ein Sprachmodell, Widersprüche von einem '
           'zweiten Sprachmodell entschieden, nicht von Menschen geprüft. Nur Methoden und Großformen: Ihre Merkmale ordnen mit den Merkmalen der Stunde die Wahl (data/elementgewichte.json, gewichtet an ausgewerteten Unterrichtsbeispielen); sie filtern nichts.')
ZEICHEN = 'Ohne Zeichen: gehört zum Kern. +: möglich. -: gehört eher nicht dazu.'


def bezeichnung(text, label=None):
    """Kurzer Name eines Werts: aus dem Vokabular der App, sonst die Erklärung ohne Leseregeln („Nicht, wenn …“)."""
    kurz = label or re.match(r'(?:([A-ZÄÖÜ][^:.]*): [A-ZÄÖÜ])?', text).group(1) or re.split(r'\. (?=Nicht|Auch)', text)[0]
    return kurz.removesuffix(' (Entwurf)').rstrip('.')


def eintrag(m, labels):
    facette = m['facette'].split(' ')[0]
    return {'id': m['id'], 'name': m['name'], 'frage': m['frageElement'] or m['frage'], 'gruppe': m['gruppe'],
            **({} if facette == 'neu' else {'facette': facette}), 'werte': {w: bezeichnung(x, labels.get((m['id'], w))) for w, x in m['werte'].items()}}


def baue(endstand, katalog, labels={}):
    werte = {m['id']: m['werte'] for m in katalog}
    elemente = {}
    for e, angaben in endstand.items():
        for k, z in angaben.items():
            liste = [*z['kern'], *('+' + w for w in z['moeglich']), *('-' + w for w in z['unpassend'])]
            fremd = [w for w in liste if w.lstrip('+-') not in werte[k]]
            if fremd:
                raise ValueError(f'{e}, {k}: unbekannte Werte {fremd}')
            if liste and not z['strittig']:
                elemente.setdefault(e, {})[k] = liste
    genutzt = {k for m in elemente.values() for k in m}
    return {'hinweis': HINWEIS, 'zeichen': ZEICHEN, 'merkmale': [eintrag(m, labels) for m in katalog if m['id'] in genutzt], 'elemente': elemente}


if __name__ == '__main__':
    daten = HIER.parents[1] / 'data'
    schemata = json.loads((daten / 'vocab.json').read_text())['schemes']
    labels = {(s['id'], w['id']): w['label'] for s in schemata for w in s.get('werte') or []}
    aus = baue(json.loads((HIER / 'endstand.json').read_text()), json.loads((HIER / 'katalog.json').read_text())['merkmale'], labels)
    ziel = daten / 'elementmerkmale.json'
    kopf = json.dumps({k: aus[k] for k in ('hinweis', 'zeichen', 'merkmale')}, ensure_ascii=False, indent=1)[:-2]
    zeilen = ',\n'.join(f'  {json.dumps(e)}: {json.dumps(m, ensure_ascii=False)}' for e, m in aus['elemente'].items())
    ziel.write_text(f'{kopf},\n "elemente": {{\n{zeilen}\n }}\n}}\n')
    json.loads(ziel.read_text())
    print(len(aus['elemente']), 'Elemente,', len(aus['merkmale']), 'Merkmale,', round(ziel.stat().st_size / 1e6, 2), 'MB')
