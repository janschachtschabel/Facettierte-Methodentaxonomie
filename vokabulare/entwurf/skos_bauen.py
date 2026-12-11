"""Baut aus materialvokabulare.json je Vokabular eine SKOS-Turtle-Datei im Stil der FMT-Exporte (SKOHub-tauglich)."""
import json,sys,os
src=json.load(open(sys.argv[1])); out=sys.argv[2]
lit=lambda s:'"'+s.replace('\\','\\\\').replace('"','\\"')+'"'
for v in src['vokabulare']:
    S=f"<{src['ns']}{v['id']}/>"; C=lambda c:f"<{src['ns']}{v['id']}/{c}>"
    t=("@prefix skos: <http://www.w3.org/2004/02/skos/core#> .\n@prefix dct: <http://purl.org/dc/terms/> .\n"
       "@prefix owl: <http://www.w3.org/2002/07/owl#> .\n@prefix vann: <http://purl.org/vocab/vann/> .\n\n")
    t+=(f"{S} a skos:ConceptScheme ;\n  dct:title {lit(v['titel'])}@de ;\n  dct:description {lit(v['beschreibung']+' Status: '+src['status']+'.')}@de ;\n"
        f"  dct:creator {lit(src['creator'])} ;\n  dct:license <{src['license']}> ;\n  owl:versionInfo {lit(src['version'])} ;\n"
        f"  vann:preferredNamespaceUri {lit(src['ns']+v['id']+'/')} ;\n"
        f"  skos:hasTopConcept {', '.join(C(w['id']) for w in v['werte'])} .\n\n")
    for w in v['werte']:
        l=[f"{C(w['id'])} a skos:Concept",f"  skos:prefLabel {lit(w['label'])}@de",f"  skos:notation {lit(w['id'])}",
           f"  skos:definition {lit(w['definition'])}@de",f"  skos:example {lit(w['beispiel'])}@de",
           f"  skos:inScheme {S}",f"  skos:topConceptOf {S}"]
        l+= [f"  skos:relatedMatch <{src['oeh']}{u}>" for u in w.get('oeh',[])]
        t+=' ;\n'.join(l)+' .\n\n'
    open(os.path.join(out,v['id']+'.ttl'),'w').write(t)
    print(v['id'],len(v['werte']))
