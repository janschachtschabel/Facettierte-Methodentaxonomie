# Kettenfix 2026-12-17, Abschnitt 3.10: gezielte Zusatzszenarien (synthetisch) für seltene Ketten und Werte.
# Fragen: (1) trifft das Blindlabel die beabsichtigte Lage, (2) wie gut wählen Engine (main, ohne/mit gelesenen Feldern) und
# das reine Wertemodell (Zielart, Handlung + sechs neue Werte) die seltenen Ketten, (3) hilft Training mit den Zusatzfällen
# auf echten Fällen (Holdout p+f), (4) Belegung je Wert danach.
# Aufruf: python3 scripts/kettenmodell/synth_auswertung.py [/tmp/pl-S0.jsonl /tmp/pl-S1.jsonl]
import json,sys,collections,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from scipy.stats import binomtest
L=lambda p:{d['fall']:d for d in map(json.loads,open(p))}
E='evaluation/kettenfix/'
G=L(E+'ketten-gold.jsonl'); GS=L(E+'synth/ketten-gold.jsonl'); SIT={f:d['situation'] for f,d in L(E+'synth/szenarien.jsonl').items()}
LZ={**L(E+'llm/zielart-handlung-haiku.jsonl'),**L(E+'synth/zielart-handlung-haiku.jsonl')}
H={**L(E+'llm/neue-merkmale-haiku.jsonl'),**L(E+'synth/neue-merkmale-haiku.jsonl')}
NEU=['ausgangspunkt','arbeitsgegenstand','hauptarbeitsform','produkt','funktion','organisation']
ALLG={**G,**GS}
def acc(f): return {ALLG[f]['beste'],*ALLG[f]['auch_gut']}
def x(f,neu=True):
  d={}; l=LZ.get(f,{})
  if l.get('zielart'): d['zielart='+l['zielart']]=1
  for h in (l.get('handlung') or [])[:2]: d['handlung='+h]=1
  if neu:
    for k in NEU:
      if H.get(f,{}).get(k): d[f'{k}={H[f][k]}']=1
  return d
def fit(F,neu=True):
  dv=DictVectorizer(); m=LogisticRegression(C=1,max_iter=5000).fit(dv.fit_transform([x(f,neu) for f in F]),[ALLG[f]['beste'] for f in F]); return lambda Fs:m.predict(dv.transform([x(f,neu) for f in Fs]))
REAL=[f for f in sorted(G) if not G[f]['passt_keine']]; S=sorted(GS)
print('## 1 Blindlabel gegen beabsichtigte Lage (n=%d)'%len(S))
c=collections.defaultdict(collections.Counter)
for f in S: c[SIT[f]][GS[f]['beste']]+=1
for s in c: print(f'{s:22s}', ', '.join(f'{k} {v}' for k,v in c[s].most_common(3)))
print('\n## 2 Kettenwahl auf den Zusatzfällen (akzeptabel = beste oder auch_gut des Blindlabels)')
res={}
if len(sys.argv)>2:
  for n,p in [('main ohne Felder',sys.argv[1]),('main + gelesene Zielart/Handlung',sys.argv[2])]:
    P=L(p); res[n]=np.array([P[f]['kette'] in acc(f) for f in S])
for n,neu in [('Wertemodell A (Zielart/Handlung), nur echte Fälle',False),('Wertemodell A+N, nur echte Fälle',True)]:
  res[n]=np.array([a in acc(f) for a,f in zip(fit(REAL,neu)(S),S)])
for n,r in res.items(): print(f'{n:52s} {r.mean():.1%}')
print('je Lage (A+N | main ohne Felder):')
for s in c:
  ix=[i for i,f in enumerate(S) if SIT[f]==s]
  k=list(res); print(f'  {s:22s} ' + ' | '.join(f'{res[n][ix].mean():.0%}' for n in [k[-1]]+([k[0]] if len(k)>2 else [])))
print('\n## 3 Training mit Zusatzfällen, Prüfung auf echten Fällen (Holdout p+f, Training q+w)')
tr=[f for f in REAL if f[0] in 'qw']; te=[f for f in REAL if f[0] in 'pf']
a=np.array([p in acc(f) for p,f in zip(fit(tr)(te),te)]); b=np.array([p in acc(f) for p,f in zip(fit(tr+S)(te),te)])
n01=int((~a&b).sum()); n10=int((a&~b).sum())
print(f'A+N ohne Zusatzfälle {a.mean():.1%}, mit {b.mean():.1%} (McNemar {n01}:{n10}, p={binomtest(n01,n01+n10).pvalue:.2f})')
# seltene Ketten im Holdout
sel={k for k,v in collections.Counter(G[f]['beste'] for f in REAL).items() if v<10}
ix=[i for i,f in enumerate(te) if G[f]['beste'] in sel]
print(f'davon Fälle seltener Ketten (n={len(ix)}): ohne {a[ix].mean():.0%}, mit {b[ix].mean():.0%}')
# Kreuzprüfung Zusatzfälle: Training echte + andere Lagen, Prüfung auf je einer Lage? Hier: Training echte + halbe Zusatzfälle
rng=np.random.default_rng(3); r=[]
for _ in range(5):
  perm=rng.permutation(S); h=len(S)//2; t1,t2=list(perm[:h]),list(perm[h:])
  r.append(np.mean([p in acc(f) for p,f in zip(fit(REAL+t1)(t2),t2)]))
print(f'Zusatzfälle, Training echte + andere Hälfte der Zusatzfälle: {np.mean(r):.1%} (5 Teilungen)')
print('\n## 4 Belegung je Wert (Haiku-Lesung, echte | mit Zusatzfällen)')
for k in NEU:
  ce=collections.Counter(H[f][k] for f in G if f in H); ca=collections.Counter(H[f][k] for f in list(G)+S if f in H)
  print(k+': '+', '.join(f'{v} {ce[v]}|{ca[v]}' for v,_ in ca.most_common()))
print('\n## 5 Gold-Belegung seltener Ketten (echte | mit Zusatzfällen)')
ce=collections.Counter(G[f]['beste'] for f in REAL); ca=collections.Counter(ALLG[f]['beste'] for f in REAL+S)
print(', '.join(f'{k} {ce[k]}|{ca[k]}' for k in sorted(ca,key=lambda k:ce[k]) if ce[k]<15))
