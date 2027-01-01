"""Vor G1: Wo bleiben die verwendeten Methoden, die nicht im Plan stehen? Nach Ursache gezählt, nur Zählungen.

  python g0_verbleib.py <aus.json> <verbleib.jsonl> […]

<verbleib.jsonl> aus messen.mts --verbleib (erste Variante, lokaler Messpatch). Je verwendete Einzelmethode (ohne r3/r4) und Fall
wie leitmethode/l4_auswerten.py eingeordnet, am Schritt des zurückgegebenen Plans (letzter Planungsversuch mit derselben Wahl):
- im_plan
- kein_kandidat: an keinem Schritt unter den Kandidaten. Ursache je Schritt mit passender Lernfunktion: Ziel des Schritts nicht
  erreicht (ziel), Wissensart trägt nicht, Rahmen (Raum, Technik, Gruppe …), Stufe ungeeignet, am Schritt nur typische Methoden
  (nurTypisch), schon im Plan, sonst nicht_versucht; gezählt werden die Ursachen, die an allen solchen Schritten greifen, sonst
  ihre Vereinigung. Ohne Schritt mit passender Lernfunktion: keine_lernfunktion (mit ziel_nicht_erreicht, wenn sie auch kein Ziel
  eines Schritts erreicht).
- kandidat_fest: Kandidat, aber gesperrt oder zurückgestellt (Schrittzeit, Stundenzeit, stark, spezial, … je Grund). „zurueckgestellt“
  heißt: der Vorfilter des Schritts hat sie aussortiert, sie steht hinter allen anderen (mit den Regeln ihres Malus).
- ueberstimmt: Kandidat, frei, nicht gewählt: vor der gewählten versucht und verworfen (Grund), oder danach eingeordnet, dann
  Rang hinter der gewählten Methode (Stellen in der Reihenfolge des Schritts) und Wertabstand (Wert der gewählten − eigener Wert
  des Schritts, wertHier) in Klassen, dazu die Art (feste Methode gewählt, anderer Wert höher, mit Phasenwert ausschlaggebend,
  eigener Wert höher und die Rangsumme entschied).
- ohne_messpunkt
Getrennt nach Dauer bekannt / angenommen (45 Minuten) und gesamt.
"""
import collections
import json
import sys

import numpy as np

def endstand(v):
    plan = dict(map(tuple, v['schrittplan']))
    je = {}
    for x in v['schrittspur']:
        s = x.get('s')
        if s in plan and x['gewaehlt'] == plan[s]:
            je[s] = x
    return je


def grund_nk(nk):
    r = []
    if not nk['ziel']:
        r.append('ziel_des_schritts')
    if not nk['traegt']:
        r.append('wissensart')
    if nk['rahmen']:
        r.append('rahmen')
    if nk['stufe']:
        r.append('stufe')
    if nk['nurTypisch']:
        r.append('nur_typische')
    if nk.get('schon'):
        r.append('schon_im_plan')
    return r or ['nicht_versucht']


def klasse_rang(d):
    return '1' if d <= 1 else '2' if d == 2 else '3-5' if d <= 5 else '6-10' if d <= 10 else 'ueber10'


def klasse_abstand(x):
    if x is None:
        return 'ohne_wert'
    return ('eigener_hoeher' if x < 0 else '0-0.25' if x < 0.25 else '0.25-0.5' if x < 0.5 else '0.5-1' if x < 1 else '1-2' if x < 2 else 'ueber2')


def einordnen(k, plan, je):
    if k in plan:
        return 'im_plan', {}
    st = [(s, x, x.get('top', {}).get(k)) for s, x in je.items() if x.get('top', {}).get(k)]
    kand = [(s, x, t) for s, x, t in st if 'j' in t]
    if kand:
        s, x, t = min(kand, key=lambda z: (len([g for g in z[2]['g'] if g != 'schon_im_plan']), z[2]['j']))
        g = [g for g in t['g'] if g != 'schon_im_plan']
        if g:
            return 'kandidat_fest', {'g': g, 'regeln': (t.get('malus') or {}).get('regeln') or []}
        if t['j'] < x['platz']:
            return 'ueberstimmt', {'teil': 'verworfen_vor_gewaehlter', 'v': t['v'] or 'ohne Grund'}
        if t['wert'] is None or t['wertG'] is None:
            art, ab = 'ohne_werte', None
        else:
            ab = t['wertG'] - t['wert']
            art = ('feste_methode_gewaehlt' if t['festG'] else
                   ('anderer_wert_hoeher_phase' if (t['stw'] or 0) >= (t['stwG'] or 0) else 'anderer_wert_hoeher') if ab > 0 else
                   'eigener_wert_hoeher_rangsumme')
        return 'ueberstimmt', {'teil': 'danach', 'rang': t['j'] - x['platz'], 'abstand': ab, 'art': art, 'rolle': x.get('r')}
    if not st:
        return 'ohne_messpunkt', {}
    lf = [t['nk'] for _, _, t in st if t['nk']['lf']]
    if not lf:
        if any(t['nk']['ziel'] for _, _, t in st):
            return 'kein_kandidat', {'g': ['keine_lernfunktion']}
        return 'kein_kandidat', {'g': ['keine_lernfunktion', 'ziel_nicht_erreicht']}
    je_s = [set(grund_nk(n)) for n in lf]
    alle = set.intersection(*je_s) or set.union(*je_s)
    return 'kein_kandidat', {'g': sorted(alle)}


def main(aus, ein):
    Z = {t: collections.Counter() for t in ('bekannt', 'angenommen_45', 'gesamt')}
    KG = {t: collections.Counter() for t in Z}       # kein_kandidat: Ursache (mehrfach je Methode)
    KA = {t: collections.Counter() for t in Z}       # kein_kandidat: Ursache allein / Kombination
    FE = {t: collections.Counter() for t in Z}       # kandidat_fest: Sperrgrund
    FK = {t: collections.Counter() for t in Z}       # kandidat_fest: Kombination der Gründe
    FZ = {t: collections.Counter() for t in Z}       # zurückgestellt (vom Vorfilter aussortiert, ans Ende gestellt): Regeln des Malus
    UV = {t: collections.Counter() for t in Z}       # überstimmt vor der gewählten: Grund
    UR = {t: collections.Counter() for t in Z}       # überstimmt danach: Rangklasse
    UA = {t: collections.Counter() for t in Z}       # überstimmt danach: Abstandsklasse
    UT = {t: collections.Counter() for t in Z}       # überstimmt danach: Art
    URO = {t: collections.Counter() for t in Z}      # überstimmt danach: Rolle des Schritts
    RANG, ABST = {t: [] for t in Z}, {t: [] for t in Z}
    faelle = collections.Counter()
    for p in ein:
        for z in open(p, encoding='utf8'):
            if not z.strip():
                continue
            d = json.loads(z)
            v = d.get('verbleib')
            if not v:
                continue
            dauer = 'bekannt' if d.get('zeit') else 'angenommen_45'
            faelle[dauer] += 1
            je = endstand(v)
            for k in v['ziele']:
                gr, x = einordnen(k, d['plan'], je)
                for t in (dauer, 'gesamt'):
                    Z[t][gr] += 1
                    if gr == 'kein_kandidat':
                        KG[t].update(x['g'])
                        KA[t]['+'.join(x['g'])] += 1
                    elif gr == 'kandidat_fest':
                        FE[t].update(x['g'])
                        FK[t]['+'.join(sorted(x['g']))] += 1
                        if 'zurueckgestellt' in x['g']:
                            FZ[t].update(set(r.split(':')[0] for r in x['regeln']) or {'ohne_regel'})
                    elif gr == 'ueberstimmt' and x['teil'] == 'verworfen_vor_gewaehlter':
                        UV[t][x['v'][:60]] += 1
                    elif gr == 'ueberstimmt':
                        UR[t][klasse_rang(x['rang'])] += 1
                        UA[t][klasse_abstand(x['abstand'])] += 1
                        UT[t][x['art']] += 1
                        URO[t][x['rolle'] or 'ohne'] += 1
                        RANG[t].append(x['rang'])
                        if x['abstand'] is not None:
                            ABST[t].append(x['abstand'])
    q = lambda a: [round(float(np.percentile(a, p)), 3) for p in (25, 50, 75)] if a else None
    erg = {'hinweis': 'Vor G1: verwendete Einzelmethoden der WLO-Trainingsbeiträge (offen, ohne D2, L3, E300), Kern c1461cbf (F2) mit '
                      'M1 und Text, lokaler Messpunkt; Rechnung scripts/methodenwahl/schrittwahl/gewichte/g0_verbleib.py', 'faelle': dict(faelle)}
    for t in Z:
        erg[t] = {'gruppen': dict(Z[t]), 'kein_kandidat_ursache': dict(KG[t].most_common()), 'kein_kandidat_kombination': dict(KA[t].most_common(15)),
                  'kandidat_fest_grund': dict(FE[t].most_common()), 'kandidat_fest_kombination': dict(FK[t].most_common(15)),
                  'zurueckgestellt_regeln': dict(FZ[t].most_common(15)), 'ueberstimmt_vor_gewaehlter_grund': dict(UV[t].most_common(10)),
                  'ueberstimmt_danach_rang': dict(UR[t]), 'ueberstimmt_danach_rang_q25_50_75': q(RANG[t]),
                  'ueberstimmt_danach_abstand': dict(UA[t]), 'ueberstimmt_danach_abstand_q25_50_75': q(ABST[t]),
                  'ueberstimmt_danach_art': dict(UT[t]), 'ueberstimmt_danach_rolle': dict(URO[t])}
    json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(json.dumps(erg['gesamt'], ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
