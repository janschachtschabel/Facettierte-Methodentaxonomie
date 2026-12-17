"""Kreuzvalidierte (out-of-fold) Lesungen der Trainingsfälle und Testlesungen aus Satzvektoren (Bericht 3.13).

    python3 scripts/kettenfix/kopf_oof.py <vektoren.npz> <ausgabe.jsonl> [schwelle]
"""
import json,sys,numpy as np,warnings
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV, StratifiedKFold, cross_val_predict
npz,aus,schwelle=sys.argv[1],sys.argv[2],float(sys.argv[3]) if len(sys.argv)>3 else 0
z=np.load(npz,allow_pickle=True); idx={f:i for i,f in enumerate(z['faelle'])}; E=z['E'].astype(np.float32)
D=[json.loads(l) for l in open('evaluation/kettenfix/setfit/daten.jsonl')]
tr=[d for d in D if d['split']=='train']; te=[d for d in D if d['split']=='test']
NAME={'stundenprodukt':'produkt','stundenfunktion':'funktion','sozialform':'organisation'}
ZIELE=["ausgangspunkt","arbeitsgegenstand","hauptarbeitsform","stundenprodukt","stundenfunktion","sozialform","vorlauf","zielart","handlung"]
out={d['fall']:{'fall':d['fall']} for d in tr+te}
for zl in ZIELE:
  t=[d for d in tr if d['labels'].get(zl)]
  X=E[[idx[d['fall']] for d in t]]; y=np.array([d['labels'][zl] for d in t])
  # seltene Klassen (<3) für die Faltung zusammenfassen nicht nötig: StratifiedKFold warnt nur
  cv=StratifiedKFold(5,shuffle=True,random_state=42)
  g=GridSearchCV(LogisticRegression(max_iter=3000),{'C':[0.5,2,8,32]},cv=cv,scoring='f1_macro').fit(X,y)
  C=g.best_params_['C']
  P=cross_val_predict(LogisticRegression(C=C,max_iter=3000),X,y,cv=cv,method='predict_proba')
  cls=np.unique(y)
  for d,p in zip(t,P):
    j=p.argmax()
    if p[j]>=schwelle: out[d['fall']][NAME.get(zl,zl)]=[cls[j]] if zl=='handlung' else cls[j]
  m=LogisticRegression(C=C,max_iter=3000).fit(X,y)
  Pt=m.predict_proba(E[[idx[d['fall']] for d in te]])
  acc=0
  for d,p in zip(te,Pt):
    j=p.argmax(); acc+= m.classes_[j]==d['labels'].get(zl)
    if p[j]>=schwelle: out[d['fall']][NAME.get(zl,zl)]=[m.classes_[j]] if zl=='handlung' else m.classes_[j]
  print(zl,'C',C,'test acc',round(acc/len(te),3))
with open(aus,'w') as o:
  for r in out.values(): o.write(json.dumps(r)+'\n')
