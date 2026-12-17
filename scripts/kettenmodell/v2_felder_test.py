# Prüft die Kettenwahl aus ketten-fix-v2-sprint (kettenwahl.ts, 7 Felder): Ausgabe /tmp/v2-ketten-gold.jsonl (Lauf im v2-Worktree), hier als Merkmale im Kettenmodell.
import json,collections,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
G={d['fall']:d for d in map(json.loads,open('evaluation/kettenfix/ketten-gold.jsonl'))}
M={d['fall']:d for d in map(json.loads,open('/tmp/km2.jsonl'))}
V={d['fall']:d for d in map(json.loads,open('/tmp/v2-ketten-gold.jsonl'))}
F=[f for f in sorted(G) if f in M and f in V and not G[f]['passt_keine']]
df=collections.Counter(m for f in F for m in M[f]['merkmale'])
base=[{m:1 for m in M[f]['merkmale'] if not m.startswith('w:') or df[m]>=5} for f in F]
Y=np.array([G[f]['beste'] for f in F]); acc=[{G[f]['beste'],*G[f]['auch_gut']} for f in F]
FELDER=['zieleAlignment','fachlogik','didaktikKognition','lernende','sozialesLehrkraft','kontextRessourcen','topologieLaufzeit']
def v2f(f,welche):
    out={}
    for g in V[f]['gerankt'] or []:
        if 'punkte' in welche: out[f'v2p:{g["id"]}']=g['punkte']/5
        for fe in FELDER:
            if fe in welche: out[f'v2:{g["id"]}:{fe}']=g['felder'][fe]/3
    if 'top' in welche and V[f]['gerankt']: out['v2top='+V[f]['gerankt'][0]['id']]=1
    return out
def ev(X,idx_tr,idx_te):
    dv=DictVectorizer(); m=LogisticRegression(C=1,max_iter=5000).fit(dv.fit_transform([X[i] for i in idx_tr]),Y[idx_tr])
    return m.predict(dv.transform([X[i] for i in idx_te]))
def run(X):
    pred=np.empty(len(F),dtype=object)
    for tr,te in KFold(5,shuffle=True,random_state=7).split(F): pred[te]=ev(X,tr,te)
    cv=np.mean([p in s for p,s in zip(pred,acc)])
    tr=[i for i,f in enumerate(F) if f[0] in 'qw']; te=[i for i,f in enumerate(F) if f[0] in 'pf']
    p=ev(X,tr,te); ho=np.mean([p[j] in acc[i] for j,i in enumerate(te)])
    return cv,ho
print('Basis (freies Modell, heutige Merkmale): CV %.1f%%  Holdout p+f %.1f%%'%tuple(100*x for x in run(base)))
for name,w in [('+ v2 Gesamtpunkte je Kette',{'punkte'}),('+ v2-Top-Kette',{'top'}),('+ alle 7 Felder je Kette',set(FELDER))]+[(f'+ nur Feld {fe}',{fe}) for fe in FELDER]:
    X=[{**b,**v2f(f,w)} for b,f in zip(base,F)]
    print(name+': CV %.1f%%  Holdout p+f %.1f%%'%tuple(100*x for x in run(X)))
