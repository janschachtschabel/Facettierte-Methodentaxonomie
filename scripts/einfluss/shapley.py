"""Erklärter Anteil einer Zielgröße für alle Merkmalskombinationen und Shapley-Werte (numpy).

Lineares Modell mit Ridge auf 0/1-Spalten je Wert. Weil dafür nur die Kreuzprodukte (Gram-Matrizen) nötig sind, lassen
sich alle 2^k Kombinationen exakt rechnen, statt Reihenfolgen zu ziehen. Der erklärte Anteil ist
1 − Fehlerquadrate(Modell) / Fehlerquadrate(nur Mittelwert der Lernfälle), gemessen auf nicht gelernten Fällen.
"""
import math

import numpy as np


def einheitsspalten(werte):
    """Fälle × Werte als 0/1; None bekommt keine Spalte, eine Liste mehrere. Gibt (Matrix, Namen) zurück."""
    listen = [[] if w is None else w if isinstance(w, list) else [w] for w in werte]
    namen = sorted({w for ws in listen for w in ws})
    ort = {w: i for i, w in enumerate(namen)}
    m = np.zeros((len(listen), len(namen)), dtype=np.float32)
    for i, ws in enumerate(listen):
        m[i, [ort[w] for w in ws]] = 1
    return m, namen


def produkte(X, Y, gewicht=None):
    """Kreuzprodukte (X'X, X'Y, Summe Y²) mit Konstante in der letzten Spalte von X."""
    X1 = np.hstack([X, np.ones((len(X), 1), X.dtype)])
    if gewicht is None:
        gewicht = np.ones(len(X), X.dtype)
    Xg = X1 * gewicht[:, None]
    return (Xg.T @ X1).astype(float), (Xg.T @ Y).astype(float), float((gewicht[:, None] * Y * Y).sum())


def vorbereitet(lern, mess):
    """Zieht die Zielspalten heraus: danach hängt der Aufwand nicht mehr davon ab, wie viele Ketten oder Methoden es gibt."""
    return lern[0], lern[1] @ mess[1].T, lern[1] @ lern[1].T, mess[0], mess[2]


def fehler(vor, spalten, ridge):
    """Fehlerquadrate auf den Messfällen; spalten sind Indizes ohne Konstante."""
    A, LM, LL, G, yy = vor
    s = np.append(np.asarray(spalten, dtype=int), len(A) - 1)
    feld = np.ix_(s, s)
    A = A[feld]
    A[np.diag_indices(len(s) - 1)] += ridge
    A[-1, -1] += 1e-9
    inv = np.linalg.inv(A)
    return yy - 2 * float((inv * LM[feld].T).sum()) + float(((inv @ LL[feld] @ inv) * G[feld]).sum())


def alle_anteile(paare, gruppen, ridge=5.0):
    """Erklärter Anteil je Kombination (Index = Bitmaske) über alle (Lern-, Mess-)Paare zusammen."""
    k = len(gruppen)
    summe = np.zeros(2 ** k)
    for paar in paare:
        vor = vorbereitet(*paar)
        for maske in range(2 ** k):
            summe[maske] += fehler(vor, [s for i in range(k) if maske >> i & 1 for s in gruppen[i]], ridge)
    return 1 - summe / summe[0]


def shapley(anteile):
    """Shapley-Wert je Merkmal aus den Anteilen aller Kombinationen."""
    k = int(math.log2(len(anteile)))
    masken = np.arange(len(anteile))
    groesse = np.array([bin(m).count('1') for m in masken])
    gewicht = np.array([math.factorial(g) * math.factorial(k - g - 1) / math.factorial(k) if g < k else 0 for g in range(k + 1)])
    aus = np.zeros(k)
    for i in range(k):
        ohne = masken[(masken >> i & 1) == 0]
        aus[i] = (gewicht[groesse[ohne]] * (anteile[ohne | 1 << i] - anteile[ohne])).sum()
    return aus


def shapley_gezogen(wert, k, reihenfolgen, seed):
    """Shapley-Werte aus zufälligen Reihenfolgen, je mit ihrer Umkehrung. Gibt (Werte, Standardfehler der Ziehung) zurück.

    wert(frozenset von Merkmalsnummern) ist der erklärte Anteil; gleiche Mengen werden nur einmal gerechnet.
    """
    zufall, bekannt, paare = np.random.default_rng(seed), {}, []

    def v(wahl):
        wahl = frozenset(wahl)
        if wahl not in bekannt:
            bekannt[wahl] = wert(wahl)
        return bekannt[wahl]

    for _ in range(reihenfolgen // 2):
        folge, zug = zufall.permutation(k).tolist(), np.zeros(k)
        for f in (folge, folge[::-1]):
            for j, i in enumerate(f):
                zug[i] += (v(f[:j + 1]) - v(f[:j])) / 2
        paare.append(zug)
    z = np.array(paare)
    return z.mean(0), z.std(0, ddof=1) / np.sqrt(len(z)) if len(z) > 1 else np.full(k, np.nan)


def kennzahlen(anteile):
    """Shapley, allein, zuletzt hinzu und Gesamtanteil aus einer Rechnung."""
    k, voll = int(math.log2(len(anteile))), len(anteile) - 1
    return {'shapley': shapley(anteile), 'allein': np.array([anteile[1 << i] for i in range(k)]),
            'zuletzt': np.array([anteile[voll] - anteile[voll ^ 1 << i] for i in range(k)]), 'gesamt': anteile[voll]}
