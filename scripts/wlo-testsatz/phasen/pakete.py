"""Pakete für das Phasenurteil: je Plan der Stichprobe die Eingabe und alle Phasen mit Schritt, Minuten und Methode.

Aufruf: python3 pakete.py <ausgabeordner> <anzahl_pakete> w=<messung.json> p=<messung.json> f=<messung.json>
Die Messungen stammen aus scripts/wlo-testsatz/messung.mts (Feld plaene). Die Pläne werden gemischt, damit kein
Paket nur einen Satz enthält. Der Planstand steht nicht in den Paketen (blind).
"""
import glob, json, os, random, sys
HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HIER, '..', '..', '..')
out, n = sys.argv[1], int(sys.argv[2])
quellen = dict(a.split('=', 1) for a in sys.argv[3:])
B = {}
for f in glob.glob(os.path.join(ROOT, 'data', 'bausteine', '*.json')):
    b = json.load(open(f)); B[b['kennung']] = b
stich = json.load(open(os.path.join(HIER, 'stichprobe.json')))
plaene = {}
for kurz, datei in quellen.items():
    for p in json.load(open(datei))['plaene']:
        plaene[f'{kurz}-{p["wlo_id"]}'] = p
faelle = []
for fid in stich:
    p = plaene.get(fid)
    if not p:
        continue
    phasen = []
    for i, ph in enumerate(p['phasen'], 1):
        if not ph.get('kennung') or not ph.get('min'):
            continue
        b = B.get(ph['kennung'], {})
        phasen.append({'nr': i, 'schritt': ph.get('phase'), 'minuten': ph['min'], 'methode': b.get('name', ph['kennung']),
                       'kurz': b.get('kurzbeschreibung', '')})
    faelle.append({'fall': fid[:10], 'eingabe': p['eingabe'], 'phasen': phasen})
random.Random(7).shuffle(faelle)
os.makedirs(out, exist_ok=True)
for i in range(n):
    with open(os.path.join(out, f'paket-{i + 1}.jsonl'), 'w') as fh:
        for x in faelle[i::n]:
            fh.write(json.dumps(x, ensure_ascii=False) + '\n')
print(out, len(faelle), 'Pläne', sum(len(x['phasen']) for x in faelle), 'Phasen')
