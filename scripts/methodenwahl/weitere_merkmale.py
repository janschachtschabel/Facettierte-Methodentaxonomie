"""Was sagen weitere Merkmale über Großformen und Einzelmethoden aus, wenn ihre Werte bekannt sind?

    OPENBLAS_NUM_THREADS=1 python3 scripts/methodenwahl/weitere_merkmale.py <eingang> /tmp/merkmale.json <kandidaten> <sechs> <ausgabe.json> [zusatz.jsonl ...]

<eingang>: wie bei trainiere.py. <kandidaten>: Ordner mit merkmalskandidaten.jsonl (sieben Merkmale). <sechs>: Ordner mit
merkmale-uebrige.jsonl (sechs Merkmale). Beide nicht im Repo. Die übrigen Lesungen liegen in evaluation/kettenfix/parameterlisten/lesungen.
Weitere Dateien mit Zeilen {"fall", "m": {merkmal: [wert, grundlage]}} werden als zusätzliche Kandidaten gemessen.

Verwendete Methoden kommen aus der WLO-Auswertung, die Merkmale aus getrennten Lesungen der Kurzanfrage. Fünf Falten nach Anbieter,
gemessen wird je Fall an Modellen, die seinen Anbieter nicht kennen. Unterschiede sind gepaart, Bereiche aus gezogenen Anbietern.
"""
import collections
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trainiere import GROSS, LAMBDA, WURZEL, Beliebt, Modell, falten, wlo, zeilen  # noqa: E402

LESUNGEN = os.path.join(WURZEL, 'evaluation/kettenfix/parameterlisten/lesungen')
NEUN = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart', 'handlung']
RAHMEN = ['bildungsstufe', 'fachbereich', 'planungsprofil']
ZWOELF = ['kompetenzbereich', 'facharbeitsweise', 'wissensart', 'verfahren', 'ansatz', 'lernprozess', 'strittigkeit', 'praxis', 'diskurs',
          'material', 'problemstruktur', 'aktivitaet']
STELLEN = {'gross': (1, 3, 5), 'klein': (3, 5, 10)}


def werte(m):
    """{'p': [wert oder liste, grundlage] oder None} → {'p': [werte]} ohne „keine-angabe“."""
    aus = {}
    for p, x in m.items():
        w = x[0] if x else None
        w = [y for y in (w if isinstance(w, list) else [w]) if y and y != 'keine-angabe']
        if w:
            aus[p] = w
    return aus


class Mehrwertig(Modell):
    def stunde(self, m):
        return [f'{p}={w}' for p in self.felder for w in m.get(p, ())]


def laden(eingang, kandidaten, sechs, zusatz=()):
    m, herkunft = collections.defaultdict(dict), {}
    quellen = [('N', os.path.join(LESUNGEN, 'N.jsonl'))] + [(b, os.path.join(LESUNGEN, b + '.jsonl')) for b in ('P1', 'P2', 'P3')]
    quellen += [('sieben', os.path.join(kandidaten, 'merkmalskandidaten.jsonl')), ('sechs', os.path.join(sechs, 'merkmale-uebrige.jsonl'))]
    quellen += [(os.path.basename(z), z) for z in zusatz]
    dabei = {d['fall'] for d in zeilen(quellen[0][1])}
    for name, pfad in quellen:
        for d in zeilen(pfad):
            if d['fall'] in dabei:
                w = werte(d['m'])
                m[d['fall']].update(w)
                for p in d['m']:
                    herkunft.setdefault(p, name)
    for d in zeilen(LESUNGEN, 'K.jsonl'):
        if d['kette']:
            m[d['fall']]['kette'] = [d['kette']]
    faelle = []
    for f in wlo(eingang):
        if f['fall'] in dabei:
            faelle.append({**f, 'm': {**m[f['fall']], **{p: [f['m'][p]] for p in RAHMEN if f['m'].get(p)}}})
    return faelle, [p for p in herkunft if p not in NEUN], herkunft


def ziel(faelle, katalog, art):
    """Nur die Methoden der Ebene; Fälle ohne eine solche fallen weg."""
    kat = {k: v for k, v in katalog.items() if (v['reichweite'] in GROSS) == (art == 'gross')}
    return [{**f, 'methoden': f['methoden'] & set(kat)} for f in faelle if f['methoden'] & set(kat)], kat


def eine_falte(auftrag):
    name, felder, lam, art, i = auftrag
    F, kat, ort = DATEN[art]
    t, p = [f for f, o in zip(F, ort) if o != i], [f for f, o in zip(F, ort) if o == i]
    modell = Mehrwertig(t, kat, felder, lam=lam) if felder else Beliebt(t, kat)
    s = modell.werte(p)
    lp = Modell.logsoftmax(np.log(s + 0.5) if not felder else s)
    ix = {k: j for j, k in enumerate(modell.methoden)}
    aus = {}
    for z, l, f in zip(s, lp, p):
        j = [ix[k] for k in f['methoden']]
        # Gleichstände zählen gegen den Vorschlag
        r = [int((z >= z[x]).sum()) - 1 for x in j]
        aus[f['fall']] = [float(np.mean([x < n for x in r])) for n in STELLEN[art]] + [float(min(r) < STELLEN[art][1])] + [float(np.mean(l[j]))]
    return name, art, aus


def bereich(D, gruppen):
    namen, inv = np.unique(gruppen, return_inverse=True)
    S = np.zeros((len(namen), D.shape[1]))
    np.add.at(S, inv, D)
    n = np.bincount(inv).astype(float)
    zug = np.random.default_rng(42).integers(0, len(namen), (2000, len(namen)))
    B = S[zug].sum(1) / n[zug].sum(1)[:, None]
    return D.mean(0), *np.percentile(B, [2.5, 97.5], axis=0)


def auftraege(kandidaten):
    basis = NEUN + RAHMEN
    v = {'haeufigste': ([], LAMBDA), 'neun': (NEUN, LAMBDA), 'basis': (basis, LAMBDA), 'nur kette': (['kette'], LAMBDA), 'basis+kette': (basis + ['kette'], LAMBDA),
         'basis+zwoelf': (basis + ZWOELF, LAMBDA), 'basis+alle': (basis + kandidaten, LAMBDA), 'basis+alle, Strafe x2': (basis + kandidaten, 2 * LAMBDA),
         'basis+alle, Strafe x4': (basis + kandidaten, 4 * LAMBDA), 'basis+alle+kette': (basis + kandidaten + ['kette'], LAMBDA)}
    for p in basis:
        v[f'allein {p}'] = ([p], LAMBDA)
        v[f'ohne {p}'] = ([x for x in basis + kandidaten if x != p], LAMBDA)
    for p in kandidaten:
        v[f'allein {p}'] = ([p], LAMBDA)
        v[f'dazu {p}'] = (basis + [p], LAMBDA)
    return v


def bericht(erg, faelle, art):
    F = [f for f in faelle if f['fall'] in erg['basis']]
    g = np.array([f['gruppe'] for f in F])
    A = {n: np.array([e[f['fall']] for f in F]) for n, e in erg.items()}
    felder = [f'unter{n}' for n in STELLEN[art]] + [f'eine_unter{STELLEN[art][1]}', 'loglik']
    aus = {'faelle': len(F), 'anbieter': len(set(g)), 'werte': {}}
    for n, a in A.items():
        bezug = A['haeufigste'] if n.startswith('allein') else A['basis+alle'] if n.startswith('ohne') else A['basis']
        z = {}
        for titel, D in (('wert', a), ('unterschied', a - bezug)):
            mi, lo, hi = bereich(D, g)
            z[titel] = {f: [round(float(x) * (1 if f == 'loglik' else 100), 3 if f == 'loglik' else 1) for x in (mi[i], lo[i], hi[i])] for i, f in enumerate(felder)}
        aus['werte'][n] = z
    return aus


def hauptprogramm():
    global DATEN
    eingang, kat, kandidaten, sechs, ziel_datei, *zusatz = sys.argv[1:]
    katalog = json.load(open(kat, encoding='utf8'))
    faelle, kand, herkunft = laden(eingang, kandidaten, sechs, zusatz)
    DATEN = {}
    for art in STELLEN:
        F, k = ziel(faelle, katalog, art)
        DATEN[art] = (F, k, falten(F))
    v = auftraege(kand)
    arbeit = [(n, f, lam, art, i) for art in STELLEN for n, (f, lam) in v.items() for i in range(5)]
    erg = {a: collections.defaultdict(dict) for a in STELLEN}
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) - 1)) as pool:
        for n, art, e in pool.map(eine_falte, arbeit, chunksize=4):
            erg[art][n].update(e)
    angabe = {p: round(100 * float(np.mean([p in f['m'] for f in faelle])), 1) for p in NEUN + RAHMEN + kand}
    aus = {'faelle': len(faelle), 'lambda': LAMBDA, 'herkunft': herkunft, 'mit_angabe_prozent': angabe, **{a: bericht(erg[a], faelle, a) for a in STELLEN}}
    json.dump(aus, open(ziel_datei, 'w', encoding='utf8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    hauptprogramm()
