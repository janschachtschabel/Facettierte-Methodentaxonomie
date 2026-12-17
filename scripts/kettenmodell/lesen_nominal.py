# Kettenfix 2026-12-17, Abschnitt 3.5: Lernhandlung zusätzlich aus Nominalformen (Vergleich, Analyse, Beurteilung, Untersuchung, Lektüre) lesen, wo der Leser nichts findet; Wirkung aufs Kettenmodell.
import json,re,collections,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
G={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/ketten-gold.jsonl'))}
PG={d['fall']:d['p'] for d in map(json.loads,open('evaluation/kettenfix/parameter-gold.jsonl'))}
M={d['fall']:d for d in map(json.loads,open('/tmp/km2.jsonl'))}
T={d['fall']:d['text'] for d in map(json.loads,open('/tmp/pl-E0.jsonl'))}
def fold(s): return s.lower().replace('ä','a').replace('ö','o').replace('ü','u').replace('ß','ss')
P=[('act.compare',r'\bvergleich\b|\w+vergleich\w*|gegenuberstell\w*|gemeinsamkeiten\s+und\s+unterschied\w*'),
   ('act.analyse',r'\w*analyse\b|\w*analysen\b|interpretation\w*'),
   ('act.judge',r'beurteilung\w*|stellungnahme\w*|\burteil(?:en|sbildung)?\b'),
   ('act.investigate',r'untersuchung\w*|versuch\w*\s+(?:\w+\s+){0,3}durchfuhr\w*'),
   ('act.read',r'lekture\w*')]
F=[f for f in sorted(G) if f in M and f in T and not G[f]['passt_keine']]
df=collections.Counter(m for f in F for m in M[f]['merkmale'])
Y=np.array([G[f]['beste'] for f in F]); acc=[{G[f]['beste'],*G[f]['auch_gut']} for f in F]
def feats(mode):
  out=[];hit=tp=0
  for f in F:
    d={m:1 for m in M[f]['merkmale'] if not m.startswith('w:') or df[m]>=5}
    has=any(m.startswith('handlung=') for m in d)
    if mode and not has:
      t=fold(T[f]); found=sorted([(m.start(),h) for h,p in P for m in [re.search(p,t)] if m])[:2]
      for _,h in found:
        d['handlung='+h]=1; hit+=1; tp+= h in (PG.get(f,{}).get('handlung',[[]])[0] or [])
    out.append(d)
  if mode: print('neu gelesen',hit,'davon gold',tp)
  return out
idx=np.arange(len(F))
def run(X,tr,te):
  dv=DictVectorizer(); m=LogisticRegression(C=1,max_iter=5000).fit(dv.fit_transform([X[i] for i in tr]),Y[tr]); return m.predict(dv.transform([X[i] for i in te]))
for mode in [0,1]:
  X=feats(mode); res=[]
  for seed in [7,11,13]:
    pred=np.empty(len(F),dtype=object)
    for tr,te in KFold(5,shuffle=True,random_state=seed).split(idx): pred[te]=run(X,tr,te)
    res.append(np.mean([p in s for p,s in zip(pred,acc)]))
  tr=idx[[f[0] in 'wq' for f in F]]; te=idx[[f[0] in 'pf' for f in F]]
  ho=np.mean([p in acc[i] for p,i in zip(run(X,tr,te),te)])
  print(mode, 'CV', [f'{r:.1%}' for r in res], 'holdout', f'{ho:.1%}')
