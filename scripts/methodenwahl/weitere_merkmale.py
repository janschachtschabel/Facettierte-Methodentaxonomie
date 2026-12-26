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
        if isinstance(w, list) and len(w) == 2 and isinstance(w[1], float):  # Wortmuster: [[wert, p], …], der erste zählt
            w = w[0]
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


def leser_laden(pfade):
    """Lesungen ({'m': {p: [wert, grundlage]}}) oder Vorhersagen von GeistBERT ({p: {'wert'}} bzw. {p: {'werte'}})."""
    aus = collections.defaultdict(lambda: {'m': {}, 'felder': set()})
    for pfad in pfade:
        for d in zeilen(pfad):
            m = d['m'] if 'm' in d else {p: [x.get('werte', x.get('wert')), 1] for p, x in d.items() if isinstance(x, dict)}
            aus[d['fall']]['m'].update(werte(m))
            aus[d['fall']]['felder'] |= set(m)
    return dict(aus)


def bereich(D, gruppen):
    namen, inv = np.unique(gruppen, return_inverse=True)
    S = np.zeros((len(namen), D.shape[1]))
    np.add.at(S, inv, D)
    n = np.bincount(inv).astype(float)
    zug = np.random.default_rng(42).integers(0, len(namen), (2000, len(namen)))
    B = S[zug].sum(1) / n[zug].sum(1)[:, None]
    return D.mean(0), *np.percentile(B, [2.5, 97.5], axis=0)


def auftraege(kandidaten, neu):
    """kandidaten: schon früher gelesene Merkmale, neu: die aus den zusätzlichen Dateien. Volle Sätze mit doppelter Strafe."""
    basis, voll = NEUN + RAHMEN, 2 * LAMBDA
    v = {'haeufigste': ([], LAMBDA), 'neun': (NEUN, LAMBDA), 'basis': (basis, LAMBDA), 'nur kette': (['kette'], LAMBDA), 'basis+kette': (basis + ['kette'], LAMBDA),
         'basis+zwoelf': (basis + ZWOELF, voll), 'basis+alle': (basis + kandidaten, voll), 'basis+alle, Strafe x1': (basis + kandidaten, LAMBDA),
         'basis+alle, Strafe x4': (basis + kandidaten, 4 * LAMBDA), 'basis+alle+kette': (basis + kandidaten + ['kette'], voll)}
    if neu:
        v['basis+neu'] = (basis + neu, voll)
        v['basis+alle+neu'] = (basis + kandidaten + neu, voll)
        v['basis+alle+neu, Strafe x4'] = (basis + kandidaten + neu, 2 * voll)
    for p in basis + kandidaten + neu:
        v[f'allein {p}'] = ([p], LAMBDA)
    for p in kandidaten + neu:
        v[f'dazu {p}'] = (basis + [p], LAMBDA)
    for p in neu:
        v[f'zu allen {p}'] = (basis + kandidaten + [p], voll)
    return v


def bericht(erg, faelle, art):
    F = [f for f in faelle if f['fall'] in erg['basis']]
    g = np.array([f['gruppe'] for f in F])
    A = {n: np.array([e[f['fall']] for f in F]) for n, e in erg.items()}
    felder = [f'unter{n}' for n in STELLEN[art]] + [f'eine_unter{STELLEN[art][1]}', 'loglik']
    aus = {'faelle': len(F), 'anbieter': len(set(g)), 'werte': {}}
    for n, a in A.items():
        bezug = A['haeufigste'] if n.startswith('allein') else A['basis+alle'] if n.startswith('zu allen') or '+neu' in n and '+alle' in n else A['basis']
        z = {}
        for titel, D in (('wert', a), ('unterschied', a - bezug)):
            mi, lo, hi = bereich(D, g)
            z[titel] = {f: [round(float(x) * (1 if f == 'loglik' else 100), 3 if f == 'loglik' else 1) for x in (mi[i], lo[i], hi[i])] for i, f in enumerate(felder)}
        aus['werte'][n] = z
    # Erkennen gegen Empfehlen: Nennt die Anfrage ein Verfahren oder nicht?
    genannt = np.array([f['m'].get('verfahren', ['keines']) != ['keines'] for f in F])
    aus['teile'] = {}
    for titel, teil in (('verfahren_genannt', genannt), ('kein_verfahren_genannt', ~genannt)):
        aus['teile'][titel] = {'faelle': int(teil.sum())}
        for n in ('haeufigste', 'basis', 'basis+alle', 'basis+alle+neu'):
            if n in A:
                x, y = (bereich(100 * d[teil][:, 1:2], g[teil]) for d in (A[n], A[n] - A['basis']))
                aus['teile'][titel][n] = {'wert': [round(float(i[0]), 1) for i in x], 'unterschied': [round(float(i[0]), 1) for i in y]}
    return aus


def leservergleich(faelle, katalog, leser, felder, lam, lueckenfest=()):
    """Gleiche Modelle, gelernt an bekannten Werten: Wie viel bleibt, wenn ein anderer Leser die Merkmale der Prüffälle liest?

    lueckenfest: Jeder Lernfall kommt ein zweites Mal vor, nur mit diesen Merkmalen; die doppelte Strafe gleicht die doppelte Zahl aus."""
    aus = {}
    for art in STELLEN:
        F, kat = ziel(faelle, katalog, art)
        ort, zeilen_, gruppen = falten(F), [], []
        for i in range(5):
            p = [f for f, o in zip(F, ort) if o == i and f['fall'] in leser]
            lern = [f for f, o in zip(F, ort) if o != i]
            if lueckenfest:
                lern = lern + [{**f, 'm': {q: w for q, w in f['m'].items() if q in lueckenfest}} for f in lern]
            modell = Mehrwertig(lern, kat, felder, lam=2 * lam if lueckenfest else lam)
            ix = {k: j for j, k in enumerate(modell.methoden)}
            anders = [{**f, 'm': {**{q: w for q, w in f['m'].items() if q not in leser[f['fall']]['felder']}, **leser[f['fall']]['m']}} for f in p]
            for f, z, y in zip(p, modell.werte(p), modell.werte(anders)):
                zeilen_.append([np.mean([(s >= s[ix[k]]).sum() <= STELLEN[art][1] for k in f['methoden']]) for s in (z, y)])
                gruppen.append(f['gruppe'])
        A = 100 * np.array(zeilen_, float)
        mi, lo, hi = bereich(np.c_[A, A[:, 1] - A[:, 0]], np.array(gruppen))
        aus[art] = {'faelle': len(A), 'je_fall': (A[:, 1], gruppen), **{n: [round(float(x[i]), 1) for x in (mi, lo, hi)] for i, n in enumerate(('bekannt', 'gelesen', 'unterschied'))}}
    return aus


def lesen():
    """weitere_merkmale.py lesen <eingang> /tmp/merkmale.json <kandidaten> <sechs> <ausgabe.json> <zusatz.jsonl|-> <name>=<datei>[,<datei>…] …"""
    eingang, kat, kandidaten, sechs, ziel_datei, zusatz, *leser = sys.argv[2:]
    katalog = json.load(open(kat, encoding='utf8'))
    faelle, kand, _ = laden(eingang, kandidaten, sechs, () if zusatz == '-' else zusatz.split(','))
    aus, laeufe = {}, {}
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) - 1)) as pool:
        for x in leser:
            name, pfade = x.split('=', 1)
            L = leser_laden(pfade.split(','))
            kann = set().union(*(m['felder'] for m in L.values()))
            aus[name] = {'merkmale': sorted(kann & set(NEUN + RAHMEN + kand))}
            alle = [p for p in NEUN + RAHMEN + kand if p in kann or p in RAHMEN]
            for satz, felder, fest in (('gelesene', alle, ()), ('neun_plus_rahmen', NEUN + RAHMEN, ()), ('lueckenfest', alle, set(NEUN + RAHMEN))):
                laeufe[name, satz] = pool.submit(leservergleich, faelle, katalog, L, felder, 2 * LAMBDA, fest)
        for (name, satz), lauf in laeufe.items():
            aus[name][satz] = lauf.result()
        for name, e in aus.items():
            for art in STELLEN:  # gepaart: alle Merkmale des Lesers gegen neun plus Rahmen, beide gelesen
                (b, g) = e['neun_plus_rahmen'][art].pop('je_fall')
                for satz in ('gelesene', 'lueckenfest'):
                    a, _ = e[satz][art].pop('je_fall')
                    e.setdefault(f'gewinn_{satz}', {})[art] = [round(float(x[0]), 1) for x in bereich((a - b)[:, None], np.array(g))]
            print(name, json.dumps(e, ensure_ascii=False), flush=True)
    json.dump(aus, open(ziel_datei, 'w', encoding='utf8'), ensure_ascii=False, indent=1)


def hauptprogramm():
    global DATEN
    eingang, kat, kandidaten, sechs, ziel_datei, *zusatz = sys.argv[1:]
    katalog = json.load(open(kat, encoding='utf8'))
    faelle, kand, herkunft = laden(eingang, kandidaten, sechs, zusatz)
    DATEN = {}
    for art in STELLEN:
        F, k = ziel(faelle, katalog, art)
        DATEN[art] = (F, k, falten(F))
    neu = [p for p in kand if herkunft[p] in {os.path.basename(z) for z in zusatz}]
    v = auftraege([p for p in kand if p not in neu], neu)
    arbeit = [(n, f, lam, art, i) for art in STELLEN for n, (f, lam) in v.items() for i in range(5)]
    erg = {a: collections.defaultdict(dict) for a in STELLEN}
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) - 1)) as pool:
        for n, art, e in pool.map(eine_falte, arbeit, chunksize=4):
            erg[art][n].update(e)
    angabe = {p: round(100 * float(np.mean([p in f['m'] for f in faelle])), 1) for p in NEUN + RAHMEN + kand}
    aus = {'faelle': len(faelle), 'lambda': LAMBDA, 'herkunft': herkunft, 'mit_angabe_prozent': angabe, **{a: bericht(erg[a], faelle, a) for a in STELLEN}}
    json.dump(aus, open(ziel_datei, 'w', encoding='utf8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    lesen() if sys.argv[1] == 'lesen' else hauptprogramm()
