"""Materialrollen der übrigen Methoden (Messplan evaluation/methodenwahl/nachbewertung/MATERIAL.md, Abschnitt „Übrige Methoden“).

  python rollen_uebrige.py urteilen <modell> <ausgabe.jsonl> [--nur=40]   Urteil je Methode über claude -p (vier zugleich); --nur: Gegenlesung
  python rollen_uebrige.py auswerten <urteile.jsonl> <gegen.jsonl> <ausgabe-ordner>

Eingang je Methode: Baustein (data/bausteine), Materialauszeichnung, Inhaltstypen, Zählung der beurteilten Materialarten aus den
Trainingsabläufen. Grundlage ist data/crosswalk/wlo-materialrollen.json (ausgeliefert).
"""
import collections
import copy
import json
import os
import random
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
import material_nb as N  # noqa: E402
import orte  # noqa: E402

M, EM, T = N.M, N.EM, N.T
sys.path.insert(0, os.path.join(M.W, 'scripts', 'kettenfix', 'vergleich'))
from beschriften import lies_strom  # noqa: E402

AUSGENOMMEN = {'blitzlicht', 'brainstorming', 'murmelgruppe', 'tps', 'kugellager', 'videoprojekt', 'museumsgang', 'lehrervortrag',
               'aktives-zuhoeren', 'klassenrat', 'partnerabgleich'}
ANWEISUNG = os.path.join(HIER, 'anweisung-material.md')


def daten():
    rollen = json.load(open(os.path.join(M.W, 'data/crosswalk/wlo-materialrollen.json'), encoding='utf8'))
    au = json.load(open(os.path.join(M.W, 'data/entwurf/materialauszeichnung.json'), encoding='utf8'))['methoden']
    return rollen, au


def offene(rollen, au):
    return sorted(k for k in au if k not in rollen['methoden'] and k not in rollen['ohneVorschlag'] and k not in AUSGENOMMEN)


def eingabe(k, rollen, au, gelernt):
    b = json.load(open(os.path.join(M.W, 'data/bausteine', k + '.json'), encoding='utf8'))
    g = gelernt.get(k)
    zaehlung = None
    if g:
        zaehlung = {'phasen_gut_passend': g['n'], 'materialart': {w: round(a * g['n']) for w, a in sorted(g['anteil'].items(), key=lambda x: -x[1])}}
    return {'methode': {'kennung': k, 'name': b.get('name'), 'kurzbeschreibung': b.get('kurzbeschreibung'), 'durchfuehrung': b.get('durchfuehrung'),
                        'material': b.get('material')},
            'materialauszeichnung': au[k],
            'inhaltstypen': {i: v['label'] for i, v in rollen['inhaltstypen'].items()},
            'zaehlung_abläufe': zaehlung}


def pruefe(text, erlaubt):
    t = text.strip()
    if t.startswith('```'):
        t = t.strip('`').split('\n', 1)[1] if '\n' in t else t
        t = t.rsplit('```', 1)[0]
    d = json.loads(t[t.index('{'):t.rindex('}') + 1])
    ja, typen, grund = d['sinnvoll'], d.get('typen') or [], str(d.get('grund') or '').strip()
    if not isinstance(ja, bool) or not grund:
        raise ValueError('Form')
    if ja and not (1 <= len(typen) <= 4 and all(x in erlaubt for x in typen) and len(set(typen)) == len(typen)):
        raise ValueError(f'Typen {typen}')
    if not ja and typen:
        raise ValueError('Typen bei nein')
    return {'sinnvoll': ja, 'typen': typen if ja else [], 'grund': grund}


def urteilen(modell, ausgabe, nur=None):
    orte.claude_pfad()
    programm, leer = shutil.which('claude'), tempfile.mkdtemp()
    rollen, au = daten()
    gelernt = N.lernen()
    liste = offene(rollen, au)
    if nur:
        liste = sorted(random.Random(42).sample(liste, int(nur)))
    fertig = {json.loads(z)['kennung'] for z in open(ausgabe, encoding='utf8')} if os.path.exists(ausgabe) else set()
    erlaubt = set(rollen['inhaltstypen'])

    def eins(k):
        fehler = None
        for versuch in range(3):
            r = subprocess.run([programm, '-p', '--model', modell, '--effort', 'low', '--safe-mode', '--strict-mcp-config', '--tools', '',
                                '--no-session-persistence', '--output-format', 'stream-json', '--verbose', '--system-prompt-file', ANWEISUNG],
                               input=json.dumps(eingabe(k, rollen, au, gelernt), ensure_ascii=False), capture_output=True, text=True,
                               encoding='utf8', cwd=leer, timeout=600)
            d, _ = lies_strom(r.stdout)
            try:
                if not d or d.get('is_error'):
                    raise RuntimeError((r.stderr or str(d and d.get('result')) or 'keine Antwort')[-200:])
                return {'kennung': k, 'modell': modell, 'versuch': versuch + 1, **pruefe(d['result'], erlaubt)}
            except Exception as e:  # noqa: BLE001
                fehler = e
        return {'kennung': k, 'modell': modell, 'fehler': str(fehler)[:200]}

    with ThreadPoolExecutor(4) as pool, open(ausgabe, 'a', encoding='utf8', newline='\n') as f:
        for z in pool.map(eins, [k for k in liste if k not in fertig]):
            f.write(json.dumps(z, ensure_ascii=False) + '\n')
            f.flush()
            print(z['kennung'], z.get('sinnvoll', z.get('fehler')), z.get('typen'), flush=True)


def kappa(a, b):
    n = len(a)
    po = sum(x == y for x, y in zip(a, b)) / n
    pa, pb = sum(a) / n, sum(b) / n
    pe = pa * pb + (1 - pa) * (1 - pb)
    return po, (po - pe) / (1 - pe) if pe < 1 else 1.0


def auswerten(urteile, gegen, ordner):
    rollen, au = daten()
    U = {d['kennung']: d for d in map(json.loads, open(urteile, encoding='utf8')) if 'sinnvoll' in d}
    G = {d['kennung']: d for d in map(json.loads, open(gegen, encoding='utf8')) if 'sinnvoll' in d}
    liste = offene(rollen, au)
    neu = copy.deepcopy(rollen)
    belegt = sorted(k for k in liste if k in U and U[k]['sinnvoll'])
    for k in belegt:
        neu['methoden'][k] = U[k]['typen']
    neu['methoden'] = dict(sorted(neu['methoden'].items()))
    beide = sorted(set(U) & set(G))
    ja_ja = [k for k in beide if U[k]['sinnvoll'] and G[k]['sinnvoll']]
    po, ka = kappa([U[k]['sinnvoll'] for k in beide], [G[k]['sinnvoll'] for k in beide])
    gegenlesung = {'methoden': len(beide), 'ja_nein_gleich': round(100 * po, 1), 'kappa': round(ka, 3),
                   'sonnet_ja': sum(U[k]['sinnvoll'] for k in beide), 'opus_ja': sum(G[k]['sinnvoll'] for k in beide), 'beide_ja': len(ja_ja),
                   'erste_rolle_gleich': round(100 * sum(U[k]['typen'][0] == G[k]['typen'][0] for k in ja_ja) / len(ja_ja), 1) if ja_ja else None,
                   'rollen_jaccard': round(sum(len(set(U[k]['typen']) & set(G[k]['typen'])) / len(set(U[k]['typen']) | set(G[k]['typen']))
                                               for k in ja_ja) / len(ja_ja), 3) if ja_ja else None}
    E = {'zurueckgehalten': (N.phasen_einheiten('faelle-zurueck.jsonl', 'urteile-zurueck.jsonl'), None),
         'wlo': (N.phasen_einheiten('faelle-wlo.jsonl', 'urteile-wlo.jsonl'), {f['fall']: f['gruppe'] for f in T.wlo(M.E)})}
    wirksam = [k for k in belegt if au[k].get('bedarf') in ('vorzubereiten', 'speziell')]
    aus = {'stand': '2026-12-31', 'messplan': 'evaluation/methodenwahl/nachbewertung/MATERIAL.md (Übrige Methoden)',
           'offen': len(liste), 'beurteilt': len(U), 'ohne_gueltiges_urteil': sorted(set(liste) - set(U)), 'ja': len(belegt),
           'ja_nach_bedarf': dict(collections.Counter(au[k].get('bedarf') for k in belegt)),
           'nein_nach_bedarf': dict(collections.Counter(au[k].get('bedarf') for k in liste if k in U and not U[k]['sinnvoll'])),
           'in_der_app_wirksam': len(wirksam), 'gegenlesung': gegenlesung, 'saetze': {}}
    for s, (einh, gr) in E.items():
        for teil, nur in (('alle', None), ('neu belegte', set(belegt))):
            e = [x for x in einh if nur is None or x[1] in nur]
            if not e:
                continue
            w = {v: N.messen(d, e, au) for v, d in (('ausgeliefert', rollen), ('uebrige', neu))}
            gruppen = {f: (gr[f] if gr else f) for f in {x[0] for x in e}}
            x = {'einheiten': len(e), 'faelle': len(gruppen), 'werte': {}, 'gegen_ausgeliefert': {}}
            for m in ('a1', 'a2', 'b_app'):
                x['werte'][m] = {v: [len(w[v][m])] + EM.bereich(w[v][m], gruppen) for v in w}
                dd = {f: w['uebrige'][m][f] - w['ausgeliefert'][m][f] for f in w['uebrige'][m] if f in w['ausgeliefert'][m]}
                x['gegen_ausgeliefert'][m] = [len(dd)] + EM.bereich(dd, gruppen)
            aus['saetze'][f'{s} | {teil}'] = x
    aus['gesichert_schlechter'] = [f'{s} | {m}' for s, x in aus['saetze'].items() for m, e in x['gegen_ausgeliefert'].items() if e[3] < 0]
    os.makedirs(ordner, exist_ok=True)
    with open(os.path.join(ordner, 'messung-material-uebrige.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')
    with open(os.path.join(ordner, 'urteile-uebrige.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump({'hinweis': 'Urteil je Methode (Sonnet 5.5, Anweisung scripts/methodenwahl/nachbewertung/lauf/anweisung-material.md); '
                              'gegen: Gegenlesung Opus 5.5 an 40 Methoden.',
                   'methoden': {k: {'bedarf': au[k].get('bedarf'), **{x: U[k][x] for x in ('sinnvoll', 'typen', 'grund')},
                                    **({'gegen': {x: G[k][x] for x in ('sinnvoll', 'typen', 'grund')}} if k in G else {})}
                                for k in liste if k in U}}, f, ensure_ascii=False, indent=1)
        f.write('\n')
    neu['stand'] = '2026-12-31'
    neu['quelle'] = rollen['quelle'] + (f' Ergänzt am 2026-12-31: Rollen für {len(belegt)} weitere Methoden nach Urteil eines Sprachmodells über Beschreibung, '
                                        'Materialangabe und die beurteilten Materialarten der Nachbewertung (evaluation/methodenwahl/nachbewertung/MATERIAL.md).')
    with open(os.path.join(ordner, 'wlo-materialrollen-uebrige.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump(neu, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(json.dumps({k: v for k, v in aus.items() if k != 'saetze'}, ensure_ascii=False, indent=1))
    for s, x in aus['saetze'].items():
        print(s, x['einheiten'], x['faelle'], {m: (x['werte'][m]['ausgeliefert'][1], x['gegen_ausgeliefert'][m]) for m in x['werte']})


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    opt = dict((x[2:].split('=', 1) + [''])[:2] for x in sys.argv[1:] if x.startswith('--'))
    if a[0] == 'urteilen':
        urteilen(a[1], a[2], opt.get('nur'))
    else:
        auswerten(*a[1:4])
