import json,sys,numpy as np
P=sys.argv[1]
Z=[json.loads(l) for l in open(P,encoding='utf8') if l.strip()]
def bereich(d,gr):
    F=sorted(d); D=np.array([d[f] for f in F]); _,inv=np.unique([gr[f] for f in F],return_inverse=True)
    n,S=np.bincount(inv).astype(float),np.bincount(inv,D); zug=np.random.default_rng(42).integers(0,len(n),(2000,len(n)))
    lo,hi=np.percentile(S[zug].sum(1)/n[zug].sum(1),[2.5,97.5]); return [round(100*float(D.mean()),1),round(100*float(lo),1),round(100*float(hi),1)]
out={}
for name,sel in (('alle',lambda z:True),('d2',lambda z:z['d2'])):
    A={};B={};gr={};fehl=0
    for z in Z:
        if not sel(z) or not z['gross_v']: continue
        gr[z['fall']]=z['gruppe']
        r=z['gross_rang']
        if r is None: fehl+=1
        w=dict(r or [])
        A[z['fall']]=float(np.mean([sum(x>w[k] for x in w.values())<3 for k in z['gross_v'] if k in w])) if any(k in w for k in z['gross_v']) else 0.0
        B[z['fall']]=float(np.mean([k in (z['gross'] or []) or k in z['plan'] for k in z['gross_v']]))
    g={f:gr[f] for f in A}
    out[name]={'faelle':len(gr),'anbieter':len(set(gr.values())),'ohne_rang':fehl,'unter_3_rang_alle_grossformen':bereich(A,g) if A else None,
               'in_den_3_vorschlaegen_der_app_oder_im_plan':bereich(B,{f:gr[f] for f in B}) if B else None}
print(json.dumps(out,ensure_ascii=False))
