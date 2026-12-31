"""Probe: Haben WLO-Beiträge im Volltext einen Ablauf mit Phasen? (PLAN.md, WLO je Phase). Sonnet gliedert, nur Zählungen gehen ins Repo.

  python wlo_gliedern.py <ausgabe.jsonl> <modell> [--n=30] [--seed=42]
"""
import json, os, random, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, '..', 'nachbewertung', 'lauf'))
import orte  # noqa: E402
sys.path.insert(0, os.path.join(orte.WURZEL, 'scripts', 'kettenfix', 'vergleich'))
from beschriften import lies_strom  # noqa: E402
QUELLE = 'C:/Users/jan/github/fmt-wlo-praxis/.superpowers/wlo-praxis/'
DATEN = 'C:/Users/jan/github/fmt-nachbewertung-daten/'
MAX = 40000


def texte(nur):
    T = {}
    for datei in ('texte.jsonl', 'texte-alt.jsonl'):
        for z in open(QUELLE + datei, encoding='utf8'):
            k = 'x-' + z[8:16] if z.startswith('{"id": "') else None
            if k in nur and k not in T:
                T[k] = json.loads(z)['text']
    return T


def main(aus, modell, n, seed):
    orte.claude_pfad()
    programm, leer = shutil.which('claude'), tempfile.mkdtemp()
    mess = sorted(json.loads(z)['fall'] for z in open(DATEN + 'einfluss/app/app-verwendet.jsonl', encoding='utf8'))
    wahl = sorted(random.Random(seed).sample(mess, n))
    T = texte(set(wahl))

    def eins(k):
        for v in range(3):
            r = subprocess.run([programm, '-p', '--model', modell, '--effort', 'low', '--safe-mode', '--strict-mcp-config', '--tools', '',
                                '--no-session-persistence', '--output-format', 'stream-json', '--verbose', '--system-prompt-file',
                                os.path.join(HIER, 'anweisung-gliedern.md')], input=T[k][:MAX], capture_output=True, text=True, encoding='utf8',
                               cwd=leer, timeout=600)
            d, kont = lies_strom(r.stdout)
            try:
                t = d['result']
                x = json.loads(t[t.index('{'):t.rindex('}') + 1])
                return {'fall': k, 'modell': modell, 'zeichen': len(T[k]), 'ablauf': bool(x['ablauf']), 'phasen': len(x.get('phasen') or []),
                        'mit_methode': sum(bool(p.get('methode_genannt')) for p in x.get('phasen') or []), 'usage': d.get('usage'), 'kontingent': kont}
            except Exception as e:  # noqa: BLE001
                fehler = str(e)
        return {'fall': k, 'modell': modell, 'fehler': fehler}

    with ThreadPoolExecutor(4) as pool, open(aus, 'w', encoding='utf8', newline='\n') as f:
        for z in pool.map(eins, wahl):
            f.write(json.dumps(z, ensure_ascii=False) + '\n')
            print(z['fall'], z.get('ablauf'), z.get('phasen'), z.get('mit_methode'), flush=True)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    o = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    main(a[0], a[1], int(o.get('n', 30)), int(o.get('seed', 42)))
