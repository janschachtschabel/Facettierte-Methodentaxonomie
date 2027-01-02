"""D2 (325 Prüffälle mit Text): absolute Werte wie PR 215 (Maß 1, passt gut, Bereich über Anbieter), gepaart bekannt gegen gelesen und Betrieb."""
import json,sys,collections
import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dauer'))
import numpy as np
from auswerten_dauer import anteil, differenz
K,O,AUS=sys.argv[1:4]
def urteile(ps):
    U=collections.defaultdict(dict)
    for p in ps:
        for z in open(p,encoding='utf8'):
            if z.strip(): d=json.loads(z); U[d['fall']].update({k:int(v) for k,v in d['phasen'][0]['u'].items()})
    return U
alt=open(K+'/quellen-Z1.txt').read().strip().split(',')+[K+'/urteile-Z1.jsonl']
UA=urteile(alt); UG=urteile([O+'/gem-urteile.jsonl']); UN={f:{**UG.get(f,{}),**UA.get(f,{})} for f in set(UA)|set(UG)}  # vorhandene Urteile zuerst, neue nur für fehlende Methoden
def lies(p,v=None): return {json.loads(z)['fall']:json.loads(z) for z in open(p,encoding='utf8') if z.strip() and (v is None or json.loads(z)['v']==v) and json.loads(z).get('d2',True)}
L={'bekannt_text':(lies(O+'/d2.jsonl'),lies(K+'/Z1.jsonl')),'gelesen_C':(lies(O+'/gb.jsonl','C'),lies(K+'/gb-Z1.jsonl','C')),'betrieb_D':(lies(O+'/gb.jsonl','D'),lies(K+'/gb-Z1.jsonl','D'))}
F=sorted(set.intersection(*[set(a) for a,_ in L.values()])); gr=[L['bekannt_text'][0][f]['gruppe'] for f in F]
def m1(S): return np.array([S[f]['im_plan'] for f in F],float),np.array([S[f]['einzel'] for f in F],float)
def pg(S,U):
    b=[];c=[];n=0
    for f in F:
        u=U.get(f,{}); pl=[k for k in S[f]['plan'] if k in u]; b.append(len(pl)); c.append(sum(u[k]==2 for k in pl)); n+=len(S[f]['plan'])
    return np.array(c,float),np.array(b,float),n
out={'faelle':len(F),'anbieter':len(set(gr))}
for name,(H,Z) in L.items():
    z,e=m1(H); c,b,n=pg(H,UN); zz,ez=m1(Z); cz,bz,nz=pg(Z,UA)
    out[name]={'mass1':anteil(z,e,gr),'passt_gut':anteil(c,b,gr),'abdeckung':[int(b.sum()),n,round(100*b.sum()/n,1)],
      'ohne_urteil':int(n-b.sum()),'pr215_nachgerechnet':{'mass1':anteil(zz,ez,gr),'passt_gut':anteil(cz,bz,gr)},
      'gegen_pr215':{'mass1':differenz(z,e,zz,ez,gr),'plan_gleich':round(100*np.mean([H[f]['plan']==Z[f]['plan'] for f in F]),1)},
      'stummer_impuls':round(100*np.mean(['stummer-impuls' in H[f]['plan'] for f in F]),1),'vielfalt':len({k for f in F for k in H[f]['plan']})}
B=L['bekannt_text'][0]; zb,eb=m1(B); cb,bb,_=pg(B,UN)
for name in ('gelesen_C','betrieb_D'):
    H=L[name][0]; z,e=m1(H); c,b,_=pg(H,UN)
    out[name+'_gegen_bekannt']={'n':len(F),'mass1':differenz(z,e,zb,eb,gr),'passt_gut':differenz(c,b,cb,bb,gr)}
json.dump(out,open(AUS,'w'),default=float,indent=1); print(json.dumps(out,default=float))
