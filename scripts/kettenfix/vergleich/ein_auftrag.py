"""Liest ein einziger Auftrag so gut wie die getrennten? Haiku mit dem alten, dem neuen und den getrennten Aufträgen. Messplan evaluation/ansaetze/app-auftrag/LIESMICH.md.

  python scripts/kettenfix/vergleich/ein_auftrag.py <Ordner mit TA.jsonl und TN.jsonl> <Ordner der Kettenlesungen> <merkmale-uebrige.jsonl> <merkmalskandidaten.jsonl> <Ordner der Ansatzlesungen> <GeistBERT-Vorhersagen der dev-Fälle> <Kettentabelle ohne die dev-Fälle> <ergebnis.json>

TA und TN enthalten je Fall die Antwort des Sprachmodells (Feld antwort) auf alt.txt und neu.txt, TKN, falls vorhanden, auf kette.txt (mit direkter Kettennennung). Ungültige Werte entfallen einzeln wie in der App. Maßstab ist Opus:
Kette aus K.jsonl, Ansatz aus A.jsonl. Die Tabellen sind ohne die Entwicklungsfälle gelernt.
"""
import json
import os
import sys

from ansatz_knapp import fest, geistbert, haelftig
from ansatz_messen import ansatzfaelle, treffer_unter, wahlen
from merkmale_messen import FELDER, lies
from parameter_messen import lade, zeile
from verlust import bereich, rangfolge

AUFTRAEGE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'evaluation', 'ansaetze', 'app-auftrag')


def schema(datei):
    with open(os.path.join(AUFTRAEGE, datei), encoding='utf8') as f:
        text = f.read()
    return json.JSONDecoder().raw_decode(text[text.rindex('Schema:') + 7:].lstrip())[0]


def gilt(wert, s):
    if 'enum' in s:
        return wert in s['enum']
    art = {'string': str, 'boolean': bool, 'array': list, 'integer': int, 'number': (int, float)}.get(s.get('type'), object)
    return isinstance(wert, art) and (s.get('type') == 'boolean' or not isinstance(wert, bool))


def pruefe(antwort, s, handlungen=None):
    """Gültige Felder und die Namen der Felder mit ungültigen Werten; von einer Liste bleiben die gültigen Werte."""
    felder, falsch = {}, []
    for k, w in antwort.items():
        if k == 'text' or w is None or w == '':
            continue
        p = s['properties'].get(k)
        ok = p is not None and gilt(w, p) and not (k in ('handlung', 'handlung2') and handlungen and w not in handlungen)
        rest = [x for x in w if gilt(x, p.get('items', {}))] if ok and isinstance(w, list) else w
        if ok and rest == w:
            felder[k] = w
            continue
        falsch.append(k)
        if ok and rest:
            felder[k] = rest
    return felder, falsch


def als_lesung(felder):
    """Merkmale wie in D2.jsonl, Ansätze mit den Namen aus A.jsonl."""
    return {'m': {k: [felder[k]] for k in FELDER if k in felder}}, [x.removeprefix('approach.') for x in felder.get('ansatzfamilie', [])]


def zwei_ablaeufe(rang, genannt):
    """Was die App anbietet: die Kette aus den Merkmalen, dann die genannte, falls sie abweicht, sonst die zweitbeste."""
    return [rang[0], genannt if genannt and genannt != rang[0] else rang[1]]


def main(ordner_t, ordner, sechs, sieben, ansatzordner, vorhersagen, tabelle, ziel):
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.linear_model import LogisticRegression
    K, A, gb = lies(ordner, 'K.jsonl'), lies(ansatzordner, 'A.jsonl'), lies(vorhersagen)
    with open(tabelle, encoding='utf8') as f:
        T = json.load(f)
    handlungen = {d['m']['handlung'][0] for n in ('N.jsonl', 'D2.jsonl') for d in lies(ordner, n).values() if d['m'].get('handlung')}
    handlungen |= {x.split('=', 1)[1] for x in T['gewichte'] if x.startswith('handlung=')}
    lesungen, form, zieltyp, nennung = {}, {}, {}, {}
    auftraege = [('alt', 'TA.jsonl', 'alt.txt'), ('neu', 'TN.jsonl', 'neu.txt')]
    mit_kette = os.path.exists(os.path.join(ordner_t, 'TKN.jsonl'))
    if mit_kette:
        auftraege.append(('kette', 'TKN.jsonl', 'kette.txt'))
    for name, datei, auftrag in auftraege:
        s, d = schema(auftrag), lies(ordner_t, datei)
        geprueft = {f: pruefe(x['antwort'], s, handlungen) for f, x in d.items()}
        lesungen[name] = {f: als_lesung(x) for f, (x, _) in geprueft.items()}
        zieltyp[name] = {f: x['zieltyp'] for f, (x, _) in geprueft.items() if 'zieltyp' in x}
        nennung[name] = {f: x['kettennennung'][0] for f, (x, _) in geprueft.items() if x.get('kettennennung')}
        form[name] = {'faelle': len(d), 'faelle_mit_ungueltigem_wert': bereich([int(bool(w)) for _, w in geprueft.values()]),
                      'ungueltige_felder': sorted(((k, sum(k in w for _, w in geprueft.values())) for k in {k for _, w in geprueft.values() for k in w}), key=lambda x: -x[1])}
    D2, AH = lies(ordner, 'D2.jsonl'), lies(ansatzordner, 'AH.jsonl')
    lesungen['getrennt'] = {f: (D2[f], wahlen(AH[f])) for f in D2 if f in AH}
    faelle = sorted(set.intersection(*(set(x) for x in (*lesungen.values(), K, A, gb))))

    lern = [d for d in ansatzfaelle(lade(ordner, sechs, sieben), A) if d['fall'] not in set(gb)]
    dv = DictVectorizer()
    m = LogisticRegression(max_iter=400, tol=1e-3).fit(dv.fit_transform([zeile(d, FELDER) for d in lern]), [d['kette'] for d in lern])
    kette, ansatz, raenge = {}, {}, {}
    varianten = {'nur GeistBERT': {f: ({'m': {}}, []) for f in faelle}, **lesungen}
    for name, x in varianten.items():
        v = {f: haelftig(fest(x[f][0]), geistbert(gb[f])) for f in faelle}
        raenge[name] = [rangfolge(T, v[f])[0] for f in faelle]
        kette[name] = [int(r[0] in {K[f]['kette'], K[f].get('zweite')}) for f, r in zip(faelle, raenge[name])]
        p = m.predict_proba(dv.transform([{f'{k}={w}': q for k, z in reversed(v[f].items()) for w, q in z} for f in faelle]))
        ansatz[name] = []
        for f, q in zip(faelle, p):
            q, direkt = dict(zip(m.classes_, q)), x[f][1]
            if direkt:
                q = {w: q.get(w, 0) / 2 + (0.5 / len(direkt) if w in direkt else 0) for w in {*q, *direkt}}
            ansatz[name].append(int(treffer_unter(q, set(wahlen(A[f])), 2)))
    # Bis PR 135 übernahm die App eine vom Modell genannte Kette (zieltyp) ungeprüft und überging damit die Merkmale.
    vorrang = {}
    for name, z in zieltyp.items():
        mit = [int(z[f] in {K[f]['kette'], K[f].get('zweite')}) if f in z else k for f, k in zip(faelle, kette[name])]
        genannt = [i for i, f in enumerate(faelle) if f in z]
        vorrang[name] = {'genannt': len(genannt), 'dort_passt_die_genannte': bereich([mit[i] for i in genannt]), 'dort_passt_die_aus_merkmalen': bereich([kette[name][i] for i in genannt]),
                         'alle_mit_vorrang': bereich(mit), 'unterschied': bereich([a - b for a, b in zip(mit, kette[name])])}
    minus = lambda x, a, b: bereich([p - q for p, q in zip(x[a], x[b])])
    paare = [('neu', 'getrennt'), ('neu', 'alt'), ('alt', 'nur GeistBERT'), ('neu', 'nur GeistBERT')] + ([('kette', 'neu')] if mit_kette else [])
    erg = {'faelle': len(faelle), 'form': form,
           'gesetzte_merkmale': {n: round(sum(len(x[f][0]['m']) for f in faelle) / len(faelle), 2) for n, x in lesungen.items()},
           'gesetzt_je_merkmal': {n: {k: sum(bool(x[f][0]['m'].get(k)) for f in faelle) for k in FELDER} for n, x in lesungen.items()},
           'ansatz_genannt': {n: sum(bool(x[f][1]) for f in faelle) for n, x in lesungen.items()},
           'kette_passend': {n: bereich(w) for n, w in kette.items()}, 'ansatz_einer_von_zweien': {n: bereich(w) for n, w in ansatz.items()},
           'zieltyp_mit_vorrang': vorrang,
           'unterschied_kette': {f'{a} gegen {b}': minus(kette, a, b) for a, b in paare}, 'unterschied_ansatz': {f'{a} gegen {b}': minus(ansatz, a, b) for a, b in paare}}
    if mit_kette:
        passt = lambda i, ketten: int(bool({K[faelle[i]]['kette'], K[faelle[i]].get('zweite')} & set(ketten)))
        n, r = nennung['kette'], raenge['kette']
        zwei = {'tabelle': [passt(i, zwei_ablaeufe(r[i], None)) for i in range(len(faelle))],
                'mit_nennung': [passt(i, zwei_ablaeufe(r[i], n.get(f))) for i, f in enumerate(faelle)]}
        erg['direkte_nennung'] = {'genannt': sum(f in n for f in faelle), 'weicht_ab': sum(f in n and n[f] != r[i][0] for i, f in enumerate(faelle)),
                                  'genannte_passt': bereich([passt(i, [n.get(f)]) for i, f in enumerate(faelle)]),
                                  'einer_von_zwei': {k: bereich(w) for k, w in zwei.items()}, 'unterschied': minus(zwei, 'mit_nennung', 'tabelle')}
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        json.dump(erg, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(json.dumps(erg, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    if len(sys.argv) != 9:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding='utf8')
    main(*map(os.path.abspath, sys.argv[1:]))
