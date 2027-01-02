"""Lesefehler 2 und 3: Zerlegung A, A0, A1, C, Ca, Cf und Ersatz je Kopf (C~kopf), gepaart gegen C; Bereich 95 %, 2.000 Ziehungen, Seed 42.
Zurückgehaltene Abläufe: Maß 4, Maß 4s, passt gut (Bereich über Abläufe). D2: Maß 1, passt gut (Bereich über Anbieter, Urteile wie d2_schluss.py).
Ersatz je Kopf: p zweiseitig aus den Ziehungen, Benjamini-Hochberg bei 5 % über alle Köpfe und Maße zusammen.
  python lesefehler_eval.py <daten> <neu-ordner-abc> <lf-ordner> <d2-urteile-ordner K> <schluss-ordner O> <aus.json> <lesegute-zurueck.json> <lesegute-d2.json>"""
import json,sys,collections,os,numpy as np
D,PA,LF,K,O,AUS,GZ,GD=sys.argv[1:]
F={}
for l in open(D+'/faelle-zurueck.jsonl',encoding='utf8'):
    d=json.loads(l); ph=d['phasen']; n=len(ph); pos=collections.defaultdict(list)
    for i,p in enumerate(ph):
        for k in p.get('verwendet',[]): pos[k].append(0.5 if n==1 else i/(n-1))
    F[d['fall']]=pos
def lies(p):
    R={}
    for l in open(p,encoding='utf8'):
        d=json.loads(l); pl=d['plan']; n=len(pl); pos=F[d['fall']]; hs=0
        for i,k in enumerate(pl):
            if k in pos and min(abs((0.5 if n==1 else i/(n-1))-y) for y in pos[k])<=0.34: hs+=1
        R[d['fall']]=dict(m4=d['im_ablauf'],m4s=hs,n=d['schritte'],gut=d['gut'],beu=d['beurteilt'],plan=pl)
    return R
V={'A':lies(PA+'/a.jsonl'),'C':lies(PA+'/b.jsonl')}
for k,n in (('A0','a0'),('A1','a1'),('Ca','ca'),('Cf','cf')): V[k]=lies(f'{LF}/{n}.jsonl')
ERS={f[2:-6]:lies(f'{LF}/{f}') for f in sorted(os.listdir(LF)) if f.startswith('c_') and f.endswith('.jsonl')}
fs=sorted(set.intersection(*[set(v) for v in V.values()]))
rng=np.random.default_rng(42); IX=[rng.integers(0,len(fs),len(fs)) for _ in range(2000)]
arr=lambda R,k: np.array([R[f][k] for f in fs],float)
# Ersatz je Kopf an den Abläufen, die alle Ersatzläufe haben (ab dem fünften Lauf 500 der 1.000, die ersten 500 der Ziehung mit Seed 42)
fe=sorted(set(V['C']).intersection(*[set(v) for v in ERS.values()])) if ERS else []
rng_e=np.random.default_rng(42); IXE=[rng_e.integers(0,len(fe),len(fe)) for _ in range(2000)]
def q(R,z,n):
    Z,N=arr(R,z),arr(R,n); b=[Z[i].sum()/N[i].sum() for i in IX]; return [round(100*Z.sum()/N.sum(),2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
def d(R,S,z,n,faelle=None,ix=None):
    faelle=faelle or fs; ix=ix or IX; A_=lambda X,k: np.array([X[f][k] for f in faelle],float)
    Z,N,Zb,Nb=A_(R,z),A_(R,n),A_(S,z),A_(S,n); b=np.array([Z[i].sum()/N[i].sum()-Zb[i].sum()/Nb[i].sum() for i in ix])
    w=Z.sum()/N.sum()-Zb.sum()/Nb.sum(); p=min(1.0,2*min((b<=0).mean(),(b>=0).mean()))
    return [round(100*w,2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)],p
M={'mass4':('m4','n'),'mass4s':('m4s','n'),'passt_gut':('gut','beu')}
zur={'ablaeufe':len(fs),'laeufe':{},'gegen_C':{}}
for k,R in V.items():
    zur['laeufe'][k]={**{x:q(R,*zn) for x,zn in M.items()},'abdeckung_passt_gut':round(100*arr(R,'beu').sum()/arr(R,'n').sum(),1),'plan_gleich_C':round(100*np.mean([R[f]['plan']==V['C'][f]['plan'] for f in fs]),1)}
    if k!='C': zur['gegen_C'][k]={x:d(R,V['C'],*zn)[0] for x,zn in M.items()}
# Ersatz je Kopf mit BH
GZd=json.load(open(GZ,encoding='utf8'))['koepfe']
roh=[]
for k,R in ERS.items():
    for x,zn in M.items():
        w,p=d(R,V['C'],*zn,fe,IXE); roh.append((p,k,x,w))
m=len(roh); srt=sorted(roh,key=lambda r:r[0]); grenze=0
for i,(p,*_) in enumerate(srt,1):
    if p<=0.05*i/m: grenze=i
gesichert={(k,x) for p,k,x,w in srt[:grenze]}
ers={}
for p,k,x,w in roh:
    g=GZd.get(k,{}); e=ers.setdefault(k,{'abweichend':g.get('ausgelassen',0)+g.get('falsch',0)+g.get('zusatz',0),'ausgelassen':g.get('ausgelassen',0),'falsch':g.get('falsch',0),'zusatz':g.get('zusatz',0),
        'plan_gleich_C':round(100*np.mean([ERS[k][f]['plan']==V['C'][f]['plan'] for f in fe]),1),'abdeckung_passt_gut':round(100*sum(ERS[k][f]['beu'] for f in fe)/sum(ERS[k][f]['n'] for f in fe),1)})
    e[x]={'differenz':w,'p':round(p,4),'gesichert_bh5':(k,x) in gesichert}
zur['ersatz_je_kopf']={'ablaeufe':len(fe),'koepfe':len(ers),'vergleiche':m,'gesichert_bh5':grenze,'je_kopf':dict(sorted(ers.items(),key=lambda kv:kv[1]['mass4']['differenz'],reverse=True))}
# D2
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dauer'))
out={'zurueckgehalten':zur}
dp=LF+'/d2.jsonl'
if os.path.exists(dp):
    from auswerten_dauer import anteil, differenz
    def urteile(ps):
        U=collections.defaultdict(dict)
        for p in ps:
            for z in open(p,encoding='utf8'):
                if z.strip(): dd=json.loads(z); U[dd['fall']].update({k:int(v) for k,v in dd['phasen'][0]['u'].items()})
        return U
    alt=open(K+'/quellen-Z1.txt').read().strip().split(',')+[K+'/urteile-Z1.jsonl']
    UA=urteile(alt); UG=urteile([O+'/gem-urteile.jsonl']); UN={f:{**UG.get(f,{}),**UA.get(f,{})} for f in set(UA)|set(UG)}
    W=collections.defaultdict(dict)
    for z in open(dp,encoding='utf8'):
        dd=json.loads(z); W[dd['v']][dd['fall']]=dd
    G=sorted(set.intersection(*[set(v) for v in W.values()])); gr=[W['C'][f]['gruppe'] for f in G]
    def m1(S): return np.array([S[f]['im_plan'] for f in G],float),np.array([S[f]['einzel'] for f in G],float)
    def pg(S):
        b=[];c=[];n=0
        for f in G:
            u=UN.get(f,{}); pl=[k for k in S[f]['plan'] if k in u]; b.append(len(pl)); c.append(sum(u[k]==2 for k in pl)); n+=len(S[f]['plan'])
        return np.array(c,float),np.array(b,float),n
    d2={'faelle':len(G),'anbieter':len(set(gr)),'laeufe':{},'gegen_C':{}}
    zc,ec=m1(W['C']); cc,bc,_=pg(W['C'])
    for k in ['A','A0','A1','C','Ca','Cf']:
        z,e=m1(W[k]); c,b,n=pg(W[k])
        d2['laeufe'][k]={'mass1':anteil(z,e,gr),'passt_gut':anteil(c,b,gr),'abdeckung_passt_gut':round(100*b.sum()/max(n,1),1),'ohne_plan':sum(not W[k][f]['plan'] for f in G)}
        if k!='C': d2['gegen_C'][k]={'mass1':differenz(z,e,zc,ec,gr),'passt_gut':differenz(c,b,cc,bc,gr)}
    d2['lesegute']=json.load(open(GD,encoding='utf8'))
    out['d2']=d2
json.dump(out,open(AUS,'w',encoding='utf8'),ensure_ascii=False,indent=1)
print(json.dumps({k:(v.get('laeufe'),v.get('gegen_C')) for k,v in out.items()},ensure_ascii=False))
print('ersatz', zur['ersatz_je_kopf']['koepfe'], 'gesichert', grenze)
