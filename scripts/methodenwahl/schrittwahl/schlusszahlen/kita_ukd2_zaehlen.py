"""7.6b: Welche Methoden in Elementar-Trainingsabläufen (ohne die 418 Messabläufe) in der Phase „zeigen und Neugier wecken“ mit „passt gut“
vorkommen. Phase: Lernfunktion orientierung, nicht die erste Phase (Begrüßung), vor der ersten Phase mit anderer Funktion (Eröffnungsblock);
hat der Block nur eine Phase, zählt sie nicht. Zählung je Methode: Phasen mit Urteil 2 (Nachbewertung je Phase). Getrennt nach Krippe (unter
drei, aus der Stufenangabe des Kopfs) und ab drei. Dazu die erste Phase, wenn ein Ablauf mit der Kette produktion beginnt (Schritt pd1).
Kandidatenliste für ukd2: eignung.json kern oder moeglich, lernfunktion orientierung, mindestens 20 Phasen mit „passt gut“ (Schwelle vorab).
  python ukd2_zaehlen.py <daten> <fmt-ordner> <aus.json>"""
import collections, glob, json, re, sys
D, R, AUS = sys.argv[1:]
KB = {b['kennung']: b for b in (json.load(open(p, encoding='utf8')) for p in glob.glob(R + '/data/bausteine/*.json'))}
E = json.load(open(R + '/evaluation/elementarbereich/eignung.json', encoding='utf8'))['methoden']; ok = set(E['kern']) | set(E['moeglich'])
mess = set(json.load(open(D + '/schrittwahl/form/train-3000.json')))
U3 = {}
for l in open(D + '/eingaben.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'].startswith('u-B1-'): U3[d['fall']] = 'unter3' if 'unter 3' in d['kopf'] else 'ab3'
U = {}
for l in open(D + '/urteile.jsonl', encoding='utf8'):
    d = json.loads(l)
    if d['fall'].startswith('u-B1-') and d['fall'] not in mess: U[d['fall']] = {p['nr']: {k: int(v) for k, v in (p.get('u') or {}).items()} for p in d['phasen']}
Z = {'unter3': collections.Counter(), 'ab3': collections.Counter(), 'produktion_pd1': collections.Counter()}; NPH = collections.Counter(); NAB = collections.Counter()
for l in open(D + '/faelle.jsonl', encoding='utf8'):
    d = json.loads(l); f = d['fall']
    if not f.startswith('u-B1-') or f in mess or f not in U: continue
    ph = d['phasen']; g = U3.get(f, 'ab3'); NAB[g] += 1
    blk = []
    for p in ph:
        if p.get('funktion') == 'orientierung': blk.append(p)
        else: break
    for p in blk[1:]:
        NPH[g] += 1
        for k, u in U[f].get(p['nr'], {}).items():
            if u == 2: Z[g][k] += 1
    if (d.get('m', {}).get('kette') or [None])[0] == 'produktion' and ph:
        NPH['produktion_pd1'] += 1
        for k, u in U[f].get(ph[0]['nr'], {}).items():
            if u == 2: Z['produktion_pd1'][k] += 1
gesamt = Z['unter3'] + Z['ab3']
liste = sorted(k for k, n in gesamt.items() if n >= 20 and k in ok and 'orientierung' in (KB.get(k, {}).get('lernfunktion') or []))
out = {'zweck': __doc__.split('\n')[0], 'ablaeufe': dict(NAB), 'phasen': dict(NPH),
       'passt_gut_je_methode': {g: dict(c.most_common(30)) for g, c in Z.items()}, 'ukd2_liste': liste,
       'ukd2_liste_zaehlung': {k: {'gesamt': gesamt[k], 'unter3': Z['unter3'][k], 'ab3': Z['ab3'][k]} for k in liste}}
json.dump(out, open(AUS, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in out.items() if k != 'passt_gut_je_methode'}, ensure_ascii=False)); print(json.dumps(out['passt_gut_je_methode'], ensure_ascii=False)[:1500])
