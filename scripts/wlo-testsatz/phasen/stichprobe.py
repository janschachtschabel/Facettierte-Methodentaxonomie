"""Feste Stichprobe für das Phasenurteil (Konzept Schrittbezogene Planung, Etappe 1).

60 Pläne aus dem 178er-Satz, 40 aus dem Prüfsatz, 50 aus dem Frischsatz, gezogen mit festem Startwert. Dieselbe
Stichprobe gilt für alle Etappen, damit die Urteile vergleichbar bleiben.
Aufruf: python3 scripts/wlo-testsatz/phasen/stichprobe.py  → schreibt stichprobe.json daneben
"""
import json, os, random
HIER = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HIER, '..', '..', '..', 'apps', 'server', 'test', 'wlo-real')
rnd = random.Random(20261212)
aus = []
for datei, kurz, n in [('faelle.json', 'w', 60), ('pruefsatz.json', 'p', 40), ('frischsatz.json', 'f', 50)]:
    ids = sorted(f['wlo_id'] for f in json.load(open(os.path.join(W, datei))) if f.get('verlaufsplan') is not False)
    aus += [f'{kurz}-{i}' for i in rnd.sample(ids, n)]
json.dump(aus, open(os.path.join(HIER, 'stichprobe.json'), 'w'), indent=0)
print(len(aus))
