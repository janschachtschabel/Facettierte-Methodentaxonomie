"""Lesefehler 4: Stehen die ausgelassenen Werte in der Kurzanfrage? Je Kopf 20 Trainingsabläufe (synthetisch, Teil train, nicht D2, nicht
zurückgehalten, Seed 42), in denen der Leser den annotierten Wert auslässt; claude-sonnet-5-5 urteilt genannt / erschließbar / nicht enthalten.
  python genannt.py <faelle.jsonl> <texte.jsonl> <pool-lesung.jsonl> <elementmerkmale.json> <anweisung.md> <aus.json> <kopf,kopf,...>"""
import json,sys,random,subprocess,shutil,tempfile,collections,concurrent.futures as cf
FA,TX,PL,EM,AN,AUS,KO=sys.argv[1:8]
MODELL='claude-sonnet-5-5'; KA='keine-angabe'
koepfe=KO.split(',')
M={json.loads(l)['fall']:json.loads(l)['m'] for l in open(FA,encoding='utf8')}
T={}
for l in open(TX,encoding='utf8'):
    d=json.loads(l); k=d.get('kopf',''); i=k.find('Ziel (Anfrage):')
    if i>=0: T[d['fall']]=k[i+15:].strip()
L=[json.loads(l) for l in open(PL,encoding='utf8')]
em={x['id']:x for x in json.load(open(EM,encoding='utf8'))['merkmale']}
def los(l): return (not l) or l['p']<0.5 or l['wert']==KA or (l.get('werte') is not None and not l['werte'])
prog,leer=shutil.which('claude'),tempfile.mkdtemp()
def rufe(k,faelle):
    x=em[k]; werte='\n'.join(f'- {w}: {b}' for w,b in x.get('werte',{}).items())
    t=f'Merkmal: {x.get("name",k)} – {x.get("frage","")}\nWerte:\n{werte}\n\n'+'\n\n'.join(f'Nr. {i+1}\nAnnotierter Wert: {", ".join(w)}\nAnfrage: {a}' for i,(f,w,a) in enumerate(faelle))
    r=subprocess.run([prog,'-p','--model',MODELL,'--effort','low','--safe-mode','--strict-mcp-config','--tools','','--no-session-persistence','--output-format','json','--system-prompt-file',AN],
        input=t,capture_output=True,text=True,encoding='utf8',cwd=leer,timeout=900)
    d=json.loads(r.stdout); s=d['result']; s=s[s.find('['):s.rfind(']')+1]
    return {a['nr']:a['urteil'] for a in json.loads(s)}
aufgaben={}; verfuegbar={}
for k in koepfe:
    kand=[]
    for d in L:
        w=[v for v in (M[d['fall']].get(k) or []) if v and v!=KA]
        if w and los(d['lesung'].get(k)) and d['fall'] in T: kand.append((d['fall'],w,T[d['fall']]))
    verfuegbar[k]=len(kand); aufgaben[k]=random.Random(42).sample(sorted(kand),min(20,len(kand)))
with cf.ThreadPoolExecutor(4) as ex:
    erg={k:ex.submit(rufe,k,v) for k,v in aufgaben.items()}
    erg={k:f.result() for k,f in erg.items()}
out={'modell':MODELL,'aufwand':'low','auswahl':'je Kopf 20 zufällige (Seed 42) aus 4.000 zufälligen synthetischen Trainingsabläufen (Seed 42), in denen der Wert annotiert ist und der Leser ihn auslässt','koepfe':{}}
for k in koepfe:
    c=collections.Counter(erg[k].get(i+1,'ohne_antwort') for i in range(len(aufgaben[k])))
    out['koepfe'][k]={'im_pool_ausgelassen':verfuegbar[k],'beurteilt':len(aufgaben[k]),**dict(c)}
json.dump(out,open(AUS,'w',encoding='utf8'),ensure_ascii=False,indent=1); print(json.dumps(out,ensure_ascii=False,indent=1))
