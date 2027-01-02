"""R3: Warum stand die gut passende S2-Methode nicht unter den freien Kandidaten der App? Je Rolle (Sicherung zuerst), Schema wie
g5_nie_kandidat.py: erste verletzte Bedingung der Kandidatenwahl, „vorfilter:<Regel>“ (nur zurückgestellt), „fest:<Grund>“ (Kandidat,
aber nach Regelordnung gesetzt), sonst „unklar“.

  python r3_ausschluss.py <leiter-ordner> <verbleib.jsonl> <aus.json> [--stufe=S2] [--probe=<verbleib-probe.jsonl> --urteile=<datei>]
verbleib: messen.mts --verbleib mit FMT_VERB_ZIELE (lokaler Messpatch), Ziele = Methoden der Stufe je Fall. Mit --probe: dieselbe
Einordnung für zufällig gezogene Katalogmethoden (Gegenzahl) und ihr Anteil „passt gut“, soweit beurteilt. Nur Zählungen.
"""
import collections, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gewichte'))
from g5_nie_kandidat import endstand, verletzt  # noqa: E402
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
ROLLEN = ['sicherung', 'haupt', 'rand']


def grund(t, kand_schritt, k):
    if not t:
        return 'unklar'
    if 'j' in t:
        if 'zurueckgestellt' in (t.get('g') or []):
            r = sorted(set(x.split(':')[0] for x in (t.get('malus') or {}).get('regeln') or []) | ({'fremdVorab'} if (t.get('malus') or {}).get('fremdVorab') else set()))
            return 'vorfilter:' + ('+'.join(r) or 'ohne_regel')
        if kand_schritt and k in {a for a, _ in kand_schritt['fest']}:
            return 'fest:' + dict(kand_schritt['fest'])[k]
        return 'frei'
    if 'nk' in t:
        v = verletzt(t['nk'])
        return v[0] if v else 'unklar'
    return 'unklar'


def einordnen(verbleib, K, auswahl):
    """auswahl: {(fall, schritt): [methode, …]} -> {(fall, schritt, methode): (rolle, grund)}"""
    erg = {}
    for d in zeilen(verbleib):
        v = d.get('verbleib')
        if not v:
            continue
        je = endstand(v)
        for s, x in je.items():
            for k in auswahl.get((d['fall'], s), []):
                erg[(d['fall'], s, k)] = (x.get('r'), grund(x.get('top', {}).get(k), K.get((d['fall'], s)), k))
    return erg


def main(o, verbleib, aus, stufe='S2', probe=None, urteile=None):
    F = zeilen(os.path.join(o, 'faelle.jsonl'))
    U = {}
    for p in ('urteile-probe.jsonl', 'urteile.jsonl'):
        for d in zeilen(os.path.join(o, p)):
            for x in d['schritte']:
                for k, w in x['u'].items():
                    U[(d['fall'], x['nr'], k)] = w[0]
    W = {(d['fall'], x['nr']): x['k'] for d in zeilen(os.path.join(o, stufe + '.jsonl')) for x in d['schritte']}
    K = {(s['fall'], s['s']): s for s in zeilen(os.path.join(o, 'kand-S0.jsonl'))}
    auswahl, nr = {}, {}
    for d in F:
        for x in d['schritte']:
            k = W.get((d['fall'], x['nr']))
            s = K.get((d['fall'], x['schritt']))
            if k and U.get((d['fall'], x['nr'], k)) == 2 and s and (k not in s['k']):
                auswahl[(d['fall'], x['schritt'])] = [k]
                nr[(d['fall'], x['schritt'])] = x['nr']
    E = einordnen(verbleib, K, auswahl)
    out = {'hinweis': f'Schritte, in denen die {stufe}-Methode gut passt (Urteil 2) und nicht frei nach Wert unter den Kandidaten der App war. '
                      'Grund nach dem Schema von g5_nie_kandidat.py. Nur Zählungen.', 'schritte': len(auswahl), 'je_rolle': {}}
    for ro in ROLLEN:
        c = collections.Counter(g for (f, s, k), (r, g) in E.items() if r == ro)
        out['je_rolle'][ro] = dict(c.most_common())
    out['gesamt'] = dict(collections.Counter(g for (_, g) in E.values()).most_common())
    if probe:
        P = zeilen(probe)
        Up = {}
        for d in zeilen(urteile):
            for x in d['schritte']:
                for k, w in x['u'].items():
                    Up[(d['fall'], x['nr'], k)] = w[0]
        je = collections.defaultdict(list)
        for x in P:
            if (x['fall'], x['nr'], x['methode']) in Up:
                je[x['grund']].append(Up[(x['fall'], x['nr'], x['methode'])] == 2)
        out['gegenzahl_passt_gut'] = {g: {'beurteilt': len(v), 'anteil': round(100 * sum(v) / len(v), 1)} for g, v in sorted(je.items(), key=lambda a: -len(a[1]))}
    json.dump(out, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False)[:3000])


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    s = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    main(a[0], a[1], a[2], s.get('stufe', 'S2'), s.get('probe'), s.get('urteile'))
