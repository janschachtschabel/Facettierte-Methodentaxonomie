"""Leiter S0 bis S2m (PLAN.md): Eingänge, Aufrufe und Urteil je Schritt des App-Plans. Texte und Urteile bleiben privat.

  python leiter.py eingaben <S0.jsonl> <kand.jsonl> <repo> <daten> <falten> <dauer.json> <ordner>
  python leiter.py waehle <stufe: S1|S2|S2m> <ordner> [--modell=claude-opus-5-6] [--stapel=4] [--parallel=6] [--last=50] [--anzahl=n]
  python leiter.py urteil-eingaben <ordner> <stufe,…>
  python leiter.py urteil <ordner> [--modell=claude-sonnet-5-5] [--datei=urteil-eingaben.jsonl] [--aus=urteile.jsonl] …
S0: Plan der App (messen.mts mit FMT_MESS_SCHRITTE=1) und ihre Kandidaten je Schritt (lokaler Dump, FMT_G1_DATEI, letzter Versuch je
Schritt). S1: Auswahl aus den freien Kandidaten der App und ihrem Sieger, je Schritt gemischt (Seed aus 42, Fall, Schritt). S2: aus dem
ganzen Katalog (ohne r3/r4 und Hilfen). S2m: wie S2, aber die Kopfzeile nennt statt der Anfrage nur die gelesenen Merkmale der Stunde.
Jede Stufe kennt Dauer der Methoden, Minuten der Schritte und das Zeitbudget. Urteil: alle Methoden der Stufen je Schritt gemischt,
blind, Anweisung anweisung-urteil.md.
"""
import glob, hashlib, json, os, random, re, sys
HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, '..', '..', '..', '..'))
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
glatt = lambda t: ' '.join(str(t or '').replace('|', '/').split())
saat = lambda *x: int(hashlib.sha256('|'.join(map(str, x)).encode()).hexdigest()[:12], 16)
LF = {'orientierung': 'Orientierung', 'erwerb': 'Erwerb', 'verstehen': 'Verstehen', 'anwendung': 'Anwendung', 'problemloesen': 'Problemlösen',
      'konsolidierung': 'Festigen', 'metakognition': 'Reflexion', 'diagnose': 'Diagnose', 'organisation': 'Organisation'}


def schreibe(p, L):
    with open(p, 'w', encoding='utf8', newline='\n') as f:
        f.writelines(json.dumps(x, ensure_ascii=False) + '\n' for x in L)


def eingaben(s0, kand, repo, daten, falten, dauer_p, aus):
    kat, alle = {}, {}
    for p in sorted(glob.glob(os.path.join(repo, 'data', 'bausteine', '*.json'))):
        b = json.load(open(p, encoding='utf8'))
        if isinstance(b, dict) and 'kennung' in b:
            alle[b['kennung']] = b
            if b.get('eintragsart') != 'hilfe' and b.get('reichweite') not in ('r3', 'r4'):
                kat[b['kennung']] = b
    zeile = lambda k, b: (f'{k}: {glatt(b["name"])} – {glatt(b.get("kurzbeschreibung"))} ({b.get("dauerMin")}–{b.get("dauerMax")} min; '
                          f'{", ".join(LF.get(x, x) for x in b.get("lernfunktion") or [])})')
    katalog = {k: zeile(k, alle[k]) for k in alle}
    K = {}
    for s in zeilen(kand):
        K[(s['fall'], s['s'])] = s
    kopf = {d['fall']: d['kopf'] for d in zeilen(os.path.join(daten, 'texte-wlo.jsonl'))}
    merk = {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        for d in zeilen(p):
            merk[d['fall']] = d['merkmale']
    dauer = json.load(open(dauer_p))
    F = []
    for d in zeilen(s0):
        k = kopf[d['fall']]
        feld = lambda n: glatt((re.search(n + r': ([^;]*);', k) or [None, ''])[1])
        anfrage = glatt(k[k.find('Ziel (Anfrage):') + len('Ziel (Anfrage):'):])
        dz = f'{round(dauer[d["fall"]])} min' if d['fall'] in dauer else 'keine Angabe'
        basis = f'Bildungsstufe: {feld("Bildungsstufe")}; Fach: {feld("Fach")}; Dauer: {dz}; Zeitbudget des Plans: {d["zeit"]} min'
        m = '; '.join(f'{a}={",".join(v)}' for a, v in sorted(merk[d['fall']].items()) if a not in ('bildungsstufe',))
        schritte = []
        for i, s in enumerate(d['schrittliste']):
            st = K.get((d['fall'], s['schritt']))
            if st is None:
                frei = [s['baustein']]
            else:
                fest = {x for x, _ in st['fest']}
                frei = sorted({x for x in st['k'] if x not in fest} | {s['baustein']})
            random.Random(saat(42, d['fall'], i + 1)).shuffle(frei)
            schritte.append({'nr': i + 1, 'schritt': s['schritt'], 'label': s['label'], 'ziel': s['ziel'], 'rolle': s['rolle'],
                             'funktion': s['funktion'], 'minuten': s['minuten'], 'S0': s['baustein'], 'frei': frei})
        F.append({'fall': d['fall'], 'gruppe': d['gruppe'], 'kopf': basis + '; Anfrage: ' + anfrage,
                  'kopf_m': basis + '; Merkmale der Stunde (ohne Anfragetext): ' + m, 'schritte': schritte})
    os.makedirs(aus, exist_ok=True)
    schreibe(os.path.join(aus, 'faelle.jsonl'), F)
    json.dump({'katalog': sorted(kat), 'zeilen': katalog}, open(os.path.join(aus, 'katalog.json'), 'w', encoding='utf8'), ensure_ascii=False)
    print('Fälle', len(F), 'Schritte', sum(len(f['schritte']) for f in F), 'frei je Schritt im Mittel',
          round(sum(len(s['frei']) for f in F for s in f['schritte']) / max(1, sum(len(f['schritte']) for f in F)), 1))


def waehle(stufe, ordner, s):
    sys.path.insert(0, os.path.join(WURZEL, 'scripts', 'kettenfix', 'vergleich'))
    import beschriften as B
    kj = json.load(open(os.path.join(ordner, 'katalog.json'), encoding='utf8'))
    kat, zeile = set(kj['katalog']), kj['zeilen']
    E = []
    for d in zeilen(os.path.join(ordner, 'faelle.jsonl')):
        erl = {x['nr']: (sorted(kat) if stufe != 'S1' else x['frei']) for x in d['schritte']}
        E.append({'fall': d['fall'], 'kopf': d['kopf_m'] if stufe == 'S2m' else d['kopf'], 'vokabular': {},
                  'schritte': [{**x, 'erlaubt': erl[x['nr']]} for x in d['schritte']]})
    if 'anzahl' in s:
        E = E[:int(s['anzahl'])]

    def text(faelle):
        if stufe == 'S1':
            namen = sorted({k for d in faelle for x in d['schritte'] for k in x['erlaubt']})
        else:
            namen = sorted(kat)
        t = ['METHODEN (Kennung: Name – kurz (Dauer; Lernfunktionen))', *(zeile[k] for k in namen)]
        for d in faelle:
            t += ['', f'=== FALL {d["fall"]} ===', glatt(d['kopf']), 'Schritte (nr | Bezeichnung | Ziel | Lernfunktion | Minuten | wählbar):']
            t += [f'{x["nr"]} | {glatt(x["label"])} | {glatt(x["ziel"])} | {", ".join(LF.get(f, f) for f in x["funktion"])} | {x["minuten"]} | '
                  f'{"alle" if stufe != "S1" else ", ".join(x["erlaubt"])}' for x in d['schritte']]
        return '\n'.join(t).strip() + '\n'

    def pruefe(a, ein, _k=None):
        try:
            if not isinstance(a, dict) or a.get('fall') != ein['fall']:
                return 'keine Antwort'
            soll = {x['nr']: set(x['erlaubt']) for x in ein['schritte']}
            ist = {x['nr']: x['k'] for x in a['schritte']}
            if sorted(ist) != sorted(soll) or len(ist) != len(a['schritte']):
                return f'Schritte {sorted(ist)} statt {sorted(soll)}'
            for nr, k in ist.items():
                if k not in soll[nr]:
                    return f'Schritt {nr}: {k!r} nicht wählbar'
            if len(set(ist.values())) != len(ist):
                return 'doppelt'
        except (TypeError, KeyError, AttributeError) as e:
            return f'falsche Form: {e}'
        return None

    B.eingabetext, B.pruefe, B.rette, B.bereinige = text, pruefe, (lambda *_: None), (lambda a: a)
    par = int(s.get('parallel', 6))
    rufe = B.claude(os.path.join(HIER, 'anweisung-auswahl.md'), s.get('modell', 'claude-opus-5-6'), s.get('aufwand', 'low'))
    if 'last' in s:
        import threading
        dr = B.Drossel(par, float(s['last']), 2)
        threading.Thread(target=dr.messe, args=(None,), daemon=True).start()
        rufe = dr.umhuelle(rufe)
    stand = B.arbeite(E, os.path.join(ordner, f'{stufe}.jsonl'), rufe, {}, int(s.get('stapel', 4)), par, int(s.get('grenze', 0)),
                      voll=float(s.get('voll', 0.88)))
    print(json.dumps(stand, ensure_ascii=False)[:1500])


def urteil_eingaben(ordner, stufen, s):
    kj = json.load(open(os.path.join(ordner, 'katalog.json'), encoding='utf8'))
    W = {st: {d['fall']: {x['nr']: x['k'] for x in d['schritte']} for d in zeilen(os.path.join(ordner, f'{st}.jsonl'))} for st in stufen if st != 'S0'}
    schon = {}
    if s.get('schon'):
        for p in s['schon'].split(','):
            for d in zeilen(p):
                for x in d['schritte']:
                    for k, u in x['u'].items():
                        schon[(d['fall'], x['nr'], k)] = u
    U = []
    for d in zeilen(os.path.join(ordner, 'faelle.jsonl')):
        if any(d['fall'] not in W[st] for st in W):
            continue
        sch = []
        for x in d['schritte']:
            ks = {x['S0']} | {W[st][d['fall']][x['nr']] for st in W}
            ks = sorted(k for k in ks if (d['fall'], x['nr'], k) not in schon)
            if not ks:
                continue
            random.Random(saat(7, d['fall'], x['nr'])).shuffle(ks)
            sch.append({'nr': x['nr'], 'label': x['label'], 'ziel': x['ziel'], 'minuten': x['minuten'],
                        'optionen': [[k, kj['zeilen'][k].split(': ', 1)[1]] for k in ks]})
        if sch:
            U.append({'fall': d['fall'], 'kopf': d['kopf'], 'schritte': sch})
    schreibe(os.path.join(ordner, s.get('aus', 'urteil-eingaben.jsonl')), U)
    print('Fälle', len(U), 'Urteile', sum(len(x['optionen']) for u in U for x in u['schritte']))


def urteil(ordner, s):
    sys.path.insert(0, os.path.join(WURZEL, 'scripts', 'kettenfix', 'vergleich'))
    sys.path.insert(0, os.path.join(WURZEL, 'scripts', 'methodenwahl', 'schrittwahl', 'leitmethode'))
    import beschriften as B
    t = ['METHODEN (Kennung: Name – kurz)']

    def text(faelle):
        namen = {k: n for d in faelle for x in d['schritte'] for k, n in x['optionen']}
        t = ['METHODEN (Kennung: Name – kurz (Dauer; Lernfunktionen))', *(f'{k}: {glatt(n)}' for k, n in sorted(namen.items()))]
        for d in faelle:
            t += ['', f'=== FALL {d["fall"]} ===', glatt(d['kopf']), 'Schritte (nr | Bezeichnung | Ziel | Minuten | zu beurteilende Methoden):']
            t += [f'{x["nr"]} | {glatt(x["label"])} | {glatt(x["ziel"])} | {x["minuten"]} | {", ".join(k for k, _ in x["optionen"])}' for x in d['schritte']]
        return '\n'.join(t) + '\n'

    def pruefe(a, ein, _=None):
        try:
            if not isinstance(a, dict) or a.get('fall') != ein['fall']:
                return 'keine Antwort'
            soll = {x['nr']: {k for k, _ in x['optionen']} for x in ein['schritte']}
            ist = {x['nr']: x['u'] for x in a['schritte']}
            if set(ist) != set(soll):
                return f'Schritte {sorted(ist)} statt {sorted(soll)}'
            for nr, u in ist.items():
                if set(u) != soll[nr]:
                    return f'Schritt {nr}: {sorted(u)} statt {sorted(soll[nr])}'
                for k, w in u.items():
                    if not (isinstance(w, list) and len(w) == 2 and w[0] in (0, 1, 2) and isinstance(w[1], str)):
                        return f'Schritt {nr} {k}: {w!r}'
        except (TypeError, KeyError, AttributeError) as e:
            return f'falsche Form: {e}'
        return None

    E = [{**d, 'vokabular': {}} for d in zeilen(os.path.join(ordner, s.get('datei', 'urteil-eingaben.jsonl')))]
    B.eingabetext, B.pruefe, B.rette, B.bereinige = text, pruefe, (lambda *_: None), (lambda a: a)
    par = int(s.get('parallel', 6))
    rufe = B.claude(os.path.join(HIER, 'anweisung-urteil.md'), s.get('modell', 'claude-sonnet-5-5'), s.get('aufwand', 'low'))
    if 'last' in s:
        import threading
        dr = B.Drossel(par, float(s['last']), 2)
        threading.Thread(target=dr.messe, args=(None,), daemon=True).start()
        rufe = dr.umhuelle(rufe)
    stand = B.arbeite(E, os.path.join(ordner, s.get('aus', 'urteile.jsonl')), rufe, {}, int(s.get('stapel', 4)), par, int(s.get('grenze', 0)),
                      voll=float(s.get('voll', 0.88)))
    print(json.dumps(stand, ensure_ascii=False)[:1500])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    s = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    if a[0] == 'eingaben':
        eingaben(*a[1:])
    elif a[0] == 'waehle':
        waehle(a[1], a[2], s)
    elif a[0] == 'urteil-eingaben':
        urteil_eingaben(a[1], a[2].split(','), s)
    else:
        urteil(a[1], s)
