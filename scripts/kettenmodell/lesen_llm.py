# Kettenfix 2026-12-17, Abschnitt 3.6: Zielart und Lernhandlung von einem kleinen Sprachmodell gelesen (evaluation/kettenfix/llm/zielart-handlung-haiku.jsonl): Lesegenauigkeit gegen Parameter-Gold und Wirkung im Kettenmodell.
import json,glob,collections,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
L={}
for f in sorted(['evaluation/kettenfix/llm/zielart-handlung-haiku.jsonl']):
  for l in open(f):
    l=l.strip()
    if l: d=json.loads(l); L[d['fall']]=d
print('gelesen',len(L))
G={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/ketten-gold.jsonl'))}
PG={d['fall']:d['p'] for d in map(json.loads,open('evaluation/kettenfix/parameter-gold.jsonl'))}
M={d['fall']:d for d in map(json.loads,open('/tmp/km2.jsonl'))}
# Lesegenauigkeit
z=[(L[f].get('zielart'),PG[f]['zielart'][0]) for f in L if f in PG and 'zielart' in PG[f]]
print('zielart richtig',f'{np.mean([a==b for a,b in z]):.1%}',len(z))
h=[(set(L[f].get('handlung') or []),set(PG[f]['handlung'][0])) for f in L if f in PG and 'handlung' in PG[f]]
print('handlung Schnitt',f'{np.mean([bool(a&b) for a,b in h]):.1%}','erste gleich',f'{np.mean([ (L[f].get("handlung") or [None])[0]==PG[f]["handlung"][0][0] for f in L if f in PG and "handlung" in PG[f]]):.1%}')
F=[f for f in sorted(G) if f in M and not G[f]['passt_keine']]
df=collections.Counter(m for f in F for m in M[f]['merkmale'])
Y=np.array([G[f]['beste'] for f in F]); acc=[{G[f]['beste'],*G[f]['auch_gut']} for f in F]
def X(mode):
  out=[]
  for f in F:
    d={m:1 for m in M[f]['merkmale'] if not m.startswith('w:') or df[m]>=5}
    l=L.get(f,{})
    if 'z' in mode and l.get('zielart'): d['llm:zielart='+l['zielart']]=1
    if 'h' in mode:
      for x in (l.get('handlung') or [])[:2]: d['llm:handlung='+x]=1
    if 'g' in mode:
      for k in ['zielart','handlung']:
        p=PG.get(f,{}).get(k)
        if p:
          for v in (p[0] if isinstance(p[0],list) else [p[0]]): d[f'gold:{k}={v}']=1
    out.append(d)
  return out
idx=np.arange(len(F))
def run(Xs,tr,te):
  dv=DictVectorizer(); m=LogisticRegression(C=1,max_iter=5000).fit(dv.fit_transform([Xs[i] for i in tr]),Y[tr]); return m.predict(dv.transform([Xs[i] for i in te]))
for mode in ['','z','h','zh','g']:
  Xs=X(mode); r=[]
  for s in [7,11,13]:
    p=np.empty(len(F),dtype=object)
    for tr,te in KFold(5,shuffle=True,random_state=s).split(idx): p[te]=run(Xs,tr,te)
    r.append(np.mean([a in b for a,b in zip(p,acc)]))
  tr=idx[[f[0] in 'wq' for f in F]]; te=idx[[f[0] in 'pf' for f in F]]
  ho=np.mean([a in acc[i] for a,i in zip(run(Xs,tr,te),te)])
  print(f'{mode or "basis":5s} CV {np.mean(r):.1%} {[f"{x:.1%}" for x in r]} Holdout p+f {ho:.1%}')
