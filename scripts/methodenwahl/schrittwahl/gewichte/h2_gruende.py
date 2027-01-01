"""H2: Ausschlussgründe je Regel. Wo bleiben die verwendeten Methoden der WLO-Trainingsbeiträge, und warum?

  python h2_gruende.py <aus.json> <verbleib.jsonl> --falten=<falten-a2> --texte=<texte-wlo.jsonl> --daten=<data> \
      [--stichprobe=<dossier.jsonl>] [--n=15] [--min=10]

<verbleib.jsonl> aus messen.mts --verbleib mit dem lokalen Messpunkt samt Einzelheiten (gd, vd, wa …). Einordnung wie
g0_verbleib.py. Je Regel (Grund) gezählt: verwendete Methoden, Fälle, häufigste Methoden (Kennung, Zahl) und Einzelheiten
(Regelkennungen, fehlende Räume, Ziele …). Regeln ab --min verwendeten Methoden bekommen eine Zufallsstichprobe (Seed 42) von
bis zu --n Fällen als Dossier zum Lesen (Text der Anfrage, Merkmale, Schritt, Katalogwerte, Stelle im Beitrag). Das Dossier
enthält Texte und bleibt privat; <aus.json> enthält nur Kennungen und Zählungen.
"""
import collections
import json
import os
import random
import re
import sys

from g0_verbleib import endstand, grund_nk



def zaehlbar(t):
    return re.sub(r'\d+', 'N', t)


def regeln_von(k, plan, je):
    """[(regel, schritt, spur, eintrag, detail)] einer verwendeten Methode; leer, wenn im Plan oder ohne Messpunkt."""
    if k in plan:
        return 'im_plan', []
    st = [(s, x, x.get('top', {}).get(k)) for s, x in je.items() if x.get('top', {}).get(k)]
    kand = [(s, x, t) for s, x, t in st if 'j' in t]
    if kand:
        s, x, t = min(kand, key=lambda z: (len([g for g in z[2]['g'] if g != 'schon_im_plan']), z[2]['j']))
        g = [g for g in t['g'] if g != 'schon_im_plan']
        if g:
            out = []
            for r in g:
                if r == 'zurueckgestellt':
                    rs = sorted(set(q.split(':')[0] for q in (t.get('malus') or {}).get('regeln') or [])) or ['ohne_regel']
                    out += [('zr:' + q, s, x, t, (t.get('malus') or {}).get('regeln')) for q in rs]
                else:
                    out.append(('kf:' + r, s, x, t, (t.get('gd') or {}).get({'fremd_fach': 'fach'}.get(r, r))))
            return 'kandidat_fest', out
        if t['j'] < x['platz']:
            v = t['v'] or 'ohne Grund'
            return 'ueberstimmt', [('uv:' + v[:60], s, x, t, t.get('vd'))]
        return 'ueberstimmt', []
    if not st:
        return 'ohne_messpunkt', []
    lf = [(s, x, t) for s, x, t in st if t['nk']['lf']]
    if not lf:
        g = ['keine_lernfunktion'] if any(t['nk']['ziel'] for _, _, t in st) else ['keine_lernfunktion', 'ziel_nicht_erreicht']
        s, x, t = st[0]
        return 'kein_kandidat', [('kk:' + r, s, x, t, {'lfM': t['nk'].get('lfM'), 'lfS': sorted({f for _, y, _ in st for f in y['f']})}) for r in g]
    je_s = [set(grund_nk(t['nk'])) for _, _, t in lf]
    alle = set.intersection(*je_s) or set.union(*je_s)
    out = []
    for r in sorted(alle):
        s, x, t = next((z for z, w in zip(lf, je_s) if r in w), lf[0])
        nk = t['nk']
        det = {'rahmen': nk['rahmen'], 'wissensart': nk.get('wa'), 'stufe': nk.get('stufeA'), 'ziel_des_schritts': {'ziel': nk.get('zielS'), 'nach': nk.get('nach')}}.get(r)
        out.append(('kk:' + (r + ':' + zaehlbar(nk['rahmen']) if r == 'rahmen' else r), s, x, t, det))
    return 'kein_kandidat', out


def main():
    global R, FALL
    argv = sys.argv[1:]
    opt = dict(a[2:].split('=', 1) for a in argv if a.startswith('--'))
    aus, ein = [a for a in argv if not a.startswith('--')]
    N, MIN = int(opt.get('n', 15)), int(opt.get('min', 10))
    R = collections.defaultdict(list)   # regel -> [(fall, k, s, x, t, detail)]
    faelle = 0
    FALL = {}
    for z in open(ein, encoding='utf8'):
        if not z.strip():
            continue
        d = json.loads(z)
        v = d.get('verbleib')
        if not v:
            continue
        faelle += 1
        FALL[d['fall']] = d
        je = endstand(v)
        for k in v['ziele']:
            _, rs = regeln_von(k, d['plan'], je)
            for r, s, x, t, det in rs:
                R[r].append((d['fall'], k, s, x, t, det))


    def detail_zaehlen(r, lst):
        c = collections.Counter()
        for *_, det in lst:
            if det is None:
                continue
            if isinstance(det, list):
                c.update(str(q) for q in det)
            elif isinstance(det, dict):
                if r == 'kk:ziel_des_schritts' or r.startswith('uv:erreicht'):
                    c['ziel=' + str(det.get('ziel'))] += 1
                elif r == 'kf:fach':
                    c[f"{det.get('anfrage')}->{'/'.join(det.get('methode') or [])}"] += 1
                elif r == 'kf:handlung':
                    c['kooperativ' if det.get('kooperativ') else 'handlung'] += 1
                elif r == 'kf:technik':
                    c[f"{det.get('technik')}{'+internet' if det.get('internet') else ''}{'+ki' if det.get('ki') else ''}"] += 1
                elif r == 'kk:wissensart':
                    c['schritt=' + '/'.join(det.get('schritt') or [])] += 1
                elif r.startswith('kk:keine_lernfunktion') or r.startswith('kk:ziel_nicht'):
                    c['methode=' + '/'.join(det.get('lfM') or [])] += 1
                else:
                    c[json.dumps(det, ensure_ascii=False)[:60]] += 1
            else:
                c[str(det)] += 1
        return dict(c.most_common(12))


    erg = {'hinweis': 'H2: Ausschlussgründe der verwendeten Einzelmethoden in den WLO-Trainingsbeiträgen (offen, ohne D2, L3, E300), '
                      'Kern c1461cbf (F2) mit M1 und Text; Rechnung scripts/methodenwahl/schrittwahl/gewichte/h2_gruende.py. '
                      'kk: kein Kandidat, kf: Kandidat gesperrt, zr: vom Vorfilter zurückgestellt (Regel des Malus), uv: vor der '
                      'gewählten versucht und verworfen. Eine Methode kann mehrere Gründe haben.',
           'faelle': faelle, 'regeln': {}}
    for r, lst in sorted(R.items(), key=lambda z: -len(z[1])):
        erg['regeln'][r] = {'methoden': len(lst), 'faelle': len({f for f, *_ in lst}),
                            'haeufigste': collections.Counter(k for _, k, *_ in lst).most_common(10),
                            'einzelheiten': detail_zaehlen(r, lst), 'stichprobe': len(lst) >= MIN}
    json.dump(erg, open(aus, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    for r, e in erg['regeln'].items():
        print(f"{e['methoden']:4d} {e['faelle']:4d}  {r}  {e['haeufigste'][:4]}  {list(e['einzelheiten'].items())[:4]}")

    if 'stichprobe' in opt:
        daten = opt['daten']
        KAT = {f[:-5]: json.load(open(os.path.join(daten, 'bausteine', f), encoding='utf8')) for f in os.listdir(os.path.join(daten, 'bausteine'))}
        KAT = {b['kennung']: b for b in KAT.values()}
        KETTEN = {k['id']: {s['id']: s for s in k['schritte']} for k in json.load(open(os.path.join(daten, 'ketten.json'), encoding='utf8'))}
        M = {}
        for i in range(5):
            p = os.path.join(opt['falten'], f'faelle-{i}.jsonl')
            for z in open(p, encoding='utf8'):
                c = json.loads(z)
                if c['fall'] in FALL:
                    M[c['fall']] = c
        T = {}
        for z in open(opt['texte'], encoding='utf8'):
            d = json.loads(z)
            if d['fall'] in FALL:
                T[d['fall']] = d
        FELDER = ['name', 'lernfunktion', 'nachbedingung', 'aufgabe', 'handlung', 'handlungNeben', 'interaktion', 'fachbereich', 'raumzeit',
                  'raumbedarf', 'technik', 'internet', 'dauerMin', 'dauerMax', 'anlass', 'einsatzposition', 'engagement', 'ungeeignetBeiStufe',
                  'spezialisiert', 'gruppeMin', 'gruppeMax', 'vorbereitungMin', 'termineMin']

        def stelle(fall, b):
            namen = [b['name'].split(' (')[0]] + list(b.get('alternativname') or [])
            text = ' '.join(p.get('text', '') for p in (T[fall].get('phasen') or []) if isinstance(p, dict)) if fall in T else ''
            for n in namen:
                i = text.lower().find(n.lower())
                if i >= 0:
                    return text[max(0, i - 200): i + 250].replace('\n', ' ')
            return None

        rng = random.Random(42)
        with open(opt['stichprobe'], 'w', encoding='utf8', newline='\n') as w:
            for r, lst in sorted(R.items(), key=lambda z: -len(z[1])):
                if len(lst) < MIN:
                    continue
                je_fall = collections.defaultdict(list)
                for e in lst:
                    je_fall[e[0]].append(e)
                fs = sorted(je_fall)
                rng.shuffle(fs)
                for f in fs[:N]:
                    fall, k, s, x, t, det = je_fall[f][0]
                    b = KAT.get(k, {})
                    d = FALL[fall]
                    kopf = T.get(fall, {}).get('kopf', '')
                    i = kopf.find('Ziel (Anfrage):')
                    schritt = KETTEN.get(d.get('kid'), {}).get(s, {})
                    w.write(json.dumps({
                        'regel': r, 'fall': fall, 'methode': k, 'detail': det,
                        'katalog': {q: b.get(q) for q in FELDER if b.get(q) not in (None, [], '')},
                        'anfrage': kopf[i + 15:].strip()[:700] if i >= 0 else None, 'kopf': kopf[:i].strip() if i >= 0 else kopf[:200],
                        'm': (M.get(fall) or {}).get('m'), 'zeit': d.get('zeit'), 'kette': d.get('kid'), 'plan': d.get('plan'),
                        'schritt': {'id': s, 'rolle': x.get('r'), 'funktion': x.get('f'), 'ziel': x.get('z'), 'wissensart': schritt.get('wissensart'),
                                    'handlung': schritt.get('handlung'), 'label': schritt.get('label'), 'gewaehlt': x.get('gewaehlt'),
                                    'zeitSchritt': x.get('zeitSchritt'), 'budget': x.get('budget')},
                        'stelle_im_beitrag': stelle(fall, b)}, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()
