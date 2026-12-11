import json,glob,re,collections,sys
repo=sys.argv[1]
rol=json.load(open(repo+'/data/crosswalk/wlo-materialrollen.json'))['methoden']
PLATZ={('Arbeitsblätter','Moderationskarten'),('Arbeitsblätter','Tafel oder Pinnwand'),('Arbeitsmaterial','Kriterienbogen')}
R=[('lernprodukt',r'eigene[rn]? (text|lösung)|schülertext|lösungen der lernenden|zwischenprodukt|arbeitsergebnis|lernprodukt|ausgestellte|textentw|gruppenplakate'),
   ('werkzeug',r'endgerät|tablet|smartphone|software|tool|app\b|ki-|ki |wiki|plattform|umfrage|digital|beamer|kamera|aufnahme|computer|lms|e-portfolio|schnitt'),
   ('ausstattung',r'ball|bälle|matte|seil|stoppuhr|maßband|gerät|werkzeug|musik|instrument|klangschale|triangel|hütchen|leibchen|marshmallow|spaghetti|lupen|requisit|tücher|stuhl|stühle|bewegungsfläche|raumfläche|teppich|kreppband|labor|mikrocontroller|bastel|prototyp|elektronik|pulsuhr|messgerät'),
   ('vorlage',r'vorlage|raster|bogen|leitfaden|leitfrage|rollenkarte|kriterien|rubric|checkliste|karte mit|impulskarte|satzstarter|protokoll|formular|planungsbogen|schablone|matrix|begriffs|thesen|stationskarte|auftragskarte|stufenkarte|variationskarte|prompt|gesprächsimpuls|kompetenzraster|ich-kann|logbuch|tagebuch|kartierschlüssel|grundkarte|bestimmungskarte|projektplan|vertrag'),
   ('thema',r'text|quelle|fall|material je|expertenmaterial|aufgaben|lernmaterial|video|film|bild|daten|artikel|hintergrund|fachquell|lektüre|lesestoff|frage\b|eine anspruchsvolle frage|problem|beispiel|situationsbeschreibung|konfliktfälle'),
   ('allgemein',r'papier|stift|tafel|pinnwand|flipchart|karten|karteikarte|notiz|klebe|plakat|heft|post-it|haftnot|moderationskarten|kein material|hand|redestab|gegenstand|signal|packpapier|zeichenbl|schere|whiteboard|board')]
def klass(z):
    l=z.lower()
    for k,p in R:
        if re.search(p,l): return k
    return 'unklar'
out={}; agg=collections.Counter(); agg_m=collections.Counter(); bsp=collections.defaultdict(list)
for f in sorted(glob.glob(repo+'/data/fmt4/methoden/*.json')):
    d=json.load(open(f)); k=d['kennung']; mat=d['beschreibung'].get('material',[])
    if tuple(mat) in PLATZ: ks=['platzhalter']
    else: ks=[klass(z) for z in mat]
    for z,kk in zip(mat,ks if ks!=['platzhalter'] else ['platzhalter']*len(mat)): bsp[kk].append(z)
    s=set(ks)
    # Hauptklasse für die Methode
    order=['thema','lernprodukt','vorlage','werkzeug','ausstattung','allgemein','platzhalter','unklar']
    haupt=next(o for o in order if o in s)
    out[k]={'material':mat,'klassen':ks,'haupt':haupt,'rolle':rol.get(k)}
    agg[haupt]+=1; agg_m[(haupt, k in rol)]+=1
print(agg); print(sorted(agg_m.items()))
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
for kk in ['unklar']: print(kk, bsp[kk][:60])
