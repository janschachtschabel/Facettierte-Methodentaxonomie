"""Wo lohnt sich der nächste Schritt: Merkmale besser lesen oder anders gewichten? Simulation mit bekannten und mit gelesenen Werten.

  python scripts/kettenfix/vergleich/erkennung_simulieren.py <tabelle.json> <faelle.json> <ergebnis.json>

faelle.json: Liste aus {fall, ok: [passende Ketten], bekannt: {merkmal: Wert, [Wert, Grundlage] oder null}, gelesen: {merkmal: Vorhersage mit top3}}.
Die Tabelle muss ohne diese Fälle gelernt sein (trainiere_werte.py --ohne-faelle).

Die Ketten sind die annotierten. Simuliert wird nur die Lesung: Ein zufälliger Teil der Fälle bekommt statt des gelesenen den bekannten Wert,
gerade so viele, dass das Merkmal zur gewünschten Stufe richtig erkannt ist. Die übrigen Fälle behalten ihre echten Lesefehler samt
Verwechslungen. Gewichtungen (ein Faktor je Merkmal) werden an zwei Dritteln der Fälle gesucht und am festen übrigen Drittel bestätigt.
"""
import json
import math
import os
import statistics
import sys

from parameterlisten import bestaetigung

STUFEN = (0.8, 0.9, 1.0)
FAKTOREN = (0.0, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0)
ZIEHUNGEN = 40


def bekannt(v):
    if isinstance(v, list):
        v = v[0]
    return {w: 1.0 for w in (v if isinstance(v, list) else [v]) if w and w != 'keine-angabe'}


def gelesen(v):
    return {w: p for w, p in (v or {}).get('top3', []) if w != 'keine-angabe'}


def bereich(d):
    m = statistics.fmean(d)
    s = statistics.stdev(d) / math.sqrt(len(d))
    return [100 * m, 100 * (m - 1.96 * s), 100 * (m + 1.96 * s)]


class Messung:
    def __init__(self, tabelle, faelle, merkmale):
        import numpy as np
        self.np, self.faelle, self.merkmale = np, faelle, merkmale
        self.achsen = np.array(tabelle['achsen'], float)
        null = np.zeros(len(self.achsen))
        gewicht = {k: np.array(v, float) for k, v in tabelle['gewichte'].items()}
        beitrag = lambda m, werte: sum((p * gewicht.get(f'{m}={w}', null) for w, p in werte.items()), null)
        self.beitrag = {art: {m: np.array([beitrag(m, d[art].get(m, {})) for d in faelle]) for m in merkmale} for art in ('bekannt', 'gelesen')}
        self.ok = np.array([[k in d['ok'] for k in tabelle['ketten']] for d in faelle])
        rng = np.random.default_rng(1)
        self.zufall = {m: rng.random((ZIEHUNGEN, len(faelle))) for m in merkmale}

    def erkennung(self, m):
        """Anteil der Fälle mit bekanntem Wert, in denen der stärkste gelesene Wert einer der bekannten ist."""
        paare = [(d['bekannt'].get(m), d['gelesen'].get(m)) for d in self.faelle if d['bekannt'].get(m)]
        return statistics.fmean(bool(g) and max(g, key=g.get) in b for b, g in paare)

    def anteil(self, m, stufe):
        heute = self.erkennung(m)
        return 0.0 if heute >= stufe else (stufe - heute) / (1 - heute)

    def passend(self, anteile, faktoren={}):
        """Je Fall, wie oft die erste Kette passt. anteile: Merkmal -> Anteil der Fälle mit bekanntem statt gelesenem Wert."""
        np = self.np
        teile = any(0 < a < 1 for a in anteile.values())
        summe = np.zeros(len(self.faelle))
        for z in range(ZIEHUNGEN if teile else 1):
            s = np.tile(self.achsen, (len(self.faelle), 1))
            for m in self.merkmale:
                a = anteile.get(m, 0.0)
                bek = self.zufall[m][z] < a if 0 < a < 1 else np.full(len(self.faelle), a >= 1)
                s += faktoren.get(m, 1.0) * np.where(bek[:, None], self.beitrag['bekannt'][m], self.beitrag['gelesen'][m])
            summe += self.ok[np.arange(len(self.faelle)), s.argmax(1)]
        return summe / (ZIEHUNGEN if teile else 1)

    def reihenfolge(self, ix):
        """Welches Merkmal zuerst richtig lesen, welches als nächstes? Gierig an den Fällen ix."""
        folge = []
        while len(folge) < len(self.merkmale):
            folge.append(max((m for m in self.merkmale if m not in folge), key=lambda m: self.passend({x: 1.0 for x in [*folge, m]})[ix].mean()))
        return folge

    def gewichte(self, ix, anteile={}):
        """Faktor je Merkmal, reihum verbessert an den Fällen ix, bis nichts mehr hilft."""
        f = {m: 1.0 for m in self.merkmale}
        wert = self.passend(anteile, f)[ix].mean()
        for _ in range(5):
            vorher = wert
            for m in self.merkmale:
                for x in FAKTOREN:
                    w = self.passend(anteile, {**f, m: x})[ix].mean()
                    if w > wert + 1e-9:
                        wert, f = w, {**f, m: x}
            if wert == vorher:
                break
        return f


def rechne(tabelle, faelle):
    np = __import__('numpy')
    merkmale = sorted({k.split('=')[0] for k in tabelle['gewichte']})
    faelle = [{**d, 'ok': set(d['ok']), 'bekannt': {k: bekannt(v) for k, v in d['bekannt'].items()}, 'gelesen': {k: gelesen(v) for k, v in d['gelesen'].items() if k in merkmale}} for d in faelle]
    m = Messung(tabelle, faelle, merkmale)
    alle = {x: 1.0 for x in merkmale}
    heute, oben = m.passend({}), m.passend(alle)
    erg = {'faelle': len(faelle), 'heute': bereich(heute), 'alle_bekannt': bereich(oben), 'verlust': bereich(oben - heute), 'merkmale': {}}
    for x in merkmale:
        erg['merkmale'][x] = {
            'erkennung': 100 * m.erkennung(x),
            'stufen': {f'{s:.0%}': bereich(m.passend({x: m.anteil(x, s)}) - heute) if m.anteil(x, s) else None for s in STUFEN},
            'nur_dieses_gelesen': bereich(m.passend({**alle, x: 0.0}) - oben),
            'weglassen_gelesen': bereich(m.passend({}, {x: 0.0}) - heute),
            'weglassen_bekannt': bereich(m.passend(alle, {x: 0.0}) - oben)}
    erg['alle_auf_stufe'] = {f'{s:.0%}': bereich(m.passend({x: m.anteil(x, s) for x in merkmale})) for s in STUFEN}
    wahl = np.array([i for i, d in enumerate(faelle) if not bestaetigung(d['fall'])])
    rest = np.array([i for i, d in enumerate(faelle) if bestaetigung(d['fall'])])
    folge = m.reihenfolge(wahl)
    erg['reihenfolge'] = [{'merkmal': x, 'bestaetigung': bereich(m.passend({y: 1.0 for y in folge[:i + 1]})[rest] - heute[rest])} for i, x in enumerate(folge)]
    erg['gewichtung'] = {}
    for name, a in (('gelesen', {}), ('bekannt', alle)):
        f = m.gewichte(wahl, a)
        d = m.passend(a, f) - m.passend(a)
        erg['gewichtung'][name] = {'faktoren': f, 'auswahl': bereich(d[wahl]), 'bestaetigung': bereich(d[rest])}
    return erg


def drucke(erg):
    b = lambda x: 'schon erreicht' if x is None else '%+.1f (%+.1f bis %+.1f)' % tuple(x)
    print(erg['faelle'], 'Fälle; heute', b(erg['heute']), '| alle bekannt', b(erg['alle_bekannt']), '| Verlust', b(erg['verlust']))
    for x, r in sorted(erg['merkmale'].items(), key=lambda y: -(y[1]['stufen']['100%'] or [0])[0]):
        print(f"{x:18} erkannt {r['erkennung']:.0f} %", *(f'| {s}: {b(v)}' for s, v in r['stufen'].items()), '| nur dieses gelesen', b(r['nur_dieses_gelesen']), '| weglassen', b(r['weglassen_gelesen']), '/', b(r['weglassen_bekannt']))
    print('alle auf Stufe', {s: b(v) for s, v in erg['alle_auf_stufe'].items()})
    print('Reihenfolge', *(f"{r['merkmal']} {b(r['bestaetigung'])};" for r in erg['reihenfolge']))
    for n, g in erg['gewichtung'].items():
        print('Gewichtung', n, {k: v for k, v in g['faktoren'].items() if v != 1}, 'Auswahl', b(g['auswahl']), 'Bestätigung', b(g['bestaetigung']))


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    lies = lambda p: json.load(open(p, encoding='utf8'))
    e = rechne(*map(lies, sys.argv[1:3]))
    with open(os.path.abspath(sys.argv[3]), 'w', encoding='utf8', newline='\n') as f:
        json.dump(e, f, ensure_ascii=False, indent=1)
        f.write('\n')
    drucke(e)
