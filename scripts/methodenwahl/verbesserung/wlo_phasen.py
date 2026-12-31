"""WLO-Beiträge je Phase nachbewerten (PLAN.md, Abschnitt „WLO je Phase“). Texte nie ins Repo.

  python wlo_phasen.py gliedern <ausgabe.jsonl> [--n=30 --seed=42] [--parallel=4] [--modell=claude-sonnet-5-5] [--faelle=faelle-wlo.jsonl]
      Sonnet gliedert den Volltext (40.000 Zeichen) in Phasen mit Lernfunktion und kurzem Text; Fortsetzen eingebaut.
  python wlo_phasen.py bauen <gliederung.jsonl> <praefix>
      -> <praefix>-faelle.jsonl (für kandidaten.mts) und <praefix>-texte.jsonl; nur Beiträge mit Ablauf und mindestens zwei Phasen.
"""
import json, os, random, shutil, subprocess, sys, tempfile, threading
from concurrent.futures import ThreadPoolExecutor
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, '..', 'nachbewertung', 'lauf'))
import orte  # noqa: E402
sys.path.insert(0, os.path.join(orte.WURZEL, 'scripts', 'kettenfix', 'vergleich'))
from beschriften import lies_strom  # noqa: E402
from wlo_gliedern import texte, DATEN  # noqa: E402
LF = ['orientierung', 'erwerb', 'verstehen', 'anwendung', 'problemloesen', 'konsolidierung', 'metakognition', 'diagnose', 'organisation']
MAX = 40000


def gliedern(aus, n=None, seed=42, parallel=4, modell='claude-sonnet-5-5', faelle='faelle-wlo.jsonl'):
    orte.claude_pfad()
    programm, leer = shutil.which('claude'), tempfile.mkdtemp()
    alle = sorted(json.loads(z)['fall'] for z in open(DATEN + faelle, encoding='utf8'))
    wahl = sorted(random.Random(seed).sample(sorted(json.loads(z)['fall'] for z in open(DATEN + 'einfluss/app/app-verwendet.jsonl', encoding='utf8')), n)) if n else alle
    fertig = {json.loads(z)['fall'] for z in open(aus, encoding='utf8')} if os.path.exists(aus) else set()
    offen = [k for k in wahl if k not in fertig]
    T = texte(set(offen))
    sperre = threading.Lock()
    halt = threading.Event()

    def eins(k):
        if halt.is_set():
            return None
        fehler = ''
        for v in range(3):
            r = subprocess.run([programm, '-p', '--model', modell, '--effort', 'low', '--safe-mode', '--strict-mcp-config', '--tools', '',
                                '--no-session-persistence', '--output-format', 'stream-json', '--verbose', '--system-prompt-file',
                                os.path.join(HIER, 'anweisung-gliedern-phasen.md')], input=T[k][:MAX], capture_output=True, text=True,
                               encoding='utf8', cwd=leer, timeout=900)
            d, kont = lies_strom(r.stdout)
            if kont and (kont.get('abgelehnt') or (kont.get('fenster', {}).get('seven_day') or [0])[0] >= 0.99):
                halt.set()
            try:
                t = d['result']
                x = json.loads(t[t.index('{'):t.rindex('}') + 1])
                ph = [{'nr': i + 1, 'funktion': p['funktion'] if p.get('funktion') in LF else None, 'text': str(p.get('text') or '').strip()}
                      for i, p in enumerate((x.get('phasen') or [])[:12])]
                return {'fall': k, 'modell': modell, 'ablauf': bool(x.get('ablauf')) and len(ph) > 0, 'phasen': ph, 'usage': d.get('usage'), 'kontingent': kont}
            except Exception as e:  # noqa: BLE001
                fehler = str(e)[:200]
        return {'fall': k, 'modell': modell, 'fehler': fehler}

    with ThreadPoolExecutor(parallel) as pool, open(aus, 'a', encoding='utf8', newline='\n') as f:
        for z in pool.map(eins, offen):
            if z is None:
                continue
            with sperre:
                f.write(json.dumps(z, ensure_ascii=False) + '\n')
                f.flush()
    print('fertig', len(offen), 'Halt' if halt.is_set() else '', flush=True)


def bauen(gl, praefix):
    G = {d['fall']: d for d in map(json.loads, open(gl, encoding='utf8')) if d.get('ablauf') and len(d['phasen']) >= 2}
    F = {d['fall']: d for x in ('', '-ohne') for d in map(json.loads, open(DATEN + f'faelle-wlo{x}.jsonl', encoding='utf8'))}
    K = {d['fall']: d['kopf'] for x in ('', '-ohne') for d in map(json.loads, open(DATEN + f'texte-wlo{x}.jsonl', encoding='utf8'))}
    G = {k: g for k, g in G.items() if F[k]['m']}  # ohne Merkmale (Auswertung 25.12.: nicht brauchbar) kein Stundenwert
    with open(praefix + '-faelle.jsonl', 'w', encoding='utf8', newline='\n') as a, open(praefix + '-texte.jsonl', 'w', encoding='utf8', newline='\n') as b:
        for k, g in sorted(G.items()):
            f = F[k]
            a.write(json.dumps({**{x: f[x] for x in f if x != 'phasen'}, 'phasen': [{'nr': p['nr'], 'funktion': p['funktion']} for p in g['phasen']]},
                               ensure_ascii=False) + '\n')
            b.write(json.dumps({'fall': k, 'kopf': K[k], 'phasen': [{'nr': p['nr'], 'text': p['text']} for p in g['phasen']]}, ensure_ascii=False) + '\n')
    print(len(G), 'Beiträge mit Ablauf')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    o = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    if a[0] == 'gliedern':
        gliedern(a[1], int(o['n']) if 'n' in o else None, int(o.get('seed', 42)), int(o.get('parallel', 4)), o.get('modell', 'claude-sonnet-5-5'), o.get('faelle', 'faelle-wlo.jsonl'))
    else:
        bauen(a[1], a[2])
