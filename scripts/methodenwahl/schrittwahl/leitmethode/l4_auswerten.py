"""L4, Verbleib der drei Methoden mit dem höchsten Stundenwert (l4_verbleib.mts). Nur Zählungen, keine Texte je Fall.

  python l4_auswerten.py <aus.json> <l4.jsonl> [<l4.jsonl> …]

Je Satz (wlo, wlo_d2, train), Variante und Platz (1, 2, 3) eine Gruppe je Methode und Plan:
- im_plan
- kein_kandidat (an keinem Schritt unter den Kandidaten): Gründe je Schritt aus Lernfunktion, Ziel, trägt (Wissensart),
  rahmen, Stufe, nurTypisch; gezählt an den Schritten mit passender Lernfunktion, ohne solche als
  „keine_lernfunktion“ (mit „ziel_nicht_erreicht“, wenn sie auch das Ziel keines Schritts erreicht)
- kandidat_fest: Sperrgründe des Messpunkts (Schrittzeit, Stundenzeit, stark, spezial, fremde Handlung, warnt, Technik,
  Raum, …), mehrfach und allein, am Schritt mit den wenigsten Gründen; Kontextfilter je Regel
- verworfen_vor_gewaehlter: frei, vor der gewählten versucht und verworfen (Grund des Versuchs)
- frei_danach: frei, aber nach der gewählten; aufgeteilt in feste Methode gewählt / anderer Wert am Schritt höher (mit
  „Phasenwert ausschlaggebend“: ohne Phasenwert läge sie vorn) / eigener Wert höher, Rangsumme entschied / ohne Werte
- bei der Leitmethode: nicht vorgeschlagen / jenseits K / am Schritt nicht gewählt / in haelt() abgelehnt je Grund /
  nicht versucht, ein früherer Vorschlag hielt
Dazu je Gruppe der Anteil, in dem die Methode im Ablauf verwendet wurde (ziele).
Die Messpunkte stammen aus allen Planungsversuchen; gezählt wird je Schritt der letzte mit derselben gewählten Methode
wie im zurückgegebenen Plan.
"""
import collections
import json
import sys

aus, ein = sys.argv[1], sys.argv[2:]
K = 10
LEER = lambda: collections.Counter()


def endstand(d):
    """Messpunkt je Schritt des zurückgegebenen Plans."""
    plan = dict(map(tuple, d['schrittplan']))
    je = {}
    for x in d['schritte']:
        s = x.get('s')
        if s in plan and x['gewaehlt'] == plan[s]:
            je[s] = x
    return je


def schritt_grund_nk(nk):
    r = []
    if not nk['traegt']:
        r.append('wissensart')
    if nk['rahmen']:
        r.append('rahmen')
    if nk['stufe']:
        r.append('stufe')
    if nk['nurTypisch']:
        r.append('nurTypisch')
    return r or ['nicht_versucht']


def einordnen(k, d, je, leit):
    """(Gruppe, Einzelheiten) für die Methode k im Plan d."""
    if k in d['plan']:
        return 'im_plan', {}
    st = [(s, x, x.get('top', {}).get(k)) for s, x in je.items() if x.get('top', {}).get(k)]
    kand = [(s, x, t) for s, x, t in st if 'j' in t]
    if kand:
        s, x, t = min(kand, key=lambda z: (len([g for g in z[2]['g'] if g != 'schon_im_plan']), z[2]['j']))
        g = [g for g in t['g'] if g != 'schon_im_plan']
        if g:
            return 'kandidat_fest', {'g': g, 'malus': t.get('malus')}
        if t['j'] < x['platz']:
            return 'verworfen_vor_gewaehlter', {'v': t['v'] or 'ohne Grund'}
        if t['wert'] is None or t['wertG'] is None:
            art = 'ohne_werte'
        elif t['festG']:
            art = 'feste_methode_gewaehlt'
        elif t['wertG'] > t['wert']:
            art = 'anderer_wert_hoeher_phase' if (t['stw'] or 0) >= (t['stwG'] or 0) else 'anderer_wert_hoeher'
        else:
            art = 'eigener_wert_hoeher_rangsumme'
        return 'frei_danach', {'art': art}
    if not st:
        return 'ohne_messpunkt', {}
    lf = [t['nk'] for _, _, t in st if t['nk']['lf']]
    if not lf:
        ziel = any(t['nk']['ziel'] for _, _, t in st)
        if ziel:
            zs = [t['nk'] for _, _, t in st if t['nk']['ziel']]
            return 'kein_kandidat', {'g': sorted({g for n in zs for g in schritt_grund_nk(n)} | {'keine_lernfunktion'})}
        return 'kein_kandidat', {'g': ['keine_lernfunktion', 'ziel_nicht_erreicht']}
    # an jedem Schritt mit passender Lernfunktion ein Grund; gezählt werden die Gründe, die an allen diesen Schritten greifen,
    # sonst die Vereinigung
    je_s = [set(schritt_grund_nk(n)) for n in lf]
    alle = set.intersection(*je_s) or set.union(*je_s)
    return 'kein_kandidat', {'g': sorted(alle)}


def leitgrund(k, d):
    L = d.get('leit') or []
    if not L:
        return 'keine_vorschlaege'
    alle, gesehen = [], set()
    for kk, s, w in L[0].get('alle', []):
        if kk not in gesehen:
            gesehen.add(kk)
            alle.append(kk)
    if k not in alle:
        return 'nicht_vorgeschlagen'
    if alle.index(k) >= K:
        return 'jenseits_K'
    vers = [x for x in L[1:] if x.get('k') == k]
    if not vers:
        return 'nicht_versucht_frueherer_hielt' if any('gewaehlt' in x for x in L) else 'nicht_versucht'
    x = vers[-1]
    if x.get('schonDa'):
        return 'schon_am_schritt'
    if not x.get('amSchritt'):
        return 'am_schritt_nicht_gewaehlt'
    return 'haelt_nicht:' + '+'.join(x['nein']) if x['nein'] else 'angenommen'


R = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(LEER))))
N = collections.defaultdict(LEER)
for p in ein:
    for z in open(p, encoding='utf8'):
        d = json.loads(z)
        if not d.get('top') or not d['plan']:
            N[(d['satz'], d['v'], 'ohne_top_oder_plan')] += 1
            continue
        je = endstand(d)
        saetze = [d['satz']] + (['wlo_d2'] if d.get('d2') else [])
        for platz, t in enumerate(d['top'][:3], 1):
            k = t['k']
            gruppe, x = einordnen(k, d, je, d.get('leit'))
            verw = k in d['ziele']
            for s in saetze:
                for pl in (str(platz), 'alle'):
                    c = R[s][d['v']][pl]
                    c['gruppen'][gruppe] += 1
                    c['verwendet'][gruppe] += verw
                    c['n']['methoden'] += 1
                    c['n']['verwendet'] += verw
                    if gruppe in ('kandidat_fest', 'kein_kandidat'):
                        for g in x['g']:
                            c[gruppe + '_mehrfach'][g] += 1
                            c[gruppe + '_mehrfach_verwendet'][g] += verw
                        if len(x['g']) == 1:
                            c[gruppe + '_allein'][x['g'][0]] += 1
                            c[gruppe + '_allein_verwendet'][x['g'][0]] += verw
                        if x.get('malus'):
                            for r in set(x['malus']['regeln']):
                                c['kontext_mehrfach'][r] += 1
                                c['kontext_mehrfach_verwendet'][r] += verw
                            r = set(x['malus']['regeln']) | ({'fremdVorab'} if x['malus']['fremdVorab'] else set())
                            if len(r) == 1:
                                c['kontext_allein'][next(iter(r))] += 1
                            c['kontext_fremdVorab'][str(x['malus']['fremdVorab'])] += 1
                    elif gruppe == 'verworfen_vor_gewaehlter':
                        c['verworfen_grund'][x['v']] += 1
                        c['verworfen_grund_verwendet'][x['v']] += verw
                    elif gruppe == 'frei_danach':
                        c['frei_danach_art'][x['art']] += 1
                        c['frei_danach_art_verwendet'][x['art']] += verw
                    if d['v'] != 'aus' and gruppe != 'im_plan':
                        lg = leitgrund(k, d)
                        c['leit'][lg] += 1
                        c['leit_verwendet'][lg] += verw
        for s in [d['satz']] + (['wlo_d2'] if d.get('d2') else []):
            N[(s, d['v'], 'plaene')] += 1


def prozent(c, n):
    return {k: [v, round(100 * v / max(n, 1), 1)] for k, v in c.most_common()}


erg = {'lesart': '[Anzahl, Prozent der Methoden dieses Platzes]; *_verwendet: wie viele davon im Ablauf verwendet wurden',
       'plaene': {f'{s}/{v}/{a}': n for (s, v, a), n in sorted(N.items())}, 'saetze': {}}
for s, V in R.items():
    for v, P in V.items():
        for pl, c in P.items():
            n = c['n']['methoden']
            erg['saetze'].setdefault(s, {}).setdefault(v, {})[pl] = {
                'methoden': n, 'verwendet': c['n']['verwendet'],
                **{k: prozent(x, n) for k, x in c.items() if k != 'n' and not k.endswith('_verwendet')},
                **{k: dict(x.most_common()) for k, x in c.items() if k.endswith('_verwendet')}}
json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
for s in erg['saetze']:
    for v in erg['saetze'][s]:
        x = erg['saetze'][s][v]['alle']
        print(s, v, x['methoden'], 'verwendet', x['verwendet'], x['gruppen'])
