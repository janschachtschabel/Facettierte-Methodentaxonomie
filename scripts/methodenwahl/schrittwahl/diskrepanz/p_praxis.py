"""P: Vielfaltsregeln gegen die Praxis. Anteil der Stunden mit derselben Methode in zwei Phasen (nur Trainingsabläufe; WLO-Beiträge
haben keine Phasen) und mit mindestens zwei Darbietungen der Lehrkraft (Definition wie kontextmalus.ts: plenumsInstruktion, ohne
Methoden mit psychomotorischer Aufgabe). Dazu dieselben Anteile in Plänen der App (messen.mts-Ausgaben).

  python p_praxis.py <repo> <faelle.jsonl (Trainingsabläufe)> <stichprobe.json> <falten> <wlo-train.json> [<plaene.jsonl> …]
Nur Anteile.
"""
import glob, json, os, sys
zeilen = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]


def main(repo, faelle, stichprobe, falten, wlo, *plaene):
    B = {}
    for p in glob.glob(os.path.join(repo, 'data', 'bausteine', '*.json')):
        b = json.load(open(p, encoding='utf8'))
        if isinstance(b, dict) and 'kennung' in b:
            B[b['kennung']] = b

    def darb(k):
        b = B.get(k) or {}
        i = b.get('interaktion') or []
        d = (i[:1] == ['plenum-lehrergeleitet'] and 'instrukteur' in (b.get('rolle') or [])) or \
            ('instruktion' in (b.get('ansatz') or []) and 'erwerb' in (b.get('lernfunktion') or []) and 'plenum-lehrergeleitet' in i)
        return d and 'psychomotorik' not in (b.get('aufgabe') or [])
    ids = set(json.load(open(stichprobe)))
    out = {'hinweis': 'Anteile in Prozent der Stunden. Darbietung wie kontextmalus.ts (plenumsInstruktion). Nur Anteile.'}
    T = [d for d in zeilen(faelle) if d['fall'] in ids]
    wdh = sum(any(sum(k in p['verwendet'] for p in d['phasen']) >= 2 for k in {k for p in d['phasen'] for k in p['verwendet']}) for d in T)
    zwei = sum(sum(darb(k) for k in {k for p in d['phasen'] for k in p['verwendet']}) >= 2 for d in T)
    zwei_ph = sum(sum(darb(k) for p in d['phasen'] for k in p['verwendet']) >= 2 for d in T)
    out['ablaeufe_3000'] = {'stunden': len(T), 'methode_in_zwei_phasen': round(100 * wdh / len(T), 1),
                            'zwei_verschiedene_darbietungen': round(100 * zwei / len(T), 1), 'zwei_darbietungsphasen': round(100 * zwei_ph / len(T), 1)}
    W = set(json.load(open(wlo))['wlo'])
    M = {}
    for p in glob.glob(os.path.join(falten, 'faelle-*.jsonl')):
        for d in zeilen(p):
            if d['fall'] in W:
                M[d['fall']] = set(d['methoden'])
    out['wlo_training'] = {'stunden': len(M), 'zwei_verschiedene_darbietungen': round(100 * sum(sum(darb(k) for k in v) >= 2 for v in M.values()) / len(M), 1)}
    for p in plaene:
        P = zeilen(p)
        out['app:' + os.path.basename(p)] = {'stunden': len(P), 'methode_doppelt': round(100 * sum(len(d['plan']) != len(set(d['plan'])) for d in P) / len(P), 1),
                                             'zwei_darbietungen': round(100 * sum(sum(darb(k) for k in d['plan']) >= 2 for d in P) / len(P), 1)}
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main(*sys.argv[1:])
