import json,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from vokabular_leser import lies,pl
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/'
nv=json.load(open(R+'data/niveausysteme.json'))['handlung_baender']
mode=sys.argv[2]
out=open(sys.argv[1],'w')
for d in map(json.loads,open('/tmp/km2.jsonl')):
    m=list(d['merkmale']); g=d.get('gelesen',{})
    if 'lex' in mode and d['fall'] in pl:
        m+=[k for k in lies(pl[d['fall']]['text'])]
    if 'band' in mode:
        h=g.get('handlung'); hs=h if isinstance(h,list) else [h] if h else []
        for x in hs:
            for b in nv.get(x,[]): m.append(f'band={b}')
    if 'gruppe' in mode and g.get('gruppe'):
        n=int(g['gruppe']) if str(g['gruppe']).isdigit() else 0
        m.append('gruppe='+('klein' if n<=12 else 'mittel' if n<=30 else 'gross'))
    d['merkmale']=m; out.write(json.dumps(d,ensure_ascii=False)+'\n')
