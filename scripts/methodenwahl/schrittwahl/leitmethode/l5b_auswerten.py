"""L5b: Wo verliert die App die Wahl des Vergleichsplans? Für jede Opus-Methode mit Urteil „passt gut“, die am Schritt nicht
die Wahl der App ist: ihr Status am selben Schritt der App (Messpunkt aus l4_verbleib.mts --l5b). Nur Zählungen.

  python l5b_auswerten.py <l5b.jsonl> <quellen.jsonl> <urteile.jsonl> <faelle.jsonl> <aus.json>
Gruppen: anderer_schritt (steht an einem anderen Schritt im App-Plan), kein_kandidat (Lernfunktion, Ziel, Wissensart,
rahmen, Stufe, nurTypisch), fest (je Sperrgrund, allein und mit anderen; Kontextfilter je Regel), verworfen_vor_gewaehlter
(frei, vor der gewählten versucht und verworfen, je Grund), frei_danach (Platz nach der gewählten, Wertabstand zur gewählten
am Schritt, mit/ohne Phasenwert). Je Gruppe getrennt danach, ob die App-Wahl am Schritt selbst „passt gut“ bekam.
"""
import collections
import json
import sys

import numpy as np

l5, qd, ud, fd, aus = sys.argv[1:6]
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
Q = {q['fall']: q for q in zeilen(qd)}
U = {d['fall']: {x['nr']: x['u'] for x in d['schritte']} for d in zeilen(ud) if not d['fall'].endswith('#w')}
S = {d['fall']: {s['nr']: s['schritt'] for s in d['schritte']} for d in zeilen(fd)}


def endstand(d):
    plan = dict(map(tuple, d['schrittplan']))
    je = {}
    for x in d['schritte']:
        if x.get('s') in plan and x['gewaehlt'] == plan[x['s']]:
            je[x['s']] = x
    return je


def nk_gruende(nk):
    if nk['lf']:
        r = [n for n, b in (('wissensart', not nk['traegt']), ('rahmen', bool(nk['rahmen'])), ('stufe', nk['stufe']), ('nurTypisch', nk['nurTypisch'])) if b]
        return r or ['nicht_versucht']
    if not nk['ziel']:
        return ['keine_lernfunktion_ziel_nicht_erreicht']
    r = [n for n, b in (('wissensart', not nk['traegt']), ('rahmen', bool(nk['rahmen'])), ('stufe', nk['stufe']), ('nurTypisch', nk['nurTypisch'])) if b]
    return ['keine_lernfunktion_ziel_erreicht'] + (r or ['nicht_versucht'])


C = collections.defaultdict(collections.Counter)
abstand = collections.defaultdict(list)
n_opus_gut = collections.Counter()
for d in zeilen(l5):
    f = d['fall']
    je = endstand(d)
    plan = set(d['plan'])
    for s in Q[f]['schritte']:
        k, a, nr = s.get('opus'), s['aus'], s['nr']
        u = U.get(f, {}).get(nr, {})
        if not k or k not in u:
            continue
        n_opus_gut[(d['satz'], 'opus_urteile')] += 1
        if u[k][0] != 2:
            continue
        n_opus_gut[(d['satz'], 'opus_gut')] += 1
        if k == a:
            n_opus_gut[(d['satz'], 'opus_gut_gleich_app')] += 1
            continue
        app_gut = 'app_gut' if u.get(a, [None])[0] == 2 else 'app_nicht_gut'
        rolle = s['rolle']
        sid = S[f][nr]
        for sz in (d['satz'], 'alle'):
            for teil in ('alle', app_gut, 'haupt' if rolle == 'haupt' else 'andere_rolle'):
                c = C[(sz, teil)]
                c['methoden'] += 1
                if k in plan:
                    c['gruppe:anderer_schritt'] += 1
                    continue
                x = je.get(sid)
                t = (x or {}).get('top', {}).get(k)
                if not t:
                    c['gruppe:ohne_messpunkt'] += 1
                    continue
                if 'nk' in t:
                    c['gruppe:kein_kandidat'] += 1
                    g = nk_gruende(t['nk'])
                    for y in g:
                        c['kein_kandidat_mehrfach:' + y] += 1
                    if len(g) == 1:
                        c['kein_kandidat_allein:' + g[0]] += 1
                    continue
                g = [y for y in t['g'] if y != 'schon_im_plan']
                if g:
                    c['gruppe:fest'] += 1
                    for y in g:
                        c['fest_mehrfach:' + y] += 1
                    if len(g) == 1:
                        c['fest_allein:' + g[0]] += 1
                    if t.get('malus'):
                        r = set(t['malus']['regeln']) | ({'fremdVorab'} if t['malus']['fremdVorab'] else set())
                        for y in r:
                            c['kontext_mehrfach:' + y] += 1
                        if len(r) == 1:
                            c['kontext_allein:' + next(iter(r))] += 1
                    continue
                if t['j'] < x['platz']:
                    c['gruppe:verworfen_vor_gewaehlter'] += 1
                    c['verworfen_grund:' + (t['v'] or 'ohne Grund')] += 1
                    continue
                c['gruppe:frei_danach'] += 1
                r = t['j'] - x['platz']
                c['frei_abstand_platz:' + ('1' if r == 1 else '2-4' if r <= 4 else '5-9' if r <= 9 else '10+')] += 1
                if t['wert'] is None or t['wertG'] is None:
                    c['frei_art:ohne_werte'] += 1
                elif t['festG']:
                    c['frei_art:feste_methode_gewaehlt'] += 1
                elif t['wertG'] > t['wert']:
                    c['frei_art:anderer_wert_hoeher' + ('_phase_entscheidet' if (t['stw'] or 0) >= (t['stwG'] or 0) else '')] += 1
                    abstand[(sz, teil)].append(t['wertG'] - t['wert'])
                else:
                    c['frei_art:eigener_wert_hoeher_rangsumme'] += 1
                if t.get('regel') is not None and t.get('regelG') is not None:
                    c['frei_regelrang:' + ('vor_gewaehlter' if t['regel'] < t['regelG'] else 'nach_gewaehlter')] += 1

erg = {'lesart': '[Anzahl, Prozent der Opus-Methoden mit „passt gut“, die am Schritt nicht die App-Wahl sind]',
       'zaehlung': {f'{a}/{b}': v for (a, b), v in sorted(n_opus_gut.items())}, 'teile': {}}
for (sz, teil), c in sorted(C.items()):
    n = c['methoden']
    x = {'methoden': n}
    for k, v in sorted(c.items(), key=lambda z: (z[0].split(':')[0], -z[1])):
        if k == 'methoden':
            continue
        a, _, b = k.partition(':')
        x.setdefault(a, {})[b] = [v, round(100 * v / max(n, 1), 1)]
    w = abstand[(sz, teil)]
    if w:
        x['wertabstand_zur_gewaehlten'] = {'n': len(w), 'median': round(float(np.median(w)), 2), 'p25': round(float(np.percentile(w, 25)), 2),
                                           'p75': round(float(np.percentile(w, 75)), 2)}
    erg['teile'].setdefault(sz, {})[teil] = x
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print(json.dumps(erg['zaehlung'], ensure_ascii=False))
for sz in erg['teile']:
    for teil, x in erg['teile'][sz].items():
        print(sz, teil, x['methoden'], x.get('gruppe'))
