"""L3, Eingänge: Kopf (Stufe, Fach, Dauer, Anfrage) und Schrittgerüst des App-Plans „aus“ je Fall, dazu die Anweisung
für den Vergleichsplan mit dem Katalog. Alles privat (Texte), nie ins Repo.

  python l3_eingaben.py <plaene.jsonl (messen.mts, FMT_MESS_SCHRITTE=1)> <daten> <dauer2.json> <ordner-aus> [--texte=texte.jsonl]
        [--anweisung=anweisung-listen.md] [--faelle=<liste.json>]
Schreibt <ordner-aus>/faelle.jsonl und <ordner-aus>/anweisung-planer.md (bzw. den Namen der Anweisung).
--texte: Köpfe aus dieser Datei statt texte-wlo/texte-zurueck (Trainingsabläufe für die Lehrlisten, L6).
--faelle: nur diese Fälle, in dieser Reihenfolge.
Katalog: alle Methoden ohne r3/r4 und ohne Hilfen, wie sie die App je Schritt wählen kann.
"""
import glob, json, os, re, sys
plaene, daten, dauer_p, aus = [x for x in sys.argv[1:] if not x.startswith('--')][:4]
opt = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')) + '/'
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
glatt = lambda t: ' '.join(str(t or '').replace('|', '/').split())

kat = {}
for p in sorted(glob.glob(REPO + 'data/bausteine/*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b and b.get('eintragsart') != 'hilfe' and b.get('reichweite') not in ('r3', 'r4'):
        kat[b['kennung']] = b
dauer = json.load(open(dauer_p))
kopf = {}
for t in ([opt['texte']] if 'texte' in opt else ['texte-wlo.jsonl', 'texte-zurueck.jsonl']):
    for z in open(os.path.join(daten, t), encoding='utf8'):
        d = json.loads(z)
        kopf[d['fall']] = d['kopf']


def kopfzeile(fall):
    k = kopf[fall]
    feld = lambda n: (re.search(n + r': ([^;]*);', k) or [None, ''])[1]
    anfrage = k[k.find('Ziel (Anfrage):') + len('Ziel (Anfrage):'):]
    d = f'{round(dauer[fall])} min' if fall in dauer else 'keine Angabe (geplant mit 45 min)'
    return f'Bildungsstufe: {glatt(feld("Bildungsstufe"))}; Fach: {glatt(feld("Fach"))}; Dauer: {d}; Anfrage: {glatt(anfrage)}'


os.makedirs(aus, exist_ok=True)
n = 0
nur = json.load(open(opt['faelle'])) if 'faelle' in opt else None
alle_plaene = [d for p in plaene.split(',') for d in zeilen(p)]
if nur is not None:
    je = {d['fall']: d for d in alle_plaene if d['v'] == 'aus'}
    alle_plaene = [je[f] for f in nur if f in je]
with open(os.path.join(aus, 'faelle.jsonl'), 'w', encoding='utf8', newline='\n') as f:
    for d in alle_plaene:
        if d['v'] != 'aus' or not d.get('schrittliste'):
            continue
        schritte = [{'nr': i + 1, 'schritt': s['schritt'], 'label': s['label'], 'ziel': s['ziel'], 'rolle': s['rolle'],
                     'funktion': s['funktion'], 'minuten': s['minuten'], 'aus': s['baustein']} for i, s in enumerate(d['schrittliste'])]
        f.write(json.dumps({'fall': d['fall'], 'satz': d['satz'], 'kopf': kopfzeile(d['fall']), 'kette': d.get('kette'), 'schritte': schritte},
                           ensure_ascii=False) + '\n')
        n += 1
LF = {'orientierung': 'Orientierung', 'erwerb': 'Erwerb', 'verstehen': 'Verstehen', 'anwendung': 'Anwendung', 'problemloesen': 'Problemlösen',
      'konsolidierung': 'Festigen', 'metakognition': 'Reflexion', 'diagnose': 'Diagnose', 'organisation': 'Organisation'}
zeilen_kat = [f'{k}: {glatt(b["name"])} – {glatt(b.get("kurzbeschreibung"))} ({b.get("dauerMin")}–{b.get("dauerMax")} min; '
              f'{", ".join(LF.get(x, x) for x in b.get("lernfunktion") or [])})' for k, b in sorted(kat.items())]
name = opt.get('anweisung', 'anweisung-planer.md')
anweisung = open(os.path.join(os.path.dirname(__file__), name), encoding='utf8').read()
with open(os.path.join(aus, name), 'w', encoding='utf8', newline='\n') as f:
    f.write(anweisung.rstrip() + '\n\nKATALOG (Kennung: Name – kurz (Dauer; Lernfunktionen))\n' + '\n'.join(zeilen_kat) + '\n')
print('Fälle', n, 'Katalog', len(kat))
