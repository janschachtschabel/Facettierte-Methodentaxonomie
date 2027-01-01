"""Trägt die Eignung für den Elementarbereich (eignung.json) in den Katalog ein.

Aufruf: python3 einbau.py            nimmt einen früheren Lauf zurück und trägt neu ein
        python3 einbau.py --zurueck  nimmt alles zurück
Danach: node scripts/fmt4/projektion.mjs && npm run build:data

1. Methoden, die eignung.json als ungeeignet führt, und alle, die schon für die Primarstufe als ungeeignet gelten, bekommen in
   data/fmt4/methoden eine Aussage education.sector = elementar mit eignung not_recommended (daraus ungeeignetBeiStufe).
2. data/elementmerkmale.json: Das Merkmal bildungsstufe kennt den Wert elementar. Kern-Elemente bekommen „elementar“, wenn ihre
   Liste schon einen Kernwert hat, sonst „+elementar“; mögliche „+elementar“, ungeeignete „-elementar“. Ein Kernwert in einer Liste
   ohne Kern würde die Wahl der anderen Stufen ändern (ein Element mit Kern widerspricht jeder Stufe außerhalb), deshalb nicht.
So bleibt jede Anfrage der sechs anderen Stufen unverändert: Die neuen Angaben zählen nur, wenn die Stunde „elementar“ ist.
"""
import json
import sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[1]
METHODEN = WURZEL / 'data/fmt4/methoden'
MERKMALE = WURZEL / 'data/elementmerkmale.json'
WERT = 'elementar'
QUELLE = 'entscheidung:claude:elementar-2027-01-01'
QUELLE_REGEL = 'regel:elementar-wie-primar-2027-01-01'
FACETTE = 'education.sector'


def ist_neu(a):
    return a.get('facette') == FACETTE and a.get('wert') == WERT and a.get('quelle') in (QUELLE, QUELLE_REGEL)


def methoden_zurueck():
    n = 0
    for f in sorted(METHODEN.glob('*.json')):
        d = json.loads(f.read_text())
        alt = d.get('aussagen', [])
        neu = [a for a in alt if not ist_neu(a)]
        if len(neu) != len(alt):
            d['aussagen'] = neu
            f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
            n += 1
    return n


def primar_gesperrt(d):
    return any(a.get('facette') == FACETTE and a.get('wert') == 'primar' and a.get('eignung') == 'not_recommended' and a.get('stand') == 'aktiv'
               for a in d.get('aussagen', []))


def methoden_ein(eignung):
    grund_von = {k: g for g, liste in eignung['methoden']['ungeeignet'].items() for k in liste}
    bekannt = {f.stem for f in METHODEN.glob('*.json')}
    fremd = sorted(set(grund_von) | set(eignung['methoden']['kern']) | set(eignung['methoden']['moeglich']))
    fremd = [k for k in fremd if k not in bekannt]
    if fremd:
        raise SystemExit(f'unbekannte Methoden in eignung.json: {fremd}')
    gesperrt = {}
    for f in sorted(METHODEN.glob('*.json')):
        d = json.loads(f.read_text())
        k = d['kennung']
        if k in grund_von:
            g = grund_von[k]
            a = {'facette': FACETTE, 'wert': WERT, 'rolle': 'hinweis', 'stand': 'aktiv', 'review': 'entwurf', 'quelle': QUELLE,
                 'eignung': 'not_recommended', 'grund': {'text': eignung['gruende'][g], 'grundlage': 'S'}}
        elif primar_gesperrt(d):
            g = 'wie-primar'
            a = {'facette': FACETTE, 'wert': WERT, 'rolle': 'hinweis', 'stand': 'aktiv', 'review': 'entwurf', 'quelle': QUELLE_REGEL,
                 'eignung': 'not_recommended'}
        else:
            continue
        if k in eignung['methoden']['kern'] or k in eignung['methoden']['moeglich']:
            raise SystemExit(f'{k}: geeignet laut eignung.json, aber schon für die Primarstufe gesperrt')
        d['aussagen'].append(a)
        f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
        gesperrt[k] = g
    return gesperrt


def schreibe_merkmale(d):
    kopf = json.dumps({k: d[k] for k in ('hinweis', 'zeichen', 'merkmale')}, ensure_ascii=False, indent=1)[:-2]
    zeilen = ',\n'.join(f'  {json.dumps(e)}: {json.dumps(m, ensure_ascii=False)}' for e, m in d['elemente'].items())
    MERKMALE.write_text(f'{kopf},\n "elemente": {{\n{zeilen}\n }}\n}}\n')
    json.loads(MERKMALE.read_text())


def merkmale_zurueck(d):
    for m in d['merkmale']:
        if m['id'] == 'bildungsstufe':
            m['werte'].pop(WERT, None)
    for e, m in d['elemente'].items():
        liste = m.get('bildungsstufe')
        if liste is None:
            continue
        rest = [w for w in liste if w.lstrip('+-') != WERT]
        if rest:
            m['bildungsstufe'] = rest
        else:
            del m['bildungsstufe']
    return d


def merkmale_ein(d, art_urteile):
    for m in d['merkmale']:
        if m['id'] == 'bildungsstufe':
            m['werte'] = {WERT: 'Elementarbereich', **m['werte']}
    n = 0
    for (art, kennung), urteil in art_urteile.items():
        schluessel = f'{art}:{kennung}'
        if schluessel not in d['elemente']:
            raise SystemExit(f'{schluessel} fehlt in data/elementmerkmale.json')
        m = d['elemente'][schluessel]
        liste = m.get('bildungsstufe', [])
        hat_kern = any(w[0] not in '+-' for w in liste)
        wert = {'kern': WERT if hat_kern else '+' + WERT, 'moeglich': '+' + WERT, 'unpassend': '-' + WERT}[urteil]
        m['bildungsstufe'] = [*liste, wert]
        n += 1
    return n


def urteile(eignung, gesperrt):
    out = {}
    for k in eignung['methoden']['kern']:
        out[('methode', k)] = 'kern'
    for k in eignung['methoden']['moeglich']:
        out[('methode', k)] = 'moeglich'
    for k in gesperrt:
        out[('methode', k)] = 'unpassend'
    for art, quelle in (('ansatz', 'ansaetze'), ('kette', 'ketten')):
        for urteil, liste in eignung[quelle].items():
            for k in liste:
                out[(art, k)] = urteil
    return out


if __name__ == '__main__':
    eignung = json.loads((HIER / 'eignung.json').read_text())
    n = methoden_zurueck()
    d = merkmale_zurueck(json.loads(MERKMALE.read_text()))
    if '--zurueck' in sys.argv:
        schreibe_merkmale(d)
        print(f'zurückgenommen: {n} Methodendateien, Merkmal bildungsstufe ohne {WERT}')
        sys.exit(0)
    gesperrt = methoden_ein(eignung)
    m = merkmale_ein(d, urteile(eignung, gesperrt))
    schreibe_merkmale(d)
    wie_primar = sum(1 for g in gesperrt.values() if g == 'wie-primar')
    print(f'{len(gesperrt)} Methoden für {WERT} ungeeignet ({wie_primar} wie in der Primarstufe), {m} Elementprofile ergänzt')
