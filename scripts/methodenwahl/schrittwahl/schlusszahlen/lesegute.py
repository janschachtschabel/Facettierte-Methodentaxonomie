"""Lesegüte je Kopf: richtig, ausgelassen (bekannt belegt, Leser keine-angabe oder p < 0,5), falsch (erster gelesener Wert nicht unter den bekannten),
zusatz (Leser nennt einen Wert, bekannt keine Angabe). Nur Zählungen.
  python lesegute.py zurueck <faelle-zurueck.jsonl> <lesung.jsonl> <aus.json>
  python lesegute.py d2 <falten-ordner> <geistbert-d2-dev.jsonl> <faelle-wlo.jsonl> <aus.json>"""
import json,sys,collections
KA='keine-angabe'
def gel(l):
    if not l or l.get('p',0)<0.5 or l.get('wert')==KA: return None
    w=l.get('werte') or [l['wert']]
    return w or None
def bek(m,k):
    v=[x for x in (m.get(k) or []) if x and x!=KA]; return v or None
def zaehle(paare):
    Z=collections.defaultdict(collections.Counter)
    for m,L in paare:
        for k,l in L.items():
            if not isinstance(l,dict) or 'wert' not in l: continue
            g,b=gel(l),bek(m,k)
            Z[k]['zusatz' if not b and g else 'leer' if not b else 'ausgelassen' if not g else 'richtig' if g[0] in b else 'falsch']+=1
    return {k:dict(v,bekannt=v['richtig']+v['ausgelassen']+v['falsch']) for k,v in sorted(Z.items())}
art=sys.argv[1]
if art=='zurueck':
    fz,lp,aus=sys.argv[2:5]
    M={}
    for l in open(fz,encoding='utf8'):
        d=json.loads(l); M[d['fall']]=d['m']
    paare=[(M[d['fall']],d['lesung']) for d in map(json.loads,open(lp,encoding='utf8'))]
else:
    fo,gp,fw,aus=sys.argv[2:6]
    d2={json.loads(l)['fall'] for l in open(fw,encoding='utf8') if json.loads(l).get('d2')}
    M={}
    for i in range(5):
        for l in open(f'{fo}/faelle-{i}.jsonl',encoding='utf8'):
            c=json.loads(l)
            if c['fall'] in d2: M[c['fall']]={**(c.get('merkmale') or {}),**c['m']}
    paare=[(M[d['fall']],{k:v for k,v in d.items() if k!='fall'}) for d in map(json.loads,open(gp,encoding='utf8')) if d['fall'] in M]
out={'faelle':len(paare),'koepfe':zaehle(paare)}
json.dump(out,open(aus,'w'),indent=1)
top=sorted(out['koepfe'].items(),key=lambda x:-x[1].get('ausgelassen',0))[:12]
print(len(paare)); [print(k,v) for k,v in top]
