"""Nennt der Anfragetext (Ziel (Anfrage) aus texte*.jsonl, wie messen.mts ihn der App gibt) eine verwendete Methode?
Treffer: Name (ohne Klammerzusatz), Alternativname oder ein Ausdruck aus METHODENHINWEISE (mentions.ts), klein geschrieben als Teilzeichenkette.

  python nennt.py <repo> <texte.jsonl> <verwendet-quelle> <aus.json>
verwendet-quelle: falten-Ordner (WLO, faelle-*.jsonl: methoden) oder faelle.jsonl (Abläufe: phasen.verwendet).
Schreibt {fall: [nennt_verwendete, nennt_irgendeine_katalogmethode]} (privat) und druckt die Anteile.
"""
import glob, json, os, re, sys
repo, texte, quelle, aus = sys.argv[1:5]
ausdr = {}
for p in glob.glob(os.path.join(repo, 'data', 'bausteine', '*.json')):
    b = json.load(open(p, encoding='utf8'))
    if isinstance(b, dict) and 'kennung' in b:
        a = {re.sub(r'\s*\(.*?\)', '', b.get('name') or '').strip().lower()}
        if b.get('alternativname'):
            a |= {x.strip().lower() for x in re.split(r'[;,/]', str(b['alternativname'])) if x.strip()}
        ausdr[b['kennung']] = {x for x in a if len(x) >= 5}
src = open(os.path.join(repo, 'packages', 'fmt-core', 'src', 'mentions.ts'), encoding='utf8').read()
blk = src[src.index('METHODENHINWEISE'):]; blk = blk[:blk.index('};')]
for k, inner in re.findall(r"'?([\w-]+)'?\s*:\s*\[([^\]]*)\]", blk):
    ausdr.setdefault(k, set()).update(x.lower() for x in re.findall(r"'([^']+)'", inner) if len(x) >= 4)
T = {}
for z in open(texte, encoding='utf8'):
    d = json.loads(z); k = d['kopf']; i = k.find('Ziel (Anfrage):')
    if i >= 0:
        T[d['fall']] = k[i + 15:].lower()
V = {}
if os.path.isdir(quelle):
    for p in glob.glob(os.path.join(quelle, 'faelle-*.jsonl')):
        for z in open(p, encoding='utf8'):
            d = json.loads(z); V[d['fall']] = set(d['methoden'])
else:
    for z in open(quelle, encoding='utf8'):
        d = json.loads(z); V[d['fall']] = {k for ph in d.get('phasen', []) for k in ph.get('verwendet', [])}
out = {}
for f, t in T.items():
    if f in V:
        out[f] = [any(a in t for k in V[f] for a in ausdr.get(k, ())), any(a in t for aa in ausdr.values() for a in aa)]
json.dump(out, open(aus, 'w', encoding='utf8'), ensure_ascii=False)
n = len(out)
print('faelle', n, 'nennt verwendete %.1f%%' % (100 * sum(v[0] for v in out.values()) / n), 'nennt irgendeine %.1f%%' % (100 * sum(v[1] for v in out.values()) / n))
