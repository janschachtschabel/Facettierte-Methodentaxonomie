# Kettenfix 2026-12-17, Abschnitt 3.7: drei LLM-Varianten der Kettenwahl (A Zielart+Handlung lesen, B alle Parameter lesen, C Kette direkt wählen) und Kombinationen als Merkmale im Kettenmodell. Eingabe /tmp/km2.jsonl aus merkmale.mts.
import json,glob,collections,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
def lade(pfad):
  D={}
  for f in sorted(glob.glob(pfad)):
    for l in open(f):
      l=l.strip()
      if l:
        try: d=json.loads(l); D[d['fall']]=d
        except Exception as e: print('kaputt',f,l[:80])
  return D
LK=lade('evaluation/kettenfix/llm/kette-haiku.jsonl')
LP=lade('evaluation/kettenfix/llm/parameter-haiku.jsonl')
LZ={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/llm/zielart-handlung-haiku.jsonl'))}
G={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/ketten-gold.jsonl'))}
M={d['fall']:d for d in map(json.loads,open('/tmp/km2.jsonl'))}
print(len(LK),len(LP))
F=[f for f in sorted(G) if f in M and not G[f]['passt_keine']]
acc=[{G[f]['beste'],*G[f]['auch_gut']} for f in F]; Y=np.array([G[f]['beste'] for f in F])
ho_idx=[i for i,f in enumerate(F) if f[0] in 'pf']
d1=[LK.get(f,{}).get('kette') in s for f,s in zip(F,acc)]
print(f"C direkt: alle {np.mean(d1):.1%}  p+f {np.mean([d1[i] for i in ho_idx]):.1%}  erste oder zweite {np.mean([bool({LK.get(f,{}).get('kette'),LK.get(f,{}).get('zweite')}&s) for f,s in zip(F,acc)]):.1%}")
df=collections.Counter(m for f in F for m in M[f]['merkmale'])
def vals(v):
  v=v[0] if isinstance(v,list) and len(v)==2 and v[1] in ('t','e') else v
  return [str(x) for x in (v if isinstance(v,list) else [v])]
def X(mode):
  out=[]
  for f in F:
    d={m:1 for m in M[f]['merkmale'] if not m.startswith('w:') or df[m]>=5}
    if 'A' in mode:
      l=LZ.get(f,{})
      if l.get('zielart'): d['A:zielart='+l['zielart']]=1
      for x in (l.get('handlung') or [])[:2]: d['A:handlung='+x]=1
    if 'B' in mode:
      for k,v in (LP.get(f,{}).get('p') or {}).items():
        if k in ('zeitMin','gruppe','maxVorbereitung','termine','lehrende'): continue
        for x in vals(v): d[f'B:{k}={x}']=1
    if 'C' in mode:
      k=LK.get(f,{})
      if k.get('kette'): d['C:kette='+k['kette']]=1
      if k.get('zweite'): d['C:zweite='+k['zweite']]=0.5
    if mode=='Conly':
      d={}; k=LK.get(f,{}); d['C:kette='+str(k.get('kette'))]=1
    out.append(d)
  return out
idx=np.arange(len(F))
def run(Xs,tr,te,C=1):
  dv=DictVectorizer(); m=LogisticRegression(C=C,max_iter=5000).fit(dv.fit_transform([Xs[i] for i in tr]),Y[tr]); return m.predict(dv.transform([Xs[i] for i in te]))
for mode in ['basis','A','B','C','AB','AC','BC','ABC']:
  Xs=X(mode); r=[]
  for s in [7,11,13]:
    p=np.empty(len(F),dtype=object)
    for tr,te in KFold(5,shuffle=True,random_state=s).split(idx): p[te]=run(Xs,tr,te)
    r.append(np.mean([a in b for a,b in zip(p,acc)]))
  tr=idx[[f[0] in 'wq' for f in F]]; te=idx[[f[0] in 'pf' for f in F]]
  ho=np.mean([a in acc[i] for a,i in zip(run(Xs,tr,te),te)])
  print(f'{mode:6s} CV {np.mean(r):.1%}  Holdout p+f {ho:.1%}',flush=True)
