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
| KP1.jsonl | 5 / 38 | claude-opus-5-6 | medium | 5 | 302 | 2026-12-26 14:42:46 | 2026-12-26 14:43:18 | 9741 (3976) | 0 | 0 | 55,0 % | `a2f7e4b0240625a1e9d1e07fa076baada96b5bfea004cf31c0638d1afe428062` |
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

### KP1 (5 Zeilen)

| Merkmal | Ketten mit Angabe | ohne Angabe | typische Werte | unpassende Werte | Gewichte |
|---|---:|---:|---|---|---|
| ausgangspunkt | 4 | 20,0 % | sachfrage 2, koennen 2, lernstand 1 | streitfrage 4, werk 4, vorhaben 2, sachfrage 1, erfahrung 1 | 1: 3, 2: 1 |
| arbeitsgegenstand | 5 | 0,0 % | sachinformation 2, aufgaben 2, koerper 1, sprache 1 | positionen 4, koerper 3, eigenes-erleben 2, eigenes-produkt 1, quelle-daten 1, sachinformation 1, werk-medium 1 | 1: 2, 2: 2, 3: 1 |
| hauptarbeitsform | 5 | 0,0 % | zuhoeren-erarbeiten 3, ueben-anwenden 3, trainieren 1, austauschen-reflektieren 1 | diskutieren-abwaegen 4, rollenspiel-planspiel 3, gestalten-bauen 2, lesen-deuten 2, trainieren 2, experimentieren 1, recherchieren-praesentieren 1, erkunden 1 | 1: 3, 3: 2 |
| stundenprodukt | 3 | 40,0 % | keines 1, loesung 1, ergebnissicherung 1 | urteil 3, gemeinsames-vorhaben 1, eigenes-werk 1, keines 1 | 1: 2, 2: 1 |
| stundenfunktion | 5 | 0,0 % | ueben 3, einfuehrung 3, erarbeitung 2, pruefungsvorbereitung 1, vertiefung 1 | pruefungsvorbereitung 2, transfer 1, diagnose 1 | 1: 4, 2: 1 |
| sozialform | 1 | 80,0 % | gruppen-arbeitsteilig 1, gruppen-gleich 1 | einzeln 1, plenum 1 | 3: 1 |
| vorlauf | 0 | 100,0 % |  |  |  |
| zielart | 4 | 20,0 % | prozeduren 2, fakten 1, bewegung 1, konzepte 1 | urteilen 4, gestalten 3, bewegung 2, rezeption 2, erfahrung 2, problemloesen 1, fakten 1, konzepte 1 | 1: 1, 3: 3 |
| handlung | 4 | 20,0 % | act.execute_procedure 2, act.recall 1, act.perform_movement 1, act.explain 1 | act.judge 3, act.investigate 2, act.negotiate 2, act.create 1, act.read 1, act.write 1, act.perform_movement 1 | 1: 1, 3: 3 |
| lernzielniveau | 4 | 20,0 % | anwenden 3, erinnern 1, verstehen 1 | bewerten 4, erschaffen 3, analysieren 1 | 1: 2, 2: 1, 3: 1 |
| weltbezug | 0 | 100,0 % |  |  |  |
| repraesentation | 1 | 80,0 % | enaktiv 1 | symbolisch 1 | 2: 1 |
| vorwissen | 0 | 100,0 % |  |  |  |
| ansatz | 4 | 20,0 % | uebung 3, instruktion 3, kooperativ 1 | forschend 3, diskurs 3, offen 2, kreativ 1, instruktion 1 | 1: 2, 2: 1, 3: 1 |
| anleitung | 3 | 40,0 % | explizit 2, geleitet 2 | offen 3 | 1: 1, 2: 2 |
| reihenfolge | 3 | 40,0 % | erklaerung-zuerst 2, erkunden-zuerst 1 | erkunden-zuerst 2, aufgabe-zuerst 1, nur-anwendung 1, erklaerung-zuerst 1 | 1: 2, 2: 1 |
| sicherung | 2 | 60,0 % | vergleich-dann-einzeln 1, vor-anwendung 1 | nach-anwendung 1, rueckmeldung-ueberarbeitung 1 | 1: 1, 3: 1 |
| zusammenarbeit | 1 | 80,0 % | strukturiert 1 | keine 1 | 3: 1 |
| problemstruktur | 3 | 40,0 % | eine-loesung 3 | offen 3, keine-loesung 2, mehrere-loesungen 1 | 1: 3 |
| beurteilung | 2 | 60,0 % | lernstand 2, pruefung 1 |  | 1: 2 |
| entscheidungsrecht | 0 | 100,0 % |  |  |  |
| anlass | 0 | 100,0 % |  |  |  |
| lernprozess | 3 | 40,0 % | fertigkeit 2, begriffsaufbau 1 | urteilen 3, werkverstehen 2, erfahrung 2, begriffsaufbau 1, gestalten 1 | 1: 1, 2: 2 |
| wissensart | 4 | 20,0 % | verfahren 2, fakten 1, koerperlich 1, konzept 1 | koerperlich 3, haltung 3, strategie 1, verfahren 1, fakten 1, konzept 1 | 1: 1, 3: 3 |
| anforderungsbereich | 1 | 80,0 % | eins 1 | drei 1 | 2: 1 |
| kompetenzbereich | 2 | 60,0 % | fachwissen 1, kommunikation 1, personal-sozial 1 | bewertung 1, gestaltung 1, personal-sozial 1 | 1: 2 |
| facharbeitsweise | 2 | 60,0 % | bewegungspraxis 1, berufspraxis 1, rechnen-beweisen 1 | quellenarbeit 2, textarbeit 1, recherche 1, gespraech 1, bewegungspraxis 1 | 1: 1, 3: 1 |
| aktivitaet | 1 | 80,0 % | interaktiv 1 | aufnehmend 1 | 2: 1 |
| rolle | 3 | 40,0 % | anleiten 2, begleiten 1, moderieren 1, erklaeren 1 | moderieren 2, erklaeren 1 | 1: 3 |
| input | 1 | 80,0 % | keiner 1, kurz 1 | ausfuehrlich 1 | 1: 1 |
| uebung | 4 | 20,0 % | wiederholt 3, einmal 1 | keine 3 | 1: 1, 2: 3 |
| transfer | 3 | 40,0 % | aehnlich 2, keiner 1 | neu 1 | 1: 3 |
| komplexitaet | 2 | 60,0 % | einfach 1, mehrschrittig 1 | vernetzt 1 | 1: 1, 2: 1 |
| kreativitaet | 1 | 80,0 % | wiedergabe 1 | eigenes 1 | 2: 1 |
| perspektiven | 1 | 80,0 % | mehrere 1 |  | 1: 1 |
| strittigkeit | 3 | 40,0 % | unstrittig 3 | strittig 3, deutbar 1 | 1: 3 |
| diskurs | 2 | 60,0 % | keiner 1, austausch 1 | argumentieren 1, keiner 1 | 1: 2 |
| reflexion | 0 | 100,0 % |  |  |  |
| entdeckbarkeit | 3 | 40,0 % | setzung 2, erschliessbar 1 | erschliessbar 2, setzung 1 | 1: 1, 2: 2 |
| praxis | 1 | 80,0 % | praktisch 1 | theoretisch 1 | 2: 1 |
| produktart | 0 | 100,0 % |  |  |  |
| granularitaet | 1 | 80,0 % | einzelstunde 1, doppelstunde 1 | projekt 1, mehrere-termine 1 | 1: 1 |
| stoffumfang | 0 | 100,0 % |  |  |  |
| anwendungsfeld | 0 | 100,0 % |  |  |  |
| aufhaenger | 1 | 80,0 % | leitfrage 1 |  | 1: 1 |
| erfahrungslernen | 0 | 100,0 % |  |  |  |
| aktivierung | 0 | 100,0 % |  |  |  |
| fehlvorstellungen | 0 | 100,0 % |  |  |  |
| unterstuetzung | 0 | 100,0 % |  |  |  |
| differenzierung | 0 | 100,0 % |  |  |  |
| heterogenitaet | 0 | 100,0 % |  |  |  |
| selbststaendigkeit | 0 | 100,0 % |  |  |  |
| rueckmeldung | 2 | 60,0 % | peer 2, lehrkraft 1 |  | 1: 2 |
| affektives-ziel | 1 | 80,0 % | gemeinschaft 1 |  | 1: 1 |
| sprachanforderung | 1 | 80,0 % | gering 1 | viel-text 1, argumentation 1 | 1: 1 |
| konzentration | 0 | 100,0 % |  |  |  |
| motivation | 0 | 100,0 % |  |  |  |
| verfahren | 1 | 80,0 % | kooperativ 1 | vortrag 1 | 3: 1 |
| phasenfolge | 0 | 100,0 % |  |  |  |
| arbeitsteilung | 1 | 80,0 % | geteilt 1 |  | 2: 1 |
| zerlegbarkeit | 1 | 80,0 % | teilbar 1 | ganz 1 | 2: 1 |
| lernort | 1 | 80,0 % | bewegungsraum 1, fachraum 1 | online 1 | 3: 1 |
| material | 3 | 40,0 % | karten-spiel 1, gegenstaende 1, ohne 1, aufgaben 1 | text 1 | 1: 3 |
| gruppengroesse | 1 | 80,0 % | klein 1 | einzeln 1 | 2: 1 |
| gruppensituation | 0 | 100,0 % |  |  |  |
| nachbereitung | 0 | 100,0 % |  |  |  |
| oeffentlichkeit | 0 | 100,0 % |  |  |  |
| vorgaben | 0 | 100,0 % |  |  |  |
| foerderbedarf | 0 | 100,0 % |  |  |  |
| sicherheit | 1 | 80,0 % | ja 1 |  | 1: 1 |
| aufwand | 0 | 100,0 % |  |  |  |
| personal | 0 | 100,0 % |  |  |  |
| vorliebe | 1 | 80,0 % | bewegt 1 | ruhig 1 | 2: 1 |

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
