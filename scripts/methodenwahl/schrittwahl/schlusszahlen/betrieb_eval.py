"""Teil 4: 1.000 zurückgehaltene Abläufe, Läufe a/b/c gepaart. Maß 4, Maß 4s, passt gut mit Abdeckung, stummer Impuls (Zählweise PR 215, Feld plan),
für die Kette: Ablauf der App gleich der annotierten besten bzw. einer der passenden (kette_ok). Bereich über Abläufe, 2.000 Ziehungen, Seed 42.
  python betrieb_eval.py <daten> <etiketten daten-zurueckgehalten.jsonl> <aus.json> a=<a.jsonl> b=<b.jsonl> c=<c.jsonl>"""
import json,sys,collections,numpy as np
D,ET,AUS,*L=sys.argv[1:]
F={}
for l in open(D+'/faelle-zurueck.jsonl',encoding='utf8'):
    d=json.loads(l); ph=d['phasen']; n=len(ph); pos=collections.defaultdict(list)
    for i,p in enumerate(ph):
        for k in p.get('verwendet',[]): pos[k].append(0.5 if n==1 else i/(n-1))
    F[d['fall']]=pos
E={}
for l in open(ET,encoding='utf8'):
    d=json.loads(l); E[d['fall']]=(d['labels'].get('kette'),set(d.get('kette_ok') or []))
def lies(p):
    R={}
    for l in open(p,encoding='utf8'):
        d=json.loads(l); pl=d['plan']; n=len(pl); pos=F[d['fall']]; hs=0
        for i,k in enumerate(pl):
            if k in pos and min(abs((0.5 if n==1 else i/(n-1))-y) for y in pos[k])<=0.34: hs+=1
        best,ok=E[d['fall']]; kid=d.get('kid')
        R[d['fall']]=dict(m4=d['im_ablauf'],m4s=hs,n=d['schritte'],gut=d['gut'],beu=d['beurteilt'],si=int('stummer-impuls' in pl),kb=int(kid==best),ko=int(kid==best or kid in ok),eins=1,kid=kid)
    return R
V={x.split('=')[0]:lies(x.split('=',1)[1]) for x in L}
fs=sorted(set.intersection(*[set(v) for v in V.values()]))
rng=np.random.default_rng(42); IX=[rng.integers(0,len(fs),len(fs)) for _ in range(2000)]
A=lambda R,k: np.array([R[f][k] for f in fs],float)
def q(R,z,n):
    Z,N=A(R,z),A(R,n); b=[Z[i].sum()/N[i].sum() for i in IX]; return [round(100*Z.sum()/N.sum(),2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
def d(R,S,z,n):
    Z,N,Zb,Nb=A(R,z),A(R,n),A(S,z),A(S,n); b=[Z[i].sum()/N[i].sum()-Zb[i].sum()/Nb[i].sum() for i in IX]
    return [round(100*(Z.sum()/N.sum()-Zb.sum()/Nb.sum()),2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
out={'ablaeufe':len(fs)}
for k,R in V.items():
    out[k]={'mass4':q(R,'m4','n'),'mass4s':q(R,'m4s','n'),'passt_gut':q(R,'gut','beu'),'abdeckung_passt_gut':round(100*A(R,'beu').sum()/A(R,'n').sum(),1),
        'stummer_impuls':q(R,'si','eins'),'kette_gleich_beste':q(R,'kb','eins'),'kette_passend':q(R,'ko','eins'),'planschritte':int(A(R,'n').sum())}
for k in V:
    if k=='a': continue
    out[k+'_gegen_a']={x:d(V[k],V['a'],z,n) for x,(z,n) in {'mass4':('m4','n'),'mass4s':('m4s','n'),'passt_gut':('gut','beu'),'stummer_impuls':('si','eins'),'kette_passend':('ko','eins')}.items()}
    out[k+'_gegen_a']['kette_gleich_a']=round(100*np.mean([V[k][f]['kid']==V['a'][f]['kid'] for f in fs]),1)
# Kette nur an Abläufen, für die Lauf a einen Plan hat (ohne Plan: im ersten Lauf mit matcher.zuordnen statt planeAblauf und ohne Stufe für B1; siehe betrieb_pa_eval.py)
mit=[f for f in fs if V['a'][f]['n']>0]; ix=[rng.integers(0,len(mit),len(mit)) for _ in range(2000)]
def qm(R,z):
    Z=np.array([R[f][z] for f in mit],float); b=[Z[i].mean() for i in ix]; return [round(100*Z.mean(),2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
out['mit_plan_in_a']=len(mit)
for k,R in V.items():
    out[k]['ohne_plan']=sum(R[f]['n']==0 for f in fs)
    out[k]['kette_gleich_beste_mit_plan']=qm(R,'kb'); out[k]['kette_passend_mit_plan']=qm(R,'ko')
json.dump(out,open(AUS,'w'),indent=1); print(json.dumps(out))
