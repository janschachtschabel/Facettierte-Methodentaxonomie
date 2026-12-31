"""Urteile der Nachbewertung in die Bauordner der HF-Datensätze schreiben (ohne Hochladen).

  python hf_ergaenzen.py ablaeufe   -> $FMT_NB_HF_ABLAEUFE/repo/data/phasen/{train,validation,test}.parquet um Spalten nb_* ergänzt
  python hf_ergaenzen.py wlo        -> $FMT_NB_HF_WLO/v2/daten.jsonl um das Feld nachbewertung ergänzt

Vorher wird je Datei eine Sicherung unter arbeit/sicherung-vor-nachbewertung/ angelegt (nur wenn noch keine da ist).
Aufträge: Jan 29.12.2026 21:40 (Abläufe öffentlich), 22:36 (WLO privat), 22:38 (auch validation und test).
"""
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orte  # noqa: E402
D = orte.daten()


def zeilen(n):
    with open(os.path.join(D, n), encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def sichern(p, ordner):
    os.makedirs(ordner, exist_ok=True)
    ziel = os.path.join(ordner, os.path.basename(os.path.dirname(p)) + '-' + os.path.basename(p))
    if not os.path.exists(ziel):
        shutil.copy2(p, ziel)


def urteile(paare):
    """{fall: {nr: {lf, sf, af, ma, methoden}}} mit Herkunft je Kandidat."""
    aus = {}
    for u_datei, f_datei, k_datei in paare:
        F = {d['fall']: d for d in zeilen(f_datei)}
        K = {d['fall']: d for d in zeilen(k_datei)}
        for a in zeilen(u_datei):
            fall = a['fall']
            fp = {p['nr']: p for p in F[fall]['phasen']}
            je = {}
            for p in a['phasen']:
                verw = set(fp[p['nr']].get('verwendet') or F[fall]['verwendet'])
                ktr = K[fall]['kontrolle'].get(str(p['nr']))
                je[p['nr']] = {'lf': p['lf'], 'sf': p['sf'], 'af': p['af'], 'ma': p['ma'],
                               'methoden': [{'methode': k, 'urteil': int(w), 'herkunft': 'kontrolle' if k == ktr else 'verwendet' if k in verw else 'app'}
                                            for k, w in sorted(p['u'].items())]}
            aus[fall] = je
    return aus


def ablaeufe():
    import pyarrow as pa
    import pyarrow.parquet as pq
    U = urteile([('urteile.jsonl', 'faelle.jsonl', 'kandidaten.jsonl'), ('urteile-zurueck.jsonl', 'faelle-zurueck.jsonl', 'kandidaten-zurueck.jsonl')])
    basis = orte.ort('FMT_NB_HF_ABLAEUFE')
    m = pa.list_(pa.struct([('methode', pa.string()), ('urteil', pa.int8()), ('herkunft', pa.string())]))
    for teil in ('train', 'validation', 'test'):
        p = basis + f'repo/data/phasen/{teil}.parquet'
        sichern(p, basis + 'arbeit/sicherung-vor-nachbewertung')
        t = pq.read_table(basis + 'arbeit/sicherung-vor-nachbewertung/phasen-' + teil + '.parquet')
        x = [U.get('u-' + pl, {}).get(nr) for pl, nr in zip(t['plan'].to_pylist(), t['nr'].to_pylist())]
        for name, typ, f in (('nb_lernfunktion', pa.string(), 'lf'), ('nb_sozialform', pa.string(), 'sf'), ('nb_arbeitsform', pa.string(), 'af'),
                             ('nb_materialart', pa.list_(pa.string()), 'ma'), ('nb_methoden', m, 'methoden')):
            t = t.append_column(pa.field(name, typ), pa.array([v[f] if v else None for v in x], typ))
        pq.write_table(t, p, compression='zstd')
        print(teil, t.num_rows, 'Phasen, beurteilt', sum(v is not None for v in x))


def wlo():
    U = urteile([('urteile-wlo.jsonl', 'faelle-wlo.jsonl', 'kandidaten-wlo.jsonl')])
    basis = orte.ort('FMT_NB_HF_WLO')
    p = basis + 'v2/daten.jsonl'
    sichern(p, basis + 'arbeit/sicherung-vor-nachbewertung')
    with open(basis + 'arbeit/sicherung-vor-nachbewertung/v2-daten.jsonl', encoding='utf8') as f:
        L = [json.loads(z) for z in f if z.strip()]
    n = 0
    with open(p, 'w', encoding='utf8', newline='\n') as f:
        for d in L:
            v = U.get(d['fall'], {}).get(0)
            d['nachbewertung'] = v
            n += v is not None
            f.write(json.dumps(d, ensure_ascii=False) + '\n')
    print('WLO', len(L), 'Einträge, beurteilt', n)


if __name__ == '__main__':
    {'ablaeufe': ablaeufe, 'wlo': wlo}[sys.argv[1]]()
