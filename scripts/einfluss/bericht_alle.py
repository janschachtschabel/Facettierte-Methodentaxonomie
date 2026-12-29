"""Fasst die Ergebnisse von alle_merkmale.py und alle_merkmale_app.mts zusammen (nur Standardbibliothek).

  python scripts/einfluss/bericht_alle.py <ordner mit wlo-*.json, synth-kette.json, wlo-app.json> <ausgabe.json> <tabellen.md>

Ausgabe: eine JSON-Datei mit allen Summenwerten (für das Repo) und Markdown-Tabellen für den Bericht.
"""
import json
import os
import sys

GRUPPEN = {
    'Kern der Stunde (7)': ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf'],
    'Ziel (2)': ['zielart', 'handlung'],
    'Rahmen': ['bildungsstufe', 'fach', 'fachbereich', 'planungsprofil'],
    'Kette': ['kette', 'ablaufkette'],
    'Ansatz (gelesen)': ['ansatz'],
}
SAETZE = [('kette', 'synth-kette.json', 'Kette, künstliche Abläufe'), ('kette', 'wlo-kette.json', 'Kette, echte Stunden'),
          ('ansatz', 'wlo-ansatz.json', 'Didaktischer Ansatz, echte Stunden'), ('einzel', 'wlo-einzel.json', 'Einzelmethoden, echte Stunden'),
          ('gross', 'wlo-gross.json', 'Großformen, echte Stunden')]


def gruppe(m):
    return next((g for g, ms in GRUPPEN.items() if m in ms), 'weitere Merkmale')


def zahl(x, stellen=2):
    return '–' if x is None else f'{x:.{stellen}f}'.replace('.', ',').replace('-', '−')


def spanne(b):
    return f'{zahl(b[0])} ({zahl(b[1])} bis {zahl(b[2])})'


def satz_tabelle(name, d, n=15):
    a, f = d['anteil'], d['shapley_fehler']
    zeilen = [f'### {name}', '', f'{d["faelle"]} Fälle, {len(d["merkmale"])} Merkmale, {d["zielwerte"]} Zielwerte. Erklärter Anteil aller Merkmale zusammen: '
              f'**{spanne(a["gesamt"])} %**.', '',
              ]
    mengen = [m.removeprefix('menge|') for m in a if m.startswith('menge|')]
    if mengen:
        zeilen += ['| Merkmale | erklärter Anteil | alle übrigen fügen hinzu |', '|---|---:|---:|']
        zeilen += [f'| {m} | {spanne(a["menge|" + m])} | {spanne(a["zusatz zu|" + m])} |' for m in mengen]
        zeilen.append(f'| alle {len(d["merkmale"])} | {spanne(a["gesamt"])} | |')
        zeilen.append('')
    zeilen += ['| Merkmal | Shapley | allein | zuletzt hinzu | belegt |', '|---|---:|---:|---:|---:|']
    for m, s in sorted(a['shapley'].items(), key=lambda x: -x[1])[:n]:
        zeilen.append(f'| {m} | {zahl(s)} ± {zahl(f[m])} | {spanne(a["allein"][m])} | {spanne(a["zuletzt"][m])} | {round(100 * d["belegt"][m])} % |')
    summe = {}
    for m, s in a['shapley'].items():
        summe[gruppe(m)] = summe.get(gruppe(m), 0) + s
    rest = len(d['merkmale']) - n
    klein = sum(1 for s in a['shapley'].values() if s < 0.1)
    zeilen += ['', f'Übrige {rest} Merkmale zusammen {zahl(sum(sorted(a["shapley"].values(), reverse=True)[n:]))}; {klein} Merkmale unter 0,1.', '',
               '| Gruppe | Shapley zusammen | Anteil am Erklärten |', '|---|---:|---:|']
    for g, s in sorted(summe.items(), key=lambda x: -x[1]):
        zeilen.append(f'| {g} | {zahl(s)} | {round(100 * s / a["gesamt"][0])} % |')
    selten = sorted((m for m in d['merkmale'] if d['belegt'][m] < 0.05), key=lambda m: -a['allein'][m][0])
    if selten:
        zeilen += ['', f'Seltene Merkmale (in weniger als 5 % der Fälle belegt, {len(selten)}): Untergrenze des Bereichs, ob überhaupt eine Wirkung belegt ist.', '',
                   '| Merkmal | belegt | allein | zuletzt hinzu | allein belegt über null |', '|---|---:|---:|---:|---:|']
        zeilen += [f'| {m} | {round(100 * d["belegt"][m])} % | {spanne(a["allein"][m])} | {spanne(a["zuletzt"][m])} | {"ja" if a["allein"][m][1] > 0 else "nein"} |'
                   for m in selten]
    sw = ', '.join(f'{k} {v}' for k, v in d.get('software', {}).items())
    zeilen += ['', f'Lauf: Seed {d.get("seed")}, {d.get("reihenfolgen")} Reihenfolgen, {d.get("ziehungen")} Ziehungen, Glättung {d.get("ridge")}, '
               f'Prüfsumme der Fälle {d.get("pruefsumme")}, {sw}.']
    return zeilen + ['']


def p_text(p):
    return '< 0,001' if p < 0.001 else '1' if p >= 1 else f'{p:.3f}'.replace('.', ',')


def app_tabelle(d, n=12):
    titel = {'kette': 'Kette', 'ansatz': 'Ansatz (unter den ersten zwei)', 'einzel': 'Einzelmethoden (unter den ersten fünf)',
             'gross': 'Großformen (unter den ersten drei)'}
    zeilen = []
    for ziel, v in d['ziele'].items():
        gruppen = [(m.removeprefix('Gruppe: '), x) for m, x in v['merkmale'].items() if m.startswith('Gruppe: ')]
        einzeln = [(m, x) for m, x in v['merkmale'].items() if not m.startswith('Gruppe: ')]
        zeilen += [f'### {titel[ziel]}', '', f'{v["faelle"]} Fälle, Treffer mit allen Merkmalen {spanne(v["treffer"])} %.', '']
        kopf = ['erste Wahl wechselt', 'Treffer (Prozentpunkte)', 'p nach Holm', 'belegt']
        if gruppen:
            zeilen += ['| Gruppe weggelassen | ' + ' | '.join(kopf) + ' |', '|---|---:|---:|---:|---:|']
            zeilen += [f'| {m} | {zahl(x["wechsel"], 1)} % | {spanne(x["treffer"])} | {p_text(x["p_holm"])} | {round(x["belegt"])} % |' for m, x in gruppen]
            zeilen.append('')
        zeilen += ['| Merkmal weggelassen | ' + ' | '.join(kopf) + ' |', '|---|---:|---:|---:|---:|']
        wirksam = [(m, x) for m, x in einzeln if x['wechsel'] > 0]
        for m, x in wirksam[:n]:
            zeilen.append(f'| {m} | {zahl(x["wechsel"], 1)} % | {spanne(x["treffer"])} | {p_text(x["p_holm"])} | {round(x["belegt"])} % |')
        zeilen += ['', f'{len(wirksam)} Merkmale ändern die Wahl, {len(einzeln) - len(wirksam)} gelesene nie.', '']
    return zeilen


def main(ordner, ausgabe, tabellen):
    aus, md = {'stand': '2026-12-29', 'messplan': 'docs/superpowers/plans/2026-12-29-einfluss-alle-merkmale.md', 'vorhersagekraft': {}}, []
    for ziel, datei, name in SAETZE:
        p = os.path.join(ordner, datei)
        if not os.path.exists(p):
            md += [f'### {name}', '', 'fehlt', '']
            continue
        d = json.load(open(p, encoding='utf8'))
        aus['vorhersagekraft'][datei.removesuffix('.json')] = {'ziel': ziel, 'name': name, **d}
        md += satz_tabelle(name, d)
    p = os.path.join(ordner, 'wlo-app.json')
    if os.path.exists(p):
        aus['wirkung_in_der_app'] = json.load(open(p, encoding='utf8'))
        md += ['## Wirkung in der App', ''] + app_tabelle(aus['wirkung_in_der_app'])
    with open(ausgabe, 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(tabellen, 'w', encoding='utf8', newline='\n') as f:
        f.write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main(*sys.argv[1:])
