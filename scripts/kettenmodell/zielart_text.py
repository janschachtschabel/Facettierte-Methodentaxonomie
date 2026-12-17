# Kettenfix 2026-12-17, Abschnitt 3.5: Wie gut lässt sich die Zielart des Parameter-Golds aus dem Text lernen (TF-IDF + LR, 5-fach-CV)?
import json,numpy as np,warnings,collections
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import KFold, cross_val_predict
from scipy.sparse import hstack
PG={d['fall']:d['p'] for d in map(json.loads,open('evaluation/kettenfix/parameter-gold.jsonl'))}
T={d['fall']:d['text'] for d in map(json.loads,open('/tmp/pl-E0.jsonl'))}
K={d['fall']:d for d in map(json.loads,open('/tmp/km2.jsonl'))}
F=[f for f in sorted(PG) if f in T and 'zielart' in PG[f]]
y=np.array([PG[f]['zielart'][0] for f in F])
print(len(F), collections.Counter(y).most_common())
txt=[T[f] for f in F]
kv=KFold(5,shuffle=True,random_state=7)
for name,vec in [('wort12',TfidfVectorizer(ngram_range=(1,2),min_df=2,sublinear_tf=True)),('char35',TfidfVectorizer(analyzer='char_wb',ngram_range=(3,5),min_df=2,sublinear_tf=True))]:
  for C in [1,4,16]:
    acc=[]
    pred=np.empty(len(F),dtype=object)
    for tr,te in kv.split(F):
      v=vec.fit([txt[i] for i in tr]); m=LogisticRegression(C=C,max_iter=3000).fit(v.transform([txt[i] for i in tr]),y[tr])
      pred[te]=m.predict(v.transform([txt[i] for i in te]))
    print(name,C,f'{np.mean(pred==y):.1%}')
# leser baseline
lz=np.array([K[f]['gelesen'].get('zielart') if f in K else None for f in F])
print('leser wo gelesen', np.mean([a==b for a,b in zip(lz,y) if a]), 'abdeckung', np.mean([a is not None for a in lz]))
print('mehrheit', np.mean(y=='konzepte'))
