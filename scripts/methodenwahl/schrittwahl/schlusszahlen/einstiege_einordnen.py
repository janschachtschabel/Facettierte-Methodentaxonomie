"""Auftrag 6: erste Phasen offen einordnen (Handlung, beste Katalogmethode, Passung). Läuft über beschriften.py wie urteile.py.
  python einordnen.py <ein.jsonl> <aus.jsonl> <anweisung.md> <katalog.json> --grenze=… [--stapel=10 --parallel=6 --last=50]"""
import json, os, sys, threading
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'kettenfix', 'vergleich'))
import beschriften as B
glatt = lambda t: ' '.join(str(t).split())
def eingabetext(faelle):
    t = []
    for d in faelle:
        t += ['', f'=== {d["fall"]} (quelle: {d["quelle"]}' + (f', Dauer der Phase: {d["minuten"]:g} Min.' if d.get('minuten') is not None else '') + ') ===', glatt(d['kopf']), glatt(d['text'])]
    return '\n'.join(t).strip() + '\n'
def main():
    schalter = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--'))
    ein, aus, anw, kat = [x for x in sys.argv[1:] if not x.startswith('--')]
    K = set(json.load(open(kat, encoding='utf8')))
    def pruefe(a, e, _=None):
        if not isinstance(a, dict) or a.get('fall') != e['fall']: return 'keine Antwort'
        if not isinstance(a.get('handlung'), str) or not 1 <= len(a['handlung'].split()) <= 8: return 'handlung'
        if a.get('passung') not in ('entspricht', 'aehnlich', 'keine'): return 'passung'
        if a['passung'] == 'keine': 
            if a.get('methode') not in (None, '', 'null'): return 'methode bei keine'
        elif a.get('methode') not in K: return f'methode {a.get("methode")!r}'
        if a.get('minuten') is not None and not isinstance(a['minuten'], (int, float)): return 'minuten'
        return None
    eingaben = [{**json.loads(z), 'vokabular': {}} for z in open(ein, encoding='utf8')]
    B.pruefe, B.rette, B.eingabetext, B.bereinige = pruefe, (lambda *_: None), eingabetext, (lambda a: a)
    parallel = int(schalter.get('parallel', 6))
    rufe = B.claude(anw, 'claude-sonnet-5-5', 'low')
    if 'last' in schalter:
        dr = B.Drossel(parallel, float(schalter['last']), 2); threading.Thread(target=dr.messe, args=(None,), daemon=True).start(); rufe = dr.umhuelle(rufe)
    print(json.dumps(B.arbeite(eingaben, aus, rufe, {}, int(schalter.get('stapel', 10)), parallel, int(schalter['grenze'])), ensure_ascii=False)[:2000])
if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8'); main()
