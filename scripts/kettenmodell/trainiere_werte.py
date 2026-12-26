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
# eine Spalte; Zeilen {"fall","m":{feld:[wert oder Liste, Sicherheit]}}. Fälle ohne Lesung bleiben ohne diese Merkmale.
import json,os,sys,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
arg=dict(a[2:].split('=',1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
ziel=arg.get('ziel','data/kettenwerte.json'); ohne=set(arg.get('ohne',''))
L=lambda p:{d['fall']:d for d in map(json.loads,open(p,encoding='utf8'))}
raus={f for p in arg.get('ohne-faelle','').split(',') if p for f in L(p)}
ABL=arg.get('ablaeufe'); GEWICHT={'gold':50.,'wlo':10.,'ablauf':.3} # nur mit --ablaeufe; allein zählt jeder Gold-Fall 1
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
ZL={f:d['m'] for p in arg.get('zusatzlesung','').split(',') if p for f,d in L(p).items()}
def zusatz(f):
  werte=((k,(ZL.get(f,{}).get(k) or [None])[0]) for k in ZUSATZ)
  return {f'{k}={x}':1 for k,v in werte if v for x in (v if isinstance(v,list) else [v])}
F=[f for f in sorted(G) if not G[f]['passt_keine'] and f[0] not in ohne and f not in raus and f in V]
X=[{**merkmale(f),**zusatz(f)} for f in F]; y=[G[f]['beste'] for f in F]; w=[GEWICHT['gold'] if ABL else 1.]*len(F); zahl={'gold':len(F)}
if ABL:
  ERLAUBT={'zielart','handlung',*FELD.values()}
  for art,datei in (('ablauf','ablaeufe-stellen.jsonl'),('wlo','wlo-stellen.jsonl')):
    D=[d for f,d in L(os.path.join(ABL,datei)).items() if f not in raus and d['merkmale'].get('kette') and d.get('im_training',True)]
    X+=[{**{f'{k}={v}':1 for k,v in d['merkmale'].items() if k in ERLAUBT and v},**zusatz(d['fall'])} for d in D]
    y+=[d['merkmale']['kette'] for d in D]; w+=[GEWICHT[art]]*len(D); zahl[art]=len(D)
dv=DictVectorizer(); X=dv.fit_transform(X)
m=LogisticRegression(C=.1 if ABL else 1,max_iter=5000).fit(X,y,sample_weight=w)
ketten=list(m.classes_); namen=dv.get_feature_names_out()
out={'version':1,'hinweis':'Erzeugt von scripts/kettenmodell/trainiere_werte.py; nicht von Hand ändern.','faelle':len(y),**({'herkunft':zahl} if ABL else {}),
     'ketten':ketten,'achsen':[round(float(x),3) for x in m.intercept_],
     'gewichte':{n:[round(float(m.coef_[k][i]),3) for k in range(len(ketten))] for i,n in enumerate(namen)}}
json.dump(out,open(ziel,'w'),ensure_ascii=False,separators=(',',':')); open(ziel,'a').write('\n')
print(f'{len(y)} Fälle {zahl}, {len(ketten)} Ketten, {len(namen)} Merkmale → {ziel}')
