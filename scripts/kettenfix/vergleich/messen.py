"""Faire Kettenwahl auf den 710 Testfällen des Modellvergleichs: Vorhersagen eines Stundenlesers → Pläne.

  python scripts/kettenfix/vergleich/messen.py <pläne-aus.jsonl> [vorhersagen.jsonl] [--ablage=/tmp/faire-tabellen]
      [--lesen=<lesungen.jsonl>] [--ablaeufe=<Ordner> --zurueck=<jsonl>]

Ohne Vorhersagen läuft der Weg ohne Stundenleser, mit --lesen der Weg mit vorab gelesenen Feldern (LLM). Kettenmodell und
Wertetabelle der App sind auch auf Testfällen trainiert. Deshalb bekommt jede Testgruppe Fassungen, die ihre Fälle nie
gesehen haben: Prüf- und Frischsatz (pf), WLO-Grundsatz (w) und die 240 seltenen Fälle (s2; im Kettenmodell stehen
ohnehin keine geschriebenen Zusatzfälle). Die Tabellen entstehen einmal in --ablage, die drei Gruppen laufen parallel.
--ablaeufe und --zurueck lernen die Wertetabelle wie die ausgelieferte (siehe trainiere_werte.py); dann eine eigene --ablage.
Die Pläne enthalten Szenariotexte echter Fälle: nicht committen. Vergleich danach mit entscheidung.py.

Braucht scikit-learn, node_modules und dist-data des aktuellen Stands (npm run build:data).
"""
import json
import os
import subprocess
import sys

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
TSX = ['npx.cmd' if os.name == 'nt' else 'npx', 'tsx']
GRUPPEN = {'pf': 'pf', 'w': 'w', 's2': 's'}


def seltene():
    with open(os.path.join(WURZEL, 'evaluation', 'kettenfix', 'setfit', 'daten.jsonl'), encoding='utf8') as f:
        return {d['fall'] for d in map(json.loads, f) if d['split'] == 'train2'}


def laufe(*befehl, **umgebung):
    return subprocess.Popen([*befehl], cwd=WURZEL, env={**os.environ, 'PYTHONUTF8': '1', **umgebung})


def warte(prozesse):
    if any([p.wait() for p in prozesse]):
        raise SystemExit('ein Teilschritt ist fehlgeschlagen')


def tabellen(ablage, ablaeufe=None, zurueck=None):
    """Kettenmodell und Wertetabelle je Testgruppe, ohne deren Fälle trainiert."""
    pfade = {g: (os.path.join(ablage, f'km-{g}.json'), os.path.join(ablage, f'kw-{g}.json')) for g in GRUPPEN}
    if all(os.path.exists(p) for paar in pfade.values() for p in paar):
        return pfade
    os.makedirs(ablage, exist_ok=True)
    km, s2 = os.path.join(ablage, 'km.jsonl'), os.path.join(ablage, 's2.jsonl')
    with open(s2, 'w', encoding='utf8') as f:
        f.writelines(json.dumps({'fall': x}) + '\n' for x in sorted(seltene()))
    warte([laufe(*TSX, 'scripts/kettenmodell/merkmale.mts', km)])
    ohne = {'pf': ['--ohne=pf'], 'w': ['--ohne=w'], 's2': []}
    if ablaeufe:
        ohne = {g: [*x, f'--ablaeufe={ablaeufe}'] for g, x in ohne.items()}
    for g, x in ohne.items():
        dateien = [d for d in (zurueck, s2 if g == 's2' else None) if d]
        if dateien:
            x.append('--ohne-faelle=' + ','.join(dateien))
    warte([laufe(sys.executable, 'scripts/kettenmodell/trainiere.py', km, '--ohne=' + ('' if g == 's2' else g), f'--ziel={pfade[g][0]}')
           for g in GRUPPEN] +
          [laufe(sys.executable, 'scripts/kettenmodell/trainiere_werte.py', *ohne[g], f'--ziel={pfade[g][1]}') for g in GRUPPEN])
    return pfade


def main():
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    aus, *vorhersagen = [os.path.abspath(a) for a in sys.argv[1:] if not a.startswith('--')]
    mehr = {'FMT_STUNDENLESER_SIM': vorhersagen[0]} if vorhersagen else {}
    if 'lesen' in schalter:
        mehr['FMT_LESEN'] = os.path.abspath(schalter['lesen'])
    pfade = tabellen(os.path.abspath(schalter.get('ablage', '/tmp/faire-tabellen')),
                      *(os.path.abspath(schalter[k]) if k in schalter else None for k in ('ablaeufe', 'zurueck')))
    warte([laufe(*TSX, 'scripts/kettenfix/plaene.mts', f'{aus}.{g}', FAELLE=buchstaben, FMT_KETTENMODELL=pfade[g][0],
                 FMT_KETTENWERTE=pfade[g][1], **mehr) for g, buchstaben in GRUPPEN.items()])
    s2, n = seltene(), 0
    with open(aus, 'w', encoding='utf8', newline='\n') as ziel:
        for g in GRUPPEN:
            with open(f'{aus}.{g}', encoding='utf8') as f:
                for z in f:
                    d = json.loads(z)
                    if d.get('fehler'):
                        raise SystemExit(f'{d["fall"]}: {d["fehler"]}')
                    if g != 's2' or d['fall'] in s2:
                        ziel.write(z)
                        n += 1
            os.remove(f'{aus}.{g}')
    print(f'{n} Pläne → {aus}')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
