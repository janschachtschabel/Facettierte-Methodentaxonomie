"""Phasen je Fall für die Messung der Sozialform-Wahl (PLAN.md, Abschnitt Sozialform je Schritt).

  python sozialform_faelle.py <aus.jsonl>

Je Fall: satz (zurueck|wlo), fall, phasen [{nr, sf_urteil, sf_regel, u, verwendet}] in Reihenfolge des Ablaufs.
sf_regel: Wortregeln auf den Phasentext (verbesserung/sozialform.py). Bleibt privat (Datenordner), nur Zählungen gehen ins Repo.
"""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'verbesserung'))
from sozialform import sozialform  # noqa: E402

D = os.environ.get('FMT_NB_DATEN', 'C:/Users/jan/github/fmt-nachbewertung-daten') + '/'
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]


def satz(name, faelle, urteile, texte, aus):
    U = {d['fall']: {p['nr']: p for p in d['phasen']} for d in zeilen(urteile)}
    T = {d['fall']: {p['nr']: p.get('text') for p in d['phasen']} for d in zeilen(texte)}
    n = 0
    for f in zeilen(faelle):
        if f['fall'] not in U:
            continue
        ph = []
        for p in f['phasen']:
            u = U[f['fall']].get(p['nr'])
            if not u:
                continue
            sf = u.get('sf')
            ph.append({'nr': p['nr'], 'sf_urteil': sf if sf and sf != 'keine-angabe' else None, 'sf_regel': sozialform(T.get(f['fall'], {}).get(p['nr'])),
                       'u': {k: int(v) for k, v in u['u'].items()}, 'verwendet': p.get('verwendet') if 'verwendet' in p else f.get('verwendet', [])})
        if len(ph) >= 2:
            aus.write(json.dumps({'satz': name, 'fall': f['fall'], 'phasen': ph}, ensure_ascii=False) + '\n')
            n += 1
    print(name, n)


if __name__ == '__main__':
    with open(sys.argv[1], 'w', encoding='utf8', newline='\n') as o:
        satz('zurueck', D + 'faelle-zurueck.jsonl', D + 'urteile-zurueck.jsonl', D + 'texte-zurueck.jsonl', o)
        W = D + 'wlo-phasen/alle'
        satz('wlo', W + '-faelle.jsonl', W + '-urteile.jsonl', W + '-texte.jsonl', o)
