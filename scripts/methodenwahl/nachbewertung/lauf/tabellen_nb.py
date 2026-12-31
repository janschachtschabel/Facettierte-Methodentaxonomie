"""Ausgelieferte Tabellen der Nachbewertung schreiben (wie alle_koepfe.py --befehl=schreiben, aber Ziel „passt“).

  python tabellen_nb.py <ordner>   -> <ordner>/{wlo-passt,abl+wlo}/methodenwerte.json, elementgewichte-methode.json

An allen WLO-Fällen mit Lesung (1.675; wie die Messung), lückenfest mit Kopie, 85 Köpfe und Fach. abl+wlo zusätzlich mit den 27.815
Trainingsabläufen (nie die zurückgehaltenen). Der Phasenteil (`phasen`) bleibt der heutige aus data/methodenwerte.json, weil der Phasenwert
aus den Urteilen gesichert schlechter war.
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import messen_nb as M  # noqa: E402

AK, EM, T = M.AK, M.EM, M.T


def gewichte(u, el_merkmale):
    return {mk: [round(float(u[2 * j]), 3), round(float(u[2 * j + 1]), 3)] for j, mk in enumerate(el_merkmale)
            if abs(u[2 * j]) >= 1e-3 or abs(u[2 * j + 1]) >= 1e-3}


def main(ordner):
    katalog = json.load(open(os.path.join(M.E, 'katalog.json'), encoding='utf8'))
    ed = json.load(open(os.path.join(M.W, 'data/elementmerkmale.json'), encoding='utf8'))
    profile, el_merkmale = ed['elemente'], [m['id'] for m in ed['merkmale']]
    phasen = json.load(open(os.path.join(M.W, 'data/methodenwerte.json'), encoding='utf8'))['phasen']
    A = EM.faelle_laden(M.E, M.ORDNER, M.HEUTE)
    fa = {f['fall'] for f in A}
    B = AK.mit_fach([f for f in EM.faelle_laden(M.E, M.ORDNER, M.HEUTE + ',' + M.DAZU) if f['fall'] in fa], AK.fach_je_fall(os.path.join(M.E, 'fach.jsonl')))
    M.log('Köpfe aus dem Paket ergänzt bei', M.mit_paket(B), 'WLO-Fällen')
    uw = {d['fall']: {k: int(v) for k, v in d['phasen'][0]['u'].items()} for d in M.zeilen(os.path.join(M.D, 'urteile-wlo.jsonl'))}
    for f in B:
        f['urteil'] = uw.get(f['fall'])
    Wp = AK.mit_kopie(M.ziel_setzen(B, 'passt'))
    AB = AK.mit_kopie(M.ziel_setzen(M.ablaeufe_laden(M.NM6 + 'daten.jsonl', 'faelle.jsonl', 'urteile.jsonl'), 'passt'))
    for v in ('wlo-passt', 'abl+wlo'):
        if v == 'wlo-passt':
            neu = sorted({k for f in Wp for k in f['e']} - set(T.FELDER))
            m = M.bau(Wp, katalog, neu)
            grund = EM.oof_werte(lambda t: M.bau(t, katalog, neu), EM.mit_e(Wp), m.methoden)
            lern = Wp
        else:
            neu = sorted(({k for f in Wp for k in f['e']} | {k for f in AB for k in f['e']}) - set(T.FELDER))
            m = M.bau(AB + Wp, katalog, neu)
            ortw = T.falten(Wp, 3)
            grund = np.zeros((len(Wp), len(m.methoden)), np.float32)
            for j in range(3):
                mj = M.bau(AB + [f for f, o in zip(Wp, ortw) if o != j], katalog, neu)
                w = mj.werte(EM.mit_e([f for f, o in zip(Wp, ortw) if o == j]))
                ixj = {k: c for c, k in enumerate(mj.methoden)}
                grund[ortw == j] = np.stack([w[:, ixj[k]] if k in ixj else w.min(1) for k in m.methoden], 1)
            lern = AB + Wp
        u = M.elementteil(Wp, Wp, m.methoden, profile, el_merkmale, grund)
        t = m.tabelle(EM.mit_e(lern), katalog, phasen)
        t['faelle'] = len(B) if v == 'wlo-passt' else len(B) + len(AB) // 2
        t['hinweis'] = (f'Erzeugt von scripts/methodenwahl/nachbewertung/lauf/tabellen_nb.py ({v}: Ziel „passt“ aus der Nachbewertung, Urteil 2 voll, 1 halb; alle Köpfe, lückenfest, 400 Runden, '
                        'mit Kopie; Phasenteil unverändert); nicht von Hand ändern.')
        os.makedirs(os.path.join(ordner, v), exist_ok=True)
        json.dump(t, open(os.path.join(ordner, v, 'methodenwerte.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
        with open(os.path.join(ordner, v, 'elementgewichte-methode.json'), 'w', encoding='utf8', newline='\n') as f:
            json.dump(gewichte(u, el_merkmale), f, ensure_ascii=False, indent=1)
            f.write('\n')
        M.log(v, len(t['gewichte']), 'Einträge', t['faelle'], 'Fälle')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(sys.argv[1])
