import json,sys
G={d['fall']:d for d in map(json.loads,open('/home/claude/Facettierte-Methodentaxonomie/evaluation/kettenfix/synth/ketten-gold.jsonl'))}
for p in sys.argv[1:]:
    P={d['fall']:d['kette'] for d in map(json.loads,open(p))}
    F=[f for f in P if f[:4] in('s-05','s-06','s-07','s-08') and f in G and not G[f].get('passt_keine')]
    a=sum(P[f]==G[f]['beste'] or P[f] in G[f].get('auch_gut',[]) for f in F)
    print(f"{p.split('/')[-1]:28s} {a}/{len(F)} = {100*a/len(F):.1f} %")
