"""Gegenlesung der Nachbewertung durch Opus 5.5 (PLAN.md: 200 Einheiten, blind, dieselbe Anweisung).

  python gegenlesung.py lesen      -> gegen-eingaben*.jsonl, gegen-urteile*.jsonl (claude-opus-5-5, eigener Kontext je Aufruf)
  python gegenlesung.py auswerten  -> gegenlesung.json (Übereinstimmung, gewichtetes Kappa je Feld)

Stichprobe: 100 Trainingsabläufe (je eine zufällige Phase wird verglichen) und 100 WLO-Beiträge, Seed 42.
Opus sieht nur dieselbe Eingabe wie Sonnet, nie dessen Urteil.
"""
import json
import os
import random
import sys
import threading

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import orte  # noqa: E402
D = orte.daten()
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def zeilen(n):
    with open(os.path.join(D, n), encoding='utf8') as f:
        return [json.loads(z) for z in f if z.strip()]


def stichprobe():
    r = random.Random(42)
    ua = {d['fall']: d for d in zeilen('urteile.jsonl')}
    uw = {d['fall']: d for d in zeilen('urteile-wlo.jsonl')}
    ea = [d for d in zeilen('eingaben.jsonl') if d['fall'] in ua]
    ew = [d for d in zeilen('eingaben-wlo.jsonl') if d['fall'] in uw]
    a = r.sample(ea, 100)
    w = r.sample(ew, 100)
    phase = {d['fall']: r.choice([p['nr'] for p in ua[d['fall']]['phasen']]) for d in a}
    return a, w, phase, ua, uw


def lesen():
    import lauf as L
    B, U = L.B, L.U
    a, w, phase, _, _ = stichprobe()
    for n, x in (('gegen-eingaben.jsonl', a), ('gegen-eingaben-wlo.jsonl', w)):
        with open(os.path.join(D, n), 'w', encoding='utf8', newline='\n') as f:
            for d in x:
                f.write(json.dumps(d, ensure_ascii=False) + '\n')
    with open(os.path.join(D, 'gegen-phasen.json'), 'w', encoding='utf8') as f:
        json.dump(phase, f)
    B.pruefe, B.rette, B.eingabetext, B.bereinige = U.pruefe, (lambda *_: None), U.eingabetext, (lambda a: a)
    dr = B.Drossel(4, L.LAST, 2)
    threading.Thread(target=dr.messe, args=(os.path.join(D, 'gegen-plaetze.txt'),), daemon=True).start()
    rufe = dr.umhuelle(B.claude(os.path.join(L.W, 'scripts/methodenwahl/nachbewertung/anweisung.md'), 'claude-opus-5-5', L.AUFWAND))
    for ein, aus in (('gegen-eingaben.jsonl', 'gegen-urteile.jsonl'), ('gegen-eingaben-wlo.jsonl', 'gegen-urteile-wlo.jsonl')):
        e = [{**d, 'vokabular': {}} for d in zeilen(ein)]
        st = B.arbeite(e, os.path.join(D, aus), rufe, {}, L.STAPEL, 4, 50_000_000, versuche=L.VERSUCHE, voll=L.VOLL)
        L.log(ein, 'fertig', st['fertig'], 'offen', len(st['offen']), 'Halt', st['angehalten'], 'Verbrauch', st.get('verbrauch'))


def kappa(paare, k, gewicht):
    """Cohens Kappa; gewicht 'quad' für geordnete 0/1/2, sonst ungewichtet."""
    if not paare:
        return None
    w = (lambda i, j: (i - j) ** 2 / (k - 1) ** 2) if gewicht == 'quad' else (lambda i, j: float(i != j))
    n = len(paare)
    pa = [0] * k
    pb = [0] * k
    for i, j in paare:
        pa[i] += 1
        pb[j] += 1
    beob = sum(w(i, j) for i, j in paare) / n
    erw = sum(w(i, j) * pa[i] * pb[j] for i in range(k) for j in range(k)) / n / n
    return None if erw == 0 else round(1 - beob / erw, 3)


def auswerten():
    _, _, _, ua, uw = stichprobe()
    with open(os.path.join(D, 'gegen-phasen.json'), encoding='utf8') as f:
        phase = json.load(f)
    oa = {d['fall']: d for d in zeilen('gegen-urteile.jsonl')}
    ow = {d['fall']: d for d in zeilen('gegen-urteile-wlo.jsonl')}
    aus = {}
    for name, S, O, wahl in (('ablaeufe_eine_phase', ua, oa, phase), ('ablaeufe_alle_phasen', ua, oa, None), ('wlo', uw, ow, None)):
        P = {f: [] for f in ('lf', 'sf', 'af', 'ma', 'u', 'u_verwendet', 'u_app', 'u_kontrolle')}
        einheiten = 0
        for fall, o in O.items():
            sp = {p['nr']: p for p in S[fall]['phasen']}
            for p in o['phasen']:
                if wahl is not None and p['nr'] != wahl[fall]:
                    continue
                s = sp[p['nr']]
                einheiten += 1
                for f in ('lf', 'sf', 'af'):
                    P[f].append((s[f], p[f]))
                P['ma'].append((tuple(sorted(s['ma'])), tuple(sorted(p['ma']))))
                for m, v in s['u'].items():
                    if m in p['u']:
                        P['u'].append((int(v), int(p['u'][m])))
        werte = {}
        for f, x in P.items():
            if not x:
                continue
            if f == 'u':
                werte[f] = {'n': len(x), 'gleich': round(sum(i == j for i, j in x) / len(x), 3), 'kappa_quad': kappa(x, 3, 'quad'),
                            'kappa': kappa(x, 3, None),
                            'sonnet_verteilung': [sum(i == v for i, _ in x) for v in range(3)], 'opus_verteilung': [sum(j == v for _, j in x) for v in range(3)]}
            else:
                kat = sorted({v for p in x for v in p}, key=str)
                ix = {v: i for i, v in enumerate(kat)}
                werte[f] = {'n': len(x), 'gleich': round(sum(i == j for i, j in x) / len(x), 3), 'kappa': kappa([(ix[i], ix[j]) for i, j in x], len(kat), None)}
        aus[name] = {'faelle': len(O), 'einheiten': einheiten, **werte}
    with open(os.path.join(D, 'gegenlesung.json'), 'w', encoding='utf8') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
    print(json.dumps(aus, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    {'lesen': lesen, 'auswerten': auswerten}[sys.argv[1]]()
