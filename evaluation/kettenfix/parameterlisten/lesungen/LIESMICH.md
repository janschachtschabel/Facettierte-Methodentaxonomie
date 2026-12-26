# Lesungen zum Messplan Parameterlisten (26.12.2026)

Ohne Texte. `fall` ist die Kennung aus training-paket-2026-12-25 (bei KP die Ketten-ID). Kein Testfall und kein Fall mit dem Text eines
Testfalls. Aufrufe über `claude -p` ohne Werkzeuge. Zeiten in MEZ. Keine Deutung.

- alle: 2.518 Trainingsfälle (2.028 WLO, 490 geschriebene), dieselben wie bei den sieben Merkmalskandidaten.
- dev (D1, D2): die 400 WLO-Fälle der Fehleranalyse vom 26.12.
- stabil (S…): 200 Fälle aus alle, Zufall mit Seed 77.
- Seeds: Mischung der sortierten Kennungen je Lauf.
- `anweisung-K.md`: unverändert aus der getrennten Kettenlesung (38 Ketten). `anweisung-KP.md`: profil-AUFTRAG.md und darunter
  profil-erlaubt.json. `anweisung-N.md`: llm/neun-merkmale-grundlage-AUFTRAG.md. P1 bis P3: die Dateien im Ordner darüber.

## Läufe

| Datei | Zeilen / Soll | Modell | Aufwand | je Aufruf | Seed | Beginn | Ende | Tokens (davon Ausgabe) | ungültige Antworten | verworfene Werte | Wochenkontingent danach | SHA-256 |
|---|---:|---|---|---:|---:|---|---|---:|---:|---:|---:|---|
| K.jsonl | 2518 / 2518 | claude-opus-5-6 | low | 20 | 301 | 2026-12-26 14:41:52 | 2026-12-26 15:10:46 | 1182410 (103786) | 0 | 0 | 56,0 % | `eabaf2619743f4e510594ab23c838fe36f25e77ff412f9d206902d21e874f086` |
| KP1.jsonl | 38 / 38 | claude-opus-5-6 | medium | 5 | 302 | 2026-12-26 14:42:46 | 2026-12-26 15:12:53 | 76243 (30060) | 0 | 0 | 56,0 % | `6fe95897da1c5aa5f716b46b8f4273a50b45c61ef161dc535e3cbc5d3b704fa9` |
| P1.jsonl | 15 / 2518 | claude-sonnet-5-6 | low | 15 | 311 | 2026-12-26 14:43:19 | 2026-12-26 14:43:45 | 9842 (3721) | 0 | 0 | 55,0 % | `43359766a9aaa960b825dc13690b6410db3ef53cabf6b3e6da9ced79585ad758` |

## Anweisungen

| Datei | SHA-256 |
|---|---|
| anweisung-K.md | `1dec4399ee74725ebfff49af7dd0b988d935917c72c987c7d5816bf15b358ff0` |
| anweisung-KP.md | `1383b5b7de873574b15bb744d495b935ed48d2715f516d47aac9632b50d32e1f` |
| anweisung-P1.md | `021b5f4046dcffa24c66d135ca766eeb3c10d703a2169f0ef3ca3bd80b8c465e` |
| anweisung-P2.md | `0a33acd724997f1a4f5e14f1b8ba2ee8d87119cf5c24f017a4f69e84fdccb4ed` |
| anweisung-P3.md | `5f90c29fbb63e9b77b27472f22ca6f013c86d12e4be9bf2216b12dd9e461c2e5` |
| anweisung-N.md | `53154cfa4983f510a92163b2a5f062a3e6728db668ce4d3bd0a9a907c60a1c3c` |

## Übereinstimmung der Zweitlesungen

Noch keine.

## Verteilung der Werte

### K (2518 Zeilen)

Ohne zweite Wahl: 2,2 %

| Kette | erste Wahl | zweite Wahl |
|---|---:|---:|
| konzeptaufbau | 269 (10,7 %) | 286 (11,4 %) |
| prozedur | 116 (4,6 %) | 153 (6,1 %) |
| problemloesen | 56 (2,2 %) | 110 (4,4 %) |
| faktenwissen | 56 (2,2 %) | 74 (2,9 %) |
| fuenf-e | 51 (2,0 %) | 165 (6,6 %) |
| pbl-siebensprung | 17 (0,7 %) | 13 (0,5 %) |
| direkte-instruktion | 21 (0,8 %) | 82 (3,3 %) |
| kooperatives-lernen | 119 (4,7 %) | 166 (6,6 %) |
| produktion | 185 (7,3 %) | 111 (4,4 %) |
| projektlernen | 27 (1,1 %) | 87 (3,5 %) |
| urteilsbildung | 157 (6,2 %) | 141 (5,6 %) |
| fertigkeit-bewegung | 33 (1,3 %) | 30 (1,2 %) |
| kondition-training | 18 (0,7 %) | 4 (0,2 %) |
| vollstaendige-handlung | 28 (1,1 %) | 38 (1,5 %) |
| experiment | 271 (10,8 %) | 34 (1,4 %) |
| sprechen | 30 (1,2 %) | 31 (1,2 %) |
| text-medienanalyse | 90 (3,6 %) | 189 (7,5 %) |
| diagnostizieren-foerdern | 26 (1,0 %) | 20 (0,8 %) |
| spielbasiert | 122 (4,8 %) | 63 (2,5 %) |
| design-zyklus | 39 (1,5 %) | 47 (1,9 %) |
| erfahrung | 144 (5,7 %) | 118 (4,7 %) |
| simulation | 89 (3,5 %) | 43 (1,7 %) |
| rezeption | 126 (5,0 %) | 108 (4,3 %) |
| aufgabenbasiert | 24 (1,0 %) | 29 (1,2 %) |
| quellenarbeit | 146 (5,8 %) | 35 (1,4 %) |
| peer-review-feedback | 18 (0,7 %) | 8 (0,3 %) |
| pruefungsvorbereitung | 18 (0,7 %) | 10 (0,4 %) |
| flipped-qa | 20 (0,8 %) | 3 (0,1 %) |
| sel-regulation | 14 (0,6 %) | 17 (0,7 %) |
| erkundung | 40 (1,6 %) | 11 (0,4 %) |
| recherche | 81 (3,2 %) | 53 (2,1 %) |
| auftakt | 16 (0,6 %) | 46 (1,8 %) |
| entscheiden | 11 (0,4 %) | 34 (1,4 %) |
| anwendung-sicherung-transfer | 25 (1,0 %) | 46 (1,8 %) |
| abgleich-einzelpruefung | 1 (0,0 %) | 8 (0,3 %) |
| diagnose-nachsteuerung | 0 (0,0 %) | 2 (0,1 %) |
| sicherung-vor-anwendung | 13 (0,5 %) | 48 (1,9 %) |
| angebot-unter-drei | 1 (0,0 %) | 0 (0,0 %) |

### KP1 (38 Zeilen)

| Merkmal | Ketten mit Angabe | ohne Angabe | typische Werte | unpassende Werte | Gewichte |
|---|---:|---:|---|---|---|
| ausgangspunkt | 31 | 18,4 % | sachfrage 8, erfahrung 6, koennen 6, vorhaben 6, problemfall 6, lernstand 6, streitfrage 3, werk 2 | werk 21, streitfrage 19, vorhaben 12, koennen 11, lernstand 9, sachfrage 5, problemfall 4, erfahrung 4 | 1: 14, 2: 10, 3: 7 |
| arbeitsgegenstand | 34 | 10,5 % | aufgaben 9, fall-problem 5, eigenes-produkt 5, sachinformation 5, eigenes-erleben 3, koerper 3, sprache 3, eigenes-lernen 3, quelle-daten 3, ort-umgebung 2, werk-medium 2, positionen 2, versuch 1, produkte-anderer 1 | koerper 20, positionen 16, versuch 14, werk-medium 13, eigenes-erleben 10, aufgaben 10, quelle-daten 9, eigenes-produkt 7, sprache 5, sachinformation 4, ort-umgebung 4 | 1: 5, 2: 13, 3: 16 |
| hauptarbeitsform | 37 | 2,6 % | ueben-anwenden 11, austauschen-reflektieren 5, zuhoeren-erarbeiten 5, gestalten-bauen 4, erkunden 3, recherchieren-praesentieren 3, lesen-deuten 3, sprechen-ueben 2, diskutieren-abwaegen 2, experimentieren 2, trainieren 2, rollenspiel-planspiel 2, spielen-regeln 1 | trainieren 24, experimentieren 19, gestalten-bauen 17, diskutieren-abwaegen 15, lesen-deuten 13, rollenspiel-planspiel 12, zuhoeren-erarbeiten 12, ueben-anwenden 9, erkunden 7, recherchieren-praesentieren 5, sprechen-ueben 3, spielen-regeln 3 | 1: 7, 2: 14, 3: 16 |
| stundenprodukt | 28 | 26,3 % | loesung 8, keines 7, ergebnissicherung 6, eigenes-werk 5, gemeinsames-vorhaben 4, urteil 3 | eigenes-werk 17, keines 15, urteil 14, gemeinsames-vorhaben 8, loesung 7, ergebnissicherung 4 | 1: 15, 2: 9, 3: 4 |
| stundenfunktion | 20 | 47,4 % | erarbeitung 10, ueben 8, einfuehrung 7, vertiefung 5, pruefungsvorbereitung 3, transfer 2, diagnose 1 | diagnose 8, pruefungsvorbereitung 6, ueben 5, einfuehrung 5, transfer 3, vertiefung 1, erarbeitung 1 | 1: 13, 2: 4, 3: 3 |
| sozialform | 15 | 60,5 % | gruppen-gleich 6, partner 5, gruppen-arbeitsteilig 5, einzeln 4, plenum 2 | einzeln 9, plenum 7, stationen 3, gruppen-arbeitsteilig 3 | 1: 12, 2: 2, 3: 1 |
| vorlauf | 2 | 94,7 % | keiner 1, selbstlernphase 1 | selbstlernphase 1, keiner 1 | 1: 1, 3: 1 |
| zielart | 33 | 13,2 % | prozeduren 10, konzepte 9, problemloesen 7, handlung 6, erfahrung 5, urteilen 4, gestalten 2, fakten 2, rezeption 2, bewegung 1, kondition 1, simulation 1 | bewegung 15, urteilen 15, fakten 15, gestalten 14, kondition 14, rezeption 13, erfahrung 8, prozeduren 8, konzepte 5, problemloesen 4, simulation 3, handlung 1 | 1: 11, 2: 9, 3: 13 |
| handlung | 35 | 7,9 % | act.monitor_adjust 10, act.execute_procedure 9, act.explain 8, act.compare 6, act.negotiate 6, act.plan 6, act.judge 6, act.investigate 6, act.observe 5, act.ask 5, act.analyse 5, act.recall 4, act.read 4, act.explore 3, act.listen_watch 3, act.justify 3, act.present 3, act.create 3, act.perform_movement 2, act.describe 2, act.give_feedback 2, act.write 1 | act.perform_movement 15, act.recall 10, act.perform_artistic 9, act.execute_procedure 9, act.negotiate 7, act.judge 7, act.investigate 7, act.create 6, act.analyse 4, act.listen_watch 4, act.read 4, act.translate 4, act.explore 3, act.write 3, act.justify 1 | 1: 8, 2: 20, 3: 7 |
| lernzielniveau | 23 | 39,5 % | anwenden 10, analysieren 6, bewerten 5, erschaffen 4, verstehen 4, erinnern 2 | erinnern 13, bewerten 9, erschaffen 8, analysieren 3, verstehen 2, anwenden 2 | 1: 13, 2: 9, 3: 1 |
| weltbezug | 7 | 81,6 % | andere 6, gesellschaft 3, selbst 2 | gegenstand 5, selbst 1 | 1: 5, 2: 2 |
| repraesentation | 9 | 76,3 % | enaktiv 7, symbolisch 2, ikonisch 2 | symbolisch 5, enaktiv 2 | 1: 7, 2: 1, 3: 1 |
| vorwissen | 4 | 89,5 % | gering 2, mittel 2, hoch 2 | hoch 2, gering 2 | 1: 2, 2: 2 |
| ansatz | 26 | 31,6 % | uebung 10, forschend 7, instruktion 6, diagnose-feedback 4, offen 3, kreativ 2, reflexion 2, spiel-simulation 2, kooperativ 1, digital-ki 1, diskurs 1 | instruktion 14, diskurs 9, forschend 9, uebung 9, kreativ 8, spiel-simulation 6, offen 5, digital-ki 1 | 1: 11, 2: 8, 3: 7 |
| anleitung | 12 | 68,4 % | geleitet 10, explizit 8, offen 3 | offen 9, explizit 3 | 1: 9, 2: 2, 3: 1 |
| reihenfolge | 18 | 52,6 % | erklaerung-zuerst 7, erkunden-zuerst 5, aufgabe-zuerst 4, nur-anwendung 3 | erkunden-zuerst 9, erklaerung-zuerst 9, nur-anwendung 6, aufgabe-zuerst 4 | 1: 6, 2: 9, 3: 3 |
| sicherung | 16 | 57,9 % | rueckmeldung-ueberarbeitung 6, vor-anwendung 5, vergleich-dann-einzeln 4, nach-anwendung 3 | vor-anwendung 4, rueckmeldung-ueberarbeitung 3, nach-anwendung 1 | 1: 9, 2: 2, 3: 5 |
| zusammenarbeit | 2 | 94,7 % | gemeinschaft 1, strukturiert 1 | keine 2 | 2: 1, 3: 1 |
| problemstruktur | 17 | 55,3 % | mehrere-loesungen 11, offen 8, eine-loesung 7, keine-loesung 2 | eine-loesung 9, keine-loesung 8, offen 6, mehrere-loesungen 1 | 1: 13, 2: 4 |
| beurteilung | 12 | 68,4 % | lernstand 7, rueckmeldung 4, pruefung 2 | pruefung 5, lernstand 1 | 1: 6, 2: 3, 3: 3 |
| entscheidungsrecht | 6 | 84,2 % | lernende 5, auswahl 3, lehrkraft 1 | lehrkraft 3, lernende 1 | 1: 4, 2: 2 |
| anlass | 11 | 71,1 % | vorhaben 5, lebenssituation 5, gruppensituation 2, werk 2, fachinhalt 1 | werk 8, fachinhalt 3, gruppensituation 3, vorhaben 3 | 1: 3, 2: 5, 3: 3 |
| lernprozess | 26 | 31,6 % | fertigkeit 9, problemloesen 7, strategie 5, begriffsaufbau 5, miteinander 3, urteilen 3, erfahrung 2, gestalten 2, werkverstehen 2 | werkverstehen 14, urteilen 12, gestalten 11, fertigkeit 10, miteinander 9, begriffsaufbau 7, erfahrung 5, problemloesen 3, strategie 1 | 1: 9, 2: 10, 3: 7 |
| wissensart | 17 | 55,3 % | verfahren 8, konzept 4, haltung 3, strategie 3, fakten 2, koerperlich 2 | koerperlich 10, haltung 9, fakten 6, verfahren 4, konzept 4, strategie 1 | 1: 6, 2: 7, 3: 4 |
| anforderungsbereich | 6 | 84,2 % | zwei 4, drei 4, eins 1 | eins 4, drei 1 | 1: 4, 2: 2 |
| kompetenzbereich | 17 | 55,3 % | erkenntnisgewinnung 6, kommunikation 5, personal-sozial 4, bewertung 4, fachwissen 3, gestaltung 2 | gestaltung 8, personal-sozial 6, erkenntnisgewinnung 5, fachwissen 5, bewertung 3 | 1: 6, 2: 9, 3: 2 |
| facharbeitsweise | 24 | 36,8 % | rechnen-beweisen 5, berufspraxis 4, gespraech 4, textarbeit 4, quellenarbeit 3, sprachpraxis 2, werken-gestalten 2, modellieren 2, bewegungspraxis 2, recherche 2, spiel 2, experiment 1 | bewegungspraxis 13, experiment 12, rechnen-beweisen 11, quellenarbeit 9, textarbeit 8, gespraech 8, werken-gestalten 6, spiel 4, sprachpraxis 4, recherche 3, berufspraxis 1 | 1: 10, 2: 4, 3: 10 |
| aktivitaet | 7 | 81,6 % | interaktiv 7, aktiv 2, konstruktiv 1 | aufnehmend 7 | 1: 6, 2: 1 |
| rolle | 14 | 63,2 % | moderieren 8, begleiten 6, anleiten 3, erklaeren 2 | erklaeren 9, moderieren 3, anleiten 1 | 1: 12, 2: 2 |
| input | 5 | 86,8 % | kurz 5, keiner 4, ausfuehrlich 1 | ausfuehrlich 4, keiner 1 | 1: 3, 2: 2 |
| uebung | 10 | 73,7 % | wiederholt 8, keine 1, einmal 1 | keine 8, wiederholt 1 | 1: 4, 2: 6 |
| transfer | 10 | 73,7 % | neu 5, aehnlich 4, keiner 2 | keiner 6, neu 2 | 1: 6, 2: 3, 3: 1 |
| komplexitaet | 8 | 78,9 % | vernetzt 5, mehrschrittig 3, einfach 2 | einfach 5, vernetzt 2, mehrschrittig 1 | 1: 5, 2: 3 |
| kreativitaet | 5 | 86,8 % | eigenes 2, wiedergabe 2, abwandlung 2 | wiedergabe 2, eigenes 2 | 1: 2, 2: 3 |
| perspektiven | 7 | 81,6 % | mehrere 6, rollenuebernahme 1 | eine 5 | 1: 4, 2: 2, 3: 1 |
| strittigkeit | 12 | 68,4 % | unstrittig 8, deutbar 3, strittig 2 | strittig 8, unstrittig 4, deutbar 1 | 1: 8, 2: 3, 3: 1 |
| diskurs | 8 | 78,9 % | austausch 4, argumentieren 3, keiner 2 | keiner 5, argumentieren 2 | 1: 7, 3: 1 |
| reflexion | 7 | 81,6 % | vorgehen 7, ergebnis 3 | keine 7 | 1: 7 |
| entdeckbarkeit | 8 | 78,9 % | erschliessbar 4, setzung 3 | setzung 5, erschliessbar 3 | 1: 2, 2: 6 |
| praxis | 14 | 63,2 % | praktisch 8, echt 6, nachgestellt 5, theoretisch 1 | theoretisch 13, nachgestellt 2, praktisch 1, echt 1 | 1: 9, 2: 5 |
| produktart | 11 | 71,1 % | text 5, loesung 3, werkstueck 3, digital 3, urteil 3, praesentation 1, keines 1, auffuehrung 1, notiz 1 | auffuehrung 6, werkstueck 6, keines 5, urteil 4, loesung 2, notiz 1, text 1 | 1: 8, 2: 2, 3: 1 |
| granularitaet | 12 | 68,4 % | doppelstunde 10, mehrere-termine 9, projekt 5, teilstunde 1, einzelstunde 1 | teilstunde 10, projekt 2, mehrere-termine 2, einzelstunde 2, doppelstunde 1 | 1: 9, 2: 2, 3: 1 |
| stoffumfang | 2 | 94,7 % | themenfeld 2, thema 2 | einzelaspekt 2 | 1: 1, 2: 1 |
| anwendungsfeld | 8 | 78,9 % | alltag 5, beruf 3, gesellschaft 2 | keiner 5, beruf 2 | 1: 7, 3: 1 |
| aufhaenger | 11 | 71,1 % | leitfrage 6, auftrag 4, phaenomen 2 | phaenomen 3, geschichte 2, keiner 1, auftrag 1 | 1: 8, 2: 3 |
| erfahrungslernen | 6 | 84,2 % | erleben 5, ausprobieren 3 | keines 6 | 1: 3, 2: 3 |
| aktivierung | 4 | 89,5 % | ja 4 | nein 2 | 1: 4 |
| fehlvorstellungen | 5 | 86,8 % | ja 5 | nein 2 | 1: 2, 2: 2, 3: 1 |
| unterstuetzung | 2 | 94,7 % | hilfen 2, eng 2 | gering 2 | 1: 1, 2: 1 |
| differenzierung | 3 | 92,1 % | niveaus 3, individuell 3 | keine 3 | 1: 1, 2: 1, 3: 1 |
| heterogenitaet | 2 | 94,7 % | verschieden 2 | aehnlich 1 | 1: 1, 2: 1 |
| selbststaendigkeit | 6 | 84,2 % | hoch 5, mittel 2, gering 1 | gering 5, hoch 1 | 1: 3, 2: 3 |
| rueckmeldung | 10 | 73,7 % | lehrkraft 6, peer 5, selbst 3 | lehrkraft 1 | 1: 9, 3: 1 |
| affektives-ziel | 9 | 76,3 % | gemeinschaft 6, selbstvertrauen 4, haltung 3, interesse 2 | keines 3, gemeinschaft 1 | 1: 7, 2: 2 |
| sprachanforderung | 8 | 78,9 % | viel-text 4, gering 3, argumentation 3, fachsprache 1 | gering 5, viel-text 3, argumentation 2, fachsprache 1 | 1: 4, 2: 3, 3: 1 |
| konzentration | 3 | 92,1 % | kurz 2, lang 1 | lang 2, kurz 1 | 1: 2, 2: 1 |
| motivation | 1 | 97,4 % | gering 1 |  | 1: 1 |
| verfahren | 11 | 71,1 % | projekt 3, schreibwerkstatt 2, erkundung 1, experiment 1, flipped 1, kooperativ 1, rollenspiel 1, spiel 1, debatte 1 | vortrag 10, debatte 6, experiment 6, rollenspiel 4, projekt 2, stationen 2, schreibwerkstatt 1, flipped 1 | 1: 2, 2: 2, 3: 7 |
| phasenfolge | 1 | 97,4 % | vollstaendig 1 |  | 1: 1 |
| arbeitsteilung | 3 | 92,1 % | geteilt 3 |  | 1: 1, 2: 2 |
| zerlegbarkeit | 1 | 97,4 % | teilbar 1 | ganz 1 | 2: 1 |
| lernort | 6 | 84,2 % | fachraum 4, aussen 2, bewegungsraum 2 | online 4, klassenraum 2, bewegungsraum 1 | 1: 2, 2: 2, 3: 2 |
| material | 18 | 52,6 % | aufgaben 6, gegenstaende 5, text 4, karten-spiel 3, bild-film 3, ohne 2, digital 2 | ohne 6, text 6, karten-spiel 5, gegenstaende 4, aufgaben 2, bild-film 1, digital 1 | 1: 11, 2: 7 |
| gruppengroesse | 3 | 92,1 % | klein 3 | einzeln 2, gross 1 | 1: 2, 2: 1 |
| gruppensituation | 4 | 89,5 % | vertraut 2, neu 1, konflikt 1 | konflikt 2, neu 1 | 1: 2, 2: 2 |
| nachbereitung | 2 | 94,7 % | ja 2 |  | 1: 2 |
| oeffentlichkeit | 1 | 97,4 % | oeffentlich 1 | niemand 1 | 1: 1 |
| vorgaben | 2 | 94,7 % | keine 1, pruefung 1 | pruefung 1, keine 1 | 1: 1, 3: 1 |
| foerderbedarf | 2 | 94,7 % | ja 2 | nein 1 | 1: 1, 2: 1 |
| sicherheit | 3 | 92,1 % | ja 3 |  | 1: 3 |
| aufwand | 2 | 94,7 % | hoch 2 | gering 2 | 1: 2 |
| personal | 0 | 100,0 % |  |  |  |
| vorliebe | 7 | 81,6 % | bewegt 4, spielerisch 3, strukturiert 1, offen 1 | ruhig 5, offen 1, spielerisch 1 | 1: 4, 2: 2, 3: 1 |

### P1 (15 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| lernprozess | 0,0 % | begriffsaufbau 6 (40,0 %), urteilen 3 (20,0 %), fertigkeit 2 (13,3 %), erfahrung 2 (13,3 %), werkverstehen 1 (6,7 %), gestalten 1 (6,7 %) |
| wissensart | 0,0 % | konzept 6 (40,0 %), verfahren 4 (26,7 %), fakten 2 (13,3 %), haltung 2 (13,3 %), koerperlich 1 (6,7 %) |
| anforderungsbereich | 0,0 % | zwei 6 (40,0 %), drei 5 (33,3 %), eins 4 (26,7 %) |
| kompetenzbereich | 0,0 % | kommunikation 4 (26,7 %), erkenntnisgewinnung 4 (26,7 %), fachwissen 4 (26,7 %), bewertung 2 (13,3 %), gestaltung 1 (6,7 %) |
| facharbeitsweise | 6,7 % | experiment 4 (26,7 %), textarbeit 2 (13,3 %), recherche 2 (13,3 %), spiel 2 (13,3 %), werken-gestalten 1 (6,7 %), gespraech 1 (6,7 %), sprachpraxis 1 (6,7 %), berufspraxis 1 (6,7 %) |
| aktivitaet | 0,0 % | konstruktiv 7 (46,7 %), aktiv 4 (26,7 %), aufnehmend 2 (13,3 %), interaktiv 2 (13,3 %) |
| rolle | 13,3 % | begleiten 8 (53,3 %), anleiten 2 (13,3 %), moderieren 2 (13,3 %), erklaeren 1 (6,7 %) |
| input | 33,3 % | kurz 5 (33,3 %), ausfuehrlich 3 (20,0 %), keiner 2 (13,3 %) |
| uebung | 53,3 % | einmal 4 (26,7 %), keine 2 (13,3 %), wiederholt 1 (6,7 %) |
| transfer | 66,7 % | aehnlich 2 (13,3 %), neu 2 (13,3 %), keiner 1 (6,7 %) |
| komplexitaet | 13,3 % | mehrschrittig 7 (46,7 %), vernetzt 5 (33,3 %), einfach 1 (6,7 %) |
| kreativitaet | 13,3 % | wiedergabe 7 (46,7 %), eigenes 4 (26,7 %), abwandlung 2 (13,3 %) |
| perspektiven | 73,3 % | eine 2 (13,3 %), mehrere 1 (6,7 %), rollenuebernahme 1 (6,7 %) |
| strittigkeit | 13,3 % | unstrittig 9 (60,0 %), strittig 3 (20,0 %), deutbar 1 (6,7 %) |
| diskurs | 33,3 % | keiner 4 (26,7 %), austausch 4 (26,7 %), argumentieren 2 (13,3 %) |
| reflexion | 66,7 % | ergebnis 5 (33,3 %) |
| entdeckbarkeit | 46,7 % | erschliessbar 6 (40,0 %), setzung 2 (13,3 %) |
| praxis | 0,0 % | theoretisch 10 (66,7 %), praktisch 2 (13,3 %), echt 2 (13,3 %), nachgestellt 1 (6,7 %) |
| produktart | 6,7 % | urteil 4 (26,7 %), notiz 3 (20,0 %), text 3 (20,0 %), auffuehrung 1 (6,7 %), praesentation 1 (6,7 %), loesung 1 (6,7 %), werkstueck 1 (6,7 %) |
