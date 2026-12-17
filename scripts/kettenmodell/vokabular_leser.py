import json,re,collections,sys,os,warnings,numpy as np
warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.feature_extraction import DictVectorizer
from sklearn.model_selection import KFold
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'
v=json.load(open(R+'data/vocab.json'))
schemes={s['id']:s for s in v['schemes']}
ZIEL=['lernzielniveau','weltbezug','repraesentation','planungsprofil','fachausstattungart','nachweisform','feedback','raumtyp','lernzustand','engagement','interaktion','vorwissen','komplexitaet','sprachniveau']
STOP=set('der die das und oder ein eine einer eines nicht mit von auf für fuer aus bei sich wird werden sind ist als auch durch über ueber unter oder sowie etwa bzw dass eigene eigenen eigenes einem einen dem den des zum zur vor nach ohne noch nur sehr mehr'.split())
def stem(w): return w[:6]
def toks(t): return [stem(w) for w in re.findall(r'[a-zäöüß]{5,}',t.lower()) if w not in STOP]
def werte(s):
    out=[]
    for w in s.get('werte',[]): out.append(w)
    for g in s.get('gruppen',[]): out+=g.get('werte',[])
    return out
LEX={}
for sid in ZIEL:
    s=schemes.get(sid)
    if not s: print('fehlt',sid); continue
    for w in werte(s):
        txt=' '.join(str(w.get(k,'')) for k in ('id','label','beschreibung','definition'))
        LEX[(sid,w['id'])]=set(toks(txt))
# Wörter, die in vielen Werten vorkommen, tragen nichts
df=collections.Counter(t for s in LEX.values() for t in s)
for k in LEX: LEX[k]={t for t in LEX[k] if df[t]<=2}
pl={p['fall']:p for p in map(json.loads,open('/tmp/pl-E0.jsonl'))}
def lies(text):
    T=collections.Counter(toks(text)); f={}
    for (sid,wid),lex in LEX.items():
        h=sum(T[t] for t in lex)
        if h: f[f'lex:{sid}={wid}']=min(h,3)
    return f
if __name__=='__main__':
    PG={d['fall']:d['p'] for d in map(json.loads,open(R+'evaluation/kettenfix/parameter-gold.jsonl'))}
    MAP={'fachausstattungart':'fachausstattungArt','nachweisform':'nachweis','lernzustand':'liefert'}
    for sid in ZIEL:
        gp=MAP.get(sid,sid); tp=fp=n=0
        for f,p in pl.items():
            g=PG.get(f,{}).get(gp); gw=set(map(str,g[0] if isinstance(g[0],list) else [g[0]])) if g else set()
            r={k.split('=')[1] for k in lies(p['text']) if k.startswith(f'lex:{sid}=')}
            tp+=len(r&gw); fp+=len(r-gw); n+=len(gw)
        print(f'{sid:20s} gelesen {tp+fp:4d} richtig {tp:4d} Präzision {tp/max(tp+fp,1):.0%} Abdeckung {tp/max(n,1):.0%}')
