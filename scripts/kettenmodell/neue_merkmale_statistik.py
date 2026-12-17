# Kettenfix 2026-12-17, Abschnitt 3.9: Lesbarkeit (Kappa), Überschneidung (Cramérs V), McNemar/Bootstrap, Stabilität je Satz, Lernkurve der neuen Anfrageparameter. Eingabe /tmp/km2.jsonl (merkmale.mts).
import json,collections,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.metrics import cohen_kappa_score
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
from scipy.stats import chi2_contingency, binomtest
H={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/llm/neue-merkmale-haiku.jsonl'))}
FB={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/llm/neue-merkmale-fable-200.jsonl'))}
NEU=['ausgangspunkt','arbeitsgegenstand','hauptarbeitsform','produkt','funktion','organisation']
print('## 1 Lesbarkeit (Haiku gegen Fable, n=%d)'%len(FB))
for k in NEU:
  a=[H[f].get(k) for f in FB]; b=[FB[f].get(k) for f in FB]
  print(f'{k:18s} Übereinstimmung {np.mean([x==y for x,y in zip(a,b)]):.0%}  Kappa {cohen_kappa_score(a,b):.2f}')
LZ={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/llm/zielart-handlung-haiku.jsonl'))}
PG={d['fall']:d['p'] for d in map(json.loads,open('evaluation/kettenfix/parameter-gold.jsonl'))}
# Vergleich: Zielart Haiku vs Gold (Fable) auf denselben Fällen
a=[LZ[f].get('zielart') for f in FB if 'zielart' in PG.get(f,{})]; b=[PG[f]['zielart'][0] for f in FB if 'zielart' in PG.get(f,{})]
print(f'{"zielart (Vergleich)":18s} Übereinstimmung {np.mean([x==y for x,y in zip(a,b)]):.0%}  Kappa {cohen_kappa_score(a,b):.2f}')
print('\n## 2 Überschneidung mit vorhandenen Parametern (Cramérs V, Gold-Parameter, alle Fälle)')
def V(x,y):
  t=collections.Counter(zip(x,y)); r=sorted(set(x)); c=sorted(set(y))
  m=np.array([[t[(i,j)] for j in c] for i in r]); 
  if m.shape[0]<2 or m.shape[1]<2: return 0
  chi=chi2_contingency(m)[0]; n=m.sum(); return (chi/(n*(min(m.shape)-1)))**.5
ALT=['zielart','lernfunktion','interaktion','ansatz','nachweis','liefert','weltbezug','engagement','anleitung','raumzeit']
def first(v):
  v=v[0]; return str(v[0] if isinstance(v,list) and v else v)
for k in NEU:
  out=[]
  for p in ALT:
    fs=[f for f in H if p in PG.get(f,{})]
    if len(fs)<50: continue
    out.append((V([H[f][k] for f in fs],[first(PG[f][p]) for f in fs]),p,len(fs)))
  print(k, ', '.join(f'{p} {v:.2f} (n={n})' for v,p,n in sorted(out,reverse=True)[:4]))
print('\n## 3 Signifikanz und Stabilität')
G={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/ketten-gold.jsonl'))}
M={d['fall']:d for d in map(json.loads,open('/tmp/km2.jsonl'))}
F=[f for f in sorted(G) if f in M and not G[f]['passt_keine']]
Y=np.array([G[f]['beste'] for f in F]); acc=[{G[f]['beste'],*G[f]['auch_gut']} for f in F]
df=collections.Counter(m for f in F for m in M[f]['merkmale'])
def X(mode):
  out=[]
  for f in F:
    d={m:1 for m in M[f]['merkmale'] if not m.startswith('w:') or df[m]>=5} if 'W' in mode else {}
    l=LZ.get(f,{})
    if 'A' in mode:
      if l.get('zielart'): d['zielart='+l['zielart']]=1
      for x in (l.get('handlung') or [])[:2]: d['handlung='+x]=1
    if 'N' in mode:
      for k in NEU:
        if H.get(f,{}).get(k): d[f'{k}={H[f][k]}']=1
    out.append(d)
  return out
def oof(Xs,seed=7):
  p=np.empty(len(F),dtype=object)
  for tr,te in KFold(5,shuffle=True,random_state=seed).split(F):
    dv=DictVectorizer(); m=LogisticRegression(C=1,max_iter=5000).fit(dv.fit_transform([Xs[i] for i in tr]),Y[tr]); p[te]=m.predict(dv.transform([Xs[i] for i in te]))
  return np.array([a in b for a,b in zip(p,acc)])
ok={n:oof(X(m)) for n,m in [('main','W'),('A','A'),('A+N','AN')]}
for a,b in [('main','A+N'),('A','A+N')]:
  n01=int(((~ok[a])&ok[b]).sum()); n10=int((ok[a]&~ok[b]).sum())
  p=binomtest(n01,n01+n10).pvalue
  rng=np.random.default_rng(0); d=ok[b].astype(int)-ok[a].astype(int)
  bs=[d[rng.integers(0,len(d),len(d))].mean() for _ in range(2000)]
  print(f'{b} gegen {a}: {ok[a].mean():.1%} → {ok[b].mean():.1%}, McNemar {n01}:{n10} p={p:.1e}, 95-%-KI Gewinn {np.percentile(bs,2.5)*100:.1f} bis {np.percentile(bs,97.5)*100:.1f} Punkte')
for s in 'qwpf':
  ix=[i for i,f in enumerate(F) if f[0]==s]
  print(f'Satz {s} (n={len(ix)}): ' + ', '.join(f'{n} {ok[n][ix].mean():.1%}' for n in ok))
print('\n## 4 Reichen die Szenarien? Lernkurve (A+N, Holdout p+f, Training auf Anteil von q+w)')
Xs=X('AN'); idx=np.arange(len(F)); tr0=idx[[f[0] in 'wq' for f in F]]; te0=idx[[f[0] in 'pf' for f in F]]
rng=np.random.default_rng(1)
for frac in [0.25,0.5,0.75,1.0]:
  r=[]
  for rep in range(5 if frac<1 else 1):
    tr=rng.choice(tr0,int(len(tr0)*frac),replace=False)
    dv=DictVectorizer(); m=LogisticRegression(C=1,max_iter=5000).fit(dv.fit_transform([Xs[i] for i in tr]),Y[tr])
    ph=m.predict(dv.transform([Xs[i] for i in te0])); r.append(np.mean([a in acc[i] for a,i in zip(ph,te0)]))
  print(f'{int(len(tr0)*frac):4d} Trainingsfälle: {np.mean(r):.1%}')
print('\nSeltene Werte (Haiku, alle 770):')
for k in NEU:
  c=collections.Counter(H[f][k] for f in H)
  print(k, dict(c.most_common()))
cg=collections.Counter(G[f]['beste'] for f in F); print('Gold-Ketten mit < 10 Fällen:', {k:v for k,v in cg.items() if v<10})
