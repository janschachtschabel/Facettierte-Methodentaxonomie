# Gewichtstabelle der wertebasierten Kettenwahl (Kettenfix 2026-12-17, Bericht 3.10/3.11) → data/kettenwerte.json.
# Merkmale: Zielart, Lernhandlung(en) und die sieben Stundenmerkmale, gelesen von Haiku (Fassung 2); Ziel: beste Kette des
# blinden Gold-Labels. Trainiert auf allen echten Gold-Fällen ohne passt_keine und den Zusatzfällen (synth).
#   python3 scripts/kettenmodell/trainiere_werte.py [--ohne=pf] [--ag=v3|v2] [--ziel=data/kettenwerte.json]
# --ohne=pf lässt Prüf- und Frischsatz aus (fairer Vergleich auf diesen Sätzen).
# --ohne-faelle=<jsonl>[,<jsonl>…] lässt die Fälle dieser Dateien (`fall`) aus, auch bei den Abläufen.
# --ablaeufe=<Ordner> lernt aus ablaeufe-stellen.jsonl (annotierte Unterrichtsabläufe) und wlo-stellen.jsonl (WLO-Stunden mit
# im_training) mit. Die Dateien enthalten nur Kennungen und Etiketten und liegen nicht im Repo; Stand und Prüfsummen:
# evaluation/kettenfix/setfit/PROTOKOLL.md. GEWICHT ist auf Entwicklungsfällen gewählt, nicht am Testsatz.
# So entstand die ausgelieferte Tabelle (26.12.2026): --ablaeufe=<Ordner> --ohne-faelle=<zurückgehaltene Abläufe>.
# --lesung=<jsonl> ersetzt die Haiku-Lesung je Fall durch eine andere (Format wie FMT_LESEN, z. B. kreuzvalidierte
# Lesungen eines lokalen Modells, Bericht 3.13); Fälle ohne Zeile dort fallen weg.
# --zusatz=ansatz[,…] mit --zusatzlesung=<jsonl>[,…] nimmt weitere Merkmale auf (ZUSATZMERKMALE in kettenwerte.ts), je Wert
# eine Spalte; Zeilen {"fall","m":{feld:[wert oder Liste, Sicherheit]}}. Fälle ohne Lesung bleiben ohne diese Merkmale. Mehrere
# Dateien ergänzen sich je Fall; ein Merkmal, das eine Datei bei anderen Fällen führt und hier nicht, zählt als gelesen ohne Angabe.
# --aufsatz=<merkmale> mit --strafe=<L2> lernt weitere Merkmale auf der fertigen Tabelle: nur an Fällen, die eine Lesung aller
# dieser Merkmale haben (--zusatzlesung). Die übrige Tabelle bleibt, wie sie ist; nennt eine Anfrage keins der Merkmale, ändert
# sich nichts. Dafür nennen --neun=<N.jsonl> und --ketten=<jsonl> je Fall getrennte Lesungen der neun Merkmale und der Kette
# (evaluation/kettenfix/parameterlisten/lesungen); Gold-Fälle behalten ihre Kette.
import json,os,sys,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
arg=dict(a[2:].split('=',1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
ziel=arg.get('ziel','data/kettenwerte.json'); ohne=set(arg.get('ohne',''))
L=lambda p:{d['fall']:d for d in map(json.loads,open(p,encoding='utf8'))}
raus={f for p in arg.get('ohne-faelle','').split(',') if p for f in L(p)}
ABL=arg.get('ablaeufe'); GEWICHT={'gold':float(arg.get('gold',50)),'wlo':10.,'ablauf':.3} # nur mit --ablaeufe; allein zählt jeder Gold-Fall 1
E='evaluation/kettenfix/'
G={**L(E+'ketten-gold.jsonl'),**L(E+'synth/ketten-gold.jsonl')}
LZ={**L(E+'llm/zielart-handlung-haiku.jsonl'),**L(E+'synth/zielart-handlung-haiku.jsonl')}
V=L(E+'llm/neue-merkmale-v2-haiku.jsonl')
# Arbeitsgegenstand Fassung 3 (2026-12-17, 14 Werte): Lesung aus evaluation/arbeitsgegenstand-v3; --ag=v2 nimmt die alte Liste.
if arg.get('ag','v3')=='v3':
  for f,d in L('evaluation/arbeitsgegenstand-v3/szenarien-haiku.jsonl').items():
    if f in V: V[f]['arbeitsgegenstand']=d['arbeitsgegenstand']
if arg.get('lesung'):
  LES=L(arg['lesung'])
  LZ={f:{'zielart':d.get('zielart'),'handlung':d.get('handlung')} for f,d in LES.items()}
  V={f:{k:d.get(k) for k in ('ausgangspunkt','arbeitsgegenstand','hauptarbeitsform','produkt','funktion','organisation','vorlauf')} for f,d in LES.items()}
FELD={'ausgangspunkt':'ausgangspunkt','arbeitsgegenstand':'arbeitsgegenstand','hauptarbeitsform':'hauptarbeitsform','produkt':'stundenprodukt','funktion':'stundenfunktion','organisation':'sozialform','vorlauf':'vorlauf'}
def merkmale(f):
  d={}; l=LZ.get(f,{})
  if l.get('zielart'): d['zielart='+l['zielart']]=1
  for h in (l.get('handlung') or [])[:1 if ABL else 2]: # die Abläufe tragen je eine Lernhandlung
    d['handlung='+h]=1
  for k,feld in FELD.items():
    if V.get(f,{}).get(k): d[f'{feld}={V[f][k]}']=1
  return d
ZUSATZ=[k for k in arg.get('zusatz','').split(',') if k]
ZL={}
for p in filter(None,arg.get('zusatzlesung','').split(',')): # jede Datei ergänzt ihre Merkmale; ein weggelassenes ist gelesen, aber ohne Angabe
  D=L(p); alle={k for d in D.values() for k in d['m']}
  for f,d in D.items(): ZL.setdefault(f,{}).update({k:d['m'].get(k) for k in alle})
def zusatz(f):
  werte=((k,(ZL.get(f,{}).get(k) or [None])[0]) for k in ZUSATZ)
  return {f'{k}={x}':1 for k,v in werte if v for x in (v if isinstance(v,list) else [v])}
F=[f for f in sorted(G) if not G[f]['passt_keine'] and f[0] not in ohne and f not in raus and f in V]
ids=list(F); X=[{**merkmale(f),**zusatz(f)} for f in F]; y=[G[f]['beste'] for f in F]; w=[GEWICHT['gold'] if ABL else 1.]*len(F); zahl={'gold':len(F)}
if ABL:
  ERLAUBT={'zielart','handlung',*FELD.values()}
  for art,datei in (('ablauf','ablaeufe-stellen.jsonl'),('wlo','wlo-stellen.jsonl')):
    D=[d for f,d in L(os.path.join(ABL,datei)).items() if f not in raus and d['merkmale'].get('kette') and d.get('im_training',True)]
    X+=[{**{f'{k}={v}':1 for k,v in d['merkmale'].items() if k in ERLAUBT and v},**zusatz(d['fall'])} for d in D]
    ids+=[d['fall'] for d in D]; y+=[d['merkmale']['kette'] for d in D]; w+=[GEWICHT[art]]*len(D); zahl[art]=len(D)
roh=X; dv=DictVectorizer(); X=dv.fit_transform(X)
m=LogisticRegression(C=.1 if ABL else 1,max_iter=5000).fit(X,y,sample_weight=w)
ketten=list(m.classes_); namen=dv.get_feature_names_out()
out={'version':1,'hinweis':'Erzeugt von scripts/kettenmodell/trainiere_werte.py; nicht von Hand ändern.','faelle':len(y),**({'herkunft':zahl} if ABL else {}),
     'ketten':ketten,'achsen':[round(float(x),3) for x in m.intercept_],
     'gewichte':{n:[round(float(m.coef_[k][i]),3) for k in range(len(ketten))] for i,n in enumerate(namen)}}
if arg.get('aufsatz'):
  from scipy.optimize import minimize
  AUF=arg['aufsatz'].split(','); lam=float(arg.get('strafe',3))
  J=[i for i,f in enumerate(ids) if f in ZL and all(k in ZL[f] for k in AUF)]
  KN=L(arg['ketten']) if 'ketten' in arg else {}; NN=L(arg['neun']) if 'neun' in arg else {}
  y=[KN[f]['kette'] if f in KN and f not in G and KN[f]['kette'] in ketten else k for f,k in zip(ids,y)]
  roh=[{**{f'{k}={v[0]}':1 for k,v in NN[ids[i]]['m'].items() if v},**zusatz(ids[i])} if ids[i] in NN else roh[i] for i in J]
  ZUSATZ[:]=AUF; A=[zusatz(ids[i]) for i in J]; av=DictVectorizer(sparse=False); A=av.fit_transform(A)
  B=np.array([m.decision_function(dv.transform(roh))]).reshape(len(J),-1); t=np.array([ketten.index(y[i]) for i in J]); nr=np.arange(len(J))
  def verlust(v):
    z=B+A@v.reshape(A.shape[1],-1); z-=z.max(1,keepdims=True); p=np.exp(z); p/=p.sum(1,keepdims=True)
    l=-np.log(p[nr,t]+1e-300).sum()+lam/2*(v@v); p[nr,t]-=1
    return l,(A.T@p).ravel()+lam*v
  W2=minimize(verlust,np.zeros(A.shape[1]*len(ketten)),jac=True,method='L-BFGS-B',options={'maxiter':500}).x.reshape(A.shape[1],-1)
  out['gewichte'].update({n:[round(float(a),3) for a in W2[i]] for i,n in enumerate(av.get_feature_names_out())})
  out['aufsatz']={'merkmale':AUF,'faelle':len(J)}
json.dump(out,open(ziel,'w'),ensure_ascii=False,separators=(',',':')); open(ziel,'a').write('\n')
print(f'{len(y)} Fälle {zahl}, {len(ketten)} Ketten, {len(namen)} Merkmale → {ziel}')
