"""Blindpakete aus zwei Planläufen (scripts/kettenfix/plaene.mts): nur Fälle, deren Tafel sich unterscheidet.

    python3 scripts/kettenfix/pakete.py alt.jsonl neu.jsonl <ordner> [--saetze=pf] [--je=20] [--max=200] [--ab=0]

Schreibt paket-NN.jsonl (Szenario, A, B in zufälliger Reihenfolge), <ordner>-schluessel.json daneben (welche Seite neu ist) und
AUFTRAG.md für die Gutachter. Auswertung: auswerten.py.
"""
import json, os, random, sys
alt = {d['fall']: d for d in map(json.loads, open(sys.argv[1]))}
neu = {d['fall']: d for d in map(json.loads, open(sys.argv[2]))}
ordner = sys.argv[3]
opt = dict(a[2:].split('=', 1) for a in sys.argv[4:] if a.startswith('--'))
saetze, je, mx = opt.get('saetze', 'pf'), int(opt.get('je', 20)), int(opt.get('max', 200))
os.makedirs(ordner, exist_ok=True)
diff = [f for f in sorted(neu) if f in alt and f[0] in saetze and alt[f]['tafel'] != neu[f]['tafel']]
rnd = random.Random(42)
rnd.shuffle(diff)
ab = int(opt.get('ab', 0))  # --ab=N: die ersten N (schon beurteilten) überspringen
diff = diff[ab:ab + mx]
schluessel = {}
pakete = [diff[i:i + je] for i in range(0, len(diff), je)]
for n, fs in enumerate(pakete, 1):
    with open(os.path.join(ordner, f'paket-{n:02d}.jsonl'), 'w') as o:
        for f in fs:
            neu_a = rnd.random() < 0.5
            a, b = (neu[f], alt[f]) if neu_a else (alt[f], neu[f])
            schluessel[f] = 'A' if neu_a else 'B'
            o.write(json.dumps({'fall': f, 'szenario': neu[f]['text'], 'A': a['tafel'], 'B': b['tafel']}, ensure_ascii=False) + '\n')
# Der Schlüssel liegt neben dem Ordner, nicht darin: die Gutachter sehen nur Auftrag und Pakete.
json.dump(schluessel, open(ordner.rstrip('/') + '-schluessel.json', 'w'))
open(os.path.join(ordner, 'AUFTRAG.md'), 'w').write("""# Auftrag: zwei Stundenabläufe blind vergleichen

Je Zeile: ein Unterrichtsszenario (Text einer Lehrkraft) und zwei Abläufe A und B, die ein Planer vorgeschlagen hat
(Phase, Minuten, Methode). Urteile wie eine erfahrene Fachdidaktikerin: Welcher Ablauf passt besser zu Ziel, Fach,
Stufe, Zeit und Rahmen des Szenarios? Achte auf die Abfolge der Phasen, darauf, ob die Methoden die Phasen sinnvoll
füllen, auf die Zeitverteilung und darauf, ob der Ablauf mit den genannten Bedingungen durchführbar ist.

Ausgabe je Fall eine JSON-Zeile in `ergebnis-NN.jsonl` (NN = Paketnummer), gleiche Reihenfolge:
{"fall": "...", "besser": "A" | "B" | "gleich", "grund": "ein Satz"}
"gleich" nur, wenn wirklich kein Unterschied in der Eignung besteht. Jeden Fall selbst lesen und beurteilen, kein Skript.
Am Ende Zeilenzahl gegen das Paket und gültiges JSON prüfen.
""")
print(f'{len(diff)} unterschiedliche Pläne in {len(pakete)} Paketen → {ordner}')
