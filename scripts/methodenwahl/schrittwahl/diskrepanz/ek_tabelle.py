import json,sys,glob,math,collections,numpy as np
REPO,D,N,AUS=sys.argv[1:5]
src=open(N+'/eigenschaften.py',encoding='utf8').read()
exec(src[src.index('LISTE='):src.index('K={}')])  # LISTE, STR, klasse, werte
K={}
for p in glob.glob(REPO+'/data/bausteine/*.json'):
    b=json.load(open(p,encoding='utf8'))
    if isinstance(b,dict) and b.get('kennung'): K[b['kennung']]=werte(b)
z=lambda p:[json.loads(l) for l in open(p,encoding='utf8') if l.strip()]
plan={d['fall']:d['plan'] for d in z(N+'/W-jetzt.jsonl')}
falte={}; ver={}
for i in range(5):
    for d in z(D+'/einfluss/falten-a2/faelle-%d.jsonl'%i): falte[d['fall']]=i; ver[d['fall']]=d['methoden']
def tabelle(fs):
    cp=collections.Counter(); cu=collections.Counter(); np_=nu=0
    for f in fs:
        for k in plan[f]:
            np_+=1; cp.update(K.get(k,()))
        for k in ver[f]:
            nu+=1; cu.update(K.get(k,()))
    d={v:math.log((cu[v]/nu+0.01)/(cp[v]/np_+0.01)) for v in set(cp)|set(cu) if cp[v]>=10 and cu[v]>=10}
    roh={k:(np.mean([d[v] for v in w if v in d]) if any(v in d for v in w) else 0.0) for k,w in K.items()}
    m=np.mean(list(roh.values())); roh={k:x-m for k,x in roh.items()}; sd=float(np.std(list(roh.values())))
    return roh,sd,len(d)
T={}; info={}
for name,fs in [('f%d'%i,[f for f in plan if falte.get(f)!=i]) for i in range(5)]+[('alle',list(plan))]:
    roh,sd,nv=tabelle(fs); T[name]=(roh,sd); info[name]={'faelle':len(fs),'werte':nv,'sd_roh':round(sd,4)}
for ziel,lab in ((0.25,'EK1'),(0.5,'EK2')):
    out={n:{k:round(x*ziel/sd,4) for k,x in roh.items()} for n,(roh,sd) in T.items()}
    json.dump(out,open(AUS+'/'+lab+'.json','w'),indent=0)
top=sorted(T['alle'][0].items(),key=lambda x:x[1])
info['alle_top_plus']=[(k,round(x*0.5/T['alle'][1],2)) for k,x in top[-8:]]; info['alle_top_minus']=[(k,round(x*0.5/T['alle'][1],2)) for k,x in top[:8]]
json.dump(info,open(AUS+'/ek-info.json','w'),ensure_ascii=False,indent=1); print(json.dumps(info,ensure_ascii=False))
