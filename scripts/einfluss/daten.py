"""Liest die vorhandenen Beschriftungen für die Einflussanalyse zusammen (nur Standardbibliothek).

<paket>: Trainingspaket (daten.jsonl, daten-zurueckgehalten.jsonl). <eingang>: Ordner mit ablaeufe-stellen.jsonl,
sichere-zuordnungen.jsonl, wlo-stellen.jsonl. Beide liegen nicht im Repo; Prüfsummen stehen im Ergebnis.
"""
import hashlib
import json
import os

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
GRUPPEN = {
    'ziel': ['zielart', 'handlung'],
    'verlauf': ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf'],
    'rahmen': ['bildungsstufe', 'fachbereich', 'planungsprofil'],
}
PARAMETER = [p for ps in GRUPPEN.values() for p in ps]
KITA = 'u-B1-'
PASSUNG = 6


def zeilen(*pfad):
    with open(os.path.join(*pfad), encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def pruefsummen(*dateien):
    return {os.path.basename(d): hashlib.sha256(open(d, 'rb').read()).hexdigest() for d in dateien}


def methoden(eingang):
    """Fall → Menge der Methoden aus beiden Zuordnungen."""
    aus = {}
    for name in ('ablaeufe-stellen.jsonl', 'wlo-stellen.jsonl'):
        for d in zeilen(eingang, name):
            aus[d['fall']] = {k for _, art, k, p, *_ in d['stellen'] if art == 'methode' and k and k != 'ungueltig' and (p or 0) >= PASSUNG}
    for d in zeilen(eingang, 'sichere-zuordnungen.jsonl'):
        aus.setdefault(d['fall'], set()).update(k for art, k, *_ in d['elemente'] if art == 'methode' and k)
    return aus


def saetze(paket, eingang=None, kita=False):
    """Satz → Fälle {fall, m (Merkmale), kette, ok, methoden, lernfall}. lernfall ist nur bei synth gesetzt."""
    meth = methoden(eingang) if eingang else {}
    aus = {'synth': [], 'wlo-praxis': [], 'wlo-gold': []}
    alle = [(d, True) for d in zeilen(paket, 'daten.jsonl')] + [(d, False) for d in zeilen(paket, 'daten-zurueckgehalten.jsonl')]
    for d, lernfall in alle:
        f = d['fall']
        satz = 'synth' if f[0] == 'u' else 'wlo-praxis' if f[0] == 'x' else 'wlo-gold' if f[0] in 'wpf' else None
        if not satz or not d['labels'].get('kette') or f.startswith(KITA) and not kita:
            continue
        aus[satz].append({'fall': f, 'm': {p: d['labels'].get(p) for p in PARAMETER}, 'kette': d['labels']['kette'],
                          'ok': set(d['kette_ok']) | {d['labels']['kette']}, 'methoden': meth.get(f, set()), 'lernfall': lernfall})
    return aus
