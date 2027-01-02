"""Auftrag 7: WLO-Prüfung der 15 Methoden (9 WLO-Methoden der 29 neuen, 6 Ablaufmethoden ohne WLO-Gold) an den 1.113 WLO-Trainingsbeiträgen.
Je Beitrag und Methode: verwendet ja/nein und Phase (0 = ohne Phasen). Läuft über beschriften.py wie urteile.py.
  python pruefen15.py <ein.jsonl> <aus.jsonl> <anweisung.md> <methoden.json> --grenze=… [--stapel=5 --parallel=6 --last=50]"""
import json, os, sys, threading
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'kettenfix', 'vergleich'))
import beschriften as B
glatt = lambda t: ' '.join(str(t).split())
def eingabetext(faelle):
    t = []
    for d in faelle:
        t += ['', f'=== {d["fall"]} ===', glatt(d['kopf']), glatt(d['text'])]
        if d['phasen']: t += ['Phasen:'] + [f'[{p["nr"]}] {glatt(p["text"])}' for p in d['phasen']]
        else: t += ['Phasen: keine (Phase 0)']
    return '\n'.join(t).strip() + '\n'
def main():
    schalter = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    ein, aus, anw, mj = [x for x in sys.argv[1:] if not x.startswith('--')]
    K = json.load(open(mj))
    def pruefe(a, e, _=None):
        if not isinstance(a, dict) or a.get('fall') != e['fall']: return 'keine Antwort'
        m = a.get('methoden')
        if not isinstance(m, dict) or set(m) != set(K): return 'methoden'
        nrs = {p['nr'] for p in e['phasen']} | {0}
        for k, v in m.items():
            if not isinstance(v, dict) or not isinstance(v.get('verwendet'), bool): return f'verwendet {k}'
            if v['verwendet'] and v.get('phase') not in nrs: return f'phase {k}'
            if not v['verwendet'] and v.get('phase') is not None: return f'phase bei nein {k}'
        return None
    eingaben = [{**json.loads(z), 'vokabular': {}} for z in open(ein, encoding='utf8')]
    B.pruefe, B.rette, B.eingabetext, B.bereinige = pruefe, (lambda *_: None), eingabetext, (lambda a: a)
    parallel = int(schalter.get('parallel', 6))
    rufe = B.claude(anw, 'claude-sonnet-5-5', 'low')
    if 'last' in schalter:
        dr = B.Drossel(parallel, float(schalter['last']), 2); threading.Thread(target=dr.messe, args=(None,), daemon=True).start(); rufe = dr.umhuelle(rufe)
    print(json.dumps(B.arbeite(eingaben, aus, rufe, {}, int(schalter.get('stapel', 5)), parallel, int(schalter['grenze'])), ensure_ascii=False)[:2000])
if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8'); main()
