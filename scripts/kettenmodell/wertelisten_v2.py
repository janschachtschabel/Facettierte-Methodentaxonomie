# Kettenfix 2026-12-17, Abschnitt 3.10: Wertelisten Fassung 1 gegen Fassung 2 (geschärfte Definitionen, neues Merkmal vorlauf,
# organisation nur Sozialform in der Stunde). Lesbarkeit (Kappa Haiku gegen Fable, 200 Fälle), Wertemodell auf echten Fällen
# (Holdout p+f, Training q+w), auf den Zusatzfällen (Training nur echte Fälle) und mit Zusatzfällen im Training.
import json,collections,warnings,re,numpy as np
warnings.filterwarnings('ignore')
from sklearn.metrics import cohen_kappa_score
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
from scipy.stats import binomtest
L=lambda p:{d['fall']:d for d in map(json.loads,open(p))}
E='evaluation/kettenfix/'
G={**L(E+'ketten-gold.jsonl'),**L(E+'synth/ketten-gold.jsonl')}
LZ={**L(E+'llm/zielart-handlung-haiku.jsonl'),**L(E+'synth/zielart-handlung-haiku.jsonl')}
V1={**L(E+'llm/neue-merkmale-haiku.jsonl'),**L(E+'synth/neue-merkmale-haiku.jsonl')}; V2=L(E+'llm/neue-merkmale-v2-haiku.jsonl')
F1=L(E+'llm/neue-merkmale-fable-200.jsonl'); F2=L(E+'llm/neue-merkmale-v2-fable-200.jsonl')
K1=['ausgangspunkt','arbeitsgegenstand','hauptarbeitsform','produkt','funktion','organisation']; K2=K1+['vorlauf']
print('## Lesbarkeit (Kappa Haiku gegen Fable, gleiche 200 Fälle): Fassung 1 | Fassung 2')
for k in K2:
  r=[]
  for H,F in [(V1,F1),(V2,F2)]:
    if k in next(iter(F.values())): a=[H[f][k] for f in F]; b=[F[f][k] for f in F]; r.append(f'{cohen_kappa_score(a,b):.2f} ({np.mean([x==y for x,y in zip(a,b)]):.0%})')
    else: r.append('–')
  print(f'{k:18s} '+' | '.join(r))
def acc(f): return {G[f]['beste'],*G[f]['auch_gut']}
def x(f,V,K):
  d={}; l=LZ.get(f,{})
  if l.get('zielart'): d['zielart='+l['zielart']]=1
  for h in (l.get('handlung') or [])[:2]: d['handlung='+h]=1
  for k in K:
    if V.get(f,{}).get(k): d[f'{k}={V[f][k]}']=1
  return d
def fit(F,V,K,C=1):
  dv=DictVectorizer(); m=LogisticRegression(C=C,max_iter=5000).fit(dv.fit_transform([x(f,V,K) for f in F]),[G[f]['beste'] for f in F]); return lambda Fs:m.predict(dv.transform([x(f,V,K) for f in Fs]))
REAL=[f for f in sorted(G) if f[0] in 'qwpf' and not G[f]['passt_keine']]; S=sorted(f for f in G if f[0]=='s')
tr=[f for f in REAL if f[0] in 'qw']; te=[f for f in REAL if f[0] in 'pf']
def ok(p,Fs): return np.array([a in acc(f) for a,f in zip(p,Fs)])
print('\n## Kettenwahl aus Werten (Zielart/Handlung + Merkmale)')
res={}
for n,V,K in [('Fassung 1',V1,K1),('Fassung 2',V2,K1),('Fassung 2 + vorlauf',V2,K2)]:
  a=ok(fit(tr,V,K)(te),te); b=ok(fit(REAL,V,K)(S),S); c=ok(fit(tr+S,V,K)(te),te)
  cv=[]
  for seed in (1,2,3):
    o=np.zeros(len(REAL),bool)
    for i,j in KFold(5,shuffle=True,random_state=seed).split(REAL):
      o[j]=ok(fit([REAL[k] for k in i]+S,V,K)([REAL[k] for k in j]),[REAL[k] for k in j])
    cv.append(o.mean())
  res[n]=a
  print(f'{n:22s} Holdout p+f {a.mean():.1%} | Zusatzfälle {b.mean():.1%} | Holdout mit Zusatzfällen im Training {c.mean():.1%} | KV echte Fälle (+Zusatz) {np.mean(cv):.1%}')
a,b=res['Fassung 1'],res['Fassung 2 + vorlauf']; n01=int((~a&b).sum()); n10=int((a&~b).sum())
print(f'McNemar Fassung 2+vorlauf gegen 1 (Holdout): {n01}:{n10}, p={binomtest(n01,n01+n10).pvalue:.2f}')
print('\n## vorlauf-Belegung:', dict(collections.Counter(V2[f]['vorlauf'] for f in V2)), '| bei Gold flipped-qa:', dict(collections.Counter(V2[f]['vorlauf'] for f in G if G[f]['beste']=='flipped-qa')))
print('organisation Fassung 2:', dict(collections.Counter(V2[f]['organisation'] for f in V2)))
print('\n## Ablation (Fassung 2 + vorlauf, KV echte Fälle mit Zusatzfällen im Training, 3 Seeds): Verlust je weggelassenem Merkmal')
def cvk(K,za=True,ha=True):
  global LZ
  keep=LZ
  if not (za and ha):
    LZ={f:{**({'zielart':d.get('zielart')} if za else {}),**({'handlung':d.get('handlung')} if ha else {})} for f,d in keep.items()}
  r=[]
  for seed in (1,2,3):
    o=np.zeros(len(REAL),bool)
    for i,j in KFold(5,shuffle=True,random_state=seed).split(REAL):
      o[j]=ok(fit([REAL[k] for k in i]+S,V2,K)([REAL[k] for k in j]),[REAL[k] for k in j])
    r.append(o.mean())
  LZ=keep; return np.mean(r)
voll=cvk(K2); print(f'alle: {voll:.1%}')
print(f'ohne zielart: {voll-cvk(K2,za=False):+.1%}'); print(f'ohne handlung: {voll-cvk(K2,ha=False):+.1%}')
for k in K2: print(f'ohne {k}: {voll-cvk([x for x in K2 if x!=k]):+.1%}')
print('\n## Robustheit: je Prüffall ein gelesener Wert zufällig falsch (Holdout p+f, Training q+w + Zusatzfälle, 5 Wiederholungen)')
werte={k:sorted({V2[f][k] for f in V2}) for k in K2}; werte['zielart']=sorted({d['zielart'] for d in LZ.values() if d.get('zielart')})
def stoer(Fs,K,rng):
  global LZ,V2
  a,b=LZ,V2; LZ=dict(LZ); V2=dict(V2)
  for f in Fs:
    k=rng.choice((['zielart'] if True else [])+K)
    if k=='zielart': LZ[f]={**LZ[f],'zielart':rng.choice([w for w in werte[k] if w!=LZ[f].get('zielart')])}
    else: V2[f]={**V2[f],k:rng.choice([w for w in werte[k] if w!=V2[f][k]])}
  return a,b
for n,K in [('nur Zielart/Handlung',[]),('+ sieben Merkmale',K2)]:
  m=fit(tr+S,V2,K); sauber=ok(m(te),te).mean(); r=[]
  for rep in range(5):
    a,b=stoer(te,K,np.random.default_rng(rep)); r.append(ok(m(te),te).mean()); LZ,V2=a,b
  print(f'{n:24s} sauber {sauber:.1%}, mit einem Fehlwert {np.mean(r):.1%} (Verlust {sauber-np.mean(r):.1%})')
print('Gleicher Fehler für beide: Zielart falsch gelesen')
for n,K in [('nur Zielart/Handlung',[]),('+ sieben Merkmale',K2)]:
  m=fit(tr+S,V2,K); r=[]
  for rep in range(5):
    a,b=stoer(te,[],np.random.default_rng(rep)); r.append(ok(m(te),te).mean()); LZ,V2=a,b
  print(f'{n:24s} mit falscher Zielart {np.mean(r):.1%}')
