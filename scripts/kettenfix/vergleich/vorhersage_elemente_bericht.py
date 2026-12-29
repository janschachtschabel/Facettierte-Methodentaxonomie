"""Tabellen aus vorhersage_elemente.py als Markdown, ungekürzt.

  python scripts/kettenfix/vergleich/vorhersage_elemente_bericht.py <vorhersage-elemente.json> <tabellen.md>
"""
import json
import sys

LESER_NAME = {'Etiketten': 'korrekte Parameter'}


def z(x, nach=1):
    return f'{x:.{nach}f}'.replace('.', ',').replace('-', '−')


def b(v, vz=False):
    f = (lambda x: ('+' if x > 0 else '') + z(x)) if vz else z
    return f'{f(v[0])} ({f(v[1])} bis {f(v[2])})'


def p(x):
    return '< 0,001' if x < 0.001 else z(x, 3)


def satz(titel, s, ks):
    o = [f'### {titel}, {s["faelle"]} Fälle', '']
    kopf = '| Leser | ' + ' | '.join(f'App, unter {k}' for k in ks) + ' | ' + ' | '.join(f'nur Tabelle, unter {k}' for k in ks) + ' | ' + \
        ' | '.join(f'Elementteil gegen Tabelle, unter {k}' for k in ks) + ' |'
    o += [kopf, '|' + '---|' * (1 + 3 * len(ks))]
    for n, x in s['leser'].items():
        o.append(f'| {LESER_NAME.get(n, n)} | ' + ' | '.join(b(x['app'][f'unter_{k}']) for k in ks) + ' | ' +
                 ' | '.join(b(x['nur_tabelle'][f'unter_{k}']) for k in ks) + ' | ' +
                 ' | '.join(b(x['elementteil_gegen_tabelle'][f'unter_{k}'], True) for k in ks) + ' |')
    o += ['', 'Erkennung gegen korrekte Parameter (App, gepaart je Fall; besser/schlechter: Fälle, in denen nur der Leser bzw. nur die korrekten '
          'Parameter treffen):', '', '| Leser | unter | Unterschied in Punkten | besser | schlechter | p | p nach Holm |', '|---|---:|---:|---:|---:|---:|---:|']
    for n, x in s['leser'].items():
        for k in ks:
            g = x.get('gegen_etiketten', {}).get(f'unter_{k}')
            if g:
                o.append(f'| {n} | {k} | {b(g["unterschied"], True)} | {g["besser"]} | {g["schlechter"]} | {p(g["p"])} | {p(g["p_holm"])} |')
    return o + ['']


def je_element(titel, s, k, name):
    je = s[f'je_element_unter_{k}']
    leser = list(next(iter(je.values())))[1:]
    o = [f'### {titel}: Treffer unter {k} je {name} (App)', '', f'| {name} | Fälle | ' + ' | '.join(LESER_NAME.get(n, n) for n in leser) + ' |',
         '|---|---:|' + '---:|' * len(leser)]
    for c, x in je.items():
        o.append(f'| {c} | {x["n"]} | ' + ' | '.join(z(x[n]) for n in leser) + ' |')
    return o + ['']


def erkennung(titel, e):
    leser = [n for n in next(iter(e.values())) if n not in ('faelle', 'mehrere_werte', 'mehrheitsklasse')]
    o = [f'### {titel}', '', '| Kopf | Fälle mit Etikett | mehrere Werte | Mehrheitsklasse | ' +
         ' | '.join(f'{n}: Angabe | {n}: gleich | {n}: gleich unter Angaben' for n in leser) + ' |', '|---|---:|---|---:|' + '---:|' * (3 * len(leser))]
    for k, x in e.items():
        o.append(f'| {k} | {x["faelle"]} | {"ja" if x["mehrere_werte"] else "nein"} | {z(x["mehrheitsklasse"])} | ' +
                 ' | '.join('nicht gelesen | – | –' if not x[n]['angabe'] else
                            f'{z(x[n]["angabe"])} | {z(x[n]["gleich"])} | {z(x[n]["gleich_unter_angaben"])}' for n in leser) + ' |')
    return o + ['']


def main(quelle, ziel):
    d = json.load(open(quelle, encoding='utf8'))
    o = []
    o += ['## Kette und Ansatz je Prüfsatz, alle Leser', '']
    o += satz('Kette, zurückgehaltene Abläufe', d['kette']['zurueckgehalten'], [1, 3])
    o += satz('Kette, WLO-Stunden (D2)', d['kette']['d2'], [1, 3])
    o += satz('Ansatz, WLO-Stunden (D2)', d['ansatz']['d2'], [2, 1])
    o += [f'Holm über {d["vergleiche_holm"]} Vergleiche.', '']
    o += ['## Treffer je Element', '']
    o += je_element('Kette, 6.863 Abläufe', d['kette']['zurueckgehalten'], 1, 'Kette')
    o += je_element('Kette, D2', d['kette']['d2'], 1, 'Kette')
    o += je_element('Ansatz, D2', d['ansatz']['d2'], 2, 'Ansatz (erste Wahl)')
    o += ['## Erkennung je Kopf', '', '„Angabe“: Anteil der Fälle mit Etikett, in denen der Leser einen Wert nennt (nicht „keine-angabe“). „gleich“: '
          'derselbe Wert (bei Köpfen mit mehreren Werten dieselbe Menge), bezogen auf alle Fälle mit Etikett; „gleich unter Angaben“: bezogen auf die '
          'Fälle, in denen der Leser einen Wert nennt. „nicht gelesen“: Der Leser hat diesen Kopf in keinem Fall genannt. Mehrheitsklasse: Anteil des '
          'häufigsten Etiketts.', '']
    o += erkennung('Zurückgehaltene Abläufe, GeistBERT (Fassung 4)', d['erkennung']['zurueckgehalten'])
    o += erkennung('WLO-Stunden (D2), GeistBERT-Dev und Haiku', d['erkennung']['d2'])
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        f.write('\n'.join(o))


if __name__ == '__main__':
    main(*sys.argv[1:])
