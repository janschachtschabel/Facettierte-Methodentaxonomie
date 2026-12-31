"""Tabellen der Einflussanalyse nach der Nachbewertung (Messplan docs/superpowers/plans/2026-12-31-einfluss-nachbewertung.md).

  python bericht_einfluss_nb.py <ordner mit Ergebnissen> <ausgabe.json> <tabellen.md>

Liest die Ausgaben von scripts/einfluss/alle_merkmale.py (WLO, Abläufe), einfluss_nb.py phasen (Phasen der Abläufe) und
scripts/einfluss/alle_merkmale_app.mts (app-passt.json, app-verwendet.json) und schreibt alle Summenwerte in eine Datei und die Tabellen als
Markdown, im Format des Berichts vom 29.12.2026 (scripts/einfluss/bericht_alle.py).
"""
import json
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(HIER, '..', '..', '..', 'einfluss')))
import bericht_alle as BA  # noqa: E402

BA.GRUPPEN['Phase (Funktion und Stelle)'] = ['phasenfunktion', 'phasenstelle']

SAETZE = [
    ('wlo-einzel-passt.json', 'Einzelmethoden „passt gut“, echte Stunden (WLO)'),
    ('wlo-einzel-verwendet.json', 'Einzelmethoden „verwendet“, echte Stunden (WLO), dieselben Merkmale'),
    ('abl-einzel-passt.json', 'Einzelmethoden „passt gut“, künstliche Abläufe'),
    ('wlo-gross-passt.json', 'Großformen „passt gut“, echte Stunden (WLO)'),
]
PHASEN = [('lf', 'Lernfunktion'), ('sf', 'Sozialform'), ('af', 'Arbeitsform'), ('ma', 'Materialart')]
SAETZE += [(f'abl-phase-{k}.json', f'{n} der Phase, künstliche Abläufe (je Phase)') for k, n in PHASEN]
SAETZE += [(f'wlo-phase-{k}.json', f'{n} des Beitrags, echte Stunden (WLO)') for k, n in PHASEN]


def mengen_zeilen(d):
    a = d['anteil']
    z = [(k.split('|', 1)[1], v) for k, v in a.items() if k.startswith('menge|')]
    if not z:
        return []
    aus = ['| Teilmenge | erklärter Anteil allein | Zusatz der übrigen Merkmale |', '|---|---:|---:|']
    for name, v in z:
        aus.append(f'| {name} | {BA.spanne(v)} | {BA.spanne(a["zusatz zu|" + name])} |')
    return aus + ['']


def main(ordner, ausgabe, tabellen):
    aus = {'stand': '2026-12-31', 'messplan': 'docs/superpowers/plans/2026-12-31-einfluss-nachbewertung.md', 'vorhersagekraft': {}}
    md = []
    for datei, name in SAETZE:
        p = os.path.join(ordner, datei)
        if not os.path.exists(p):
            md += [f'### {name}', '', 'fehlt', '']
            continue
        d = json.load(open(p, encoding='utf8'))
        aus['vorhersagekraft'][datei.removesuffix('.json')] = {'name': name, **d}
        t = BA.satz_tabelle(name, d)
        md += t[:4] + mengen_zeilen(d) + t[4:]
    for art in ('passt', 'verwendet'):
        p = os.path.join(ordner, f'app-{art}.json')
        if os.path.exists(p):
            d = json.load(open(p, encoding='utf8'))
            aus[f'wirkung_in_der_app_{art}'] = d
            md += [f'## Wirkung in der App, Maßstab „{"passt gut" if art == "passt" else "verwendet"}“', '']
            md += [z.replace('### ', '#### ') for z in BA.app_tabelle(d)]
    with open(ausgabe, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(tabellen, 'w', encoding='utf8', newline='\n') as f:
        f.write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main(*sys.argv[1:])
