"""python tr_eval.py <quellen,…> <basis.jsonl> <var.jsonl>…: Maß 1, passt gut, stummer Impuls, Vielfalt gegen die Basis (WLO-Training)."""
import json,sys,collections
sys.path.insert(0, __import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'dauer'))
import numpy as np
from auswerten_dauer import anteil, differenz
U=collections.defaultdict(dict)
for p in sys.argv[1].split(','):
    for z in open(p,encoding='utf8'):
        if z.strip(): d=json.loads(z); U[d['fall']].update({k:int(v) for k,v in d['phasen'][0]['u'].items()})
lies=lambda p:{json.loads(z)['fall']:json.loads(z) for z in open(p,encoding='utf8') if z.strip()}
H=lies(sys.argv[2]); F=sorted(H); gr=[H[f]['gruppe'] for f in F]
a=lambda S,k: np.array([S[f][k] for f in F],float)
def pg(S):
    b=[];c=[]
    for f in F:
        u=U.get(f,{}); pl=[k for k in S[f]['plan'] if k in u]; b.append(len(pl)); c.append(sum(u[k]==2 for k in pl))
    return np.array(c,float),np.array(b,float)
gh,bh=pg(H); si=lambda S: round(100*np.mean(['stummer-impuls' in S[f]['plan'] for f in F]),1)
print('basis',len(F),'m1',anteil(a(H,'im_plan'),a(H,'einzel'),gr),'pg',anteil(gh,bh,gr),'si',si(H),'vielf',len({k for f in F for k in H[f]['plan']}))
out={}
for p in sys.argv[3:]:
    K=lies(p); gk,bk=pg(K)
    miss=sum(1 for f in F for k in set(K[f]['plan'])^set(H[f]['plan']) if k not in U.get(f,{}))
    r={'geaendert':sum(set(K[f]['plan'])!=set(H[f]['plan']) for f in F),'mass1':differenz(a(K,'im_plan'),a(K,'einzel'),a(H,'im_plan'),a(H,'einzel'),gr),
       'passt_gut':differenz(gk,bk,gh,bh,gr),'stummer_impuls':si(K)-si(H),'vielfalt':len({k for f in F for k in K[f]['plan']})-len({k for f in F for k in H[f]['plan']}),'ohne_urteil':miss}
    out[p.split('/')[-1]]=r; print(p.split('/')[-1],r)
