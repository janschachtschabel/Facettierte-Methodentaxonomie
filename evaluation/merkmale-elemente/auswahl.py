"""Schlägt je Merkmal vor, wo es gebraucht wird. Aufruf: python3 auswahl.py > AUSWAHL.md   (schreibt auch auswahl.json)

Regel für gemessene Merkmale: Es wird aus Texten gelesen, wenn es gesetzt ist (neun der Kettenwahl, zwölf von Jan), wenn es allein bei
mindestens zwei der vier Ziele gesichert hilft oder neben den neun bei mindestens einem.
Für Merkmale, deren Nutzen nicht messbar war, entscheidet der Lesetest an Texten (`lesetest.py`).
"""
import json
from auswerten import HIER
from nutzen import NEUN, ZWOELF

ZIELE = {'kette': 'Kette', 'ansatz': 'Ansatz', 'grossmethode': 'Großmethode', 'methode': 'Methode'}
PLATZ = {
    'text': 'Aus dem Text lesen, beschriften und trainieren',
    'differenzierung': 'Für die Binnendifferenzierung, mit gezielt geschriebenen Texten',
    'eingabe': 'Als Angabe im Formular, festes Muster oder Rückfrage',
    'offen': 'Entscheidet der Lesetest an Texten',
    'element': 'Nur an unseren Elementen, für Filter und Begründungen',
}
DIFFERENZIERUNG = {'unterschied', 'differenzierungsart', 'zielstruktur', 'zuweisung', 'lernstandskenntnis', 'heterogenitaet'}


def hilft(k, nutzen):
    e = [nutzen[z]['merkmale'][k] for z in ZIELE]
    return sum(x['allein'][1] > 0 for x in e), sum(x.get('dazu', [0, 0])[1] > 0 for x in e)


def platz(m, nutzen, lesetest={}):
    k = m['id']
    if k in DIFFERENZIERUNG:
        return 'differenzierung'
    if m['weg'] in ('muster', 'rueckfrage') or k == 'planungsprofil':
        return 'eingabe'
    if m['weg'] in ('katalog', 'rechnen'):
        return 'element'
    if k not in nutzen['kette']['merkmale']:
        return 'text' if k == 'fach' else lesetest.get(k, {'platz': 'offen'})['platz']
    allein, dazu = hilft(k, nutzen)
    return 'text' if k in NEUN + ZWOELF or allein >= 2 or dazu >= 1 else 'element'


def zahl(x):
    return '–' if not x else ('**' if x[1] > 0 else '') + f'{x[0]:+.1f}'.replace('.', ',').replace('-', '−') + ('**' if x[1] > 0 else '')


def main():
    nutzen = json.loads((HIER / 'nutzen.json').read_text())
    katalog = json.loads((HIER / 'katalog.json').read_text())['merkmale']
    lesetest = json.loads((HIER / 'lesetest.json').read_text())
    aus = {m['id']: platz(m, nutzen, lesetest) for m in katalog}
    (HIER / 'auswahl.json').write_text(json.dumps(aus, ensure_ascii=False, indent=1) + '\n')
    print('# Welches Merkmal gehört wohin?\n\nErzeugt von `auswahl.py`. Herleitung und Grenzen: `ERGEBNIS.md`. Die Aufteilung ist von Jan bestätigt (26.12.2026).\n')
    print('Zahlen: Gewinn in Punkten, wenn nur dieses Merkmal bekannt ist, gegen die häufigsten Elemente. Dahinter der Gewinn zusätzlich zu den neun '
          'Merkmalen der Kettenwahl. Fett: gesichert, ohne Korrektur für viele Vergleiche. Strich: nicht messbar oder schon in den neun.\n')
    for p, titel in PLATZ.items():
        reihe = [m for m in katalog if aus[m['id']] == p]
        print(f'## {titel} ({len(reihe)})\n')
        print('| Merkmal | Frage | ' + ' | '.join(ZIELE.values()) + ' |\n|---|---|' + '---:|' * 4)
        gemessen = lambda m: nutzen['kette']['merkmale'].get(m['id'])
        reihe.sort(key=lambda m: -sum(nutzen[z]['merkmale'][m['id']]['allein'][0] for z in ZIELE) if gemessen(m) else 1)
        for m in reihe:
            e = [nutzen[z]['merkmale'].get(m['id'], {}) for z in ZIELE]
            print(f"| {m['name']} (`{m['id']}`) | {m['frage'] or m['frageElement']} | " + ' | '.join(f"{zahl(x.get('allein'))} / {zahl(x.get('dazu'))}" if x else '–' for x in e) + ' |')
        print()
    print('## Vom Lesetest entschieden\n\nNutzen nicht messbar, deshalb zählt, ob Texte etwas dazu sagen und verschiedene Modelle es gleich lesen (`LESETEST.md`).\n')
    print('| Merkmal | Ergebnis | Grund |\n|---|---|---|')
    for m in katalog:
        if platz(m, nutzen) == 'offen':
            print(f"| {m['name']} (`{m['id']}`) | {PLATZ[aus[m['id']]]} | {lesetest.get(m['id'], {}).get('grund', 'noch nicht gelesen')} |")


if __name__ == '__main__':
    main()
