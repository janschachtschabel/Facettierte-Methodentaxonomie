"""Methodenwerte: Welche Methode passt zu welchen Merkmalen einer Stunde? Gelernt an ausgewerteten WLO-Beispielen.

    npx tsx scripts/methodenwahl/merkmale.mts /tmp/merkmale.json
    python3 scripts/methodenwahl/trainiere.py pruefen   <eingang> /tmp/merkmale.json evaluation/methodenwahl/kreuzpruefung.json
    python3 scripts/methodenwahl/trainiere.py schreiben <eingang> /tmp/merkmale.json data/methodenwerte.json
    python3 scripts/methodenwahl/trainiere.py falten    <eingang> /tmp/merkmale.json <ordner>

<eingang>: Ordner mit wlo-stellen.jsonl und den synthetischen Dateien (Etiketten ohne Texte, nicht im Repo).
Modell: P(Methode | Stunde) = Softmax(Grundgewicht + Summe über Stundenmerkmal × Methodenmerkmal), L2-Strafe LAMBDA.
Getrennt wird nach Anbieter, damit Beiträge derselben Reihe nicht in Training und Prüfung stehen. „falten“ schreibt je
Falte eine Tabelle und die zurückgehaltenen Fälle, für die Messung in der App.
Testfälle, Beiträge gleicher Herkunft und Einträge mit KI-Trainingsvorbehalt sind ausgeschlossen (auswertung-auswahl.csv).
"""
import collections
import csv
import hashlib
import json
import os
import sys
from urllib.parse import urlparse

import numpy as np
from scipy.optimize import minimize

WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FELDER = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf',
          'zielart', 'handlung', 'bildungsstufe', 'fachbereich', 'planungsprofil', 'kette']
LAMBDA, LAMBDA_GRUND = 40.0, 0.3
PASSUNG = 6
MIN_METHODEN = 4
SCHWELLE = 0.05
GROSS = ('r3', 'r4')
BEREICH = {'Primarstufe': 'primar', 'Sekundarstufe I': 'sek1', 'Sekundarstufe II': 'sek2', 'Berufliche Bildung': 'berufsbildung',
           'Hochschule': 'hochschule', 'Erwachsenenbildung': 'erwachsenenbildung'}


def zeilen(*pfad):
    with open(os.path.join(*pfad), encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def methoden_aus(stellen):
    return {k for _, art, k, p, *_ in stellen if art == 'methode' and k and k != 'ungueltig' and (p or 0) >= PASSUNG}


def tabelle(name):
    with open(os.path.join(WURZEL, 'scripts/wlo-praxis/daten', name), encoding='utf8') as f:
        return list(csv.DictReader(f))


def wlo(eingang):
    offen = {z['fall']: z['wlo_id'] for z in tabelle('auswertung-auswahl.csv') if z['teil'] == 'offen'}
    korpus = {z['wlo_id']: z for z in tabelle('korpus.csv')}
    aus = []
    for d in zeilen(eingang, 'wlo-stellen.jsonl'):
        m = methoden_aus(d['stellen'])
        if not m or d['fall'] not in offen:
            continue
        k = korpus.get(offen[d['fall']], {})
        gruppe = k.get('anbieter') or urlparse(k.get('url_ursprung') or k.get('url') or '').netloc or d['fall']
        aus.append({'fall': d['fall'], 'm': {**d['merkmale'], **d['weitere']}, 'methoden': m, 'gruppe': gruppe, 'art': d['art']})
    return aus


def synthetisch(eingang):
    fach = {d['fall']: d for d in zeilen(eingang, 'fach-je-ablauf.jsonl')}
    sicher = {d['fall']: {k for art, k, *_ in d['elemente'] if art == 'methode' and k} for d in zeilen(eingang, 'sichere-zuordnungen.jsonl')}
    aus = []
    for d in zeilen(eingang, 'ablaeufe-stellen.jsonl'):
        f = fach[d['fall']]
        m = methoden_aus(d['stellen']) | sicher.get(d['fall'], set())
        if m and f['bereich'] in BEREICH:  # ohne Kita, dort fehlen Stufe und Profil
            aus.append({'fall': d['fall'], 'methoden': m, 'teil': f['split'],
                        'm': {**d['merkmale'], 'bildungsstufe': BEREICH[f['bereich']], 'fachbereich': f['fachbereich']}})
    return aus


PHASEN = ['orientierung', 'erwerb', 'verstehen', 'anwendung', 'konsolidierung', 'problemloesen', 'metakognition', 'diagnose']
ALPHA = 20


def phasen(eingang, katalog):
    """In welcher Lernphase steht eine Methode? Gezählt an den sicheren Zuordnungen der synthetischen Abläufe.

    Je Methode die Anteile der acht Lernfunktionen. Wenige Beobachtungen werden mit ALPHA gedachten Beobachtungen zur Verteilung
    gezogen, die Methoden mit denselben Lernfunktionen im Katalog im Mittel zeigen.
    """
    stellen = {d['fall']: [k for _, art, k, *_ in d['stellen'] if art == 'phase'] for d in zeilen(eingang, 'ablaeufe-stellen.jsonl')}
    zahl, basis = collections.defaultdict(collections.Counter), collections.Counter()
    for d in zeilen(eingang, 'sichere-zuordnungen.jsonl'):
        offen = [p for p in d['phasen'] if p[2] is None]
        if len(offen) != len(stellen[d['fall']]):
            continue
        fkt = {p[0]: p[2] for p in d['phasen']}
        fkt.update({p[0]: x for p, x in zip(offen, stellen[d['fall']])})
        basis.update(x for x in fkt.values() if x in PHASEN)
        for art, k, _, nummern in d['elemente']:
            orte = [fkt[n] for n in nummern if fkt.get(n) in PHASEN]
            if art == 'methode' and k in katalog:
                for x in orte:
                    zahl[k][x] += 1 / len(orte)
    lf = {k: [m.split('=')[1] for m in v['merkmale'] if m.startswith('lernfunktion=')] for k, v in katalog.items()}
    # Verteilung nach Platz im Katalog: erste, zweite, weitere Lernfunktion, keine davon
    platz = lambda k, x: min(lf[k].index(x), 2) if x in lf[k] else 3
    summe, n = np.zeros(4), np.zeros(4)
    for k, c in zahl.items():
        g = sum(c.values())
        if g >= ALPHA:
            for x in PHASEN:
                summe[platz(k, x)] += c[x] / g
                n[platz(k, x)] += 1
    anteil = summe / n
    aus = {}
    for k in katalog:
        vor = np.array([anteil[platz(k, x)] for x in PHASEN])
        c = np.array([zahl[k][x] for x in PHASEN])
        p = (c + ALPHA * vor / vor.sum()) / (c.sum() + ALPHA)
        aus[k] = {x: round(float(v), 3) for x, v in zip(PHASEN, p)}
    g = sum(basis.values())
    return {'basis': {x: round(basis[x] / g, 3) for x in PHASEN}, 'methoden': aus, 'beobachtet': {k: round(sum(c.values())) for k, c in zahl.items() if sum(c.values()) >= 0.5}}


class Modell:
    """art: 'merkmale' (Stundenmerkmal × Methodenmerkmal) oder 'methode' (Stundenmerkmal × einzelne Methode, zum Vergleich)."""

    def __init__(self, faelle, katalog, felder=FELDER, art='merkmale', lam=LAMBDA, runden=150):
        self.felder = felder
        self.methoden = sorted(set(katalog) | {k for f in faelle for k in f['methoden']})
        ix = {k: i for i, k in enumerate(self.methoden)}
        if art == 'merkmale':
            n = collections.Counter(x for k in katalog.values() for x in k['merkmale'])
            self.mm = sorted(x for x, c in n.items() if c >= MIN_METHODEN)
            self.V = np.array([[x in katalog.get(k, {'merkmale': ()})['merkmale'] for x in self.mm] for k in self.methoden], np.float32)
        else:
            self.mm, self.V = self.methoden, np.eye(len(self.methoden), dtype=np.float32)
        self.sm = sorted({x for f in faelle for x in self.stunde(f['m'])})
        self.six = {x: i for i, x in enumerate(self.sm)}
        X, Y = self.matrix(faelle), np.zeros((len(faelle), len(ix)), np.float32)
        for i, f in enumerate(faelle):
            for k in f['methoden']:
                Y[i, ix[k]] = 1
        N, K, form = Y.sum(1, keepdims=True), len(ix), (len(self.sm), len(self.mm))

        def ziel(t):
            t = t.astype(np.float32)
            b, W = t[:K], t[K:].reshape(form)
            p = self.logsoftmax(b + (X @ W) @ self.V.T)
            G = np.exp(p) * N - Y
            wert = -(Y * p).sum() + LAMBDA_GRUND / 2 * (b @ b) + lam / 2 * (W ** 2).sum()
            return float(wert), np.concatenate([G.sum(0) + LAMBDA_GRUND * b, (X.T @ (G @ self.V) + lam * W).ravel()]).astype(np.float64)

        t = minimize(ziel, np.zeros(K + form[0] * form[1]), jac=True, method='L-BFGS-B', options={'maxiter': runden, 'maxcor': 8}).x
        self.b, self.W = t[:K].astype(np.float32), t[K:].reshape(form).astype(np.float32)

    def stunde(self, m):
        return [f'{p}={m[p]}' for p in self.felder if m.get(p)]

    def matrix(self, faelle):
        X = np.zeros((len(faelle), len(self.sm)), np.float32)
        for i, f in enumerate(faelle):
            for x in self.stunde(f['m']):
                if x in self.six:
                    X[i, self.six[x]] = 1
        return X

    @staticmethod
    def logsoftmax(s):
        m = s.max(1, keepdims=True)
        return s - m - np.log(np.exp(s - m).sum(1, keepdims=True))

    def werte(self, faelle):
        return self.b + (self.matrix(faelle) @ self.W) @ self.V.T

    def tabelle(self, faelle, katalog, phasenwerte):
        haeufig = {k for f in faelle for k in f['methoden']}
        gew = {}
        for i, x in enumerate(self.sm):
            z = {self.mm[j]: round(float(self.W[i, j]), 3) for j in np.flatnonzero(abs(self.W[i]) >= SCHWELLE)}
            if z:
                gew[x] = z
        grund = {k: round(float(v), 3) for k, v in zip(self.methoden, self.b) if k in katalog}
        nie = [v for k, v in grund.items() if k not in haeufig]
        return {'version': 1, 'hinweis': 'Erzeugt von scripts/methodenwahl/trainiere.py; nicht von Hand ändern.', 'faelle': len(faelle),
                'grundNeu': round(float(np.median(nie)), 3), 'grund': grund, 'gewichte': gew, 'phasen': phasenwerte}


class Beliebt:
    """Grundlinie: immer die häufigsten Methoden."""

    def __init__(self, faelle, katalog):
        n = collections.Counter(k for f in faelle for k in f['methoden'])
        self.methoden = sorted(set(katalog) | set(n))
        self.b = np.array([n[k] for k in self.methoden], np.float32)

    def werte(self, faelle):
        return np.tile(self.b, (len(faelle), 1))


def falten(faelle, n=5):
    """Fälle eines Anbieters bleiben zusammen; große Anbieter zuerst in die kleinste Falte."""
    gr = collections.Counter(f['gruppe'] for f in faelle)
    voll, ort = [0] * n, {}
    for g, c in sorted(gr.items(), key=lambda x: (-x[1], x[0])):
        i = voll.index(min(voll))
        ort[g] = i
        voll[i] += c
    return np.array([ort[f['gruppe']] for f in faelle])


def treffer(modell, faelle, nur=None):
    """Je Fall: Anteil der verwendeten Methoden unter den ersten 5, 10 und 20. nur: Rang nur unter diesen Methoden."""
    ix = {k: i for i, k in enumerate(modell.methoden)}
    s = modell.werte(faelle).copy()
    if nur is not None:
        s[:, [i for k, i in ix.items() if k not in nur]] = -1e9
    aus = {}
    for z, f in zip(s, faelle):
        gesucht = [k for k in f['methoden'] if k in ix and (nur is None or k in nur)]
        if gesucht:
            r = [int((z > z[ix[k]]).sum()) for k in gesucht]
            aus[f['fall']] = [float(np.mean([x < n for x in r])) for n in (5, 10, 20)]
    return aus


def kennwerte(t, gruppen):
    """Mittel in Prozent mit 95-%-Bereich; der Bootstrap zieht ganze Anbieter."""
    faelle = list(t)
    A = np.array([t[f] for f in faelle])
    g = np.array([gruppen[f] for f in faelle])
    namen, inv = np.unique(g, return_inverse=True)
    S = np.zeros((len(namen), 3))
    np.add.at(S, inv, A)
    n = np.bincount(inv).astype(float)
    zug = np.random.default_rng(42).integers(0, len(namen), (2000, len(namen)))
    B = 100 * S[zug].sum(1) / n[zug].sum(1)[:, None]
    lo, hi = np.percentile(B, [2.5, 97.5], axis=0)
    return {'faelle': len(faelle), **{f'unter{k}': [round(100 * A[:, i].mean(), 1), round(lo[i], 1), round(hi[i], 1)] for i, k in enumerate((5, 10, 20))}}


def pruefen(eingang, katalog, aus):
    W, S = wlo(eingang), synthetisch(eingang)
    gross = {k for k, v in katalog.items() if v['reichweite'] in GROSS}
    ort = falten(W)
    gruppen = {f['fall']: f['gruppe'] for f in W}
    stunde7 = FELDER[:7]
    varianten = {
        'beliebt': lambda t: Beliebt(t, katalog),
        'nur Kette': lambda t: Modell(t, katalog, ['kette']),
        'Merkmal x Merkmal': lambda t: Modell(t, katalog),
        'Merkmal x Methode': lambda t: Modell(t, katalog, art='methode', lam=3),
        'ohne die sieben Stundenmerkmale': lambda t: Modell(t, katalog, [p for p in FELDER if p not in stunde7]),
    }
    for p in FELDER:
        varianten[f'ohne {p}'] = lambda t, p=p: Modell(t, katalog, [x for x in FELDER if x != p])
    erg = {'daten': {n: hashlib.sha256(open(os.path.join(eingang, n), 'rb').read()).hexdigest() for n in sorted(os.listdir(eingang)) if n.endswith('.jsonl')},
           'lambda': LAMBDA, 'wlo_faelle': len(W), 'anbieter': len(set(gruppen.values())), 'wlo': {}, 'synthetisch': {}}
    for name, bau in varianten.items():
        alle, gr = {}, {}
        for i in range(5):
            m = bau([f for f, o in zip(W, ort) if o != i])
            te = [f for f, o in zip(W, ort) if o == i]
            alle.update(treffer(m, te))
            gr.update(treffer(m, te, gross))
        erg['wlo'][name] = {'alle': kennwerte(alle, gruppen), 'grossformen': kennwerte(gr, gruppen)}
        print(name, erg['wlo'][name], flush=True)
    rng = np.random.default_rng(42)
    lern = [f for f in S if f['teil'] == 'train']
    lern = [lern[i] for i in rng.permutation(len(lern))[:8000]]
    mess = [f for f in S if f['teil'] != 'train']
    eigen = {f['fall']: f['fall'] for f in mess}
    for name, bau in (('beliebt', varianten['beliebt']), ('Merkmal x Merkmal', varianten['Merkmal x Merkmal'])):
        m = bau(lern)
        erg['synthetisch'][name] = {'synthetisch → synthetisch': kennwerte(treffer(m, mess), eigen), 'synthetisch → WLO': kennwerte(treffer(m, W), gruppen)}
        print(name, erg['synthetisch'][name], flush=True)
    m = varianten['Merkmal x Merkmal'](W)
    erg['synthetisch']['WLO → synthetisch'] = kennwerte(treffer(m, mess), eigen)
    json.dump(erg, open(aus, 'w'), ensure_ascii=False, indent=1)


def hauptprogramm():
    befehl, eingang, kat, aus = sys.argv[1:5]
    katalog = json.load(open(kat, encoding='utf8'))
    if befehl == 'pruefen':
        return pruefen(eingang, katalog, aus)
    W, P = wlo(eingang), phasen(eingang, katalog)
    P.pop('beobachtet') if befehl == 'falten' else None
    schreib = lambda t, p: json.dump(t, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    if befehl == 'schreiben':
        return schreib(Modell(W, katalog).tabelle(W, katalog, P), aus)
    os.makedirs(aus, exist_ok=True)
    ort = falten(W)
    for i in range(5):
        t = [f for f, o in zip(W, ort) if o != i]
        schreib(Modell(t, katalog).tabelle(t, katalog, P), os.path.join(aus, f'werte-{i}.json'))
        with open(os.path.join(aus, f'faelle-{i}.jsonl'), 'w', encoding='utf8') as f:
            for x, o in zip(W, ort):
                if o == i:
                    f.write(json.dumps({**x, 'methoden': sorted(x['methoden']), 'm': {k: v for k, v in x['m'].items() if v}}, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    hauptprogramm()
