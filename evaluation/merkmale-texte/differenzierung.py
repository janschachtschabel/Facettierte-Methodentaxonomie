"""Vorgaben für geschriebene Anfragen zu den sechs Merkmalen der Binnendifferenzierung (Block D1).

  python3 differenzierung.py <basis.txt> <ziel.jsonl> [--name=BD]

basis.txt: je Zeile die Kennung eines vorhandenen Textes. Zu jedem entsteht eine Vorgabe, was die neue Fassung über die Lerngruppe sagt. Ein Sprachmodell schreibt danach die
Fassung (DS-AUFTRAG.md), ein zweiter Aufruf liest sie mit D1-AUFTRAG.md, ohne die Vorgabe zu kennen. Etikett ist die Lesung, nicht die Vorgabe.

Vier Arten: „genannt“ sagt etwas über Unterschiede. „einheitlich“ sagt, dass es keine gibt. „ganze-klasse“ sagt dasselbe über alle, „nur-thema“ gebraucht das Wort im Inhalt der
Stunde. Die letzten beiden verhindern, dass das Modell nur auf Stichwörter achtet.
"""
import itertools
import json
import os
import random
import sys

ARTEN = {'genannt': .72, 'einheitlich': .12, 'ganze-klasse': .08, 'nur-thema': .08}
# Anteil der Texte der Art „genannt“, die etwas zu diesem Merkmal sagen sollen (höchstens drei Merkmale je Text), und höchstens so viele Werte.
GENANNT = {'unterschied': (.8, 2), 'differenzierungsart': (.6, 2), 'zielstruktur': (.35, 1), 'zuweisung': (.35, 1), 'lernstandskenntnis': (.35, 2), 'heterogenitaet': (.3, 1)}
EINHEITLICH = {'heterogenitaet': 'aehnlich', 'differenzierungsart': 'nichts', 'zuweisung': 'entfaellt', 'zielstruktur': 'gemeinsam'}
STILE = ['im letzten Satz', 'gleich am Anfang', 'beiläufig in einem Nebensatz', 'in Stichpunkten', 'umgangssprachlich', 'knapp und sachlich', 'auf zwei Sätze verteilt']


def vorgaben(block, basis, name, seed=42):
    # Die Form hat eine eigene Folge: Sie kam nach der Schreibprobe dazu, die übrigen Vorgaben blieben gleich.
    zufall, form = random.Random(seed), random.Random(seed + 1)
    bedeutung, frage = {m['id']: m['werte'] for m in block}, {m['id']: m['frage'] for m in block}
    reihen = {}

    def ziehe(merkmal, n, ohne=()):
        """Reihum durch die gemischten Werte, damit alle gleich oft vorkommen."""
        if merkmal not in reihen:
            w = [x for x in bedeutung[merkmal] if x not in ohne]
            zufall.shuffle(w)
            reihen[merkmal] = itertools.cycle(w)
        return [next(reihen[merkmal]) for _ in range(n)]

    arten = [a for a, anteil in ARTEN.items() for _ in range(round(anteil * len(basis)))]
    arten = (arten + ['genannt'] * len(basis))[:len(basis)]
    zufall.shuffle(arten)
    aus = []
    for i, (b, art) in enumerate(zip(basis, arten), 1):
        if art == 'genannt':
            dabei = [m for m, (p, _) in GENANNT.items() if zufall.random() < p] or ['unterschied']
            werte = {m: ziehe(m, zufall.randint(1, GENANNT[m][1]), () if m == 'zielstruktur' else (EINHEITLICH.get(m),)) for m in zufall.sample(dabei, min(3, len(dabei)))}
        elif art == 'einheitlich':
            werte = {m: [EINHEITLICH[m]] for m in zufall.sample(list(EINHEITLICH), zufall.randint(2, 3))}
        else:
            werte = {'unterschied': ziehe('unterschied', 1)}
        aus.append({'fall': f'{name}-{i:04d}', 'basis': b, 'art': art, 'stil': zufall.choice(STILE), 'form': form.choice(['kurz', 'normal']), 'werte': werte,
                    'sagen': [f'{frage[m]} {"; ".join(bedeutung[m][w] for w in ws)}' for m, ws in werte.items()]})
    return aus


if __name__ == '__main__':
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    argv = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(argv) != 2 or set(schalter) - {'name'}:
        sys.exit(__doc__)
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'D1-erlaubt.json'), encoding='utf8') as f:
        erlaubt = json.load(f)
    with open(argv[0], encoding='utf8') as f:
        kennungen = f.read().split()
    with open(argv[1], 'w', encoding='utf8', newline='\n') as f:
        f.writelines(json.dumps(v, ensure_ascii=False) + '\n' for v in vorgaben(erlaubt, kennungen, schalter.get('name', 'BD')))
