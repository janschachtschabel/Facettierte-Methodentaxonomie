"""L3, Aufrufe über beschriften.py (claude -p ohne Werkzeuge, Fortsetzen, Halt vor dem Kontingentende).

  python l3_rufe.py planer <faelle.jsonl> <ergebnis.jsonl> <anweisung-planer.md> [--modell=claude-opus-5-6] [--stapel=5] [--parallel=9] [--anzahl=n]
  python l3_rufe.py luecken <eingaben.jsonl> <ergebnis.jsonl> <anweisung-luecken.md> [--modell=claude-opus-5-6] (E, luecken/)
  python l3_rufe.py urteil <urteil-eingaben.jsonl> <ergebnis.jsonl> <anweisung-urteil.md> [--modell=claude-sonnet-5-5] …
planer: je Fall eine Methode je Schritt aus dem Katalog der Anweisung. listen (L6, Lehrlisten): bis zu fünf je Schritt. urteil: je Schritt und Methode 2/1/0 und ein Grund.
--grenze=<Tokens> hält vorher an; --voll=0.99 hält beim Wochenkontingent (Jan: höchstens 99 %).
"""
import json, os, re, sys
HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, '..', '..', '..', '..'))
glatt = lambda t: ' '.join(str(t or '').replace('|', '/').split())


def planer_text(faelle):
    t = []
    for d in faelle:
        t += ['', f'=== FALL {d["fall"]} ===', glatt(d['kopf']), 'Schritte (nr | Bezeichnung | Ziel | Lernfunktion | Minuten):']
        t += [f'{s["nr"]} | {glatt(s["label"])} | {glatt(s["ziel"])} | {", ".join(s["funktion"])} | {s["minuten"]}' for s in d['schritte']]
    return '\n'.join(t).strip() + '\n'


def planer_pruefe(a, ein, katalog):
    try:
        if not isinstance(a, dict) or a.get('fall') != ein['fall']:
            return 'keine Antwort'
        soll = [s['nr'] for s in ein['schritte']]
        ist = [x['nr'] for x in a['schritte']]
        if sorted(ist) != sorted(soll):
            return f'Schritte {ist} statt {soll}'
        ks = [x['k'] for x in a['schritte']]
        if any(k not in katalog for k in ks):
            return f'unbekannt: {[k for k in ks if k not in katalog][:3]}'
        if len(set(ks)) != len(ks):
            return 'doppelt'
    except (TypeError, KeyError) as e:
        return f'falsche Form: {e}'
    return None


def listen_pruefe(a, ein, katalog):
    try:
        if not isinstance(a, dict) or a.get('fall') != ein['fall']:
            return 'keine Antwort'
        soll = sorted(s['nr'] for s in ein['schritte'])
        ist = sorted(x['nr'] for x in a['schritte'])
        if ist != soll:
            return f'Schritte {ist} statt {soll}'
        for x in a['schritte']:
            ks = x['k']
            if not isinstance(ks, list) or not 1 <= len(ks) <= 5:
                return f'Schritt {x["nr"]}: {len(ks) if isinstance(ks, list) else ks!r} Methoden'
            if any(k not in katalog for k in ks):
                return f'unbekannt: {[k for k in ks if k not in katalog][:3]}'
            if len(set(ks)) != len(ks):
                return f'Schritt {x["nr"]}: doppelt'
    except (TypeError, KeyError) as e:
        return f'falsche Form: {e}'
    return None


def urteil_text(faelle):
    namen = {k: n for d in faelle for s in d['schritte'] for k, n in s['optionen']}
    t = ['METHODEN (Kennung: Name – kurz)', *(f'{k}: {glatt(n)}' for k, n in sorted(namen.items()))]
    for d in faelle:
        t += ['', f'=== FALL {d["fall"]} ===', glatt(d['kopf']), 'Schritte (nr | Bezeichnung | Ziel | Minuten | zu beurteilende Methoden):']
        t += [f'{s["nr"]} | {glatt(s["label"])} | {glatt(s["ziel"])} | {s["minuten"]} | {", ".join(k for k, _ in s["optionen"])}' for s in d['schritte']]
    return '\n'.join(t) + '\n'


def urteil_pruefe(a, ein, _):
    try:
        if not isinstance(a, dict) or a.get('fall') != ein['fall']:
            return 'keine Antwort'
        soll = {s['nr']: {k for k, _ in s['optionen']} for s in ein['schritte']}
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


def luecken_text(faelle):
    t = []
    for d in faelle:
        t += ['', f'=== BEITRAG {d["fall"]} ===', f'Anfrage: {glatt(d["anfrage"])}', f'Dauer der Planung: {d.get("zeit") or 45} Minuten',
              'Gelesene Stundenmerkmale: ' + '; '.join(f'{k}={v}' for k, v in sorted(d['gelesen_stunde'].items())),
              'Gelesene Elementmerkmale: ' + '; '.join(f'{k}={",".join(v)}' for k, v in sorted(d['gelesen_elemente'].items())),
              'Plan der App: ' + ' | '.join(d['plan']), 'Fehlende Methoden:']
        for m in d['methoden']:
            t += [f'- {m["k"]}: {glatt(m["name"])}. {glatt(m["kurz"])} Alternativnamen: {", ".join(m["alternativ"]) or "keine"}. '
                  f'Lernfunktionen: {", ".join(m["lernfunktion"])}.',
                  f'  Profil: {"; ".join(m["profil"])}',
                  f'  Spur: {glatt(m["spur"])}',
                  f'  Hebel gelesen: {", ".join(m["hebel_gelesen"]) or "keine"}; Hebel sonst: {", ".join(m["hebel_sonst"]) or "keine"}']
    return '\n'.join(t).strip() + '\n'


def luecken_pruefe(a, ein, _):
    try:
        if not isinstance(a, dict) or a.get('fall') != ein['fall']:
            return 'keine Antwort'
        soll = sorted(m['k'] for m in ein['methoden'])
        ist = sorted(x['k'] for x in a['methoden'])
        if ist != soll:
            return f'Methoden {ist} statt {soll}'
        for x in a['methoden']:
            if x.get('ursache') not in (1, 2, 3, 4, 5, 6, 7):
                return f'{x["k"]}: Ursache {x.get("ursache")!r}'
            if x['ursache'] in (3, 4, 5) and not str(x.get('merkmal') or '').strip():
                return f'{x["k"]}: Merkmal fehlt'
            if x['ursache'] in (6, 7) and x.get('am_schritt') not in ('fehlt', 'da'):
                return f'{x["k"]}: am_schritt {x.get("am_schritt")!r}'
            if x['ursache'] == 7 and x.get('teil') not in ('stundenwert', 'phasenwert', 'zeilen', 'regel'):
                return f'{x["k"]}: teil {x.get("teil")!r}'
    except (TypeError, KeyError, AttributeError) as e:
        return f'falsche Form: {e}'
    return None


def main():
    sys.path.insert(0, os.path.join(WURZEL, 'scripts', 'kettenfix', 'vergleich'))
    import beschriften as B
    art, ein_datei, aus, anweisung = [x for x in sys.argv[1:] if not x.startswith('--')]
    anweisung = os.path.abspath(anweisung)  # claude läuft in einem leeren Ordner
    s = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    eingaben = [{**json.loads(z), 'vokabular': {}} for z in open(ein_datei, encoding='utf8') if z.strip()]
    if 'anzahl' in s:
        eingaben = eingaben[:int(s['anzahl'])]
    if art in ('planer', 'listen'):
        katalog = set(re.findall(r'^([a-z0-9-]+): ', open(anweisung, encoding='utf8').read().split('KATALOG', 1)[1], re.M))
        pr = planer_pruefe if art == 'planer' else listen_pruefe
        B.eingabetext, B.pruefe, modell = planer_text, (lambda a, e, _k: pr(a, e, katalog)), s.get('modell', 'claude-opus-5-6')
    elif art == 'luecken':
        B.eingabetext, B.pruefe, modell = luecken_text, luecken_pruefe, s.get('modell', 'claude-opus-5-6')
    else:
        B.eingabetext, B.pruefe, modell = urteil_text, urteil_pruefe, s.get('modell', 'claude-sonnet-5-5')
    B.rette, B.bereinige = (lambda *_: None), (lambda a: a)
    rufe = B.claude(anweisung, modell, s.get('aufwand', 'low'))
    stand = B.arbeite(eingaben, aus, rufe, {}, int(s.get('stapel', 5)), int(s.get('parallel', 9)), int(s.get('grenze', 0)),
                      voll=float(s.get('voll', 0.99)))
    print(json.dumps(stand, ensure_ascii=False, indent=1)[:3000])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
