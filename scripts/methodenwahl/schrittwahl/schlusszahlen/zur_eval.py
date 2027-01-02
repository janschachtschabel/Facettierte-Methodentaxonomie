"""Absolute Werte an den 6.863 zurückgehaltenen Abläufen: Maß 4, Maß 4s, passt gut (Zählweise wie PR 215: Feld plan; dazu neue Zählweise ohne Wiederkehr), Bereich über Abläufe, und gepaart gegen eine Vergleichsfassung."""
import json,sys,collections,numpy as np
D,akt,*vgl=sys.argv[1:]
F={}
for l in open(D+'/faelle-zurueck.jsonl',encoding='utf8'):
    d=json.loads(l); ph=d['phasen']; n=len(ph); pos=collections.defaultdict(list)
    for i,p in enumerate(ph):
        for k in p.get('verwendet',[]): pos[k].append(0.5 if n==1 else i/(n-1))
    F[d['fall']]=pos
def lies(ps):
    R={}
    for p in ps.split(','):
        for l in open(p,encoding='utf8'):
            d=json.loads(l)
            for art,x in (('alt',d),('neu',d.get('neu') or d)):
                pl=x['plan']; n=len(pl); pos=F[d['fall']]; hs=0
                for i,k in enumerate(pl):
                    if k in pos and min(abs((0.5 if n==1 else i/(n-1))-y) for y in pos[k])<=0.34: hs+=1
                R.setdefault(art,{})[d['fall']]=(x['im_ablauf'],hs,x['schritte'],x['gut'],x['beurteilt'],'stummer-impuls' in pl)
    return R
rng=np.random.default_rng(42)
def quote(V,fs,z,n,idx):
    Z=np.array([V[f][z] for f in fs],float); N=np.array([V[f][n] for f in fs],float)
    b=[(Z[i].sum()/N[i].sum()) for i in idx]; return [round(100*Z.sum()/N.sum(),2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
def diff(V,B,fs,z,n,idx):
    Z=np.array([V[f][z] for f in fs],float); N=np.array([V[f][n] for f in fs],float); Zb=np.array([B[f][z] for f in fs],float); Nb=np.array([B[f][n] for f in fs],float)
    b=[Z[i].sum()/N[i].sum()-Zb[i].sum()/Nb[i].sum() for i in idx]; e=Z.sum()/N.sum()-Zb.sum()/Nb.sum()
    return [round(100*e,2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
A=lies(akt); out={}
for art in ('alt','neu'):
    V=A[art]; fs=sorted(V); idx=[rng.integers(0,len(fs),len(fs)) for _ in range(2000)]
    o={'ablaeufe':len(fs),'mass4':quote(V,fs,0,2,idx),'mass4s':quote(V,fs,1,2,idx),'passt_gut':quote(V,fs,3,4,idx),
       'abdeckung_passt_gut':round(100*sum(V[f][4] for f in fs)/sum(V[f][2] for f in fs),1),'stummer_impuls_anteil':round(100*np.mean([V[f][5] for f in fs]),1)}
    for name,p in (x.split('=',1) for x in vgl):
        B=lies(p)[art]; gs=[f for f in fs if f in B]; ix=[rng.integers(0,len(gs),len(gs)) for _ in range(2000)]
        o['gegen_'+name]={'ablaeufe':len(gs),'werte_gleich':round(100*np.mean([A[art][f]==B[f] for f in gs]),1),'mass4':diff(V,B,gs,0,2,ix),'mass4s':diff(V,B,gs,1,2,ix),'passt_gut':diff(V,B,gs,3,4,ix),
           'mass4_vergleich':quote(B,gs,0,2,ix)}
    out[art]=o
print(json.dumps(out,ensure_ascii=False))
