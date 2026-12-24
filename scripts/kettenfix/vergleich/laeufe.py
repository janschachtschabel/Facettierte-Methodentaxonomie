"""Trainiert die Kandidaten des Modellvergleichs nacheinander mit mehrkopf_lauf.py.

  python scripts/kettenfix/vergleich/laeufe.py <daten.jsonl> <texte.jsonl> [--kandidaten=a,b] [--seeds=42] [--probe=N]
      [--zusatz=<name des Datensatzes>]

daten.jsonl und texte.jsonl kommen aus datensatz.py. Ohne --kandidaten laufen alle, bei mehreren Seeds erst alle
Kandidaten mit dem ersten Seed. Fertige Läufe (metriken-<variante>.json) werden übersprungen, unterbrochene setzen an
der letzten Epoche an: Nach einem Abbruch genügt derselbe Aufruf. Schlägt ein Kandidat fehl, laufen die übrigen weiter;
der Rückgabewert ist dann 1. --probe=N misst nur die Zeit je Trainingsschritt und schreibt keine Ergebnisse.

--zusatz hält Läufe mit anderen Trainingsdaten auseinander (v5-<kandidat>-<zusatz>-s<seed>).

THREADS begrenzt die CPU-Threads (Standard hier: 8, das ist die Hälfte von Jans PC).
"""
import os
import subprocess
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, '..', '..', '..'))
SETFIT = os.path.join(WURZEL, 'evaluation', 'kettenfix', 'setfit')
EPOCHEN, LR_KOEPFE = 6, 2e-3
BERT = ['--tokenizer=bert']
# Kleine Modelle lernen langsamer und bekommen deshalb die höhere Lernrate.
KANDIDATEN = {
    'gbert-large': {'modell': 'deepset/gbert-large', 'lr': 3e-5, 'schalter': BERT, 'lizenz': 'MIT'},
    'gbert-base': {'modell': 'deepset/gbert-base', 'lr': 3e-5, 'schalter': BERT, 'lizenz': 'MIT'},
    'mmbert-small': {'modell': 'jhu-clsp/mmBERT-small', 'lr': 5e-5, 'schalter': [], 'lizenz': 'MIT'},
    'moz-de-en': {'modell': 'Mozilla/moz-embeddings-de-en', 'lr': 5e-5, 'schalter': [], 'praefix': 'query: ', 'lizenz': 'MIT'},
    'mmbert-base': {'modell': 'jhu-clsp/mmBERT-base', 'lr': 3e-5, 'schalter': [], 'lizenz': 'MIT'},
    'geistbert-base': {'modell': 'GeistBERT/GeistBERT_base', 'lr': 3e-5, 'schalter': [], 'lizenz': 'MIT'},
    'gelectra-large': {'modell': 'deepset/gelectra-large', 'lr': 3e-5, 'schalter': [*BERT, '--architektur=electra'], 'lizenz': 'MIT'},
}


def variante(name, seed, zusatz=''):
    return f'v5-{name}-{zusatz}-s{seed}' if zusatz else f'v5-{name}-s{seed}'


def befehl(name, seed, daten, texte, probe=0, zusatz=''):
    k, v = KANDIDATEN[name], variante(name, seed, zusatz)
    ende = [f'--schritte={probe}'] if probe else [f'--zwischenstand={os.path.join(WURZEL, "models", v + ".pt")}']
    return [sys.executable, os.path.join(WURZEL, 'scripts', 'kettenfix', 'mehrkopf_lauf.py'), v, k['modell'],
            k.get('praefix', ''), texte, str(EPOCHEN), str(k['lr']), str(LR_KOEPFE), f'--seed={seed}', f'--daten={daten}',
            *k['schalter'], *ende]


def offen(namen, seeds, ordner, zusatz=''):
    if unbekannt := [n for n in namen if n not in KANDIDATEN]:
        raise ValueError(f'unbekannter Kandidat: {", ".join(unbekannt)}')
    return [(n, s) for s in seeds for n in namen
            if not os.path.exists(os.path.join(ordner, f'metriken-{variante(n, s, zusatz)}.json'))]


def main():
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    daten, texte = [os.path.abspath(a) for a in sys.argv[1:] if not a.startswith('--')]
    namen = schalter.get('kandidaten', ','.join(KANDIDATEN)).split(',')
    seeds = [int(s) for s in schalter.get('seeds', '42').split(',')]
    probe = int(schalter.get('probe', 0))
    zusatz = schalter.get('zusatz', '')
    os.makedirs(os.path.join(WURZEL, 'models'), exist_ok=True)
    umgebung = {'THREADS': '8', 'PYTHONUTF8': '1', **os.environ}
    fehler = []
    for name, seed in offen(namen, seeds, SETFIT, zusatz):
        print(f'== {variante(name, seed, zusatz)}', flush=True)
        if subprocess.run(befehl(name, seed, daten, texte, probe, zusatz), env=umgebung).returncode:
            fehler.append(variante(name, seed, zusatz))
    print('fehlgeschlagen: ' + ', '.join(fehler) if fehler else 'alle Läufe fertig', flush=True)
    return bool(fehler)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    sys.exit(main())
