"""Hilfen für mehrkopf_lauf.py ohne PyTorch: Köpfe mit mehreren Werten je Fall und Angaben zur Nachvollziehbarkeit eines Laufs.

Ein Ziel hat mehrere Werte, wenn seine Etiketten Listen sind. Eine leere Liste heißt „keiner der Werte“, null heißt „unbekannt“
und zählt weder beim Training noch bei der Auswertung.
"""
import hashlib
import ntpath
import os
import subprocess
import sys
from importlib import metadata

SCHWELLE = 0.5


def klassen_je_ziel(faelle, ziele):
    """(Ziel → sortierte Klassen, Ziele mit mehreren Werten)."""
    klassen, mehrfach = {}, []
    for z in ziele:
        werte = [d['labels'][z] for d in faelle if d['labels'].get(z) is not None]
        listen = sum(isinstance(w, list) for w in werte)
        if listen and listen < len(werte):
            raise ValueError(f'{z}: Listen und Einzelwerte gemischt')
        if listen:
            mehrfach.append(z)
        klassen[z] = sorted({x for w in werte for x in w} if listen else set(werte))
    return klassen, mehrfach


def vektor(werte, klassen):
    return None if werte is None else [float(k in werte) for k in klassen]


def mehrfach_vorhersage(p, klassen):
    """Alle Werte ab SCHWELLE, stärkste zuerst, dazu die Wahrscheinlichkeit jeder Klasse."""
    paare = sorted(zip(klassen, map(float, p)), key=lambda x: -x[1])
    return {'werte': [k for k, x in paare if x >= SCHWELLE], 'p': {k: round(float(x), 4) for k, x in zip(klassen, p)}}


def f1(richtig, zu_viel, uebersehen):
    nenner = 2 * richtig + zu_viel + uebersehen
    return round(2 * richtig / nenner, 4) if nenner else 0.0


def mehrfach_werte(wahr, gelesen):
    paare = [(set(w), set(g)) for w, g in zip(wahr, gelesen) if w is not None]
    if not paare:
        return None
    zahlen = {k: (sum(k in w and k in g for w, g in paare), sum(k in g - w for w, g in paare), sum(k in w - g for w, g in paare))
              for k in sorted(set().union(*(w | g for w, g in paare)))}
    je = {k: {'n': r + u, 'f1': f1(r, v, u)} for k, (r, v, u) in zahlen.items()}
    return {'n_test': len(paare), 'genau_gleich': round(sum(w == g for w, g in paare) / len(paare), 4),
            'mikro_f1': f1(*map(sum, zip(*zahlen.values()))) if zahlen else 0.0,
            'makro_f1': round(sum(x['f1'] for x in je.values()) / len(je), 4) if je else 0.0, 'je_klasse': je}


def gewichte_lesen(schalter):
    """„satz:5,anderer:0.5“ → {satz: Gewicht}."""
    return {k: float(v) for k, v in (t.rsplit(':', 1) for t in schalter.split(',') if t)}


def fallgewichte(faelle, je_satz):
    """Gewicht je Fall nach seinem `satz` (Standard 1), auf Mittel 1 gebracht: Die Lernrate wirkt so wie ohne Gewichte."""
    if fremd := set(je_satz) - {d['satz'] for d in faelle}:
        raise ValueError(f'Gewicht für unbekannten Satz: {", ".join(sorted(fremd))}')
    roh = [je_satz.get(d['satz'], 1) for d in faelle]
    mittel = sum(roh) / len(roh)
    return [g / mittel for g in roh]


def fassung(paket):
    try:
        return metadata.version(paket)
    except metadata.PackageNotFoundError:
        return None


def ohne_ordner(argument):
    """Kürzt absolute Pfade auf den Dateinamen: Die Angaben kommen ins öffentliche Repo."""
    kopf, gleich, wert = argument.partition('=') if argument.startswith('--') else ('', '', argument)
    return kopf + gleich + (ntpath.basename(wert) if os.path.isabs(wert) or ntpath.isabs(wert) else wert)


def laufangaben(dateien, pakete, aufruf):
    angaben = {}
    for p in dateien:
        with open(p, 'rb') as f:
            inhalt = f.read()
        angaben[os.path.basename(p)] = {'sha256': hashlib.sha256(inhalt).hexdigest(), 'zeilen': inhalt.count(b'\n')}
    git = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=os.path.dirname(os.path.abspath(__file__)), capture_output=True, text=True)
    return {'dateien': angaben, 'software': {'python': sys.version.split()[0], **{p: fassung(p) for p in pakete}},
            'commit': git.stdout.strip() or None, 'aufruf': [ohne_ordner(a) for a in aufruf]}
