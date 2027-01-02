"""Fügt die Teile der Lesefehler-Diagnose zu lesefehler.json zusammen (nur Zählungen und Maße).
  python lesefehler_json.py <eval.json> <gute-zurueck.json> <gute-d2.json> <genannt.json> <aus.json>"""
import json,sys
EV,GZ,GD,GN,AUS=sys.argv[1:]
ev=json.load(open(EV,encoding='utf8')); gz=json.load(open(GZ,encoding='utf8')); gd=json.load(open(GD,encoding='utf8')); gn=json.load(open(GN,encoding='utf8'))
def knapp(g):
    o={}
    for k,v in g['koepfe'].items():
        b=v.get('bekannt',0); o[k]={x:v.get(x,0) for x in ('richtig','ausgelassen','falsch','zusatz','leer')}
        o[k]['bekannt']=b
        if b: o[k]['anteil_richtig_von_bekannt']=round(100*v.get('richtig',0)/b,1)
    return dict(sorted(o.items(),key=lambda kv:-kv[1]['ausgelassen']))
ev['d2'].pop('lesegute',None)
out={
 "zweck":"Diagnose der Lesefehler des Stundenlesers je Kopf am heutigen Stand (main 30dbf8a2, geplant mit planeAblauf wie die App). Nichts gelernt oder gewählt; D2 und die zurückgehaltenen Abläufe entscheiden nichts.",
 "modell":{"leser":"JanSchachtschabel/fmt-stundenleser-geistbert-base, Revision b85ef6db, fp16 (zurückgehaltene Abläufe); D2: Lesungen des GeistBERT-Dev (evaluation/elementwahl/geistbert-d2-dev.jsonl)","urteil_teil4":gn['modell']+" (Aufwand low)"},
 "definitionen":{
  "gelesen":"Wert mit p ≥ 0,5 und nicht keine-angabe (mehrfache Köpfe: alle Werte ab 0,5), wie felderAusLesung",
  "richtig":"bekannt belegt, der erste gelesene Wert ist einer der bekannten",
  "ausgelassen":"bekannt belegt, der Leser sagt keine-angabe oder bleibt unter 0,5",
  "falsch":"bekannt belegt, der erste gelesene Wert ist keiner der bekannten",
  "zusatz":"der Leser nennt einen Wert, bekannt ist keine Angabe",
  "leer":"weder bekannt noch gelesen",
  "varianten":{"A":"bekannte Merkmale in der Form der Anfrage (Felder, Elementmerkmale als Listen), Ablauf, Stufe und Fach vorgegeben","A0":"A ohne die Köpfe, die der Leser nicht hat","A1":"bekannte Werte in der Form der Lesung (Felder und merkmalsverteilung mit p = 1)","C":"gelesen wie im Server, Ablauf, Stufe und Fach vorgegeben","Ca":"C, nur die ausgelassenen Köpfe mit dem bekannten Wert","Cf":"C, nur die falsch gelesenen Köpfe mit dem bekannten Wert","C~kopf":"C, nur dieser Kopf bekannt statt gelesen (bekannt leer: Kopf entfällt)"}},
 "1_lesegute_je_kopf":{"zurueckgehalten":{"faelle":gz['faelle'],"koepfe":knapp(gz)},"d2":{"faelle":gd['faelle'],"koepfe":knapp(gd)}},
 "2_zerlegung":{"zurueckgehalten":{k:v for k,v in ev['zurueckgehalten'].items() if k!='ersatz_je_kopf'},"d2":ev['d2']},
 "3_ersatz_je_kopf":ev['zurueckgehalten']['ersatz_je_kopf'],
 "4_stehen_auslassungen_in_der_kurzanfrage":gn,
 "hinweise":[]}
json.dump(out,open(AUS,'w',encoding='utf8'),ensure_ascii=False,indent=1)
