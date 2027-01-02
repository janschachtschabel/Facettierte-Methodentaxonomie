"""H1 berichtigt: angenommene Standardzeit 45, 60 oder 90 Minuten ohne Zeitangabe, je Stufe, an 6 × 300 Trainingsabläufen (Seed 42).
Stufe aus den Daten (m.bildungsstufe), nicht aus der Kennung. Zeitangaben aus dem Text entfernt (--text-ohne-zeit), keine Zeit mitgegeben.
Gezählt nur Fälle, in denen die App in allen drei Läufen eine Zeit angenommen hat. Gepaart 60 − 45, 90 − 45, 90 − 60; Bereich 95 %,
2.000 Ziehungen über Abläufe, Seed 42.
  python h1_berichtigt.py <faelle.jsonl> <lauf.jsonl> <aus.json>"""
import json,sys,collections,numpy as np
FA,LA,AUS=sys.argv[1:]
VW={}; POS={}; ST={}
for l in open(FA,encoding='utf8'):
    d=json.loads(l); ph=d['phasen']; n=len(ph); pos=collections.defaultdict(list)
    for i,p in enumerate(ph):
        for k in p.get('verwendet',[]): pos[k].append(0.5 if n==1 else i/(n-1))
    POS[d['fall']]=pos; VW[d['fall']]=set(d.get('verwendet') or []); ST[d['fall']]=(d['m'].get('bildungsstufe') or ['ohne'])[0]
R=collections.defaultdict(dict)
for l in open(LA,encoding='utf8'):
    d=json.loads(l); f=d['fall']; pl=d['plan']; n=len(pl); pos=POS[f]; hs=0
    for i,k in enumerate(pl):
        if k in pos and min(abs((0.5 if n==1 else i/(n-1))-y) for y in pos[k])<=0.34: hs+=1
    v=d['v'].split('+')[-1]
    R[v][f]=dict(m4=d['im_ablauf'],m4s=hs,n=d['schritte'],gut=d['gut'],beu=d['beurteilt'],si=int('stummer-impuls' in pl),eins=1,
        treffer=len(set(pl)&VW[f]),verw=len(VW[f]),ann=d.get('zeitAnnahme') is not None,phase=(d.get('pa') or {}).get('modus')=='phase',min=d.get('minuten',0))
VS=sorted(R,key=lambda v:int(v[2:]))
alle=sorted(set.intersection(*[set(R[v]) for v in VS]))
mitann=[f for f in alle if all(R[v][f]['ann'] for v in VS)]
def q(X,fs,IX,z,n):
    Z=np.array([X[f][z] for f in fs],float); N=np.array([X[f][n] for f in fs],float)
    if N.sum()==0: return None
    b=[Z[i].sum()/max(N[i].sum(),1e-9) for i in IX]; return [round(100*Z.sum()/N.sum(),2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
def dd(X,Y,fs,IX,z,n):
    a=[np.array([S[f][k] for f in fs],float) for S in (X,Y) for k in (z,n)]
    if a[1].sum()==0 or a[3].sum()==0: return None
    b=[a[0][i].sum()/max(a[1][i].sum(),1e-9)-a[2][i].sum()/max(a[3][i].sum(),1e-9) for i in IX]
    return [round(100*(a[0].sum()/a[1].sum()-a[2].sum()/a[3].sum()),2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
def mittel(X,fs,IX,k):
    Z=np.array([X[f][k] for f in fs],float); b=[Z[i].mean() for i in IX]; return [round(Z.mean(),2),round(np.percentile(b,2.5),2),round(np.percentile(b,97.5),2)]
M={'mass4_je_planmethode':('m4','n'),'mass4s':('m4s','n'),'treffer_je_verwendete_methode':('treffer','verw'),'passt_gut':('gut','beu'),'stummer_impuls':('si','eins'),'einzelphase':('phase','eins')}
def gruppe(fs):
    rng=np.random.default_rng(42); IX=[rng.integers(0,len(fs),len(fs)) for _ in range(2000)]
    o={'ablaeufe':len(fs)}
    for v in VS:
        X=R[v]; o[v]={**{x:q(X,fs,IX,*zn) for x,zn in M.items()},'abdeckung_passt_gut':round(100*sum(X[f]['beu'] for f in fs)/max(1,sum(X[f]['n'] for f in fs)),1),
            'planschritte_je_ablauf':mittel(X,fs,IX,'n'),'minuten_je_ablauf':mittel(X,fs,IX,'min')}
    for a,b in [('st60','st45'),('st90','st45'),('st90','st60')]:
        if a in R and b in R: o[f'{a[2:]}_gegen_{b[2:]}']={x:dd(R[a],R[b],fs,IX,*zn) for x,zn in M.items()}
    return o
out={'faelle':len(alle),'mit_zeitannahme_in_allen':len(mitann),'stufen':{}}
for s in ['primar','sek1','sek2','berufsbildung','hochschule','erwachsenenbildung']:
    fs=[f for f in mitann if ST[f]==s]
    if fs: out['stufen'][s]=gruppe(fs)
out['alle']=gruppe(mitann)
json.dump(out,open(AUS,'w',encoding='utf8'),ensure_ascii=False,indent=1)
for s,o in list(out['stufen'].items())+[('alle',out['alle'])]:
    print(s,o['ablaeufe'],{v:(o[v]['mass4_je_planmethode'][0],o[v]['passt_gut'][0] if o[v]['passt_gut'] else None,o[v]['planschritte_je_ablauf'][0]) for v in VS},o.get('90_gegen_45',{}).get('mass4_je_planmethode'))
