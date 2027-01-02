"""Stummer Impuls in der Beruflichen Bildung, 45 Minuten, die 300 Trainingsabläufe aus H1 (berichtigt): Kette, Schritt, Minuten und
die Gründe der übrigen Kandidaten dieses Schritts. Nur Zählungen.
  python si_zaehlen.py <si.jsonl> <aus.json>
Eingabe aus messen.mts mit FMT_SCHRITTSPUR=1 und FMT_MESS_SCHRITTE=1 (lokaler Messpunkt in zuordnung.ts, messpatch-stummer-impuls.diff).
Je Schritt: Kandidaten in der Folge des Schritts (Regeln, dann Werte); vor der gewählten Methode versucht und verworfen (Grund des
Verwerfens), danach nicht mehr versucht. Dazu je Kandidat die Sperr- und Rückstellgründe des Schritts (Zeit, Raum, Stufe …)."""
import json,sys,re,collections,statistics as st
SI='stummer-impuls'
EIN,AUS=sys.argv[1:]
R=[json.loads(l) for l in open(EIN,encoding='utf8')]
def laeufe(sp):
    out=[];cur=[]
    for e in sp:
        if e['i']==0 and cur: out.append(cur); cur=[]
        cur.append(e)
    if cur: out.append(cur)
    return out
zn=lambda t: re.sub(r'\d+','N',t)
plaene=len(R); mit=[d for d in R if SI in d['plan']]
ort=collections.Counter(); minuten=collections.Counter(); zeitschritt=collections.Counter(); rang=collections.Counter(); ohne_lauf=0
gruende=collections.Counter(); gruende_vor=collections.Counter(); gruende_nach=collections.Counter(); kandzahl=[]
je_methode=collections.defaultdict(lambda:{'n':0,'w1':[],'wsi':[],'ueber':[],'gruende':collections.Counter()})
anzahl_gruende=collections.Counter()
for d in mit:
    sl=d['schrittliste']; folge=[x['baustein'] for x in sl]
    runs=[r for r in laeufe(d.get('sspur') or []) if r[0]['kette']==d['kid'] and [e['gewaehlt'] for e in r]==folge]
    if not runs: ohne_lauf+=1; continue
    run=runs[-1]
    for x,e in zip(sl,run):
        if x['baustein']!=SI: continue
        ort[f"{d['kid']} | {x['schritt']} | {x['rolle']} | {'/'.join(x['funktion'])}"]+=1
        minuten[x['minuten']]+=1; zeitschritt[e['zeitSchritt']]+=1; rang[e['platz']+1]+=1; kandzahl.append(len(e['kand']))
        wsi=next((k[2] for k in e['kand'] if k[0]==SI),None)
        for j,(k,g,w,dm,v) in enumerate(e['kand']):
            if k==SI: continue
            gg=sorted(set(list(g)+([zn(v)] if v else [])))
            if not gg: gruende['ohne Grund, nur später in der Folge (Regeln und Wert)']+=1
            for x2 in gg: gruende[x2]+=1; (gruende_vor if j<e['platz'] else gruende_nach)[x2]+=1
            anzahl_gruende[min(len(gg),3)]+=1
            m=je_methode[k]; m['n']+=1; m['gruende'][tuple(gg)]+=1
            if len(gg)==1 and w is not None and wsi is not None: m['w1'].append(w); m['ueber'].append(w>wsi); m['wsi'].append(wsi)
einzel=[]
for k,m in je_methode.items():
    eins={gg[0]:n for gg,n in m['gruende'].items() if len(gg)==1}
    if eins and m['w1']:
        einzel.append({'methode':k,'faelle_im_schritt':m['n'],'faelle_mit_nur_einem_grund':sum(eins.values()),'grund':max(eins,key=eins.get),'gruende':eins,
          'wert_mittel':round(st.mean(m['w1']),3),'wert_stummer_impuls_mittel':round(st.mean(m['wsi']),3),'anteil_wert_ueber_stummer_impuls':round(100*sum(m['ueber'])/len(m['ueber']),1)})
top=sorted(einzel,key=lambda x:-x['wert_mittel'])[:10]
out={'plaene':plaene,'mit_stummer_impuls':len(mit),'ohne_zuordenbaren_lauf':ohne_lauf,
 'ort_kette_schritt_rolle_funktion':dict(ort.most_common()),'minuten_des_schritts':dict(sorted(minuten.items())),
 'zeit_des_schritts_laut_budget':dict(sorted((str(k),v) for k,v in zeitschritt.items())),'platz_in_der_folge':dict(sorted(rang.items())),
 'kandidaten_je_schritt':{'mittel':round(st.mean(kandzahl),1),'min':min(kandzahl),'max':max(kandzahl)} if kandzahl else None,
 'gruende_der_uebrigen_kandidaten':dict(gruende.most_common()),'kandidaten_nach_zahl_der_gruende':{('3 und mehr' if k==3 else str(k)):v for k,v in sorted(anzahl_gruende.items())},'gruende_vor_der_wahl_verworfen':dict(gruende_vor.most_common()),'gruende_nach_der_wahl':dict(gruende_nach.most_common()),
 'zehn_beste_mit_nur_einem_grund':top}
json.dump(out,open(AUS,'w',encoding='utf8'),ensure_ascii=False,indent=1); print(json.dumps(out,ensure_ascii=False,indent=1)[:5000])
