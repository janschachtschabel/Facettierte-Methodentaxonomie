"""G5: Warum wird eine verwendete Methode an keinem Schritt Kandidat? Je Fall die Regeln, die sie an den Schritten sperren.

  python g5_nie_kandidat.py <verbleib.jsonl> <falten-a2> <aus.json>

<verbleib.jsonl> aus messen.mts --verbleib mit dem lokalen Messpatch (Feld top.nk je Schritt, dazu rm = Merkmal der Rahmenlücke,
rw = Reichweite, ug = ungeeignet bei Stufe). Eingeordnet wie g0_verbleib.py (letzter Planungsversuch mit derselben Wahl). Eine
Methode ist „nie Kandidat“, wenn sie an keinem Schritt unter den Kandidaten steht.

Die Kandidatenauswahl (zuordnung.ts, candidates) verlangt in dieser Reihenfolge: Reichweite höchstens r3, passende Lernfunktion,
getragene Wissensart, keine Rahmenlücke (ungedeckterBedarf: Dauer, Gruppe, Team, Technik, Internet, KI, Vorbereitung, Raumzeit,
Raum, Fachausstattung, Schrift, Termine), Stufe nicht ungeeignet, nicht nur typische Methoden am Schritt. Je Schritt werden alle
verletzten Bedingungen gezählt. Je Fall gilt:
- ohne Schritt mit passender Lernfunktion: „lernfunktion“;
- sonst an den Schritten mit passender Lernfunktion die erste verletzte Bedingung je Schritt; die häufigste davon ist die erste
  greifende Regel des Falls. „allein“: an mindestens einem dieser Schritte ist sie die einzige verletzte Bedingung, ihre
  Lockerung allein machte die Methode dort zum Kandidaten.
Steht die Methode an Schritten in der Kandidatenliste, aber überall nur als vom Vorfilter zurückgestellt (Kontextmalus ab 3,0
oder fremdes Fach vorab; sie wird erst nach allen anderen versucht), zählt sie als „vorfilter:<Regel des Malus>“; allein heißt
dann: an mindestens einem Schritt ist das die einzige Regel des Malus.
Nur Zählungen: je Regel Fälle, allein, Anbieter; je Regel und Methode Fälle, allein, Anbieter.
"""
import collections
import glob
import json
import os
import sys

REIHE = ['reichweite', 'lernfunktion', 'wissensart', 'rahmen', 'stufe_ungeeignet', 'nur_typische', 'schon_im_plan']


def endstand(v):
    plan = dict(map(tuple, v['schrittplan']))
    je = {}
    for x in v['schrittspur']:
        s = x.get('s')
        if s in plan and x['gewaehlt'] == plan[s]:
            je[s] = x
    return je


def verletzt(nk):
    r = []
    if (nk.get('rw') or 0) > 3:
        r.append('reichweite')
    if not nk['lf']:
        r.append('lernfunktion')
    if not nk['traegt']:
        r.append('wissensart')
    if nk['rahmen']:
        r.append('rahmen:' + (nk.get('rm') or '?'))
    if nk.get('ug', nk['stufe']):
        r.append('stufe_ungeeignet')
    if nk['nurTypisch']:
        r.append('nur_typische')
    if nk.get('schon'):
        r.append('schon_im_plan')
    return r


def main(ein, falten, aus):
    gruppe = {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        for z in open(p, encoding='utf8'):
            d = json.loads(z)
            gruppe[d['fall']] = d['gruppe']
    R = collections.defaultdict(lambda: [0, 0, set()])
    RM = collections.defaultdict(lambda: [0, 0, set()])
    KOMB = collections.Counter()
    n_nie = n_verw = n_vf = 0
    for z in open(ein, encoding='utf8'):
        if not z.strip():
            continue
        d = json.loads(z)
        v = d.get('verbleib')
        if not v:
            continue
        je = endstand(v)
        for k in v['ziele']:
            n_verw += 1
            if k in d['plan']:
                continue
            st = [x.get('top', {}).get(k) for x in je.values()]
            st = [t for t in st if t]
            if not st or any('j' in t and 'zurueckgestellt' not in t['g'] for t in st):
                continue
            n_nie += 1
            vf = [t for t in st if 'j' in t]
            lf = [verletzt(t['nk']) for t in st if 'nk' in t and t['nk']['lf']]
            if vf:
                # nur vom Vorfilter zurückgestellt: Kontextmalus ab 3,0 (Regeln des Malus) oder fremdes Fach vorab
                je_s = [sorted(set(r.split(':')[0] for r in (t.get('malus') or {}).get('regeln') or []) | ({'fremdVorab'} if (t.get('malus') or {}).get('fremdVorab') else set()))
                        for t in vf]
                z_ = collections.Counter(r for v_ in je_s for r in v_)
                regel = 'vorfilter:' + (max(z_, key=lambda r: (z_[r], r)) if z_ else 'ohne_regel')
                allein = any(len(v_) == 1 and 'vorfilter:' + v_[0] == regel for v_ in je_s)
                KOMB['vorfilter:' + '+'.join(sorted({r for v_ in je_s for r in v_}))] += 1
                n_vf += 1
            elif not lf:
                regel, allein = 'lernfunktion', all(verletzt(t['nk']) == ['lernfunktion'] for t in st)
            else:
                erste = collections.Counter(v_[0] if v_ else 'ohne_sperre' for v_ in lf)
                regel = max(erste, key=lambda r: (erste[r], -REIHE.index(r.split(':')[0]) if r.split(':')[0] in REIHE else -99))
                allein = any(v_ == [regel] for v_ in lf)
                KOMB['+'.join(sorted({r for v_ in lf for r in v_}))] += 1
            g = gruppe.get(d['fall'])
            for T, key in ((R, regel), (RM, (regel, k))):
                T[key][0] += 1
                T[key][1] += int(allein)
                T[key][2].add(g)
    out = {
        'hinweis': __doc__.split('\n\n')[0] + ' WLO-Training, nur Zählungen.',
        'verwendete_einzelmethoden': n_verw, 'nie_kandidat': n_nie, 'davon_nur_zurueckgestellt': n_vf,
        'je_regel': [{'regel': r, 'faelle': a, 'allein': b, 'anbieter': len(c)} for r, (a, b, c) in sorted(R.items(), key=lambda x: -x[1][0])],
        'je_regel_und_methode': [{'regel': r, 'methode': m, 'faelle': a, 'allein': b, 'anbieter': len(c)}
                                 for (r, m), (a, b, c) in sorted(RM.items(), key=lambda x: (-x[1][0], x[0]))],
        'verletzte_bedingungen_zusammen': dict(KOMB.most_common(30)),
    }
    with open(aus, 'w', encoding='utf8', newline='\n') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(json.dumps(out['je_regel'], ensure_ascii=False))


if __name__ == '__main__':
    main(*sys.argv[1:4])
