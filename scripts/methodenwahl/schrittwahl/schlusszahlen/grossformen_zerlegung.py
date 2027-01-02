"""Großformen an D2 (44 Fälle mit verwendeter Großform): je Variante Rang unter 3 (alle Großformen) und Vorschlag der App, Bereich nach Anbieter, gepaart gegen A und weitere Paare."""
import json,sys,collections,numpy as np
P,AUS=sys.argv[1:3]
V=collections.defaultdict(dict)
for l in open(P,encoding='utf8'):
    z=json.loads(l); w=dict(z['gross_rang'] or [])
    V[z['v']][z['fall']]=(z['gruppe'],float(np.mean([k in w and sum(x>w[k] for x in w.values())<3 for k in z['gross_v']])),
        float(np.mean([k in (z['gross'] or []) or k in z['plan'] for k in z['gross_v']])),z['gross_rang'] is None)
F=sorted(V['A']); gr=[V['A'][f][0] for f in F]; u,inv=np.unique(gr,return_inverse=True)
r=np.random.default_rng(42); W=[np.bincount(r.integers(0,len(u),len(u)),minlength=len(u))[inv] for _ in range(2000)]
def wert(v,j):
    a=np.array([V[v][f][j] for f in F]); b=[100*(w*a).sum()/w.sum() for w in W]; return [round(100*a.mean(),1),round(float(np.percentile(b,2.5)),1),round(float(np.percentile(b,97.5)),1)]
def paar(v,b0,j):
    a=np.array([V[v][f][j] for f in F]); b=np.array([V[b0][f][j] for f in F]); d=[100*((w*a).sum()-(w*b).sum())/w.sum() for w in W]
    return {'diff':[round(100*(a.mean()-b.mean()),1),round(float(np.percentile(d,2.5)),1),round(float(np.percentile(d,97.5)),1)],'besser':int((a>b).sum()),'schlechter':int((a<b).sum())}
out={'faelle':len(F),'anbieter':len(u),'varianten':{}}
for v in sorted(V):
    out['varianten'][v]={'rang_unter_3':wert(v,1),'vorschlag':wert(v,2),'ohne_wertung':sum(V[v][f][3] for f in F),
        **({'gegen_A':{'rang':paar(v,'A',1),'vorschlag':paar(v,'A',2)}} if v!='A' else {})}
out['zerlegung']={n:{'rang':paar(a,b,1),'vorschlag':paar(a,b,2)} for n,a,b in [
    ('fehlende_koepfe_bekannt: A0 gegen A','A0','A'),('fehlende_koepfe_gelesen: C gegen C3','C','C3'),('form: A1 gegen A0','A1','A0'),
    ('falsch_gelesen: C gegen A1','C','A1'),('rahmen: B gegen A','B','A'),('betrieb: D gegen C','D','C'),('nur_erster_wert: C2 gegen C','C2','C'),('liste_p03: C1 gegen C','C1','C')]}
json.dump(out,open(AUS,'w'),indent=1); print(json.dumps(out))
