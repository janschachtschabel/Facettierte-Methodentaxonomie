# Kettenfix 2026-12-17, Abschnitt 3.5: aus dem Parameter-Gold gelernter Textleser für Zielart und Lernhandlung, gestapelt (innere CV) als Merkmal im Kettenmodell. Eingaben: /tmp/km2.jsonl (merkmale.mts) und Pläne mit Text (plaene.mts).
import json,collections,warnings,numpy as np,sys
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import KFold
G={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/ketten-gold.jsonl'))}
PG={d['fall']:d['p'] for d in map(json.loads,open('evaluation/kettenfix/parameter-gold.jsonl'))}
M={d['fall']:d for d in map(json.loads,open('/tmp/km2.jsonl'))}
T={d['fall']:d['text'] for d in map(json.loads,open('/tmp/pl-E0.jsonl'))}
F=[f for f in sorted(G) if f in M and f in T and not G[f]['passt_keine']]
df=collections.Counter(m for f in F for m in M[f]['merkmale'])
base=[{m:1 for m in M[f]['merkmale'] if not m.startswith('w:') or df[m]>=5} for f in F]
Y=np.array([G[f]['beste'] for f in F]); acc=[{G[f]['beste'],*G[f]['auch_gut']} for f in F]
txt=np.array([T[f] for f in F],dtype=object)
za=np.array([PG.get(f,{}).get('zielart',[None])[0] or '-' for f in F])
HL=[h for h,_ in collections.Counter(h for f in F for h in (PG.get(f,{}).get('handlung',[[]])[0] or [])).most_common(20)]
hy={h:np.array([h in (PG.get(f,{}).get('handlung',[[]])[0] or []) for f in F]) for h in HL}
def lese_modelle(tr):
    v=TfidfVectorizer(ngram_range=(1,2),min_df=2,sublinear_tf=True).fit(txt[tr])
    X=v.transform(txt[tr]); mz=LogisticRegression(C=16,max_iter=3000).fit(X,za[tr])
    mh={h:LogisticRegression(C=8,max_iter=3000).fit(X,hy[h][tr]) for h in HL if hy[h][tr].any()}
    def pred(te):
        Xt=v.transform(txt[te]); pz=mz.predict_proba(Xt)
        out=[]
        for i in range(len(te)):
            d={f'lz={c}':pz[i,j] for j,c in enumerate(mz.classes_)}
            for h,m in mh.items(): d[f'lh={h}']=m.predict_proba(Xt[i])[0,1]
            out.append(d)
        return out
    return pred
def gelesen_feat(idx_tr, idx_te, modus):
    if modus=='aus': return {},{}
    # innere OOF für Trainingszeilen
    ftr={}
    for a,b in KFold(5,shuffle=True,random_state=3).split(idx_tr):
        p=lese_modelle(idx_tr[a])(idx_tr[b])
        for i,d in zip(idx_tr[b],p): ftr[i]=d
    p=lese_modelle(idx_tr)(idx_te); fte=dict(zip(idx_te,p))
    return ftr,fte
def filt(d,modus):
    if modus=='z': return {k:v for k,v in d.items() if k.startswith('lz=')}
    if modus=='h': return {k:v for k,v in d.items() if k.startswith('lh=')}
    return d
def lauf(tr,te,modus,w=1.0):
    ftr,fte=gelesen_feat(tr,te,'aus' if modus=='aus' else 'an')
    Xtr=[{**base[i],**{k:v*w for k,v in filt(ftr.get(i,{}),modus).items()}} for i in tr]
    Xte=[{**base[i],**{k:v*w for k,v in filt(fte.get(i,{}),modus).items()}} for i in te]
    dv=DictVectorizer(); m=LogisticRegression(C=1,max_iter=5000).fit(dv.fit_transform(Xtr),Y[tr])
    return m.predict(dv.transform(Xte))
idx=np.arange(len(F))
for modus in ['aus','z','h','zh']:
  for w in ([1.0] if modus=='aus' else [1.0,3.0]):
    pred=np.empty(len(F),dtype=object)
    for tr,te in KFold(5,shuffle=True,random_state=7).split(idx): pred[te]=lauf(tr,te,modus,w)
    cvacc=np.mean([p in s for p,s in zip(pred,acc)])
    tr=idx[[f[0] in 'wq' for f in F]]; te=idx[[f[0] in 'pf' for f in F]]
    ph=lauf(tr,te,modus,w); ho=np.mean([p in acc[i] for p,i in zip(ph,te)])
    print(f'{modus:3s} w={w}: CV {cvacc:.1%}  Holdout p+f {ho:.1%}',flush=True)
