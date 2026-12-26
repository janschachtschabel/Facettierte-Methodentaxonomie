"""Trainiert die Kandidaten des Modellvergleichs nacheinander mit mehrkopf_lauf.py.

  python scripts/kettenfix/vergleich/laeufe.py <daten.jsonl> <texte.jsonl> [--kandidaten=a,b] [--seeds=42] [--probe=N]
      [--zusatz=<name des Datensatzes>] [--gpus=0,1] [--epochen=6] [--ziele=<weitere Ziele>] [--speichern=ja]
      [--lesen=<texte2.jsonl>] [--gewichte=satz:5,…] [--von=<zusatz>] [--lr-faktor=1]

daten.jsonl und texte.jsonl kommen aus datensatz.py. Ohne --kandidaten laufen alle, bei mehreren Seeds erst alle
Kandidaten mit dem ersten Seed. Fertige Läufe (metriken-<variante>.json) werden übersprungen, unterbrochene setzen an
der letzten Epoche an: Nach einem Abbruch genügt derselbe Aufruf. Schlägt ein Kandidat fehl, laufen die übrigen weiter;
der Rückgabewert ist dann 1. --probe=N misst nur die Zeit je Trainingsschritt und schreibt keine Ergebnisse.

--zusatz hält Läufe mit anderen Trainingsdaten auseinander (v5-<kandidat>-<zusatz>-s<seed>).

--gpus=0,1 trainiert auf diesen Grafikkarten, je Karte ein Lauf zur selben Zeit. Ohne den Schalter läuft alles auf der CPU.

--epochen: bei sehr viel mehr Daten genügen weniger. --ziele=a,b gibt dem Modell zusätzliche Köpfe für diese Felder in labels.
--speichern=ja legt jedes fertige Modell unter models/<variante>/ ab (nie committen).
--lesen liest danach zusätzliche Fälle (vorhersagen-<variante>-s2.jsonl), etwa zurückgehaltene Abläufe.

--gewichte=satz:5 lässt die Fälle dieses Satzes im Training fünfmal so stark zählen.
--von=<zusatz> trainiert das gespeicherte Modell dieses Datensatzes mit gleichem Seed weiter, --lr-faktor ändert beide Lernraten.

THREADS begrenzt die CPU-Threads (Standard hier: 8, das ist die Hälfte von Jans PC).
"""
import os
import queue
import subprocess
import sys
import threading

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


def befehl(name, seed, daten, texte, probe=0, zusatz='', gpu=False, epochen=EPOCHEN, ziele='', speichern=False, lesen='',
           gewichte='', von='', lr_faktor=1):
    k, v = KANDIDATEN[name], variante(name, seed, zusatz)
    ende = [f'--schritte={probe}'] if probe else [f'--zwischenstand={os.path.join(WURZEL, "models", v + ".pt")}']
    return [sys.executable, os.path.join(WURZEL, 'scripts', 'kettenfix', 'mehrkopf_lauf.py'), v, k['modell'],
            k.get('praefix', ''), texte, str(epochen), str(k['lr'] * lr_faktor), str(LR_KOEPFE * lr_faktor), f'--seed={seed}', f'--daten={daten}',
            *k['schalter'], *([f'--ziele={ziele}'] if ziele else []),
            *([f'--speichern={os.path.join(WURZEL, "models", v)}'] if speichern and not probe else []), *([f'--lesen={lesen}'] if lesen and not probe else []),
            *([f'--gewichte={gewichte}'] if gewichte else []),
            *([f'--start={os.path.join(WURZEL, "models", variante(name, seed, von))}'] if von else []),
            *(['--geraet=cuda'] if gpu else []), *ende]


def offen(namen, seeds, ordner, zusatz=''):
    if unbekannt := [n for n in namen if n not in KANDIDATEN]:
        raise ValueError(f'unbekannter Kandidat: {", ".join(unbekannt)}')
    return [(n, s) for s in seeds for n in namen
            if not os.path.exists(os.path.join(ordner, f'metriken-{variante(n, s, zusatz)}.json'))]


def verteile(auftraege, karten, starte):
    """Arbeitet die Aufträge der Reihe nach ab, je Karte einer zur selben Zeit; gibt die fehlgeschlagenen zurück."""
    schlange, fehler = queue.SimpleQueue(), []
    for a in auftraege:
        schlange.put(a)

    def arbeite(karte):
        while True:
            try:
                a = schlange.get_nowait()
            except queue.Empty:
                return
            if starte(a, karte):
                fehler.append(a)

    faeden = [threading.Thread(target=arbeite, args=(k,)) for k in karten]
    for f in faeden:
        f.start()
    for f in faeden:
        f.join()
    return fehler


def main():
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    daten, texte = [os.path.abspath(a) for a in sys.argv[1:] if not a.startswith('--')]
    namen = schalter.get('kandidaten', ','.join(KANDIDATEN)).split(',')
    seeds = [int(s) for s in schalter.get('seeds', '42').split(',')]
    probe = int(schalter.get('probe', 0))
    zusatz = schalter.get('zusatz', '')
    mehr = {'epochen': int(schalter.get('epochen', EPOCHEN)), 'ziele': schalter.get('ziele', ''),
            'speichern': schalter.get('speichern') == 'ja',
            'lesen': os.path.abspath(schalter['lesen']) if 'lesen' in schalter else '',
            'gewichte': schalter.get('gewichte', ''), 'von': schalter.get('von', ''),
            'lr_faktor': float(schalter.get('lr-faktor', 1))}
    os.makedirs(os.path.join(WURZEL, 'models'), exist_ok=True)
    umgebung = {'THREADS': '8', 'PYTHONUTF8': '1', **os.environ}
    gpus = schalter['gpus'].split(',') if 'gpus' in schalter else []

    def starte(auftrag, karte):
        name, seed = auftrag
        print(f'== {variante(name, seed, zusatz)}' + (f' auf Karte {karte}' if gpus else ''), flush=True)
        env = {**umgebung, 'CUDA_VISIBLE_DEVICES': karte} if gpus else umgebung
        return subprocess.run(befehl(name, seed, daten, texte, probe, zusatz, bool(gpus), **mehr), env=env).returncode

    fehler = [variante(n, s, zusatz) for n, s in verteile(offen(namen, seeds, SETFIT, zusatz), gpus or [''], starte)]
    print('fehlgeschlagen: ' + ', '.join(fehler) if fehler else 'alle Läufe fertig', flush=True)
    return bool(fehler)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    sys.exit(main())
