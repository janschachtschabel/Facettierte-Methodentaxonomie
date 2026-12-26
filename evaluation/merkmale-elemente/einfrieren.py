"""Einmalig: friert Werte und Listentitel aus Quellen ein, die nicht in main liegen (Block M, Jans Listen).

Aufruf: python3 einfrieren.py katalog-M.json liste0.md liste1.md
Schreibt werte-uebernommen.json (Fragen und Werte aus Block M und den neun Stundenmerkmalen) und listen.json (nur Zeilentitel).
"""
import json, re, sys
from pathlib import Path

HIER = Path(__file__).parent
WURZEL = HIER.parent.parent


def neun_merkmale():
    text = (WURZEL / 'evaluation/kettenfix/llm/neun-merkmale-grundlage-AUFTRAG.md').read_text()
    text = text[text.index('- `ausgangspunkt`'):text.index('Texte nur lesen')]
    aus = {}
    for block in re.split(r'\n(?=- `)', text):
        kennung = re.match(r'- `([a-z]+)`', block).group(1)
        werte = {}
        for treffer in re.finditer(r'\n  - ([a-z.\-_]+)(?: \(([^)]*)\))?: (.*?)(?=\n  - |\n  [A-Z]|\Z)', block, re.S):
            erklaerung = re.sub(r'\s+', ' ', treffer.group(3)).strip()
            if kennung == 'handlung':
                erklaerung = f"{treffer.group(2)}: {erklaerung.split(' Nicht: ')[0]}"
            werte[treffer.group(1)] = erklaerung
        if werte:
            aus[kennung] = {'werte': werte}
    return aus


def zeilen(datei, bereiche):
    alle = datei.read_text().split('\n')
    for bereich in bereiche.split(','):
        von, bis = (int(x) for x in bereich.split('-'))
        yield from (z for z in alle[von - 1:bis] if '\t' in z and not z.startswith('Rang\t'))


def titel(zeile):
    teile = zeile.split('\t')
    return (teile[1] if re.fullmatch(r'\d+', teile[0]) and len(teile) > 1 else teile[0]).strip()


def main():
    m = json.loads(Path(sys.argv[1]).read_text())
    listen = [Path(p) for p in sys.argv[2:4]]
    werte = neun_merkmale()
    werte.update({x['id']: {'frage': x['frage'], 'werte': x['werte']} for x in m})
    (HIER / 'werte-uebernommen.json').write_text(json.dumps(werte, ensure_ascii=False, indent=1) + '\n')
    aus = {}
    for zeile in (HIER / 'zuordnung.txt').read_text().split('\n'):
        if zeile.startswith('== '):
            kennung, _, _, quelle = (t.strip() for t in zeile[3:].split(' | '))
            if quelle.startswith('T:'):
                aus[kennung] = quelle[2:].split(';')
            else:
                aus[kennung] = [titel(z) for z in zeilen(listen[int(quelle[0])], quelle[2:])]
    (HIER / 'listen.json').write_text(json.dumps(aus, ensure_ascii=False, indent=1) + '\n')
    print(len(werte), 'Merkmale übernommen,', {k: len(v) for k, v in aus.items()})


main()
