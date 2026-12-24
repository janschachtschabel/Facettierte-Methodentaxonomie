# Gewichtstabelle der wertebasierten Kettenwahl (Kettenfix 2026-12-17, Bericht 3.10/3.11) → data/kettenwerte.json.
# Merkmale: Zielart, Lernhandlung(en) und die sieben Stundenmerkmale, gelesen von Haiku (Fassung 2); Ziel: beste Kette des
# blinden Gold-Labels. Trainiert auf allen echten Gold-Fällen ohne passt_keine und den Zusatzfällen (synth).
#   python3 scripts/kettenmodell/trainiere_werte.py [--ohne=pf] [--ag=v3|v2] [--ziel=data/kettenwerte.json]
# --ohne=pf lässt Prüf- und Frischsatz aus (fairer Vergleich auf diesen Sätzen).
# --ohne-faelle=<jsonl> lässt die Fälle dieser Datei (`fall`) aus.
# --lesung=<jsonl> ersetzt die Haiku-Lesung je Fall durch eine andere (Format wie FMT_LESEN, z. B. kreuzvalidierte
# Lesungen eines lokalen Modells, Bericht 3.13); Fälle ohne Zeile dort fallen weg.
import json,sys,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
arg=dict(a[2:].split('=',1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
ziel=arg.get('ziel','data/kettenwerte.json'); ohne=set(arg.get('ohne',''))
L=lambda p:{d['fall']:d for d in map(json.loads,open(p,encoding='utf8'))}
raus=set(L(arg['ohne-faelle'])) if 'ohne-faelle' in arg else set()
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
  for h in (l.get('handlung') or [])[:2]: d['handlung='+h]=1
  for k,feld in FELD.items():
    if V.get(f,{}).get(k): d[f'{feld}={V[f][k]}']=1
  return d
F=[f for f in sorted(G) if not G[f]['passt_keine'] and f[0] not in ohne and f not in raus and f in V]
dv=DictVectorizer(); X=dv.fit_transform([merkmale(f) for f in F]); y=[G[f]['beste'] for f in F]
m=LogisticRegression(C=1,max_iter=5000).fit(X,y)
ketten=list(m.classes_); namen=dv.get_feature_names_out()
out={'version':1,'hinweis':'Erzeugt von scripts/kettenmodell/trainiere_werte.py; nicht von Hand ändern.','faelle':len(F),
     'ketten':ketten,'achsen':[round(float(x),3) for x in m.intercept_],
     'gewichte':{n:[round(float(m.coef_[k][i]),3) for k in range(len(ketten))] for i,n in enumerate(namen)}}
json.dump(out,open(ziel,'w'),ensure_ascii=False,separators=(',',':')); open(ziel,'a').write('\n')
print(f'{len(F)} Fälle, {len(ketten)} Ketten, {len(namen)} Merkmale → {ziel}')
