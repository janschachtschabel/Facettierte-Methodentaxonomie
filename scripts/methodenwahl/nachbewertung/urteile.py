"""Nachbewertung der Methoden je Phase im Abo (Plan: evaluation/methodenwahl/nachbewertung/PLAN.md).

  python scripts/methodenwahl/nachbewertung/urteile.py <eingaben.jsonl> <ergebnis.jsonl> --grenze=<Tokens>
      [--modell=claude-sonnet-5-5] [--stapel=10] [--parallel=6] [--last=50 --start=2] [--voll=0.98] [--anzahl=<n>]

Eingabe je Zeile (ohne Texte nie ins Repo): fall, kopf (Stufe, Fach, Dauer, Ziel in einer Zeile), kandidaten {Kennung: „Name – kurz“},
phasen [{nr, text, k: [Kennungen]}]. Ein WLO-Beitrag hat eine Phase mit nr 0.
Antwort je Fall: {"fall", "phasen": [{"nr", "lf", "sf", "af", "ma": [...], "u": {Kennung: 0|1|2}}]}.
Läuft über beschriften.py (claude -p ohne Werkzeuge, Fortsetzen, Drossel, Halt vor dem Kontingentende).
"""
import json
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, '..', '..', '..'))

LF = {'orientierung', 'erwerb', 'verstehen', 'anwendung', 'problemloesen', 'konsolidierung', 'metakognition', 'diagnose', 'organisation'}
SF = {'einzeln', 'partner', 'gruppen-gleich', 'gruppen-arbeitsteilig', 'stationen', 'plenum', 'keine-angabe'}
AF = {'ueben-anwenden', 'lesen-deuten', 'zuhoeren-erarbeiten', 'gestalten-bauen', 'austauschen-reflektieren', 'erkunden', 'sprechen-ueben',
      'rollenspiel-planspiel', 'trainieren', 'spielen-regeln', 'diskutieren-abwaegen', 'experimentieren', 'recherchieren-praesentieren',
      'keine-angabe'}
with open(os.path.join(WURZEL, 'data', 'crosswalk', 'wlo-materialrollen.json'), encoding='utf8') as _f:
    MA = set(json.load(_f)['inhaltstypen'])


def glatt(text):
    return ' '.join(str(text).replace('|', '/').split())


def eingabetext(faelle):
    """Ein Stapel: jede Kandidatenbeschreibung einmal, je Phase eine Zeile „nr | text | Kennungen“."""
    namen = {k: n for d in faelle for k, n in d['kandidaten'].items()}
    teile = ['METHODEN (Kennung: Name – kurz)', *(f'{k}: {glatt(n)}' for k, n in sorted(namen.items()))]
    for d in faelle:
        teile += ['', f'=== ABLAUF {d["fall"]} ===', glatt(d['kopf']), 'Phasen (nr | Text | Kandidaten):']
        teile += [f'{p["nr"]} | {glatt(p["text"])} | {", ".join(p["k"])}' for p in d['phasen']]
    return '\n'.join(teile) + '\n'


def pruefe(a, ein, _erlaubt=None):
    """None, wenn die Antwort zum Fall passt, sonst der Grund."""
    try:
        if not isinstance(a, dict) or a.get('fall') != ein['fall']:
            return 'keine Antwort'
        soll = {p['nr']: set(p['k']) for p in ein['phasen']}
        ist = {p['nr']: p for p in a['phasen']}
        if set(ist) != set(soll) or len(ist) != len(a['phasen']):
            return f'Phasen {sorted(ist)} statt {sorted(soll)}'
        for nr, p in ist.items():
            if set(p['u']) != soll[nr]:
                return f'Phase {nr}: Kandidaten {sorted(p["u"])} statt {sorted(soll[nr])}'
            if any(type(w) is not int or w not in (0, 1, 2) for w in p['u'].values()):
                return f'Phase {nr}: Urteil {p["u"]}'
            for feld, werte in (('lf', LF), ('sf', SF), ('af', AF)):
                if p[feld] not in werte:
                    return f'Phase {nr}: {feld} {p[feld]!r}'
            ma = p['ma']
            if not isinstance(ma, list) or not 1 <= len(ma) <= 2 or len(set(ma)) != len(ma) or \
                    (ma != ['keins'] and not set(ma) <= MA):
                return f'Phase {nr}: ma {ma!r}'
    except (TypeError, KeyError, AttributeError) as e:
        return f'falsche Form: {e}'
    return None


def main():
    sys.path.insert(0, os.path.join(WURZEL, 'scripts', 'kettenfix', 'vergleich'))
    import beschriften as B
    import threading
    schalter = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    ein_datei, aus = [x for x in sys.argv[1:] if not x.startswith('--')]
    with open(ein_datei, encoding='utf8') as f:
        eingaben = [{**json.loads(z), 'vokabular': {}} for z in f]
    if 'anzahl' in schalter:
        eingaben = eingaben[:int(schalter['anzahl'])]
    B.pruefe, B.rette, B.eingabetext = pruefe, (lambda *_: None), eingabetext
    B.bereinige = lambda a: a
    parallel = int(schalter.get('parallel', 6))
    rufe = B.claude(os.path.join(HIER, 'anweisung.md'), schalter.get('modell', 'claude-sonnet-5-5'), schalter.get('aufwand', 'low'))
    if 'last' in schalter:
        dr = B.Drossel(parallel, float(schalter['last']), int(schalter.get('start', 2)))
        threading.Thread(target=dr.messe, args=(schalter.get('hoechstens'),), daemon=True).start()
        rufe = dr.umhuelle(rufe)
    stand = B.arbeite(eingaben, aus, rufe, {}, int(schalter.get('stapel', 10)), parallel, int(schalter['grenze']),
                      voll=float(schalter.get('voll', 0.98)))
    print(json.dumps(stand, ensure_ascii=False, indent=1)[:4000])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
