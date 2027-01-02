import json,sys,glob,collections,numpy as np
REPO,D,L,N=sys.argv[1:5]
z=lambda p:[json.loads(l) for l in open(p,encoding='utf8') if l.strip()]
LISTE=['adaptivitaet','anleitung','ansatz','aufgabe','aufgabentyp','engagement','fachbereich','feedback','handlung','handlungNeben','interaktion','lernfunktion','lernzielniveau','nachbedingung','vorbedingung','raumbedarf','raumzeit','repraesentation','rolle','schriftbedarf','sequenz','weltbezug','anlass','ungeeignetBeiStufe']
STR=['reichweite','schrittklasse','technik','piktogramm']
def klasse(x,gr):
    for g,n in gr:
        if x<=g: return n
    return gr[-1][1]
def werte(b):
    w=set()
    for f in LISTE:
        for v in b.get(f) or []: w.add(f+'='+str(v))
    for f in STR:
        if b.get(f) is not None: w.add(f+'='+str(b[f]))
    w.add('spezialisiert='+str(bool(b.get('spezialisiert'))))
    w.add('internet='+str(bool(b.get('internet'))))
    w.add('fachbindung='+('uebergreifend' if 'uebergreifend' in (b.get('fachbereich') or []) else 'fachlich'))
    w.add('dauerMin='+klasse(b.get('dauerMin',0),[(5,'<=5'),(10,'6-10'),(20,'11-20'),(45,'21-45'),(10**9,'>45')]))
    w.add('vorbereitungMin='+klasse(b.get('vorbereitungMin',0),[(0,'0'),(10,'1-10'),(10**9,'>10')]))
    w.add('gruppeMin='+klasse(b.get('gruppeMin',1),[(1,'1'),(2,'2'),(4,'3-4'),(10**9,'>=5')]))
    w.add('mindestKlasse='+('gesetzt' if b.get('mindestKlasse') is not None else 'keine'))
    return w
K={}
for p in glob.glob(REPO+'/data/bausteine/*.json'):
    b=json.load(open(p,encoding='utf8'))
    if isinstance(b,dict) and b.get('kennung'): K[b['kennung']]=werte(b)
# Einheiten: (gruppe, methode, gut)
S0={d['fall']:d for d in z(L+'/S0.jsonl')}; gr={f:S0[f]['gruppe'] for f in S0}
J={d['fall']:d['plan'] for d in z(N+'/J200.jsonl')}
ST={s:{d['fall']:d['plan'] for d in z(N+'/'+s+'.jsonl')} for s in ('S1','S2')}
LU={}
for p in ('urteile-probe.jsonl','urteile.jsonl'):
    for d in z(L+'/'+p):
        for x in d['schritte']:
            for k,w in x['u'].items(): LU[(d['fall'],x['nr'],k)]=w[0]
GU={d['fall']:{k:int(v) for k,v in d['phasen'][0]['u'].items()} for d in z(N+'/urteile-200.jsonl')}
E={'app':[],'S1':[],'S2':[]}
for d in z(L+'/faelle.jsonl'):
    f=d['fall']
    for x in d['schritte']:
        nr=x['nr']; k0=x['S0']; k1=ST['S1'][f][nr-1] if nr-1<len(ST['S1'][f]) else None; k2=ST['S2'][f][nr-1] if nr-1<len(ST['S2'][f]) else None
        if None in (LU.get((f,nr,k0)),LU.get((f,nr,k1)),LU.get((f,nr,k2))): continue
        E['S1'].append((gr[f],k1,LU[(f,nr,k1)]==2)); E['S2'].append((gr[f],k2,LU[(f,nr,k2)]==2))
        if J[f]==S0[f]['plan']: E['app'].append((gr[f],k0,LU[(f,nr,k0)]==2))
for f in S0:
    if J[f]!=S0[f]['plan'] and f in GU:
        for k in J[f]:
            if k in GU[f]: E['app'].append((gr[f],k,GU[f][k]==2))
G=sorted(set(gr.values())); gi={g:i for i,g in enumerate(G)}
V=sorted(set().union(*K.values())); vi={v:i for i,v in enumerate(V)}
def mat(units):
    n=np.zeros(len(G)); gut=np.zeros(len(G)); kv=np.zeros((len(G),len(V))); gv=np.zeros((len(G),len(V)))
    for g,k,u in units:
        i=gi[g]; n[i]+=1; gut[i]+=u
        for v in K.get(k,()): kv[i,vi[v]]+=1; gv[i,vi[v]]+=u
    return n,gut,kv,gv
A=mat(E['app']); B1=mat(E['S1']); B2=mat(E['S2'])
rng=np.random.default_rng(42); W=np.stack([np.bincount(rng.integers(0,len(G),len(G)),minlength=len(G)) for _ in range(2000)]).astype(float)
def p2(x,est):
    return np.minimum(1,2*np.minimum((x<=0).mean(0),(x>=0).mean(0)))
# 1: Anteil App - S1
antA=(A[2].sum(0)/A[0].sum()); antS1=B1[2].sum(0)/B1[0].sum(); antS2=B2[2].sum(0)/B2[0].sum()
bA=(W@A[2])/(W@A[0])[:,None]; bS=(W@B1[2])/(W@B1[0])[:,None]; d1=bA-bS; e1=antA-antS1; p_1=p2(d1,e1)
# 2: passt gut App mit Wert - ohne
def pg(M,Wm=None):
    n,gut,kv,gv=M
    if Wm is None: mit=gv.sum(0)/np.maximum(kv.sum(0),1); ohne=(gut.sum()-gv.sum(0))/np.maximum(n.sum()-kv.sum(0),1); return mit,ohne
    mit=(Wm@gv)/np.maximum(Wm@kv,1e-9); ohne=((Wm@gut)[:,None]-Wm@gv)/np.maximum((Wm@n)[:,None]-Wm@kv,1e-9); return mit,ohne
mA,oA=pg(A); e2=mA-oA; bm,bo=pg(A,W); d2=bm-bo; p_2=p2(d2,e2)
mS1,_=pg(B1)
def bh(p,q=0.10):
    m=len(p); o=np.argsort(p); r=np.empty(m); thr=(np.arange(1,m+1)/m)*q; ok=p[o]<=thr
    k=np.max(np.where(ok)[0]) if ok.any() else -1; s=np.zeros(m,bool); s[o[:k+1]]=True; return s
ok_n=(A[2].sum(0)>=10)&(A[0].sum()-A[2].sum(0)>=10)  # Wert mit und ohne je mindestens 10-mal in der App-Wahl
idx=np.where(ok_n)[0]
s1=np.zeros(len(V),bool); s2=np.zeros(len(V),bool); s1[idx]=bh(p_1[idx]); s2[idx]=bh(p_2[idx])
q=lambda a,j:[round(100*float(np.percentile(a[:,j],2.5)),1),round(100*float(np.percentile(a[:,j],97.5)),1)]
# 3: WLO 1113: Anteil in verwendeten Methoden gegen Anteil in App-Wahl
wj={d['fall']:d['plan'] for d in z(N+'/W-jetzt.jsonl')}
ver={}
for i in range(5):
    for d in z(D+'/einfluss/falten-a2/faelle-%d.jsonl'%i): ver[d['fall']]=(d['gruppe'],d['methoden'])
def anteil3(fs):
    kp=np.zeros(len(V)); np_=0; ku=np.zeros(len(V)); nu=0
    for f in fs:
        for k in wj[f]:
            np_+=1
            for v in K.get(k,()): kp[vi[v]]+=1
        for k in ver[f][1]:
            nu+=1
            for v in K.get(k,()): ku[vi[v]]+=1
    return kp/np_, ku/nu
fs=[f for f in wj if f in ver]; ap,au=anteil3(fs)
# Bootstrap für 3 nach Anbieter
G3=collections.defaultdict(list)
for f in fs: G3[ver[f][0]].append(f)
g3=sorted(G3); P=np.zeros((len(g3),len(V))); PN=np.zeros(len(g3)); U=np.zeros((len(g3),len(V))); UN=np.zeros(len(g3))
for i,g in enumerate(g3):
    for f in G3[g]:
        for k in wj[f]:
            PN[i]+=1
            for v in K.get(k,()): P[i,vi[v]]+=1
        for k in ver[f][1]:
            UN[i]+=1
            for v in K.get(k,()): U[i,vi[v]]+=1
W3=np.stack([np.bincount(rng.integers(0,len(g3),len(g3)),minlength=len(g3)) for _ in range(2000)]).astype(float)
d3=(W3@P)/(W3@PN)[:,None]-(W3@U)/(W3@UN)[:,None]
tab=[]
for j in idx:
    v=V[j]
    richtung=np.sign(e1[j]); passt=np.sign(e2[j])
    kandidat=bool(s1[j] and s2[j] and richtung==-passt)
    lo3,hi3=np.percentile(d3[:,j],[2.5,97.5]); e3=ap[j]-au[j]
    gleich3=bool(np.sign(e3)==richtung); gesichert3=bool((lo3>0 and richtung>0) or (hi3<0 and richtung<0))
    tab.append({'wert':v,'n_app':int(A[2].sum(0)[j]),'anteil_app':round(100*antA[j],1),'anteil_S1':round(100*antS1[j],1),'anteil_S2':round(100*antS2[j],1),
      'app_minus_S1':[round(100*e1[j],1)]+q(d1,j),'p1':round(float(p_1[j]),4),'bh1':bool(s1[j]),
      'passt_gut_app_mit':round(100*mA[j],1),'passt_gut_app_ohne':round(100*oA[j],1),'passt_gut_S1_mit':round(100*mS1[j],1),'mit_minus_ohne':[round(100*e2[j],1)]+q(d2,j),'p2':round(float(p_2[j]),4),'bh2':bool(s2[j]),
      'wlo_anteil_plan':round(100*ap[j],1),'wlo_anteil_verwendet':round(100*au[j],1),'wlo_plan_minus_verwendet':[round(100*e3,1),round(100*lo3,1),round(100*hi3,1)],'wlo_gleiche_richtung':gleich3,'wlo_gesichert':gesichert3,
      'besteht_1_2':kandidat,'besteht_alle':bool(kandidat and gleich3 and gesichert3)})
out={'einheiten':{k:len(v) for k,v in E.items()},'anbieter':len(G),'werte_geprueft':len(idx),'werte_gesamt':len(V),
 'bh1':int(s1.sum()),'bh2':int(s2.sum()),'besteht_1_2':[t['wert'] for t in tab if t['besteht_1_2']],'besteht_alle':[t['wert'] for t in tab if t['besteht_alle']],'wlo_faelle':len(fs),'tabelle':tab}
json.dump(out,open(N+'/eigenschaften.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print({k:v for k,v in out.items() if k!='tabelle'})
for t in sorted(tab,key=lambda t:t['p1'])[:12]: print(t['wert'],t['anteil_app'],t['anteil_S1'],t['app_minus_S1'],t['bh1'],'|',t['passt_gut_app_mit'],t['passt_gut_app_ohne'],t['mit_minus_ohne'],t['bh2'],'|',t['wlo_plan_minus_verwendet'])
