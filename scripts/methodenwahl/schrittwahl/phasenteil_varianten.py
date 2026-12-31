"""Tabellen für die Fehlersuche am Phasenteil (PLAN.md, Abschnitt „Fehlersuche am Phasenteil“). Keine Änderung am App-Code:
jede Variante ist eine Tabelle im Format von data/phasenteil.json, die die App mit FMT_PHASENTEIL=an rechnet.

  python phasenteil_varianten.py <phasenteil.json> <ordner> [--lambda=0.05,0.1,0.2,0.5,1]

A_λ: β = 1, γ = 1, Angaben × λ (Stundenwert und Phasenwert wie ohne Phasenteil, der gelernte Teil als Korrektur).
B_λ: wie A, Zeilen je Merkmal zentriert: von jeder Zeile „funktion=…“ das Mittel der Funktionszeilen abgezogen, ebenso bei
     „stelle=…“; so ist der Teil je Methode über Funktionen und Stellen im Mittel 0 (die Summe ist linear in den Merkmalen).
C_λ: wie B, je Methode durch die Wurzel ihrer Merkmalsanzahl geteilt; dafür bekommt jede Methode eigene Merkmalsnamen
     („merkmal#kennung“), damit die Tabelle das Gewicht je Methode trägt.
Dazu: Korrelation des Phasenteils (Mittel über Funktionen und Stellen, wie gelernt) mit der Merkmalsanzahl der Methode.
"""
import json
import math
import os
import sys

import numpy as np

FUNKTIONEN = ['orientierung', 'erwerb', 'verstehen', 'anwendung', 'konsolidierung', 'problemloesen', 'metakognition', 'diagnose']
STELLEN = ['erste', 'mitte', 'letzte']


def zentriert(ang):
    out = {a: dict(z) for a, z in ang.items()}
    for teil, werte in (('funktion', FUNKTIONEN), ('stelle', STELLEN)):
        zeilen = [f'{teil}={w}' for w in werte if f'{teil}={w}' in ang]
        merk = {m for a in zeilen for m in ang[a]}
        for m in merk:
            mittel = sum(ang[a].get(m, 0.0) for a in zeilen) / len(zeilen)
            for a in zeilen:
                out[a][m] = ang[a].get(m, 0.0) - mittel
    return out


def wert(ang, mm, f, s):
    z = lambda a: sum(ang.get(a, {}).get(m, 0.0) for m in mm)
    return z(f'funktion={f}') + z(f'stelle={s}')


def main(ein, ordner, lambdas):
    pt = json.load(open(ein, encoding='utf8'))
    os.makedirs(ordner, exist_ok=True)
    ang, MM = pt['angaben'], pt['methodenmerkmale']
    n = {k: len(v) for k, v in MM.items()}
    # Ursache 3: Phasenteil je Methode (Mittel über Funktionen und Stellen) gegen Merkmalsanzahl
    mittel = {k: np.mean([wert(ang, MM[k], f, s) for f in FUNKTIONEN for s in STELLEN]) for k in MM}
    ks = sorted(MM)
    x, y = np.array([n[k] for k in ks], float), np.array([mittel[k] for k in ks])
    from scipy.stats import spearmanr
    zen = zentriert(ang)
    streu = {k: np.std([wert(ang, MM[k], f, s) for f in FUNKTIONEN for s in STELLEN]) for k in ks}
    pruef = {'methoden': len(ks), 'merkmale_je_methode': {'mittel': round(float(x.mean()), 1), 'min': int(x.min()), 'max': int(x.max())},
             'pearson_mittel_phasenteil_merkmale': round(float(np.corrcoef(x, y)[0, 1]), 3),
             'spearman_mittel_phasenteil_merkmale': round(float(spearmanr(x, y).correlation), 3),
             'spearman_streuung_phasenteil_merkmale': round(float(spearmanr(x, [streu[k] for k in ks]).correlation), 3),
             'mittel_phasenteil_gegen_streuung_ueber_funktionen': round(float(np.mean(np.abs(y)) / np.mean(list(streu.values()))), 2),
             'groesste_mittel': sorted(((round(float(mittel[k]), 2), k) for k in ks), reverse=True)[:8]}
    for lam in lambdas:
        basis = {**pt, 'beta_stundenwert': 1.0, 'gamma_phasenwert': 1.0}
        a = {**basis, 'variante': f'A λ={lam}', 'angaben': {k: {m: w * lam for m, w in z.items()} for k, z in ang.items()}}
        b = {**basis, 'variante': f'B λ={lam}', 'angaben': {k: {m: w * lam for m, w in z.items()} for k, z in zen.items()}}
        cang = {k: {} for k in zen}
        for kennung, mm in MM.items():
            g = lam / math.sqrt(max(len(mm), 1))
            for k, z in zen.items():
                for m in mm:
                    if m in z:
                        cang[k][f'{m}#{kennung}'] = z[m] * g
        c = {**basis, 'variante': f'C λ={lam}', 'angaben': cang, 'methodenmerkmale': {k: [f'{m}#{k}' for m in mm] for k, mm in MM.items()}}
        for name, t in (('A', a), ('B', b), ('C', c)):
            json.dump(t, open(os.path.join(ordner, f'{name}-{lam}.json'), 'w', encoding='utf8'), ensure_ascii=False)
    json.dump(pruef, open(os.path.join(ordner, 'ursache3.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(json.dumps(pruef, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    lam = next((x.split('=', 1)[1] for x in sys.argv if x.startswith('--lambda=')), '0.05,0.1,0.2,0.5,1')
    main(sys.argv[1], sys.argv[2], [float(v) for v in lam.split(',')])
