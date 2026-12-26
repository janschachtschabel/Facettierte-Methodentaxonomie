# Lesungen zum Messplan Parameterlisten (26.12.2026)

Ohne Texte. `fall` ist die Kennung aus training-paket-2026-12-25 (bei KP die Ketten-ID). Außer TZ, TZH und TK: kein Testfall und kein Fall
mit dem Text eines Testfalls. Aufrufe über `claude -p` ohne Werkzeuge. Zeiten in MEZ. Keine Deutung.

- alle: 2.518 Trainingsfälle (2.028 WLO, 490 geschriebene), dieselben wie bei den sieben Merkmalskandidaten.
- dev (D1, D2): die 400 WLO-Fälle der Fehleranalyse vom 26.12.
- stabil (S…): 200 Fälle aus alle, Zufall mit Seed 77.
- TZ, TZH, TK: **die 710 Testfälle** (470 WLO, 240 geschriebene), Auftrag TEST-AUFTRAG.md. Nur zur Messung: nie ins Training, nichts
  an ihnen auswählen. `anweisung-Z.md`: Z-AUFTRAG.md (acht Merkmale); TK mit anweisung-K.md (erste und zweite Kette).
- HP1, HP2, HP3, HS6, HS7, HN (Haiku an Trainingsfällen): Teil A die 400 dev-Fälle (ohne HN, dort liegt D2 vor), Teil B 1.000 weitere
  aus alle ohne dev (random.Random(711).sample). HP wie P1 bis P3. `anweisung-S6.md`: die sechs Merkmale, wie bei merkmale-uebrige.
  `anweisung-S7.md`: die sieben Merkmalskandidaten (anweisung-A.md der Trainingslesung). HN: anweisung-N.md.
- HZ: nach der Formprobe auf neuen Auftrag abgebrochen (15 von 2.518), durch die Läufe oben ersetzt.
- HM, SM, M (Block M, Merkmale für Methoden; Auftrag und Werte: Branch janschachtschabel/project-thread-ws62by, 74747f5b,
  evaluation/methodenwahl/merkmale/, hier `anweisung-M.md`): HM die 400 dev-Fälle mit Haiku, SM die 200 Fälle von SP1 und M alle 2.518
  mit Sonnet.
- HK (Haiku), SKD (Sonnet): erste und zweite Kette an den 400 dev-Fällen mit `anweisung-K.md`, Format wie K.jsonl.
- Seeds: Mischung der sortierten Kennungen je Lauf.
- `anweisung-K.md`: unverändert aus der getrennten Kettenlesung (38 Ketten). `anweisung-KP.md`: profil-AUFTRAG.md und darunter
  profil-erlaubt.json. `anweisung-N.md`: llm/neun-merkmale-grundlage-AUFTRAG.md. P1 bis P3: die Dateien im Ordner darüber.

## Läufe

| Datei | Zeilen / Soll | Modell | Aufwand | je Aufruf | Seed | Beginn | Ende | Tokens (davon Ausgabe) | ungültige Antworten | verworfene Werte | Wochenkontingent danach | SHA-256 |
|---|---:|---|---|---:|---:|---|---|---:|---:|---:|---:|---|
| K.jsonl | 2518 / 2518 | claude-opus-5-6 | low | 20 | 301 | 2026-12-26 14:41:52 | 2026-12-26 15:10:46 | 1182410 (103786) | 0 | 0 | 56,0 % | `eabaf2619743f4e510594ab23c838fe36f25e77ff412f9d206902d21e874f086` |
| KP1.jsonl | 38 / 38 | claude-opus-5-6 | medium | 5 | 302 | 2026-12-26 14:42:46 | 2026-12-26 15:12:53 | 76243 (30060) | 0 | 0 | 56,0 % | `6fe95897da1c5aa5f716b46b8f4273a50b45c61ef161dc535e3cbc5d3b704fa9` |
| KP2.jsonl | 38 / 38 | claude-opus-5-6 | medium | 5 | 303 | 2026-12-26 15:12:57 | 2026-12-26 15:16:29 | 79500 (33286) | 0 | 0 | 56,0 % | `e3505ec76f590e6da1a3272074dd67ad2d0fd1c091bc8acd7ab7515f97cde2a6` |
| P1.jsonl | 2518 / 2518 | claude-sonnet-5-6 | low | 15 | 311 | 2026-12-26 14:43:19 | 2026-12-26 15:52:50 | 1608430 (580670) | 0 | 0 | 57,0 % | `0c4a276ac7c25ce2d1938b97893e1089a3c7fb87277f05e0f92100c29efa49e7` |
| P2.jsonl | 2518 / 2518 | claude-sonnet-5-6 | low | 15 | 312 | 2026-12-26 15:52:54 | 2026-12-26 16:06:40 | 1136316 (307083) | 0 | 0 | 58,0 % | `d052c4ab0a63619981af3c216fb1aa411baa1762ba7f66abcc24e6799509f012` |
| P3.jsonl | 2518 / 2518 | claude-sonnet-5-6 | low | 15 | 313 | 2026-12-26 16:07:05 | 2026-12-26 16:20:21 | 1114008 (260608) | 0 | 0 | 58,0 % | `0f43229e5fa90376527b509d43ec4db9dde543e3169bcd4a4c5e43a34e8ccef3` |
| N.jsonl | 2518 / 2518 | claude-sonnet-5-6 | low | 20 | 321 | 2026-12-26 16:20:26 | 2026-12-26 17:01:41 | 1745009 (458472) | 0 | 0 | 59,0 % | `a75e9f5196033d678bb9a7e4ae3e96ad7ace80ae63710b960c7c45f5cd1f6b65` |
| SK.jsonl | 200 / 200 | claude-opus-5-6 | low | 20 | 401 | 2026-12-26 17:01:48 | 2026-12-26 17:02:49 | 93756 (8259) | 0 | 0 | 59,0 % | `f4e0b07e30c880d68710000bd45badb6e3ad2c781c6c8af2e0af3f2e583ad7a8` |
| SP1.jsonl | 200 / 200 | claude-sonnet-5-6 | low | 15 | 411 | 2026-12-26 17:02:55 | 2026-12-26 17:07:05 | 129784 (45762) | 0 | 0 | 59,0 % | `5d86450c64c8f8747f76f27bf1eace5f87e779b83b3206ef98e412b230950dc8` |
| SP2.jsonl | 200 / 200 | claude-sonnet-5-6 | low | 15 | 412 | 2026-12-26 17:07:48 | 2026-12-26 17:10:05 | 90592 (23118) | 0 | 0 | 59,0 % | `d930e7724c3a6549e07daff98e1130b31da318191c2a31a9e204b7a0e08056eb` |
| SP3.jsonl | 200 / 200 | claude-sonnet-5-6 | low | 15 | 413 | 2026-12-26 17:10:09 | 2026-12-26 17:11:32 | 90675 (21278) | 0 | 0 | 59,0 % | `dcf1d0e442b1b5f80a8051b05b1db26bb9b910fff2b760f9874eb1d9b1332a0f` |
| D1.jsonl | 400 / 400 | claude-opus-5-6 | low | 20 | 501 | 2026-12-26 17:11:39 | 2026-12-26 17:19:59 | 286236 (78779) | 0 | 0 | 59,0 % | `eaf26c2d6e455a0f93957db96553daa7d3000946063002f7698e7ea293878dbc` |
| D2.jsonl | 400 / 400 | claude-haiku-5-5 | low | 20 | 502 | 2026-12-26 17:20:04 | 2026-12-26 17:35:25 | 452131 (237135) | 4 | 0 | 60,0 % | `67e3b8f864acfa5983170465c2399f1d494313a9269f0075dac42ae09d17190c` |
| TZ.jsonl (Testfälle) | 710 / 710 | claude-sonnet-5-6 | low | 15 | 601 | 2026-12-26 17:36:54 | 2026-12-26 17:43:36 | 397732 (96625) | 0 | 0 | 60,0 % | `ba9d2b3e1415bf8c89e5fc4ac5ba6b3c81205b7c678eaa550a090a717ff49707` |
| TZH.jsonl (Testfälle) | 710 / 710 | claude-haiku-5-5 | low | 15 | 602 | 2026-12-26 17:43:40 | 2026-12-26 17:48:24 | 513345 (204632) | 16 | 0 | 60,0 % | `7b360ccd82d73d3221ce752000cbb357ebac1f6963869dfb8f1239a247974689` |
| TK.jsonl (Testfälle) | 710 / 710 | claude-opus-5-6 | low | 20 | 603 | 2026-12-26 17:48:27 | 2026-12-26 17:51:10 | 395153 (29537) | 0 | 0 | 60,0 % | `23122dcea2bcda43cad79471428cb1e99c3053c66e491e4bb63158c0c04a652d` |
| HZ.jsonl | 15 / 2518 | claude-haiku-5-5 | low | 15 | 702 | 2026-12-26 19:26:18 | 2026-12-26 19:26:45 | 11076 (6086) | 0 | 0 | 61,0 % | `2228c8627a8b5db3d488ff884bd8da020bfa8e3322ecb426ce068ea6be667337` |
| HP1.jsonl | 1400 / 1400 | claude-haiku-5-5 | low | 15 | 721 | 2026-12-26 19:28:01 | 2026-12-26 21:21:32 | 1339531 (750180) | 18 | 0 | 64,0 % | `45256a7ff2f7ed0db85d58f84e4c8755cdd8ba8a7216db5063ac48e7d6bb27f3` |
| HP2.jsonl | 400 / 1400 | claude-haiku-5-5 | low | 15 | 722 | 2026-12-26 19:37:47 | 2026-12-26 19:44:42 | 261941 (117193) | 23 | 0 | 62,0 % | `d1d739af783e6c4bd39377b7733b8405c329caa7e57d3b7543d26260d3a78c10` |
| HP3.jsonl | 400 / 1400 | claude-haiku-5-5 | low | 15 | 723 | 2026-12-26 19:44:47 | 2026-12-26 19:49:20 | 268445 (99608) | 77 | 0 | 62,0 % | `abd73e13f6f1e5bf70ed0d61a38769405435a355c2238da1af585eba0a95ce78` |
| HS6.jsonl | 400 / 1400 | claude-haiku-5-5 | low | 20 | 724 | 2026-12-26 19:49:24 | 2026-12-26 19:55:02 | 389253 (255080) | 10 | 0 | 62,0 % | `0ee12e76a0741c21d9f00b644dd9d237ff3fab6f77bdbd2554b1127cd5acaa36` |
| HS7.jsonl | 400 / 1400 | claude-haiku-5-5 | low | 20 | 725 | 2026-12-26 19:55:06 | 2026-12-26 19:57:34 | 217449 (94292) | 9 | 0 | 62,0 % | `749035197113438a668e0a22b3bff46abb8e3ffc9349dc206faefc45abc98b86` |
| HM.jsonl | 400 / 400 | claude-haiku-5-5 | low | 15 | 733 | 2026-12-26 19:39:54 | 2026-12-26 20:01:12 | 314914 (147281) | 8 | 0 | 62,0 % | `b4ba0de1f365ffe76d8dae41f79ff34b86f8af381dcc358710e839cb7c508247` |
| SM.jsonl | 200 / 200 | claude-sonnet-5-6 | low | 15 | 732 | 2026-12-26 20:20:58 | 2026-12-26 20:22:27 | 111696 (30221) | 0 | 0 | 63,0 % | `c348630be50a953568849e67107b809c7fcff5ecad5e34e05320a89d781d1032` |
| M.jsonl | 2518 / 2518 | claude-sonnet-5-6 | low | 15 | 731 | 2026-12-26 20:22:30 | 2026-12-26 20:34:42 | 1382950 (373846) | 5 | 0 | 63,0 % | `20376bdbcb47fd0fd9110f4c0c1a3ef6386911036494f76a909933b8ae0ba8ba` |
| HK.jsonl | 400 / 400 | claude-haiku-5-5 | low | 20 | 771 | 2026-12-26 23:00:08 | 2026-12-26 23:01:42 | 196839 (16915) | 1 | 0 | 66,0 % | `d9fb0b4531d245d1c739bb5239ffded3d5410164d946559c78840631f02bf826` |
| SKD.jsonl | 400 / 400 | claude-sonnet-5-6 | low | 20 | 772 | 2026-12-26 23:01:46 | 2026-12-26 23:03:38 | 197247 (22798) | 0 | 0 | 66,0 % | `ffd03ca163e77cad7567c11a7917e4a00e9d7df881d3ad75c58fa487524a5b63` |

## Anweisungen

| Datei | SHA-256 |
|---|---|
| anweisung-K.md | `1dec4399ee74725ebfff49af7dd0b988d935917c72c987c7d5816bf15b358ff0` |
| anweisung-KP.md | `1383b5b7de873574b15bb744d495b935ed48d2715f516d47aac9632b50d32e1f` |
| anweisung-P1.md | `021b5f4046dcffa24c66d135ca766eeb3c10d703a2169f0ef3ca3bd80b8c465e` |
| anweisung-P2.md | `0a33acd724997f1a4f5e14f1b8ba2ee8d87119cf5c24f017a4f69e84fdccb4ed` |
| anweisung-P3.md | `5f90c29fbb63e9b77b27472f22ca6f013c86d12e4be9bf2216b12dd9e461c2e5` |
| anweisung-N.md | `53154cfa4983f510a92163b2a5f062a3e6728db668ce4d3bd0a9a907c60a1c3c` |
| anweisung-Z.md | `9f4a509013c48506876e1f0690ccf98e43f906551b67c4e43702438d72f78cbd` |
| anweisung-S6.md | `a71fb5e45123925054fe45bc3c61066bef50b7cb086ee73cf1cc7010fcbfd5b6` |
| anweisung-S7.md | `fd83b8e544cb83f18774a5eaa9ea7eebe8e604b8dfdc4fb46e0a039a928b56f3` |
| anweisung-M.md | `3a91837f1e129bf13b75c704440b0196e7ca07c23e49e547e01d6b71642f3609` |

## Übereinstimmung der Zweitlesungen

### K gegen SK (200 Fälle)

| Merkmal | gleich | Kappa |
|---|---:|---:|
| kette | 91,0 % | 0,90 |
| zweite | 70,0 % | 0,68 |

### P1 gegen SP1 (200 Fälle)

| Merkmal | gleich | Kappa |
|---|---:|---:|
| lernprozess | 89,0 % | 0,86 |
| wissensart | 95,5 % | 0,93 |
| anforderungsbereich | 90,0 % | 0,84 |
| kompetenzbereich | 89,0 % | 0,87 |
| facharbeitsweise | 89,5 % | 0,88 |
| aktivitaet | 81,5 % | 0,74 |
| rolle | 89,5 % | 0,84 |
| input | 83,0 % | 0,74 |
| uebung | 75,5 % | 0,63 |
| transfer | 80,5 % | 0,67 |
| komplexitaet | 83,0 % | 0,75 |
| kreativitaet | 78,0 % | 0,69 |
| perspektiven | 85,5 % | 0,75 |
| strittigkeit | 82,5 % | 0,75 |
| diskurs | 93,5 % | 0,90 |
| reflexion | 90,5 % | 0,75 |
| entdeckbarkeit | 76,0 % | 0,58 |
| praxis | 88,0 % | 0,81 |
| produktart | 87,5 % | 0,85 |

### P2 gegen SP2 (200 Fälle)

| Merkmal | gleich | Kappa |
|---|---:|---:|
| granularitaet | 88,0 % | 0,83 |
| stoffumfang | 91,5 % | 0,84 |
| anwendungsfeld | 87,0 % | 0,83 |
| aufhaenger | 85,0 % | 0,79 |
| erfahrungslernen | 80,0 % | 0,71 |
| aktivierung | 92,5 % | 0,84 |
| fehlvorstellungen | 99,5 % | 0,80 |
| unterstuetzung | 91,5 % | 0,74 |
| differenzierung | 76,0 % | 0,53 |
| heterogenitaet | 99,5 % | 0,95 |
| selbststaendigkeit | 98,5 % | 0,25 |
| rueckmeldung | 92,0 % | 0,69 |
| affektives-ziel | 88,0 % | 0,68 |
| sprachanforderung | 78,5 % | 0,70 |
| konzentration | 92,5 % | 0,45 |
| motivation | 99,5 % | 0,66 |

### P3 gegen SP3 (200 Fälle)

| Merkmal | gleich | Kappa |
|---|---:|---:|
| verfahren | 89,5 % | 0,84 |
| phasenfolge | 88,0 % | 0,75 |
| arbeitsteilung | 82,0 % | 0,70 |
| zerlegbarkeit | 77,5 % | 0,64 |
| lernort | 72,0 % | 0,58 |
| material | 92,0 % | 0,90 |
| gruppengroesse | 72,5 % | 0,46 |
| gruppensituation | 96,5 % | 0,35 |
| nachbereitung | 97,0 % | 0,71 |
| oeffentlichkeit | 88,5 % | 0,77 |
| vorgaben | 100,0 % | 1,00 |
| foerderbedarf | 100,0 % | 1,00 |
| sicherheit | 98,0 % | 0,70 |
| aufwand | 99,5 % | 0,66 |
| personal | 100,0 % | 1,00 |
| vorliebe | 96,0 % | 0,80 |

### M gegen SM (200 Fälle)

| Merkmal | gleich | Kappa |
|---|---:|---:|
| interaktion | 89,0 % | 0,86 |
| sozialformwechsel | 89,0 % | 0,80 |
| informationsverteilung | 83,0 % | 0,76 |
| lernendenrolle | 82,5 % | 0,70 |
| lernwegorganisation | 81,0 % | 0,74 |
| abhaengigkeit | 86,0 % | 0,80 |
| ausdruck | 88,0 % | 0,85 |
| darstellungsform | 89,0 % | 0,83 |
| bewegungsmuster | 86,5 % | 0,76 |
| zusammenfuehrung | 93,0 % | 0,83 |
| beteiligung | 82,0 % | 0,67 |
| gruppenbildung | 88,0 % | 0,76 |
| regelung | 83,0 % | 0,75 |
| rueckmeldeform | 91,5 % | 0,71 |
| ergebnistraeger | 93,0 % | 0,89 |

### K gegen HK (400 Fälle)

| Merkmal | gleich | Kappa |
|---|---:|---:|
| kette | 58,5 % | 0,56 |
| zweite | 25,8 % | 0,22 |

### K gegen SKD (400 Fälle)

| Merkmal | gleich | Kappa |
|---|---:|---:|
| kette | 85,5 % | 0,84 |
| zweite | 54,8 % | 0,52 |

### KP1 gegen KP2

Paare aus Kette und Merkmal: in einem der Durchgänge 935, in beiden 699 (74,8 %). Von den gemeinsamen: gleiches Gewicht 83,0 %, gleiche typische Werte 83,4 %, mindestens ein typischer Wert gemeinsam 99,4 %.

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

### KP2 (38 Zeilen)

| Merkmal | Ketten mit Angabe | ohne Angabe | typische Werte | unpassende Werte | Gewichte |
|---|---:|---:|---|---|---|
| ausgangspunkt | 32 | 15,8 % | vorhaben 7, koennen 7, sachfrage 7, erfahrung 5, lernstand 5, problemfall 5, streitfrage 3, werk 3 | werk 24, streitfrage 17, koennen 14, vorhaben 13, lernstand 11, sachfrage 7, erfahrung 5, problemfall 2 | 1: 12, 2: 14, 3: 6 |
| arbeitsgegenstand | 36 | 5,3 % | aufgaben 9, fall-problem 6, sachinformation 6, eigenes-produkt 5, eigenes-erleben 4, eigenes-lernen 4, koerper 3, sprache 3, positionen 3, quelle-daten 3, versuch 2, werk-medium 2, ort-umgebung 1, produkte-anderer 1 | koerper 21, werk-medium 17, versuch 17, positionen 16, eigenes-erleben 13, aufgaben 12, quelle-daten 10, ort-umgebung 7, sprache 6, sachinformation 4, eigenes-produkt 3, fall-problem 1 | 1: 6, 2: 15, 3: 15 |
| hauptarbeitsform | 37 | 2,6 % | ueben-anwenden 12, austauschen-reflektieren 5, zuhoeren-erarbeiten 5, gestalten-bauen 4, lesen-deuten 4, erkunden 3, sprechen-ueben 2, diskutieren-abwaegen 2, experimentieren 2, trainieren 2, recherchieren-praesentieren 2, rollenspiel-planspiel 2, spielen-regeln 1 | trainieren 20, experimentieren 19, gestalten-bauen 17, diskutieren-abwaegen 15, lesen-deuten 15, rollenspiel-planspiel 12, zuhoeren-erarbeiten 12, ueben-anwenden 8, erkunden 7, spielen-regeln 6, recherchieren-praesentieren 5, sprechen-ueben 3, austauschen-reflektieren 2 | 1: 7, 2: 14, 3: 16 |
| stundenprodukt | 29 | 23,7 % | ergebnissicherung 12, loesung 11, keines 5, eigenes-werk 5, gemeinsames-vorhaben 4, urteil 4 | eigenes-werk 17, urteil 15, gemeinsames-vorhaben 12, keines 12, loesung 9, ergebnissicherung 3 | 1: 19, 2: 6, 3: 4 |
| stundenfunktion | 21 | 44,7 % | erarbeitung 11, ueben 7, einfuehrung 7, transfer 3, vertiefung 3, diagnose 2, pruefungsvorbereitung 2 | pruefungsvorbereitung 8, diagnose 8, einfuehrung 7, ueben 5, transfer 4, erarbeitung 2, vertiefung 1 | 1: 12, 2: 6, 3: 3 |
| sozialform | 17 | 55,3 % | gruppen-gleich 7, partner 6, einzeln 5, plenum 4, gruppen-arbeitsteilig 4, stationen 1 | einzeln 9, plenum 6, stationen 5, gruppen-arbeitsteilig 4 | 1: 11, 2: 5, 3: 1 |
| vorlauf | 3 | 92,1 % | keiner 2, selbstlernphase 1 | selbstlernphase 2, keiner 1 | 1: 2, 3: 1 |
| zielart | 36 | 5,3 % | prozeduren 11, konzepte 11, handlung 7, problemloesen 6, erfahrung 5, urteilen 5, gestalten 4, fakten 3, rezeption 2, bewegung 1, kondition 1, simulation 1 | kondition 20, bewegung 18, fakten 17, gestalten 16, urteilen 15, rezeption 13, erfahrung 12, prozeduren 9, konzepte 4, simulation 4, problemloesen 1 | 1: 13, 2: 10, 3: 13 |
| handlung | 37 | 2,6 % | act.execute_procedure 10, act.explain 8, act.monitor_adjust 8, act.compare 7, act.plan 7, act.negotiate 6, act.recall 6, act.judge 6, act.explore 5, act.investigate 5, act.describe 5, act.observe 4, act.listen_watch 4, act.ask 4, act.justify 4, act.analyse 4, act.present 3, act.create 3, act.give_feedback 3, act.read 3, act.perform_movement 2, act.write 1 | act.perform_movement 15, act.perform_artistic 13, act.create 11, act.recall 11, act.negotiate 10, act.judge 9, act.execute_procedure 8, act.investigate 7, act.read 5, act.write 4, act.listen_watch 4, act.explore 4, act.translate 4, act.analyse 3, act.justify 1 | 1: 13, 2: 16, 3: 8 |
| lernzielniveau | 23 | 39,5 % | anwenden 10, verstehen 5, bewerten 5, erschaffen 4, analysieren 4, erinnern 3 | erinnern 13, erschaffen 10, bewerten 9, verstehen 4, analysieren 2, anwenden 1 | 1: 12, 2: 9, 3: 2 |
| weltbezug | 9 | 76,3 % | andere 4, selbst 4, gesellschaft 3, gegenstand 1 | gegenstand 5, selbst 2, andere 1, gesellschaft 1 | 1: 7, 2: 2 |
| repraesentation | 6 | 84,2 % | enaktiv 6 | symbolisch 5 | 1: 2, 2: 3, 3: 1 |
| vorwissen | 9 | 76,3 % | mittel 6, gering 4, hoch 4 | gering 4, hoch 3 | 1: 7, 2: 2 |
| ansatz | 28 | 26,3 % | uebung 8, instruktion 6, forschend 6, diagnose-feedback 5, kooperativ 4, offen 3, spiel-simulation 3, diskurs 2, digital-ki 2, reflexion 1, kreativ 1 | instruktion 15, kreativ 12, diskurs 11, uebung 10, forschend 8, spiel-simulation 7, offen 5, digital-ki 1, reflexion 1 | 1: 11, 2: 10, 3: 7 |
| anleitung | 12 | 68,4 % | explizit 8, geleitet 7, offen 3 | offen 9, explizit 3 | 1: 10, 2: 1, 3: 1 |
| reihenfolge | 18 | 52,6 % | erklaerung-zuerst 8, erkunden-zuerst 6, aufgabe-zuerst 5, nur-anwendung 2 | erklaerung-zuerst 10, erkunden-zuerst 8, nur-anwendung 6, aufgabe-zuerst 2 | 1: 8, 2: 6, 3: 4 |
| sicherung | 15 | 60,5 % | vergleich-dann-einzeln 5, rueckmeldung-ueberarbeitung 5, vor-anwendung 5, nach-anwendung 4 | vor-anwendung 6, rueckmeldung-ueberarbeitung 5, vergleich-dann-einzeln 2, nach-anwendung 1 | 1: 6, 2: 5, 3: 4 |
| zusammenarbeit | 8 | 78,9 % | gemeinschaft 4, strukturiert 3, keine 2, einfach 2 | keine 6, strukturiert 1, gemeinschaft 1 | 1: 6, 3: 2 |
| problemstruktur | 19 | 50,0 % | mehrere-loesungen 13, offen 9, eine-loesung 7, keine-loesung 2 | eine-loesung 11, keine-loesung 10, offen 6, mehrere-loesungen 1 | 1: 12, 2: 7 |
| beurteilung | 16 | 57,9 % | lernstand 10, rueckmeldung 3, pruefung 1 | pruefung 8, lernstand 2, rueckmeldung 1 | 1: 10, 2: 3, 3: 3 |
| entscheidungsrecht | 5 | 86,8 % | lernende 4, auswahl 2, lehrkraft 1 | lehrkraft 3, lernende 1 | 1: 2, 2: 2, 3: 1 |
| anlass | 10 | 73,7 % | vorhaben 4, gruppensituation 4, lebenssituation 4, werk 2, fachinhalt 1 | werk 8, gruppensituation 4, fachinhalt 3, vorhaben 3 | 1: 2, 2: 4, 3: 4 |
| lernprozess | 33 | 13,2 % | fertigkeit 12, begriffsaufbau 9, problemloesen 7, strategie 7, miteinander 6, urteilen 4, erfahrung 3, gestalten 3, werkverstehen 2 | werkverstehen 21, urteilen 17, gestalten 14, miteinander 14, fertigkeit 11, erfahrung 9, begriffsaufbau 8, problemloesen 4, strategie 2 | 1: 12, 2: 14, 3: 7 |
| wissensart | 19 | 50,0 % | verfahren 9, konzept 5, strategie 5, fakten 3, haltung 3, koerperlich 2 | koerperlich 14, haltung 11, fakten 10, verfahren 4, konzept 3, strategie 1 | 1: 7, 2: 7, 3: 5 |
| anforderungsbereich | 10 | 73,7 % | zwei 5, drei 5, eins 4 | eins 5, drei 3 | 1: 8, 2: 2 |
| kompetenzbereich | 21 | 44,7 % | personal-sozial 6, kommunikation 6, erkenntnisgewinnung 6, bewertung 5, fachwissen 4, gestaltung 2 | gestaltung 9, erkenntnisgewinnung 8, personal-sozial 8, bewertung 6, fachwissen 6 | 1: 13, 2: 7, 3: 1 |
| facharbeitsweise | 25 | 34,2 % | rechnen-beweisen 5, gespraech 4, berufspraxis 3, textarbeit 3, sprachpraxis 2, werken-gestalten 2, recherche 2, experiment 2, bewegungspraxis 2, quellenarbeit 2, spiel 2, modellieren 1 | experiment 15, bewegungspraxis 13, rechnen-beweisen 12, textarbeit 10, gespraech 8, quellenarbeit 8, spiel 7, werken-gestalten 6, sprachpraxis 5, recherche 1 | 1: 9, 2: 5, 3: 11 |
| aktivitaet | 9 | 76,3 % | interaktiv 6, konstruktiv 2, aktiv 2, aufnehmend 1 | aufnehmend 8 | 1: 7, 2: 2 |
| rolle | 20 | 47,4 % | begleiten 11, moderieren 8, anleiten 5, erklaeren 3 | erklaeren 13, moderieren 6, anleiten 4, begleiten 1 | 1: 17, 2: 3 |
| input | 12 | 68,4 % | kurz 11, keiner 8, ausfuehrlich 1 | ausfuehrlich 10, keiner 2 | 1: 10, 2: 2 |
| uebung | 14 | 63,2 % | wiederholt 11, einmal 2, keine 2 | keine 11, wiederholt 2 | 1: 7, 2: 7 |
| transfer | 9 | 76,3 % | neu 5, aehnlich 4, keiner 2 | keiner 5, neu 3 | 1: 6, 2: 2, 3: 1 |
| komplexitaet | 8 | 78,9 % | vernetzt 4, mehrschrittig 3, einfach 2 | einfach 5, vernetzt 2, mehrschrittig 1 | 1: 5, 2: 3 |
| kreativitaet | 5 | 86,8 % | eigenes 3, wiedergabe 2, abwandlung 1 | wiedergabe 3, eigenes 2 | 1: 3, 2: 2 |
| perspektiven | 6 | 84,2 % | mehrere 5, rollenuebernahme 1 | eine 6, rollenuebernahme 1 | 1: 3, 2: 2, 3: 1 |
| strittigkeit | 16 | 57,9 % | unstrittig 10, deutbar 4, strittig 2 | strittig 11, unstrittig 5, deutbar 2 | 1: 11, 2: 4, 3: 1 |
| diskurs | 11 | 71,1 % | austausch 5, keiner 3, argumentieren 3 | keiner 6, argumentieren 5 | 1: 8, 2: 2, 3: 1 |
| reflexion | 9 | 76,3 % | vorgehen 7, ergebnis 5, keine 1 | keine 8, vorgehen 1 | 1: 8, 2: 1 |
| entdeckbarkeit | 7 | 81,6 % | erschliessbar 5, setzung 2 | setzung 4, erschliessbar 2 | 1: 1, 2: 6 |
| praxis | 12 | 68,4 % | praktisch 7, echt 5, nachgestellt 4 | theoretisch 12, nachgestellt 2 | 1: 7, 2: 4, 3: 1 |
| produktart | 16 | 57,9 % | text 5, keines 4, werkstueck 4, digital 4, loesung 3, praesentation 3, urteil 3, notiz 1 | werkstueck 8, urteil 8, auffuehrung 6, keines 6, text 5, notiz 4, praesentation 2, loesung 2 | 1: 8, 2: 6, 3: 2 |
| granularitaet | 11 | 71,1 % | doppelstunde 9, mehrere-termine 8, projekt 4, teilstunde 1, einzelstunde 1 | teilstunde 10, projekt 2, doppelstunde 1, mehrere-termine 1, einzelstunde 1 | 1: 9, 2: 1, 3: 1 |
| stoffumfang | 3 | 92,1 % | themenfeld 2, einzelaspekt 1 | einzelaspekt 2, themenfeld 1 | 1: 2, 2: 1 |
| anwendungsfeld | 8 | 78,9 % | alltag 6, beruf 4, gesellschaft 2 | keiner 7, beruf 1, gesellschaft 1 | 1: 7, 3: 1 |
| aufhaenger | 10 | 73,7 % | auftrag 4, leitfrage 4, phaenomen 3 | phaenomen 3, geschichte 2, keiner 2, leitfrage 1, auftrag 1 | 1: 6, 2: 4 |
| erfahrungslernen | 8 | 78,9 % | erleben 5, ausprobieren 5, keines 1 | keines 6, ausprobieren 1, erleben 1 | 1: 6, 2: 2 |
| aktivierung | 5 | 86,8 % | ja 5 | nein 4 | 1: 5 |
| fehlvorstellungen | 8 | 78,9 % | ja 8 | nein 1 | 1: 5, 2: 2, 3: 1 |
| unterstuetzung | 3 | 92,1 % | eng 3, hilfen 2 | gering 3 | 1: 2, 2: 1 |
| differenzierung | 4 | 89,5 % | individuell 4, niveaus 4 | keine 3 | 1: 1, 2: 2, 3: 1 |
| heterogenitaet | 4 | 89,5 % | verschieden 4 | aehnlich 1 | 1: 3, 2: 1 |
| selbststaendigkeit | 6 | 84,2 % | hoch 5, mittel 2, gering 1 | gering 5, hoch 1 | 1: 2, 2: 4 |
| rueckmeldung | 9 | 76,3 % | lehrkraft 5, peer 4, selbst 3 | lehrkraft 2, peer 1 | 1: 6, 2: 2, 3: 1 |
| affektives-ziel | 10 | 73,7 % | gemeinschaft 7, interesse 4, selbstvertrauen 4, haltung 2 | keines 2, gemeinschaft 1 | 1: 8, 2: 2 |
| sprachanforderung | 10 | 73,7 % | viel-text 5, gering 4, argumentation 4, fachsprache 1 | gering 5, argumentation 4, viel-text 4, fachsprache 1 | 1: 7, 2: 2, 3: 1 |
| konzentration | 2 | 94,7 % | kurz 1, lang 1 | lang 1, kurz 1 | 1: 1, 3: 1 |
| motivation | 1 | 97,4 % | gering 1 |  | 1: 1 |
| verfahren | 10 | 73,7 % | schreibwerkstatt 2, projekt 2, erkundung 1, experiment 1, flipped 1, kooperativ 1, rollenspiel 1, spiel 1, debatte 1 | vortrag 9, debatte 7, experiment 7, schreibwerkstatt 3, rollenspiel 3, stationen 2, projekt 1, spiel 1 | 2: 3, 3: 7 |
| phasenfolge | 1 | 97,4 % | vollstaendig 1 |  | 1: 1 |
| arbeitsteilung | 3 | 92,1 % | geteilt 3 | gleich 1 | 1: 2, 2: 1 |
| zerlegbarkeit | 1 | 97,4 % | teilbar 1 | ganz 1 | 3: 1 |
| lernort | 6 | 84,2 % | fachraum 4, aussen 2, bewegungsraum 2 | online 4, klassenraum 2, fachraum 1, bewegungsraum 1 | 1: 2, 2: 2, 3: 2 |
| material | 18 | 52,6 % | aufgaben 6, text 5, gegenstaende 4, digital 3, karten-spiel 3, bild-film 3, ohne 1 | ohne 7, karten-spiel 7, text 5, gegenstaende 5, aufgaben 2, digital 2, bild-film 1 | 1: 11, 2: 6, 3: 1 |
| gruppengroesse | 3 | 92,1 % | klein 3, klasse 1 | einzeln 2, gross 1 | 1: 2, 2: 1 |
| gruppensituation | 4 | 89,5 % | konflikt 2, vertraut 2, neu 1 | konflikt 2, neu 1 | 1: 2, 2: 2 |
| nachbereitung | 1 | 97,4 % | ja 1 |  | 1: 1 |
| oeffentlichkeit | 3 | 92,1 % | klasse 2, oeffentlich 2 | niemand 2 | 1: 2, 2: 1 |
| vorgaben | 4 | 89,5 % | keine 2, pruefung 2 | pruefung 2, keine 1 | 1: 3, 3: 1 |
| foerderbedarf | 3 | 92,1 % | ja 3 | nein 1 | 1: 2, 2: 1 |
| sicherheit | 4 | 89,5 % | ja 4 |  | 1: 2, 2: 2 |
| aufwand | 4 | 89,5 % | hoch 4 | gering 4 | 1: 4 |
| personal | 0 | 100,0 % |  |  |  |
| vorliebe | 7 | 81,6 % | spielerisch 3, bewegt 3, ruhig 1, strukturiert 1 | ruhig 5, offen 1, spielerisch 1 | 1: 4, 2: 2, 3: 1 |

### P1 (2518 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| lernprozess | 0,8 % | begriffsaufbau 812 (32,2 %), fertigkeit 422 (16,8 %), urteilen 326 (12,9 %), werkverstehen 257 (10,2 %), erfahrung 251 (10,0 %), gestalten 235 (9,3 %), problemloesen 126 (5,0 %), miteinander 41 (1,6 %), strategie 28 (1,1 %) |
| wissensart | 2,8 % | konzept 1290 (51,2 %), verfahren 497 (19,7 %), haltung 347 (13,8 %), fakten 146 (5,8 %), strategie 89 (3,5 %), koerperlich 79 (3,1 %) |
| anforderungsbereich | 7,0 % | zwei 1270 (50,4 %), drei 718 (28,5 %), eins 353 (14,0 %) |
| kompetenzbereich | 5,5 % | fachwissen 728 (28,9 %), erkenntnisgewinnung 528 (21,0 %), bewertung 416 (16,5 %), gestaltung 259 (10,3 %), kommunikation 255 (10,1 %), personal-sozial 193 (7,7 %) |
| facharbeitsweise | 10,6 % | experiment 331 (13,1 %), textarbeit 323 (12,8 %), gespraech 281 (11,2 %), werken-gestalten 246 (9,8 %), quellenarbeit 237 (9,4 %), spiel 218 (8,7 %), recherche 162 (6,4 %), sprachpraxis 148 (5,9 %), rechnen-beweisen 134 (5,3 %), berufspraxis 61 (2,4 %), bewegungspraxis 58 (2,3 %), modellieren 53 (2,1 %) |
| aktivitaet | 9,1 % | konstruktiv 906 (36,0 %), interaktiv 781 (31,0 %), aktiv 555 (22,0 %), aufnehmend 48 (1,9 %) |
| rolle | 27,8 % | begleiten 1167 (46,3 %), moderieren 412 (16,4 %), anleiten 189 (7,5 %), erklaeren 51 (2,0 %) |
| input | 48,2 % | kurz 719 (28,6 %), keiner 347 (13,8 %), ausfuehrlich 239 (9,5 %) |
| uebung | 49,5 % | einmal 506 (20,1 %), keine 393 (15,6 %), wiederholt 373 (14,8 %) |
| transfer | 61,5 % | aehnlich 530 (21,0 %), neu 269 (10,7 %), keiner 171 (6,8 %) |
| komplexitaet | 11,8 % | vernetzt 1152 (45,8 %), mehrschrittig 846 (33,6 %), einfach 224 (8,9 %) |
| kreativitaet | 38,1 % | wiedergabe 823 (32,7 %), eigenes 490 (19,5 %), abwandlung 245 (9,7 %) |
| perspektiven | 55,7 % | mehrere 602 (23,9 %), eine 302 (12,0 %), rollenuebernahme 211 (8,4 %) |
| strittigkeit | 26,4 % | unstrittig 1031 (40,9 %), deutbar 447 (17,8 %), strittig 374 (14,9 %) |
| diskurs | 42,9 % | austausch 719 (28,6 %), argumentieren 368 (14,6 %), keiner 352 (14,0 %) |
| reflexion | 78,4 % | ergebnis 290 (11,5 %), vorgehen 212 (8,4 %), keine 43 (1,7 %) |
| entdeckbarkeit | 49,2 % | erschliessbar 1013 (40,2 %), setzung 266 (10,6 %) |
| praxis | 7,6 % | theoretisch 1339 (53,2 %), praktisch 530 (21,0 %), nachgestellt 317 (12,6 %), echt 140 (5,6 %) |
| produktart | 27,3 % | notiz 405 (16,1 %), loesung 317 (12,6 %), urteil 248 (9,8 %), werkstueck 175 (6,9 %), praesentation 172 (6,8 %), text 143 (5,7 %), digital 139 (5,5 %), auffuehrung 131 (5,2 %), keines 100 (4,0 %) |

### P2 (2518 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| granularitaet | 40,3 % | doppelstunde 649 (25,8 %), einzelstunde 598 (23,7 %), mehrere-termine 159 (6,3 %), teilstunde 80 (3,2 %), projekt 16 (0,6 %) |
| stoffumfang | 1,1 % | thema 1467 (58,3 %), einzelaspekt 899 (35,7 %), themenfeld 124 (4,9 %) |
| anwendungsfeld | 10,9 % | gesellschaft 795 (31,6 %), keiner 667 (26,5 %), alltag 568 (22,6 %), beruf 214 (8,5 %) |
| aufhaenger | 27,1 % | auftrag 992 (39,4 %), geschichte 401 (15,9 %), leitfrage 316 (12,5 %), phaenomen 112 (4,4 %), keiner 15 (0,6 %) |
| erfahrungslernen | 33,8 % | ausprobieren 966 (38,4 %), erleben 425 (16,9 %), keines 277 (11,0 %) |
| aktivierung | 65,9 % | ja 683 (27,1 %), nein 175 (6,9 %) |
| fehlvorstellungen | 97,3 % | ja 64 (2,5 %), nein 4 (0,2 %) |
| unterstuetzung | 79,5 % | hilfen 458 (18,2 %), eng 43 (1,7 %), gering 16 (0,6 %) |
| differenzierung | 64,4 % | keine 649 (25,8 %), individuell 193 (7,7 %), niveaus 54 (2,1 %) |
| heterogenitaet | 94,7 % | verschieden 119 (4,7 %), aehnlich 14 (0,6 %) |
| selbststaendigkeit | 97,3 % | hoch 32 (1,3 %), mittel 31 (1,2 %), gering 6 (0,2 %) |
| rueckmeldung | 85,5 % | peer 167 (6,6 %), selbst 152 (6,0 %), lehrkraft 46 (1,8 %) |
| affektives-ziel | 71,7 % | haltung 426 (16,9 %), keines 124 (4,9 %), gemeinschaft 68 (2,7 %), interesse 57 (2,3 %), selbstvertrauen 37 (1,5 %) |
| sprachanforderung | 37,5 % | argumentation 729 (29,0 %), fachsprache 503 (20,0 %), viel-text 178 (7,1 %), gering 165 (6,6 %) |
| konzentration | 91,5 % | kurz 158 (6,3 %), lang 55 (2,2 %) |
| motivation | 99,2 % | gering 16 (0,6 %), hoch 3 (0,1 %) |

### P3 (2518 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| verfahren | 2,3 % | keines 1290 (51,2 %), experiment 288 (11,4 %), anderes 169 (6,7 %), spiel 156 (6,2 %), kooperativ 130 (5,2 %), rollenspiel 123 (4,9 %), projekt 86 (3,4 %), stationen 49 (1,9 %), debatte 42 (1,7 %), vortrag 39 (1,5 %), erkundung 38 (1,5 %), schreibwerkstatt 28 (1,1 %), flipped 23 (0,9 %) |
| phasenfolge | 4,9 % | teilweise 1821 (72,3 %), keine 436 (17,3 %), vollstaendig 137 (5,4 %) |
| arbeitsteilung | 45,6 % | gleich 1097 (43,6 %), geteilt 273 (10,8 %) |
| zerlegbarkeit | 48,8 % | ganz 688 (27,3 %), teilbar 602 (23,9 %) |
| lernort | 50,4 % | klassenraum 606 (24,1 %), fachraum 465 (18,5 %), aussen 80 (3,2 %), bewegungsraum 52 (2,1 %), online 45 (1,8 %) |
| material | 19,1 % | gegenstaende 537 (21,3 %), digital 516 (20,5 %), text 476 (18,9 %), bild-film 307 (12,2 %), karten-spiel 103 (4,1 %), aufgaben 78 (3,1 %), ohne 21 (0,8 %) |
| gruppengroesse | 43,9 % | klasse 1345 (53,4 %), klein 46 (1,8 %), gross 16 (0,6 %), einzeln 6 (0,2 %) |
| gruppensituation | 96,5 % | vertraut 59 (2,3 %), neu 20 (0,8 %), konflikt 9 (0,4 %) |
| nachbereitung | 93,8 % | ja 143 (5,7 %), nein 14 (0,6 %) |
| oeffentlichkeit | 69,6 % | klasse 612 (24,3 %), niemand 103 (4,1 %), oeffentlich 50 (2,0 %) |
| vorgaben | 97,3 % | pruefung 39 (1,5 %), lehrplan 20 (0,8 %), keine 10 (0,4 %) |
| foerderbedarf | 95,5 % | ja 108 (4,3 %), nein 5 (0,2 %) |
| sicherheit | 94,4 % | ja 139 (5,5 %), nein 2 (0,1 %) |
| aufwand | 99,8 % | gering 4 (0,2 %) |
| personal | 99,0 % | team 18 (0,7 %), fachfremd 7 (0,3 %) |
| vorliebe | 88,8 % | spielerisch 134 (5,3 %), offen 50 (2,0 %), bewegt 49 (1,9 %), ruhig 26 (1,0 %), strukturiert 24 (1,0 %) |

### N (2518 Zeilen)

| Merkmal | ohne Angabe (Grundlage 0) | Werte |
|---|---:|---|
| ausgangspunkt | 2,6 % | sachfrage 1053 (41,8 %), koennen 390 (15,5 %), werk 277 (11,0 %), vorhaben 234 (9,3 %), erfahrung 205 (8,1 %), streitfrage 180 (7,1 %), problemfall 126 (5,0 %), lernstand 53 (2,1 %) |
| arbeitsgegenstand | 5,6 % | sachinformation 457 (18,1 %), versuch 340 (13,5 %), eigenes-produkt 285 (11,3 %), fall-problem 254 (10,1 %), aufgaben 240 (9,5 %), quelle-daten 221 (8,8 %), werk-medium 220 (8,7 %), eigenes-erleben 170 (6,8 %), positionen 127 (5,0 %), sprache 79 (3,1 %), koerper 61 (2,4 %), ort-umgebung 36 (1,4 %), produkte-anderer 15 (0,6 %), eigenes-lernen 13 (0,5 %) |
| hauptarbeitsform | 8,9 % | gestalten-bauen 368 (14,6 %), zuhoeren-erarbeiten 367 (14,6 %), lesen-deuten 282 (11,2 %), ueben-anwenden 281 (11,2 %), experimentieren 264 (10,5 %), recherchieren-praesentieren 173 (6,9 %), erkunden 166 (6,6 %), diskutieren-abwaegen 144 (5,7 %), rollenspiel-planspiel 140 (5,6 %), austauschen-reflektieren 140 (5,6 %), spielen-regeln 107 (4,2 %), trainieren 45 (1,8 %), sprechen-ueben 41 (1,6 %) |
| stundenprodukt | 23,1 % | ergebnissicherung 826 (32,8 %), eigenes-werk 513 (20,4 %), loesung 447 (17,8 %), keines 358 (14,2 %), urteil 324 (12,9 %), gemeinsames-vorhaben 50 (2,0 %) |
| stundenfunktion | 18,3 % | erarbeitung 1833 (72,8 %), ueben 228 (9,1 %), vertiefung 189 (7,5 %), transfer 120 (4,8 %), einfuehrung 99 (3,9 %), pruefungsvorbereitung 29 (1,2 %), diagnose 20 (0,8 %) |
| sozialform | 27,3 % | gruppen-gleich 717 (28,5 %), einzeln 683 (27,1 %), plenum 457 (18,1 %), partner 367 (14,6 %), gruppen-arbeitsteilig 240 (9,5 %), stationen 54 (2,1 %) |
| vorlauf | 8,2 % | keiner 2491 (98,9 %), selbstlernphase 27 (1,1 %) |
| zielart | 5,4 % | konzepte 845 (33,6 %), prozeduren 343 (13,6 %), urteilen 287 (11,4 %), erfahrung 218 (8,7 %), rezeption 209 (8,3 %), gestalten 198 (7,9 %), fakten 127 (5,0 %), problemloesen 92 (3,7 %), handlung 78 (3,1 %), simulation 64 (2,5 %), bewegung 40 (1,6 %), kondition 17 (0,7 %) |
| handlung | 9,9 % | act.investigate 325 (12,9 %), act.analyse 295 (11,7 %), act.create 289 (11,5 %), act.explain 280 (11,1 %), act.execute_procedure 261 (10,4 %), act.judge 167 (6,6 %), act.justify 105 (4,2 %), act.describe 95 (3,8 %), act.compare 85 (3,4 %), act.negotiate 75 (3,0 %), act.explore 72 (2,9 %), act.write 64 (2,5 %), act.listen_watch 60 (2,4 %), act.recall 58 (2,3 %), act.perform_movement 51 (2,0 %), act.perform_artistic 51 (2,0 %), act.read 51 (2,0 %), act.observe 41 (1,6 %), act.plan 36 (1,4 %), act.present 16 (0,6 %), act.give_feedback 14 (0,6 %), act.translate 11 (0,4 %), act.ask 10 (0,4 %), act.monitor_adjust 6 (0,2 %) |

### SK (200 Zeilen)

Ohne zweite Wahl: 2,0 %

| Kette | erste Wahl | zweite Wahl |
|---|---:|---:|
| konzeptaufbau | 22 (11,0 %) | 20 (10,0 %) |
| prozedur | 7 (3,5 %) | 14 (7,0 %) |
| problemloesen | 6 (3,0 %) | 9 (4,5 %) |
| faktenwissen | 3 (1,5 %) | 4 (2,0 %) |
| fuenf-e | 1 (0,5 %) | 10 (5,0 %) |
| pbl-siebensprung | 1 (0,5 %) | 0 (0,0 %) |
| direkte-instruktion | 1 (0,5 %) | 5 (2,5 %) |
| kooperatives-lernen | 8 (4,0 %) | 15 (7,5 %) |
| produktion | 17 (8,5 %) | 12 (6,0 %) |
| projektlernen | 1 (0,5 %) | 9 (4,5 %) |
| urteilsbildung | 10 (5,0 %) | 11 (5,5 %) |
| fertigkeit-bewegung | 3 (1,5 %) | 3 (1,5 %) |
| kondition-training | 1 (0,5 %) | 0 (0,0 %) |
| vollstaendige-handlung | 3 (1,5 %) | 2 (1,0 %) |
| experiment | 22 (11,0 %) | 3 (1,5 %) |
| sprechen | 2 (1,0 %) | 3 (1,5 %) |
| text-medienanalyse | 7 (3,5 %) | 21 (10,5 %) |
| diagnostizieren-foerdern | 2 (1,0 %) | 0 (0,0 %) |
| spielbasiert | 15 (7,5 %) | 4 (2,0 %) |
| design-zyklus | 3 (1,5 %) | 7 (3,5 %) |
| erfahrung | 8 (4,0 %) | 9 (4,5 %) |
| simulation | 6 (3,0 %) | 4 (2,0 %) |
| rezeption | 12 (6,0 %) | 3 (1,5 %) |
| aufgabenbasiert | 1 (0,5 %) | 1 (0,5 %) |
| quellenarbeit | 17 (8,5 %) | 5 (2,5 %) |
| peer-review-feedback | 3 (1,5 %) | 0 (0,0 %) |
| pruefungsvorbereitung | 2 (1,0 %) | 0 (0,0 %) |
| flipped-qa | 1 (0,5 %) | 0 (0,0 %) |
| sel-regulation | 0 (0,0 %) | 1 (0,5 %) |
| erkundung | 2 (1,0 %) | 1 (0,5 %) |
| recherche | 8 (4,0 %) | 2 (1,0 %) |
| auftakt | 1 (0,5 %) | 2 (1,0 %) |
| entscheiden | 0 (0,0 %) | 2 (1,0 %) |
| anwendung-sicherung-transfer | 2 (1,0 %) | 7 (3,5 %) |
| abgleich-einzelpruefung | 0 (0,0 %) | 2 (1,0 %) |
| diagnose-nachsteuerung | 0 (0,0 %) | 1 (0,5 %) |
| sicherung-vor-anwendung | 2 (1,0 %) | 4 (2,0 %) |
| angebot-unter-drei | 0 (0,0 %) | 0 (0,0 %) |

### SP1 (200 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| lernprozess | 0,5 % | begriffsaufbau 71 (35,5 %), fertigkeit 30 (15,0 %), werkverstehen 24 (12,0 %), gestalten 23 (11,5 %), urteilen 22 (11,0 %), erfahrung 18 (9,0 %), problemloesen 7 (3,5 %), strategie 4 (2,0 %) |
| wissensart | 2,5 % | konzept 109 (54,5 %), verfahren 37 (18,5 %), haltung 23 (11,5 %), fakten 12 (6,0 %), strategie 7 (3,5 %), koerperlich 7 (3,5 %) |
| anforderungsbereich | 5,0 % | zwei 109 (54,5 %), drei 55 (27,5 %), eins 26 (13,0 %) |
| kompetenzbereich | 8,0 % | fachwissen 59 (29,5 %), erkenntnisgewinnung 39 (19,5 %), gestaltung 30 (15,0 %), kommunikation 22 (11,0 %), bewertung 21 (10,5 %), personal-sozial 13 (6,5 %) |
| facharbeitsweise | 11,5 % | werken-gestalten 27 (13,5 %), experiment 25 (12,5 %), textarbeit 22 (11,0 %), quellenarbeit 21 (10,5 %), spiel 18 (9,0 %), gespraech 15 (7,5 %), sprachpraxis 11 (5,5 %), recherche 11 (5,5 %), berufspraxis 8 (4,0 %), rechnen-beweisen 8 (4,0 %), bewegungspraxis 6 (3,0 %), modellieren 5 (2,5 %) |
| aktivitaet | 13,0 % | konstruktiv 77 (38,5 %), interaktiv 56 (28,0 %), aktiv 37 (18,5 %), aufnehmend 4 (2,0 %) |
| rolle | 30,5 % | begleiten 93 (46,5 %), moderieren 28 (14,0 %), anleiten 14 (7,0 %), erklaeren 4 (2,0 %) |
| input | 49,5 % | kurz 49 (24,5 %), ausfuehrlich 27 (13,5 %), keiner 25 (12,5 %) |
| uebung | 50,5 % | einmal 43 (21,5 %), wiederholt 28 (14,0 %), keine 28 (14,0 %) |
| transfer | 55,5 % | aehnlich 52 (26,0 %), neu 25 (12,5 %), keiner 12 (6,0 %) |
| komplexitaet | 13,5 % | vernetzt 82 (41,0 %), mehrschrittig 71 (35,5 %), einfach 20 (10,0 %) |
| kreativitaet | 35,5 % | wiedergabe 67 (33,5 %), eigenes 36 (18,0 %), abwandlung 26 (13,0 %) |
| perspektiven | 59,5 % | mehrere 47 (23,5 %), eine 23 (11,5 %), rollenuebernahme 11 (5,5 %) |
| strittigkeit | 28,0 % | unstrittig 80 (40,0 %), deutbar 41 (20,5 %), strittig 23 (11,5 %) |
| diskurs | 48,0 % | austausch 53 (26,5 %), keiner 30 (15,0 %), argumentieren 21 (10,5 %) |
| reflexion | 77,5 % | ergebnis 20 (10,0 %), vorgehen 15 (7,5 %), keine 10 (5,0 %) |
| entdeckbarkeit | 52,0 % | erschliessbar 80 (40,0 %), setzung 16 (8,0 %) |
| praxis | 7,5 % | theoretisch 109 (54,5 %), praktisch 41 (20,5 %), nachgestellt 22 (11,0 %), echt 13 (6,5 %) |
| produktart | 28,5 % | notiz 30 (15,0 %), loesung 26 (13,0 %), werkstueck 20 (10,0 %), praesentation 14 (7,0 %), urteil 14 (7,0 %), digital 12 (6,0 %), text 11 (5,5 %), keines 9 (4,5 %), auffuehrung 7 (3,5 %) |

### SP2 (200 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| granularitaet | 36,0 % | einzelstunde 59 (29,5 %), doppelstunde 43 (21,5 %), mehrere-termine 18 (9,0 %), teilstunde 7 (3,5 %), projekt 1 (0,5 %) |
| stoffumfang | 0,0 % | thema 113 (56,5 %), einzelaspekt 78 (39,0 %), themenfeld 9 (4,5 %) |
| anwendungsfeld | 11,5 % | keiner 63 (31,5 %), gesellschaft 53 (26,5 %), alltag 43 (21,5 %), beruf 18 (9,0 %) |
| aufhaenger | 32,0 % | auftrag 74 (37,0 %), geschichte 28 (14,0 %), leitfrage 17 (8,5 %), phaenomen 15 (7,5 %), keiner 2 (1,0 %) |
| erfahrungslernen | 36,0 % | ausprobieren 72 (36,0 %), erleben 31 (15,5 %), keines 25 (12,5 %) |
| aktivierung | 69,0 % | ja 46 (23,0 %), nein 16 (8,0 %) |
| fehlvorstellungen | 99,0 % | ja 2 (1,0 %) |
| unterstuetzung | 82,5 % | hilfen 29 (14,5 %), eng 5 (2,5 %), gering 1 (0,5 %) |
| differenzierung | 66,0 % | keine 45 (22,5 %), individuell 18 (9,0 %), niveaus 5 (2,5 %) |
| heterogenitaet | 94,5 % | verschieden 10 (5,0 %), aehnlich 1 (0,5 %) |
| selbststaendigkeit | 99,0 % | mittel 2 (1,0 %) |
| rueckmeldung | 85,0 % | peer 18 (9,0 %), selbst 9 (4,5 %), lehrkraft 3 (1,5 %) |
| affektives-ziel | 78,0 % | haltung 26 (13,0 %), selbstvertrauen 5 (2,5 %), gemeinschaft 5 (2,5 %), keines 4 (2,0 %), interesse 4 (2,0 %) |
| sprachanforderung | 43,0 % | argumentation 50 (25,0 %), fachsprache 38 (19,0 %), gering 14 (7,0 %), viel-text 12 (6,0 %) |
| konzentration | 91,5 % | kurz 14 (7,0 %), lang 3 (1,5 %) |
| motivation | 99,5 % | gering 1 (0,5 %) |

### SP3 (200 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| verfahren | 0,5 % | keines 113 (56,5 %), experiment 24 (12,0 %), spiel 18 (9,0 %), anderes 11 (5,5 %), projekt 8 (4,0 %), rollenspiel 6 (3,0 %), kooperativ 6 (3,0 %), stationen 4 (2,0 %), vortrag 4 (2,0 %), erkundung 2 (1,0 %), debatte 1 (0,5 %), flipped 1 (0,5 %), schreibwerkstatt 1 (0,5 %) |
| phasenfolge | 2,0 % | teilweise 135 (67,5 %), keine 47 (23,5 %), vollstaendig 14 (7,0 %) |
| arbeitsteilung | 46,0 % | gleich 84 (42,0 %), geteilt 24 (12,0 %) |
| zerlegbarkeit | 47,0 % | ganz 62 (31,0 %), teilbar 44 (22,0 %) |
| lernort | 48,0 % | klassenraum 50 (25,0 %), fachraum 42 (21,0 %), bewegungsraum 6 (3,0 %), aussen 3 (1,5 %), online 3 (1,5 %) |
| material | 18,5 % | gegenstaende 51 (25,5 %), text 38 (19,0 %), digital 35 (17,5 %), bild-film 24 (12,0 %), karten-spiel 9 (4,5 %), aufgaben 4 (2,0 %), ohne 2 (1,0 %) |
| gruppengroesse | 35,0 % | klasse 124 (62,0 %), gross 4 (2,0 %), klein 2 (1,0 %) |
| gruppensituation | 97,0 % | vertraut 5 (2,5 %), neu 1 (0,5 %) |
| nachbereitung | 96,0 % | ja 8 (4,0 %) |
| oeffentlichkeit | 64,5 % | klasse 53 (26,5 %), niemand 11 (5,5 %), oeffentlich 7 (3,5 %) |
| vorgaben | 98,0 % | pruefung 3 (1,5 %), lehrplan 1 (0,5 %) |
| foerderbedarf | 96,5 % | ja 7 (3,5 %) |
| sicherheit | 97,0 % | ja 6 (3,0 %) |
| aufwand | 99,5 % | gering 1 (0,5 %) |
| personal | 99,5 % | team 1 (0,5 %) |
| vorliebe | 88,5 % | spielerisch 14 (7,0 %), bewegt 4 (2,0 %), ruhig 2 (1,0 %), offen 2 (1,0 %), strukturiert 1 (0,5 %) |

### D1 (400 Zeilen)

| Merkmal | ohne Angabe (Grundlage 0) | Werte |
|---|---:|---|
| ausgangspunkt | 0,0 % | sachfrage 171 (42,8 %), werk 53 (13,2 %), koennen 40 (10,0 %), vorhaben 38 (9,5 %), streitfrage 36 (9,0 %), erfahrung 29 (7,2 %), problemfall 28 (7,0 %), lernstand 5 (1,2 %) |
| arbeitsgegenstand | 0,0 % | sachinformation 83 (20,8 %), versuch 50 (12,5 %), eigenes-produkt 49 (12,2 %), werk-medium 46 (11,5 %), quelle-daten 33 (8,2 %), fall-problem 33 (8,2 %), positionen 32 (8,0 %), aufgaben 28 (7,0 %), eigenes-erleben 23 (5,8 %), sprache 12 (3,0 %), ort-umgebung 5 (1,2 %), koerper 3 (0,8 %), eigenes-lernen 3 (0,8 %) |
| hauptarbeitsform | 0,8 % | zuhoeren-erarbeiten 67 (16,8 %), gestalten-bauen 56 (14,0 %), lesen-deuten 48 (12,0 %), experimentieren 43 (10,8 %), diskutieren-abwaegen 33 (8,2 %), recherchieren-praesentieren 33 (8,2 %), rollenspiel-planspiel 25 (6,2 %), erkunden 23 (5,8 %), spielen-regeln 23 (5,8 %), ueben-anwenden 23 (5,8 %), austauschen-reflektieren 22 (5,5 %), sprechen-ueben 4 (1,0 %) |
| stundenprodukt | 8,0 % | ergebnissicherung 148 (37,0 %), eigenes-werk 85 (21,2 %), urteil 66 (16,5 %), loesung 52 (13,0 %), keines 44 (11,0 %), gemeinsames-vorhaben 5 (1,2 %) |
| stundenfunktion | 4,5 % | erarbeitung 301 (75,2 %), ueben 28 (7,0 %), vertiefung 24 (6,0 %), einfuehrung 24 (6,0 %), transfer 21 (5,2 %), pruefungsvorbereitung 1 (0,2 %), diagnose 1 (0,2 %) |
| sozialform | 17,8 % | gruppen-gleich 115 (28,8 %), einzeln 115 (28,8 %), plenum 79 (19,8 %), gruppen-arbeitsteilig 49 (12,2 %), partner 38 (9,5 %), stationen 4 (1,0 %) |
| vorlauf | 0,2 % | keiner 398 (99,5 %), selbstlernphase 2 (0,5 %) |
| zielart | 0,2 % | konzepte 150 (37,5 %), urteilen 59 (14,8 %), rezeption 36 (9,0 %), prozeduren 34 (8,5 %), gestalten 34 (8,5 %), erfahrung 31 (7,8 %), fakten 27 (6,8 %), problemloesen 16 (4,0 %), simulation 9 (2,2 %), bewegung 3 (0,8 %), handlung 1 (0,2 %) |
| handlung | 3,0 % | act.analyse 60 (15,0 %), act.investigate 51 (12,8 %), act.create 47 (11,8 %), act.judge 30 (7,5 %), act.explain 25 (6,2 %), act.compare 24 (6,0 %), act.justify 23 (5,8 %), act.execute_procedure 22 (5,5 %), act.explore 19 (4,8 %), act.recall 15 (3,8 %), act.read 13 (3,2 %), act.describe 12 (3,0 %), act.write 11 (2,8 %), act.listen_watch 10 (2,5 %), act.negotiate 9 (2,2 %), act.perform_artistic 8 (2,0 %), act.observe 6 (1,5 %), act.present 6 (1,5 %), act.plan 4 (1,0 %), act.perform_movement 3 (0,8 %), act.ask 2 (0,5 %) |

### D2 (400 Zeilen)

| Merkmal | ohne Angabe (Grundlage 0) | Werte |
|---|---:|---|
| ausgangspunkt | 1,2 % | sachfrage 177 (44,2 %), erfahrung 49 (12,2 %), streitfrage 42 (10,5 %), werk 42 (10,5 %), problemfall 34 (8,5 %), vorhaben 34 (8,5 %), koennen 19 (4,8 %), lernstand 3 (0,8 %) |
| arbeitsgegenstand | 0,2 % | sachinformation 77 (19,2 %), versuch 58 (14,5 %), werk-medium 44 (11,0 %), eigenes-produkt 41 (10,2 %), fall-problem 36 (9,0 %), quelle-daten 31 (7,8 %), positionen 30 (7,5 %), eigenes-erleben 28 (7,0 %), aufgaben 26 (6,5 %), sprache 14 (3,5 %), koerper 7 (1,8 %), ort-umgebung 5 (1,2 %), eigenes-lernen 3 (0,8 %) |
| hauptarbeitsform | 1,2 % | lesen-deuten 58 (14,5 %), gestalten-bauen 53 (13,2 %), zuhoeren-erarbeiten 44 (11,0 %), experimentieren 43 (10,8 %), recherchieren-praesentieren 42 (10,5 %), diskutieren-abwaegen 40 (10,0 %), austauschen-reflektieren 26 (6,5 %), ueben-anwenden 26 (6,5 %), erkunden 25 (6,2 %), rollenspiel-planspiel 18 (4,5 %), spielen-regeln 17 (4,2 %), sprechen-ueben 7 (1,8 %), trainieren 1 (0,2 %) |
| stundenprodukt | 8,5 % | ergebnissicherung 115 (28,8 %), keines 99 (24,8 %), eigenes-werk 91 (22,8 %), urteil 49 (12,2 %), loesung 43 (10,8 %), gemeinsames-vorhaben 3 (0,8 %) |
| stundenfunktion | 3,0 % | erarbeitung 300 (75,0 %), einfuehrung 35 (8,8 %), ueben 34 (8,5 %), vertiefung 19 (4,8 %), transfer 10 (2,5 %), pruefungsvorbereitung 1 (0,2 %), diagnose 1 (0,2 %) |
| sozialform | 14,2 % | einzeln 119 (29,8 %), plenum 97 (24,2 %), gruppen-gleich 96 (24,0 %), gruppen-arbeitsteilig 43 (10,8 %), partner 41 (10,2 %), stationen 4 (1,0 %) |
| vorlauf | 6,0 % | keiner 397 (99,2 %), selbstlernphase 3 (0,8 %) |
| zielart | 1,2 % | konzepte 130 (32,5 %), urteilen 57 (14,2 %), erfahrung 43 (10,8 %), prozeduren 39 (9,8 %), rezeption 35 (8,8 %), gestalten 33 (8,2 %), fakten 27 (6,8 %), problemloesen 20 (5,0 %), simulation 12 (3,0 %), bewegung 4 (1,0 %) |
| handlung | 1,5 % | act.create 49 (12,2 %), act.analyse 43 (10,8 %), act.investigate 36 (9,0 %), act.explain 35 (8,8 %), act.judge 32 (8,0 %), act.justify 31 (7,8 %), act.execute_procedure 23 (5,8 %), act.compare 20 (5,0 %), act.explore 17 (4,2 %), act.describe 17 (4,2 %), act.recall 16 (4,0 %), act.write 15 (3,8 %), act.listen_watch 13 (3,2 %), act.observe 13 (3,2 %), act.negotiate 8 (2,0 %), act.plan 7 (1,8 %), act.read 7 (1,8 %), act.perform_movement 7 (1,8 %), act.perform_artistic 4 (1,0 %), act.ask 4 (1,0 %), act.present 3 (0,8 %) |

### TZ (710 Zeilen, Testfälle)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| lernprozess | 0,6 % | begriffsaufbau 293 (41,3 %), urteilen 119 (16,8 %), fertigkeit 103 (14,5 %), erfahrung 57 (8,0 %), werkverstehen 46 (6,5 %), gestalten 45 (6,3 %), strategie 20 (2,8 %), problemloesen 15 (2,1 %), miteinander 8 (1,1 %) |
| wissensart | 6,3 % | konzept 383 (53,9 %), verfahren 143 (20,1 %), haltung 56 (7,9 %), strategie 34 (4,8 %), fakten 31 (4,4 %), koerperlich 18 (2,5 %) |
| kompetenzbereich | 4,8 % | fachwissen 255 (35,9 %), bewertung 128 (18,0 %), kommunikation 103 (14,5 %), erkenntnisgewinnung 95 (13,4 %), gestaltung 56 (7,9 %), personal-sozial 39 (5,5 %) |
| facharbeitsweise | 23,5 % | textarbeit 101 (14,2 %), gespraech 77 (10,8 %), recherche 67 (9,4 %), werken-gestalten 54 (7,6 %), quellenarbeit 45 (6,3 %), sprachpraxis 44 (6,2 %), spiel 38 (5,4 %), experiment 37 (5,2 %), rechnen-beweisen 24 (3,4 %), bewegungspraxis 22 (3,1 %), modellieren 20 (2,8 %), berufspraxis 14 (2,0 %) |
| strittigkeit | 15,1 % | unstrittig 317 (44,6 %), deutbar 176 (24,8 %), strittig 110 (15,5 %) |
| diskurs | 36,3 % | austausch 303 (42,7 %), argumentieren 136 (19,2 %), keiner 13 (1,8 %) |
| praxis | 10,3 % | theoretisch 409 (57,6 %), praktisch 109 (15,4 %), nachgestellt 78 (11,0 %), echt 41 (5,8 %) |
| verfahren | 0,3 % | keines 523 (73,7 %), rollenspiel 43 (6,1 %), kooperativ 34 (4,8 %), anderes 26 (3,7 %), experiment 22 (3,1 %), spiel 14 (2,0 %), projekt 12 (1,7 %), stationen 11 (1,5 %), erkundung 8 (1,1 %), vortrag 7 (1,0 %), debatte 3 (0,4 %), schreibwerkstatt 3 (0,4 %), flipped 2 (0,3 %) |

### TZH (710 Zeilen, Testfälle)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| lernprozess | 0,1 % | begriffsaufbau 248 (34,9 %), fertigkeit 119 (16,8 %), urteilen 101 (14,2 %), erfahrung 86 (12,1 %), werkverstehen 65 (9,2 %), problemloesen 39 (5,5 %), gestalten 24 (3,4 %), strategie 22 (3,1 %), miteinander 5 (0,7 %) |
| wissensart | 2,8 % | konzept 352 (49,6 %), verfahren 110 (15,5 %), haltung 82 (11,5 %), fakten 76 (10,7 %), strategie 48 (6,8 %), koerperlich 22 (3,1 %) |
| kompetenzbereich | 0,4 % | fachwissen 239 (33,7 %), bewertung 121 (17,0 %), kommunikation 114 (16,1 %), erkenntnisgewinnung 93 (13,1 %), personal-sozial 77 (10,8 %), gestaltung 63 (8,9 %) |
| facharbeitsweise | 13,9 % | textarbeit 157 (22,1 %), recherche 98 (13,8 %), werken-gestalten 63 (8,9 %), quellenarbeit 47 (6,6 %), experiment 47 (6,6 %), gespraech 45 (6,3 %), modellieren 39 (5,5 %), spiel 33 (4,6 %), sprachpraxis 29 (4,1 %), bewegungspraxis 25 (3,5 %), rechnen-beweisen 18 (2,5 %), berufspraxis 10 (1,4 %) |
| strittigkeit | 49,3 % | strittig 133 (18,7 %), deutbar 127 (17,9 %), unstrittig 100 (14,1 %) |
| diskurs | 43,4 % | austausch 256 (36,1 %), argumentieren 123 (17,3 %), keiner 23 (3,2 %) |
| praxis | 17,6 % | theoretisch 355 (50,0 %), nachgestellt 102 (14,4 %), praktisch 100 (14,1 %), echt 28 (3,9 %) |
| verfahren | 33,4 % | keines 300 (42,3 %), rollenspiel 36 (5,1 %), anderes 32 (4,5 %), kooperativ 32 (4,5 %), spiel 15 (2,1 %), experiment 13 (1,8 %), stationen 12 (1,7 %), projekt 12 (1,7 %), erkundung 11 (1,5 %), vortrag 4 (0,6 %), debatte 3 (0,4 %), flipped 2 (0,3 %), schreibwerkstatt 1 (0,1 %) |

### TK (710 Zeilen, Testfälle)

Ohne zweite Wahl: 4,1 %

| Kette | erste Wahl | zweite Wahl |
|---|---:|---:|
| konzeptaufbau | 155 (21,8 %) | 70 (9,9 %) |
| prozedur | 17 (2,4 %) | 30 (4,2 %) |
| problemloesen | 26 (3,7 %) | 18 (2,5 %) |
| faktenwissen | 16 (2,3 %) | 11 (1,5 %) |
| fuenf-e | 8 (1,1 %) | 44 (6,2 %) |
| pbl-siebensprung | 0 (0,0 %) | 4 (0,6 %) |
| direkte-instruktion | 5 (0,7 %) | 14 (2,0 %) |
| kooperatives-lernen | 37 (5,2 %) | 56 (7,9 %) |
| produktion | 36 (5,1 %) | 33 (4,6 %) |
| projektlernen | 7 (1,0 %) | 18 (2,5 %) |
| urteilsbildung | 55 (7,7 %) | 46 (6,5 %) |
| fertigkeit-bewegung | 18 (2,5 %) | 9 (1,3 %) |
| kondition-training | 1 (0,1 %) | 1 (0,1 %) |
| vollstaendige-handlung | 7 (1,0 %) | 11 (1,5 %) |
| experiment | 20 (2,8 %) | 11 (1,5 %) |
| sprechen | 27 (3,8 %) | 11 (1,5 %) |
| text-medienanalyse | 26 (3,7 %) | 37 (5,2 %) |
| diagnostizieren-foerdern | 1 (0,1 %) | 6 (0,8 %) |
| spielbasiert | 9 (1,3 %) | 13 (1,8 %) |
| design-zyklus | 5 (0,7 %) | 8 (1,1 %) |
| erfahrung | 38 (5,4 %) | 41 (5,8 %) |
| simulation | 26 (3,7 %) | 11 (1,5 %) |
| rezeption | 28 (3,9 %) | 29 (4,1 %) |
| aufgabenbasiert | 4 (0,6 %) | 17 (2,4 %) |
| quellenarbeit | 12 (1,7 %) | 13 (1,8 %) |
| peer-review-feedback | 13 (1,8 %) | 9 (1,3 %) |
| pruefungsvorbereitung | 2 (0,3 %) | 6 (0,8 %) |
| flipped-qa | 4 (0,6 %) | 1 (0,1 %) |
| sel-regulation | 2 (0,3 %) | 5 (0,7 %) |
| erkundung | 15 (2,1 %) | 6 (0,8 %) |
| recherche | 32 (4,5 %) | 28 (3,9 %) |
| auftakt | 32 (4,5 %) | 9 (1,3 %) |
| entscheiden | 11 (1,5 %) | 7 (1,0 %) |
| anwendung-sicherung-transfer | 10 (1,4 %) | 32 (4,5 %) |
| abgleich-einzelpruefung | 0 (0,0 %) | 1 (0,1 %) |
| diagnose-nachsteuerung | 0 (0,0 %) | 0 (0,0 %) |
| sicherung-vor-anwendung | 5 (0,7 %) | 15 (2,1 %) |
| angebot-unter-drei | 0 (0,0 %) | 0 (0,0 %) |

### HZ (15 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| lernprozess | 0,0 % | begriffsaufbau 5 (33,3 %), fertigkeit 4 (26,7 %), urteilen 2 (13,3 %), erfahrung 2 (13,3 %), werkverstehen 1 (6,7 %), gestalten 1 (6,7 %) |
| wissensart | 0,0 % | konzept 8 (53,3 %), fakten 3 (20,0 %), verfahren 2 (13,3 %), koerperlich 2 (13,3 %) |
| kompetenzbereich | 0,0 % | kommunikation 5 (33,3 %), fachwissen 5 (33,3 %), gestaltung 3 (20,0 %), bewertung 2 (13,3 %) |
| facharbeitsweise | 0,0 % | recherche 3 (20,0 %), bewegungspraxis 2 (13,3 %), textarbeit 2 (13,3 %), sprachpraxis 2 (13,3 %), quellenarbeit 1 (6,7 %), gespraech 1 (6,7 %), spiel 1 (6,7 %), experiment 1 (6,7 %), werken-gestalten 1 (6,7 %), modellieren 1 (6,7 %) |
| strittigkeit | 40,0 % | deutbar 5 (33,3 %), unstrittig 3 (20,0 %), strittig 1 (6,7 %) |
| diskurs | 6,7 % | austausch 8 (53,3 %), argumentieren 4 (26,7 %), keiner 2 (13,3 %) |
| praxis | 0,0 % | theoretisch 8 (53,3 %), nachgestellt 5 (33,3 %), praktisch 2 (13,3 %) |
| verfahren | 80,0 % | spiel 3 (20,0 %) |

### HP1 (1400 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| lernprozess | 0,4 % | begriffsaufbau 412 (29,4 %), fertigkeit 224 (16,0 %), werkverstehen 185 (13,2 %), urteilen 183 (13,1 %), erfahrung 160 (11,4 %), problemloesen 111 (7,9 %), gestalten 77 (5,5 %), miteinander 22 (1,6 %), strategie 20 (1,4 %) |
| wissensart | 5,3 % | konzept 682 (48,7 %), verfahren 241 (17,2 %), haltung 223 (15,9 %), fakten 102 (7,3 %), strategie 47 (3,4 %), koerperlich 31 (2,2 %) |
| anforderungsbereich | 5,4 % | zwei 830 (59,3 %), drei 283 (20,2 %), eins 212 (15,1 %) |
| kompetenzbereich | 2,9 % | fachwissen 443 (31,6 %), erkenntnisgewinnung 268 (19,1 %), bewertung 207 (14,8 %), personal-sozial 163 (11,6 %), kommunikation 145 (10,4 %), gestaltung 133 (9,5 %) |
| facharbeitsweise | 10,9 % | textarbeit 274 (19,6 %), experiment 178 (12,7 %), quellenarbeit 133 (9,5 %), werken-gestalten 132 (9,4 %), spiel 112 (8,0 %), recherche 108 (7,7 %), gespraech 89 (6,4 %), modellieren 58 (4,1 %), sprachpraxis 56 (4,0 %), rechnen-beweisen 48 (3,4 %), bewegungspraxis 32 (2,3 %), berufspraxis 27 (1,9 %) |
| aktivitaet | 6,0 % | konstruktiv 476 (34,0 %), aktiv 392 (28,0 %), interaktiv 359 (25,6 %), aufnehmend 89 (6,4 %) |
| rolle | 68,2 % | begleiten 180 (12,9 %), moderieren 115 (8,2 %), anleiten 81 (5,8 %), erklaeren 69 (4,9 %) |
| input | 75,8 % | kurz 189 (13,5 %), keiner 126 (9,0 %), ausfuehrlich 24 (1,7 %) |
| uebung | 77,9 % | wiederholt 155 (11,1 %), keine 95 (6,8 %), einmal 59 (4,2 %) |
| transfer | 76,8 % | aehnlich 174 (12,4 %), keiner 94 (6,7 %), neu 57 (4,1 %) |
| komplexitaet | 53,1 % | mehrschrittig 312 (22,3 %), vernetzt 208 (14,9 %), einfach 136 (9,7 %) |
| kreativitaet | 66,6 % | eigenes 216 (15,4 %), wiedergabe 156 (11,1 %), abwandlung 95 (6,8 %) |
| perspektiven | 59,2 % | mehrere 342 (24,4 %), eine 115 (8,2 %), rollenuebernahme 114 (8,1 %) |
| strittigkeit | 62,2 % | deutbar 193 (13,8 %), strittig 175 (12,5 %), unstrittig 161 (11,5 %) |
| diskurs | 43,5 % | austausch 474 (33,9 %), argumentieren 168 (12,0 %), keiner 149 (10,6 %) |
| reflexion | 76,8 % | keine 123 (8,8 %), ergebnis 121 (8,6 %), vorgehen 81 (5,8 %) |
| entdeckbarkeit | 57,2 % | erschliessbar 430 (30,7 %), setzung 169 (12,1 %) |
| praxis | 30,6 % | theoretisch 431 (30,8 %), praktisch 270 (19,3 %), nachgestellt 239 (17,1 %), echt 31 (2,2 %) |
| produktart | 27,8 % | notiz 219 (15,6 %), urteil 160 (11,4 %), loesung 137 (9,8 %), text 116 (8,3 %), keines 96 (6,9 %), praesentation 95 (6,8 %), werkstueck 90 (6,4 %), digital 60 (4,3 %), auffuehrung 38 (2,7 %) |

### HP2 (400 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| granularitaet | 23,8 % | einzelstunde 173 (43,2 %), doppelstunde 87 (21,8 %), mehrere-termine 20 (5,0 %), teilstunde 20 (5,0 %), projekt 5 (1,2 %) |
| stoffumfang | 0,8 % | thema 274 (68,5 %), einzelaspekt 110 (27,5 %), themenfeld 13 (3,2 %) |
| anwendungsfeld | 2,5 % | gesellschaft 138 (34,5 %), keiner 137 (34,2 %), alltag 94 (23,5 %), beruf 21 (5,2 %) |
| aufhaenger | 18,8 % | auftrag 122 (30,5 %), geschichte 58 (14,5 %), leitfrage 55 (13,8 %), keiner 53 (13,2 %), phaenomen 37 (9,2 %) |
| erfahrungslernen | 20,2 % | ausprobieren 179 (44,8 %), erleben 80 (20,0 %), keines 60 (15,0 %) |
| aktivierung | 59,2 % | ja 114 (28,5 %), nein 49 (12,2 %) |
| fehlvorstellungen | 93,5 % | ja 18 (4,5 %), nein 8 (2,0 %) |
| unterstuetzung | 47,5 % | hilfen 179 (44,8 %), gering 26 (6,5 %), eng 5 (1,2 %) |
| differenzierung | 55,2 % | keine 103 (25,8 %), individuell 49 (12,2 %), niveaus 27 (6,8 %) |
| heterogenitaet | 88,8 % | aehnlich 23 (5,8 %), verschieden 22 (5,5 %) |
| selbststaendigkeit | 47,0 % | mittel 147 (36,8 %), hoch 51 (12,8 %), gering 14 (3,5 %) |
| rueckmeldung | 43,0 % | peer 122 (30,5 %), selbst 73 (18,2 %), lehrkraft 33 (8,2 %) |
| affektives-ziel | 64,8 % | haltung 94 (23,5 %), interesse 23 (5,8 %), gemeinschaft 13 (3,2 %), selbstvertrauen 9 (2,2 %), keines 2 (0,5 %) |
| sprachanforderung | 23,5 % | argumentation 112 (28,0 %), gering 90 (22,5 %), fachsprache 76 (19,0 %), viel-text 28 (7,0 %) |
| konzentration | 57,2 % | kurz 101 (25,2 %), lang 70 (17,5 %) |
| motivation | 90,8 % | hoch 33 (8,2 %), gering 4 (1,0 %) |

### HP3 (400 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| verfahren | 22,0 % | keines 147 (36,8 %), experiment 42 (10,5 %), kooperativ 38 (9,5 %), spiel 29 (7,2 %), rollenspiel 12 (3,0 %), projekt 11 (2,8 %), debatte 9 (2,2 %), anderes 7 (1,8 %), vortrag 6 (1,5 %), stationen 6 (1,5 %), erkundung 2 (0,5 %), flipped 2 (0,5 %), schreibwerkstatt 1 (0,2 %) |
| phasenfolge | 19,5 % | teilweise 185 (46,2 %), keine 118 (29,5 %), vollstaendig 19 (4,8 %) |
| arbeitsteilung | 24,2 % | gleich 232 (58,0 %), geteilt 71 (17,8 %) |
| zerlegbarkeit | 53,8 % | teilbar 103 (25,8 %), ganz 82 (20,5 %) |
| lernort | 48,0 % | klassenraum 136 (34,0 %), fachraum 40 (10,0 %), online 17 (4,2 %), aussen 12 (3,0 %), bewegungsraum 3 (0,8 %) |
| material | 8,5 % | digital 101 (25,2 %), text 89 (22,2 %), bild-film 63 (15,8 %), gegenstaende 59 (14,8 %), karten-spiel 19 (4,8 %), ohne 18 (4,5 %), aufgaben 17 (4,2 %) |
| gruppengroesse | 23,2 % | einzeln 111 (27,8 %), klein 101 (25,2 %), klasse 95 (23,8 %) |
| gruppensituation | 80,2 % | vertraut 56 (14,0 %), neu 21 (5,2 %), konflikt 2 (0,5 %) |
| nachbereitung | 91,8 % | ja 25 (6,2 %), nein 8 (2,0 %) |
| oeffentlichkeit | 67,2 % | klasse 85 (21,2 %), niemand 43 (10,8 %), oeffentlich 3 (0,8 %) |
| vorgaben | 98,0 % | lehrplan 7 (1,8 %), pruefung 1 (0,2 %) |
| foerderbedarf | 98,5 % | ja 6 (1,5 %) |
| sicherheit | 96,2 % | ja 13 (3,2 %), nein 2 (0,5 %) |
| aufwand | 98,0 % | gering 4 (1,0 %), hoch 4 (1,0 %) |
| personal | 97,5 % | team 10 (2,5 %) |
| vorliebe | 89,2 % | spielerisch 22 (5,5 %), offen 10 (2,5 %), bewegt 6 (1,5 %), strukturiert 4 (1,0 %), ruhig 1 (0,2 %) |

### HS6 (400 Zeilen)

| Merkmal | ohne Angabe (null) | Werte (bei Listen jeder Wert) |
|---|---:|---|
| lernzielniveau | 1,0 % | bewerten 89 (22,2 %), analysieren 88 (22,0 %), verstehen 87 (21,8 %), erschaffen 56 (14,0 %), anwenden 56 (14,0 %), erinnern 20 (5,0 %) |
| weltbezug | 0,0 % | gegenstand 241 (60,2 %), gesellschaft 130 (32,5 %), selbst 67 (16,8 %), andere 33 (8,2 %) |
| repraesentation | 1,8 % | symbolisch 269 (67,2 %), ikonisch 155 (38,8 %), enaktiv 117 (29,2 %) |
| vorwissen | 71,2 % | mittel 91 (22,8 %), gering 23 (5,8 %), hoch 1 (0,2 %) |
| ansatz | 5,8 % | forschend 113 (28,2 %), diskurs 61 (15,2 %), kooperativ 47 (11,8 %), spiel-simulation 45 (11,2 %), kreativ 44 (11,0 %), digital-ki 41 (10,2 %), reflexion 32 (8,0 %), uebung 30 (7,5 %), instruktion 24 (6,0 %), visualisierung 22 (5,5 %), offen 14 (3,5 %) |
| anleitung | 0,0 % | geleitet 306 (76,5 %), explizit 51 (12,8 %), offen 43 (10,8 %) |

### HS7 (400 Zeilen)

| Merkmal | ohne Angabe (Grundlage 0) | Werte |
|---|---:|---|
| reihenfolge | 5,5 % | aufgabe-zuerst 127 (31,8 %), erkunden-zuerst 123 (30,8 %), erklaerung-zuerst 98 (24,5 %), nur-anwendung 30 (7,5 %), keine-angabe 22 (5,5 %) |
| sicherung | 78,2 % | keine-angabe 313 (78,2 %), nach-anwendung 43 (10,8 %), vergleich-dann-einzeln 19 (4,8 %), vor-anwendung 14 (3,5 %), rueckmeldung-ueberarbeitung 11 (2,8 %) |
| zusammenarbeit | 10,5 % | einfach 159 (39,8 %), keine 134 (33,5 %), strukturiert 53 (13,2 %), keine-angabe 42 (10,5 %), gemeinschaft 12 (3,0 %) |
| problemstruktur | 0,2 % | mehrere-loesungen 156 (39,0 %), eine-loesung 123 (30,8 %), offen 79 (19,8 %), keine-loesung 41 (10,2 %), keine-angabe 1 (0,2 %) |
| beurteilung | 96,5 % | keine-angabe 386 (96,5 %), lernstand 8 (2,0 %), pruefung 3 (0,8 %), rueckmeldung 3 (0,8 %) |
| entscheidungsrecht | 2,8 % | lehrkraft 262 (65,5 %), lernende 87 (21,8 %), auswahl 40 (10,0 %), keine-angabe 11 (2,8 %) |
| anlass | 0,0 % | fachinhalt 219 (54,8 %), werk 98 (24,5 %), lebenssituation 42 (10,5 %), vorhaben 24 (6,0 %), gruppensituation 17 (4,2 %) |

### HM (400 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| interaktion | 15,8 % | gemeinsam-loesen 132 (33,0 %), allein 115 (28,8 %), lehrkraft-klasse 39 (9,8 %), gegenueberstellung 25 (6,2 %), gegenseitig-erklaeren 15 (3,8 %), vortragen 8 (2,0 %), wechselnde-partner 3 (0,8 %) |
| sozialformwechsel | 72,8 % | gruppe-dann-plenum 42 (10,5 %), keiner 34 (8,5 %), allein-dann-austausch 21 (5,2 %), stufenweise 9 (2,2 %), neue-gruppen 3 (0,8 %) |
| informationsverteilung | 41,5 % | gleich 80 (20,0 %), verteilt 49 (12,2 %), selbst-erzeugt 44 (11,0 %), selbst-gesucht 28 (7,0 %), widerspruechlich 18 (4,5 %), ungeordnet 9 (2,2 %), an-orten 6 (1,5 %) |
| lernendenrolle | 75,2 % | keine 41 (10,2 %), figuren 31 (7,8 %), experten 21 (5,2 %), arbeitsrollen 5 (1,2 %), beobachtende 1 (0,2 %) |
| lernwegorganisation | 67,2 % | eigener-plan 36 (9,0 %), parallel 34 (8,5 %), gemeinsames-vorhaben 33 (8,2 %), gleichschritt 16 (4,0 %), runden 6 (1,5 %), stationen 6 (1,5 %) |
| abhaengigkeit | 73,0 % | hilfreich 41 (10,2 %), keine 38 (9,5 %), notwendig 29 (7,2 %) |
| ausdruck | 16,2 % | muendlich 96 (24,0 %), digital 73 (18,2 %), hantieren 61 (15,2 %), schriftlich 60 (15,0 %), bildlich 30 (7,5 %), koerperlich 15 (3,8 %) |
| darstellungsform | 61,8 % | text 52 (13,0 %), digital 35 (8,8 %), plakat-tafel 14 (3,5 %), netz 13 (3,2 %), gegenstand 12 (3,0 %), nichts 12 (3,0 %), liste-tabelle 11 (2,8 %), karten 4 (1,0 %) |
| bewegungsmuster | 85,2 % | sitzplatz 34 (8,5 %), kreis 10 (2,5 %), frei 9 (2,2 %), rundgang 4 (1,0 %), aufstellen 2 (0,5 %) |
| zusammenfuehrung | 64,5 % | vergleichen 38 (9,5 %), keine 30 (7,5 %), vorstellen 26 (6,5 %), einigen 19 (4,8 %), sammeln-ordnen 18 (4,5 %), zusammensetzen 8 (2,0 %), abstimmen 3 (0,8 %) |
| beteiligung | 84,8 % | alle 41 (10,2 %), einige 16 (4,0 %), reihum 4 (1,0 %) |
| gruppenbildung | 88,2 % | fest 23 (5,8 %), keine 14 (3,5 %), wechselnd 5 (1,2 %), interesse 3 (0,8 %), zufall 1 (0,2 %), leistung-tempo 1 (0,2 %) |
| regelung | 74,5 % | auftrag 43 (10,8 %), schritte 33 (8,2 %), regeln 16 (4,0 %), frei 10 (2,5 %) |
| rueckmeldeform | 89,8 % | automatisch 23 (5,8 %), muendlich 13 (3,2 %), kriterien 3 (0,8 %), schriftlich 2 (0,5 %) |
| ergebnistraeger | 60,5 % | gruppe 76 (19,0 %), person 63 (15,8 %), klasse 19 (4,8 %) |

### SM (200 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| interaktion | 32,5 % | gemeinsam-loesen 55 (27,5 %), allein 41 (20,5 %), lehrkraft-klasse 24 (12,0 %), gegenueberstellung 9 (4,5 %), gegenseitig-erklaeren 6 (3,0 %) |
| sozialformwechsel | 60,5 % | keiner 47 (23,5 %), gruppe-dann-plenum 25 (12,5 %), allein-dann-austausch 3 (1,5 %), stufenweise 2 (1,0 %), neue-gruppen 2 (1,0 %) |
| informationsverteilung | 17,5 % | gleich 83 (41,5 %), selbst-erzeugt 44 (22,0 %), verteilt 24 (12,0 %), selbst-gesucht 11 (5,5 %), widerspruechlich 2 (1,0 %), an-orten 1 (0,5 %) |
| lernendenrolle | 42,0 % | keine 98 (49,0 %), experten 9 (4,5 %), figuren 7 (3,5 %), arbeitsrollen 1 (0,5 %), lehrende 1 (0,5 %) |
| lernwegorganisation | 35,5 % | parallel 65 (32,5 %), gleichschritt 32 (16,0 %), gemeinsames-vorhaben 12 (6,0 %), runden 9 (4,5 %), eigener-plan 8 (4,0 %), stationen 3 (1,5 %) |
| abhaengigkeit | 39,5 % | keine 54 (27,0 %), hilfreich 47 (23,5 %), notwendig 20 (10,0 %) |
| ausdruck | 29,5 % | schriftlich 38 (19,0 %), muendlich 36 (18,0 %), hantieren 28 (14,0 %), digital 19 (9,5 %), bildlich 10 (5,0 %), koerperlich 10 (5,0 %) |
| darstellungsform | 55,5 % | text 32 (16,0 %), digital 16 (8,0 %), plakat-tafel 11 (5,5 %), nichts 11 (5,5 %), gegenstand 9 (4,5 %), netz 4 (2,0 %), liste-tabelle 3 (1,5 %), karten 3 (1,5 %) |
| bewegungsmuster | 54,5 % | sitzplatz 73 (36,5 %), frei 10 (5,0 %), kreis 5 (2,5 %), rundgang 2 (1,0 %), aufstellen 1 (0,5 %) |
| zusammenfuehrung | 75,5 % | vorstellen 13 (6,5 %), keine 9 (4,5 %), sammeln-ordnen 7 (3,5 %), zusammensetzen 7 (3,5 %), vergleichen 6 (3,0 %), einigen 6 (3,0 %), abstimmen 1 (0,5 %) |
| beteiligung | 52,5 % | alle 84 (42,0 %), einige 7 (3,5 %), reihum 4 (2,0 %) |
| gruppenbildung | 64,5 % | keine 47 (23,5 %), fest 15 (7,5 %), interesse 6 (3,0 %), wechselnd 2 (1,0 %), leistung-tempo 1 (0,5 %) |
| regelung | 42,0 % | auftrag 51 (25,5 %), schritte 47 (23,5 %), regeln 18 (9,0 %) |
| rueckmeldeform | 82,0 % | automatisch 18 (9,0 %), muendlich 13 (6,5 %), kriterien 5 (2,5 %) |
| ergebnistraeger | 50,5 % | person 47 (23,5 %), gruppe 39 (19,5 %), klasse 13 (6,5 %) |

### M (2518 Zeilen)

| Merkmal | ohne Angabe (weggelassen) | Werte |
|---|---:|---|
| interaktion | 27,2 % | gemeinsam-loesen 838 (33,3 %), allein 554 (22,0 %), lehrkraft-klasse 248 (9,8 %), gegenueberstellung 112 (4,4 %), gegenseitig-erklaeren 55 (2,2 %), vortragen 14 (0,6 %), wechselnde-partner 11 (0,4 %) |
| sozialformwechsel | 59,5 % | keiner 553 (22,0 %), gruppe-dann-plenum 319 (12,7 %), allein-dann-austausch 71 (2,8 %), stufenweise 58 (2,3 %), neue-gruppen 18 (0,7 %) |
| informationsverteilung | 14,5 % | gleich 944 (37,5 %), selbst-erzeugt 670 (26,6 %), verteilt 218 (8,7 %), selbst-gesucht 179 (7,1 %), widerspruechlich 77 (3,1 %), an-orten 35 (1,4 %), ungeordnet 30 (1,2 %) |
| lernendenrolle | 43,0 % | keine 1145 (45,5 %), figuren 158 (6,3 %), experten 102 (4,1 %), arbeitsrollen 18 (0,7 %), beobachtende 10 (0,4 %), lehrende 2 (0,1 %) |
| lernwegorganisation | 36,9 % | parallel 869 (34,5 %), gleichschritt 336 (13,3 %), eigener-plan 121 (4,8 %), runden 103 (4,1 %), gemeinsames-vorhaben 100 (4,0 %), stationen 60 (2,4 %) |
| abhaengigkeit | 36,6 % | hilfreich 656 (26,1 %), keine 634 (25,2 %), notwendig 307 (12,2 %) |
| ausdruck | 28,8 % | muendlich 498 (19,8 %), schriftlich 386 (15,3 %), digital 354 (14,1 %), hantieren 343 (13,6 %), koerperlich 120 (4,8 %), bildlich 91 (3,6 %) |
| darstellungsform | 60,4 % | text 349 (13,9 %), digital 211 (8,4 %), nichts 102 (4,1 %), gegenstand 100 (4,0 %), plakat-tafel 82 (3,3 %), liste-tabelle 70 (2,8 %), netz 52 (2,1 %), karten 32 (1,3 %) |
| bewegungsmuster | 58,1 % | sitzplatz 821 (32,6 %), frei 145 (5,8 %), rundgang 46 (1,8 %), kreis 39 (1,5 %), aufstellen 5 (0,2 %) |
| zusammenfuehrung | 74,9 % | vorstellen 162 (6,4 %), vergleichen 109 (4,3 %), keine 91 (3,6 %), sammeln-ordnen 90 (3,6 %), zusammensetzen 81 (3,2 %), einigen 77 (3,1 %), abstimmen 22 (0,9 %) |
| beteiligung | 51,4 % | alle 1129 (44,8 %), einige 74 (2,9 %), reihum 21 (0,8 %) |
| gruppenbildung | 71,7 % | keine 542 (21,5 %), fest 96 (3,8 %), interesse 45 (1,8 %), wechselnd 24 (1,0 %), leistung-tempo 5 (0,2 %), zufall 1 (0,0 %) |
| regelung | 46,1 % | schritte 615 (24,4 %), auftrag 552 (21,9 %), regeln 181 (7,2 %), frei 8 (0,3 %) |
| rueckmeldeform | 84,7 % | automatisch 222 (8,8 %), muendlich 104 (4,1 %), kriterien 35 (1,4 %), schriftlich 15 (0,6 %), signal 10 (0,4 %) |
| ergebnistraeger | 46,3 % | person 657 (26,1 %), gruppe 511 (20,3 %), klasse 185 (7,3 %) |

### HK (400 Zeilen)

Ohne zweite Wahl: 0,2 %

| Kette | erste Wahl | zweite Wahl |
|---|---:|---:|
| konzeptaufbau | 14 (3,5 %) | 26 (6,5 %) |
| prozedur | 15 (3,8 %) | 15 (3,8 %) |
| problemloesen | 7 (1,8 %) | 9 (2,2 %) |
| faktenwissen | 8 (2,0 %) | 14 (3,5 %) |
| fuenf-e | 21 (5,2 %) | 17 (4,2 %) |
| pbl-siebensprung | 4 (1,0 %) | 2 (0,5 %) |
| direkte-instruktion | 5 (1,2 %) | 8 (2,0 %) |
| kooperatives-lernen | 20 (5,0 %) | 30 (7,5 %) |
| produktion | 26 (6,5 %) | 19 (4,8 %) |
| projektlernen | 13 (3,2 %) | 24 (6,0 %) |
| urteilsbildung | 27 (6,8 %) | 26 (6,5 %) |
| fertigkeit-bewegung | 3 (0,8 %) | 3 (0,8 %) |
| kondition-training | 0 (0,0 %) | 2 (0,5 %) |
| vollstaendige-handlung | 0 (0,0 %) | 5 (1,2 %) |
| experiment | 38 (9,5 %) | 10 (2,5 %) |
| sprechen | 6 (1,5 %) | 7 (1,8 %) |
| text-medienanalyse | 15 (3,8 %) | 26 (6,5 %) |
| diagnostizieren-foerdern | 1 (0,2 %) | 7 (1,8 %) |
| spielbasiert | 18 (4,5 %) | 11 (2,8 %) |
| design-zyklus | 6 (1,5 %) | 7 (1,8 %) |
| erfahrung | 38 (9,5 %) | 35 (8,8 %) |
| simulation | 17 (4,2 %) | 8 (2,0 %) |
| rezeption | 24 (6,0 %) | 16 (4,0 %) |
| aufgabenbasiert | 3 (0,8 %) | 9 (2,2 %) |
| quellenarbeit | 20 (5,0 %) | 12 (3,0 %) |
| peer-review-feedback | 1 (0,2 %) | 0 (0,0 %) |
| pruefungsvorbereitung | 2 (0,5 %) | 1 (0,2 %) |
| flipped-qa | 0 (0,0 %) | 0 (0,0 %) |
| sel-regulation | 4 (1,0 %) | 3 (0,8 %) |
| erkundung | 4 (1,0 %) | 11 (2,8 %) |
| recherche | 26 (6,5 %) | 14 (3,5 %) |
| auftakt | 6 (1,5 %) | 8 (2,0 %) |
| entscheiden | 4 (1,0 %) | 6 (1,5 %) |
| anwendung-sicherung-transfer | 1 (0,2 %) | 2 (0,5 %) |
| abgleich-einzelpruefung | 0 (0,0 %) | 1 (0,2 %) |
| diagnose-nachsteuerung | 0 (0,0 %) | 1 (0,2 %) |
| sicherung-vor-anwendung | 3 (0,8 %) | 2 (0,5 %) |
| angebot-unter-drei | 0 (0,0 %) | 2 (0,5 %) |

### SKD (400 Zeilen)

Ohne zweite Wahl: 12,8 %

| Kette | erste Wahl | zweite Wahl |
|---|---:|---:|
| konzeptaufbau | 57 (14,2 %) | 47 (11,8 %) |
| prozedur | 9 (2,2 %) | 9 (2,2 %) |
| problemloesen | 8 (2,0 %) | 16 (4,0 %) |
| faktenwissen | 10 (2,5 %) | 14 (3,5 %) |
| fuenf-e | 3 (0,8 %) | 21 (5,2 %) |
| pbl-siebensprung | 0 (0,0 %) | 2 (0,5 %) |
| direkte-instruktion | 0 (0,0 %) | 8 (2,0 %) |
| kooperatives-lernen | 34 (8,5 %) | 27 (6,8 %) |
| produktion | 31 (7,8 %) | 19 (4,8 %) |
| projektlernen | 1 (0,2 %) | 9 (2,2 %) |
| urteilsbildung | 38 (9,5 %) | 29 (7,2 %) |
| fertigkeit-bewegung | 1 (0,2 %) | 5 (1,2 %) |
| kondition-training | 0 (0,0 %) | 0 (0,0 %) |
| vollstaendige-handlung | 1 (0,2 %) | 2 (0,5 %) |
| experiment | 40 (10,0 %) | 5 (1,2 %) |
| sprechen | 5 (1,2 %) | 6 (1,5 %) |
| text-medienanalyse | 15 (3,8 %) | 19 (4,8 %) |
| diagnostizieren-foerdern | 0 (0,0 %) | 0 (0,0 %) |
| spielbasiert | 24 (6,0 %) | 8 (2,0 %) |
| design-zyklus | 7 (1,8 %) | 8 (2,0 %) |
| erfahrung | 27 (6,8 %) | 24 (6,0 %) |
| simulation | 15 (3,8 %) | 7 (1,8 %) |
| rezeption | 22 (5,5 %) | 16 (4,0 %) |
| aufgabenbasiert | 1 (0,2 %) | 3 (0,8 %) |
| quellenarbeit | 22 (5,5 %) | 3 (0,8 %) |
| peer-review-feedback | 0 (0,0 %) | 0 (0,0 %) |
| pruefungsvorbereitung | 0 (0,0 %) | 2 (0,5 %) |
| flipped-qa | 0 (0,0 %) | 0 (0,0 %) |
| sel-regulation | 0 (0,0 %) | 2 (0,5 %) |
| erkundung | 5 (1,2 %) | 3 (0,8 %) |
| recherche | 19 (4,8 %) | 17 (4,2 %) |
| auftakt | 4 (1,0 %) | 8 (2,0 %) |
| entscheiden | 0 (0,0 %) | 1 (0,2 %) |
| anwendung-sicherung-transfer | 1 (0,2 %) | 6 (1,5 %) |
| abgleich-einzelpruefung | 0 (0,0 %) | 2 (0,5 %) |
| diagnose-nachsteuerung | 0 (0,0 %) | 0 (0,0 %) |
| sicherung-vor-anwendung | 0 (0,0 %) | 0 (0,0 %) |
| angebot-unter-drei | 0 (0,0 %) | 1 (0,2 %) |

## TA, TN: der Auftrag der App, alt gegen neu

evaluation/ansaetze/app-auftrag (Stand 059207c5). 200 der 400 dev-Fälle (random.Random(741).sample der sortierten Kennungen),
claude-haiku-5-5, Aufwand low, ein Text je Aufruf, `alt.txt` (TA) bzw. `neu.txt` (TN) als vollständiger Systemprompt, der Falltext allein
als Nachricht, ohne Werkzeuge. Je Zeile {"fall", "antwort"}. Übernommen sind nur Felder mit festen Werten und Zahlen; freie
Textfelder (thema, einheit, bevorzugt und unbekannte Felder) fehlen. Ein Wert außerhalb der Listen steht als `<ungueltig>`.
Ein Codezaun um das Objekt wurde entfernt. Ungültiges JSON steht als null und wurde nicht wiederholt.

| Datei | Zeilen | antwort null | mit Codezaun | ungültige Werte | weggelassene Felder | Tokens (davon Ausgabe) | mittlere Dauer je Aufruf | Beginn | Ende | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---|---:|---:|---|---|---:|---|
| TA.jsonl | 200 | 0 | 0 | 19 | thema 120, einheit 43, unbekannt 16, text 10, bevorzugt 2 | 2375165 (147170) | 5.1 s | 2026-12-26 20:01:21 | 2026-12-26 20:12:20 | 62 % | `0b98818054ec947052ea879668af8cbba912269256428d18b46033226d12f9b6` |
| TN.jsonl | 200 | 0 | 6 | 23 | thema 98, einheit 42, text 6, unbekannt 2, bevorzugt 2 | 4805674 (199843) | 6.3 s | 2026-12-26 20:01:20 | 2026-12-26 20:12:19 | 62 % | `333a82e34e2445a1b2cf203c26f7d1f1d9db67cc03127aa4ee335ab28cebf446` |

## KG-TA, KG-TN: nennt der Text die gesetzte Kette?

`scripts/kettenfix/vergleich/kette_genannt.mts` (Stand 07f10b8a) auf TA.jsonl und TN.jsonl mit den Texten der dev-Fälle, ohne Modellaufrufe.
Je Zeile {"fall", "zieltyp", "genannt"} für die Fälle mit zieltyp. TA: 61 Fälle mit zieltyp, davon im Text genannt 0. TN: 70, davon 0.
Gegenprobe mit 38 erfundenen Sätzen, die je eine Kette nennen: 38 von 38 erkannt.
SHA-256 KG-TA.jsonl `a49660ac8e140e85504dfcf828887dd71a62cc9f04e68f1605afbf504c2a2971`, KG-TN.jsonl `1586c865ffb03c5d16f345a0a9e99150924af54de37e2c782aab622c7110232b`.


## TKN: Auftrag der App mit Kettennennung

evaluation/ansaetze/app-auftrag/kette.txt (Stand 9d347de9), sonst wie TN: dieselben 200 dev-Fälle, claude-haiku-5-5, Aufwand low, ein Text je
Aufruf, ohne Werkzeuge, gleiche Filterung. Feld kettennennung als Liste, Werte außerhalb der Kettenliste als `<ungueltig>`. Die Datei heißt
TKN.jsonl, weil TK.jsonl die Lesung der Testfälle ist.

| Datei | Zeilen | antwort null | mit Codezaun | ungültige Werte | ohne kettennennung | mit zieltyp | weggelassene Felder | Tokens (davon Ausgabe) | mittlere Dauer je Aufruf | Beginn | Ende | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---|---:|---:|---|---|---:|---|
| TKN.jsonl | 200 | 0 | 3 | 40 | 10 | 43 | thema 99, einheit 29, text 16, unbekannt 12, bevorzugt 4 | 5663860 (156284) | 5.3 s | 2026-12-26 23:28:55 | 2026-12-26 23:33:35 | 67 % | `7d2d0b68697c1f32c2e20fcdcdd7c822085d4931e59b427a346874a5be165c7d` |


## W: Wortmuster-Leser ohne Sprachmodell

guenstig_lauf.py, Verfahren ngramm, je Ziel die drei wahrscheinlichsten Werte mit Wahrscheinlichkeit (`m.<ziel>` = [[wert, p], …]). Etiketten des Pakets.

**Kleiner gelernt als geplant**, wegen Arbeitsspeicher und Rechenzeit auf dem Laptop: Die erste Fassung (alle 30.138 Trainingsfälle, alle Folgen) hatte nach etwa 20 Minuten noch kein Ziel fertig und brach ab, als neben den anderen Lesungen zu wenig Speicher frei war.

- Gelernt auf 8312 Fällen aus split train: 1628 WLO und 684 geschriebene (alle außer den 400 dev-Fällen), dazu 6000 von 27826 Abläufen (Zufallsstichprobe, Seed 700). Keine Testfälle, keine Fälle mit dem Text eines dev-Falls.
- Höchstens 100000 Zeichen- und Wortfolgen je Ziel (je zur Hälfte, die häufigsten zuerst), dünn besetzt. Bei vielen Werten weniger (Werte mal Folgen höchstens 2400000): handlung 92307, kette 63157.
- Suche wie im Original: C aus 2, 8, 32, bis zu fünffach, F1-Macro.


SHA-256 W.jsonl: `317497902b5e60bc447bd12f30309e5d941ecf2dcd22331a695e24be924999b2`, 400 Zeilen
