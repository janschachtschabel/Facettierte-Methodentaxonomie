"""Sucht Antwortdateien, deren Begründungen besser zu einem Nachbarpaket passen (vertauschte Pakete)."""
import json,re,glob,os
B=".superpowers/wlo-praxis/"
T={}
for f in("texte.jsonl","texte-alt.jsonl"):
    for l in open(B+f,encoding="utf-8"):
        d=json.loads(l); T[d.get("id") or d.get("wlo_id")]=set(re.findall(r"[a-zäöüß]{5,}",(str(d.get("titel",""))+" "+str(d.get("text",""))[:9000]).lower()))
I={os.path.basename(p)[:-9]:json.load(open(p)) for p in glob.glob(B+"pakete/*.ids.json")}
def anteil(A,ids):
    v=[len(g&T.get(ids[n-1],set()))/len(g) for n,g in A if n<=len(ids) and g]
    return sum(v)/len(v) if v else 0
aus=[];own=[]
for a in sorted(glob.glob(B+"antworten/*.jsonl")):
    p=os.path.basename(a)[:-6]; s,n=p.rsplit("-",1); A=[]
    for l in open(a,encoding="utf-8"):
        try:d=json.loads(l); A.append((d["nr"],set(re.findall(r"[a-zäöüß]{5,}",d.get("grund","").lower()))))
        except Exception: pass
    e=anteil(A,I[p]); own.append(e)
    for k in(-2,-1,1,2):
        q=f"{s}-{int(n)+k:03d}"
        if q in I and (x:=anteil(A,I[q]))>e-0.03: aus.append((p,q,round(e,2),round(x,2)))
own.sort(); print("eigen median",own[len(own)//2],"min",own[:5]); print(aus)
