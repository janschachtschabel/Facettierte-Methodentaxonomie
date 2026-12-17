# Prüft, ob E5-Textvektoren (Wiedergabe evaluation/wlo-real/e5-aufnahme.json.gz) die Kettenwahl über die Lesermerkmale hinaus verbessern.
# Aufruf: python3 scripts/kettenmodell/e5_merkmal_test.py (braucht /tmp/pl-*.jsonl aus plaene.mts und Merkmale aus merkmale.mts)
import gzip,json,base64,numpy as np,collections,warnings
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
from scipy.sparse import hstack,csr_matrix
d=json.load(gzip.open('evaluation/wlo-real/e5-aufnahme.json.gz','rt'))['vektoren']
pl={p['fall']:p for p in map(json.loads,open('/tmp/pl-E0.jsonl'))}
G={g['fall']:g for g in map(json.loads,open('evaluation/kettenfix/ketten-gold.jsonl'))}
M={m['fall']:m for m in map(json.loads,open('/tmp/km2.jsonl'))}
def vec(t):
    for k in ('query: '+t,t,'passage: '+t):
        if k in d: return np.frombuffer(base64.b64decode(d[k]),dtype=np.float32)
F=[f for f in sorted(G) if f in pl and f in M and not G[f]['passt_keine'] and vec(pl[f]['text']) is not None]
print(len(F))
V=np.array([vec(pl[f]['text']) for f in F]); V/=np.linalg.norm(V,axis=1,keepdims=True)
Y=np.array([G[f]['beste'] for f in F]); acc=[{G[f]['beste'],*G[f]['auch_gut']} for f in F]
regel=[M[f]['kette'] for f in F]
X=[{m:1 for m in M[f]['merkmale']} for f in F]
rate=lambda p: np.mean([a in s for a,s in zip(p,acc)])
print('Regel',rate(regel))
for name,mode in [('merkmale',0),('e5',1),('beide',2)]:
  for C in [0.5,2]:
    pred=np.empty(len(F),dtype=object)
    for tr,te in KFold(5,shuffle=True,random_state=7).split(F):
        dv=DictVectorizer(); A=dv.fit_transform([X[i] for i in tr]); B=dv.transform([X[i] for i in te])
        if mode==1: A,B=csr_matrix(V[tr]*3),csr_matrix(V[te]*3)
        if mode==2: A,B=hstack([A,csr_matrix(V[tr]*3)]).tocsr(),hstack([B,csr_matrix(V[te]*3)]).tocsr()
        m=LogisticRegression(C=C,max_iter=4000).fit(A,Y[tr]); pred[te]=m.predict(B)
    print(name,C,round(rate(pred),3))
