"""Teil 4 mit planeAblauf: Läufe a/b/c an denselben 1.000 Abläufen, nach Gruppen (alle, B2–B7, B1), Einzelphasen nach Grund und Stufe,
je Stufe Vergleich mit dem ersten Lauf (matcher.zuordnen). Bereich über Abläufe, 2.000 Ziehungen, Seed 42.
  python betrieb_pa_eval.py <daten> <etiketten> <aus.json> <neu-ordner> <alt-ordner>"""
import json,sys,collections,numpy as np
D,ET,AUS,NEU,ALT=sys.argv[1:]
STUFE={'B1':'elementar','B2':'primar','B3':'erwachsenenbildung','B4':'berufsbildung','B5':'sek2','B6':'sek1','B7':'hochschule'}
F={}
for l in open(D+'/faelle-zurueck.jsonl',encoding='utf8'):
    d=json.loads(l); ph=d['phasen']; n=len(ph); pos=collections.defaultdict(list)
    for i,p in enumerate(ph):
        for k in p.get('verwendet',[]): pos[k].append(0.5 if n==1 else i/(n-1))
    F[d['fall']]=pos
E={}
for l in open(ET,encoding='utf8'):
    d=json.loads(l); E[d['fall']]=(d['labels'].get('kette'),set(d.get('kette_ok') or []))
def lies(p):
    R={}
    for l in open(p,encoding='utf8'):
        d=json.loads(l); pl=d['plan']; n=len(pl); pos=F[d['fall']]; hs=0
        for i,k in enumerate(pl):
            if k in pos and min(abs((0.5 if n==1 else i/(n-1))-y) for y in pos[k])<=0.34: hs+=1
        best,ok=E[d['fall']]; kid=d.get('kid')
        R[d['fall']]=dict(m4=d['im_ablauf'],m4s=hs,n=d['schritte'],gut=d['gut'],beu=d['beurteilt'],si=int('stummer-impuls' in pl),
            kb=int(kid==best),ko=int(kid==best or kid in ok),eins=1,kid=kid,plan=pl,pa=d.get('pa') or {})
    return R
N={k:lies(f'{NEU}/{k}.jsonl') for k in 'abc'}; A={k:lies(f'{ALT}/{k}.jsonl') for k in 'abc'}
alle=sorted(set.intersection(*[set(v) for v in N.values()]))
st=lambda f:f.split('-')[1]
rng=np.random.default_rng(42)
def ziehen(n): return [rng.integers(0,n,n) for _ in range(2000)]
def q(R,fs,IX,z,n):
    Z=np.array([R[f][z] for f in fs],float); Nn=np.array([R[f][n] for f in fs],float)
    if Nn.sum()==0: return None
    b=[Z[i].sum()/max(Nn[i].sum(),1e-9) for i in IX]; return [round(100*Z.sum()/Nn.sum(),2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
def d(R,S,fs,IX,z,n):
    Z,Nn,Zb,Nb=[np.array([X[f][y] for f in fs],float) for X,y in ((R,z),(R,n),(S,z),(S,n))]
    if Nn.sum()==0 or Nb.sum()==0: return None
    b=[Z[i].sum()/max(Nn[i].sum(),1e-9)-Zb[i].sum()/max(Nb[i].sum(),1e-9) for i in IX]
    return [round(100*(Z.sum()/Nn.sum()-Zb.sum()/Nb.sum()),2),round(100*np.percentile(b,2.5),2),round(100*np.percentile(b,97.5),2)]
MASSE={'mass4':('m4','n'),'mass4s':('m4s','n'),'passt_gut':('gut','beu'),'stummer_impuls':('si','eins')}
def gruppe(fs,V):
    IX=ziehen(len(fs)); mit=[f for f in fs if V['a'][f]['n']>0]; IXm=ziehen(len(mit)) if mit else None
    o={'ablaeufe':len(fs),'mit_plan_in_a':len(mit)}
    for k,R in V.items():
        o[k]={**{x:q(R,fs,IX,z,n) for x,(z,n) in MASSE.items()},'abdeckung_passt_gut':round(100*sum(R[f]['beu'] for f in fs)/max(1,sum(R[f]['n'] for f in fs)),1),
            'ohne_plan':sum(R[f]['n']==0 for f in fs),'planschritte':sum(R[f]['n'] for f in fs)}
        if mit: o[k].update(kette_gleich_beste=q(R,mit,IXm,'kb','eins'),kette_passend=q(R,mit,IXm,'ko','eins'))
    for k in 'bc':
        o[k+'_gegen_a']={x:d(V[k],V['a'],fs,IX,z,n) for x,(z,n) in MASSE.items()}
        if mit: o[k+'_gegen_a']['kette_passend']=d(V[k],V['a'],mit,IXm,'ko','eins')
    return o
G={'alle':alle,'B2_bis_B7':[f for f in alle if st(f)!='B1'],'B1':[f for f in alle if st(f)=='B1']}
out={'gruppen':{g:gruppe(fs,N) for g,fs in G.items()}}
# Einzelphasen und Pläne ohne Schritte nach Grund und Stufe
ph={}
for k,R in N.items():
    c=collections.Counter()
    for f in alle:
        p=R[f]['pa']
        if p.get('modus')=='phase': c[(STUFE[st(f)],'phase:'+(p.get('grund') or 'ohne Ablauf')+(':zeit angenommen' if p.get('zeitAngenommen') else ''))]+=1
        elif R[f]['n']==0: c[(STUFE[st(f)],'ablauf ohne Schritte')]+=1
        if p.get('angenommen'): c[(STUFE[st(f)],'zieltyp angenommen')]+=1
    ph[k]={f'{s} | {g}':v for (s,g),v in sorted(c.items())}
out['einzelphase_und_leer']=ph
bud={}
for k,R in N.items():
    c=collections.Counter()
    for f in alle:
        p=R[f]['pa']
        if p.get('modus')=='phase' and p.get('grund')=='zeit':
            b=p.get('budget'); c['bis 10' if b is not None and b<=10 else 'bis 14' if b is not None and b<15 else '15 bis 20' if b is not None and b<=20 else 'über 20' if b is not None else 'ohne']+=1
    bud[k]=dict(sorted(c.items()))
out['einzelphase_zeit_budget_minuten']=bud
# je Stufe B2–B7: neu gegen ersten Lauf (gepaart) und Anteil gleicher Pläne
je={}
for s in ['B2','B3','B4','B5','B6','B7']:
    fs=[f for f in alle if st(f)==s]; IX=ziehen(len(fs)); je[STUFE[s]]={'ablaeufe':len(fs)}
    for k in 'abc':
        je[STUFE[s]][k]={'plan_gleich':round(100*np.mean([N[k][f]['plan']==A[k][f]['plan'] for f in fs]),1),
            'mass4_neu':q(N[k],fs,IX,'m4','n'),'mass4_alt':q(A[k],fs,IX,'m4','n'),'mass4_neu_gegen_alt':d(N[k],A[k],fs,IX,'m4','n'),
            'passt_gut_neu_gegen_alt':d(N[k],A[k],fs,IX,'gut','beu'),'kette_gleich_alt':round(100*np.mean([N[k][f]['kid']==A[k][f]['kid'] for f in fs]),1)}
out['je_stufe_gegen_ersten_lauf']=je
json.dump(out,open(AUS,'w',encoding='utf8'),indent=1,ensure_ascii=False); print(json.dumps(out,ensure_ascii=False)[:6000])
