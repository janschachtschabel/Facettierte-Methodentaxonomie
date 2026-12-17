import json,collections,warnings,numpy as np,sys,os
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'
G={d['fall']:d for d in map(json.loads,open(R+'evaluation/kettenfix/ketten-gold.jsonl'))}
PG={d['fall']:d['p'] for d in map(json.loads,open(R+'evaluation/kettenfix/parameter-gold.jsonl'))}
M={d['fall']:d for d in map(json.loads,open(sys.argv[1] if len(sys.argv)>1 else '/tmp/km2.jsonl'))}
F=[f for f in sorted(G) if f in M and not G[f]['passt_keine']]
df=collections.Counter(m for f in F for m in M[f]['merkmale'])
base=[{m:1 for m in M[f]['merkmale'] if not m.startswith('w:') or df[m]>=5} for f in F]
Y=np.array([G[f]['beste'] for f in F]); acc=[{G[f]['beste'],*G[f]['auch_gut']} for f in F]
regel=[M[f]['kette'] for f in F]
def gw(f,k):
    p=PG.get(f,{}).get(k)
    if not p: return []
    v=p[0]; return [str(x) for x in (v if isinstance(v,list) else [v])]
def cv(X):
    pred=np.empty(len(F),dtype=object)
    for tr,te in KFold(5,shuffle=True,random_state=7).split(F):
        dv=DictVectorizer(); m=LogisticRegression(C=1,max_iter=5000).fit(dv.fit_transform([X[i] for i in tr]),Y[tr])
        pred[te]=m.predict(dv.transform([X[i] for i in te]))
    return np.mean([p in s for p,s in zip(pred,acc)])
b=cv(base); print(f'Basis (Modell frei, alle Fälle): {b:.1%}')
res=[]
for k in ['lernzielniveau','weltbezug','repraesentation','planungsprofil','gruppe','fachausstattungArt','raumBietet','nachweis','feedback','vorhanden','liefert','reichweite','zielart','handlung','lernfunktion','ansatz','interaktion','engagement']:
    X=[{**x,**{f'gold:{k}={v}':1 for v in gw(f,k)}} for x,f in zip(base,F)]
    res.append((cv(X)-b,k))
for d,k in sorted(res,reverse=True): print(f'{k:20s} {d*100:+.1f}')
U=['lernzielniveau','weltbezug','repraesentation','planungsprofil','gruppe','fachausstattungArt','raumBietet','nachweis','feedback','vorhanden','liefert','reichweite']
X=[{**x,**{f'gold:{k}={v}':1 for k in U for v in gw(f,k)}} for x,f in zip(base,F)]
print('alle ungelesenen zusammen', f'{(cv(X)-b)*100:+.1f}')
X=[{**x,**{f'gold:{k}={v}':1 for k in ['zielart','handlung'] for v in gw(f,k)}} for x,f in zip(base,F)]
print('zielart+handlung', f'{(cv(X)-b)*100:+.1f}')
