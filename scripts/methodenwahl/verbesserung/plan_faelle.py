"""A2 des Messplans (PLAN.md): Fälle je Falte für messen.mts wlo bauen und messen.

  python plan_faelle.py <einfluss-ordner> <ausgabe.jsonl>
Liest <einfluss>/app/app-verwendet.jsonl und falten/ (einfluss_nb.py falten), schreibt falten-a2/ (Tabellen kopiert, Fälle mit
fall, gruppe, methoden, m, merkmale). Merkmale der Elemente (data/elementmerkmale.json) gehen nach merkmale, Felder der Anfrage
(MatchRequest) nach m; Werte, die die App ablehnt, werden entfernt und gezählt.
"""
import collections, json, os, re, shutil, subprocess, sys
W = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')).replace('\\', '/') + '/'
KONFLIKT = {'begleitziel', 'komplexitaet', 'rolle'}  # gleicher Name, aber Wortschatz der Elementmerkmale


def main(ein, aus):
    src = open(W + 'packages/fmt-core/src/types.ts', encoding='utf8').read()
    a = src.index('export interface MatchRequest {')
    oben = set(re.findall(r'^\s{2}(\w+)\??:', src[a:src.index('\n}', a)], re.M))
    ids = {m['id'] for m in json.load(open(W + 'data/elementmerkmale.json', encoding='utf8'))['merkmale']}
    A = {d['fall']: d for d in map(json.loads, open(ein + '/app/app-verwendet.jsonl', encoding='utf8'))}
    E = ein + '/falten-a2/'
    os.makedirs(E, exist_ok=True)
    weg = collections.Counter()
    for i in range(5):
        for n in (f'werte-{i}.json', f'elementgewichte-{i}.json'):
            shutil.copy(ein + '/falten/' + n, E + n)
        with open(E + f'faelle-{i}.jsonl', 'w', encoding='utf8', newline='\n') as o:
            for z in open(ein + f'/falten/faelle-{i}.jsonl', encoding='utf8'):
                f = A.get(json.loads(z)['fall'])
                if not f or not f['ok']:
                    continue
                m = {k: v for k, v in f['m'].items() if (k in oben and k not in KONFLIKT) or k in ('kette', 'fachbereich')}
                mm = {k: v for k, v in f['m'].items() if k in ids}
                weg.update('nicht übergeben: ' + k for k in f['m'] if k not in m and k not in mm)
                o.write(json.dumps({'fall': f['fall'], 'gruppe': f['gruppe'], 'methoden': f['ok'], 'm': m, 'merkmale': mm}, ensure_ascii=False) + '\n')
    for _ in range(60):
        r = subprocess.run(f'npx tsx scripts/methodenwahl/messen.mts wlo {E[:-1]} mit {aus}', shell=True, capture_output=True, text=True,
                           encoding='utf8', cwd=W)
        t = r.stderr + r.stdout
        x = re.search(r'Feld „([^“]+)“: unbekannter Wert „([^“]+)“', t)
        if not x:
            print('\n'.join(z for z in t.splitlines() if 'Fälle' in z or 'Error' in z))
            break
        feld, wert = x[1], x[2]
        teil, feld = ('merkmale', feld[9:]) if feld.startswith('merkmale.') else ('m', feld)
        alle = [[json.loads(z) for z in open(E + f'faelle-{i}.jsonl', encoding='utf8')] for i in range(5)]
        if not any(wert in (d[teil].get(feld) or []) for L in alle for d in L):  # Feld der App unter anderem Namen (lernort -> raum)
            namen = {k for L in alle for d in L for k, v in d[teil].items() if wert in (v if isinstance(v, list) else [v])}
            if len(namen) != 1:
                print('nicht zuzuordnen:', feld, wert, namen)
                break
            feld = namen.pop()
        for i in range(5):
            p = E + f'faelle-{i}.jsonl'
            L = alle[i]
            for d in L:
                v = d[teil].get(feld)
                v = v if isinstance(v, list) else [v] if v else []
                if wert in v:
                    weg[f'abgelehnt: {teil}.{feld}={wert}'] += 1
                    v = [y for y in v if y != wert]
                    if v:
                        d[teil][feld] = v
                    else:
                        del d[teil][feld]
            open(p, 'w', encoding='utf8', newline='\n').write(''.join(json.dumps(d, ensure_ascii=False) + '\n' for d in L))
    print(json.dumps(dict(weg), ensure_ascii=False))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main(*sys.argv[1:3])
