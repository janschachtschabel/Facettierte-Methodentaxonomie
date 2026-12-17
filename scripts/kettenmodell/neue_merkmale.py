# Kettenfix 2026-12-17, Abschnitt 3.8: Kandidaten für neue Anfrageparameter (aus den Lückenfällen abgeleitet) als Werte für eine erklärbare Kettenwahl.
import json,collections,warnings,numpy as np,sys
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
G={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/ketten-gold.jsonl'))}
M={d['fall']:d for d in map(json.loads,open('/tmp/km2.jsonl'))}
LZ={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/llm/zielart-handlung-haiku.jsonl'))}
LN={d['fall']:d for d in map(json.loads,open(sys.argv[1] if len(sys.argv)>1 else 'evaluation/kettenfix/llm/neue-merkmale-haiku.jsonl'))}
NEU=['ausgangspunkt','arbeitsgegenstand','hauptarbeitsform','produkt','funktion','organisation']
F=[f for f in sorted(G) if f in M and not G[f]['passt_keine']]
df=collections.Counter(m for f in F for m in M[f]['merkmale'])
Y=np.array([G[f]['beste'] for f in F]); acc=[{G[f]['beste'],*G[f]['auch_gut']} for f in F]
def X(mode,basis=True,nur=None):
  out=[]
  for f in F:
    d={m:1 for m in M[f]['merkmale'] if not m.startswith('w:') or df[m]>=5} if basis else {}
    l=LZ.get(f,{})
    if 'A' in mode:
      if l.get('zielart'): d['zielart='+l['zielart']]=1
      for x in (l.get('handlung') or [])[:2]: d['handlung='+x]=1
    if 'N' in mode:
      for k in (nur or NEU):
        v=LN.get(f,{}).get(k)
        if v: d[f'{k}={v}']=1
    out.append(d)
  return out
idx=np.arange(len(F)); tr0=idx[[f[0] in 'wq' for f in F]]; te0=idx[[f[0] in 'pf' for f in F]]
def ev(Xs,mk):
  r=[]
  for s in [7,11,13]:
    p=np.empty(len(F),dtype=object)
    for tr,te in KFold(5,shuffle=True,random_state=s).split(idx):
      dv=DictVectorizer(); m=mk().fit(dv.fit_transform([Xs[i] for i in tr]),Y[tr]); p[te]=m.predict(dv.transform([Xs[i] for i in te]))
    r.append(np.mean([a in b for a,b in zip(p,acc)]))
  dv=DictVectorizer(); m=mk().fit(dv.fit_transform([Xs[i] for i in tr0]),Y[tr0]); ph=m.predict(dv.transform([Xs[i] for i in te0]))
  return np.mean(r), np.mean([a in acc[i] for a,i in zip(ph,te0)])
LR=lambda: LogisticRegression(C=1,max_iter=5000)
for name,Xs in [('Basis',X('')),('A',X('A')),('N',X('N')),('A+N',X('A+N')),('A+N ohne Wörter/Leser',X('AN',basis=False))]:
  print(f'{name:24s} LR CV %.1f%%  Holdout %.1f%%'%tuple(100*x for x in ev(Xs,LR)),flush=True)
for k in NEU:
  print(f'A + {k:18s} CV %.1f%% Holdout %.1f%%'%tuple(100*x for x in ev(X('AN',nur=[k]),LR)))
for d in [4,6,8,10]:
  print(f'Entscheidungsbaum Tiefe {d} (nur A+N): CV %.1f%% Holdout %.1f%%'%tuple(100*x for x in ev(X('AN',basis=False),lambda: DecisionTreeClassifier(max_depth=d,min_samples_leaf=3,random_state=0))))
